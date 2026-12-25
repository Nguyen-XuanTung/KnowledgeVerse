import { expect, test } from '@playwright/test';

test('keeps the lead illustration in view and connects Today to quick reads', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Mỗi ngày, hiểu thêm một chút về thế giới.' })).toBeVisible();
  const cover = page.locator('.magazine-hero-cover');
  await expect.poll(() => cover.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  expect((await cover.boundingBox())?.y).toBeLessThan(620);

  const surprise = page.getByRole('region', { name: 'Một bài bất ngờ' });
  const next = surprise.getByRole('link').first();
  await surprise.getByRole('button', { name: 'Đọc nhanh', exact: true }).click();
  const original = await next.getAttribute('href');
  await surprise.getByRole('button', { name: 'Ngẫu nhiên thú vị' }).click();
  await expect(next).not.toHaveAttribute('href', original ?? '');

  await page.getByRole('link', { name: 'Tất cả bài đọc nhanh' }).click();
  await expect(page).toHaveURL(/\/explore\?format=quick_read$/);
  await expect(page.getByRole('button', { name: 'Đọc nhanh', exact: true })).toHaveAttribute('aria-pressed', 'true');
  // The second page holds up to twelve more cards; count against the published index so
  // turning a quick read into a full story does not break the pagination check.
  const quickReads = await page.evaluate(async () => {
    const index = (await (await fetch('/content/v2/index.json')).json()) as { stories: { format: string }[] };
    return index.stories.filter((story) => story.format === 'quick_read').length;
  });
  expect(quickReads).toBeGreaterThan(12);
  const results = page.getByRole('region', { name: 'Bài viết phù hợp' });
  await expect(results.getByRole('heading', { level: 3 })).toHaveCount(12);
  await results.getByRole('button', { name: /Xem thêm/ }).click();
  await expect(results.getByRole('heading', { level: 3 })).toHaveCount(Math.min(24, quickReads));
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

test('keeps filter choices in browser history and gives empty results a recovery path', async ({ page }) => {
  await page.goto('/explore');
  const filterToggle = page.getByRole('button', { name: /^Lọc bài viết/ });
  await expect(filterToggle).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('.category-tile')).toHaveCount(16);
  await filterToggle.click();

  const format = page.getByRole('button', { name: 'Đọc nhanh', exact: true });
  const edition = page.getByRole('button', { name: 'Chỉ ấn phẩm 3.0' });
  await format.click();
  await edition.click();
  await expect(page).toHaveURL(/format=quick_read&edition=3\.0/);
  await expect(edition).toHaveAttribute('aria-pressed', 'true');

  await page.goBack();
  await expect(format).toHaveAttribute('aria-pressed', 'true');
  await expect(edition).toHaveAttribute('aria-pressed', 'false');

  await page.goto('/explore?format=quick_read&topic=chu-de-khong-co');
  await expect(page.getByRole('region', { name: 'Bài viết phù hợp' }).getByRole('status')).toContainText('Không có bài nào khớp');
  await page.getByRole('button', { name: 'Bỏ lọc' }).click();
  await expect(page).toHaveURL(/\/explore$/);
  await expect(filterToggle).toBeFocused();
  await expect(page.getByRole('region', { name: 'Bài viết phù hợp' })).toHaveCount(0);
  await expect(page.locator('.category-tile')).toHaveCount(16);
});

test.describe('when the article index cannot be loaded', () => {
  // Playwright's response injection must reach the page rather than its service worker.
  test.use({ serviceWorkers: 'block' });

  test('can retry after the index becomes available', async ({ page }) => {
    let unavailable = true;
    await page.route((url) => url.pathname === '/content/v2/index.json', (route) =>
      unavailable ? route.fulfill({ status: 503 }) : route.continue(),
    );
    await page.goto('/explore');
    await expect(page.getByRole('alert')).toHaveText('Chưa tải được mục lục bài viết.');
    unavailable = false;
    await page.getByRole('button', { name: 'Thử lại' }).click();
    await expect(page.locator('.category-tile')).toHaveCount(16);
  });
});

test('offers the last story on Today and resumes its saved reading position', async ({ page }) => {
  await page.goto('/');
  const openLead = page.getByRole('link', { name: 'Đọc ngay', exact: true });
  const storyHref = await openLead.getAttribute('href');
  await openLead.click();
  await expect(page.locator('.reader-prose')).toBeVisible();

  const readingPosition = () => page.evaluate(() => {
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    return scrollable > 0 ? window.scrollY / scrollable : 0;
  });
  // Wait for article layout and its local fonts before attempting to read from the middle.
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    window.scrollTo({ top: 0.42 * (document.documentElement.scrollHeight - window.innerHeight), behavior: 'instant' });
  });
  await expect.poll(readingPosition).toBeGreaterThan(0.3);
  const status = page.getByText(/^Đang đọc \([3-5]\d%\)$/).first();
  await expect(status).toBeAttached();
  const savedPercent = Number((await status.textContent())?.match(/(\d+)%/)?.[1]);

  await page.goto('/');
  const resume = page.getByRole('region', { name: 'Đọc tiếp', exact: true });
  const resumeLink = resume.getByRole('link').first();
  await expect(resumeLink).toHaveAttribute('href', `${storyHref}?resume=1`);
  await resumeLink.click();
  await expect(page.locator('.reader-prose')).toBeVisible();
  await expect.poll(readingPosition).toBeCloseTo(savedPercent / 100, 1);
});
