export class FormRejection extends Error { status: number; retryAfter: number }
export function reject(status: number, reason: string, retryAfter?: number): never;
export class FormRejection extends Error { status: number; retryAfter: number }
export function rejection(error: unknown, action: string): { status: number; retryAfter: number };
export function boundedText(body: AsyncIterable<Uint8Array>, limit: number): Promise<string>;
export function cleanEmail(value: unknown): string;
export function createSubmission(options: {
  headers: Headers;
  action: string;
  origins: string[];
  db: (name: string, args: Record<string, string>) => Promise<unknown>;
  secret?: string;
  hashKey?: string;
  edgeSecret?: string;
}): Promise<{
  verify(token: unknown): Promise<void>;
  reserve(fields: readonly unknown[]): Promise<{ key: string; release(): Promise<unknown> }>;
}>;
