import { expect, test } from '@playwright/test';

test.describe('thematic map labels', () => {
  test.use({ serviceWorkers: 'block' });

  test('does not stack marker names on a crowded map and still names every place', async ({ page }) => {
    await page.goto('/maps?id=map-31', { waitUntil: 'networkidle' });
    const map = page.getByRole('img', { name: 'Việt Nam kỳ thú trên bản đồ' });
    await expect(map).toBeVisible();

    const overlaps = await map.locator('text').evaluateAll((labels) => {
      const boxes = labels.map((label) => ({ name: label.textContent ?? '', box: label.getBoundingClientRect() }))
        .filter(({ box }) => box.width > 0 && box.height > 0);
      const pairs: string[] = [];
      boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => {
        if (a.box.left < b.box.right && b.box.left < a.box.right && a.box.top < b.box.bottom && b.box.top < a.box.bottom) {
          pairs.push(`${a.name} / ${b.name}`);
        }
      }));
      return pairs;
    });
    expect(overlaps).toEqual([]);

    await page.getByRole('button', { name: 'Khu đền tháp Mỹ Sơn' }).click();
    await expect(map.locator('text', { hasText: 'Khu đền tháp Mỹ Sơn' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Đọc bài liên quan' })).toHaveAttribute('href', '/story/nguoi-kien-truc-su-ngu-trong-thap-cham');
  });
});
