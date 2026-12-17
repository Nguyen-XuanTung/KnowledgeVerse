import { expect, test } from '@playwright/test';

const book = '/anthology/tu-day-dai-duong-den-ria-vu-tru';

test('resumes the most recently read chapter even when the first chapter is unread', async ({ page }) => {
  await page.goto(book);
  const chapters = page.getByRole('region', { name: 'Mục lục' }).getByRole('link');
  await expect(chapters).toHaveCount(5);
  const third = await chapters.nth(2).getAttribute('href');
  expect(third).toContain('?anthology=');
  await chapters.nth(2).click();
  await expect(page.locator('.reader-prose')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.locator(`a[href="${book}"]`).first().evaluate((link) => {
    // Return as soon as the browser delivers the scroll, before the delayed write.
    window.addEventListener('scroll', () => (link as HTMLAnchorElement).click(), { once: true });
    window.scrollTo({ top: (document.documentElement.scrollHeight - innerHeight) * 0.45, behavior: 'instant' });
  });
  await expect(page).toHaveURL(book);
  const resume = page.getByRole('link', { name: 'Đọc tiếp chương 3' });
  await expect(resume).toHaveAttribute('href', `${third}&resume=1`);
  await resume.click();
  await expect(page.locator('.reader-prose')).toBeVisible();
  await expect.poll(() => page.evaluate(() => scrollY / (document.documentElement.scrollHeight - innerHeight))).toBeCloseTo(0.45, 2);
});

test('keeps one active navigation label and all chapters reachable at tablet width', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto('/anthologies');
  await expect(page.locator('.anthology-card')).toHaveCount(14);
  await page.evaluate(() => document.fonts.ready);
  const navigation = page.getByRole('navigation', { name: 'Điều hướng chính' });
  const labels = navigation.locator('a span');
  await expect(labels).toHaveCount(4);
  expect(await labels.evaluateAll((items) => items.every((el) =>
    el.getBoundingClientRect().height < 1.5 * parseFloat(getComputedStyle(el).lineHeight),
  ))).toBe(true);
  await page.evaluate(() => { document.documentElement.style.fontSize = '125%'; });
  const mobile = page.getByRole('navigation', { name: 'Điều hướng di động' });
  await expect(mobile).toBeInViewport();
  await page.locator('.anthology-card').last().scrollIntoViewIfNeeded();
  await expect(mobile).toBeInViewport();
  await page.evaluate(() => { document.documentElement.style.fontSize = ''; });
  await page.locator('.anthology-card').first().click();
  await expect(navigation.locator('[aria-current="page"]')).toHaveText('Tuyển tập');
  await expect(page.getByRole('heading', { name: 'Mục lục' })).toBeInViewport();
  await page.getByRole('link', { name: 'Đọc từ chương 1' }).click();
  await expect(page).toHaveURL(/\/story\/.+\?anthology=/);
  await expect(navigation.locator('[aria-current="page"]')).toHaveText('Tuyển tập');
});

test('opens a book without storage and keeps save actions disabled', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => {
    Object.defineProperty(window, 'indexedDB', { get() { throw new DOMException('Blocked', 'SecurityError'); } });
  });
  await page.goto('/anthology/ant-11');
  await expect(page.getByRole('button', { name: 'Lưu tuyển tập' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Lưu ngoại tuyến' })).toBeDisabled();
  await page.getByRole('link', { name: 'Đọc từ chương 1' }).click();
  await expect(page.locator('.reader-prose')).toBeVisible();
  expect(errors).toEqual([]);
});

test.describe('anthology assets', () => {
  test.use({ serviceWorkers: 'block' });

  test('falls back to the original cover and never reports a missing chapter as saved', async ({ page }) => {
    let requestedThumbnail = false;
    await page.route('**/media/covers/*.webp', (route) => {
      requestedThumbnail = true;
      return route.abort();
    });
    await page.route('**/content/v2/categories/*.json', (route) => route.abort());
    await page.goto(book);
    const image = page.locator('main header img');
    await expect.poll(() => image.evaluate((el: HTMLImageElement) =>
      el.complete && el.naturalWidth > 0 && el.currentSrc === el.src,
    )).toBe(true);
    expect(requestedThumbnail).toBe(true);
    await page.getByRole('button', { name: 'Lưu ngoại tuyến' }).click();
    await expect(page.getByText(/Chưa lưu đủ các chương/)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Tải lại' })).toBeEnabled();
    await expect(page.getByRole('button', { name: 'Đã lưu ngoại tuyến' })).toHaveCount(0);
  });
});
