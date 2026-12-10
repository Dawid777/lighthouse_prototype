// QA of the iOS lab (/ios-lab/): every iteration (0–15) × tab × Light/Dark renders without errors; the tab bar, the keys
// (← → [ ] 1–5 D) and the switcher work. Run against a preview: npx vite build && npx vite preview --port 4173, then
// node qa/ios-lab.mjs (CHROME=/path/to/chrome to use an installed browser).
import { chromium } from 'playwright';
const base = process.env.BASE || 'http://localhost:4173';
const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const p = await b.newPage({ viewport: { width: 1280, height: 1000 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
const problems = [];
const TABS = ['home', 'cards', 'payments', 'activity', 'more'];
for (const th of ['light', 'dark']) for (let v = 0; v <= 15; v++) for (const t of TABS) {
  await p.goto(`${base}/ios-lab/?v=${v}&tab=${t}&theme=${th}`);
  await p.waitForSelector('.il-scroll > div', { timeout: 15000 });
  const n = await p.$$eval('.il-tabbar .il-tab', (x) => x.length);
  if (n !== 5) problems.push(`${v} ${t} ${th}: ${n} tabs`);
  // No text runs past the right edge of the 390 screen (the card art clips its own decoration).
  const over = await p.$$eval('.il-scroll span', (els) => els.filter((e) => { const r = e.getBoundingClientRect(); const s = e.closest('.il-phone-screen').getBoundingClientRect(); return r.width && r.right > s.right + 1 && !e.closest('[data-name="Carousel"], [data-name^="Card:"]'); }).map((e) => e.textContent).slice(0, 3));
  if (over.length) problems.push(`${v} ${t} ${th}: past the edge: ${over.join(' | ')}`);
}
// Interaction: the tab bar, the keys and the mode.
await p.goto(`${base}/ios-lab/?v=4&tab=home&theme=light`); await p.waitForSelector('.il-tab');
await p.click('.il-tab[aria-label="Payments"]'); if (!(new URL(p.url())).search.includes('tab=payments')) problems.push('tab bar click');
await p.keyboard.press('ArrowRight'); await p.waitForTimeout(100); if (!p.url().includes('v=5')) problems.push('ArrowRight');
await p.keyboard.press('['); await p.waitForTimeout(100); if (!p.url().includes('v=4')) problems.push('[');
await p.keyboard.press('2'); await p.waitForTimeout(100); if (!p.url().includes('tab=cards')) problems.push('key 2');
await p.keyboard.press('d'); await p.waitForTimeout(100); if (!p.url().includes('theme=dark')) problems.push('key D');
console.log(JSON.stringify({ states: 160, problems, errors: [...new Set(errs)] }, null, 1));
await b.close();
