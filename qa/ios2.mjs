// QA of the iOS app 2.0 (/ios-2/): every scenario at 390 × 844 (and 768 × 1024 with WIDE=1) in Light and Dark:
// a screenshot, the console, text leaving the screen, an axe-core scan against WCAG 2.2 AA and the 44 px touch targets.
// Run: npm run build && npm run preview, then node qa/ios2.mjs [id …]. CHROME=<path> picks the browser.
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { GROUPS as BASE_GROUPS } from '../src/mobile/scenarios.js';
import { NEXT_GROUPS } from '../src/mobile/next-scenarios.js';
import { CHAT_GROUPS } from '../src/mobile/chat-scenarios.js';
import { THREE_GROUPS } from '../src/mobile/three-scenarios.js';
import { LEAN_GROUPS } from '../src/mobile/lean-scenarios.js';
import { FRESH_GROUPS } from '../src/mobile/fresh-scenarios.js';
import { DUK_GROUPS } from '../src/mobile/duk-scenarios.js';
const GROUPS = process.env.NEXT === 'duk' ? DUK_GROUPS : process.env.NEXT === 'fresh' ? FRESH_GROUPS : process.env.NEXT === 'lean' ? LEAN_GROUPS : process.env.NEXT === 'three' ? THREE_GROUPS : process.env.NEXT === 'chat' ? CHAT_GROUPS : process.env.NEXT ? NEXT_GROUPS : BASE_GROUPS;

const BASE = process.env.BASE || 'http://localhost:4173/ios-2/';
const OUT = process.env.OUT || 'qa/report/ios2';
const only = process.argv.slice(2);
const ids = [...GROUPS.flatMap(([, items]) => items.map((s) => s.id)), ...(process.env.CASH ? ['pay', 'pay-over'] : []), ...(process.env.WISE ? ['recipients', 'payments'] : [])].filter((id) => !only.length || only.includes(id));
const sizes = process.env.SIZE ? [process.env.SIZE.split('x').map(Number)] : process.env.WIDE ? [[768, 1024]] : [[390, 844]];
const themes = (process.env.THEMES || 'light,dark').split(',');
mkdirSync(OUT, { recursive: true });
const chrome = process.env.CHROME || (existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined);
const browser = await chromium.launch({ executablePath: chrome, args: ['--no-sandbox'] });
const findings = [];
for (const [w, h] of sizes) for (const theme of themes) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' });
  await ctx.route(/rsms\.me/, (r) => r.abort());
  for (const id of ids) {
    const page = await ctx.newPage();
    const errors = [];
    page.on('console', (m) => { if (m.type() === 'error' && !/rsms|ERR_FAILED|Failed to load resource/.test(m.text())) errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(`${BASE}?screen=${id}&bare=1&theme=${theme}`, { waitUntil: 'load' });
    await page.waitForTimeout(450);
    await page.screenshot({ path: `${OUT}/${id}-${w}-${theme}.png` });
    const layout = await page.evaluate(() => {
      const out = [];
      const vw = window.innerWidth;
      const top = [...document.querySelectorAll('[role=dialog]')].filter((d) => d.getClientRects().length).at(-1) || document.querySelector('.m-app');
      if (!top) return ['the app did not render'];
      for (const el of top.querySelectorAll('button, a, input, [role=switch], [role=radio]')) {
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        const scroller = el.closest('.m-chips, .m-tiles, .m-people, .m-wallet, .n-rail, .c-chips, .c-faces, .d-tabs');
        if (!scroller && (r.right > vw + 1 || r.left < -1)) out.push(`leaves the screen: ${el.textContent.trim().slice(0, 40) || el.getAttribute('aria-label')}`);
        const hit = el.matches('input') ? el.closest('.srn-field-group, .m-search, label')?.getBoundingClientRect() || r : r;
        const after = el.matches('.is-plate') ? 8 : 0;
        if (vw < 1024 && el.matches('button, a') && !el.closest('.srn-toast') && (hit.height + after < 43.5 || hit.width + after < 43.5) && !el.matches('.m-link, .srn-otp *, .m-search-clear')) out.push(`touch target ${Math.round(hit.width)}×${Math.round(hit.height)}: ${el.textContent.trim().slice(0, 40) || el.getAttribute('aria-label')}`);
      }
      if (document.documentElement.scrollWidth > vw + 1) out.push('the page scrolls sideways');
      return out;
    });
    let axe = [];
    try { axe = (await new AxeBuilder({ page }).exclude('.m-status').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()).violations.map((v) => `axe ${v.id}: ${v.nodes.length} × ${v.nodes[0].target.join(' ')}`); } catch (e) { axe = [`axe failed: ${e.message.slice(0, 80)}`]; }
    for (const f of [...errors.map((e) => `console: ${e.slice(0, 200)}`), ...layout, ...axe]) findings.push({ id, width: w, theme, finding: f });
    await page.close();
  }
  await ctx.close();
}
await browser.close();
writeFileSync(`${OUT}/findings.json`, JSON.stringify(findings, null, 2));
const by = new Map();
for (const f of findings) by.set(f.finding.replace(/\d+×\d+/, 'N×N'), [...(by.get(f.finding.replace(/\d+×\d+/, 'N×N')) || []), `${f.id}(${f.theme[0]})`]);
for (const [k, v] of by) console.log(`${v.length} × ${k}\n    ${[...new Set(v)].slice(0, 8).join(' ')}`);
console.log(`${ids.length} scenarios, ${findings.length} findings → ${OUT}/findings.json`);
