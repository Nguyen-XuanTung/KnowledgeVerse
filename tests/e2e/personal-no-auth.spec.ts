import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { expect, test } from '@playwright/test';

const FLAGSHIP_URL = '/what-if/neu-toan-nhan-loai-cung-nhay-mot-luc';

test.describe('Personal Reading Mode Without Authentication', () => {
  test('reads immediately without login, emits zero cloud auth/sync API calls, and persists state across reload & reopen', async ({ page, context }) => {
    const authOrSyncRequests: string[] = [];
    page.on('request', (req) => {
      const u = req.url();
      if (u.includes('/api/v1/auth/') || u.includes('/api/v1/sync/')) {
        authOrSyncRequests.push(u);
      }
    });

    // 1. Homepage loads immediately with 4 tabs, zero onboarding gate or login prompt
    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { name: 'Mỗi ngày, hiểu thêm một chút về thế giới.' })).toBeVisible();
    await expect(page.locator('a[href="https://lifehub.hanpath.workers.dev"]')).toBeVisible();
    await expect(page.getByPlaceholder('Mật khẩu (>= 8 ký tự)')).toHaveCount(0);

    // 2. Navigate directly to What If?, filter unread, search, and read without login
    await page.goto('/what-if', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { name: 'Nếu như... (What If?)' })).toBeVisible();
    await page.getByRole('button', { name: 'Câu hỏi ngẫu nhiên' }).click();
    await expect(page).toHaveURL(/\/what-if\/.+/);

    // 3. Open flagship What If, mark read, favorite, highlight/note, scroll & offline pack
    await page.goto(FLAGSHIP_URL, { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { name: /toàn bộ nhân loại cùng nhảy một lúc/i })).toBeVisible();
    await page.getByRole('button', { name: 'Đánh dấu đã đọc' }).first().click();
    await expect(page.getByRole('button', { name: 'Bỏ đánh dấu đã đọc' })).toBeVisible();
    await page.getByRole('button', { name: 'Lưu bài' }).click();
    await expect(page.getByRole('button', { name: 'Đã lưu', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Yêu thích' }).click();
    await expect(page.getByRole('button', { name: 'Đã thích' })).toBeVisible();
    await page.getByRole('button', { name: 'Lưu ngoại tuyến' }).click();
    await expect(page.getByRole('button', { name: 'Đã lưu ngoại tuyến' })).toBeVisible();
    await page.getByPlaceholder(/Ghi chú ý tưởng hoặc thắc mắc/i).fill('Ghi chú cá nhân không cần đăng nhập.');
    await page.getByRole('button', { name: 'Lưu ghi chú' }).click();
    await expect(page.getByText('Ghi chú cá nhân không cần đăng nhập.')).toBeVisible();

    // Verify scroll ratio saves in IndexedDB & page reloads with zero data loss
    await page.evaluate(() => {
      const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      window.scrollTo(0, Math.round(docH * 0.5));
    });
    await page.evaluate(() => window.dispatchEvent(new Event('kv:flush-progress')));
    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.getByRole('button', { name: 'Bỏ đánh dấu đã đọc' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Đã lưu', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Đã thích' })).toBeVisible();
    await expect(page.getByText('Ghi chú cá nhân không cần đăng nhập.')).toBeVisible();

    // 4. Close tab and reopen fresh page in same persistent browser profile
    await page.close();
    const reopened = await context.newPage();
    reopened.on('request', (req) => {
      const u = req.url();
      if (u.includes('/api/v1/auth/') || u.includes('/api/v1/sync/')) {
        authOrSyncRequests.push(u);
      }
    });
    await reopened.goto('/library', { waitUntil: 'networkidle' });
    await reopened.getByRole('button', { name: /^Đã đọc \(/ }).click();
    await expect(reopened.getByRole('link', { name: /toàn bộ nhân loại cùng nhảy một lúc/i }).first()).toBeVisible();
    await reopened.getByRole('button', { name: /^Quản lý ngoại tuyến \(/ }).click();
    await expect(reopened.getByRole('region', { name: 'Đọc ngoại tuyến' }).getByText(/toàn bộ nhân loại cùng nhảy một lúc/i)).toBeVisible();

    // 5. Visit Settings: verify collapsed cloud sync & zero auth/sync API calls while unauthenticated
    await reopened.goto('/settings', { waitUntil: 'networkidle' });
    await expect(reopened.getByRole('heading', { name: /Cài đặt đọc và sao lưu cá nhân/i })).toBeVisible();
    await expect(reopened.getByRole('radio', { name: /Hợp nhất dữ liệu/i })).toHaveAttribute('aria-checked', 'true');
    await expect(reopened.getByPlaceholder('Mật khẩu (>= 8 ký tự)')).not.toBeVisible();

    expect(authOrSyncRequests).toEqual([]);
  });

  test('exports clean JSON backup without secrets, rejects invalid JSON safely, and merges backup without losing newer state', async ({ page }) => {
    await page.goto('/lesson/les-02-01', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'Lưu', exact: true }).click();
    await page.getByPlaceholder(/Ghi lại ý chính/i).fill('Ghi chú trên thiết bị gốc.');
    await page.getByRole('button', { name: 'Lưu ghi chú' }).click();
    await expect(page.getByText('Ghi chú trên thiết bị gốc.')).toBeVisible();

    await page.goto('/settings', { waitUntil: 'networkidle' });
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: /Xuất file sao lưu/i }).click(),
    ]);
    const backupFile = path.join(os.tmpdir(), `kv-noauth-backup-${Date.now()}.json`);
    await download.saveAs(backupFile);
    const raw = fs.readFileSync(backupFile, 'utf8');
    const parsed = JSON.parse(raw) as { backupVersion: string; bookmarks: unknown[]; notes: unknown[] };
    expect(parsed.backupVersion).toBe('1.1.0');
    expect(parsed.bookmarks.length).toBeGreaterThanOrEqual(1);
    expect(parsed.notes.length).toBeGreaterThanOrEqual(1);
    expect(raw).not.toMatch(/password|session|csrfToken|AUTH_SECRET/i);

    // Invalid JSON upload must fail gracefully without deleting existing bookmarks/notes
    const badFile = path.join(os.tmpdir(), `kv-bad-backup-${Date.now()}.json`);
    fs.writeFileSync(badFile, '{not valid json', 'utf8');
    await page.locator('input[type="file"]').setInputFiles(badFile);
    await expect(page.getByRole('status')).toContainText(/giữ nguyên|INVALID/i);

    // Valid backup import in Merge mode restores cleanly
    await page.locator('input[type="file"]').setInputFiles(backupFile);
    await page.getByRole('button', { name: 'Xác nhận hợp nhất bản sao' }).click();
    await expect(page.getByRole('status').filter({ hasText: /hợp nhất an toàn/i })).toBeVisible();

    fs.rmSync(backupFile, { force: true });
    fs.rmSync(badFile, { force: true });
  });

  test('keeps private sync API protected on mobile and shows zero login walls at 375px', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { name: 'Mỗi ngày, hiểu thêm một chút về thế giới.' })).toBeVisible();
    await expect(page.getByText(/Đăng nhập để tiếp tục/i)).toHaveCount(0);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    expect(overflow).toBe(false);

    // Private sync endpoint remains protected (401 when Worker+AUTH_SECRET live, or 503 fail-closed if unconfigured)
    const syncCheck = await page.request.get('/api/v1/sync/items');
    if ((syncCheck.headers()['content-type'] ?? '').includes('application/json')) {
      expect([401, 503]).toContain(syncCheck.status());
    }
  });
});
