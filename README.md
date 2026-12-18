# Lighthouse prototype

## Four prototypes

| Prototype | Address | For | Figma |
| --- | --- | --- | --- |
| Lighthouse web app | `/` | Customers on desktop | Sign up … Settings, Help |
| Lighthouse Compliance | `/compliance/` | Compliance analysts and officers | 👷 Design: Compliance console |
| Lighthouse Support | `/support/` | Support agents | 👷 Design: Support console |
| Lighthouse iOS app | `/ios/` | Customers on iPhone | 👷 Design: iOS app |
| Lighthouse desktop app | `/desktop/` | Customers on a computer: the iOS app 2.0 as a web app (Dec 16, 2026) | not in Figma yet |
| Lighthouse iOS app, Revolut look | `/ios-4/` | The iOS app 2.0 restyled after Revolut, in black, white and grey (Dec 16, 2026) | not in Figma yet |
| Lighthouse iOS app, Revolut colours | `/ios-5/` | Revolut visual language after its iOS screens on Mobbin (blue top that fades into the page, black Dark mode, white or black pill buttons), outside the Serenity palette on purpose (Dec 16, 2026) | not in Figma yet |
| Lighthouse iOS app, Wise look | `/ios-6/` | The iOS app 2.0 after Wise's iOS screens on Mobbin: its own Home, tabs (Home, Cards, Recipients, Payments) and profile; outside the Serenity palette on purpose (Dec 17, 2026) | not in Figma yet |
| Lighthouse iOS, new app | `/ios-7/` | The iOS app designed again from nothing: minimal, mobile only, Serenity black, white and grey; three tabs, sheets from the bottom, the rest behind drop-downs (Dec 17, 2026) | not in Figma yet |
| Lighthouse iOS, new app with chat payments | `/ios-8/` | The new app, second take: Home without activity, an Activity tab with filters, Payments as threads (a chat with a person, a ledger with a business) (Dec 17, 2026) | not in Figma yet |
| Lighthouse iOS, new app with a mood | `/ios-9/` | The app of `/ios-8/` with more character: a display typeface for numbers, Dark first, emoji, the owner's accent colour, reactions and quick amounts in a chat, a gradient behind the balance, looser words. Leaves Serenity on purpose, an exploration (Dec 17, 2026) | not in Figma yet |
| Lighthouse iOS, new app with three tabs | `/ios-12/` | The app of `/ios-8/` with three tabs (Home, Payments, Cards): Paperwork folded into Payments as two numbers above the list (Owed to you, To pay), Activity opened from Home (the latest three, See all, search), Expenses and the month under More in Activity (Dec 17, 2026) | not in Figma yet |
| Lighthouse iOS, three tabs, simpler | `/ios-13/` | `/ios-12/` taken one step further after a walk-through: Home with three actions and the latest payments on the first screen, Payments without a switch (people as a row of faces, businesses as a list with Get paid and Bills above it), the month as a row in Activity, sheets that can be pulled down; with the mood of `/ios-9/` (Dec 18, 2026) | not in Figma yet |
| Lighthouse iOS for Gen Z | `/ios-14/` | The iOS app designed again from how Gen Z uses apps (Figma page `👷 Design: iOS app for Gen Z`): the three tabs of `/ios-13/` in Serenity's own type and black main button, photos for people and the buildings icon for businesses (no initials, no emoji), a sent payment as the light bubble on the right, and one search for everything (people, businesses, payments, actions) opened from Home. The aurora and the glass stay as the one thing that is not in Figma. | `src/mobile/NextFresh.jsx`, `fresh-scenarios.js` |
| Lighthouse iOS after Kevin Dukkon | `/ios-15/` | The iOS app designed again from zero, the way Kevin Dukkon (kevdu.co) draws software (Figma page `👷 Design: iOS app after Kevin Dukkon`): a grey ground and white cards with a hairline, a card as a small tool (title with a count, body, grey foot), numbers with a split bar or a row of blocks, one dot-and-tag language for state, Activity as a status board grouped by day. Four tabs: Overview, Activity, Payments, Cards. The flows under them are the ones of the earlier takes, in this skin. | `src/mobile/Duk.jsx`, `duk.css`, `duk-scenarios.js` |
| Lighthouse iOS app, Cash look | `/ios-3/` | The iOS app 2.0 restyled after Cash App, in black, white and grey (Dec 16, 2026) | not in Figma yet |
| Lighthouse iOS app 2.0 | `/ios-2/` | Customers on iPhone: a phone-first app of its own (Dec 16, 2026) | not in Figma yet |

Each is its own app with its own prototype map (`#/map`). The consoles open on staff sign-in: the company SSO with a passkey
(ADR-0001), only on the Lighthouse network (ADR-0008), a warning a minute before the 15-minute idle sign-out (SES-4), and a
passkey step-up that names the action (UX-103, UX-110, UX-134). The sign-in in the prototype confirms after a moment.
`?screen=<id>` opens a screen of that prototype, e.g. `/compliance/?screen=idle-warning`. QA: `npm run qa` for the web app,
`APP=compliance npm run qa` or `APP=support npm run qa` for a console, `APP=ios npm run qa` for the iOS app (390 only).

The iOS app (`src/IosApp.jsx`, `src/screens/Ios.jsx`, `src/styles/ios.css`) runs the web app's screens at iPhone width inside
the iPhone chrome of the Figma iOS page: status bar, toolbar with Back and the screen's actions, the tab bar (Home, Cards,
Payments, Activity, More) and the home indicator. Dialogs open as bottom sheets. On a wide screen `/ios/` draws an iPhone
and runs the app inside it; on a phone (or with `?bare`) the app fills the screen. iOS only: Continue with Apple, Face ID
after sign-up, Welcome back with Face ID (a passkey on the iPhone, ADR-0002) and Face ID before a transfer or a payment.

The iOS app 2.0 (`ios-2/index.html`, `src/mobile/`) is a separate prototype: it does not run the web screens, it is designed
for the phone, on the same data and reducer as the web app (`src/data.js`). Four tabs (Home, Cards, Activity, More) and one
plus for every money action; money flows start with the amount on an in-app keypad; short tasks are bottom sheets; Face ID
stands before money leaves and before card details show. Scenarios: `src/mobile/scenarios.js` (151). QA: `node qa/ios2.mjs`
(every scenario at 390, Light and Dark; `WIDE=1` for 768) and `node qa/ios2-flows.mjs` (23 journeys). `/ios/` stays as it was.
The desktop app (`desktop/index.html`, `src/mobile/desktop-main.jsx`, `src/mobile/desktop.css`) is the same app and the same
scenarios for a computer: from 1024 a Sidebar, an inset canvas, side panels in place of bottom sheets and dialogs in place of
full-screen flows; from 1280 two columns on Home and on a card; below 1024 the phone layout. A passkey stands where the
iPhone has Face ID. QA: `BASE=http://localhost:4173/desktop/ SIZE=1440x900 node qa/ios2.mjs` and
`DESKTOP=1 BASE=http://localhost:4173/desktop/ node qa/ios2-flows.mjs`. Its Vercel project is `lighthouse-desktop`.
The Cash look (`ios-3/index.html`, `src/mobile/cash-main.jsx`, `src/mobile/cash.css`, `src/mobile/Cash.jsx`) is the iOS app 2.0
with its own Home (a balance card and a grid of tiles), Pay as the middle tab (a dark keypad, then Request or Pay), raised white
tiles on a grey canvas and bigger, bolder type. QA: `CASH=1 BASE=http://localhost:4173/ios-3/ node qa/ios2.mjs` and the same
for `qa/ios2-flows.mjs`. Its Vercel project is `lighthouse-cash`.
The Revolut look (`ios-4/index.html`, `src/mobile/revo-main.jsx`, `src/mobile/Revo.jsx`, `src/mobile/revo.css`) is the iOS app 2.0
with a dark gradient hero on Home (balance in the middle, Accounts, four round glass actions), flat white cards and widgets,
glass bars and a compact floating tab bar with Pay in the middle. QA: `REVO=1 CASH=1 BASE=http://localhost:4173/ios-4/` with
`node qa/ios2.mjs` and `node qa/ios2-flows.mjs`. Its Vercel project is `lighthouse-revo`.
Its own Vercel project, `lighthouse-ios`, builds the same repository; on its addresses the root opens `/ios-2/` (vercel.json).

A clickable prototype of the Lighthouse web app, built on **Serenity 2.0**: React Aria Components styled with the Serenity tokens and motion patterns, in Light and Dark, at every width. It is built in stages and deployed on Vercel. It is for trying and testing flows, not production code: component and prop names follow Serenity, and the shipping code stays with the developers.

## Stage 1: Home

The source is the Figma file *Lighthouse (Web App) Serenity 2.0*, page **👷 Design: Home**, iteration **1.0.a Home**:

| Width | Figma frame |
| --- | --- |
| Desktop 1440 | `71:5507` |
| Tablet 768 | `74:27435` |
| Phone 390 | `53:5059` |

### What you can click

- **Sidebar** (Serenity Sidebar over the React Aria NavigationTree): every section; sections other than Home show a placeholder. Collapse sidebar or ⌘B / Ctrl+B turns it into the rail (with Tooltips); the logo expands it again. The choice is remembered.
- **Search**: the Search row, ⌘K / Ctrl+K or / opens GlobalSearch (pages, actions, transactions, cards, accounts). Type to filter, arrows and Enter to open.
- **Send**: form with validation, review, send. The new transaction, the new balance and the recipient show up on Home.
- **Add money**: the stage 2 flow below.
- **Balance chart**: hover, tap or focus a point; Left, Right, Home and End move between points.
- **Spending donut and legend**: hover, focus or tap to highlight a category.
- **Rows** (transactions, cards, accounts, expenses, recipients): a GridList, so arrows move and Enter opens the detail. On desktop it opens in a Sheet from the right, below 1024 in a centred Modal (SR-276). Cards can be frozen and unfrozen.
- **Submit an expense**: the expense appears under Expenses.
- **Account menu** (the avatar): Settings, Help, the theme (Light, Dark, System) and Log out.
- **Tablet and phone**: the TopBar with the menu (the Sidebar in a Sheet from the left), search, notifications and the account menu.

State lives in memory, so reloading the page resets it.

### Screens and states

Every screen and state has an address, `?screen=<id>`, and `?theme=dark` or `?theme=light` picks the mode:

`home`, `home-after-actions`, `send-form`, `send-review`, `send-done`, `add-money`, `expense`, `detail-transaction`, `detail-card`, `detail-account`, `search`, `drawer`, `cards`.

For example `/?screen=send-review&theme=dark`. The map is `SCREENS` in `src/App.jsx`.

## Stage 2: one journey, Sign up → Identity verification → Home → Add money

The prototype now opens on **Create account** and runs the whole journey:

| Flow | Figma page | What you can click |
| --- | --- | --- |
| Sign up: email or phone | `8:2971` | Email path: password with four suggested words, the strength Meter, "Why four random words?", Check your email, the expired link. Phone path: the country (search), the SMS code with Resend. Continue with Google skips to verification. |
| Identity verification: ID and selfie | `17:6445` | Start, choose the document, get it ready, the camera, the selfie, the face scan, Checking (runs by itself), You're verified → Home. |
| Add money | `545:21868` | Bank transfer or USDC from a wallet; the wallet check; the network (Base, Solana, another); the address with Copy address. |

Prototype rules, also written on the screens: an address at firefly.com already has an account, the SMS code is 2137, a wallet address containing "dead" can't be used, and Check your email offers the email link (and the link after 24 hours). The bank transfer, the arrival time and the fee stay placeholders until PT-1; Base and Solana both stay until UXQ-17.

The **Prototype map** (`#/map`, also in the Account menu) links every screen and state. Their ids: `signup`, `signup-phone`, `signup-country`, `signup-email-taken`, `signup-password`, `signup-password-weak`, `signup-why`, `signup-creating`, `signup-check-email`, `signup-code`, `signup-code-wrong`, `signup-code-incomplete`, `signup-expired`, `verify`, `verify-document`, `verify-document-error`, `verify-id-ready`, `verify-camera`, `verify-unreadable`, `verify-selfie`, `verify-face-scan`, `verify-checking`, `verify-done`, `verify-failed`, `add-money`, `add-money-wallet`, `add-money-wallet-blocked`, `add-money-network`, `add-money-network-other`, `add-money-address`, `add-money-address-error`.

The brand photo beside the forms is the Serenity template's placeholder (glassRibbon) until the Lighthouse brand image arrives.

## Stage 3: the whole Lighthouse prototype

Every screen in the Figma file is in the prototype, linked together. The Sidebar reaches each section; the Account menu has Settings and the Prototype map.

| Section | Figma | What you can click |
| --- | --- | --- |
| Cards | `25:7122` | The list (All cards · Physical · Virtual); from 1024 a card opens beside the list in a docked panel (1.0.j Card selected, after Mercury): the card, Edit card, Freeze, More (Open card page, Show details, Spend controls, Copy billing address, Report lost or stolen), Spent this month and the facts. The card's page (Overview, Transactions) is `#/cards/<id>/overview`; below 1024 and on iOS a card opens its page. New card → Card ready. |
| Transactions | `47:9901` | The month's list with a type filter, a transaction's details with the receipt DropZone, Transfer funds (form, review, done), Send money (pick or upload a bill). |
| Payments | `51:5678` | Inbox · Needs approval · Scheduled · Paid, the overdue Meter, Upload bill. |
| Money movement, Move money | `84:7472`, `84:7474` | Money in · Money spent, the month chart, an empty month; Transfer, Deposit and Request. |
| Invoices | `55:12505` | All · Unpaid · Paid · Drafts; New invoice (customer, new customer, items, errors, preview, sent); details for unpaid, overdue, paid, draft and cancelled invoices with More (mark as paid, duplicate, reminders, cancel), Payment link and Send reminder; Customers; Reminders with the email preview. |
| Tasks | `63:5057` | One board To do · In review · Done (three columns from 1024, groups below), all caught up. A task opens beside the board in a docked panel (1.2.b, the default; a Sheet from 768 to 1023) or, with the scenario Tasks: open in a dialog, in a centred dialog (1.2.c); a document task takes its file in a DropZone. |
| Settings | `66:5057` | Account, Preferences (the theme switch works), Privacy and data. |
| Consoles | `471:7471`, `474:7471` | A separate section at `#/console/...`: the Compliance queue, screening match with decisions and evidence access, customer view with revealed identifiers, EDD with a partially applied restriction, four-eyes approval, breach clocks, reporting; the Support queue (live, empty, can't load), contacts confirmed and not, customer view and dispute, money case and correction approval, and the customer-app screens (get help, contact states, can't sign in and recovery, dispute, data request, missing deposit). |

Team has no screens in Figma yet, so it stays a placeholder.

## Stack

Vite, React 18 and React Aria Components 1.22.

- `src/styles/tokens.css`: every Serenity token (Light and Dark, Desktop, Tablet and Mobile, Reduced motion) and the `.text-*` and `.effect-*` classes. `src/styles/motion.css`: one class per Serenity motion pattern. Both come from the Serenity plugin's prototype starter and are never edited by hand; copy them again after a plugin update.
- `src/serenity/`: the Serenity components over React Aria (Button, Button: Icon, Link, TextField, NumberField, TextArea, Select, SelectBoxGroup, Dialog, Modal, Sheet, Popover, Menu, Tooltip, Toast, Stat, Badge, EmptyState, DescriptionList, Avatar, Keyboard, PageHeader, GridList, Chart, Sidebar, TopBar, GlobalSearch).
- `src/styles/components.css` and `src/styles/app.css`: their styles and the layout, tokens only.
- `src/screens/`: Home, the placeholder, the flows (Send, Add money, Expense) and the detail panel.
- `src/data.js`: the prototype data and state.

## Run locally

```bash
npm install
npm run dev          # open the address it prints
```

## QA

```bash
npm run build
npm run qa           # screenshots at 1440, 768, 390 in Light and Dark, axe (WCAG 2.2 AA), focus rings, reduced motion
node qa/flows.mjs    # clicks through every flow on Home
```

Both serve `dist/` from disk through Playwright, so no server is needed. When Playwright's own Chromium is not installed, point them at an installed Chrome: `CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" npm run qa`. The report and screenshots land in `qa/report/`.
