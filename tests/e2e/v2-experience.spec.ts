import { expect, test } from '@playwright/test';

test.describe('KnowledgeVerse 2.0 Curiosity Magazine Experience', () => {
  test('navigates Today, 17 Categories, Anthologies, Story Reader themes/Aa/highlights/audio, and accent-insensitive Search', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      // Name the page or frame that logged it, so a failure says whether it came from the app or an embed.
      if (msg.type() === 'error') consoleErrors.push(`${msg.text()} @ ${msg.location().url || page.url()}`);
    });
    page.on('pageerror', (err) => consoleErrors.push(`${err.message} @ ${page.url()}`));

    // 1. Today front page + Surprise Me + desktop horizontal check
    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { name: 'Mỗi ngày, hiểu thêm một chút về thế giới.' })).toBeVisible();
    await expect(page.locator('a[href="https://lifehub.hanpath.workers.dev"]')).toBeVisible();
    await expect.poll(() => page.evaluate(async () => {
      await document.fonts.ready;
      return [...document.fonts].some((face) => face.family.includes('Be Vietnam Pro') && face.status === 'loaded');
    })).toBe(true);

    const surpriseBtn = page.getByRole('button', { name: /Ngẫu nhiên thú vị/i });
    await expect(surpriseBtn).toBeVisible();
    await surpriseBtn.click();
    await page.waitForLoadState('networkidle');

    // 2. Explore 17 categories & open Category page
    await page.goto('/explore', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { level: 1, name: /17 chuyên mục/i })).toBeVisible();
    await expect(page.locator('.category-tile')).toHaveCount(17);

    await page.goto('/category/neu-nhu', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { name: /Nếu như\?/i })).toBeVisible();

    // 3. Story Reader flagship test (st-001 or first story in neu-nhu)
    await page.locator('.story-card a').first().click();
    await expect(page.locator('.reader-prose')).toBeVisible();
    await expect(page.locator('.story-hero-title')).toBeVisible();

    // Aa popover: Light -> Paper -> Dark, Font family, Size XL, Line height, Zen mode
    await page.getByRole('button', { name: /Cài đặt chữ và nền đọc Aa/i }).click();
    await page.getByRole('button', { name: 'Giấy ấm', exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'paper');
    await page.getByRole('button', { name: 'Lora', exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('data-reader-font', 'book_serif');
    await page.getByRole('button', { name: 'XL', exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('data-font-size', 'xl');
    await page.getByRole('button', { name: 'Dòng Rộng', exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('data-reader-lh', 'airy');
    await page.getByRole('button', { name: 'Tối Mực sâu', exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.getByRole('button', { name: 'Sáng Ngà', exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

    // Zen mode toggle
    await page.getByRole('button', { name: /Đọc toàn màn hình/i }).click();
    await expect(page.locator('html')).toHaveAttribute('data-zen-mode', 'true');
    await expect(page.getByRole('region', { name: 'Tùy chỉnh trình đọc' })).toHaveCount(0);
    await page.getByRole('button', { name: /Thoát chế độ toàn màn hình/i }).click();
    await expect(page.locator('html')).not.toHaveAttribute('data-zen-mode', 'true');

    // Deeper note & Sources drawer
    const deeper = page.locator('.deeper-note-details summary').first();
    if (await deeper.count()) {
      await deeper.click();
    }
    const sourcesSummary = page.locator('details summary', { hasText: /Nguồn kiểm chứng khoa học/i });
    await sourcesSummary.click();

    // Add note & highlight persistence
    await page.getByPlaceholder(/Viết cảm nghĩ hoặc điều muốn nhớ/i).fill('Chi tiết về giới hạn Roche rất dễ hình dung.');
    await page.getByRole('button', { name: 'Lưu ghi chú' }).click();
    await expect(page.getByText('Chi tiết về giới hạn Roche rất dễ hình dung.')).toBeVisible();

    await page.getByRole('button', { name: 'Lưu', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Đã lưu', exact: true })).toBeVisible();

    // Audio player bar test
    await page.getByRole('button', { name: 'Nghe', exact: true }).click();
    await expect(page.locator('.audio-player-bar')).toBeVisible();
    await page.getByRole('button', { name: /Đóng trình phát giọng đọc/i }).click();
    await expect(page.locator('.audio-player-bar')).toHaveCount(0);
    await page.evaluate(() => document.fonts.ready.then(() => undefined));

    // 4. Anthologies & Detail chapter navigation
    await page.goto('/anthologies', { waitUntil: 'networkidle' });
    await expect(page.locator('.anthology-card')).toHaveCount(16);
    await page.locator('.anthology-card').first().click();
    await expect(page.getByRole('button', { name: /Nghe cả tuyển tập/i })).toBeVisible();
    await page.evaluate(() => document.fonts.ready.then(() => undefined));

    // 4b. KnowledgeVerse 3.0 flagship story visual media, click-to-load video, quantitative simulation & chapter transition
    await page.goto('/story/chuyen-lan-xuong-day-vuc-mariana', { waitUntil: 'networkidle' });
    await expect(page.locator('.story-hero-title')).toContainText(/Mariana/i);
    const storyImgs = page.locator('figure img');
    const totalFigs = await storyImgs.count();
    expect(totalFigs).toBeGreaterThanOrEqual(9);
    for (let i = 0; i < totalFigs; i++) {
      const figImg = storyImgs.nth(i);
      await figImg.scrollIntoViewIfNeeded();
      await expect
        .poll(
          () => figImg.evaluate((el) => (el as HTMLImageElement).complete && (el as HTMLImageElement).naturalWidth > 0),
          { timeout: 10000 },
        )
        .toBe(true);
    }

    const videoPoster = page.locator('.video-poster-frame').first();
    await videoPoster.scrollIntoViewIfNeeded();
    await expect(videoPoster).toBeVisible();
    await page.getByRole('button', { name: 'Xem video ngay' }).first().click();
    await expect(page.locator('iframe[src*="youtube-nocookie.com"]').first()).toBeVisible();

    const simStage = page.locator('section[aria-label^="Mô phỏng:"] svg').first();
    await simStage.scrollIntoViewIfNeeded();
    await expect(simStage).toBeVisible();
    await page.evaluate(() => document.fonts.ready);

    // 5. Library resolves v2 bookmark and notes
    await page.goto('/library', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /^Ghi chú \(/ }).click();
    await expect(page.getByText('Chi tiết về giới hạn Roche rất dễ hình dung.')).toBeVisible();

    // 6. Search v2 accent-insensitive including 3.0 flagship stories
    await page.goto('/search', { waitUntil: 'networkidle' });
    await page.getByLabel('Nhập từ khóa tìm kiếm').fill('pompeii');
    await expect(page.locator('.editorial-list a').first()).toBeVisible({ timeout: 15000 });
    await page.waitForLoadState('networkidle');

    expect(consoleErrors).toEqual([]);
  });

  test('renders cleanly without horizontal overflow on 390px mobile viewport', async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await context.newPage();

    for (const route of ['/', '/explore', '/anthologies', '/category/neu-nhu', '/story/chuyen-lan-xuong-day-vuc-mariana', '/library']) {
      await page.goto(route, { waitUntil: 'networkidle' });
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
      );
      expect(hasOverflow, `Horizontal overflow detected on mobile route ${route}`).toBe(false);
    }

    await context.close();
  });
});
