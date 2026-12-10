// QA of the PrototypePanel and PrototypeFrame in every prototype: the panel opens with ?, closes with Escape and with ? from
// its empty search, Control+Shift+? toggles it while typing, ? inside the frame (iframe) toggles it on the page, the width
// stops render the frame, the Grabber moves by keyboard, a scenario opens, axe-core (WCAG 2.2 AA) on the open panel and on
// the Stage, console errors; screenshots in Light and Dark. A phone (390 window) gets no panel.
// Run after a build: npm run build && node qa/prototype-panel.mjs   (THEMES=light  OUT=qa/report-panel)
import { chromium } from 'playwright';
import { AxeBuilder } from '@axe-core/playwright';
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';

const THEMES = (process.env.THEMES || 'light,dark').split(',');
const OUT = process.env.OUT || 'qa/report-panel';
const ORIGIN = 'http://lighthouse.local';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2' };
const PROTOS = [
  { id: 'app', path: '/', q: 'screen=home', type: 'web' },
  { id: 'compliance', path: '/compliance/', q: '', type: 'web' },
  { id: 'support', path: '/support/', q: '', type: 'web' },
  { id: 'ios', path: '/ios/', q: 'screen=home', type: 'app' },
  { id: 'home-lab', path: '/home-lab/', q: 'v=AJ', type: 'web', hash: '#/home' },
  { id: 'ios-lab', path: '/ios-lab/', q: 'v=3', type: 'app' },
];
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const findings = [];
const fail = (where, what) => findings.push({ where, what });

async function context(viewport) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  await ctx.route(`${ORIGIN}/**`, (route) => {
    const path = new URL(route.request().url()).pathname;
    const file = join('dist', path.endsWith('/') ? `${path}index.html` : path);
    if (!existsSync(file)) return route.fulfill({ status: 404, body: 'Not found' });
    return route.fulfill({ status: 200, contentType: TYPES[extname(file)] || 'application/octet-stream', body: readFileSync(file) });
  });
  await ctx.route('https://rsms.me/**', (route) => route.fulfill({ status: 200, contentType: 'text/css', body: '' }));
  return ctx;
}
const panel = (page) => page.locator('[role="dialog"][aria-label="Prototype controls"]');
async function axe(page, where) {
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).include('.pp-panel, .pp-stage').analyze();
  for (const v of r.violations) fail(where, `axe ${v.id}: ${v.nodes.length} × ${v.help} (${v.nodes.map((n) => n.target.join(' ')).slice(0, 2).join(', ')})`);
}

for (const theme of THEMES) {
  const ctx = await context({ width: 1440, height: 900 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  for (const p of PROTOS) {
    const at = `${p.id} ${theme}`;
    errors.length = 0;
    await page.goto(`${ORIGIN}${p.path}?${p.q ? `${p.q}&` : ''}theme=${theme}${p.hash || ''}`);
    await page.evaluate(() => sessionStorage.clear()); // the panel stays open across reloads in a session; start closed
    await page.reload(); await page.waitForTimeout(900);
    if (await panel(page).count()) fail(at, 'panel open before ?');
    // ? on the page (focus on the body, or inside the frame for an app).
    if (p.type === 'app') { await page.frameLocator('.pp-iframe').locator('body').click({ position: { x: 5, y: 400 } }).catch(() => {}); await page.keyboard.press('Shift+Slash'); }
    else { await page.locator('body').click({ position: { x: 700, y: 5 } }).catch(() => {}); await page.keyboard.press('Shift+Slash'); }
    await page.waitForTimeout(300);
    if (!(await panel(page).count())) { fail(at, `? did not open the panel${p.type === 'app' ? ' from inside the frame' : ''}`); continue; }
    const focused = await page.evaluate(() => document.activeElement?.getAttribute('aria-label') || document.activeElement?.placeholder || document.activeElement?.tagName);
    if (!/Search scenarios/.test(focused || '')) fail(at, `focus on open: ${focused}`);
    const box = await panel(page).boundingBox();
    if (Math.round(1440 - box.x - box.width) !== 16 || Math.round(box.y) !== 16 || Math.round(box.width) !== 320) fail(at, `panel box ${JSON.stringify(box)}`);
    const segs = await panel(page).locator('.srn-segment').allTextContents();
    const want = p.type === 'web' ? ['390', '768', '1024', 'Full'] : ['390', '768', '1024'];
    if (segs.join() !== want.join()) fail(at, `width items ${segs}`);
    const sel = await panel(page).locator('.srn-segment.is-selected').textContent();
    if (sel !== (p.type === 'web' ? 'Full' : '390')) fail(at, `starts at ${sel}`);
    await page.screenshot({ path: `${OUT}/${p.id}-${theme}-open.png` });
    await axe(page, `${at} open`);
    // Typing filters; ? in a non-empty search types; Control+Shift+? closes while typing.
    await page.keyboard.type('zzqq');
    if (!(await panel(page).locator('.srn-listbox-empty').count())) fail(at, 'no empty state for a search with no match');
    await page.keyboard.press('Shift+Slash');
    if (!(await panel(page).count())) fail(at, '? in a non-empty search closed the panel');
    await page.keyboard.press('Control+Shift+Slash'); await page.waitForTimeout(150);
    if (await panel(page).count()) fail(at, 'Control+Shift+? did not close it while typing');
    await page.keyboard.press('Control+Shift+Slash'); await page.waitForTimeout(150);
    if (!(await panel(page).count())) fail(at, 'Control+Shift+? did not open it');
    await page.keyboard.press('Escape'); await page.waitForTimeout(150);
    if (await panel(page).count()) fail(at, 'Escape did not close it');
    // ? from the empty search closes it.
    await page.keyboard.press('Control+Shift+Slash'); await page.waitForTimeout(150);
    await page.keyboard.press('Shift+Slash'); await page.waitForTimeout(150);
    if (await panel(page).count()) fail(at, '? from the empty search did not close it');
    // Widths.
    await page.keyboard.press('Control+Shift+Slash'); await page.waitForTimeout(150);
    for (const w of ['1024', '768', '390']) {
      await panel(page).locator('.srn-segment', { hasText: new RegExp(`^${w}$`) }).click();
      await page.waitForTimeout(900);
      const f = await page.locator('.pp-iframe').boundingBox();
      if (!f) { fail(at, `no frame at ${w}`); continue; }
      const scale = await page.evaluate(() => { const el = document.querySelector('.pp-frame'); return Number((el.style.transform.match(/scale\(([\d.]+)\)/) || [])[1] || 1); });
      if (Math.abs(f.width / scale - Number(w)) > 1) fail(at, `frame ${w}: iframe ${f.width / scale}`);
      const inner = await page.frameLocator('.pp-iframe').locator('body').evaluate(() => [window.innerWidth, !!document.querySelector('.pp-panel'), !!document.querySelector('.pp-stage')]).catch(() => null);
      if (!inner || inner[0] !== Number(w) || inner[1] || inner[2]) fail(at, `inside frame ${w}: ${inner}`);
      if (!new URL(page.url()).searchParams.get('w')) fail(at, `?w= not kept at ${w}`);
      await page.screenshot({ path: `${OUT}/${p.id}-${theme}-${w}.png` });
    }
    await axe(page, `${at} stage 390`);
    // The Grabber by keyboard: End → 1024, Left → 1014, Enter → next stop (390).
    const grab = page.locator('.pp-grabber--end');
    await grab.focus(); await page.keyboard.press('End'); await page.keyboard.press('ArrowLeft'); await page.waitForTimeout(100);
    const now = await grab.getAttribute('aria-valuenow');
    if (now !== '1014') fail(at, `grabber keyboard: ${now}`);
    await page.keyboard.press('Enter'); await page.waitForTimeout(100);
    if ((await grab.getAttribute('aria-valuenow')) !== '1024') fail(at, 'grabber Enter → next stop (1024)');
    await page.keyboard.press('Enter'); await page.waitForTimeout(100);
    if ((await grab.getAttribute('aria-valuenow')) !== '390') fail(at, 'grabber Enter → next stop (390)');
    // Drag the end grabber by 111 screen px.
    const gb = await grab.boundingBox();
    await page.mouse.move(gb.x + gb.width / 2, gb.y + gb.height / 2); await page.mouse.down();
    await page.mouse.move(gb.x + gb.width / 2 + 60, gb.y + gb.height / 2, { steps: 6 });
    await page.mouse.move(gb.x + gb.width / 2 + 111, gb.y + gb.height / 2, { steps: 6 });
    const tip = await page.locator('.pp-grabber-tip').textContent().catch(() => null);
    await page.screenshot({ path: `${OUT}/${p.id}-${theme}-drag.png` });
    await page.mouse.up();
    const dragged = Number(await grab.getAttribute('aria-valuenow'));
    if (!(dragged > 390 && dragged < 1024) || tip !== String(dragged)) fail(at, `drag: ${dragged}, tooltip ${tip}`);
    if (p.type === 'web') { await panel(page).locator('.srn-segment', { hasText: /^Full$/ }).click(); await page.waitForTimeout(600); if (await page.locator('.pp-stage').count()) fail(at, 'Full kept the stage'); }
    // A scenario opens and is marked.
    const items = panel(page).locator('.pp-item:not(:has(.lh-visually-hidden))');
    const target = items.nth(2);
    const label = (await target.locator('.pp-item-label').textContent()).trim();
    await target.click(); await page.waitForTimeout(1200);
    const cur = await panel(page).locator('.pp-item.is-current .pp-item-label').textContent().catch(() => null);
    if (cur?.trim() !== label) fail(at, `scenario ${label} → current ${cur}`);
    if (errors.length) fail(at, `console: ${[...new Set(errors)].slice(0, 3).join(' | ')}`);
  }
  await ctx.close();
}
// A phone: no panel.
{
  const ctx = await context({ width: 390, height: 844 });
  const page = await ctx.newPage();
  for (const p of PROTOS) {
    await page.goto(`${ORIGIN}${p.path}?${p.q}${p.hash || ''}`); await page.waitForTimeout(600);
    await page.keyboard.press('Shift+Slash'); await page.waitForTimeout(200);
    if (await panel(page).count()) fail(`${p.id} 390`, 'panel on a phone');
    if (await page.locator('.pp-stage').count()) fail(`${p.id} 390`, 'stage on a phone');
  }
  await ctx.close();
}
await browser.close();
writeFileSync(`${OUT}/findings.json`, JSON.stringify(findings, null, 2));
console.log(findings.length ? findings.map((f) => `${f.where}: ${f.what}`).join('\n') : 'No findings');
