// Click-through journeys of the new iOS app (/ios-7/). BASE=http://localhost:4173/ios-7/ node qa/next-flows.mjs
import { chromium } from 'playwright';
const BASE = process.env.BASE || 'http://localhost:4173/ios-7/';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
let pass = 0; const fails = [];
const check = async (name, fn) => {
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
  try { await fn(page); if (errors.length) throw new Error(errors[0]); pass += 1; } catch (e) { fails.push(`${name}: ${e.message.split('\n')[0]}`); await page.screenshot({ path: `qa/report/fail-next-${name.replace(/\W+/g, '-')}.png` }).catch(() => {}); }
  await page.close();
};
const open = (page, q = '') => page.goto(`${BASE}?bare=1&theme=light${q}`, { waitUntil: 'load' });
const tap = (page, name, role = 'button') => page.getByRole(role, { name, exact: true }).last().click();
const tapLike = (page, name, role = 'button') => page.getByRole(role, { name }).last().click();
const see = (page, text) => page.getByText(text, { exact: false }).first().waitFor({ timeout: 5000 });
const keys = async (page, digits) => { for (const d of digits) await page.getByRole('group', { name: 'Amount keypad' }).getByRole('button', { name: d === '.' ? 'Decimal point' : d, exact: true }).click(); };

await check('sign in', async (p) => { await open(p); await tap(p, 'Sign in with Face ID'); await see(p, '1,787,361'); });
await check('tabs', async (p) => { await open(p, '&screen=home'); await tap(p, 'Cards', 'link'); await see(p, 'left to spend'); await tap(p, 'Get paid', 'link'); await see(p, 'Owed to you'); await tap(p, 'Home', 'link'); await see(p, 'Activity'); });
await check('send to a person', async (p) => { await open(p, '&screen=home'); await tap(p, 'Send'); await see(p, 'Who gets it?'); await tapLike(p, 'Kristin Watson'); await keys(p, '250'); await tap(p, 'Continue'); await see(p, 'Check and send'); await tap(p, 'Send 250.00 USDC'); await see(p, '250.00 USDC sent'); await tap(p, 'Done'); await see(p, 'Kristin Watson'); });
await check('send more than you have', async (p) => { await open(p, '&screen=send-over'); await see(p, 'You have 11,446.45 USDC'); if (!(await p.getByRole('button', { name: 'Continue', exact: true }).isDisabled())) throw new Error('Continue is not off'); });
await check('request from a client', async (p) => { await open(p, '&screen=clients'); await tap(p, 'Request money'); await see(p, 'Who pays you?'); await tapLike(p, 'Meridian Health'); await keys(p, '900'); await tap(p, 'Continue'); await tap(p, 'Request 900.00 USDC'); await see(p, '900.00 USDC requested'); await tap(p, 'Done'); });
await check('switch the balance', async (p) => { await open(p, '&screen=home'); await tapLike(p, 'All accounts'); await tapLike(p, 'Reserve'); await see(p, '1,441,630'); });
await check('filter and search activity', async (p) => { await open(p, '&screen=home'); await tap(p, 'Filter activity'); await tap(p, 'Money in'); await see(p, '+1,200.00'); await tap(p, 'Search activity'); await p.getByLabel('Search activity').fill('zzz'); await see(p, 'Nothing here'); });
await check('move between accounts', async (p) => { await open(p, '&screen=move'); await keys(p, '500'); await tap(p, 'Move 500.00 USDC'); await see(p, 'moved to Reserve'); });
await check('a task from Needs you', async (p) => { await open(p, '&screen=home'); await tapLike(p, 'to do'); await tapLike(p, 'Send a proof of address'); await tap(p, 'Upload document'); await see(p, 'Document sent'); });
await check('pay a bill', async (p) => { await open(p, '&screen=bills'); await tapLike(p, 'Tax Bureau Inc'); await tap(p, 'Pay 11,600.00 USDC'); await see(p, 'Tax Bureau Inc paid'); });
await check('freeze a card', async (p) => { await open(p, '&screen=cards'); await tap(p, 'Freeze'); await see(p, 'is frozen'); await tap(p, 'Unfreeze'); await see(p, 'works again'); });
await check('a client and an invoice', async (p) => { await open(p, '&screen=clients'); await tapLike(p, 'Northwind Ltd'); await see(p, 'USDC owed'); await tap(p, 'Close'); await tap(p, 'Invoices'); await tapLike(p, 'Alex Smith'); await tap(p, 'Mark as paid'); await see(p, 'marked as paid'); });
await check('dark mode from the profile', async (p) => { await open(p, '&screen=profile'); await tap(p, 'Dark'); if ((await p.evaluate(() => document.documentElement.dataset.theme)) !== 'dark') throw new Error('theme not dark'); });
await check('log out', async (p) => { await open(p, '&screen=profile'); await tap(p, 'Log out'); await see(p, 'Sign in with Face ID'); });

console.log(`${pass} of ${pass + fails.length} flows pass`); fails.forEach((f) => console.log('FAIL', f));
await browser.close();
