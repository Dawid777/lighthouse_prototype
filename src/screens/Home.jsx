import React, { useState } from 'react';
import { Button as AriaButton, Meter as AriaMeter } from 'react-aria-components';
import { Button, Link } from '../serenity/Button.jsx';
import { Stat, EmptyState, PageHeader, Avatar, Badge } from '../serenity/Content.jsx';
import { toast } from '../serenity/Overlays.jsx';
import { Icon } from '../icons.jsx';
import { IOS } from '../platform.js';
import { cx } from '../serenity/Button.jsx';
import { Chart, LinePlot, DonutPlot } from '../serenity/Chart.jsx';
import { GridList, GridListItem } from '../serenity/GridList.jsx';
import { useStore, total } from '../data.js';
import { usePreset, useMedia } from '../hooks.js';
import { fmt, signed, compactK, pct } from '../format.js';

// Home (Figma 1.0 Home: one column, Dec 8, 2026): see the comment above the return of Home.
export function Home({ open, preset: initial }) {
  const preset = usePreset('home', initial);
  const { state } = useStore();
  const op = state.accounts.find((a) => a.id === 'operating');
  const t = total(state);
  const { month } = state;
  const openRow = (key) => open({ kind: 'detail', key: String(key) });
  if (preset.simple) return <HomeSimple open={open} op={op} month={month} />;
  if (IOS) return <HomeIos open={open} openRow={openRow} preset={preset} />;

  // Figma 1.0 Home: one column (Dec 8, 2026, chosen, section 938:24888): one column like the phone, at the start
  // of the Pane under the title (SR-019, SR-285; Dec 8, 2026, 1A 2A), Send and Add
  // money in the PageHeader (top right), the total balance and the AccountTiles first, then Transactions, Cards, the
  // Operating balance chart, the month, spending, Expenses and Recent recipients.
  return (
    <>
      <PageHeader toolbar={(
        <div className="lh-header-actions">
          <Button size="m" onPress={() => open({ kind: 'send' })}>Send</Button>
          <Button size="m" variant="outlined" tone="secondary" onPress={() => open({ kind: 'add-money' })}>Add money</Button>
        </div>
      )}>Home</PageHeader>
      <div className="lh-home-column">
        <div className="lh-section">
          <Stat size="l" id="total-balance" value={fmt(t)} description="Operating and Reserve">Total balance, USDC</Stat>
        </div>

        <section className="lh-home-accounts" aria-labelledby="accounts-title">
          <h2 id="accounts-title" className="srn-gridlist-header text-label-strong-small">Accounts</h2>
          <div className="lh-account-carousel">
            {state.accounts.map((a) => (
              <AccountTile key={a.id} icon={ACCOUNT_ICON[a.id] || 'wallet'} name={a.name} number={`••${a.last4}`} amount={fmt(a.balance)}
                share={Math.round((a.balance / t) * 100)} caption={`${Math.round((a.balance / t) * 100)}% of total`} onPress={() => openRow(`acc:${a.id}`)} />
            ))}
            <AccountTile isNew onPress={() => toast('Opening a new account is not in the prototype')} />
          </div>
        </section>

        <div className="lh-list-block">
          <GridList id="tx" header="Transactions" onAction={(k) => openRow(`tx:${k}`)}>
            {state.transactions.slice(0, 3).map((tx) => <GridListItem key={tx.id} id={tx.id} description={tx.sub} value={`${signed(tx.amount)} USDC`} isNew={tx.isNew}>{tx.name}</GridListItem>)}
          </GridList>
          <div className="lh-list-more"><Link href="#/transactions">All transactions</Link></div>
        </div>
        <div className="lh-list-block">
          <GridList id="cards" header="Cards" onAction={(k) => openRow(`card:${k}`)}>
            {state.cards.slice(0, 2).map((c) => <GridListItem key={c.id} id={c.id} description={`${c.type} · ••${c.last4}${c.frozen ? ' · Frozen' : ''}`} value={`${fmt(c.balance)} USDC`}>{c.name}</GridListItem>)}
          </GridList>
          <div className="lh-list-more"><Link href="#/cards">All cards</Link></div>
        </div>

        <div className="lh-section">
          <Chart id="balance" label="Balance" value={`${compactK(op.balance)} USDC`} description="Last 30 days, +4.5%">
            <LinePlot series={state.balanceSeries} min={320000} max={360000} format={(v, full) => (full ? `${compactK(v)} USDC` : `${v / 1000}K`)}
              ariaLabel={`Balance over the last 30 days, from ${compactK(state.balanceSeries[0].value)} to ${compactK(state.balanceSeries.at(-1).value)} USDC`} />
          </Chart>
        </div>
        <section className="lh-section lh-stack" aria-labelledby="month-title">
          <h2 className="text-subtitle-small" id="month-title">{month.label}</h2>
          <div className="lh-stat-row">
            <Stat value={`+${fmt(month.moneyIn)}`}>Money in, USDC</Stat>
            <Stat value={`−${fmt(month.moneyOut)}`} description={`Net ${signed(month.moneyIn - month.moneyOut)}`}>Money spent, USDC</Stat>
          </div>
          <div><Link href="#/money-movement">Money movement</Link></div>
        </section>
        <div className="lh-section">
          <Chart id="spend" label="Spending by category" value={`${compactK(state.spendingTotal)} USDC`} description={month.label}>
            <DonutPlot data={state.spending} total={state.spendingTotal} format={compactK} />
          </Chart>
        </div>

        <section className="lh-section lh-stack lh-stack--tight" aria-labelledby="exp-title">
          <h2 className="text-subtitle-small" id="exp-title">Expenses</h2>
          {state.expenses.length ? (
            <>
              <div className="lh-bleed">
                <GridList id="expenses" onAction={(k) => openRow(`exp:${k}`)}>
                  {state.expenses.map((e) => <GridListItem key={e.id} id={e.id} description={`${e.category} · In review`} value={`${fmt(e.amount)} USDC`} isNew={e.isNew}>{e.merchant}</GridListItem>)}
                </GridList>
              </div>
              <div><Link onPress={() => open({ kind: 'expense' })}>Submit another expense</Link></div>
            </>
          ) : (
            <EmptyState icon="inbox" title="No expenses in progress" description="Submit an expense to get paid back."
              action={<Button size="s" variant="outlined" tone="secondary" onPress={() => open({ kind: 'expense' })}>Submit an expense</Button>} />
          )}
        </section>

        <section className="lh-section lh-stack lh-stack--tight" aria-labelledby="rec-title">
          <h2 className="text-subtitle-small" id="rec-title">Recent recipients</h2>
          {state.recipients.length ? (
            <div className="lh-bleed">
              <GridList id="recipients" onAction={(k) => openRow(`rec:${k}`)}>
                {state.recipients.map((r) => <GridListItem key={r.id} id={r.id} description={`Paid ${r.when}`} value={`${fmt(r.amount)} USDC`} isNew={r.isNew}>{r.name}</GridListItem>)}
              </GridList>
            </div>
          ) : (
            <EmptyState icon="users" title="No one paid yet" description="Recipients you pay will show up here." />
          )}
        </section>
      </div>
    </>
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

// Home: simple (Figma 1.0.b): the greeting, the Operating balance with the runway, Send, this week in and out, and on the
// right what needs the person.
function HomeSimple({ open, op, month }) {
  const roomy = useMedia('(min-width: 768px)');
  return (
    <>
      <PageHeader toolbar={IOS ? undefined : <div className="lh-header-actions"><Button size={roomy ? 'm' : 's'} onPress={() => open({ kind: 'send' })}>Send</Button></div>}>Morning, Dawid</PageHeader>
      <div className="lh-columns">
        <div className="lh-column">
          <div className="lh-section">
            <Stat size="l" id="op-balance" value={fmt(op.balance)} description={`${fmt(op.available)} available · 4 months of runway`}>Operating account, USDC</Stat>
          </div>
          {IOS && <div className="lh-actions"><Button size="l" onPress={() => open({ kind: 'send' })}>Send</Button></div>}
          <section className="lh-section lh-stack" aria-labelledby="week-title">
            <h2 className="text-subtitle-small" id="week-title">This week</h2>
            <div className="lh-stat-row">
              <Stat value={`+${fmt(month.moneyIn)}`}>In this week, USDC</Stat>
              <Stat value={`−${fmt(month.moneyOut)}`}>Out this week, USDC</Stat>
            </div>
          </section>
        </div>
        <div className="lh-column">
          <GridList id="needs" header="Needs you" onAction={(k) => { location.hash = k === 'tasks' ? '#/tasks' : '#/invoices'; }}>
            <GridListItem id="tasks" description="Send a proof of address">4 tasks waiting</GridListItem>
            <GridListItem id="invoices" description="39,000.00 USDC across 12 invoices">3 invoices overdue</GridListItem>
          </GridList>
        </div>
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
function AccountTile({ icon, name, number, amount, share, caption, isNew, loading, onPress }) {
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
