import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.describe('KnowledgeVerse End-to-End Acceptance', () => {
  test('renders Daily Discovery homepage, reads lesson, resizes font, zooms image, answers quiz, and downloads offline pack', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Mỗi ngày, hiểu thêm một chút về thế giới.' })).toBeVisible();

    await page.getByRole('button', { name: 'Đọc nhanh', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Đọc nhanh', exact: true })).toHaveAttribute('aria-pressed', 'true');

    // Open Rayleigh Sky lesson directly
    await page.goto('/lesson/les-02-01');
    await expect(page.getByRole('heading', { name: /bầu trời có màu xanh/i })).toBeVisible();

    // Switch reading modes & font size
    await page.getByRole('tab', { name: 'Tìm hiểu chuyên sâu' }).click();
    await page.getByRole('button', { name: 'XL' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-font-size', 'xl');

    // Zoom figure lightbox
    await page.getByRole('button', { name: /Phóng to/i }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByRole('button', { name: 'Đóng xem ảnh' }).click();

    // Bookmark, save note, and download offline pack
    await page.getByRole('button', { name: 'Lưu', exact: true }).click();
    await page.getByRole('button', { name: 'Lưu ngoại tuyến' }).click();
    await expect(page.getByRole('button', { name: 'Đã lưu ngoại tuyến' })).toBeVisible();

    await page.getByPlaceholder(/Ghi lại ý chính/i).fill('Tán xạ Rayleigh tỷ lệ nghịch lũy thừa 4 của bước sóng.');
    await page.getByRole('button', { name: 'Lưu ghi chú' }).click();
    await expect(page.getByText('Tán xạ Rayleigh tỷ lệ nghịch lũy thừa 4 của bước sóng.')).toBeVisible();

    // Verify offline pack in Library
    await page.goto('/library');
    await page.getByRole('button', { name: /Quản lý ngoại tuyến/i }).click();
    await expect(page.getByRole('region', { name: 'Đọc ngoại tuyến' }).getByText(/bầu trời có màu xanh/i)).toBeVisible();

    expect(consoleErrors).toEqual([]);
  });

  test('verifies privacy-enhanced click-to-load video embed and interactive quiz feedback', async ({ page }) => {
    await page.goto('/lesson/les-01-02');
    await expect(page.getByRole('heading', { name: /Hố đen/i })).toBeVisible();
    await page.getByRole('button', { name: /Xem video \(/i }).click();

    // Iframe must NOT be loaded before user clicks
    expect(await page.locator('iframe').count()).toBe(0);
    await page.getByRole('button', { name: 'Xem video ngay' }).first().click();
    const iframe = page.locator('iframe').first();
    await expect(iframe).toBeVisible();
    const src = await iframe.getAttribute('src');
    expect(src).toContain('https://www.youtube-nocookie.com/embed/');

    // Answer first quiz question on the lesson
    const firstOption = page.locator('section[aria-label="Kiểm tra hiểu biết"] [role="radio"]').first();
    await firstOption.click();
    await page.getByRole('button', { name: 'Kiểm tra đáp án' }).first().click();
    await expect(page.getByRole('status').first()).toBeVisible();
  });

  test('runs interactive science simulation and resets defaults', async ({ page }) => {
    await page.goto('/labs/sim-36');
    await expect(page.getByRole('heading', { name: /Nghịch lý sinh nhật/i })).toBeVisible();
    await expect(page.getByText('50.73 %', { exact: true })).toBeVisible();

    const peopleSlider = page.getByLabel(/Số người trong nhóm/i);
    await peopleSlider.fill('50');
    await peopleSlider.dispatchEvent('change');
    await expect(page.getByText('97.04 %', { exact: true })).toBeVisible();

    await page.getByRole('button', { name: /Đặt lại mặc định/i }).click();
    await expect(page.getByText('50.73 %', { exact: true })).toBeVisible();
  });

  test('supports unaccented Vietnamese search and English scientific aliases', async ({ page }) => {
    await page.goto('/search', { waitUntil: 'networkidle' });
    const input = page.getByLabel('Nhập từ khóa tìm kiếm');
    await input.fill('ho den');
    await expect(page.getByRole('link', { name: /Hố đen/i }).first()).toBeVisible({ timeout: 15000 });

    await input.fill('time dilation');
    await expect(page.getByRole('link', { name: /thời gian/i }).first()).toBeVisible();
  });

  test('explores Knowledge Graph, Timelines, Sovereign Vietnam Map, Myths, and Big Questions', async ({ page }) => {
    await page.goto('/graph');
    await expect(page.getByRole('heading', { name: /Bản đồ tri thức/i })).toBeVisible();

    await page.goto('/timelines');
    await expect(page.getByRole('heading', { name: /Cỗ máy thời gian/i })).toBeVisible();

    await page.goto('/maps?id=map-17');
    await expect(page.getByRole('heading', { name: /Khám phá thế giới/i })).toBeVisible();
    await expect(page.getByText(/Hoàng Sa/i).first()).toBeVisible();
    await expect(page.getByText(/Trường Sa/i).first()).toBeVisible();

    await page.goto('/myths');
    await expect(page.getByRole('heading', { name: /Hiểu lầm phổ biến/i })).toBeVisible();

    await page.goto('/questions');
    await expect(page.getByRole('heading', { name: /Những câu hỏi lớn/i })).toBeVisible();
  });

  test('exports and imports JSON backup, toggles dark mode, and verifies responsive viewports without overflow', async ({ page }) => {
    const viewports: Array<[number, number]> = [
      [320, 568],
      [360, 780],
      [375, 812],
      [390, 844],
      [430, 932],
      [844, 390], // Landscape phone
      [768, 1024],
      [1024, 768],
      [1440, 900],
    ];
    for (const [width, height] of viewports) {
      await page.setViewportSize({ width, height });
      await page.goto('/');
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      expect(overflow).toBe(false);
    }

    // Dark mode toggle & Settings backup export + import round-trip
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/settings');
    await page.getByRole('button', { name: 'Tối Mực sâu' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: /Xuất file sao lưu/i }).click(),
    ]);
    const backupFile = path.join(os.tmpdir(), `kv-e2e-backup-${Date.now()}.json`);
    await download.saveAs(backupFile);
    expect(fs.existsSync(backupFile)).toBe(true);

    await page.locator('input[type="file"]').setInputFiles(backupFile);
    await page.getByRole('button', { name: 'Xác nhận hợp nhất bản sao' }).click();
    await expect(page.getByRole('status').filter({ hasText: /Đã khôi phục/i })).toBeVisible();
    fs.rmSync(backupFile, { force: true });
  });

  test('passes automated axe-core accessibility check on homepage', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    // The surprise card fades in over 240 ms; measure the colours at rest, not a half-transparent frame.
    await expect(page.locator('.page-loading')).toHaveCount(0);
    await page.evaluate(() => Promise.all(document.getAnimations()
      .filter((animation) => animation.effect?.getComputedTiming().endTime !== Infinity)
      .map((animation) => animation.finished.catch(() => undefined))));
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
  });
});
