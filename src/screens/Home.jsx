import React, { useState } from 'react';
import { Button as AriaButton, Meter as AriaMeter, Link as AriaLink, MenuTrigger } from 'react-aria-components';
import { Button, Link, ButtonIcon } from '../serenity/Button.jsx';
import { Popover, Menu, MenuItem, MenuSeparator } from '../serenity/Overlays.jsx';
import { Stat, EmptyState, PageHeader, Avatar, Badge } from '../serenity/Content.jsx';
import { toast } from '../serenity/Overlays.jsx';
import { Icon } from '../icons.jsx';
import { IOS } from '../platform.js';
import { cx } from '../serenity/Button.jsx';
import { GridList, GridListItem } from '../serenity/GridList.jsx';
import { useStore, total } from '../data.js';
import { usePreset, useMedia } from '../hooks.js';
import { ReminderBanner } from '../serenity/Status.jsx';
import { fmt, signed, compactK, pct } from '../format.js';

// Home: the widget dashboard on the web (HomeWidgets), the iPhone Home on iOS (HomeIos). The only Home of the prototype
// (Dec 10, 2026: Home: simple removed; the web app opens it with the Sidebar as the rail).
export function Home({ open, preset: initial }) {
  const preset = usePreset('home', initial);
  const openRow = (key) => open({ kind: 'detail', key: String(key) });
  if (IOS) return <HomeIos open={open} openRow={openRow} preset={preset} />;

  return <HomeWidgets open={open} load={preset.load} noReminder={preset.noReminder} />;
}

// Home (Figma 1.0.a Home, Dec 10, 2026, the simple cards of 1.0.cy AE; 1440 1202:92773, 768 1148:36434, 390 1148:36659;
// with the reminder 1.0.b 1202:99204, 1202:98711, 1202:98835; after the Payments
// card the designer drew, 1181:413669): eight cards, one per part of the product: Balance, Cash flow, Invoices, Payments,
// Tasks, Cards, Expenses and Recent recipients. Each card is its name, the number and one sentence about it; the whole card
// opens its page. USDC is named once, in the Balance sentence (decision 1A, Dec 10, 2026). Four columns from 1024, two
// from 768, one on a phone. The numbers come from the same store as the pages, so a paid bill or a finished task changes
// Home too.
// States (Figma 1.0.c–1.0.e, Dec 10, 2026, with the simple cards): load = loading (a Skeleton in place of the number and the sentence, the same
// height as the text, Loop/Shimmer), empty (a new account with no money yet) and error (EmptyState m with Try again; the
// PageHeader and its actions keep working).
const EMPTY = {
  balance: ['Add money to get started.', 'Add money'], cash: ['Nothing has moved yet.'], invoices: ['No invoices yet.', 'New invoice'],
  payments: ['No bills to pay.', 'Upload a bill'], tasks: ['You’re all caught up.'], cards: ['No cards yet.', 'New card'],
  expenses: ['Nothing in review.'], recipients: ['No one paid yet.'],
};
function HomeWidgets({ open, load: initialLoad, noReminder }) {
  const { state, dispatch } = useStore();
  const roomy = useMedia('(min-width: 768px)');
  const [load, setLoad] = useState(initialLoad || 'ready');
  const loading = load === 'loading';
  const empty = load === 'empty';
  const t = total(state);
  const { month } = state;
  const unpaid = state.invoices.filter((i) => i.status === 'unpaid' || i.status === 'overdue');
  const overdueInv = unpaid.filter((i) => i.status === 'overdue');
  const owed = unpaid.reduce((s, i) => s + i.items.reduce((a, [, q, p]) => a + q * p, 0), 0);
  const toPay = state.bills.filter((b) => b.group === 'inbox' && b.status !== 'Draft');
  const late = toPay.filter((b) => / late$/.test(b.status));
  const todo = state.tasks.filter((k) => k.status === 'To do');
  const next = todo.find((k) => /^Due /.test(k.meta || ''));
  const homeCards = state.cards.filter((c) => c.listed === false);
  const inactive = state.tasks.find((k) => k.action === 'activate');
  const spent = state.expenses.reduce((s, e) => s + e.amount, 0);
  const paid = state.recipients.reduce((s, r) => s + r.amount, 0);
  const since = state.recipients.at(-1)?.when;
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  // More (Figma 1.0.m Home: More menu, Dec 10, 2026; decision 2A): the create actions that are less often needed than Send
  // and Add money, in a Menu in a Popover under the Button: Icon (outlined, secondary; SR-217, SR-276).
  const go = (h) => () => { location.hash = h; };
  const MORE = { move: go('#/move-money'), invoice: go('#/invoices/new'), bill: go('#/transactions/send'), expense: () => open({ kind: 'expense' }), card: go('#/cards/new') };
  const header = (
    <PageHeader toolbar={(
      <div className="lh-header-actions">
        <Button size="m" onPress={() => open({ kind: 'send' })}>Send</Button>
        <Button size="m" variant="outlined" tone="secondary" onPress={() => open({ kind: 'add-money' })}>Add money</Button>
        <MenuTrigger>
          <ButtonIcon size="m" variant="outlined" aria-label="More actions"><Icon name="more" size={16} /></ButtonIcon>
          <Popover placement="bottom end" className="srn-popover--menu">
            <Menu aria-label="More actions" onAction={(k) => MORE[k]()}>
              <MenuItem id="move">Move money</MenuItem>
              <MenuItem id="invoice">New invoice</MenuItem>
              <MenuItem id="bill">Upload a bill</MenuItem>
              <MenuItem id="expense">Submit an expense</MenuItem>
              <MenuSeparator />
              <MenuItem id="card">New card</MenuItem>
            </Menu>
          </Popover>
        </MenuTrigger>
      </div>
    )}>Home</PageHeader>
  );
  if (load === 'error') {
    return (
      <>
        {header}
        <div className="lh-section">
          <EmptyState size="m" headingLevel={2} icon="cloud-off" title="We couldn’t load your accounts" description="Check your connection and try again."
            action={<Button size="m" variant="outlined" tone="secondary" onPress={() => setLoad('ready')}>Try again</Button>} />
        </div>
      </>
    );
  }
  // In the empty state every number is zero and the line and some links say what to do first.
  const w = (key, data) => (empty ? { ...data, value: key === 'tasks' ? '0' : '0.00', desc: EMPTY[key][0], ...(EMPTY[key][1] ? { link: EMPTY[key][1], href: EMPTY_HREF[key], onPress: EMPTY_PRESS[key] && (() => open(EMPTY_PRESS[key])) } : {}) } : data);
  const EMPTY_HREF = { invoices: '#/invoices/new', payments: '#/payments', cards: '#/cards/new' };
  const EMPTY_PRESS = { balance: { kind: 'add-money' } };
  const items = [
    ['balance', { icon: 'wallet', title: 'Balance', value: fmt(t), label: 'Total balance, USDC', desc: 'USDC, in Operating and Reserve.', link: 'View accounts', href: '#/money-movement' }],
    ['cash', { icon: 'chart-line-up', title: 'Cash flow', value: signed(month.moneyIn - month.moneyOut), label: 'Net, USDC', desc: `Net for ${month.label}.`, link: 'See money movement', href: '#/money-movement' }],
    ['invoices', { icon: 'file', title: 'Invoices', value: fmt(owed), label: 'Outstanding, USDC',
      desc: overdueInv.length ? `${unpaid.length} unpaid, ${overdueInv.length} overdue.` : `${plural(unpaid.length, 'invoice', 'invoices')} unpaid.`, link: 'View all invoices', href: '#/invoices' }],
    ['payments', { icon: 'send', title: 'Payments', value: fmt(toPay.reduce((s, b) => s + b.amount, 0)), label: 'To pay, USDC',
      desc: late.length ? `${plural(late.length, 'bill is', 'bills are')} overdue.` : 'Nothing is overdue.', link: 'View bills', href: '#/payments' }],
    ['tasks', { icon: 'check-circle', title: 'Tasks', value: String(todo.length), label: 'To do',
      desc: next ? `Next one ${next.meta.replace(/^Due/, 'due')}.` : 'You’re all caught up.', link: 'View tasks', href: '#/tasks' }],
    ['cards', { icon: 'credit-card', title: 'Cards', value: fmt(homeCards.reduce((s, c) => s + c.balance, 0)), label: 'On cards, USDC',
      desc: inactive ? 'Spare card is not active yet.' : `${plural(homeCards.length, 'card', 'cards')} in use.`, link: 'View cards', href: '#/cards' }],
    ['expenses', { icon: 'receipt', title: 'Expenses', value: fmt(spent), label: 'In review, USDC',
      desc: state.expenses.length ? `${plural(state.expenses.length, 'expense', 'expenses')} in review.` : 'Nothing in review.', link: 'Submit an expense', onPress: () => open({ kind: 'expense' }) }],
    ['recipients', { icon: 'users', title: 'Recent recipients', value: fmt(paid), label: 'Paid, USDC',
      desc: since ? `Paid since ${since}.` : 'No one paid yet.', link: 'Send money', onPress: () => open({ kind: 'send' }) }],
  ];
  // The reminder at the top (Dec 10, 2026): the most urgent thing Lighthouse needs from the owner, here the proof of address
  // task while it is still To do; Upload document opens the task, the X dismisses it for good.
  const proof = !loading && !empty && state.tasks.find((k) => k.id === 'k1' && k.status === 'To do');
  const reminder = proof && !(state.dismissed || {}).k1 && !noReminder;
  return (
    <>
      {header}
      {reminder && (
        <div className="lh-section">
          <ReminderBanner icon="file" variant="subtle" vertical={!roomy} title="Send a proof of address by Sep 12, 2026"
            link={{ label: 'Upload document', props: { href: '#/tasks/k1' } }} onDismiss={() => dispatch({ type: 'reminder-dismiss', id: 'k1' })}>
            {roomy ? 'A bank statement or a utility bill from the last 3 months, with your name and address. It takes about 2 minutes.'
              : 'Send a proof of address by Sep 12, 2026: a bank statement or a utility bill from the last 3 months.'}
          </ReminderBanner>
        </div>
      )}
      <div className="lh-section lh-widgets" aria-busy={loading || undefined}>
        {items.map(([key, data]) => <Widget key={key} id={`w-${key}`} loading={loading} {...w(key, data)} />)}
        {loading && <span className="lh-visually-hidden" role="status">Loading</span>}
      </div>
    </>
  );
}

// Home card (Figma 1.0.cy AE, the designer's card 1181:413669): Surface/Raised, Stroke/Subtle, Corner radius/Container/M,
// Gap/20 padding, Gap/8 between the name (Label/Medium, Text/Secondary) and the number (Home/Metric/Large: 32/40 Semi Bold),
// the sentence at the bottom (Body/Medium, Text/Secondary); 223 tall in Figma, Size/160 + Size/64 here. The name is a link
// whose hit area covers the card, so the card opens its page and keeps a heading for the screen reader.
function Widget({ id, title, value, desc, href, onPress, loading }) {
  return (
    <section className="lh-widget" aria-labelledby={`${id}-title`}>
      <h2 className="lh-widget-title text-label-medium" id={`${id}-title`}>
        <AriaLink className="lh-widget-cover" href={href} onPress={onPress}>{title}</AriaLink>
        <span className="lh-widget-ring" data-focus-ring aria-hidden="true" />
      </h2>
      {loading ? (
        <>
          <span className="text-subtitle-large lh-widget-number lh-skeleton-line motion-loop-shimmer" aria-hidden="true"><Skeleton w={120} /></span>
          <span className="text-body-medium lh-widget-desc lh-skeleton-line motion-loop-shimmer" aria-hidden="true"><Skeleton w={160} /></span>
        </>
      ) : (
        <>
          <span className="text-subtitle-large lh-widget-number num">{value}</span>
          <p className="text-body-medium lh-widget-desc">{desc}</p>
        </>
      )}
    </section>
  );
}

// Every section other than Home: the PageHeader and an EmptyState (size m, a whole page) with the way back.
export function Placeholder({ title }) {
  return (
    <>
      <PageHeader>{title}</PageHeader>
      <div className="lh-section">
        <EmptyState size="m" headingLevel={2} icon="inbox" title={`${title} isn’t designed yet`} description={`There are no ${title} screens in the Figma file yet, so the prototype stops here.`}
          action={<Button size="s" variant="outlined" tone="secondary" href="#/home">Back to Home</Button>} />
      </div>
    </>
  );
}

// Home on the iPhone (Figma iOS 1.0 Home, variant K of the Dec 7, 2026 exploration, after Wise): the total balance (Stat l),
// Send, Add money and Move as pills with icons, the Accounts carousel of AccountTiles and the last Transactions with an
// Avatar (content=icon) each. States (1.0.a–c): load = loading (Skeletons with Loop/Shimmer), empty (a new account with
// no money and no transactions yet) and error (EmptyState m with Try again).
const TX_ICON = (tx) => tx.amount > 0 ? 'arrow-down-left' : tx.category === 'Meals' ? 'store' : tx.type === 'Card payment' ? 'shopping-bag' : 'send';
const ACCOUNT_ICON = { operating: 'wallet', reserve: 'vault' };

function HomeIos({ open, openRow, preset }) {
  const { state } = useStore();
  const [load, setLoad] = useState(preset.load || 'ready');
  const loading = load === 'loading';
  const empty = load === 'empty';
  const t = empty ? 0 : total(state);

  if (load === 'error') {
    return (
      <>
        <PageHeader>Home</PageHeader>
        <div className="lh-home-ios lh-home-ios--error">
          <EmptyState size="m" headingLevel={2} icon="cloud-off" title="We couldn’t load your accounts" description="Check your connection and try again."
            action={<Button size="m" variant="outlined" tone="secondary" onPress={() => setLoad('ready')}>Try again</Button>} />
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader>Home</PageHeader>
      <div className="lh-home-ios" aria-busy={loading || undefined}>
        <div className="lh-section">
          {loading
            ? <div className="lh-skeletons motion-loop-shimmer" aria-hidden="true"><Skeleton w={240} /><Skeleton w={160} /><Skeleton w={120} /></div>
            : <Stat size="l" id="total-balance" value={fmt(t)} description="Operating and Reserve">Total balance, USDC</Stat>}
          {loading && <span className="lh-visually-hidden" role="status">Loading</span>}
        </div>

        <div className="lh-home-actions">
          <Button size="s" leading={<Icon name="send" size={16} />} onPress={() => open({ kind: 'send' })}>Send</Button>
          <Button size="s" variant="outlined" tone="secondary" leading={<Icon name="plus" size={16} />} onPress={() => open({ kind: 'add-money' })}>Add money</Button>
          <Button size="s" variant="outlined" tone="secondary" leading={<Icon name="switch-horizontal" size={16} />} href="#/move-money">Move</Button>
        </div>

        <section className="lh-home-accounts" aria-labelledby="accounts-title">
          <h2 id="accounts-title" className="srn-gridlist-header text-label-strong-small">Accounts</h2>
          <div className="lh-account-carousel">
            {state.accounts.map((a) => loading
              ? <AccountTile key={a.id} loading />
              : <AccountTile key={a.id} icon={ACCOUNT_ICON[a.id] || 'wallet'} name={a.name} number={`••${a.last4}`}
                  amount={fmt(empty ? 0 : a.balance)} share={empty ? null : Math.round((a.balance / t) * 100)}
                  caption={empty ? 'No money yet' : `${Math.round((a.balance / t) * 100)}% of total`} onPress={() => openRow(`acc:${a.id}`)} />)}
            <AccountTile isNew onPress={() => toast('Opening a new account is not in the prototype')} />
          </div>
        </section>

        <div className="lh-list-block">
          {loading ? (
            <div className="srn-gridlist-wrap">
              <h2 className="srn-gridlist-header text-label-strong-small">Transactions</h2>
              <div className="lh-skeleton-rows motion-loop-shimmer" aria-hidden="true">
                {[[120, 152], [96, 120], [136, 168]].map(([a, b], i) => (
                  <div key={i} className="lh-skeleton-row"><Skeleton square /><span className="lh-skeleton-text"><Skeleton w={a} /><Skeleton w={b} /></span><Skeleton w={56} /></div>
                ))}
              </div>
            </div>
          ) : empty ? (
            <div className="srn-gridlist-wrap">
              <h2 className="srn-gridlist-header text-label-strong-small">Transactions</h2>
              <EmptyState icon="receipt" title="No transactions yet" description="Add money to make your first payment."
                action={<Button size="s" variant="outlined" tone="secondary" onPress={() => open({ kind: 'add-money' })}>Add money</Button>} />
            </div>
          ) : (
            <>
              <GridList id="tx" header="Transactions" onAction={(k) => openRow(`tx:${k}`)}>
                {state.transactions.slice(0, 3).map((tx) => (
                  <GridListItem key={tx.id} id={tx.id} leading={<Avatar icon={TX_ICON(tx)} size="m" />} description={tx.sub} value={signed(tx.amount)} isNew={tx.isNew}>{tx.short || tx.name}</GridListItem>
                ))}
              </GridList>
              <div className="lh-list-more"><Link href="#/transactions">All transactions</Link></div>
            </>
          )}
        </div>
      </div>
    </>
  );
}

// Serenity Skeleton: a Fill/Foreground bar, Component height/Control/XS high, Corner radius/Control/S; square = the
// placeholder of a 40 px Avatar. The shimmer comes from motion-loop-shimmer on the group.
function Skeleton({ w = 96, square = false }) {
  return <span className={cx('srn-skeleton', square && 'srn-skeleton--avatar')} data-motion-part="skeleton" style={square ? undefined : { width: w }} />;
}

// AccountTile (local to Lighthouse, Figma 🔗 Components 833:8234): one account in the Home carousel. type=account: the icon
// plate, the currency Badge, name and last 4 digits, the balance, a Meter of its share of the total and a caption;
// type=new: the dashed tile that opens a new account; type=loading: Skeletons in their place. A press opens the account.
export function AccountTile({ icon, name, number, amount, share, caption, isNew, loading, onPress }) {
  if (loading) {
    return (
      <div className="lh-account-tile" aria-hidden="true">
        <span className="lh-contents motion-loop-shimmer" style={{ '--motion-shimmer-surface': 'var(--color-surface-sunken)' }}>
          <span className="lh-account-head"><span className="lh-account-plate" /></span>
          <span className="lh-account-name"><Skeleton w={80} /><Skeleton w={48} /></span>
          <span className="lh-account-amount"><Skeleton w={104} /><Skeleton w={72} /></span>
        </span>
      </div>
    );
  }
  if (isNew) {
    return (
      <AriaButton onPress={onPress} className={({ isFocusVisible }) => cx('lh-account-tile', 'lh-account-tile--new', 'motion-feedback-press', isFocusVisible && 'effect-focus-neutral')}>
        <span className="lh-account-plate lh-account-plate--sunken" aria-hidden="true"><Icon name="plus" size={24} /></span>
        <span className="lh-account-new-text">
          <span className="text-body-strong-medium">New account</span>
          <span className="text-caption-medium lh-account-caption">For tax or a project</span>
        </span>
      </AriaButton>
    );
  }
  return (
    <AriaButton onPress={onPress}
      className={({ isFocusVisible }) => cx('lh-account-tile', 'motion-feedback-press', isFocusVisible && 'effect-focus-neutral')}>
      <span className="lh-account-head" aria-hidden="true">
        <span className="lh-account-plate"><Icon name={icon} size={24} /></span>
        <Badge size="s">USDC</Badge>
      </span>
      <span className="lh-account-name">
        <span className="text-body-strong-medium">{name}</span>
        <span className="text-caption-medium lh-account-caption">{number}</span>
      </span>
      <span className="lh-account-amount">
        <span className="text-number-strong-medium num">{amount}</span>
        {share != null && (
          <AriaMeter value={share} aria-label={`${name} share of total`} className="lh-account-meter">
            {({ percentage }) => <span className="srn-progress-track"><span className="srn-meter-fill srn-meter-fill--neutral" style={{ width: `${percentage}%` }} /></span>}
          </AriaMeter>
        )}
        <span className="text-caption-medium lh-account-caption">{caption}</span>
      </span>
    </AriaButton>
  );
}
