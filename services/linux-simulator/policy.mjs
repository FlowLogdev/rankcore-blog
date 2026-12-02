import { createHmac, timingSafeEqual } from "node:crypto";

export const images = Object.freeze({
  debian: 1024, ubuntu: 1536, slackware: 1024, kali: 1536,
});
export const isId = (value) => typeof value === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

export function verifyTicket(value, secret, now = Date.now()) {
  const match = /^([\w-]{1,256})\.([\w-]{43})$/.exec(value);
  if (!match) return null;
  const expected = createHmac("sha256", secret).update(match[1]).digest("base64url");
  if (!timingSafeEqual(Buffer.from(expected), Buffer.from(match[2]))) return null;
  try {
    const { user, expires } = JSON.parse(Buffer.from(match[1], "base64url"));
    return isId(user) && Number.isSafeInteger(expires) && expires > now && expires <= now + 30000
      ? { user, ticket: match[2] }
      : null;
  } catch {
    return null;
  }
}

export function vmArgs({ distro, disk, qmp }) {
  if (!Object.hasOwn(images, distro)) throw new Error("Invalid distribution");
  const device = JSON.stringify({
    driver: "qcow2", "node-name": "guest",
    file: { driver: "file", filename: disk },
  });
  return [
    "-accel", "kvm", "-cpu", "host", "-smp", "1", "-m", String(images[distro]),
    "-nodefaults", "-no-user-config", "-display", "none", "-nic", "none",
    "-serial", "stdio", "-monitor", "none", "-qmp", "unix:" + qmp + ",server=on,wait=off",
    "-blockdev", device, "-device", "virtio-blk-pci,drive=guest,bootindex=1",
    "-sandbox", "on,obsolete=deny,elevateprivileges=deny,spawn=deny,resourcecontrol=deny",
  ];
}
