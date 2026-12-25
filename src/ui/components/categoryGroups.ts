import type { CategoryIdV2, CategoryV2 } from '../../domain/schemas/index.ts';

interface CategoryGroup {
  id: string;
  title: string;
  note: string;
  categoryIds: readonly CategoryIdV2[];
}

/** Display order only; content keeps its own order field. */
const CATEGORY_GROUPS: readonly CategoryGroup[] = [
  {
    id: 'dat-nuoc-minh',
    title: 'Đất nước mình',
    note: 'Hang động, sinh vật, cổ vật và tiếng nói ngay quanh ta.',
    categoryIds: ['viet-nam-ky-thu'],
  },
  {
    id: 'cau-hoi',
    title: 'Bắt đầu từ một câu hỏi',
    note: 'Giả định, nghịch lý và những điều tưởng đã biết chắc.',
    categoryIds: ['neu-nhu', 'tai-sao-lai-the', 'nghich-ly', 'nghe-vo-ly', 'hieu-sai', 'chua-co-loi-giai'],
  },
  {
    id: 'tu-nhien',
    title: 'Tự nhiên và vũ trụ',
    note: 'Từ thứ không nhìn thấy được đến rìa bầu trời.',
    categoryIds: ['vu-tru-ton-tai', 'sinh-vat-ky-la', 'the-gioi-vo-hinh'],
  },
  {
    id: 'con-nguoi',
    title: 'Con người, xưa và nay',
    note: 'Trí óc, lịch sử, tiền bạc và vài lần may mắn.',
    categoryIds: ['bo-nao-ky-la', 'the-gioi-da-tung', 'phat-minh-tinh-co', 'tien-bac-cuoc-song'],
  },
  {
    id: 'quanh-ta',
    title: 'Những thứ quanh ta',
    note: 'Đồ vật và hệ thống ta dùng mỗi ngày, rồi sẽ đi về đâu.',
    categoryIds: ['the-gioi-van-hanh', 'binh-thuong-la-thuong', 'tuong-lai'],
  },
];

export interface ShelvedGroup extends Omit<CategoryGroup, 'categoryIds'> {
  categories: CategoryV2[];
}

/** A category missing from the map above still gets a place on the last shelf. */
export function shelveCategories(categories: readonly CategoryV2[]): ShelvedGroup[] {
  const byId = new Map(categories.map((category) => [category.id, category]));
  const groups = CATEGORY_GROUPS.map(({ categoryIds, ...group }) => ({
    ...group,
    categories: categoryIds.flatMap((id) => {
      const category = byId.get(id);
      byId.delete(id);
      return category ? [category] : [];
    }),
  }));
  groups.at(-1)?.categories.push(...byId.values());
  return groups.filter((group) => group.categories.length > 0);
}

export interface StoryShelf<T> {
  id: string;
  title: string;
  stories: T[];
}

/**
 * Splits a category's stories onto its editor-made themes, in the order the themes list them.
 * A story no theme names still shows, on a last shelf, so nothing published ever disappears.
 */
export function shelveStories<T extends { id: string }>(
  themes: NonNullable<CategoryV2['themes']>,
  stories: readonly T[],
): StoryShelf<T>[] {
  const byId = new Map(stories.map((story) => [story.id, story]));
  const shelves = themes.map((theme) => ({
    id: theme.id,
    title: theme.title,
    stories: theme.storyIds.flatMap((id) => {
      const story = byId.get(id);
      byId.delete(id);
      return story ? [story] : [];
    }),
  }));
  if (byId.size > 0) shelves.push({ id: 'cac-bai-khac', title: 'Các bài khác', stories: [...byId.values()] });
  return shelves.filter((shelf) => shelf.stories.length > 0);
}
