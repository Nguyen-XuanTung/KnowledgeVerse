import { describe, expect, it } from 'vitest';
import { inkOn } from '../../src/ui/utils/inkOn.ts';

describe('labels drawn on simulation shapes', () => {
  it('turns light on the dark ocean layers, where dark letters could not be read', () => {
    for (const fill of ['#0369A1', '#1E3A8A', '#0F172A', '#020617', '#78350F']) expect(inkOn(fill)).toBe('#FFFFFF');
  });

  it('stays dark on paper, pale fills and anything it cannot parse', () => {
    for (const fill of [undefined, '#FFFFFF', '#0EA5E9', '#FEF3C7', 'rgba(0,0,0,0.1)', 'none']) expect(inkOn(fill)).toBe('#111827');
  });
});
