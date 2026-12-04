export const simulator = {
  host: "linux.simulator.rankcore.ai",
  path: "/linux-simulator",
  legacyPrice: 1499,
  currency: "usd",
  kind: "linux_simulator_pass",
  trialDays: 7,
  days: 30,
  hours: 40,
} as const;

export const vmPlans = {
  essentials: { name: "Essentials", price: 1499 },
  specialist: { name: "Specialist", price: 1999 },
} as const;

export const distros = [
  { slug: "debian", plan: "essentials", name: "Debian", detail: "APT, shell scripting, and Linux services" },
  { slug: "ubuntu", plan: "essentials", name: "Ubuntu", detail: "Ubuntu Server administration and APT" },
  { slug: "slackware", plan: "specialist", name: "Slackware", detail: "Classic init scripts and Slackware package tools" },
  { slug: "kali", plan: "specialist", name: "Kali Linux", detail: "Linux command line and package management" },
] as const;

export type Distro = (typeof distros)[number]["slug"];

export function findDistro(value: unknown) {
  return distros.find(({ slug }) => slug === value);
}

export function isDistro(value: unknown): value is Distro {
  return findDistro(value) !== undefined;
}
