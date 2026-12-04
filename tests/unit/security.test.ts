import { describe, expect, it } from 'vitest';
import {
  BoundedJsonError,
  PayloadTooLargeError,
  parseBoundedJson,
} from '../../src/domain/security/safeJson.ts';
import { UserBackupBundleSchema } from '../../src/domain/schemas/user.ts';

describe('Bounded JSON Parser & Schema Security', () => {
  it('rejects oversized payloads before deep object traversal', () => {
    const big = JSON.stringify({ data: 'x'.repeat(2000) });
    expect(() => parseBoundedJson(big, { maxBytes: 1024, maxDepth: 6 })).toThrow(PayloadTooLargeError);
  });

  it('rejects deeply nested JSON to prevent stack or algorithmic DoS', () => {
    let nested: unknown = { val: 1 };
    for (let i = 0; i < 30; i++) nested = { child: nested };
    const raw = JSON.stringify(nested);
    expect(() => parseBoundedJson(raw, { maxBytes: 65536, maxDepth: 12 })).toThrow(BoundedJsonError);
  });

  it('rejects prototype pollution keys (__proto__, constructor, prototype)', () => {
    const evil = '{"ok":true,"__proto__":{"polluted":true}}';
    expect(() => parseBoundedJson(evil, { maxBytes: 4096, maxDepth: 6 })).toThrow(BoundedJsonError);
    const ctor = '{"nested":{"constructor":{"bad":1}}}';
    expect(() => parseBoundedJson(ctor, { maxBytes: 4096, maxDepth: 6 })).toThrow(BoundedJsonError);
  });

  it('accepts bounded valid UserBackupBundle payloads', () => {
    const sample = {
      backupVersion: '1.0.0',
      exportedAt: '2026-12-05T00:00:00Z',
      preferences: {
        theme: 'dark',
        fontSize: 'md',
        srsEnabled: true,
        dailyMinutes: 15,
        preferredDomainIds: ['dom-01'],
        mutedTopicIds: [],
        boostedTopicIds: [],
        updatedAt: '2026-12-05T00:00:00Z',
      },
      progress: [],
      srsCards: [],
      notes: [],
      collections: [],
      bookmarks: [],
      watchLaterVideoIds: [],
      watchedVideoIds: [],
    };
    const parsed = parseBoundedJson(JSON.stringify(sample), { maxBytes: 65536, maxDepth: 10 });
    expect(UserBackupBundleSchema.safeParse(parsed).success).toBe(true);
  });
});
