import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import test from "node:test";
import { images, verifyTicket, vmArgs } from "./policy.mjs";

const secret = "a-private-test-key-with-more-than-32-characters";
const user = "f69c2e31-649b-4f7d-a429-5f199aa354a1";
const now = 123000;
function signed(payload) {
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return encoded + "." + createHmac("sha256", secret).update(encoded).digest("base64url");
}

test("accepts only current, intact tickets identifying an account", () => {
  const ticket = signed({ user, expires: now + 30000 });
  assert.equal(verifyTicket(ticket, secret, now)?.user, user);
  assert.equal(verifyTicket(ticket, secret + "x", now), null);
  assert.equal(verifyTicket(ticket, secret, now + 30000), null);
  assert.equal(verifyTicket(signed({ user: "../root", expires: now + 1 }), secret, now), null);
});

test("all four distro profiles are KVM guests without a network interface", () => {
  for (const distro of Object.keys(images)) {
    const args = vmArgs({ distro, disk: "/var/lib/rankcore-simulator/disk.qcow2", qmp: "/run/sim.sock" });
    assert.deepEqual(args.slice(args.indexOf("-nic"), args.indexOf("-nic") + 2), ["-nic", "none"]);
    assert.equal(args[args.indexOf("-accel") + 1], "kvm");
    assert.equal(args[args.indexOf("-serial") + 1], "stdio");
    assert.equal(JSON.parse(args[args.indexOf("-blockdev") + 1]).file.filename, "/var/lib/rankcore-simulator/disk.qcow2");
  }
  assert.throws(() => vmArgs({ distro: "unapproved" }), /Invalid distribution/);
});
