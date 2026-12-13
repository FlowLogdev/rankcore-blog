"use client";
import { useEffect, useRef, useState } from "react";
import type { Terminal } from "@xterm/xterm";
import "@xterm/xterm/css/xterm.css";
import type { LabExercise } from "@/lib/linux-lab/catalog";
import { exercises, setupLab } from "@/lib/linux-lab/exercises";

type VM = {
  add_listener: (name: string, f: (n: number) => void) => void;
  serial0_send: (s: string) => void;
  read_file: (p: string) => Promise<Uint8Array>;
  destroy: () => Promise<void>;
};
type Engine = new (options: Record<string, unknown>) => VM;
declare global {
  interface Window {
    V86?: Engine;
  }
}
const base = "/api/linux-lab/assets/";
let engine: Promise<void> | undefined;
function loadEngine() {
  if (window.V86) return Promise.resolve();
  if (!engine)
    engine = new Promise<void>((resolve, reject) => {
      const tag = document.createElement("script");
      tag.src = base + "engine.js";
      tag.onload = () => resolve();
      tag.onerror = () => {
        engine = undefined;
        tag.remove();
        reject(new Error("Could not load the emulator."));
      };
      document.head.appendChild(tag);
    });
  return engine;
}
async function binary(name: string, signal: AbortSignal) {
  const r = await fetch(base + name, { signal });
  if (!r.ok)
    throw new Error("A lab component is unavailable. Please reload and retry.");
  return r.arrayBuffer();
}
export function LabTerminal({
  expires,
  accessEndpoint = "/api/linux-lab/access",
  lesson,
  playground = false,
  setup,
  onComplete,
}: {
  expires?: string;
  accessEndpoint?: string;
  lesson?: LabExercise;
  playground?: boolean;
  setup?: string;
  onComplete?: () => void;
}) {
  const screen = useRef<HTMLDivElement>(null),
    vm = useRef<VM | null>(null),
    tty = useRef<Terminal | null>(null);
  const [status, setStatus] = useState("Booting Linux…"),
    [ready, setReady] = useState(false),
    [expired, setExpired] = useState(false);
  const [index, setIndex] = useState(0),
    [hint, setHint] = useState(false),
    [passed, setPassed] = useState<number[]>([]);
  const [feedback, setFeedback] = useState(""),
    [checking, setChecking] = useState(false),
    [run, setRun] = useState(lesson || playground ? 1 : 0);
  const [end, setEnd] = useState<number | null>(null),
    [now, setNow] = useState(0);
  const task = lesson ?? exercises[index];
  useEffect(() => {
    if (!run) return;
    const expiresAt = expires ? Date.parse(expires) : Infinity;
    let closed = false,
      observer: ResizeObserver | undefined,
      guest: VM | undefined,
      term: Terminal | undefined;
    const controller = new AbortController();
    async function start() {
      try {
        const [{ Terminal }, { FitAddon }, bios, vga, k0, k1] =
          await Promise.all([
            import("@xterm/xterm"),
            import("@xterm/addon-fit"),
            binary("bios", controller.signal),
            binary("vga", controller.signal),
            binary("kernel-0", controller.signal),
            binary("kernel-1", controller.signal),
            loadEngine(),
          ]);
        if (closed || !screen.current || !window.V86) return;
        const kernel = new Uint8Array(k0.byteLength + k1.byteLength);
        kernel.set(new Uint8Array(k0));
        kernel.set(new Uint8Array(k1), k0.byteLength);
        term = new Terminal({
          cursorBlink: true,
          convertEol: false,
          fontSize: 15,
          fontFamily: "ui-monospace, monospace",
          theme: {
            background: "#080d14",
            foreground: "#d9f4ec",
            cursor: "#78f6bb",
          },
        });
        const fit = new FitAddon();
        term.loadAddon(fit);
        term.open(screen.current);
        fit.fit();
        tty.current = term;
        observer = new ResizeObserver(() => fit.fit());
        observer.observe(screen.current);
        const machine = new window.V86({
          bios: { buffer: bios },
          vga_bios: { buffer: vga },
          bzimage: { buffer: kernel.buffer },
          filesystem: {},
          memory_size: 64 * 1024 * 1024,
          wasm_path: base + "v86.wasm",
          cmdline: "console=ttyS0 tsc=reliable",
          disable_keyboard: true,
          disable_mouse: true,
          disable_speaker: true,
          autostart: true,
        });
        guest = machine;
        vm.current = machine;
        let tail = "",
          seeded = false,
          booted = false;
        machine.add_listener("serial0-output-byte", (byte) => {
          if (closed) return;
          const char = String.fromCharCode(byte);
          term?.write(char);
          tail = (tail + char).slice(-32);
          if (!seeded && tail.endsWith("~% ")) {
            seeded = true;
            machine.serial0_send([setupLab, setup].filter(Boolean).join("; ") + "\n");
          } else if (
            seeded &&
            !booted &&
            /[%#$] $/.test(tail) &&
            tail.includes("/root/lab")
          ) {
            booted = true;
            setReady(true);
            setStatus("Linux is running");
            term?.focus();
          }
        });
        term.onData((text) => {
          if (Date.now() >= expiresAt) stop();
          else if (!closed) machine.serial0_send(text);
        });
      } catch (e) {
        if (!closed)
          setStatus(
            e instanceof Error ? e.message : "The guest could not start.",
          );
      }
    }
    const stop = () => {
      if (closed) return;
      closed = true;
      controller.abort();
      void guest?.destroy();
      guest = undefined;
      vm.current = null;
      setExpired(true);
      setReady(false);
      setStatus("Access ended. Return to the access page to continue.");
    };
    const checkAccess = async () => {
      if (Date.now() >= expiresAt) {
        stop();
        return;
      }
      try {
        const res = await fetch(accessEndpoint);
        if (res.status === 403) stop();
      } catch {
        /* Retry a transient connection failure at the next heartbeat. */
      }
    };
    // Check the absolute expiry on each tick; a long setTimeout would overflow after 24.8 days.
    const interval = expires ? setInterval(checkAccess, 15000) : undefined;
    if (expires) {
      window.addEventListener("focus", checkAccess);
      void checkAccess();
    }
    void start();
    return () => {
      closed = true;
      controller.abort();
      clearInterval(interval);
      window.removeEventListener("focus", checkAccess);
      observer?.disconnect();
      void guest?.destroy();
      term?.dispose();
      vm.current = null;
      tty.current = null;
    };
  }, [expires, run, accessEndpoint, setup]);
  useEffect(() => {
    if (!end) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [end]);
  const timedOut = end !== null && now >= end;
  async function grade() {
    const guest = vm.current;
    if (!guest || !ready || checking || timedOut) return;
    setChecking(true);
    setFeedback("");
    const marker = "rc-" + crypto.randomUUID();
    guest.serial0_send(
      "if ( " +
        task.check +
        " ); then echo PASS; else echo RETRY; fi > /mnt/" +
        marker +
        "\n",
    );
    for (let t = 0; t < 24; t++) {
      await new Promise((r) => setTimeout(r, 250));
      if (vm.current !== guest) return;
      try {
        const result = new TextDecoder()
          .decode(await guest.read_file("/" + marker))
          .trim();
        if (!result) continue;
        if (result === "PASS") {
          setPassed((p) => (p.includes(index) ? p : [...p, index]));
          onComplete?.();
          setFeedback("Passed. The guest filesystem matches the task.");
        } else
          setFeedback(
            "Keep practicing. The files in the guest do not match the task yet.",
          );
        setChecking(false);
        return;
      } catch {
        /* The shell has not written the result yet. */
      }
    }
    setChecking(false);
    setFeedback("Return to the shell prompt with Ctrl+C, then check again.");
  }
  function reset() {
    if (
      !confirm(
        expires ? "Restart Linux? This clears the guest files and your current score." : "Restart Linux? This clears the guest files.",
      )
    )
      return;
    setReady(false);
    setChecking(false);
    setPassed([]);
    setFeedback("");
    setStatus("Booting Linux…");
    setEnd(null);
    setRun((r) => r + 1);
  }
  return (
    <section className={playground ? "mt-6" : "mt-6 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]"}>
      <div className="min-w-0 overflow-hidden rounded-xl border border-line bg-[#080d14]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-panel px-4 py-3">
          <span className="font-mono text-sm text-[#99f0c4]">
            Buildroot / ttyS0
          </span>
          {run > 0 && <span role="status" className="text-sm text-muted">{status}</span>}
        </div>
        {run === 0 ? (
          <div className="grid min-h-64 place-content-center gap-4 p-6 text-center">
            <button className="btn mx-auto" onClick={() => setRun(1)}>Start Linux terminal</button>
            <p className="text-sm text-muted">Try <code>pwd</code> and <code>ls</code> when the shell is ready.</p>
          </div>
        ) : (
          <>
            <div
              ref={screen}
              aria-label="Interactive Linux serial terminal"
              className="h-[390px] p-3 sm:h-[480px]"
            />
            <div className="flex flex-wrap gap-2 border-t border-line px-3 py-2">
              {[
                ["Ctrl+C", "\x03"],
                ["Tab", "\t"],
                ["Up", "\x1b[A"],
                ["Enter", "\r"],
              ].map(([label, key]) => (
                <button
                  key={label}
                  disabled={!ready}
                  onClick={() => {
                    vm.current?.serial0_send(key);
                    tty.current?.focus();
                  }}
                  className="btn btn-ghost !min-h-8 !px-3 !py-1"
                >
                  {label}
                </button>
              ))}
              <button
                className="ml-auto px-2 text-sm text-muted"
                disabled={expired}
                onClick={reset}
              >
                Restart guest
              </button>
            </div>
          </>
        )}
      </div>
      {!playground && <aside className={lesson ? "card order-first grid gap-4 p-5 lg:order-none" : "card grid gap-4 p-5"}>
        {!lesson && <>
          <div className="flex justify-between gap-3 text-sm">
            <span className="text-muted">Guided exercises</span>
            <strong>
              {passed.length} / {exercises.length} passed
            </strong>
          </div>
          <label className="field">
            Task
            <select
              className="input"
              value={index}
              disabled={checking}
              onChange={(e) => {
                setIndex(Number(e.target.value));
                setHint(false);
                setFeedback("");
              }}
            >
              {exercises.map((x, i) => (
                <option key={x.title} value={i}>
                  {i + 1}. {x.title}
                </option>
              ))}
            </select>
          </label>
        </>}
        <h2 className="text-2xl">{lesson ? "Instructions" : task.area}</h2>
        <p>{task.task}</p>
        <button
          className="btn"
          disabled={!ready || checking || timedOut}
          onClick={grade}
        >
          {checking ? "Checking the guest…" : "Check my work"}
        </button>
        {feedback && (
          <p role="status" className="text-sm">
            {feedback}
          </p>
        )}
        {!end && (
          <button
            className="text-left text-blue"
            onClick={() => setHint((v) => !v)}
          >
            {hint ? "Hide hint" : "Show a hint"}
          </button>
        )}
        {hint && !end && <p className="text-sm text-muted">{task.hint}</p>}
        {!lesson && <div className="border-t border-line pt-4">
          {end ? (
            <p aria-live="off">
              {timedOut
                ? "Practice timer ended"
                : Math.ceil((end - now) / 60000) + " minutes remaining"}{" "}
              <button className="ml-2 text-blue" onClick={() => setEnd(null)}>
                Exit timed mode
              </button>
            </p>
          ) : (
            <button
              className="text-blue"
              disabled={!ready}
              onClick={() => {
                const ts = Date.now();
                setNow(ts);
                setEnd(ts + 20 * 60000);
                setHint(false);
              }}
            >
              Start 20-minute timed practice
            </button>
          )}
        </div>}
      </aside>}
    </section>
  );
}
