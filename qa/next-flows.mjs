// Click-through journeys of the new iOS app (/ios-7/). BASE=http://localhost:4173/ios-7/ node qa/next-flows.mjs
import { chromium } from 'playwright';
const BASE = process.env.BASE || 'http://localhost:4173/ios-7/';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
let pass = 0; const fails = [];
const CHAT = !!process.env.CHAT; // the second take (/ios-8/): its own ways to pay and to read activity
const SKIN = process.env.SKIN; // a take after another product (/ios-10/ cash, /ios-11/ ugly): CHAT=1 SKIN=cash BASE=…/ios-10/
const SKIN_SKIP = { cash: ['chat: tabs', 'chat: send from Home', 'chat: an account, the month and the rest from Home', 'chat: paperwork', 'chat: request from a business is an invoice', 'add money by bank transfer', 'sign up and get verified', 'sign in with a code'], ugly: [] }[SKIN] || [];
const SKIP = [...SKIN_SKIP, ...(CHAT ? ['tabs', 'send to a person', 'send more than you have', 'request from a client', 'filter and search activity', 'a client and an invoice', 'switch the balance'] : [])];
const check = async (name, fn) => {
  if (SKIP.includes(name)) return;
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

const fill = (page, label, text) => page.getByLabel(label, { exact: true }).last().fill(text);
await check('sign up and get verified', async (p) => { await open(p, '&screen=start'); await tap(p, 'Create an account'); await fill(p, 'Email', 'ana@example.com'); await tap(p, 'Continue'); await fill(p, 'Code from the email', '2137'); await see(p, 'Sign in with a glance'); await tap(p, 'Not now'); await see(p, 'check it’s you'); await tap(p, 'Start'); await tapLike(p, 'Passport'); await tap(p, 'Take the photo'); await tap(p, 'Take the photo'); await see(p, 'You’re verified'); await tap(p, 'Go to your account'); await see(p, 'Activity'); });
await check('sign in with a code', async (p) => { await open(p, '&screen=lock'); await tap(p, 'Use a code from your email'); await fill(p, 'Code from the email', '1111'); await see(p, 'isn’t right'); await fill(p, 'Code from the email', '2137'); await see(p, 'Activity'); });
await check('a new card', async (p) => { await open(p, '&screen=cards'); await tap(p, 'New card'); await fill(p, 'Name it', 'Ads'); await tap(p, 'Continue'); await keys(p, '800'); await tap(p, 'Create the card'); await see(p, 'Ads is ready'); await tap(p, 'Done'); await see(p, 'Ads · left to spend'); });
await check('change a card limit', async (p) => { await open(p, '&screen=card-limit'); await keys(p, '0'); await tap(p, 'Save'); await see(p, 'Limit saved'); });
await check('an invoice with two lines', async (p) => { await open(p, '&screen=invoice-new-lines'); await fill(p, 'Line 1', 'Logo'); await fill(p, 'Amount of line 1', '500'); await tap(p, 'Add a line'); await fill(p, 'Line 2', 'Website'); await fill(p, 'Amount of line 2', '750'); await tap(p, 'Send · 1,250.00 USDC'); await see(p, '1,250.00 USDC invoiced'); });
await check('add an expense', async (p) => { await open(p, '&screen=expenses'); await tap(p, 'Add an expense'); await fill(p, 'Where', 'Cafe Uno'); await fill(p, 'Amount', '12.5'); await tap(p, 'Meals'); await tap(p, 'Add · 12.50 USDC'); await see(p, 'Expense added'); await see(p, 'Cafe Uno'); });
await check('your details', async (p) => { await open(p, '&screen=details'); await fill(p, 'First name', 'Dave'); await tap(p, 'Save'); await see(p, 'Saved'); });
await check('help message', async (p) => { await open(p, '&screen=help'); await fill(p, 'Or tell us what happened', 'My card was declined'); await tap(p, 'Send the message'); await see(p, 'Message sent'); });

await check('add money by bank transfer', async (p) => { await open(p, '&screen=home'); await tap(p, 'Add'); await tapLike(p, 'From your bank'); await keys(p, '10000'); await see(p, '2,714.05 USDC'); await tap(p, 'Continue'); await see(p, 'AE07 0331'); await tap(p, 'I’ve sent it'); await see(p, 'Altura Bank gets it'); await tap(p, 'Done'); await tapLike(p, 'Bank transfer on its way'); await tap(p, 'Prototype: next step'); await see(p, 'A few minutes'); await tap(p, 'Prototype: next step'); await see(p, '2,714.05 USDC added'); await tap(p, 'Done'); await see(p, '1,790,075'); });
await check('bank transfer: too little and expired', async (p) => { await open(p, '&screen=add-bank-min'); await see(p, 'The least is 100.00 AED'); if (!(await p.getByRole('button', { name: 'Continue', exact: true }).isDisabled())) throw new Error('Continue is not off'); await open(p, '&screen=add-bank-expired'); await see(p, 'stopped working'); await tap(p, 'Get new details'); await see(p, 'I’ve sent it'); });

if (CHAT) {
  await check('chat: tabs', async (p) => { await open(p, '&screen=home'); await see(p, 'Accounts'); await tap(p, 'Activity', 'link'); await see(p, 'Aug 27, 2026'); await tap(p, 'Payments', 'link'); await see(p, 'Kristin Watson'); await tap(p, 'Cards', 'link'); await see(p, 'left to spend'); await tap(p, 'Paperwork', 'link'); await see(p, 'Get paid'); await tap(p, 'Home', 'link'); await see(p, 'ready to spend'); });
  await check('chat: send to a person', async (p) => { await open(p, '&screen=pay'); await tapLike(p, 'Kristin Watson', 'link'); await tap(p, 'Send'); await keys(p, '250'); await fill(p, 'Note', 'Lunch'); await tap(p, 'Send 250.00 USDC'); await see(p, 'Lunch'); await see(p, 'Now'); });
  await check('chat: request and cancel', async (p) => { await open(p, '&screen=chat'); await tap(p, 'Request'); await keys(p, '80'); await tap(p, 'Request 80.00 USDC'); await see(p, 'You asked for'); await tap(p, 'Cancel'); await see(p, 'Request cancelled'); });
  await check('chat: a business needs a reference', async (p) => { await open(p, '&screen=pay-business'); await tapLike(p, 'Acme Corp', 'link'); await tap(p, 'Pay'); await keys(p, '300'); if (!(await p.getByRole('button', { name: 'Continue', exact: true }).isDisabled())) throw new Error('Continue is on without a reference'); await fill(p, 'Reference', 'INV-77'); await tap(p, 'Continue'); await see(p, 'Check the details'); await tap(p, 'Pay 300.00 USDC'); await see(p, 'paid to Acme Corp'); });
  await check('chat: pay a bill from the ledger', async (p) => { await open(p, '&screen=biz-pay'); await tap(p, 'Continue'); await tap(p, 'Pay 1,290.00 USDC'); await see(p, 'paid to Nano Tech LLC'); });
  await check('chat: send from Home', async (p) => { await open(p, '&screen=home'); await tap(p, 'Send'); await tapLike(p, 'Sam Park'); await see(p, 'Send to Sam Park'); });
  await check('chat: request from a business is an invoice', async (p) => { await open(p, '&screen=who-request'); await tapLike(p, 'Meridian Health'); await see(p, 'New invoice'); });
  await check('chat: activity filters', async (p) => { await open(p, '&screen=activity'); await tap(p, 'In'); await see(p, 'in +'); await tap(p, 'Filters'); await tap(p, 'Last 7 days'); await tapLike(p, 'Show '); await tap(p, 'Last 7 days. Remove'); await fill(p, 'Search activity', 'zzz'); await see(p, 'Nothing matches'); await tap(p, 'Clear filters'); await see(p, 'Deli 77'); });
  await check('chat: a new business', async (p) => { await open(p, '&screen=pay'); await tap(p, 'Someone new'); await tap(p, 'A business'); await fill(p, 'Company name', 'Globex'); await fill(p, 'USDC wallet address', '0xabc1234567'); await tap(p, 'Add'); await see(p, 'payments with Globex yet'); });
  await check('chat: an account, the month and the rest from Home', async (p) => { await open(p, '&screen=home'); await tapLike(p, 'Reserve'); await see(p, 'Money you set aside'); await tap(p, 'Close'); await tapLike(p, 'Money in'); await see(p, 'Where it went'); await tap(p, 'Close'); await tap(p, 'Move'); await see(p, 'Move between accounts'); });
  await check('chat: paperwork', async (p) => { await open(p, '&screen=paper'); await tapLike(p, 'Tax Bureau Inc'); await see(p, 'Pay 11,600.00 USDC'); await tap(p, 'Close'); await tapLike(p, 'Get paid', 'link'); await see(p, 'Owed to you'); await tap(p, 'Back'); await tapLike(p, 'Bills', 'link'); await see(p, 'USDC to pay'); await tap(p, 'Back'); await tapLike(p, 'Expenses', 'link'); await see(p, 'Add an expense'); });
  await check('chat: a client opens its ledger', async (p) => { await open(p, '&screen=clients'); await tapLike(p, 'Northwind Ltd'); await see(p, 'Owes you'); await tap(p, 'Back'); await see(p, 'Get paid'); });
}

if (SKIN === 'cash') {
  await check('cash: three tabs', async (p) => { await open(p, '&screen=home'); await see(p, 'Balance · USDC'); await tap(p, 'Pay', 'link'); await see(p, 'ready to spend'); await tap(p, 'Activity', 'link'); await see(p, 'Aug 27, 2026'); await tap(p, 'Money', 'link'); await see(p, 'Paperwork'); });
  await check('cash: pay a person from the keypad', async (p) => { await open(p, '&screen=keypad'); await keys(p, '25'); await tap(p, 'Pay'); await tapLike(p, 'Kristin Watson'); await fill(p, 'For', 'Lunch'); await tap(p, 'Pay 25.00 USDC'); await see(p, 'Lunch'); await see(p, 'Now'); });
  await check('cash: request from the keypad', async (p) => { await open(p, '&screen=keypad'); await keys(p, '60'); await tap(p, 'Request'); await tapLike(p, 'Alan Rutledge'); await tap(p, 'Request 60.00 USDC'); await see(p, 'You asked for'); });
  await check('cash: a business goes on to its reference', async (p) => { await open(p, '&screen=keypad'); await keys(p, '100'); await tap(p, 'Pay'); await fill(p, 'To', 'Acme'); await tapLike(p, 'Acme Corp'); await fill(p, 'For', 'INV-9'); await tap(p, 'Continue'); await see(p, 'Pay Acme Corp'); await tap(p, 'Continue'); await see(p, 'Check the details'); await tap(p, 'Pay 100.00 USDC'); await see(p, 'paid to Acme Corp'); });
  await check('cash: request from a business is an invoice', async (p) => { await open(p, '&screen=keypad'); await keys(p, '900'); await tap(p, 'Request'); await tapLike(p, 'Meridian Health'); await tap(p, 'Make an invoice'); await see(p, 'New invoice'); });
  await check('cash: more than you have', async (p) => { await open(p, '&screen=keypad-over'); await see(p, 'You have 11,446.45 USDC'); if (!(await p.getByRole('button', { name: 'Pay', exact: true }).isDisabled())) throw new Error('Pay is not off'); });
  await check('cash: hide the balance', async (p) => { await open(p, '&screen=home'); await tap(p, 'Hide the balance'); await see(p, '••••'); await tap(p, 'Show the balance'); await see(p, '1,787,361'); });
  await check('cash: the card and back', async (p) => { await open(p, '&screen=home'); await tapLike(p, 'Main card', 'link'); await see(p, 'left to spend'); await tap(p, 'Back'); await see(p, 'Balance · USDC'); });
  await check('cash: paperwork from Money', async (p) => { await open(p, '&screen=home'); await tapLike(p, 'Get paid', 'link'); await see(p, 'Owed to you'); await tap(p, 'Back'); await see(p, 'Paperwork'); await tapLike(p, 'Bills', 'link'); await see(p, 'USDC to pay'); await tap(p, 'Back'); await tapLike(p, 'Expenses', 'link'); await see(p, 'Add an expense'); });
  await check('cash: an account, the month and move', async (p) => { await open(p, '&screen=home'); await tapLike(p, 'Reserve'); await see(p, 'Money you set aside'); await tap(p, 'Close'); await tapLike(p, 'October 2026'); await see(p, 'Where it went'); await tap(p, 'Close'); await tap(p, 'Move'); await see(p, 'Move between accounts'); });
  await check('cash: people from the search', async (p) => { await open(p, '&screen=home'); await tap(p, 'Find people and businesses'); await see(p, 'People'); await tapLike(p, 'Sam Park', 'link'); await see(p, 'Logo work'); });
  await check('cash: add money by bank transfer', async (p) => { await open(p, '&screen=home'); await tap(p, 'Add money'); await tapLike(p, 'From your bank'); await keys(p, '10000'); await see(p, '2,714.05 USDC'); await tap(p, 'Continue'); await tap(p, 'I’ve sent it'); await tap(p, 'Done'); await tapLike(p, 'Bank transfer on its way'); await tap(p, 'Prototype: next step'); await tap(p, 'Prototype: next step'); await see(p, '2,714.05 USDC added'); await tap(p, 'Done'); await see(p, '1,790,075'); });
  await check('cash: sign up lands on Money', async (p) => { await open(p, '&screen=verify-done'); await tap(p, 'Go to your account'); await see(p, 'Balance · USDC'); });
}

console.log(`${pass} of ${pass + fails.length} flows pass`); fails.forEach((f) => console.log('FAIL', f));
await browser.close();
