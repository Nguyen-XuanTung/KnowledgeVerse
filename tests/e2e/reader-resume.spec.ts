import { expect, test, type Page } from '@playwright/test';

const story = '/story/chuyen-lan-xuong-day-vuc-mariana';

function position(page: Page) {
  return page.evaluate(() => window.scrollY / (document.documentElement.scrollHeight - window.innerHeight));
}

test('keeps a pending position when leaving and resumes only on request', async ({ page }) => {
  await page.goto(story);
  await expect(page.locator('.reader-prose')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  // Leave during the scroll event, before the debounced write can run.
  await page.evaluate(() => {
    const home = document.querySelector<HTMLAnchorElement>('.brand-link')!;
    window.addEventListener('scroll', () => home.click(), { once: true });
    window.scrollTo({ top: (document.documentElement.scrollHeight - window.innerHeight) * 0.63, behavior: 'instant' });
  });
  await expect(page).toHaveURL('/');
  const link = page.getByRole('region', { name: 'Đọc tiếp' }).getByRole('link', { name: /Mariana/ });
  await expect(link).toHaveAttribute('href', `${story}?resume=1`);
  await link.click();
  await expect(page.locator('.story-simulation svg').first()).toBeVisible();
  await expect.poll(() => position(page)).toBeCloseTo(0.63, 2);
  await expect(page.getByRole('button', { name: 'Cài đặt chữ và nền đọc Aa' })).toBeInViewport();

  await page.goto(story);
  const resume = page.getByRole('button', { name: 'Đọc tiếp từ 63%' });
  await expect(resume).toBeVisible();
  expect(await position(page)).toBe(0);
  await resume.click();
  await expect(page.locator('.story-simulation svg').first()).toBeVisible();
  await expect.poll(() => position(page)).toBeCloseTo(0.63, 2);
});

test('keeps keyboard focus in the image viewer and returns it to its trigger', async ({ page }) => {
  await page.goto(story);
  const trigger = page.getByRole('button', { name: /^Phóng to hình:/ }).first();
  await trigger.press('Enter');
  const dialog = page.getByRole('dialog');
  const close = dialog.getByRole('button', { name: 'Đóng xem ảnh' });
  await expect(close).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(dialog.getByRole('button', { name: 'Thu nhỏ' })).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(close).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});

test('keeps stories and temporary reader settings usable when browser storage is denied', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => {
    for (const key of ['indexedDB', 'localStorage']) {
      Object.defineProperty(window, key, {
        get() { throw new DOMException('Storage blocked', 'SecurityError'); },
      });
    }
  });
  await page.goto(story);
  await expect(page.locator('.reader-prose')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Lưu', exact: true })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Lưu ngoại tuyến' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Lưu ghi chú' })).toBeHidden();
  await page.getByRole('button', { name: 'Cài đặt chữ và nền đọc Aa' }).click();
  await page.getByRole('button', { name: 'Giấy ấm', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'paper');
  await page.keyboard.press('Escape');
  await page.locator('.reader-prose h2').last().scrollIntoViewIfNeeded();
  await expect(page.locator('.reader-prose h2').last()).toBeInViewport();
  expect(errors).toEqual([]);
});

test.describe('reader retries', () => {
  test.use({ serviceWorkers: 'block' });

  test('retries a failed story load', async ({ page }) => {
    const shard = '**/content/v2/categories/*.json';
    await page.route(shard, (route) => route.abort(), { times: 1 });
    await page.goto(story);
    await page.getByRole('button', { name: 'Thử lại', exact: true }).click();
    await expect(page.locator('.reader-prose')).toBeVisible();
  });
});
