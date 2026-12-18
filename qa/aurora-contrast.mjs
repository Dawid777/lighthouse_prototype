// The aurora and the glass put text on a moving, coloured ground that axe cannot read. This measures it: for every text on
// the screen it hides the text, samples the pixels behind it, and reports the lowest contrast against the text's own colour,
// for each accent, Light and Dark, at several moments of the animation. node qa/aurora-contrast.mjs [base]
import { chromium } from 'playwright';
const BASE = process.argv[2] || 'http://localhost:4173/ios-9/';
const SCREENS = [['home', '.n-home'], ['home-calm', '.n-home'], ['who-send', '.m-sheet'], ['chat-send', '.m-sheet'], ['add', '.m-sheet'], ['profile', '.m-sheet']];
let missing = 0; // a screen whose root is not on the page was not measured: say so instead of passing
const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
let worst = [];
for (const accent of ['violet', 'lime', 'coral', 'blue', 'mono']) for (const theme of ['dark', 'light']) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  await ctx.addInitScript((a) => { try { localStorage.setItem('lh-accent', a); } catch {} }, accent);
  for (const [screen, root] of SCREENS) {
    const page = await ctx.newPage();
    await page.goto(`${BASE}?screen=${screen}&bare=1&theme=${theme}`, { waitUntil: 'load' }); await page.waitForTimeout(1500);
    if (!(await page.locator(root).count())) { missing += 1; console.log(`NOT MEASURED ${accent} ${theme} ${screen}: no ${root} on the page`); await page.close(); continue; }
    for (const t of [0, 5000, 10500, 16000, 21000, 26000, 37000]) {
      await page.evaluate((ms) => document.getAnimations().forEach((a) => { if ((a.animationName || '').startsWith('g-drift')) { a.pause(); a.currentTime = ms; } }), t);
      const texts = await page.evaluate((sel) => {
        const out = []; const scope = document.querySelector(sel); if (!scope) return out;
        const bar = document.querySelector('.n-tabs')?.getBoundingClientRect().top;
        const walk = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
        for (let n = walk.nextNode(); n; n = walk.nextNode()) {
          if (!n.textContent.trim()) continue; const el = n.parentElement; const cs = getComputedStyle(el);
          const range = document.createRange(); range.selectNodeContents(n); const r = range.getBoundingClientRect();
          if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > innerHeight || cs.visibility === 'hidden') continue;
          if (el.closest('.n-tabs, [aria-hidden="true"]') && sel !== '.n-tabs') continue;
          if (el.closest('[disabled], [aria-disabled="true"], [data-disabled]')) continue; // a control that is off is outside the contrast rule
          if (sel !== '.m-sheet' && bar && r.bottom > bar) continue; // under the tab bar until the screen is scrolled
          const m = cs.color.match(/[\d.]+/g).map(Number); const size = parseFloat(cs.fontSize); const bold = parseInt(cs.fontWeight, 10) >= 700;
          out.push({ text: n.textContent.trim().slice(0, 28), rgb: m.slice(0, 3), a: m[3] ?? 1, big: size >= 24 || (size >= 18.66 && bold), x: Math.max(0, r.left), y: Math.max(0, r.top), w: Math.min(r.width, innerWidth - r.left), h: Math.min(r.height, innerHeight - r.top) });
        }
        return out;
      }, root);
      await page.addStyleTag({ content: '.qa-hide * { color: transparent !important; -webkit-text-fill-color: transparent !important; caret-color: transparent !important; }' });
      await page.evaluate(() => document.documentElement.classList.add('qa-hide'));
      const shot = await page.screenshot({ type: 'png' });
      await page.evaluate(() => document.documentElement.classList.remove('qa-hide'));
      const px = await page.evaluate(async ({ data, texts }) => {
        const img = new Image(); img.src = `data:image/png;base64,${data}`; await img.decode();
        const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
        return texts.map((t) => { const d = g.getImageData(Math.floor(t.x), Math.floor(t.y), Math.max(1, Math.floor(t.w)), Math.max(1, Math.floor(t.h))).data; const res = []; for (let i = 0; i < d.length; i += 4 * 7) res.push([d[i], d[i + 1], d[i + 2]]); return res; });
      }, { data: shot.toString('base64'), texts });
      texts.forEach((t, i) => {
        if (t.a < 0.99) return;
        const lt = lum(t.rgb); let min = 99;
        for (const p of px[i]) { const lb = lum(p); const c = (Math.max(lt, lb) + 0.05) / (Math.min(lt, lb) + 0.05); if (c < min) min = c; }
        const need = t.big ? 3 : 4.5;
        if (min < need) worst.push({ accent, theme, screen, t, text: t.text, contrast: +min.toFixed(2), need });
      });
    }
    await page.close();
  }
  await ctx.close();
}
await b.close();
const seen = new Map();
for (const w of worst) { const k = `${w.accent} ${w.theme} ${w.screen} ${w.text}`; if (!seen.has(k) || seen.get(k).contrast > w.contrast) seen.set(k, w); }
for (const w of seen.values()) console.log(`${w.accent} ${w.theme} ${w.screen}: "${w.text}" ${w.contrast} (needs ${w.need})`);
console.log(`${seen.size} texts under the needed contrast, ${missing} screens not measured`);
