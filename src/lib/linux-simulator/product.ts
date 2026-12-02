export const simulator = {
  host: "linux.simulator.rankcore.ai",
  path: "/linux-simulator",
  price: 1499,
  currency: "usd",
  kind: "linux_simulator_pass",
  trialDays: 7,
  days: 30,
  hours: 40,
} as const;

export const distros = [
  { slug: "debian", name: "Debian", detail: "APT, shell scripting, and Linux services" },
  { slug: "ubuntu", name: "Ubuntu", detail: "Ubuntu Server administration and APT" },
  { slug: "slackware", name: "Slackware", detail: "Classic init scripts and Slackware package tools" },
  { slug: "kali", name: "Kali Linux", detail: "Linux CLI and local-only security tools" },
] as const;

export type Distro = (typeof distros)[number]["slug"];

export function isDistro(value: unknown): value is Distro {
  return distros.some(({ slug }) => slug === value);
}
