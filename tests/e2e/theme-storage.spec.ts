import { expect, test } from '@playwright/test';

test('keeps a cached theme until the reader chooses another one', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('kv_theme', 'paper'));
  await page.goto('/settings');
  const html = page.locator('html');
  await expect(html).toHaveAttribute('data-font-size', 'md');
  await expect(html).toHaveAttribute('data-theme', 'paper');

  await page.getByRole('button', { name: 'Chuyển sang giao diện Tối' }).click();
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await expect.poll(() => page.evaluate(() => localStorage.getItem('kv_theme'))).toBe('dark');
});

test('starts, switches themes and restores preferences with localStorage blocked', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('Storage blocked', 'SecurityError');
      },
    });
  });

  await page.goto('/settings');
  const html = page.locator('html');
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'Giấy ấm', exact: true }).click();
  await expect(html).toHaveAttribute('data-theme', 'paper');
  await page.reload();
  await expect(html).toHaveAttribute('data-theme', 'paper');

  await page.getByRole('button', { name: 'Chuyển sang giao diện Tối' }).click();
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByRole('button', { name: 'Chuyển sang giao diện Sáng' })).toBeVisible();
  expect(errors).toEqual([]);
});
