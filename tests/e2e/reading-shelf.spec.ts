import { expect, test } from '@playwright/test';

test.describe('reading shelf', () => {
  test.use({ serviceWorkers: 'block' });

  test('leaves all content indices alone until a new reader asks for the totals', async ({ page }) => {
    const indexRequests = new Set<string>();
    page.on('request', (request) => {
      const path = new URL(request.url()).pathname;
      if (path === '/content/v2/index.json' || path === '/content/lessons-index.json' || path === '/content/what-if/index.json') {
        indexRequests.add(path);
      }
    });

    await page.goto('/library', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { name: 'Thư viện', exact: true })).toBeVisible();
    await expect(page.getByText('Chưa có bài nào được lưu')).toBeVisible();
    expect(indexRequests.size).toBe(0);

    await page.getByText('Thống kê đọc', { exact: true }).click();
    await expect(page.getByText('Bài khám phá đã đọc', { exact: true })).toBeVisible();
    await expect(page.getByText('Chưa ghi nhận', { exact: true })).toBeVisible();
    await expect.poll(() => indexRequests.size).toBe(3);
  });

  test('keeps current bookmarks and notes available when the legacy indices fail', async ({ page }) => {
    await page.route((url) => url.pathname === '/content/lessons-index.json' || url.pathname === '/content/what-if/index.json',
      (route) => route.fulfill({ status: 503 }));

    await page.goto('/story/chuyen-lan-xuong-day-vuc-mariana');
    const title = await page.getByRole('heading', { level: 1 }).textContent();
    await page.getByRole('button', { name: 'Lưu', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Đã lưu', exact: true })).toBeVisible();
    const text = 'Cần nhớ phép so sánh với đỉnh Everest.';
    await page.getByPlaceholder(/Viết cảm nghĩ/i).fill(text);
    await page.getByRole('button', { name: 'Lưu ghi chú' }).click();
    await expect(page.getByText(text, { exact: true })).toBeVisible();

    await page.goto('/library');
    await expect(page.getByRole('region', { name: 'Bài đã lưu' }).getByRole('link', { name: title ?? 'Mariana', exact: true })).toBeVisible();
    await page.getByRole('button', { name: /^Ghi chú \(/ }).click();
    const notes = page.getByRole('region', { name: 'Ghi chú đã lưu' });
    await expect(notes.getByText(text, { exact: true })).toBeVisible();
    await expect(notes.getByText('Bài khám phá', { exact: true })).toBeVisible();

    await page.getByText('Thống kê đọc', { exact: true }).click();
    await expect(page.getByText('Chưa có mục lục', { exact: true })).toHaveCount(2);
    await expect(notes.getByText(text, { exact: true })).toBeVisible();
  });
});

test('keeps covers below the first screen off the critical path', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const hero = page.locator('.magazine-hero-cover');
  await expect.poll(() => hero.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  const shelf = page.getByRole('region', { name: 'Chuyện kể bằng hình' }).locator('img').first();
  await expect(shelf).toBeAttached();
  expect(await shelf.getAttribute('src')).toBeNull();
  await shelf.scrollIntoViewIfNeeded();
  await expect.poll(() => shelf.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
});
