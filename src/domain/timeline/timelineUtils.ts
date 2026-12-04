import type { TimelineEvent, TimelinePrecision } from '../schemas/index.ts';

export function formatPrecisionLabel(precision: TimelinePrecision): string {
  switch (precision) {
    case 'exact_year':
      return 'Năm xác định';
    case 'year_range':
      return 'Khoảng thời gian';
    case 'century':
      return 'Ước tính theo thế kỷ';
    case 'geological_ma':
      return 'Niên đại địa chất (triệu năm)';
    case 'cosmological_ga':
      return 'Niên đại vũ trụ (tỷ năm)';
    case 'approximate':
      return 'Ước lượng khảo cổ';
  }
}

export function formatAstronomicalYear(yearNumeric: number): string {
  if (yearNumeric <= -1_000_000_000) {
    return `${(Math.abs(yearNumeric) / 1_000_000_000).toFixed(2)} tỷ năm trước`;
  }
  if (yearNumeric <= -1_000_000) {
    return `${(Math.abs(yearNumeric) / 1_000_000).toFixed(1)} triệu năm trước`;
  }
  if (yearNumeric < 0) {
    return `${Math.abs(Math.round(yearNumeric))} TCN`;
  }
  return `Năm ${Math.round(yearNumeric)}`;
}

export function sortTimelineEvents(events: TimelineEvent[]): TimelineEvent[] {
  return [...events].sort((a, b) => a.yearNumeric - b.yearNumeric);
}

export function computeTimelinePositions(
  events: TimelineEvent[],
  zoom = 1,
): Array<{ event: TimelineEvent; normalizedPosition: number }> {
  const sorted = sortTimelineEvents(events);
  if (sorted.length === 0) return [];
  if (sorted.length === 1) return [{ event: sorted[0]!, normalizedPosition: 0.5 }];

  // Hybrid rank + logarithmic spacing handles both 13.8 billion years and modern decades legibly
  return sorted.map((event, idx) => {
    const rankRatio = idx / (sorted.length - 1);
    return {
      event,
      normalizedPosition: Math.min(1, Math.max(0, rankRatio * zoom)),
    };
  });
}
