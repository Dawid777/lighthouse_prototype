// QA of the lit brand image (MediaFrame): frames of the 8 s turn at 0, 1, 2 and 4 s at 1440 (4:5 beside the form) and 768
// (16:9 under it), Light and Dark, plus reduced motion (still). Run after a build: node qa/brand-light.mjs
import { chromium } from 'playwright';
import { mkdirSync, readFileSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';
const OUT = process.env.OUT || 'qa/report-brand'; mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml' };
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
for (const [w, h, sel] of [[1440, 900, '.lh-auth-brand .srn-media-frame'], [768, 1024, '.lh-auth-media-below .srn-media-frame']]) {
  for (const theme of ['light', 'dark']) {
    for (const reduced of [false, true]) {
      if (reduced && (w !== 1440 || theme !== 'light')) continue;
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: reduced ? 'reduce' : 'no-preference' });
      await ctx.route('http://lighthouse.local/**', (r) => { const p = new URL(r.request().url()).pathname; const f = join('dist', p.endsWith('/') ? p + 'index.html' : p); return existsSync(f) ? r.fulfill({ status: 200, contentType: TYPES[extname(f)] || 'application/octet-stream', body: readFileSync(f) }) : r.fulfill({ status: 404 }); });
      await ctx.route('https://rsms.me/**', (r) => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
      const page = await ctx.newPage();
      await page.goto(`http://lighthouse.local/?screen=signin&theme=${theme}&bare`); await page.waitForTimeout(800);
      const frame = page.locator(sel).first();
      for (const t of reduced ? [0] : [0, 1000, 2000, 4000]) {
        await page.evaluate((t) => { for (const a of document.getAnimations()) if (a.animationName?.startsWith('lh-brand')) { a.pause(); a.currentTime = t; } }, t);
        await frame.screenshot({ path: `${OUT}/${w}-${theme}${reduced ? '-reduced' : ''}-${t / 1000}s.png` });
      }
      console.log(w, theme, reduced ? 'reduced' : '', await page.evaluate(() => document.getAnimations().filter((a) => a.animationName?.startsWith('lh-brand')).length), 'animations');
      await ctx.close();
    }
  }
}
await browser.close();
