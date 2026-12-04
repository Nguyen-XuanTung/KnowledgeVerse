export interface SafeJsonLimits {
  maxBytes: number;
  maxDepth: number;
  maxKeys?: number;
  maxArrayLength?: number;
}

export class PayloadTooLargeError extends Error {
  constructor(message = 'PAYLOAD_TOO_LARGE') {
    super(message);
    this.name = 'PayloadTooLargeError';
  }
}

export class BoundedJsonError extends Error {
  constructor(message = 'INVALID_OR_UNSAFE_JSON') {
    super(message);
    this.name = 'BoundedJsonError';
  }
}

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/**
 * Iterative (non-recursive) structural validator on JSON.parse output.
 * Enforces UTF-8 byte cap, maximum nesting depth, max array length, max total keys,
 * and rejects own prototype-pollution keys (__proto__, constructor, prototype).
 */
export function parseBoundedJson(raw: string, limits: SafeJsonLimits): unknown {
  if (typeof raw !== 'string' || !raw.trim()) {
    throw new BoundedJsonError('EMPTY_JSON');
  }
  const byteLen = new TextEncoder().encode(raw).byteLength;
  if (byteLen > limits.maxBytes) {
    throw new PayloadTooLargeError(`JSON payload (${byteLen} bytes) exceeds limit (${limits.maxBytes} bytes).`);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw) as unknown;
  } catch {
    throw new BoundedJsonError('MALFORMED_JSON');
  }

  const maxKeys = limits.maxKeys ?? 50_000;
  const maxArrayLen = limits.maxArrayLength ?? 30_000;
  const stack: Array<{ value: unknown; depth: number }> = [{ value: parsed, depth: 0 }];
  let keyCount = 0;

  while (stack.length > 0) {
    const current = stack.pop()!;
    if (current.depth > limits.maxDepth) {
      throw new BoundedJsonError(`JSON depth exceeds limit (${limits.maxDepth}).`);
    }
    const v = current.value;
    if (!v || typeof v !== 'object') continue;

    if (Array.isArray(v)) {
      if (v.length > maxArrayLen) {
        throw new BoundedJsonError(`JSON array length (${v.length}) exceeds limit (${maxArrayLen}).`);
      }
      for (let i = 0; i < v.length; i++) {
        stack.push({ value: v[i], depth: current.depth + 1 });
      }
    } else {
      const obj = v as Record<string, unknown>;
      const ownKeys = Object.keys(obj);
      keyCount += ownKeys.length;
      if (keyCount > maxKeys) {
        throw new BoundedJsonError(`JSON key count exceeds limit (${maxKeys}).`);
      }
      for (const k of ownKeys) {
        if (FORBIDDEN_KEYS.has(k)) {
          throw new BoundedJsonError(`Forbidden key "${k}" rejected.`);
        }
        stack.push({ value: obj[k], depth: current.depth + 1 });
      }
    }
  }

  return parsed;
}
