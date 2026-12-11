// Layout audit for tablet and phone widths: every screen of SCREENS in src/App.jsx (or SCREENS=a,b) at each width of
// WIDTHS (default 1024,820,768,430,390,360), Light. For each screen it records:
//   page-overflow   the page scrolls sideways (documentElement wider than the viewport)
//   off-screen      a visible element ends past the right edge (or starts before the left edge) and no scroll container
//                   around it lets the person reach it
//   clipped-x       an element cuts its own content sideways (overflow hidden or clip) without an ellipsis
//   clipped-y       an element cuts its own content at the bottom (overflow hidden or clip) without a line clamp
//   truncated       text cut with an ellipsis (reported, not always wrong)
//   small-target    at 430 and below, a button or link smaller than 24 × 24 (WCAG 2.2 target size, minimum)
// Writes qa/report/layout.json and a JPEG of each screen at each width to qa/report/layout/.
//   CHROME=/path/to/chrome, OUT=qa/report
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';

const app = readFileSync('src/App.jsx', 'utf8');
const block = app.slice(app.indexOf('export const SCREENS = {'), app.indexOf('};', app.indexOf('export const SCREENS = {')));
const ids = [...block.matchAll(/^\s+'?([a-z0-9-]+)'?: \{/gm)].map((m) => m[1]);
const SCREENS = process.env.SCREENS ? process.env.SCREENS.split(',') : ids;
const WIDTHS = (process.env.WIDTHS || '1024,820,768,430,390,360').split(',').map(Number);
const HEIGHTS = { 1024: 768, 820: 1180, 768: 1024, 430: 932, 390: 844, 360: 780 };
const OUT = process.env.OUT || 'qa/report';
const SHOTS = join(OUT, 'layout');
const ORIGIN = 'http://lighthouse.local';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2' };
mkdirSync(SHOTS, { recursive: true });

const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const findings = [];
const probe = () => {
  const W = window.innerWidth;
  const out = [];
  // visually hidden (a screen-reader-only text, React Aria's hidden inputs and Dismiss buttons) is not on screen
  const srOnly = (el) => {
    for (let p = el, i = 0; p && i < 6; p = p.parentElement, i += 1) {
      const s = getComputedStyle(p);
      const r = p.getBoundingClientRect();
      if ((s.clip && s.clip !== 'auto') || /inset\(50%\)/.test(s.clipPath) || (r.width <= 2 && r.height <= 2 && /(hidden|clip)/.test(s.overflow))) return true;
      if (p.classList && (p.classList.contains('lh-visually-hidden') || p.classList.contains('sr-only'))) return true;
    }
    return false;
  };
  const visible = (el) => {
    const s = getComputedStyle(el);
    if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) === 0) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && !srOnly(el);
  };
  const name = (el) => {
    const t = (el.getAttribute('aria-label') || el.innerText || el.getAttribute('alt') || '').trim().replace(/\s+/g, ' ').slice(0, 60);
    const cls = typeof el.className === 'string' ? el.className.split(' ').filter((c) => c && !c.startsWith('motion-')).slice(0, 3).join('.') : '';
    return `${el.tagName.toLowerCase()}${cls ? `.${cls}` : ''}${t ? ` "${t}"` : ''}`;
  };
  // the element, or an ancestor, lets the person scroll sideways to it, or an ancestor clips it on purpose
  const reachable = (el) => {
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      const s = getComputedStyle(p);
      if (/(auto|scroll)/.test(s.overflowX)) return true;
      if (/(hidden|clip)/.test(s.overflowX) && p.getBoundingClientRect().right <= W + 1) return true; // cut by the parent: clipped-x reports it
      if (s.position === 'fixed' && p.getBoundingClientRect().right > W + 1) return true; // an off-canvas drawer
    }
    return false;
  };
  if (document.documentElement.scrollWidth > W + 1) out.push({ rule: 'page-overflow', el: `html (${document.documentElement.scrollWidth} > ${W})` });
  const all = [...document.querySelectorAll('body *')].filter((el) => !el.closest('[aria-hidden="true"], .lh-proto-panel, [data-proto-panel]'));
  for (const el of all) {
    if (!visible(el)) continue;
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    if ((r.right > W + 1 || r.left < -1) && r.width < W * 3 && !reachable(el) && s.position !== 'fixed') {
      // report the outermost offender only
      const parentOff = el.parentElement && (el.parentElement.getBoundingClientRect().right > W + 1 || el.parentElement.getBoundingClientRect().left < -1) && !reachable(el.parentElement);
      if (!parentOff) out.push({ rule: 'off-screen', el: `${name(el)} [${Math.round(r.left)}→${Math.round(r.right)}]` });
    }
    const clipX = /(hidden|clip)/.test(s.overflowX); const clipY = /(hidden|clip)/.test(s.overflowY);
    const hasText = el.childNodes.length && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (clipX && el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 0) {
      if (s.textOverflow === 'ellipsis') { if (hasText) out.push({ rule: 'truncated', el: name(el) }); }
      else if (hasText || el.querySelector('button, a, input, [role="button"]')) out.push({ rule: 'clipped-x', el: `${name(el)} (${el.scrollWidth} > ${el.clientWidth})` });
    }
    if (clipY && el.scrollHeight > el.clientHeight + 2 && el.clientHeight > 0 && s.webkitLineClamp === 'none' && hasText) out.push({ rule: 'clipped-y', el: `${name(el)} (${el.scrollHeight} > ${el.clientHeight})` });
    if (W <= 430 && el.matches('button, a[href], [role="button"], [role="tab"], [role="radio"], [role="checkbox"], [role="switch"], input[type="checkbox"], input[type="radio"]')) {
      const cover = getComputedStyle(el, '::after').position === 'absolute' && getComputedStyle(el, '::after').content !== 'none';
      if ((r.width < 24 || r.height < 24) && !cover && !el.closest('p, li > span, .srn-breadcrumbs, td') && el.offsetParent) out.push({ rule: 'small-target', el: `${name(el)} (${Math.round(r.width)}×${Math.round(r.height)})` });
    }
  }
  return out;
};
try {
  for (const width of WIDTHS) {
    const ctx = await browser.newContext({ viewport: { width, height: HEIGHTS[width] || 900 } });
    await ctx.route(`${ORIGIN}/**`, (route) => {
      const path = new URL(route.request().url()).pathname;
      const file = join('dist', path.endsWith('/') ? `${path}index.html` : path);
      if (!existsSync(file)) return route.fulfill({ status: 404, body: 'Not found' });
      return route.fulfill({ status: 200, contentType: TYPES[extname(file)] || 'application/octet-stream', body: readFileSync(file) });
    });
    await ctx.route('https://rsms.me/**', (route) => route.fulfill({ status: 200, contentType: 'text/css', body: '' }));
    const page = await ctx.newPage();
    page.on('pageerror', (e) => findings.push({ screen: 'page', width, rule: 'js-error', el: String(e) }));
    for (const s of SCREENS) {
      await page.goto(`${ORIGIN}/?screen=${s}&theme=light`);
      await page.waitForTimeout(700);
      for (const f of await page.evaluate(probe)) findings.push({ screen: s, width, ...f });
      await page.screenshot({ path: join(SHOTS, `${s}-${width}.jpg`), type: 'jpeg', quality: 55, fullPage: true });
    }
    await ctx.close();
  }
} finally {
  await browser.close();
}
writeFileSync(join(OUT, 'layout.json'), JSON.stringify(findings, null, 1));
const by = {};
for (const f of findings) by[f.rule] = (by[f.rule] || 0) + 1;
console.log(`${SCREENS.length} screens × ${WIDTHS.length} widths: ${findings.length} findings`, by);
