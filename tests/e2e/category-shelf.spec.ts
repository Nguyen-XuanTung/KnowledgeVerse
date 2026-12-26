import { expect, test } from '@playwright/test';

test.describe('category shelf on Today', () => {
  test.use({ serviceWorkers: 'block' });

  test('keeps every title and count on its own spine when one category is much larger', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'webkit-mobile', 'Spines show titles and counts only on wide screens.');
    await page.goto('/', { waitUntil: 'networkidle' });
    const spines = page.locator('a[data-cloth][href^="/category/"]');
    await expect(spines.first()).toBeVisible();

    const escaped = await spines.evaluateAll((links) => links.flatMap((link) => {
      const box = link.getBoundingClientRect();
      return [...link.querySelectorAll('span:not(.sr-only)')]
        .filter((span) => getComputedStyle(span).display !== 'none')
        .filter((span) => {
          const part = span.getBoundingClientRect();
          return part.top < box.top - 0.5 || part.bottom > box.bottom + 0.5;
        })
        .map((span) => `${link.getAttribute('href')}: ${span.textContent}`);
    }));
    expect(escaped).toEqual([]);
  });
});
