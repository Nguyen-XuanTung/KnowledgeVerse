import { expect, test } from '@playwright/test';

const storyPath = '/story/chuyen-lan-xuong-day-vuc-mariana';

test('keeps a way to open the source when an embedded video is unavailable', async ({ page }) => {
  await page.route('https://i.ytimg.com/**', (route) => route.fulfill({ status: 404 }));
  const embedRoute = /^https:\/\/www\.youtube(?:-nocookie)?\.com\/embed\//;
  await page.route(embedRoute, (route) => route.abort('failed'));

  await page.goto(storyPath);
  const start = page.getByRole('button', { name: 'Xem video ngay' }).first();
  await expect(start).toBeVisible();
  const header = await page.locator('article.surface-panel').filter({ has: start }).getByRole('heading', { level: 3 }).textContent();
  const video = page.locator('article.surface-panel').filter({ has: page.getByRole('heading', { name: header!.trim(), exact: true }) });
  await expect(video.locator('iframe')).toHaveCount(0);
  const original = await video.getByRole('link', { name: 'Mở trên YouTube' }).getAttribute('href');
  expect(original).toMatch(/^https:\/\/(www\.)?youtube\.com\//);

  await Promise.all([
    page.waitForEvent('requestfailed', (request) => embedRoute.test(request.url())),
    start.click(),
  ]);
  await expect(video.locator('iframe')).toBeVisible();
  await expect(video.getByRole('link', { name: 'Mở trên YouTube' })).toHaveAttribute('href', original!);
});

test.describe('when a video thumbnail cannot load', () => {
  // A service worker that already controls the page answers the lazy thumbnail itself, and page.route
  // never sees that request in WebKit; this test is about layout, so it runs without the worker.
  test.use({ serviceWorkers: 'block' });

  test('keeps the poster space, so the play button does not jump', async ({ page }) => {
    // Hold every thumbnail request until the button has been measured, then fail them all.
    const held: Array<() => void> = [];
    let failing = false;
    let markRequested: () => void = () => {};
    const thumbnailRequested = new Promise<void>((resolve) => { markRequested = resolve; });
    await page.route('https://i.ytimg.com/**', async (route) => {
      markRequested();
      if (!failing) await new Promise<void>((release) => held.push(release));
      await route.fulfill({ status: 404 });
    });
    const failThumbnail = () => {
      failing = true;
      for (const release of held.splice(0)) release();
    };

    await page.goto(storyPath);
    const frame = page.locator('.video-poster-frame').first();
    const start = frame.getByRole('button', { name: 'Xem video ngay' });
    await frame.scrollIntoViewIfNeeded();
    await thumbnailRequested;
    // Measured inside the poster frame, so scrolling or pictures loading above the video do not count.
    const offsetInFrame = async () => {
      const [b, f] = await Promise.all([start.boundingBox(), frame.boundingBox()]);
      return b!.y - f!.y;
    };
    const before = await offsetInFrame();
    failThumbnail();

    await expect(frame.locator('img')).toHaveCount(0);
    const fallback = frame.locator('.video-poster-fallback');
    await expect(fallback).toBeVisible();
    const box = await fallback.boundingBox();
    expect(box!.height).toBeGreaterThan(box!.width * 0.5);
    expect(Math.abs((await offsetInFrame()) - before)).toBeLessThan(2);
  });
});

test('tells the reader when only the default voice is available', async ({ page }) => {
  await page.addInitScript(() => {
    let spokenVoice: string | null = null;
    const speech = new EventTarget();
    Object.assign(speech, {
      getVoices: () => [{ name: 'English default', lang: 'en-US', default: true }],
      cancel() {},
      speak(utterance: SpeechSynthesisUtterance) {
        spokenVoice = utterance.voice ? `${utterance.voice.name} | ${utterance.lang}` : null;
      },
    });
    Object.defineProperties(window, {
      speechSynthesis: { configurable: true, value: speech },
      SpeechSynthesisUtterance: { configurable: true, value: class {} },
      kvSpokenVoice: { configurable: true, get: () => spokenVoice },
    });
  });

  await page.goto(storyPath);
  await page.getByRole('button', { name: 'Nghe', exact: true }).click();
  const player = page.getByRole('complementary', { name: 'Trình phát giọng đọc bài viết' });
  await expect(player).toContainText('Giọng đọc mặc định của trình duyệt (chưa cài gói giọng Việt)');
  await expect.poll(() => page.evaluate(() => (window as Window & { kvSpokenVoice?: string }).kvSpokenVoice))
    .toBe('English default | en-US');
});

test('exports a guest note and restores it in a fresh browser profile', async ({ page, browser, baseURL }) => {
  const note = 'Một câu để kiểm tra bản sao lưu trên trình duyệt khác.';
  await page.goto(storyPath);
  await page.getByPlaceholder(/Viết cảm nghĩ hoặc điều muốn nhớ/).fill(note);
  await page.getByRole('button', { name: 'Lưu ghi chú' }).click();
  await expect(page.getByText(note, { exact: true })).toBeVisible();

  await page.goto('/settings');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: /Xuất file sao lưu/ }).click(),
  ]);
  const stream = await download.createReadStream();
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(Buffer.from(chunk));
  const backup = Buffer.concat(chunks);

  const fresh = await browser.newContext({ baseURL });
  try {
    const restored = await fresh.newPage();
    await restored.goto('/settings');
    await restored.locator('input[type=file]').setInputFiles({
      name: 'knowledgeverse-test.json',
      mimeType: 'application/json',
      buffer: backup,
    });
    await restored.getByRole('button', { name: 'Xác nhận hợp nhất bản sao' }).click();
    await expect(restored.getByRole('status').filter({ hasText: /Đã khôi phục \d+ mục \(hợp nhất an toàn\)/ })).toBeVisible();
    await restored.goto(storyPath);
    await expect(restored.getByText(note, { exact: true })).toBeVisible();
  } finally {
    await fresh.close();
  }
});

test('keeps a highlight and a separate note after reload when the device clock stays the same', async ({ page }) => {
  await page.goto(storyPath);
  const paragraph = page.locator('.reader-prose > p').first();
  await expect(paragraph).toBeVisible();

  const selected = await paragraph.evaluate((p) => {
    Date.now = () => 1_792_000_000_000;
    const node = Array.from(p.childNodes).find((child) =>
      child.nodeType === Node.TEXT_NODE && (child.textContent?.trim().length ?? 0) > 30,
    );
    if (!node?.textContent) throw new Error('Expected a plain-text passage');
    const start = node.textContent.search(/\S/);
    const range = document.createRange();
    range.setStart(node, start);
    range.setEnd(node, start + 24);
    const selection = window.getSelection();
    if (!selection) throw new Error('Selection unavailable');
    selection.removeAllRanges();
    selection.addRange(range);
    p.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
    return range.toString().replace(/\s+/g, ' ').trim();
  });

  await page.getByRole('button', { name: 'Tô sáng', exact: true }).click();
  const mark = page.locator('.reader-prose mark').filter({ hasText: selected }).first();
  await expect(mark).toBeVisible();
  const note = 'Ghi chú khác, tạo khi đồng hồ đứng yên.';
  await page.getByPlaceholder(/Viết cảm nghĩ hoặc điều muốn nhớ/).fill(note);
  await page.getByRole('button', { name: 'Lưu ghi chú' }).click();
  await expect(page.getByText(note, { exact: true })).toBeVisible();

  await page.reload();
  await expect(page.getByText(note, { exact: true })).toBeVisible();
  await expect(mark).toBeVisible();
});
