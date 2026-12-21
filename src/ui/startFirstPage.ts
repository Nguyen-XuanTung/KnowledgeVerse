import { contentClient } from '../infrastructure/contentClient.ts';

const PAGES: ReadonlyArray<readonly [RegExp, () => Promise<unknown>]> = [
  [/^\/$/, () => import('./pages/TodayPage.tsx')],
  [/^\/explore\/?$/, () => import('./pages/ExplorePage.tsx')],
  [/^\/category\//, () => import('./pages/CategoryPage.tsx')],
  [/^\/story\//, () => import('./pages/StoryReaderPage.tsx')],
];

/**
 * The first page's code and its index travel together, not one after the other.
 * A failure is silent here: the page asks again and tells the reader.
 */
export function startFirstPage(path: string) {
  const page = PAGES.find(([pattern]) => pattern.test(path));
  if (!page) return;
  void page[1]().catch(() => undefined);
  void contentClient.getV2Index().catch(() => undefined);
}
