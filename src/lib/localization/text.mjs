import { createHash } from "node:crypto";

// Match technical names, syntax, and identifiers before translating prose.
// Add product names here when publishing articles about a new tool.
const terms = [
  "RankCore.AI", "RankCore AI", "RankCore", "ChatGPT", "OpenAI", "Claude", "Anthropic", "Gemini",
  "Python", "CPython", "JavaScript", "TypeScript", "Node.js", "React", "Next.js", "FastAPI", "Django",
  "Linux", "Kali Linux", "Ubuntu", "Debian", "Slackware", "Windows", "macOS", "PowerShell", "Bash",
  "Retrieval-Augmented Generation", "Agentic AI", "Machine Learning", "GitHub", "Git", "Docker",
  "Kubernetes", "Vercel", "Cloudflare", "Supabase", "PostgreSQL", "Postgres", "MongoDB", "Redis",
  "Splunk", "Metasploit", "Burp Suite", "Nmap", "Wireshark", "Pandas", "NumPy", "Pyodide", "Tachyon",
  "systemd", "Buildroot", "v86", "WebAssembly", "Web Worker", "OAuth", "Stripe", "YouTube",
  "JSON", "YAML", "HTML", "CSS", "CLI", "SDK", "API", "APIs", "REST", "GraphQL", "SQL", "SQLi",
  "AI", "SEO", "LLM", "LLMs", "RAG", "PDF", "ZIP", "HTTP", "HTTPS", "TCP", "UDP", "SSH", "DNS",
  "CPU", "GPU", "RAM", "VM", "VMs", "UUID", "URL", "URLs", "AWS", "GCP", "Azure",
  "vector database", "embeddings", "prompt engineering", "fine-tuning", "webhook", "webhooks",
  "reverse proxy", "zero-day", "sandbox", "sandboxing", "stack trace", "flame graph",
];
const glossary = [...new Set(terms.flatMap((term) => [term, term.toLowerCase()]))].sort((a, b) => b.length - a.length)
  .map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
const protectedPattern = new RegExp([
  "https?://[^\\s<>]+",
  "\\b[\\w.-]+@[\\w.-]+\\.[A-Za-z]{2,}\\b",
  "(?<![\\w/])(?:--?[A-Za-z][\\w-]*|(?:~?/|\\.\\.?/)[\\w./-]+)",
  "\\b(?:[A-Za-z_][\\w.-]*\\([^()\\n]*\\)|[a-zA-Z]+_[\\w_]+|[a-z][a-z0-9]*[A-Z][A-Za-z0-9]*)",
  "\\b[\\w.-]+\\.(?:py|sh|js|ts|json|yml|yaml|md|txt|ipynb|zip|pdf|html|css)\\b",
  "\\b(?:[A-Z][A-Z0-9]{1,}[-_]\\d[\\w-]*|v?\\d+(?:\\.\\d+)+)\\b",
  "\\b(?:" + glossary + ")\\b",
].join("|"), "g");
const sentences = new Intl.Segmenter("en", { granularity: "sentence" });

export function translationKey(source) {
  return createHash("sha256").update(source).digest("hex").slice(0, 24);
}

export function translationUnits(text) {
  return [...sentences.segment(text)].map(({ segment }) => segment);
}

export function maskTerms(text) {
  const terms = [];
  const masked = text.replace(protectedPattern, (term) => {
    terms.push(term);
    return `ZXQ${terms.length}QXZ`;
  });
  return { masked, terms };
}

export function translatable(source) {
  return /[a-z]{2}/i.test(maskTerms(source).masked.replace(/ZXQ\d+QXZ/g, ""));
}

export function walkMarkdownText(node, mapText) {
  if (node.type === "text") node.value = mapText(node.value);
  if (node.type === "image" || node.type === "imageReference") {
    if (node.alt) node.alt = mapText(node.alt);
  }
  for (const child of node.children ?? []) walkMarkdownText(child, mapText);
}
