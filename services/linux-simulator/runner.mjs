import { execFile, spawn } from "node:child_process";
import { constants } from "node:fs";
import { access, mkdir, readdir, rm, stat } from "node:fs/promises";
import { createServer } from "node:http";
import { connect } from "node:net";
import { join } from "node:path";
import { promisify } from "node:util";
import { WebSocketServer, WebSocket } from "ws";
import { images, isId, verifyTicket, vmArgs } from "./policy.mjs";

const exec = promisify(execFile);
const secret = process.env.LINUX_SIMULATOR_RUNNER_SECRET;
const callback = new URL("/api/linux-simulator/runner", process.env.LINUX_SIMULATOR_APP_ORIGIN);
const origins = new Set((process.env.LINUX_SIMULATOR_BROWSER_ORIGINS ?? "").split(",").map((item) => item.trim()).filter(Boolean));
const root = process.env.STATE_DIRECTORY ?? "/var/lib/rankcore-simulator";
const runtime = process.env.RUNTIME_DIRECTORY ?? "/run/rankcore-simulator";
const baseDir = "/var/lib/rankcore-images";
const qemu = "/usr/bin/qemu-system-x86_64";
const qemuImg = "/usr/bin/qemu-img";
const capacity = Number(process.env.LINUX_SIMULATOR_MAX_RUNNING ?? 4);
const cleanEnv = { PATH: "/usr/bin:/bin", LANG: "C.UTF-8" };
const inUse = new Set();
const sockets = new Set();
const diskPaths = new Map();
const diskName = (distro) => join(baseDir, distro + ".qcow2");

if (!secret || secret.length < 32 || callback.protocol !== "https:" || origins.size === 0 ||
    !Number.isInteger(capacity) || capacity < 1 || capacity > 24)
  throw new Error("Invalid runner configuration");
await mkdir(root, { recursive: true, mode: 0o700 });
await mkdir(runtime, { recursive: true, mode: 0o700 });

async function app(action, payload) {
  const response = await fetch(callback, {
    method: "POST", headers: { authorization: "Bearer " + secret, "content-type": "application/json" },
    body: JSON.stringify({ action, ...payload }), signal: AbortSignal.timeout(7000),
  });
  if (!response.ok) throw new Error("Simulator authorization service unavailable");
  return response.json();
}

async function readyImages() {
  await Promise.all([
    access("/dev/kvm", constants.R_OK | constants.W_OK),
    access(qemu, constants.X_OK), access(qemuImg, constants.X_OK),
    app("retain", { disk: "00000000-0000-0000-0000-000000000000" }),
  ]);
  const available = await Promise.all(Object.keys(images).map(async (name) => {
    try {
      const image = await stat(diskName(name));
      return image.isFile() && image.size > 0 ? name : null;
    } catch { return null; }
  }));
  return available.filter(Boolean);
}

const server = createServer({ requestTimeout: 8000, headersTimeout: 5000 }, async (req, res) => {
  if (req.method !== "GET" || req.url !== "/health") { res.writeHead(404).end(); return; }
  try {
    const distros = await readyImages();
    res.writeHead(distros.length ? 200 : 503, { "content-type": "application/json", "cache-control": "no-store" })
      .end(JSON.stringify({ distros }));
  } catch { res.writeHead(503).end(); }
});
server.maxConnections = 64;
const wsServer = new WebSocketServer({ noServer: true, perMessageDeflate: false, maxPayload: 8192 });

function powerDown(qmp) {
  const client = connect(qmp);
  client.setTimeout(2000, () => client.destroy());
  client.on("error", () => client.destroy());
  client.on("connect", () => {
    client.write('{"execute":"qmp_capabilities"}\n{"execute":"system_powerdown"}\n');
  });
}

async function terminal(ws, value) {
  const credentials = verifyTicket(value, secret);
  if (!credentials) { ws.close(1008, "Your connection expired. Reconnect to continue."); return; }
  if (inUse.has(credentials.user) || inUse.size >= capacity) {
    ws.close(1013, "The VM is busy. Reconnect shortly.");
    return;
  }
  inUse.add(credentials.user);
  let lease, child, qmp, timeout, idle, termination, forced;
  let closed = false;
  function closeProcess() {
    closed = true;
    if (!child || child.exitCode !== null || child.signalCode !== null || termination) return;
    powerDown(qmp);
    termination = setTimeout(() => child.kill("SIGTERM"), 7000);
    forced = setTimeout(() => child.kill("SIGKILL"), 9000);
  }
  ws.once("close", closeProcess);
  ws.once("error", closeProcess);
  try {
    lease = await app("start", credentials);
    if (!lease || !isId(lease.disk) || !isId(lease.lease) || !Object.hasOwn(images, lease.distro)) {
      ws.close(1008, "Access expired or a terminal is open already.");
      return;
    }
    if (closed) return;
    const disk = join(root, lease.disk + ".qcow2");
    diskPaths.set(lease.disk, disk);
    qmp = join(runtime, lease.lease + ".sock");
    if ((await stat(disk).catch(() => null)) === null) {
      await exec(qemuImg, ["create", "-f", "qcow2", "-F", "qcow2", "-b", diskName(lease.distro), disk],
        { env: cleanEnv, timeout: 10000 });
    }
    if (closed || Date.now() >= lease.ends) return;
    child = spawn(qemu, vmArgs({ distro: lease.distro, disk, qmp }), { env: cleanEnv, stdio: ["pipe", "pipe", "ignore"] });
    const exited = new Promise((resolve) => {
      child.once("close", resolve);
      child.once("error", resolve);
    });
    child.stdin.on("error", closeProcess);
    child.stdout.on("data", (data) => {
      if (ws.readyState !== WebSocket.OPEN) return;
      if (ws.bufferedAmount > 1024 * 1024) {
        ws.close(1008, "Output limit reached. Reconnect to continue.");
        closeProcess();
        return;
      }
      ws.send(data);
    });
    function armIdle() {
      clearTimeout(idle);
      idle = setTimeout(() => {
        ws.close(1000, "VM stopped after 10 idle minutes.");
        closeProcess();
      }, 10 * 60 * 1000);
    }
    ws.on("message", (data) => {
      if (closed) return;
      if (child.stdin.writableLength > 64 * 1024) {
        ws.close(1008, "Input limit reached.");
        closeProcess();
        return;
      }
      child.stdin.write(data);
      armIdle();
    });
    timeout = setTimeout(() => {
      ws.close(1000, "This terminal session ended. Reconnect if you have hours available.");
      closeProcess();
    }, Math.max(0, lease.ends - Date.now()));
    armIdle();
    if (!closed && ws.readyState === WebSocket.OPEN) ws.send("Connected");
    await exited;
  } catch {
    if (ws.readyState === WebSocket.OPEN) ws.close(1011, "The VM could not start.");
  } finally {
    for (const timer of [timeout, idle, termination, forced]) clearTimeout(timer);
    if (ws.readyState === WebSocket.OPEN) ws.close(1000, "VM stopped. Reconnect to continue.");
    if (qmp) await rm(qmp, { force: true }).catch(() => {});
    if (lease?.lease) {
      for (let attempt = 0; attempt < 2; attempt++) {
        try { await app("finish", { lease: lease.lease }); break; }
        catch { if (attempt === 1) console.error("Could not settle VM lease", lease.lease); }
      }
    }
    if (lease?.disk) diskPaths.delete(lease.disk);
    inUse.delete(credentials.user);
  }
}

server.on("upgrade", (req, socket, head) => {
  if (req.url !== "/terminal" || !origins.has(req.headers.origin) || sockets.size >= capacity * 3) {
    socket.write("HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n");
    socket.destroy();
    return;
  }
  wsServer.handleUpgrade(req, socket, head, (ws) => {
    sockets.add(ws);
    ws.on("error", () => ws.terminate());
    const first = setTimeout(() => ws.close(1008, "Sign-in required."), 5000);
    ws.once("close", () => { clearTimeout(first); sockets.delete(ws); });
    ws.once("message", (data) => { clearTimeout(first); void terminal(ws, data.toString("utf8")); });
  });
});

let cleaning = false;
async function cleanExpired() {
  if (cleaning) return;
  cleaning = true;
  try {
    for (const filename of await readdir(root)) {
      const disk = filename.replace(/\.qcow2$/, "");
      if (disk === filename || !isId(disk) || diskPaths.has(disk)) continue;
      const keep = await app("retain", { disk });
      if (keep === false && !diskPaths.has(disk)) await rm(join(root, filename));
    }
  } catch { console.warn("Disk retention check failed; disks were retained."); }
  finally { cleaning = false; }
}
setInterval(cleanExpired, 30 * 60 * 1000).unref();
void cleanExpired();
server.listen(Number(process.env.PORT ?? 8787), "127.0.0.1");
