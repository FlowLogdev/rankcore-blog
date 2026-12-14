import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import { isIP } from 'node:net';
import { domainToASCII } from 'node:url';

export class FormRejection extends Error {
  constructor(status, reason, retryAfter = 0) {
    super(reason);
    this.status = status;
    this.retryAfter = retryAfter;
  }
}

export function reject(status, reason, retryAfter) {
  throw new FormRejection(status, reason, retryAfter);
}

export function rejection(error, action) {
  const known = error instanceof FormRejection;
  const status = known ? error.status : 503;
  console.warn(JSON.stringify({ event: 'public_form_rejected', form: action,
    reason: known ? error.message : 'dependency_unavailable', status }));
  return { status, retryAfter: known ? error.retryAfter : 0 };
}

export function cleanText(value, limit, multiline = false) {
  if (typeof value !== 'string') reject(400, 'invalid_field');
  const normalized = value.normalize('NFC').replace(/\r\n?/g, '\n').trim();
  if (normalized.length > limit || /[\u0000-\u0008\u000B-\u001F\u007F-\u009F]/u.test(normalized) ||
      (!multiline && /[\n\t\u2028\u2029]/u.test(normalized))) reject(400, 'invalid_field');
  return normalized;
}

export function cleanEmail(value) {
  const text = cleanText(value, 254);
  const [local, domain, extra] = text.split('@');
  const ascii = domainToASCII(domain ?? '');
  const labels = ascii.split('.');
  if (extra !== undefined || !local || local.length > 64 ||
      !/^[a-z0-9!#$%&'*+/=?^_\x60{|}~.-]+$/i.test(local) || /(^\.|\.\.|\.$)/.test(local) ||
      labels.length < 2 || labels.some((label) => !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label)) ||
      local.length + 1 + ascii.length > 254) reject(400, 'invalid_email');
  return local + '@' + ascii.toLowerCase();
}

const canonical = (value) => String(value).normalize('NFKC').replace(/\s+/gu, ' ').trim().toLowerCase();

export function checkSpam(name, message) {
  const person = canonical(name).replace(/[\p{Cf}\p{P}\p{Z}\s]/gu, '');
  if (person === 'robertved' || (message.match(/(?:https?:\/\/|www\.)\S+/giu) ?? []).length >= 5) {
    reject(400, 'spam_signal');
  }
}

// The edge signature is mandatory on every accepted POST, including direct origin URLs.
function clientIp(headers, action, origin, edgeSecret) {
  const envelope = headers.get('x-rankcore-form-edge') ?? '';
  const match = /^(\d{10});([a-f0-9:.]{3,45});([a-f0-9]{64})$/i.exec(envelope);
  if (!match || Math.abs(Date.now() / 1000 - Number(match[1])) > 60) reject(403, 'edge_signature_required');
  const [, timestamp, value, signature] = match;
  const expected = createHmac('sha256', edgeSecret).update(JSON.stringify([timestamp, value, action, origin])).digest();
  if (!timingSafeEqual(expected, Buffer.from(signature, 'hex'))) reject(403, 'edge_signature_required');
  const version = isIP(value ?? '');
  if (!version) reject(503, 'client_address_unavailable');
  if (version === 4) return value;
  const normalized = new URL('http://[' + value + ']').hostname.slice(1, -1);
  const mapped = /^::ffff:([0-9a-f]+):([0-9a-f]+)$/.exec(normalized);
  if (!mapped) return normalized;
  const high = parseInt(mapped[1], 16), low = parseInt(mapped[2], 16);
  return [high >> 8, high & 255, low >> 8, low & 255].join('.');
}

export async function boundedText(body, limit) {
  const chunks = [];
  let bytes = 0;
  for await (const chunk of body) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    bytes += buffer.length;
    if (bytes > limit) reject(413, 'body_too_large');
    chunks.push(buffer);
  }
  try { return new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks)); }
  catch { reject(400, 'invalid_encoding'); }
}

export async function createSubmission({ headers, action, origins, db, secret, hashKey, edgeSecret, siteverify = fetch }) {
  const origin = headers.get('origin');
  if (!origins.includes(origin)) reject(403, 'unexpected_origin');
  if (!secret || ![hashKey, edgeSecret].every((key) => /^[a-f0-9]{64}$/i.test(key ?? ''))) reject(503, 'configuration_unavailable');
  const ip = clientIp(headers, action, origin, edgeSecret);
  const hash = (namespace, parts) => createHmac('sha256', hashKey)
    .update(JSON.stringify([namespace, ...parts])).digest('hex');
  const wait = await db('public_form_limit', { p_key: hash('ip', [ip]) });
  if (!Number.isInteger(wait) || wait < 0) reject(503, 'guard_store_unavailable');
  if (wait > 0) reject(429, 'rate_limit', wait);

  return {
    async verify(token) {
      if (typeof token !== 'string' || !/^[\x21-\x7e]{1,2048}$/.test(token)) reject(403, 'missing_or_invalid_token');
      const claimed = await db('public_form_claim', {
        p_key: hash('token', [token]), p_owner: randomUUID(), p_kind: 'token',
      });
      if (claimed !== true) reject(claimed === false ? 403 : 503, claimed === false ? 'token_replay' : 'guard_store_unavailable');
      let result;
      try {
        const verified = await siteverify('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
          method: 'POST', signal: AbortSignal.timeout(5000),
          body: new URLSearchParams({ secret, response: token, remoteip: ip }),
        });
        if (!verified.ok) reject(503, 'siteverify_unavailable');
        result = await verified.json();
      } catch {
        reject(503, 'siteverify_unavailable');
      }
      if (result?.success !== true || result.hostname !== new URL(origin).hostname || result.action !== action) {
        reject(403, 'challenge_rejected');
      }
    },
    async reserve(fields) {
      const key = hash('submission', [action, ...fields.map(canonical)]);
      const owner = randomUUID();
      const claimed = await db('public_form_claim', { p_key: key, p_owner: owner, p_kind: 'submission' });
      if (claimed === false) reject(409, 'duplicate_submission');
      if (claimed !== true) reject(503, 'guard_store_unavailable');
      return {
        key,
        release: () => db('public_form_release', { p_key: key, p_owner: owner }),
      };
    },
  };
}
