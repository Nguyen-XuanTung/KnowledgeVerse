import type { StoryFormat } from '../../domain/schemas/index.ts';

export function formatLabelVi(format: StoryFormat): string {
  if (format === 'quick_read') return 'Đọc nhanh';
  if (format === 'deep_explore') return 'Khám phá sâu';
  return 'Câu chuyện';
}
