/** Stable for one day, different tomorrow. */
export function dailyHash(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}
