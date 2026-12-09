// QA of the Home lab (/home-lab/): every variant at 1440, 768 and 390 in Light and Dark (screenshots), an axe-core scan
// (WCAG 2.2 AA) at 1440 and 390, console errors, and a keyboard check of the switcher ([ and ]).
// Run after a build: npm run build && node qa/home-lab.mjs   (VARIANTS=AJ,AK  WIDTHS=1440  THEMES=light  AXE=0)
import { chromium } from 'playwright';
import { AxeBuilder } from '@axe-core/playwright';
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';

const src = readFileSync('src/screens/HomeLab.jsx', 'utf8');
const all = [...src.slice(src.indexOf('export const VARIANTS'), src.indexOf('];', src.indexOf('export const VARIANTS'))).matchAll(/\{ id: '([A-Z]+)'/g)].map((m) => m[1]);
const VARIANTS = process.env.VARIANTS ? process.env.VARIANTS.split(',') : all;
const WIDTHS = (process.env.WIDTHS || '1440,768,390').split(',').map(Number);
const THEMES = (process.env.THEMES || 'light,dark').split(',');
const AXE = process.env.AXE !== '0';
const OUT = process.env.OUT || 'qa/report-lab';
const ORIGIN = 'http://lighthouse.local';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2' };
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const findings = [];
for (const theme of THEMES) {
  for (const w of WIDTHS) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, deviceScaleFactor: 1 });
    await ctx.route(`${ORIGIN}/**`, (route) => {
      const path = new URL(route.request().url()).pathname;
      const file = join('dist', path.endsWith('/') ? `${path}index.html` : path);
      if (!existsSync(file)) return route.fulfill({ status: 404, body: 'Not found' });
      return route.fulfill({ status: 200, contentType: TYPES[extname(file)] || 'application/octet-stream', body: readFileSync(file) });
    });
    await ctx.route('https://rsms.me/**', (route) => route.fulfill({ status: 200, contentType: 'text/css', body: '' }));
    const page = await ctx.newPage();
    const errors = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(String(e)));
    for (const v of VARIANTS) {
      errors.length = 0;
      await page.goto(`${ORIGIN}/home-lab/?v=${v}&theme=${theme}#/home`);
      await page.waitForTimeout(700);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      await page.screenshot({ path: `${OUT}/${v}-${w}-${theme}.png`, fullPage: true });
      if (overflow > 0) findings.push({ v, w, theme, kind: 'overflow', detail: `${overflow}px wider than the viewport` });
      for (const e of errors) findings.push({ v, w, theme, kind: 'console', detail: e.slice(0, 300) });
      if (AXE && theme === 'light' && (w === 1440 || w === 390)) {
        const res = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).exclude('.srn-chart-tooltip').analyze();
        for (const x of res.violations) findings.push({ v, w, theme, kind: `axe:${x.id}`, detail: `${x.nodes.length}× ${x.help}: ${x.nodes[0]?.target}` });
      }
    }
    await ctx.close();
  }
}
// Keyboard: ] moves to the next variant, [ back, and the URL keeps ?v=.
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.route(`${ORIGIN}/**`, (route) => { const path = new URL(route.request().url()).pathname; const file = join('dist', path.endsWith('/') ? `${path}index.html` : path); return existsSync(file) ? route.fulfill({ status: 200, contentType: TYPES[extname(file)] || 'application/octet-stream', body: readFileSync(file) }) : route.fulfill({ status: 404 }); });
  await ctx.route('https://rsms.me/**', (route) => route.fulfill({ status: 200, contentType: 'text/css', body: '' }));
  const page = await ctx.newPage();
  await page.goto(`${ORIGIN}/home-lab/?v=AJ#/home`); await page.waitForTimeout(500);
  await page.keyboard.press(']'); await page.waitForTimeout(300);
  const next = new URL(page.url()).searchParams.get('v');
  await page.keyboard.press('['); await page.keyboard.press('['); await page.waitForTimeout(300);
  const back = new URL(page.url()).searchParams.get('v');
  if (next !== 'AK' || back !== 'AI') findings.push({ v: '-', kind: 'keyboard', detail: `] gave ${next}, [ [ gave ${back}` });
  await ctx.close();
}
await browser.close();
writeFileSync(`${OUT}/findings.json`, JSON.stringify(findings, null, 2));
console.log(findings.length ? findings.map((f) => `${f.v} ${f.w || ''} ${f.theme || ''} ${f.kind}: ${f.detail}`).join('\n') : 'No findings');
