import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const LONG_STORY = '/story/chuyen-lan-xuong-day-vuc-mariana';

/**
 * Lets finite entrance animations end, so axe measures the colours a reader sees at rest.
 * The surprise card on / fades in over 240 ms; a scan in that window reads a half-transparent
 * frame, and on the lightest cloth (Tương lai) that frame falls below 4.5:1.
 */
const settleAnimations = (page: Page) => page.evaluate(() => Promise.all(document.getAnimations()
  .filter((animation) => animation.effect?.getComputedTiming().endTime !== Infinity)
  .map((animation) => animation.finished.catch(() => undefined))));

const scrollY = (page: Page) => page.evaluate(() => Math.round(window.scrollY));
const horizontalOverflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

/** Longest run of characters the browser really puts on one line of body text. */
const longestLine = (page: Page) => page.locator('.reader-prose > p').evaluateAll((paragraphs) => {
  let longest = 0;
  for (const paragraph of paragraphs) {
    const walker = document.createTreeWalker(paragraph, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    const perLine = new Map<number, number>();
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      for (let i = 0; i < node.textContent!.length; i += 1) {
        range.setStart(node, i);
        range.setEnd(node, i + 1);
        const line = Math.round(range.getBoundingClientRect().bottom / 8);
        perLine.set(line, (perLine.get(line) ?? 0) + 1);
      }
    }
    longest = Math.max(longest, ...perLine.values());
  }
  return longest;
});

test('sets body text at a readable line length on tablets and desktops', async ({ page }) => {
  await page.goto(LONG_STORY);
  await expect(page.locator('.reader-prose > p').first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  for (const width of [768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const characters = await longestLine(page);
    expect(characters, `${width}px`).toBeGreaterThanOrEqual(60);
    expect(characters, `${width}px`).toBeLessThanOrEqual(80);
  }
});

test('marks the section being read in the contents without covering the text', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(LONG_STORY);
  const contents = page.getByRole('navigation', { name: 'Mục lục câu chuyện' }).filter({ visible: true });
  const target = contents.getByRole('link').nth(2);
  const id = (await target.getAttribute('href'))!.slice(1);
  await target.click();
  await expect(target).toHaveAttribute('aria-current', 'location');
  await expect(page.locator(`[id="${id}"]`)).toBeInViewport();
  await expect(contents.locator('[aria-current]')).toHaveCount(1);

  const [rail, prose] = await Promise.all([contents.boundingBox(), page.locator('.reader-prose').boundingBox()]);
  expect(rail!.x + rail!.width).toBeLessThanOrEqual(prose!.x);
});

test('gives a phone reader the whole screen and brings navigation back on the way up', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(LONG_STORY);
  await expect(page.locator('.reader-prose')).toBeVisible();
  const nav = page.getByRole('navigation', { name: 'Điều hướng di động' });
  await expect(nav).toBeInViewport();
  await page.evaluate(() => window.scrollTo({ top: 1500, behavior: 'instant' }));
  await expect(nav).not.toBeInViewport();
  await page.evaluate(() => window.scrollTo({ top: 1300, behavior: 'instant' }));
  await expect(nav).toBeInViewport();
});

test('leaves focus mode with Escape and keeps the place in the text', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(LONG_STORY);
  await page.locator('.reader-prose h2').nth(1).scrollIntoViewIfNeeded();
  await page.getByRole('button', { name: /Đọc toàn màn hình/ }).click();
  await expect(page.getByRole('button', { name: /Thoát chế độ toàn màn hình/ })).toBeVisible();
  await expect(page.getByRole('banner')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('banner')).toBeVisible();
  await expect(page.locator('.reader-prose')).toBeInViewport();
});

test('returns to the same place in a list after reading', async ({ page }) => {
  await page.goto('/explore?format=quick_read');
  const story = page.getByRole('region', { name: 'Bài viết phù hợp' }).getByRole('link').nth(6);
  await story.scrollIntoViewIfNeeded();
  const before = await scrollY(page);
  expect(before).toBeGreaterThan(0);
  await story.click();
  await expect(page.locator('.reader-prose')).toBeVisible();
  expect(await scrollY(page)).toBe(0);
  await page.goBack();
  await expect(story).toBeInViewport();
  await expect.poll(async () => Math.abs((await scrollY(page)) - before)).toBeLessThan(60);
});

test('keeps every letter of a fast typist and lets Back restore the earlier search', async ({ page }) => {
  await page.goto('/search');
  await page.getByRole('button', { name: 'pompeii' }).click();
  const box = page.getByLabel('Nhập từ khóa tìm kiếm');
  await expect(box).toHaveValue('pompeii');
  await page.getByRole('link', { name: 'Khám phá' }).filter({ visible: true }).first().click();
  await expect(page.locator('.category-tile')).toHaveCount(17);
  await page.goBack();
  await expect(box).toHaveValue('pompeii');
  await box.fill('');
  await box.focus();
  await page.keyboard.type('cap quang duoi bien');
  await expect(box).toHaveValue('cap quang duoi bien');
  await expect(page).toHaveURL(/q=cap\+quang\+duoi\+bien$/);
});

test('searches from the keyboard: slash, arrows, Escape', async ({ page }) => {
  await page.goto('/explore');
  await expect(page.locator('.category-tile')).toHaveCount(17);
  await page.keyboard.press('/');
  const box = page.getByLabel('Nhập từ khóa tìm kiếm');
  await expect(box).toBeFocused();
  await page.keyboard.type('ho den');
  await expect(page.locator('mark').filter({ hasText: 'hố đen' }).first()).toBeVisible();
  await expect(page.getByRole('status').filter({ hasText: /bài và tuyển tập/ })).toBeVisible();
  await expect(box).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('main a:focus')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(box).toBeFocused();
});

test('says when nothing matches instead of inventing results', async ({ page }) => {
  await page.goto('/search?q=zzkhongcobainao');
  await expect(page.getByRole('status').filter({ hasText: 'Không thấy kết quả' })).toBeVisible();
  await expect(page.locator('.editorial-list a')).toHaveCount(0);
  await expect(page.getByRole('main').getByRole('link', { name: 'Xem theo chuyên mục' })).toBeVisible();
});

test('ends a quick read with a finite choice', async ({ page }) => {
  await page.goto('/explore?format=quick_read');
  await page.getByRole('region', { name: 'Bài viết phù hợp' }).getByRole('link').first().click();
  await expect(page.locator('.story-reader')).toHaveAttribute('data-format', 'quick_read');
  const here = new URL(page.url()).pathname;
  const next = page.locator('.story-next');
  await next.scrollIntoViewIfNeeded();
  // One clear next story and two alternatives; the previous chapter, if any, is a way back.
  const links = next.locator('.story-next-lead a, .story-card h3 a');
  await expect(links).toHaveCount(3);
  const paths = await links.evaluateAll((items) => items.map((item) => new URL((item as HTMLAnchorElement).href).pathname));
  expect(new Set([...paths, here]).size).toBe(4);
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(links).toHaveCount(3);
});

test.describe('when an archive list cannot be loaded', () => {
  // The request must reach the test's network, not a worker's cache.
  test.use({ serviceWorkers: 'block' });

  test('says so, offers a retry and never reports the list as empty', async ({ page }) => {
    for (const [route, file, title] of [
      ['/myths', 'myths', 'Hiểu lầm phổ biến'],
      ['/videos', 'registries', 'Thư viện video'],
    ] as const) {
      const url = `**/content/${file}.json*`;
      await page.route(url, (request) => request.abort());
      await page.goto(route);
      await expect(page.getByRole('heading', { level: 1 })).toContainText(title);
      await expect(page.getByRole('alert')).toContainText('Chưa tải được');
      await expect(page.getByText(/(^|\s)0 nhận định|\(0\)/)).toHaveCount(0);
      await page.unroute(url);
      await page.getByRole('button', { name: 'Thử lại' }).click();
      await expect(page.locator('main article').first()).toBeVisible();
    }
  });
});

test('opens lists even when the browser never answers about local storage', async ({ page }) => {
  await page.addInitScript(() => {
    // An open request that neither succeeds nor fails, as when another tab holds an upgrade.
    IDBFactory.prototype.open = () => new EventTarget() as IDBOpenDBRequest;
  });
  await page.goto('/category/sinh-vat-ky-la');
  await expect(page.locator('.story-card a').first()).toBeVisible();
  await page.goto('/');
  await expect(page.locator('.magazine-hero-cover')).toBeVisible();
  await page.goto('/explore');
  await expect(page.locator('.category-tile')).toHaveCount(17);
});

for (const route of ['/lesson/les-02-01', '/what-if/neu-toan-nhan-loai-cung-nhay-mot-luc']) {
  test(`opens the archive article with its question and shows the chosen depth on ${route}`, async ({ page }) => {
    await page.goto(route);
    const title = page.getByRole('heading', { level: 1 });
    await expect(title).toBeVisible();
    const sizes = page.getByRole('button', { name: 'XL', exact: true });
    expect((await title.boundingBox())!.y).toBeLessThan((await sizes.boundingBox())!.y);

    const background = (name: RegExp) => page.getByRole('tab', { name }).evaluate((tab) => getComputedStyle(tab).backgroundColor);
    const deep = page.getByRole('tab', { name: /chuyên sâu/i });
    await expect(deep).toHaveText(/\(\d+ phút\)/);
    await deep.click();
    await expect(deep).toHaveAttribute('aria-selected', 'true');
    await expect.poll(async () => (await background(/chuyên sâu/i)) !== (await background(/^Khám phá/))).toBe(true);
  });
}

test('names the page when an archive article does not exist', async ({ page }) => {
  await page.goto('/lesson/khong-co-bai-nay');
  await expect(page.getByRole('heading', { level: 1, name: 'Không tìm thấy bài học này' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Về trang Khám phá' })).toBeVisible();
});

test.describe('across the main pages', () => {
  const ROUTES = [
    '/', '/explore', '/category/sinh-vat-ky-la', LONG_STORY, '/search?q=ho%20den', '/anthologies',
    '/anthology/tu-day-dai-duong-den-ria-vu-tru', '/library', '/settings', '/videos', '/myths', '/questions', '/timelines', '/labs',
  ];

  const GROUPS = [ROUTES.slice(0, 5), ROUTES.slice(5, 10), ROUTES.slice(10)];

  for (const theme of ['light', 'dark'] as const) for (const routes of GROUPS) {
    test(`has no automatic accessibility violations in the ${theme} theme from ${routes[0]}`, async ({ page, browserName }) => {
      // Measured on the 3.0 release build too: repeated axe scans crash Playwright's Firefox at random.
      // The home page and What If scans in the other specs still run there.
      test.skip(browserName === 'firefox', 'axe crashes this Firefox build');
      test.setTimeout(90_000);
      await page.addInitScript((value) => localStorage.setItem('kv_theme', value), theme);
      for (const route of routes) await test.step(route, async () => {
        await page.goto(route);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        await expect(page.locator('.page-loading')).toHaveCount(0);
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        await settleAnimations(page);
        const { violations } = await new AxeBuilder({ page }).exclude('iframe').analyze();
        expect(violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`), route).toEqual([]);
      });
    });
  }

  for (const routes of GROUPS) test(`never scrolls sideways from 320 to 1920 pixels from ${routes[0]}`, async ({ page }) => {
    test.setTimeout(90_000);
    for (const route of routes) {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(route);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expect(page.locator('.page-loading')).toHaveCount(0);
      for (const width of [320, 360, 390, 430, 768, 1024, 1440, 1920]) {
        await page.setViewportSize({ width, height: 900 });
        await expect.poll(() => horizontalOverflow(page), `${route} at ${width}px`).toBeLessThanOrEqual(0);
      }
    }
  });
});
