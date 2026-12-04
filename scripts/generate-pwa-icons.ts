import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

async function main() {
  const iconsDir = path.join(process.cwd(), 'public', 'icons');
  const svgPath = path.join(iconsDir, 'logo.svg');
  const svgMarkup = fs.readFileSync(svgPath, 'utf8');

  const browser = await chromium.launch();
  try {
    for (const size of [192, 512]) {
      const page = await browser.newPage({ viewport: { width: size, height: size } });
      await page.setContent(`
        <!doctype html>
        <html>
          <body style="margin:0;padding:0;overflow:hidden;background:transparent;">
            ${svgMarkup.replace('width="64" height="64"', `width="${size}" height="${size}"`)}
          </body>
        </html>
      `);
      await page.screenshot({ path: path.join(iconsDir, `icon-${size}.png`), omitBackground: true });
      await page.close();
    }
    console.log('Generated public/icons/icon-192.png and icon-512.png');
  } finally {
    await browser.close();
  }
}

main();
