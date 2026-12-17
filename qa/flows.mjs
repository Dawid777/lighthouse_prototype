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
  await ctx.route(`${ORIGIN}/**`, (r) => { const p = new URL(r.request().url()).pathname; const f = join('dist', p.endsWith('/') ? `${p}index.html` : p); return existsSync(f) ? r.fulfill({ status: 200, contentType: TYPES[extname(f)], body: readFileSync(f) }) : r.fulfill({ status: 404 }); });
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
    // Lighthouse 2.0 (Figma Payments 1.1, after Cash App, Dec 11, 2026): Send money is a page; Review says what is missing.
    await page.getByRole('button', { name: 'Send money', exact: true }).click();
    await page.waitForTimeout(500);
    check('Send: Home opens the Send money page', (await page.getByRole('heading', { name: 'Send money', level: 1 }).count()) === 1 && /#\/transactions\/send$/.test(page.url()));
    await page.getByRole('button', { name: 'Review' }).click();
    await page.waitForTimeout(200);
    check('Send: Review says what is missing, in place', (await page.getByText('Enter an amount.').count()) === 1 && (await page.getByText('Choose who gets it.').count()) === 1);
    await page.getByRole('button', { name: 'Send to someone new' }).click();
    await page.waitForTimeout(400);
    await page.getByRole('textbox', { name: 'Name, email or wallet address' }).fill('North');
    await page.getByRole('row', { name: /Northwind Ltd/ }).click();
    await page.waitForTimeout(400);
    check('Send: someone new is added and picked', (await page.getByRole('button', { name: 'Northwind Ltd', pressed: true }).count()) === 1);
    await page.getByRole('button', { name: 'Alan Rutledge' }).click();
    const amount = page.getByRole('textbox', { name: 'Amount, USDC' });
    await amount.fill('999999'); await amount.blur();
    await page.waitForTimeout(200);
    check('Send: amount above available is refused', (await page.getByText(/More than the 11,446.45 available/).count()) === 1 );
    await amount.fill('420'); await amount.blur();
    await page.getByRole('textbox', { name: 'Note' }).fill('Design review');
    await page.waitForTimeout(200);
    check('Send: the summary shows the person and the amount', /Alan Rutledge[\s\S]*420\.00/.test(await page.getByRole('list', { name: 'What leaves your account' }).innerText()));
    await page.getByRole('button', { name: 'Review' }).click();
    await page.waitForTimeout(500);
    check('Send: review step shows the payment', (await page.getByRole('heading', { name: 'Review payment' }).count()) === 1 && (await page.getByRole('dialog').getByText('Alan Rutledge').count()) > 0 && (await page.getByRole('dialog').getByText('Design review').count()) > 0);
    await page.screenshot({ path: `${OUT}/send-review.png` });
    await page.getByRole('button', { name: /^Send 420.00 USDC/ }).click();
    await page.waitForTimeout(1600);
    check('Send: the sent result names the amount and the person, with no Toast', (await page.getByRole('heading', { name: 'Payment sent' }).count()) === 1 && /Sent to Alan Rutledge, USDC/.test(await page.getByRole('dialog').innerText()) && (await page.locator('.srn-toast').count()) === 0);
    await page.screenshot({ path: `${OUT}/send-done.png` });
    await page.getByRole('button', { name: 'Done' }).click();
    await page.waitForTimeout(500);
    const bal = await page.locator('.srn-stat-value').first().innerText();
    // Activity is the 2.0 transactions table from 768 (Dec 11, 2026): its first row after the header is the payment.
    const act = await page.getByRole('grid', { name: 'Activity' }).getByRole('row').nth(1).innerText();
    check('Send: Home shows the new balance and the payment first in Activity', bal.includes('1,786,941.30') && /Alan Rutledge/.test(act), `${bal} / ${act.replace(/\s+/g, ' ')}`);
    check('Send: no page errors', errors.length === 0, errors.join('; '));
  }

  // 2. Add money, 3. Expense, 4. Detail + freeze, 5. Search, 6. Sidebar rail, 7. Theme
  {
    const { page, errors } = await newPage();
    await page.getByRole('button', { name: 'Add money' }).click();
    await page.waitForTimeout(400);
    check('Add money: two ways, one tap each, no Continue', (await page.getByRole('row').filter({ hasText: /Bank transfer|USDC from a wallet/ }).count()) === 2 && (await page.getByRole('button', { name: 'Continue', exact: true }).count()) === 0);
    await page.getByRole('row', { name: /USDC from a wallet/ }).click();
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

    await page.keyboard.press(`${mod}+k`);
    await page.waitForTimeout(500);
    await page.keyboard.type('expense');
    await page.waitForTimeout(300);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(600);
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
    check('Expense: sending closes the dialog with a toast', (await page.getByRole('dialog').count()) === 0 && /Expense sent|sent for review/i.test(await toastText(page)), await toastText(page));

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
    // Lighthouse 2.0 starts with the Sidebar open (Figma Gen Z, section A); ⌘B makes it the rail and the logo opens it again.
    const fullW = await page.locator('.lh-sidebar').evaluate((e) => e.getBoundingClientRect().width);
    await page.keyboard.press(`${mod}+b`);
    await page.waitForTimeout(600);
    const railW = await page.locator('.lh-sidebar').evaluate((e) => e.getBoundingClientRect().width);
    await page.getByRole('button', { name: 'Expand sidebar' }).click();
    await page.waitForTimeout(600);
    const backW = await page.locator('.lh-sidebar').evaluate((e) => e.getBoundingClientRect().width);
    check('Sidebar: starts open, ⌘B makes the rail, the logo opens it', fullW === 240 && railW === 64 && backW === 240, `${fullW} → ${railW} → ${backW}`);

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

  // 8. Keyboard: Send money on Home opens the Send money page (Lighthouse 2.0)
  {
    const { page } = await newPage();
    await page.getByRole('button', { name: 'Send money' }).first().focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(800);
    check('Keyboard: Enter on Send money opens the payment', (await page.getByRole('heading', { name: 'Send money', level: 1 }).count()) === 1);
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
    await page.screenshot({ path: `${OUT}/phone-home.png` });
    check('Phone: Home shows the big number, the people and the activity', (await page.locator('.srn-stat--l').count()) === 1 && (await page.locator('.lh-person').count()) === 5);
    await page.getByRole('list', { name: 'Activity' }).getByRole('button').first().click();
    await page.waitForTimeout(800);
    check('Phone: an activity row opens its details', (await page.getByRole('dialog').count()) === 1);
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
    check('Journey: Go to Home lands on Home with a toast', (await page.locator('.srn-stat--l').count()) === 1 && /Identity verified/.test(await toastText(page)));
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
      check('Cards: the panel lists Recent with an All transactions link and Open card page', (await aside.getByRole('link', { name: 'All transactions' }).count()) === 1 && (await aside.getByRole('button', { name: 'Open card page' }).count()) === 1);
      await aside.getByRole('button', { name: 'Settings' }).click();
      await page.waitForTimeout(500);
      check('Cards: Settings in the panel opens Card settings', (await page.getByRole('heading', { name: 'Card settings' }).count()) >= 1);
      await page.getByRole('textbox', { name: /Per day/ }).fill('300');
      await page.getByRole('button', { name: 'Save changes' }).click();
      await page.waitForTimeout(400);
      check('Cards: a new limit asks for the passkey first', (await page.getByRole('dialog').getByRole('heading', { name: /Confirm it/ }).count()) === 1);
      await page.getByRole('button', { name: 'Continue with passkey' }).click();
      await page.waitForTimeout(800);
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
      check('Cards: Report and replace opens the replacement card', (await page.locator('aside.lh-aside').getByText(/This card replaces/).count()) >= 1 && /replacement on its way/.test(await toastText(page)));
    });
    await part('Cards: the card page', async () => {
      await page.locator('aside.lh-aside').getByRole('button', { name: 'Open card page' }).click();
      await page.waitForTimeout(700);
      check('Cards: Open card page opens Overview', (await page.getByRole('heading', { name: /AWS billing ••7781/ }).count()) >= 1 && /\/overview$/.test(page.url()));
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
      check('Cards: the search field sits in the header, where the icon was', (await page.locator('.srn-page-header .lh-header-search, header .lh-header-search').count()) === 1 && (await page.getByRole('button', { name: 'Search cards' }).count()) === 0);
    });
    await part('Transfer', async () => {
      await page.goto(`${ORIGIN}/?theme=light#/payments`);
      await page.waitForTimeout(600);
      await page.keyboard.press(`${mod}+k`);
      await page.waitForTimeout(400);
      await page.keyboard.type('transfer funds');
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
      // After Mercury (Dec 14, 2026): the full-focus editor with its steps; the invoice opens beside the list from 1024.
      await page.goto(`${ORIGIN}/?theme=light#/invoices/new`);
      await page.waitForTimeout(600);
      check('Invoices: the editor is full focus (no Sidebar) with its steps', (await page.locator('nav.lh-sidebar').count()) === 0 && (await page.getByRole('navigation', { name: 'Invoice steps' }).count()) === 1);
      await page.getByRole('button', { name: 'Add item' }).click();
      await page.waitForTimeout(400);
      await page.getByRole('textbox', { name: 'Description' }).fill('Logo animation');
      await page.getByRole('textbox', { name: 'Unit price' }).fill('800');
      await page.getByRole('dialog').getByRole('button', { name: 'Add item' }).click();
      await page.waitForTimeout(400);
      const totalText = await page.locator('.lh-inv-total').innerText();
      const paperText = await page.locator('.lh-inv-paper').innerText();
      await page.getByRole('button', { name: 'Continue' }).click();
      await page.waitForTimeout(300);
      check('Invoices: Continue opens Payment', (await page.getByRole('heading', { name: 'Payment', level: 2 }).count()) === 1);
      await page.getByRole('button', { name: 'Continue' }).click();
      await page.waitForTimeout(300);
      await page.getByRole('button', { name: 'Send invoice' }).click();
      await page.waitForTimeout(1200);
      check('Invoices: an item adds to the total and the preview, and the invoice sends', totalText.includes('6,400.00') && paperText.includes('Logo animation') && (await page.getByRole('heading', { name: 'Invoice sent' }).count()) >= 1, totalText);
      await page.getByRole('button', { name: 'See invoice' }).click();
      await page.waitForTimeout(800);
      const aside = page.locator('aside.lh-aside');
      check('Invoices: See invoice opens it beside the list', (await aside.getByRole('heading', { level: 2 }).count()) === 1 && (await page.getByRole('heading', { name: 'Invoices', level: 1 }).count()) === 1);
      await page.goto(`${ORIGIN}/?theme=light#/invoices`);
      await page.waitForTimeout(700);
      await page.getByRole('rowheader').first().click();
      await page.waitForTimeout(700);
      check('Invoices: a row opens the invoice beside the list', (await aside.count()) === 1);
      const had = await aside.getByRole('heading', { level: 2 }).innerText();
      await aside.getByRole('button', { name: 'Next invoice' }).click();
      await page.waitForTimeout(600);
      check('Invoices: Next invoice moves to the next one', (await aside.getByRole('heading', { level: 2 }).innerText()) !== had);
      await aside.getByRole('button', { name: 'Mark as paid' }).click();
      await page.waitForTimeout(400);
      await page.getByRole('dialog').getByRole('button', { name: 'Mark as paid' }).click();
      await page.waitForTimeout(600);
      check('Invoices: Mark as paid makes it Paid', (await aside.getByText('Paid', { exact: true }).count()) >= 1);
      await aside.getByRole('button', { name: 'Close' }).click();
      await page.waitForTimeout(600);
      check('Invoices: X closes the panel', (await page.locator('aside.lh-aside').count()) === 0);
    });
    await part('Invoices: due date', async () => {
      // Serenity DatePicker (SR-174, SR-175): the calendar opens from its button with two months, a press on a day picks
      // it and closes it, no Apply; the line under the field counts the days from the invoice date.
      await page.goto(`${ORIGIN}/?screen=invoice-new-payment&theme=light`);
      await page.waitForTimeout(800);
      const due = page.locator('.srn-datepicker').filter({ hasText: 'Due date' });
      await due.locator('.srn-date-button').click();
      await page.waitForTimeout(400);
      const grids = await page.locator('.srn-popover--calendar [role="grid"]').count();
      await page.locator('.srn-popover--calendar [role="grid"]').first().locator('.srn-calendar-cell:not(.is-outside)', { hasText: /^20$/ }).click();
      await page.waitForTimeout(400);
      const closed = (await page.locator('.srn-popover--calendar').count()) === 0;
      const desc = await due.locator('.srn-field-description').innerText();
      check('Invoices: the due date is picked from a two-month calendar that closes on the day', grids === 2 && closed && desc === 'In 43 days', `${grids} grids, closed ${closed}, ${desc}`);
    });
    await part('Customers', async () => {
      // Customers (Contacts until Dec 14, 2026): New customer adds a row; the customer opens Send money with them picked; Bill to
      // lists them; the old Invoices › Customers and #/contacts addresses open the Customers tab.
      await page.goto(`${ORIGIN}/?theme=light#/customers`);
      await page.waitForTimeout(600);
      await page.getByRole('button', { name: 'New customer' }).first().click();
      await page.waitForTimeout(400);
      const d = page.getByRole('dialog');
      await d.getByRole('button', { name: 'Save customer' }).click();
      await page.waitForTimeout(300);
      check('Customers: Save customer without a name says what is missing', (await d.getByText('Enter the company name.').count()) === 1);
      await d.getByRole('textbox', { name: 'Company name' }).fill('Lumen Studio Pte Ltd');
      await d.getByRole('textbox', { name: 'Email' }).fill('hello@lumenstudio.co');
      await d.getByRole('button', { name: 'Save customer' }).click();
      await page.waitForTimeout(600);
      check('Customers: the new customer is in the list', (await page.getByRole('rowheader', { name: /Lumen Studio Pte Ltd/ }).count()) === 1);
      // From 1024 a row opens the customer in the docked panel (exploration F, Dec 14, 2026); the page is one link away.
      await page.getByRole('rowheader', { name: /Adobe/ }).click();
      await page.waitForTimeout(700);
      const aside = page.locator('aside.lh-aside');
      check('Customers: a row opens the customer beside the table, not a new page', (await aside.getByRole('heading', { name: 'Adobe', level: 2 }).count()) === 1 && (await page.getByRole('heading', { name: 'Customers', level: 1 }).count()) === 1);
      check('Customers: the open row is marked', (await page.locator('.srn-table-row[data-key="adobe"], .srn-table-row[data-current="true"]').count()) >= 1);
      await page.getByRole('rowheader', { name: /Acme Corp/ }).click();
      await page.waitForTimeout(700);
      check('Customers: another row swaps the panel and lists what is open', (await aside.getByRole('heading', { name: 'Acme Corp', level: 2 }).count()) === 1 && (await aside.getByRole('link', { name: /INV-/ }).count()) >= 1);
      await aside.getByRole('link', { name: 'Open customer page' }).click();
      await page.waitForTimeout(700);
      check('Customers: a row opens the customer', (await page.getByRole('heading', { name: 'Acme Corp', level: 1 }).count()) === 1);
      await page.getByRole('button', { name: 'Send money' }).first().click();
      await page.waitForTimeout(700);
      check('Customers: Send money opens with the customer picked', (await page.getByRole('button', { name: 'Acme Corp', pressed: true }).count()) === 1);
      await page.goto(`${ORIGIN}/?theme=light#/invoices/new`);
      await page.waitForTimeout(600);
      await page.getByRole('combobox', { name: 'Bill to' }).fill('Lumen');
      await page.waitForTimeout(400);
      check('Customers: Bill to lists the new customer', (await page.getByRole('option', { name: /Lumen Studio Pte Ltd/ }).count()) === 1);
      await page.keyboard.press('Escape');
      await page.goto(`${ORIGIN}/?theme=light#/invoices/customers`);
      await page.waitForTimeout(700);
      check('Customers: the old Invoices › Customers address opens the Customers tab', page.url().endsWith('#/customers/pay-you') && (await page.getByRole('heading', { name: 'Customers', level: 1 }).count()) === 1, page.url());
      // Search (Serenity 2.0 Tables 1.4): the header icon turns into the field in place; it filters; X clears; no results.
      await page.goto(`${ORIGIN}/?theme=light#/customers`);
      await page.waitForTimeout(700);
      check('Customers: no search field until the search icon is pressed', (await page.getByRole('searchbox', { name: 'Search customers' }).count()) === 0);
      await page.getByRole('button', { name: 'Search customers' }).click();
      await page.waitForTimeout(300);
      const sb = page.getByRole('searchbox', { name: 'Search customers' });
      check('Customers: the search icon turns into a focused field', (await sb.count()) === 1 && (await sb.evaluate((e) => e === document.activeElement)));
      await sb.fill('north');
      await page.waitForTimeout(300);
      check('Customers: the search narrows the list', (await page.getByRole('rowheader', { name: /Northwind/ }).count()) === 2 && (await page.getByRole('rowheader', { name: /Acme Corp/ }).count()) === 0);
      await sb.fill('Vertex');
      await page.waitForTimeout(300);
      check('Customers: no results says so with Clear search', (await page.getByText('No results for “Vertex”').count()) === 1);
      await page.getByRole('button', { name: 'Clear search' }).first().click();
      await page.waitForTimeout(300);
      check('Customers: Clear search shows every customer again', (await page.getByRole('rowheader', { name: /Acme Corp/ }).count()) === 1);
      await page.goto(`${ORIGIN}/?theme=light#/customers/you-pay`);
      await page.waitForTimeout(600);
      check('Customers: the You pay view lists who you pay', (await page.getByRole('rowheader', { name: /AWS/ }).count()) === 1 && (await page.getByRole('rowheader', { name: /Alex Smith/ }).count()) === 0);
      await page.getByRole('rowheader', { name: /AWS/ }).click();
      await page.waitForTimeout(700);
      await page.locator('aside.lh-aside').getByRole('button', { name: 'Close' }).click();
      await page.waitForTimeout(700);
      check('Customers: closing the panel keeps the view it was opened from', (await page.locator('aside.lh-aside').count()) === 0 && (await page.getByRole('rowheader', { name: /Alex Smith/ }).count()) === 0 && page.url().endsWith('#/customers/you-pay'), page.url());
      await page.goto(`${ORIGIN}/?theme=light#/contacts/acme-corp`);
      await page.waitForTimeout(700);
      check('Customers: an old #/contacts address opens the customer', page.url().endsWith('#/customers/acme-corp') && (await page.locator('aside.lh-aside').getByRole('heading', { name: 'Acme Corp' }).count()) === 1, page.url());
    });
    // Search names every page and action once (review item 41, Dec 15, 2026).
    await part('Search has no doubles', async () => {
      await page.goto(`${ORIGIN}/?theme=light#/home`);
      await page.waitForTimeout(600);
      await page.keyboard.press('Control+k');
      await page.waitForTimeout(500);
      const names = await page.getByRole('dialog', { name: 'Search' }).locator('.srn-listbox-section').evaluateAll((s) => s.slice(0, 2).flatMap((x) => [...x.querySelectorAll('[role=option]')].map((o) => o.textContent.trim())));
      check('Search: every page and action is there once', names.length > 12 && new Set(names).size === names.length, names.join(', '));
      await page.keyboard.press('Escape');
    });
    // A bill on the iPhone opens as a sheet over Payments and is paid after Face ID (review item 43, Dec 15, 2026).
    await part('A bill on the iPhone', async () => {
      const size = page.viewportSize();
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(`${ORIGIN}/ios/?theme=light&bare=1&screen=payments`);
      await page.waitForTimeout(900);
      await page.locator('.lh-rows .lh-row').first().click();
      await page.waitForTimeout(900);
      const sheet = page.getByRole('dialog', { name: 'Tax Bureau Inc' });
      check('iPhone bill: a row opens its sheet', (await sheet.count()) === 1);
      await sheet.getByRole('button', { name: /^Pay 11,600\.00/ }).click();
      await page.waitForTimeout(5000);
      check('iPhone bill: paid after Face ID, the list is back', (await sheet.count()) === 0 && (await page.locator('.lh-rows').getByText('Tax Bureau Inc').count()) === 0);
      await page.setViewportSize(size);
    });
    // Sorting on a phone (decision 2A, Dec 15, 2026): the sort icon in the header of every list, as on Tasks.
    await part('Sort on a phone', async () => {
      const size = page.viewportSize();
      await page.setViewportSize({ width: 390, height: 844 });
      for (const [route, order] of [['cards', 'Spent this month: high to low'], ['payments', 'Amount: high to low'], ['transactions', 'Amount: high to low'], ['invoices', 'Amount: high to low']]) {
        await page.goto(`${ORIGIN}/?theme=light#/${route}`);
        await page.waitForTimeout(600);
        const header = page.locator('.srn-page-header');
        const row = page.locator('.lh-rows .lh-row').first();
        const before = await row.innerText();
        await header.getByRole('button', { name: 'Sort', exact: true }).click();
        await page.getByRole('menuitemradio', { name: order }).click();
        await page.waitForTimeout(400);
        check(`Sort on a phone: ${route} sorts from the header icon`, (await header.getByRole('button', { name: `Sorted by ${order}` }).count()) === 1 && (await row.innerText()) !== before, before.replace(/\s+/g, ' '));
      }
      await page.setViewportSize(size);
    });
    await part('Tasks', async () => {
      // Docked panel (Figma Tasks 1.2.b, the default): the task opens beside the board, no dialog.
      await page.goto(`${ORIGIN}/?theme=light#/tasks`);
      await page.waitForTimeout(600);
      // Sorting (Dec 15, 2026): the sort icon in the PageHeader, after Filters, opens the Menu of the orders.
      const header = page.locator('.srn-page-header');
      const sortIcon = header.getByRole('button', { name: 'Sort', exact: true });
      check('Tasks: the sort icon is in the header, the only Sort on the page', (await sortIcon.count()) === 1 && (await page.getByRole('button', { name: 'Sort', exact: true }).count()) === 1);
      const amounts = () => page.getByRole('list', { name: 'Done' }).getByRole('listitem').allInnerTexts();
      const before = await amounts();
      await sortIcon.click();
      await page.getByRole('menuitemradio', { name: 'Date: oldest first' }).click();
      await page.waitForTimeout(400);
      check('Tasks: choosing an order sorts the board and names the icon', (await header.getByRole('button', { name: 'Sorted by Date: oldest first' }).count()) === 1 && (await amounts()).join() !== before.join());
      await page.getByRole('button', { name: /Send a proof of address/ }).first().click();
      await page.waitForTimeout(800);
      const aside = page.locator('aside.lh-aside');
      check('Tasks: the task opens beside the board, not in a dialog', (await aside.count()) === 1 && (await page.getByRole('dialog').count()) === 0);
      await aside.getByRole('button', { name: 'Send document' }).click();
      await page.waitForTimeout(300);
      check('Tasks: Send document without a file says what is missing', (await aside.getByRole('alert').innerText()).includes('Add your document first.'));
      await aside.locator('input[type="file"]').setInputFiles({ name: 'statement.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4') });
      await page.waitForTimeout(200);
      await aside.getByRole('button', { name: 'Send document' }).click();
      await page.waitForTimeout(1100);
      const inReview = await page.getByRole('list', { name: 'In review' }).getByRole('listitem').count();
      check('Tasks: Send document moves the task to In review', inReview === 5, `${inReview} in review`);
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
