import { createHash } from "node:crypto";

/**
 * SHA-256 of the anonymous visitor id plus a salt derived from a server secret.
 * The raw visitor id and the secret are never stored.
 */
export function hashVisitor(visitorId: string, secret: string) {
  const salt = createHash("sha256").update("rc-reaction-salt:v1:").update(secret).digest();
  return createHash("sha256").update("rc-reaction:v1:").update(visitorId).update(salt).digest("hex");
}
