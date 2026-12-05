import { expect, test } from '@playwright/test';

test.describe('PWA Safe Upgrade & Responsive Mobile Layout', () => {
  test('serves fresh /version.json and preserves IndexedDB bookmarks & notes across version bump reload', async ({ page }) => {
    const versionResp = await page.request.get('/version.json');
    expect(versionResp.ok()).toBe(true);
    const versionJson = (await versionResp.json()) as {
      appVersion: string;
      contentVersion: string;
      stats: { lessons: number; assets: number; videos: number; quizzes: number; simulations: number };
    };
    expect(versionJson.appVersion).toBe('1.1.0');
    expect(versionJson.stats.lessons).toBeGreaterThanOrEqual(576);
    expect(versionJson.stats.simulations).toBe(60);

    // Simulate v1.0 user saving a bookmark and note in IndexedDB
    await page.goto('/lesson/les-02-01');
    await expect(page.getByRole('heading', { name: /bầu trời có màu xanh/i })).toBeVisible();
    await page.getByRole('button', { name: 'Lưu', exact: true }).click();
    await page.getByPlaceholder(/Ghi lại ý chính/i).fill('Ghi chú thử nghiệm nâng cấp PWA v1.1.');
    await page.getByRole('button', { name: 'Lưu ghi chú' }).click();
    await expect(page.getByText('Ghi chú thử nghiệm nâng cấp PWA v1.1.')).toBeVisible();

    // Simulate old cached content version token before app reload
    await page.evaluate(() => {
      localStorage.setItem('kv_content_version', '1.0.0-legacyhash');
    });

    await page.reload();
    await expect(page.getByRole('heading', { name: /bầu trời có màu xanh/i })).toBeVisible();

    // User's local IndexedDB note & bookmark must survive intact
    await expect(page.getByText('Ghi chú thử nghiệm nâng cấp PWA v1.1.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Đã lưu', exact: true })).toBeVisible();

    // Update banner notifies non-destructively when /version.json differs from stored token
    await expect(page.getByText(/Phiên bản học liệu mới/i)).toBeVisible();
  });

  for (const width of [320, 375, 430]) {
    test(`has zero horizontal overflow at ${width}px width across core mobile routes`, async ({ page }) => {
      await page.setViewportSize({ width, height: 780 });
      const routes = ['/', '/lesson/les-02-01', '/labs/sim-09', '/videos'];

      for (const route of routes) {
        await page.goto(route);
        await page.waitForLoadState('networkidle');
        const overflow = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        }));
        expect(overflow.scrollWidth, `Route ${route} overflowed at ${width}px`).toBeLessThanOrEqual(overflow.innerWidth + 1);
      }
    });
  }
});
