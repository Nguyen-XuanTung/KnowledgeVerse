import { expect, test } from '@playwright/test';

test.describe('PWA Safe Upgrade & Responsive Mobile Layout', () => {
  test('serves fresh /version.json and preserves IndexedDB bookmarks & notes across version bump reload', async ({ page }) => {
    const versionResp = await page.request.get('/version.json');
    expect(versionResp.ok()).toBe(true);
    const versionJson = (await versionResp.json()) as {
      appVersion: string;
      contentVersion: string;
      stats: { lessons: number; whatIfArticles: number; collections: number; assets: number; videos: number; quizzes: number; simulations: number };
    };
    expect(versionJson.appVersion).toBe('1.3.0');
    expect(versionJson.stats.lessons).toBeGreaterThanOrEqual(720);
    expect(versionJson.stats.whatIfArticles).toBeGreaterThanOrEqual(180);
    expect(versionJson.stats.simulations).toBeGreaterThanOrEqual(90);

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

  test('preserves deep reading layer, scroll ratio, offline edits and LifeHub re-entry across offline-to-online reload', async ({ page }) => {
    await page.goto('/lesson/les-02-01');
    await expect(page.getByRole('heading', { name: /bầu trời có màu xanh/i })).toBeVisible();

    // Switch to deep layer and verify LifeHub re-entry link is rendered
    const deepTab = page.getByRole('tab', { name: 'Tìm hiểu chuyên sâu' });
    await deepTab.click();
    await expect(deepTab).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('a[href="https://lifehub.hanpath.workers.dev"]')).toBeVisible();

    // Simulate network outage while saving offline bookmark & note locally
    await page.route('**/api/**', (route) => route.abort());
    await page.getByRole('button', { name: 'Lưu', exact: true }).click();
    await page.getByPlaceholder(/Ghi lại ý chính/i).fill('Ghi chú ngoại tuyến tầng chuyên sâu.');
    await page.getByRole('button', { name: 'Lưu ghi chú' }).click();
    await expect(page.getByText('Ghi chú ngoại tuyến tầng chuyên sâu.')).toBeVisible();

    // Scroll beyond 50% of lesson, wait until browser updates scrollY (WebKit updates async), then flush
    await page.evaluate(() => {
      const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      window.scrollTo(0, Math.round(docH * 0.55));
    });
    await expect
      .poll(async () => page.evaluate(() => window.scrollY))
      .toBeGreaterThan(50);
    await page.evaluate(() => {
      window.dispatchEvent(new Event('kv:flush-progress'));
    });

    // Wait until IndexedDB commits deep layer & scrollRatio, then restore network and simulate PWA update
    await expect
      .poll(async () =>
        page.evaluate(
          () =>
            new Promise<{ lastLayer?: string; scrollRatio?: number } | null>((resolve) => {
              const req = indexedDB.open('knowledgeverse_local_v1');
              req.onsuccess = () => {
                const db = req.result;
                const tx = db.transaction('progress', 'readonly');
                const getReq = tx.objectStore('progress').get('les-02-01');
                getReq.onsuccess = () => {
                  resolve((getReq.result as { lastLayer?: string; scrollRatio?: number } | undefined) ?? null);
                  db.close();
                };
                getReq.onerror = () => {
                  resolve(null);
                  db.close();
                };
              };
              req.onerror = () => resolve(null);
            }),
        ),
      )
      .toMatchObject({ lastLayer: 'deep' });

    await page.unroute('**/api/**');
    await page.evaluate(() => {
      localStorage.setItem('kv_content_version', '1.0.0-outdated');
    });

    await page.reload();
    await expect(page.getByRole('heading', { name: /bầu trời có màu xanh/i })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Tìm hiểu chuyên sâu' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByText('Ghi chú ngoại tuyến tầng chuyên sâu.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Đã lưu', exact: true })).toBeVisible();
    await expect(page.getByText(/Phiên bản học liệu mới/i)).toBeVisible();

    const storedProgress = await page.evaluate(
      () =>
        new Promise<{ lastLayer?: string; scrollRatio?: number } | null>((resolve) => {
          const req = indexedDB.open('knowledgeverse_local_v1');
          req.onsuccess = () => {
            const db = req.result;
            const tx = db.transaction('progress', 'readonly');
            const getReq = tx.objectStore('progress').get('les-02-01');
            getReq.onsuccess = () => {
              resolve((getReq.result as { lastLayer?: string; scrollRatio?: number } | undefined) ?? null);
              db.close();
            };
            getReq.onerror = () => {
              resolve(null);
              db.close();
            };
          };
          req.onerror = () => resolve(null);
        }),
    );
    expect(storedProgress).not.toBeNull();
    expect(storedProgress?.lastLayer).toBe('deep');
    expect(storedProgress?.scrollRatio ?? 0).toBeGreaterThan(0.3);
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
