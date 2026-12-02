# RankCore Linux Simulator

The blog project serves `/linux-simulator` and rewrites `/` on
`linux.simulator.rankcore.ai` to the same route. The free demo uses the existing
v86 guest on the learner’s device. Handbook redemption and its 30-day access
remain separate from the simulator’s seven-day account trial.

## Hosted VM setup

Paid checkout defaults to unavailable. A private x86-64 Linux host with KVM,
QEMU, a dedicated VM disk filesystem, and Node.js 22 or newer runs the gateway.
Provisioning and running the host incur provider charges.

1. Apply the simulator migration to the existing RankCore Blog Supabase project.
2. Verify the distro installation media from each official publisher. Prepare
   a minimal, bootable BIOS-compatible QCOW2 image for each distro with a
   VirtIO disk driver, a serial console on `ttyS0`, and a local lab shell.
   Preinstall exercise packages and local practice data during image preparation.
   Remove image-build credentials and ensure that the guests boot and shut down
   from the serial console. Each guest runs without a NIC or shared folders.
3. Install each tested image as a root-owned, read-only file under
   `/var/lib/rankcore-images`, named `debian.qcow2`, `ubuntu.qcow2`,
   `slackware.qcow2`, or `kali.qcow2`. Fixed-size, minimal images help bound
   per-user disk growth. Keep the base content immutable while derived disks use it.
4. Install the pinned dependency in this service directory and install the
   systemd unit with a dedicated service user. Give that user access to
   `/dev/kvm` through the `kvm` group and mount a quota-limited filesystem at
   `/var/lib/rankcore-simulator`. Back up both disk overlays and their exact bases.
5. Set server-only `LINUX_SIMULATOR_RUNNER_SECRET` to the same random value
   in Vercel and the runner environment file. Set
   `LINUX_SIMULATOR_APP_ORIGIN=https://blog.rankcore.ai` on the runner and
   `LINUX_SIMULATOR_BROWSER_ORIGINS=https://blog.rankcore.ai,https://linux.simulator.rankcore.ai`.
   Run the gateway on loopback port 8787 behind a TLS reverse proxy that
   supports WebSocket upgrades and rate limits new connections. Set
   `LINUX_SIMULATOR_RUNNER_URL` on Vercel to its HTTPS origin.
6. Keep the existing Stripe webhook endpoint subscribed to
   `checkout.session.completed` and `checkout.session.async_payment_succeeded`.
   Verify the full flow with Stripe test credentials and signed callbacks before
   accepting payments. Use the custom simulator origin for the return URL only
   once that origin and login flow have been verified, via
   `LINUX_SIMULATOR_CANONICAL=true`.
7. Only after a real restore test and a measured cost check, set
   `LINUX_SIMULATOR_SALES_ENABLED=true`. The store advertises only distro images
   reported ready by the runner. Verify monthly host cost and expected sales
   volume before enabling recurring infrastructure spend.

The runner stops disconnected or idle machines, enforces the end of each
server-side quota reservation, and saves changes in the user’s QCOW2 overlay.
The operator should alert on database callback errors and low disk space.
A crash can consume the remaining amount of that session’s reservation.
Access is 30 days per payment with 40 hours added to the pass.
Disks are held up to seven days after a pass ends for manual renewal.
