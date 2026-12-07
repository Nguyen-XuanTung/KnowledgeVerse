import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const FLAGSHIP_URL = '/what-if/neu-toan-nhan-loai-cung-nhay-mot-luc';

test.describe('What If? Hub, Reader, Reading State & Responsive Accessibility', () => {
  test('explores What If hub, searches unaccented Vietnamese, opens collections, and picks random scenario', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const txt = msg.text();
        if (!txt.includes('fonts.gstatic.com') && !txt.includes('downloadable font')) {
          consoleErrors.push(txt);
        }
      }
    });

    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { name: 'Mỗi ngày, hiểu thêm một chút về thế giới.' })).toBeVisible();

    await page.goto('/what-if');
    await expect(page.getByRole('heading', { name: 'Nếu như... (What If?)' })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Bài mới & Tất cả \(\d+\)$/ })).toBeVisible();
    await expect(page.getByRole('button', { name: '30 Chủ đề (30)' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Bộ sưu tập (100)' })).toBeVisible();

    // Unaccented search inside What If hub
    const searchBox = page.getByLabel('Tìm câu hỏi Nếu như');
    await searchBox.fill('nhay cung luc');
    await expect(page.getByRole('link', { name: /toàn bộ nhân loại cùng nhảy một lúc/i }).first()).toBeVisible();
    await searchBox.fill('');

    // Open Editorial Collections tab -> pick first collection -> clear collection filter
    await page.getByRole('button', { name: 'Bộ sưu tập (100)' }).click();
    await page.getByRole('button', { name: 'Mở bộ sưu tập' }).first().click();
    await expect(page.getByLabel('Bộ sưu tập đang chọn')).toBeVisible();
    await page.getByRole('button', { name: 'Bỏ lọc bộ sưu tập' }).click();
    await expect(page.getByLabel('Bộ sưu tập đang chọn')).toHaveCount(0);

    // Random What If scenario navigates to an article page
    await page.getByRole('button', { name: 'Câu hỏi ngẫu nhiên' }).click();
    await expect(page).toHaveURL(/\/what-if\/.+/);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.waitForLoadState('networkidle');

    expect(consoleErrors).toEqual([]);
  });

  test('reads flagship What If article with CalculationBlock, Zen/Sepia modes, lightbox, video, simulation, quiz & reading state sync in Library', async ({ page }) => {
    await page.goto(FLAGSHIP_URL);
    await expect(page.getByRole('heading', { name: /toàn bộ nhân loại cùng nhảy một lúc/i })).toBeVisible();
    await expect(page.locator('#wi-assumptions')).toBeVisible();

    // Short answer toggle
    await page.getByRole('button', { name: 'Ẩn để tự nghĩ' }).click();
    await page.getByRole('button', { name: 'Xem kết quả' }).click();

    // Interactive CalculationBlock live slider update
    const calcSection = page.locator('#wi-calc section[aria-label^="Ước lượng và tính toán"]');
    await expect(calcSection).toBeVisible();
    const initialStatus = await calcSection.getByRole('status').innerText();
    const firstRange = calcSection.locator('input[type="range"]').first();
    await firstRange.fill('12');
    await firstRange.dispatchEvent('change');
    const updatedStatus = await calcSection.getByRole('status').innerText();
    expect(updatedStatus).not.toBe(initialStatus);

    // Switch to Deep reading layer & toggle Sepia + Zen modes
    await page.getByRole('tab', { name: /Chuyên sâu/ }).click();
    await expect(page.locator('#wi-deep')).toBeVisible();

    await page.getByRole('button', { name: 'Dịu mắt' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-reader-surface', 'sepia');

    await page.getByRole('button', { name: 'Chỉ đọc' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-zen-mode', 'true');
    await page.getByRole('button', { name: 'Thoát chế độ Chỉ đọc' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-zen-mode', 'false');

    // Lightbox diagram zoom & privacy-enhanced click-to-load video
    await page.getByRole('button', { name: /Phóng to/i }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByRole('button', { name: 'Đóng xem ảnh' }).click();

    expect(await page.locator('iframe').count()).toBe(0);
    await page.getByRole('button', { name: 'Xem video ngay' }).first().click();
    const iframe = page.locator('iframe').first();
    await expect(iframe).toBeVisible();
    expect(await iframe.getAttribute('src')).toContain('https://www.youtube-nocookie.com/embed/');

    // Embedded simulation & 5-part quiz
    await expect(page.locator('#wi-sim')).toBeVisible();
    await expect(page.locator('#wi-sim svg').first()).toBeVisible();

    const firstQuizRadio = page.locator('#wi-quiz [role="radio"]').first();
    await firstQuizRadio.click();
    await page.getByRole('button', { name: 'Kiểm tra đáp án' }).first().click();
    await expect(page.locator('#wi-quiz [role="status"]').first()).toBeVisible();

    // Save note
    await page.getByPlaceholder(/Ghi chú ý tưởng hoặc thắc mắc/i).fill('Bảo toàn động lượng giữ khối tâm không đổi.');
    await page.getByRole('button', { name: 'Lưu ghi chú' }).click();
    await expect(page.getByText('Bảo toàn động lượng giữ khối tâm không đổi.')).toBeVisible();

    // Mark read -> verify in Library -> unmark + mark Read Again -> verify in Library
    await page.getByRole('button', { name: 'Đánh dấu đã đọc' }).first().click();
    await expect(page.getByRole('button', { name: 'Bỏ đánh dấu đã đọc' })).toBeVisible();
    await page.goto('/library');
    await page.getByRole('button', { name: /^Đã đọc \(/ }).click();
    await expect(page.getByRole('link', { name: /toàn bộ nhân loại cùng nhảy một lúc/i }).first()).toBeVisible();

    await page.goto(FLAGSHIP_URL);
    await page.getByRole('button', { name: 'Bỏ đánh dấu đã đọc' }).click();
    await expect(page.getByRole('button', { name: 'Đánh dấu đã đọc' }).first()).toBeVisible();
    await page.getByRole('button', { name: 'Muốn đọc lại' }).click();
    await expect(page.getByRole('button', { name: 'Đã đánh dấu đọc lại' })).toBeVisible();
    await page.goto('/library');
    await page.getByRole('button', { name: /^Muốn đọc lại \(1\)/ }).click();
    await expect(page.getByRole('link', { name: /toàn bộ nhân loại cùng nhảy một lúc/i }).first()).toBeVisible();
  });

  test('verifies mobile zero horizontal overflow, dark mode, and axe-core accessibility across What If pages', async ({ page }) => {
    test.setTimeout(60000);
    const mobileViewports: Array<[number, number]> = [
      [320, 568],
      [360, 780],
      [375, 812],
      [390, 844],
      [430, 932],
    ];
    for (const [width, height] of mobileViewports) {
      await page.setViewportSize({ width, height });
      for (const route of ['/what-if', FLAGSHIP_URL]) {
        await page.goto(route);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
        expect(overflow, `Overflow detected on ${route} at ${width}x${height}`).toBe(false);
      }
    }

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/what-if');
    await expect(page.getByRole('heading', { name: 'Nếu như... (What If?)' })).toBeVisible();
    const hubAxe = await new AxeBuilder({ page }).analyze();
    expect(hubAxe.violations).toEqual([]);

    await page.getByRole('button', { name: /Chuyển sang giao diện Giấy ấm/i }).click();
    await page.getByRole('button', { name: /Chuyển sang giao diện Tối/i }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    await page.goto(FLAGSHIP_URL);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const readerAxe = await new AxeBuilder({ page }).analyze();
    expect(readerAxe.violations).toEqual([]);
  });
});
