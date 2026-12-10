// Click-through test of the Home flows on the built dist/ (served from disk, as in qa.mjs).
// npm run build && node qa/flows.mjs   (CHROME=/path/to/chrome when Playwright's Chromium is not installed)
import { chromium } from 'playwright';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, extname } from 'node:path';

const ORIGIN = 'http://lighthouse.local';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg' };
const OUT = 'qa/report/flows';
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` (${detail})` : ''}`); };

async function newPage(width = 1440) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 } });
  await ctx.route(`${ORIGIN}/**`, (r) => { const p = new URL(r.request().url()).pathname; const f = join('dist', p === '/' ? 'index.html' : p); return existsSync(f) ? r.fulfill({ status: 200, contentType: TYPES[extname(f)], body: readFileSync(f) }) : r.fulfill({ status: 404 }); });
  await ctx.route('https://rsms.me/**', (r) => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
  try { await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: ORIGIN }); } catch { /* the copy falls back to its toast */ }
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`${ORIGIN}/?theme=light#/home`);
  await page.waitForTimeout(800);
  return { page, ctx, errors };
}
const toastText = async (page) => (await page.locator('.srn-toast').allInnerTexts()).join(' | ');
const mod = process.platform === 'darwin' ? 'Meta' : 'Control';

try {
  // 1. Send: validation, review, send; Home updates.
  {
    const { page, errors } = await newPage();
    await page.getByRole('button', { name: 'Send money', exact: true }).click();
    await page.waitForTimeout(400);
    await page.getByRole('button', { name: 'Review' }).click();
    await page.waitForTimeout(300);
    const err = await page.getByText('Add who you are paying.').count();
    const focused = await page.evaluate(() => document.activeElement?.closest('.srn-field')?.querySelector('label')?.textContent);
    check('Send: empty submit shows errors and focuses To', err === 1 && focused === 'To', `focus on ${focused}`);
    await page.getByRole('textbox', { name: 'To', exact: true }).fill('Maya Chen');
    await page.getByRole('textbox', { name: 'Amount', exact: true }).fill('999999');
    await page.getByRole('button', { name: 'Review' }).click();
    await page.waitForTimeout(300);
    check('Send: amount above available is refused', (await page.getByText(/That is more than the 11,446.45 USDC available/).count()) === 1);
    await page.getByRole('textbox', { name: 'Amount', exact: true }).fill('420');
    await page.locator('.srn-selectbox', { hasText: 'Reserve' }).click();
    await page.locator('.srn-selectbox', { hasText: 'Operating' }).click();
    await page.getByRole('button', { name: 'Review' }).click();
    await page.waitForTimeout(500);
    check('Send: review step shows the payment', (await page.getByRole('heading', { name: 'Review payment' }).count()) === 1 && (await page.getByText('Maya Chen').count()) > 0);
    await page.screenshot({ path: `${OUT}/send-review.png` });
    await page.getByRole('button', { name: /^Send 420.00/ }).click();
    await page.waitForTimeout(1300);
    check('Send: the sent result names the amount and the person, with no Toast', (await page.getByRole('heading', { name: 'Payment sent' }).count()) === 1 && /On its way to Maya Chen/.test(await page.getByRole('dialog').innerText()) && (await page.locator('.srn-toast').count()) === 0);
    await page.screenshot({ path: `${OUT}/send-done.png` });
    await page.getByRole('button', { name: 'Done' }).click();
    await page.waitForTimeout(500);
    const widget = (name) => page.locator(`section[aria-labelledby="w-${name}-title"]`).innerText();
    const bal = await widget('balance');
    const rec = await widget('recipients');
    check('Send: Home shows the new balance and the paid total', bal.includes('1,786,941.30') && rec.includes('4,916.00'), `${bal.split('\n')[1]} / ${rec.split('\n')[1]}`);
    check('Send: no page errors', errors.length === 0, errors.join('; '));
  }

  // 2. Add money, 3. Expense, 4. Detail + freeze, 5. Search, 6. Sidebar rail, 7. Theme
  {
    const { page, errors } = await newPage();
    await page.getByRole('button', { name: 'Add money' }).click();
    await page.waitForTimeout(400);
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.waitForTimeout(200);
    check('Add money: Continue without a choice asks for one', (await page.getByText('Choose how to add money.').count()) === 1);
    await page.getByRole('radio', { name: /USDC from a wallet/ }).click({ force: true });
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.waitForTimeout(500);
    await page.getByRole('textbox', { name: 'Wallet address' }).fill('0x91C4e2A7b5D03f8C61aE97d02B54c3F1aD8edead');
    await page.getByRole('button', { name: /Wallet or exchange/ }).click();
    await page.getByRole('option', { name: 'Coinbase' }).click();
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.waitForTimeout(1100);
    check('Add money: a wallet that can’t be used shows the Banner', (await page.getByText('This wallet can’t be used to add money').count()) === 1);
    await page.getByRole('button', { name: 'Use another wallet' }).click();
    await page.getByRole('textbox', { name: 'Wallet address' }).fill('0x91C4e2A7b5D03f8C61aE97d02B54c3F1aD8e7B20');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.waitForTimeout(1100);
    await page.getByRole('radio', { name: /Another network/ }).click({ force: true });
    await page.waitForTimeout(200);
    check('Add money: another network offers a bank transfer', (await page.getByText('Lighthouse can’t receive USDC on other networks').count()) === 1 && (await page.getByRole('button', { name: 'Use a bank transfer' }).count()) === 1);
    await page.getByRole('radio', { name: /Solana/ }).click({ force: true });
    await page.getByRole('button', { name: 'Show address' }).click();
    await page.waitForTimeout(200);
    check('Add money: the network must be confirmed', (await page.getByText('Confirm the network to continue.').count()) === 1);
    await page.getByRole('checkbox', { name: 'My wallet will send USDC on Solana' }).click({ force: true });
    await page.getByRole('button', { name: 'Show address' }).click();
    await page.waitForTimeout(500);
    await page.getByRole('button', { name: 'Copy address' }).click();
    await page.waitForTimeout(300);
    check('Add money: the Solana address and its copy toast', (await page.getByRole('heading', { name: 'Your Solana address' }).count()) === 1 && /Solana address copied/.test(await toastText(page)));
    await page.getByRole('button', { name: 'Done' }).click();
    await page.waitForTimeout(500);

    await page.locator('.lh-widgets').getByRole('link', { name: 'Expenses' }).click();
    await page.waitForTimeout(400);
    await page.getByRole('button', { name: 'Send for review', exact: true }).click();
    await page.waitForTimeout(300);
    check('Expense: empty submit shows errors', (await page.getByText('Add the merchant.').count()) === 1);
    await page.getByRole('textbox', { name: 'Merchant', exact: true }).fill('Uber');
    await page.getByRole('textbox', { name: 'Amount', exact: true }).fill('32.4');
    await page.getByRole('button', { name: /Category/ }).click();
    await page.waitForTimeout(300);
    await page.getByRole('option', { name: 'Meals' }).click();
    await page.waitForTimeout(200);
    await page.getByRole('button', { name: 'Send for review', exact: true }).click();
    await page.waitForTimeout(700);
    const exp = await page.locator('section[aria-labelledby="w-expenses-title"]').innerText();
    check('Expense: the Expenses widget counts it', exp.includes('118.30') && exp.includes('4 expenses in review.'), exp.split('\n').slice(1, 4).join(' / '));

    await page.keyboard.press(`${mod}+k`);
    await page.waitForTimeout(500);
    await page.keyboard.type('subscr');
    await page.waitForTimeout(300);
    const opts = await page.getByRole('option').allInnerTexts();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(1000); // a Sheet takes focus once it has entered (React Aria Sheet)
    check('Search: ⌘K, filter and Enter opens the result', opts.length === 1 && (await page.getByRole('heading', { name: 'Subscriptions' }).count()) >= 1, opts.join(','));
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);

    const openSheets = await page.locator('.srn-sheet').count();
    check('Search: Escape closes the opened result', openSheets === 0, `${openSheets} open`);
    // The web app starts with the rail (Dec 10, 2026); the logo expands it and ⌘B collapses it again.
    const railW = await page.locator('.lh-sidebar').evaluate((e) => e.getBoundingClientRect().width);
    await page.locator('a.srn-nav-item[href="#/cards"]').hover();
    await page.waitForTimeout(1100);
    await page.screenshot({ path: `${OUT}/rail-tooltip.png` });
    await page.getByRole('button', { name: 'Expand sidebar' }).click();
    await page.waitForTimeout(600);
    const fullW = await page.locator('.lh-sidebar').evaluate((e) => e.getBoundingClientRect().width);
    await page.keyboard.press(`${mod}+b`);
    await page.waitForTimeout(600);
    const backW = await page.locator('.lh-sidebar').evaluate((e) => e.getBoundingClientRect().width);
    check('Sidebar: starts as the rail, the logo expands it, ⌘B collapses it', railW === 64 && fullW === 240 && backW === 64, `${railW} → ${fullW} → ${backW}`);

    await page.getByRole('button', { name: 'Account: Dawid' }).click();
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${OUT}/account-menu.png` });
    await page.getByRole('menuitemradio', { name: 'Dark' }).click();
    await page.waitForTimeout(900);
    const theme = await page.evaluate(() => document.documentElement.dataset.theme);
    const bg = await page.evaluate(() => getComputedStyle(document.querySelector('.lh-pane')).backgroundColor);
    check('Account menu: the theme switches to Dark', theme === 'dark' && bg !== 'rgb(255, 255, 255)', `${theme} ${bg}`);
    await page.screenshot({ path: `${OUT}/dark-after-actions.png`, fullPage: true });

    await page.locator('a.srn-nav-item[href="#/cards"]').click();
    await page.waitForTimeout(500);
    check('Navigation: Cards is current and shows the Cards page', (await page.getByRole('heading', { name: 'Cards', level: 1 }).count()) === 1 && (await page.locator('a.srn-nav-item[href="#/cards"]').getAttribute('aria-current')) === 'page');
    check('Flows 2–7: no page errors', errors.length === 0, errors.join('; '));
  }

  // 8. Keyboard: the widget links on Home
  {
    const { page } = await newPage();
    await page.locator('.lh-widgets').getByRole('link', { name: 'Balance' }).focus();
    await page.keyboard.press('Tab');
    const name = await page.evaluate(() => document.activeElement?.textContent);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(800);
    check('Keyboard: Tab moves to the next card, Enter opens its page', /Cash flow/.test(name) && (await page.getByRole('heading', { name: 'Money movement', level: 1 }).count()) === 1, name);
  }

  // 9. Phone: drawer and a detail as a centred Modal
  {
    const { page, errors } = await newPage(390);
    await page.getByRole('button', { name: 'Open menu' }).click();
    await page.waitForTimeout(700);
    await page.screenshot({ path: `${OUT}/drawer.png` });
    await page.getByRole('dialog', { name: 'Main navigation' }).getByRole('link', { name: 'Transactions' }).click();
    await page.waitForTimeout(700);
    check('Phone: the drawer navigates and closes', (await page.getByRole('heading', { name: 'Transactions', level: 1 }).count()) === 1 && (await page.getByRole('dialog', { name: 'Main navigation' }).count()) === 0);
    await page.evaluate(() => { location.hash = '#/home'; });
    await page.waitForTimeout(600);
    const cols = await page.locator('.lh-widgets').evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length);
    await page.screenshot({ path: `${OUT}/phone-home.png` });
    check('Phone: Home shows the widgets in one column', cols === 1 && (await page.locator('.lh-widget').count()) === 8, `${cols} column(s)`);
    await page.locator('.lh-widgets').getByRole('link', { name: 'Payments' }).click();
    await page.waitForTimeout(700);
    check('Phone: a card opens its page', (await page.getByRole('heading', { name: 'Payments', level: 1 }).count()) === 1);
    check('Phone: no page errors', errors.length === 0, errors.join('; '));
  }

  // 9. The journey: Sign up by email → check your email → the link → Identity verification → Home
  {
    const { page, errors } = await newPage();
    await page.goto(`${ORIGIN}/?theme=light`);
    await page.waitForTimeout(600);
    check('Journey: the prototype opens on Create account', (await page.getByRole('heading', { name: 'Create account', level: 1 }).count()) === 1);
    await page.getByRole('textbox', { name: /Email or mobile/ }).fill('dawid@firefly.com');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.waitForTimeout(300);
    check('Sign up: an address with an account is refused', (await page.getByText('This email already has an account. Sign in below.').count()) === 1);
    await page.getByRole('textbox', { name: /Email/ }).fill('amara.okafor@example.com');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.waitForTimeout(500);
    await page.getByRole('textbox', { name: 'Password' }).fill('rainbow1');
    const weak = await page.locator('.srn-meter-value').innerText();
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.waitForTimeout(300);
    check('Sign up: a weak password is refused', weak === 'Very weak' && (await page.getByText('Use four random words or a longer password.').count()) === 1, weak);
    await page.getByRole('button', { name: 'Suggest new words' }).click();
    check('Sign up: new words are very strong', (await page.locator('.srn-meter-value').innerText()) === 'Very strong' && (await page.getByRole('textbox', { name: 'Password' }).inputValue()).split(' ').length === 4);
    await page.getByRole('link', { name: 'Why four random words?' }).click();
    await page.waitForTimeout(500);
    check('Sign up: Why four random words opens a Dialog with a close button', (await page.getByRole('dialog', { name: 'Why four random words?' }).count()) === 1 && (await page.getByRole('button', { name: 'Close' }).count()) === 1);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.waitForTimeout(1800);
    check('Sign up: the account lands on Check your email', (await page.getByRole('heading', { name: 'Check your email' }).count()) === 1);
    await page.getByRole('link', { name: 'open the link from the email' }).click();
    await page.waitForTimeout(500);
    check('Journey: the link opens Verify your identity', (await page.getByRole('heading', { name: 'Verify your identity' }).count()) === 1);
    await page.getByRole('button', { name: 'Start verification' }).click();
    await page.waitForTimeout(400);
    check('Verify: Choose your document is step 1 of 4 with ID card chosen', (await page.getByRole('img', { name: 'Step 1 of 4' }).count()) === 1 && await page.getByRole('radio', { name: /ID card/ }).isChecked());
    await page.getByRole('radio', { name: /Passport/ }).click({ force: true });
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.waitForTimeout(400);
    check('Verify: the document names the next step', (await page.getByRole('heading', { name: 'Get your passport ready' }).count()) === 1);
    await page.getByRole('button', { name: 'Take photo' }).click();
    await page.waitForTimeout(400);
    await page.getByRole('button', { name: 'Take photo' }).click();
    await page.waitForTimeout(900);
    await page.getByRole('button', { name: 'Start face scan' }).click();
    await page.waitForTimeout(3000);
    check('Verify: the face scan moves on to Checking your documents', (await page.getByRole('heading', { name: 'Checking your documents' }).count()) === 1 && (await page.getByRole('progressbar', { name: 'Checking your ID and selfie' }).count()) === 1);
    await page.waitForTimeout(4000);
    check('Verify: the check ends on You’re verified', (await page.getByRole('heading', { name: 'You’re verified' }).count()) === 1 && (await page.getByText('Passport checked').count()) === 1);
    await page.getByRole('button', { name: 'Go to Home' }).click();
    await page.waitForTimeout(600);
    check('Journey: Go to Home lands on Home with a toast', (await page.locator('#w-balance-title').count()) === 1 && /Identity verified/.test(await toastText(page)));
    check('Journey: no page errors', errors.length === 0, errors.join('; '));
  }

  // 10. Sign up by phone: the country, a wrong code, the right one
  {
    const { page, errors } = await newPage(390);
    await page.goto(`${ORIGIN}/?theme=light#/signup`);
    await page.waitForTimeout(600);
    await page.getByRole('textbox', { name: /Email or mobile/ }).fill('612345678');
    await page.getByRole('button', { name: /Country code/ }).click();
    await page.waitForTimeout(400);
    await page.getByRole('searchbox', { name: 'Search countries' }).fill('pol');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(400);
    check('Phone sign up: the country is picked by search', (await page.getByRole('button', { name: /Country code: Poland \+48/ }).count()) === 1);
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.waitForTimeout(500);
    await page.getByRole('textbox', { name: 'Verification code' }).fill('2173');
    await page.getByRole('button', { name: 'Create account' }).click();
    await page.waitForTimeout(300);
    check('Phone sign up: a wrong code is refused', (await page.getByText('This code is wrong. Check the SMS or send a new code.').count()) === 1);
    await page.getByRole('textbox', { name: 'Verification code' }).fill('2137');
    await page.getByRole('button', { name: 'Create account' }).click();
    await page.waitForTimeout(1500);
    check('Phone sign up: the right code opens Verify your identity', (await page.getByRole('heading', { name: 'Verify your identity' }).count()) === 1);
    check('Phone sign up: no page errors', errors.length === 0, errors.join('; '));
  }
  // 11. App pages: cards, transfer, invoices, tasks, settings. Each part runs on its own, so one stale step fails its check
  // instead of stopping the rest. The consoles have their own prototypes and QA (APP=compliance, APP=support).
  {
    const { page, errors } = await newPage();
    const part = async (name, fn) => { try { await fn(); } catch (e) { check(name, false, e.message.split('\n')[0]); } };
    await part('Cards: the docked panel', async () => {
      await page.goto(`${ORIGIN}/?theme=light#/cards`);
      await page.waitForTimeout(600);
      await page.getByRole('row', { name: /Main card/ }).click();
      await page.waitForTimeout(600);
      const aside = page.locator('aside.lh-aside');
      check('Cards: a row opens the card beside the list, the list stays and the row is current',
        (await aside.getByRole('heading', { name: 'Main card', level: 2 }).count()) === 1
        && (await page.getByRole('heading', { name: 'Cards', level: 1 }).count()) === 1
        && (await page.locator('.srn-table-row.is-current[data-current="true"]').count()) === 1
        && /#\/cards\/c3$/.test(page.url()));
      check('Cards: focus moves to the panel title', await page.evaluate(() => document.activeElement?.id === 'card-aside-title'));
      await page.getByRole('row', { name: /Spare card/ }).click();
      await page.waitForTimeout(600);
      check('Cards: another row swaps the panel', (await aside.getByRole('heading', { name: 'Spare card', level: 2 }).count()) === 1);
      await aside.getByRole('button', { name: 'Edit card' }).click();
      await page.waitForTimeout(500);
      check('Cards: Edit card in the panel opens Edit card', (await page.getByRole('heading', { name: 'Edit card' }).count()) >= 1);
      await page.getByRole('button', { name: 'Save changes' }).click();
      await page.waitForTimeout(700);
      check('Cards: saving goes back to the panel', /#\/cards\/c7$/.test(page.url()) && (await page.locator('aside.lh-aside').getByRole('heading', { name: 'Spare card' }).count()) === 1 && /Changes saved/.test(await toastText(page)));
      await page.keyboard.press(`${mod}+.`);
      await page.waitForTimeout(600);
      check('Cards: ⌘. closes the panel', (await page.locator('aside.lh-aside').count()) === 0 && /#\/cards$/.test(page.url()));
    });
    await part('Cards: freezing', async () => {
      await page.goto(`${ORIGIN}/?theme=light#/cards`);
      await page.waitForTimeout(600);
      await page.getByRole('row', { name: /AWS billing/ }).click();
      await page.waitForTimeout(500);
      await page.locator('aside.lh-aside').getByRole('button', { name: 'Freeze', exact: true }).click();
      await page.waitForTimeout(300);
      await page.getByRole('dialog').getByRole('button', { name: 'Freeze card' }).click();
      await page.waitForTimeout(600);
      check('Cards: freezing asks first, then shows the Frozen note and the Toast', (await page.getByText(/Frozen today/).count()) >= 1 && /Card frozen/.test(await toastText(page)));
    });
    await part('Cards: report lost or stolen', async () => {
      await page.locator('aside.lh-aside').getByRole('button', { name: 'More' }).click();
      await page.waitForTimeout(300);
      await page.getByRole('menuitem', { name: /Report lost or stolen/ }).click();
      await page.waitForTimeout(400);
      await page.getByRole('dialog').getByRole('button', { name: 'Report and replace' }).click();
      await page.waitForTimeout(900);
      check('Cards: Report and replace opens the replacement card', (await page.locator('aside.lh-aside').getByText('Virtual ••7781').count()) >= 1 && /replacement on its way/.test(await toastText(page)));
    });
    await part('Cards: the card page', async () => {
      await page.locator('aside.lh-aside').getByRole('button', { name: 'More' }).click();
      await page.waitForTimeout(300);
      await page.getByRole('menuitem', { name: 'Open card page' }).click();
      await page.waitForTimeout(700);
      check('Cards: More › Open card page opens Overview', (await page.getByRole('heading', { name: /AWS billing ••7781/ }).count()) >= 1 && /\/overview$/.test(page.url()));
    });
    await part('Cards: a new card', async () => {
      await page.goto(`${ORIGIN}/?theme=light#/cards`);
      await page.waitForTimeout(600);
      await page.getByRole('button', { name: 'New card' }).click();
      await page.waitForTimeout(400);
      await page.getByRole('button', { name: 'Create card' }).click();
      await page.waitForTimeout(600);
      check('Cards: a new card opens Card ready in a centred dialog over the list', (await page.getByRole('dialog').getByRole('heading', { name: 'Subscriptions is active' }).count()) === 1 && (await page.getByRole('heading', { name: 'Cards', level: 1 }).count()) === 1);
      await page.getByRole('button', { name: 'Continue' }).click();
      await page.waitForTimeout(600);
      check('Cards: Continue opens the new card', (await page.locator('aside.lh-aside').getByRole('heading', { name: 'Subscriptions' }).count()) === 1);
    });
    await part('Cards: the new card preview', async () => {
      await page.goto(`${ORIGIN}/?theme=light#/cards/new`);
      await page.waitForTimeout(600);
      await page.getByRole('textbox', { name: 'Card nickname' }).fill('Team travel');
      await page.getByRole('radio', { name: 'Physical' }).click();
      await page.waitForTimeout(400);
      const cap = await page.locator('.lh-new-card-caption').innerText();
      check('Cards: the card beside the form follows the nickname and the format', /Team travel/.test(cap) && /Physical ·/.test(cap) && (await page.getByRole('img', { name: /Team travel, physical card/ }).count()) === 1, cap.replace(/\n/g, ' | '));
    });
    await part('Cards: search', async () => {
      await page.goto(`${ORIGIN}/?theme=light#/cards`);
      await page.waitForTimeout(600);
      await page.getByRole('button', { name: 'Search cards' }).click();
      await page.getByRole('searchbox', { name: 'Search cards' }).fill('spare');
      await page.waitForTimeout(300);
      const found = await page.locator('.srn-table-body .srn-table-row').count();
      check('Cards: search narrows the list to Spare card', found === 1, String(found));
    });
    await part('Transfer', async () => {
      await page.goto(`${ORIGIN}/?theme=light#/payments`);
      await page.waitForTimeout(600);
      await page.keyboard.press(`${mod}+k`);
      await page.waitForTimeout(400);
      await page.keyboard.type('move money');
      await page.waitForTimeout(300);
      await page.keyboard.press('Enter');
      await page.waitForTimeout(800);
      const d = page.getByRole('dialog');
      await d.getByRole('textbox', { name: 'Amount' }).fill('100');
      await d.getByRole('button', { name: /Select an account/ }).click();
      await page.waitForTimeout(300);
      await page.getByRole('option', { name: /Reserve/ }).click();
      await page.waitForTimeout(300);
      await d.getByRole('button', { name: 'Continue' }).click();
      await page.waitForTimeout(600);
      check('Transfer: Continue opens Review transfer', (await page.getByRole('heading', { name: 'Review transfer' }).count()) === 1);
      await page.getByRole('dialog').getByRole('button', { name: 'Transfer', exact: true }).click();
      await page.waitForTimeout(1000);
      check('Transfer: the done step', (await page.getByRole('heading', { name: 'Your transfer is done' }).count()) === 1);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(400);
    });
    await part('Invoices', async () => {
      await page.goto(`${ORIGIN}/?theme=light#/invoices/new`);
      await page.waitForTimeout(600);
      await page.getByRole('button', { name: 'Add item' }).click();
      await page.waitForTimeout(400);
      await page.getByRole('textbox', { name: 'Description' }).fill('Logo animation');
      await page.getByRole('textbox', { name: 'Price' }).fill('800');
      await page.getByRole('button', { name: 'Add item' }).last().click();
      await page.waitForTimeout(400);
      const totalText = await page.locator('.srn-stat-value').first().innerText();
      await page.getByRole('button', { name: 'Preview' }).click();
      await page.waitForTimeout(400);
      await page.getByRole('button', { name: 'Send invoice' }).click();
      await page.waitForTimeout(500);
      check('Invoices: an item adds to the total and the invoice sends', totalText.includes('6,400.00') && (await page.getByRole('heading', { name: 'Invoice sent' }).count()) >= 1, totalText);
    });
    await part('Tasks', async () => {
      // Docked panel (Figma Tasks 1.2.b, the default): the task opens beside the board, no dialog.
      await page.goto(`${ORIGIN}/?theme=light#/tasks`);
      await page.waitForTimeout(600);
      await page.getByRole('button', { name: /Send a proof of address/ }).first().click();
      await page.waitForTimeout(800);
      const aside = page.locator('aside.lh-aside');
      check('Tasks: the task opens beside the board, not in a dialog', (await aside.count()) === 1 && (await page.getByRole('dialog').count()) === 0);
      check('Tasks: the open card is selected', (await page.locator('.lh-task-card[aria-current="true"]').count()) === 1);
      await aside.getByRole('button', { name: 'Send document' }).click();
      await page.waitForTimeout(300);
      check('Tasks: Send document without a file says what is missing', (await aside.getByRole('alert').innerText()).includes('Add your document first.'));
      await aside.locator('input[type="file"]').setInputFiles({ name: 'statement.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4') });
      await page.waitForTimeout(200);
      await aside.getByRole('button', { name: 'Send document' }).click();
      await page.waitForTimeout(1100);
      const inReview = await page.getByRole('heading', { name: /^In review/ }).first().innerText();
      check('Tasks: Send document moves the task to In review', /5/.test(inReview), inReview.replace(/\s+/g, ' '));
      check('Tasks: the panel closes after sending', (await page.locator('aside.lh-aside').count()) === 0);
      // Centred dialog (Figma 1.2.c): the scenario opens tasks in a Modal with Cancel and the action.
      await page.goto(`${ORIGIN}/?screen=tasks-dialog&theme=light`);
      await page.waitForTimeout(600);
      await page.getByRole('button', { name: /Verify your identity again/ }).first().click();
      await page.waitForTimeout(800);
      const dlg = page.getByRole('dialog');
      check('Tasks: in the dialog scenario the task opens in a dialog with Cancel', (await dlg.count()) === 1 && (await dlg.getByRole('button', { name: 'Cancel' }).count()) === 1 && (await page.locator('aside.lh-aside').count()) === 0);
      await dlg.getByRole('button', { name: 'Cancel' }).click();
      await page.waitForTimeout(600);
      check('Tasks: Cancel closes the dialog', (await page.getByRole('dialog').count()) === 0);
    });
    await part('Settings', async () => {
      await page.goto(`${ORIGIN}/?theme=light#/settings/preferences`);
      await page.waitForTimeout(600);
      await page.getByRole('radio', { name: 'Dark' }).click().catch(async () => { await page.getByRole('button', { name: 'Dark' }).click(); });
      await page.waitForTimeout(500);
      check('Settings: the theme switches from Preferences', (await page.evaluate(() => document.documentElement.dataset.theme)) === 'dark');
    });
    check('App pages: no page errors', errors.length === 0, errors.join('; '));
  }
} finally {
  await browser.close();
}
const failed = results.filter((r) => !r.ok);
console.log(`${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
