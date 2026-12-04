import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const BASE_URL = process.env.BASE_URL || 'http://127.0.0.1:4173';
const OUT_DIR = process.env.SCREENSHOT_DIR || path.join(process.cwd(), 'docs', 'screenshots');

interface ShotSpec {
  id: string;
  route: string;
  viewport: { width: number; height: number };
  dark?: boolean;
  action?: (page: import('playwright').Page) => Promise<void>;
}

const SHOTS: ShotSpec[] = [
  { id: '01-desktop-homepage', route: '/', viewport: { width: 1280, height: 800 } },
  { id: '02-mobile-homepage', route: '/', viewport: { width: 390, height: 844 } },
  { id: '03-dark-mode', route: '/', viewport: { width: 1280, height: 800 }, dark: true },
  { id: '04-explore', route: '/explore', viewport: { width: 1280, height: 800 } },
  { id: '05-domain-list', route: '/domain/dom-02', viewport: { width: 1280, height: 800 } },
  { id: '06-article-reader', route: '/lesson/les-02-01', viewport: { width: 1280, height: 800 } },
  { id: '07-lesson-real-photo', route: '/lesson/les-12-02', viewport: { width: 1280, height: 800 } },
  {
    id: '08-lesson-deep-dive',
    route: '/lesson/les-02-01',
    viewport: { width: 1280, height: 800 },
    action: async (page) => {
      await page.getByRole('tab', { name: 'Tìm hiểu chuyên sâu' }).click();
    },
  },
  {
    id: '09-formula-katex',
    route: '/lesson/les-02-01',
    viewport: { width: 1280, height: 800 },
    action: async (page) => {
      await page.getByRole('button', { name: /Tìm hiểu công thức/i }).click();
      await page.waitForTimeout(400);
    },
  },
  { id: '10-video-player', route: '/lesson/les-01-02', viewport: { width: 1280, height: 800 } },
  { id: '11-video-explorer', route: '/videos', viewport: { width: 1280, height: 800 } },
  {
    id: '12-image-fullscreen',
    route: '/lesson/les-12-02',
    viewport: { width: 1280, height: 800 },
    action: async (page) => {
      await page.getByRole('button', { name: /Phóng to/i }).first().click();
      await page.waitForTimeout(200);
    },
  },
  { id: '13-knowledge-graph', route: '/graph', viewport: { width: 1280, height: 800 } },
  { id: '14-timeline', route: '/timelines', viewport: { width: 1280, height: 800 } },
  { id: '15-world-explorer', route: '/maps?id=map-17', viewport: { width: 1280, height: 800 } },
  { id: '16-astronomy-sim', route: '/labs/sim-01', viewport: { width: 1280, height: 800 } },
  { id: '17-physics-sim', route: '/labs/sim-13', viewport: { width: 1280, height: 800 } },
  { id: '18-math-sim', route: '/labs/sim-36', viewport: { width: 1280, height: 800 } },
  { id: '19-ai-sim', route: '/labs/sim-58', viewport: { width: 1280, height: 800 } },
  { id: '20-myth-vs-fact', route: '/myths', viewport: { width: 1280, height: 800 } },
  { id: '21-big-questions', route: '/questions', viewport: { width: 1280, height: 800 } },
  { id: '22-learning-paths', route: '/paths', viewport: { width: 1280, height: 800 } },
  {
    id: '23-quiz',
    route: '/lesson/les-04-01',
    viewport: { width: 1280, height: 800 },
    action: async (page) => {
      await page.getByText(/Kiểm tra hiểu biết/i).scrollIntoViewIfNeeded();
    },
  },
  { id: '24-memory-review', route: '/review', viewport: { width: 1280, height: 800 } },
  { id: '25-personal-library', route: '/library', viewport: { width: 1280, height: 800 } },
  {
    id: '26-search',
    route: '/search?q=ho%20den',
    viewport: { width: 1280, height: 800 },
    action: async (page) => {
      await page.waitForTimeout(400);
    },
  },
  {
    id: '27-offline-manager',
    route: '/library',
    viewport: { width: 1280, height: 800 },
    action: async (page) => {
      await page.getByRole('button', { name: /Quản lý Offline/i }).click();
    },
  },
  { id: '28-settings', route: '/settings', viewport: { width: 1280, height: 800 } },
  { id: '29-mobile-360', route: '/lesson/les-02-01', viewport: { width: 360, height: 780 } },
  { id: '30-mobile-390', route: '/labs/sim-13', viewport: { width: 390, height: 844 } },
  { id: '31-mobile-dark', route: '/', viewport: { width: 390, height: 844 }, dark: true },
];

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const browser = await chromium.launch();
  try {
    for (const spec of SHOTS) {
      const context = await browser.newContext({ viewport: spec.viewport });
      const page = await context.newPage();
      if (spec.dark) {
        await page.addInitScript(() => {
          localStorage.setItem('kv_theme', 'dark');
        });
      }
      await page.goto(`${BASE_URL}${spec.route}`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(250);
      if (spec.action) await spec.action(page);
      await page.screenshot({ path: path.join(OUT_DIR, `${spec.id}.png`) });
      await context.close();
    }
    console.log(`Captured ${SHOTS.length} screenshots into ${OUT_DIR}`);
  } finally {
    await browser.close();
  }
}

main();
