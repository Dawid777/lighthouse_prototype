// Click-through checks of the iOS app 2.0: the main journeys work end to end and change the data they should.
// Run after npm run build && npm run preview: node qa/ios2-flows.mjs
import { chromium } from 'playwright';
import { existsSync } from 'node:fs';
const BASE = process.env.BASE || 'http://localhost:4173/ios-2/';
const chrome = process.env.CHROME || (existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined);
const browser = await chromium.launch({ executablePath: chrome, args: ['--no-sandbox'] });
const DESKTOP = !!process.env.DESKTOP;
const ctx = await browser.newContext({ viewport: DESKTOP ? { width: 1440, height: 900 } : { width: 390, height: 844 }, reducedMotion: 'reduce' });
await ctx.route(/rsms\.me/, (r) => r.abort());
let pass = 0; const fails = [];
const check = async (name, fn) => {
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
  try { await fn(page); if (errors.length) throw new Error(errors[0]); pass += 1; } catch (e) { fails.push(`${name}: ${e.message.split('\n')[0]}`); await page.screenshot({ path: `qa/report/ios2/fail-${name.replace(/\W+/g, '-')}.png` }).catch(() => {}); }
  await page.close();
};
const open = (page, q = '') => page.goto(`${BASE}?bare=1&theme=light${q}`, { waitUntil: 'load' });
const tap = (page, name, role = 'button') => page.getByRole(role, { name, exact: true }).last().click();
const see = (page, text) => page.getByText(text, { exact: false }).first().waitFor({ timeout: 4000 });
const keys = async (page, digits) => { for (const d of digits) await page.getByRole('group', { name: 'Amount keypad' }).getByRole('button', { name: d === '.' ? 'Decimal point' : d, exact: true }).click(); };

await check('sign in with Face ID', async (p) => { await open(p); await tap(p, DESKTOP ? 'Sign in with a passkey' : 'Sign in with Face ID'); if (!process.env.REVO && !process.env.WISE) await see(p, 'Morning, Dawid'); await see(p, '1,787,361'); });
await check('sign up to verified', async (p) => {
  await open(p, '&screen=start'); await tap(p, 'Create account'); await tap(p, 'Singapore'); await tap(p, 'Continue');
  await p.getByRole('textbox', { name: 'Email' }).fill('amara@example.com'); await tap(p, 'Continue');
  await p.locator('input').first().click(); await p.keyboard.type('2137');
  await see(p, 'Three things to know'); await tap(p, 'I understand, continue'); await tap(p, 'Not now');
  await tap(p, 'Start'); await tap(p, 'Open the camera'); await tap(p, 'Take the photo'); await tap(p, 'Take the photo');
  await see(p, 'You’re verified'); await tap(p, 'Go to your account'); await see(p, process.env.WISE ? 'Total balance' : 'ready to spend');
});
await check('country outside the launch markets', async (p) => { await open(p, '&screen=signup'); await tap(p, 'Germany'); await tap(p, 'Continue'); await see(p, 'isn’t in Germany yet'); });
await check('send money', async (p) => {
  await open(p, '&screen=home'); await tap(p, 'Send'); await tap(p, 'Continue'); await see(p, 'Enter an amount');
  await keys(p, '250'); await tap(p, 'Continue'); await tap(p, 'Kristin Watson'); await tap(p, 'Send 250.00 USDC');
  await see(p, '250.00 USDC sent'); await tap(p, 'Done'); await see(p, '1,787,111'); await see(p, 'Kristin Watson');
});
await check('send more than available', async (p) => { await open(p, '&screen=send'); await keys(p, '20000'); await tap(p, 'Continue'); await see(p, 'more than the'); });
await check('move money', async (p) => { await open(p, '&screen=move'); await keys(p, '1000'); await tap(p, 'Continue'); await tap(p, 'Move 1,000.00 USDC'); await see(p, 'moved'); });
await check('add money from a wallet', async (p) => {
  await open(p, '&screen=add'); await tap(p, /USDC from a wallet/); await p.getByLabel('Wallet address').fill('0xabc'); await tap(p, 'Continue');
  await tap(p, /^Base/); await tap(p, 'Show my address'); await see(p, 'Send USDC on Base'); await tap(p, 'Copy address'); await see(p, 'Address copied');
});
await check('add money by bank transfer', async (p) => {
  await open(p, '&screen=add'); await tap(p, /Bank transfer/); await tap(p, 'Accept and continue'); await keys(p, '10000'); await tap(p, 'Continue');
  await tap(p, 'I’ve sent the money'); await see(p, 'Waiting for your bank'); await tap(p, 'See it in Activity'); await see(p, 'Waiting for your bank');
});
await check('activity filter, search and details', async (p) => {
  await open(p, '&screen=activity'); await tap(p, 'Money in', 'radio'); await see(p, 'Firefly'); await p.getByLabel('Search activity').fill('orion'); await see(p, 'Orion Labs');
  await tap(p, /Orion Labs/); await see(p, 'Reference');
});
await check('freeze and unfreeze a card', async (p) => { await open(p, '&screen=cards'); await tap(p, 'Freeze'); await tap(p, 'Freeze card'); await see(p, 'Main card is frozen'); await tap(p, 'Unfreeze'); await see(p, 'works again'); });
await check('card details behind Face ID', async (p) => { await open(p, '&screen=cards'); await tap(p, 'Details'); await see(p, '4242 4242 4242 5555'); });
await check('card settings ask for Face ID', async (p) => { await open(p, '&screen=card-settings'); await p.getByLabel('Monthly limit').fill('2500'); await tap(p, 'Save changes'); await see(p, 'Card settings saved'); });
await check('new card', async (p) => { await open(p, '&screen=card-new'); await tap(p, 'Create card'); await see(p, 'Give the card a name'); await p.getByLabel('Card name').fill('Gifts'); await tap(p, 'Create card'); await see(p, 'Gifts is ready'); await tap(p, 'See card'); await see(p, 'Left to spend'); });
await check('report a card lost', async (p) => { await open(p, '&screen=card-report'); await tap(p, 'Report and replace'); await see(p, 'Replaces'); });
await check('pay a bill', async (p) => { await open(p, '&screen=bills'); await tap(p, /Tax Bureau Inc/); await tap(p, 'Pay 11,600.00 USDC'); await see(p, 'paid to Tax Bureau Inc'); });
await check('new invoice', async (p) => {
  await open(p, '&screen=invoices'); await tap(p, 'New invoice'); await p.getByRole('dialog').getByRole('button', { name: 'Continue' }).click(); await see(p, 'Choose who the invoice is for');
  await tap(p, /Choose a customer/); await tap(p, /Acme Corp/); await tap(p, 'Add item'); await p.getByLabel('What is it?').fill('Logo'); await p.getByLabel('Price').fill('900'); await p.getByRole('dialog').last().getByRole('button', { name: 'Add item' }).click();
  await tap(p, 'Continue'); await tap(p, 'Continue'); await tap(p, 'Send invoice'); await see(p, 'is on its way'); await tap(p, 'See invoice'); await see(p, '900');
});
await check('remind and mark an invoice paid', async (p) => { await open(p, '&screen=invoice-overdue'); await tap(p, 'Remind'); await see(p, 'Reminder sent'); await tap(p, 'Mark paid'); await tap(p, 'Mark as paid'); await see(p, 'Paid on'); });
await check('customer to pay and invoice', async (p) => { await open(p, '&screen=customers'); await p.getByLabel('Search customers').fill('acme'); await tap(p, /Acme Corp/, 'link'); await see(p, 'Open now'); await tap(p, 'Pay'); await see(p, 'To Acme Corp'); });
await check('task: send a document', async (p) => { await open(p, '&screen=tasks'); await tap(p, /Send a proof of address/); await tap(p, /Choose a file/); await tap(p, 'Send document'); await see(p, 'We’re looking at it'); await tap(p, 'In review 5', 'radio'); await see(p, 'Proof of address'); });
await check('task: activate a card', async (p) => { await open(p, '&screen=task-activate'); await p.getByLabel('Last 4 digits').fill('3745'); await tap(p, 'Activate card'); await see(p, 'Spare card activated'); });
await check('tabs and the plus', async (p) => { await open(p, '&screen=home'); await tap(p, 'Cards', 'link'); await see(p, 'Left to spend'); if (process.env.WISE) { await tap(p, 'Recipients', 'link'); await see(p, 'Kristin Watson'); await tap(p, 'Payments', 'link'); await see(p, 'Pay and get paid'); await tap(p, 'Home', 'link'); await tap(p, 'See all', 'link'); await see(p, 'Aug 27, 2026'); await tap(p, 'Back'); await tap(p, 'Your account', 'link'); await see(p, 'Log out'); return; }
  await tap(p, 'Activity', 'link'); await see(p, 'Aug 27, 2026'); if (process.env.CASH) { await tap(p, 'More', 'link'); await see(p, 'Get paid and pay'); await tap(p, process.env.REVO ? 'Pay' : 'Pay or request', 'link'); await keys(p, '40'); await tap(p, 'Pay'); await see(p, 'Who gets 40.00 USDC?'); return; }
  if (DESKTOP) { await tap(p, 'Invoices', 'link'); await see(p, 'Outstanding'); await tap(p, 'New'); } else { await tap(p, 'More', 'link'); await see(p, 'Get paid and pay'); await tap(p, 'Send, add, move or request money'); } await see(p, 'What do you want to do?'); });
await check('dark mode from settings', async (p) => { await open(p, '&screen=settings-appearance'); await tap(p, 'Dark'); if ((await p.evaluate(() => document.documentElement.dataset.theme)) !== 'dark') throw new Error('theme not dark'); });
await check('back goes up from a deep link', async (p) => { await open(p, '&screen=invoice-unpaid'); await tap(p, 'Back'); await see(p, 'Outstanding'); if (!DESKTOP) { await tap(p, 'Back'); await see(p, process.env.WISE ? 'Pay and get paid' : 'Get paid and pay'); } });
await browser.close();
console.log(`${pass} of ${pass + fails.length} flows pass`); fails.forEach((f) => console.log('FAIL', f));
process.exit(fails.length ? 1 : 0);
