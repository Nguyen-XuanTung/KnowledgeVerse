const DARK = '#111827';
const LIGHT = '#FFFFFF';

function luminance(hex: string): number {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => {
    const value = parseInt(hex.slice(at, at + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** The label colour that reads better on a filled shape. Anything but #RRGGBB is treated as paper. */
export function inkOn(fill?: string): string {
  if (!fill || !/^#[0-9a-f]{6}$/i.test(fill)) return DARK;
  const ground = luminance(fill) + 0.05;
  return 1.05 / ground > ground / (luminance(DARK) + 0.05) ? LIGHT : DARK;
}
