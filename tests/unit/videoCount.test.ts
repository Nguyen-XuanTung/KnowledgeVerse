import { describe, expect, it } from 'vitest';
import { v3VideoCountError } from '../../scripts/validate-v2.ts';

describe('Edition 3.0 inline videos', () => {
  it('allows quick reads with zero or one video, but not two', () => {
    expect(v3VideoCountError('quick_read', 0)).toBeUndefined();
    expect(v3VideoCountError('quick_read', 1)).toBeUndefined();
    expect(v3VideoCountError('quick_read', 2)).toContain('at most 1');
  });

  it.each(['story', 'deep_explore'] as const)('still requires a video for %s', (format) => {
    expect(v3VideoCountError(format, 0)).toContain('>= 1');
    expect(v3VideoCountError(format, 1)).toBeUndefined();
    expect(v3VideoCountError(format, 2)).toBeUndefined();
  });
});
