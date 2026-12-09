export const BLOG_TOPICS = [
  { slug: "linux", label: "Linux", description: "Learn Linux commands, shell scripting, system administration, and troubleshooting.", terms: ["linux", "ubuntu", "kali", "alpine", "tmux", "nginx", "eza", "wc-sort", "ssh"] },
  { slug: "python", label: "Python", description: "Learn Python with programming tutorials, practical examples, and guides to libraries and frameworks.", terms: ["python", "fastapi", "pandas", "pyspark", "pytorch", "django", "flask"] },
  { slug: "coding", label: "Coding", description: "Learn programming, Git, APIs, databases, and software development through practical examples.", terms: ["coding", "programming", "coder", "git", "github", "swiftui", "sql", "api", "fastapi", "jwt", "jwts", "javascript", "typescript"] },
  { slug: "kubernetes", label: "Kubernetes", description: "Learn Kubernetes fundamentals, from pods and deployments to services and cluster operations.", terms: ["kubernetes", "k8s", "eks", "aks", "gke", "kubectl", "helm"] },
  { slug: "aws", label: "AWS", description: "Learn Amazon Web Services with practical guides to cloud infrastructure, auto scaling, and serverless computing.", terms: ["aws", "amazon-web-services", "eks", "ec2", "s3", "cloudwatch", "lambda"] },
  { slug: "ai", label: "AI", description: "Explore artificial intelligence, machine learning, RAG, AI agents, and tools like Claude, ChatGPT, and Gemini.", terms: ["ai", "artificial-intelligence", "machine-learning", "rag", "agentic", "claude", "chatgpt", "openai", "gemini", "anthropic", "pytorch"] },
  { slug: "claude", label: "Claude", description: "Learn how to use Anthropic Claude and Claude Code for coding, automation, and building AI agents.", terms: ["claude", "anthropic"] },
  { slug: "chatgpt", label: "ChatGPT", description: "Explore ChatGPT tutorials, prompting techniques, and practical workflows for learning, coding, and automation.", terms: ["chatgpt", "chat-gpt"] },
  { slug: "gemini", label: "Gemini", description: "Learn how to use Google Gemini and build practical projects with the Gemini API.", terms: ["gemini"] },
] as const;

export type BlogTopic = (typeof BLOG_TOPICS)[number];

export function blogTopicPath(topic: BlogTopic, page = 1): string {
  return `/blog/topics/${topic.slug}${page > 1 ? `?page=${page}` : ""}`;
}

export function blogTopicFilter(topic: BlogTopic): string {
  // Slug matching covers older posts with sparse tags. Tags let editors
  // include posts whose URLs do not mention the topic.
  const slugPattern = `(^|-)(${topic.terms.join("|")})(-|$)`;
  const tags = new Set([topic.label, ...topic.terms]);
  return `slug.match."${slugPattern}",tags.ov.{${[...tags].join(",")}}`;
}
