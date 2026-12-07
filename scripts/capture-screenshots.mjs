import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const PORT = 4179;
const baseUrl = process.argv[2] || `http://127.0.0.1:${PORT}`;
const ownServer = !process.argv[2];
const outDir = path.resolve(process.cwd(), 'docs', 'screenshots');
fs.mkdirSync(outDir, { recursive: true });

async function waitForServer(url, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const resp = await fetch(url);
      if (resp.ok) return;
    } catch {
      // Wait for preview server to bind
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Timed out waiting for preview server at ${url}`);
}

async function main() {
  let serverProc = null;
  if (ownServer) {
    const viteBin = path.resolve(process.cwd(), 'node_modules', 'vite', 'bin', 'vite.js');
    serverProc = spawn(process.execPath, [viteBin, 'preview', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'], {
      stdio: 'ignore',
    });
    await waitForServer(baseUrl);
  }

  const browser = await chromium.launch();
  try {
    // 1. Desktop 1280x800 captures
    const desktop = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await desktop.newPage();

    await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(outDir, 'v2-today-light.png'), fullPage: false });

    // Toggle twice Light -> Paper -> Dark
    await page.getByRole('button', { name: /Chuyển sang giao diện Giấy ấm/i }).click();
    await page.getByRole('button', { name: /Chuyển sang giao diện Tối/i }).click();
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(outDir, 'v2-today-dark.png'), fullPage: false });

    // Switch back to Light for Explore + Reader captures
    await page.getByRole('button', { name: /Chuyển sang giao diện Sáng/i }).click();
    await page.waitForTimeout(200);
    await page.goto(`${baseUrl}/explore`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(outDir, 'v2-explore-categories.png'), fullPage: false });

    await page.goto(`${baseUrl}/anthologies`, { waitUntil: 'networkidle' });
    await page.locator('.anthology-card').first().click();
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(outDir, 'v2-anthology-detail.png'), fullPage: false });

    await page.goto(`${baseUrl}/category/neu-nhu`, { waitUntil: 'networkidle' });
    await page.locator('.story-card a').first().click();
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(outDir, 'v2-reader-light.png'), fullPage: false });

    // Paper + Aa popover + Audio bar
    await page.getByRole('button', { name: /Cài đặt chữ và nền đọc Aa/i }).click();
    await page.getByRole('button', { name: 'Giấy ấm', exact: true }).click();
    await page.getByRole('button', { name: 'Nghe', exact: true }).click();
    await page.waitForTimeout(350);
    await page.screenshot({ path: path.join(outDir, 'v2-reader-paper-aa-audio.png'), fullPage: false });

    // Close Audio + switch Dark
    await page.getByRole('button', { name: /Đóng trình phát giọng đọc/i }).click();
    await page.getByRole('button', { name: 'Tối Mực sâu', exact: true }).click();
    await page.getByRole('button', { name: /Cài đặt chữ và nền đọc Aa/i }).click();
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(outDir, 'v2-reader-dark.png'), fullPage: false });
    await desktop.close();

    // 2. Mobile 390x844 captures
    const mobile = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const mPage = await mobile.newPage();
    await mPage.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
    await mPage.waitForTimeout(350);
    await mPage.screenshot({ path: path.join(outDir, 'v2-mobile-today.png'), fullPage: false });

    await mPage.goto(`${baseUrl}/category/neu-nhu`, { waitUntil: 'networkidle' });
    await mPage.locator('.story-card a').first().click();
    await mPage.waitForLoadState('networkidle');
    await mPage.getByRole('button', { name: 'Nghe', exact: true }).click();
    await mPage.waitForTimeout(350);
    await mPage.screenshot({ path: path.join(outDir, 'v2-mobile-reader.png'), fullPage: false });
    await mobile.close();

    console.log(`Captured KnowledgeVerse 2.0 screenshots into ${outDir}`);
  } finally {
    await browser.close();
    if (serverProc && !serverProc.killed) {
      serverProc.kill();
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
