import React, { useCallback, useEffect, useState } from 'react';
import { Button as AriaButton, MenuTrigger } from 'react-aria-components';
import { Button, ButtonIcon, Link, cx } from '../serenity/Button.jsx';
import { Stat, Badge, PageHeader } from '../serenity/Content.jsx';
import { TabNav, TabPanelOf } from '../serenity/Data.jsx';
import { Menu, MenuSection, MenuItem, Popover, toast } from '../serenity/Overlays.jsx';
import { Chart, LinePlot, DonutPlot, BarPlot } from '../serenity/Chart.jsx';
import { GridList, GridListItem } from '../serenity/GridList.jsx';
import { Icon } from '../icons.jsx';
import { AccountTile } from './Home.jsx';
import { useStore, total } from '../data.js';
import { moneyMovement } from '../seed.js';
import { fmt, signed, compactK } from '../format.js';
import { useMedia } from '../hooks.js';

// Home lab (/home-lab/): every Home dashboard variant after Kevin Dukkon from the Figma page Design: Home, one link, switched
// with the bar at the bottom (or the [ and ] keys); ?v=<letter> opens one. Only the dashboard is in this prototype: the
// Sidebar leads to the web app. The data is the web app's (src/data.js), so Send, Add money and the rows work as on Home.

export const VARIANTS = [
  { id: 'F', round: 'Round 1: cards', name: 'Greeting and dark balance card', node: '1018:11437', pane: 'white' },
  { id: 'G', round: 'Round 1: cards', name: 'One summary panel', node: '1018:11551', pane: 'white' },
  { id: 'H', round: 'Round 1: cards', name: 'Data cards on a grey canvas', node: '1018:11665', pane: 'sunken' },
  { id: 'I', round: 'Round 1: cards', name: 'Stat strip and metric cards', node: '1018:11779', pane: 'white' },
  { id: 'J', round: 'Round 1: cards', name: 'Dark widgets on top', node: '1018:11893', pane: 'white' },
  { id: 'Z', round: 'Round 2: new widgets', name: 'Account page with a KPI strip', node: '1051:21940' },
  { id: 'AA', round: 'Round 2: new widgets', name: 'Split card with three widgets', node: '1051:22054' },
  { id: 'AB', round: 'Round 2: new widgets', name: 'Activity grouped by day', node: '1051:22168' },
  { id: 'AC', round: 'Round 2: new widgets', name: 'Six metric cards', node: '1051:22282' },
  { id: 'AD', round: 'Round 2: new widgets', name: 'Filters and split charts', node: '1051:22396' },
  { id: 'AE', round: 'Round 3', name: 'Accounts with an add tile, activity by day', node: '1061:26963' },
  { id: 'AF', round: 'Round 3', name: 'Metric cards with View all', node: '1061:27077' },
  { id: 'AG', round: 'Round 3', name: 'Activity with status', node: '1061:27191' },
  { id: 'AH', round: 'Round 3', name: 'Accounts rail', node: '1061:27305' },
  { id: 'AI', round: 'Round 3', name: 'Monthly bars', node: '1061:27419' },
  { id: 'AJ', round: 'Round 4: clean and minimal', name: 'Strip and two columns', node: '1068:25984' },
  { id: 'AK', round: 'Round 4: clean and minimal', name: 'Lines only, no cards', node: '1068:26098' },
  { id: 'AL', round: 'Round 4: clean and minimal', name: 'One column', node: '1068:26212' },
  { id: 'AM', round: 'Round 4: clean and minimal', name: 'Two cards', node: '1068:26326' },
  { id: 'AN', round: 'Round 4: clean and minimal', name: 'Quiet rail', node: '1068:26440' },
];
const ROUNDS = [...new Set(VARIANTS.map((v) => v.round))];
const byId = (id) => VARIANTS.find((v) => v.id === id);
const FIGMA = (node) => `https://www.figma.com/design/0JO43NyxJSrKsjHbzEF675/?node-id=${node.replace(':', '-')}`;

// --- Shared data, the same as Home 1.0.a and the Figma variants ---
const DAY = { t1: 'Today', t2: 'Yesterday', t3: 'Oct 3, 2026' };
const notInPrototype = (what) => () => toast(`${what} is not in the prototype`);
const goApp = (hash) => () => { location.href = `/${hash}`; };

function useHomeData() {
  const { state } = useStore();
  const op = state.accounts.find((a) => a.id === 'operating');
  const res = state.accounts.find((a) => a.id === 'reserve');
  const t = total(state);
  const tx = state.transactions.slice(0, 3);
  const cards = state.cards.slice(0, 2);
  const inReview = state.expenses.reduce((s, e) => s + e.amount, 0);
  const paid = state.recipients.reduce((s, r) => s + r.amount, 0);
  const share = (a) => Math.round((a.balance / t) * 100);
  return { state, op, res, t, tx, cards, month: state.month, inReview, paid, share, net: state.month.moneyIn - state.month.moneyOut };
}

// --- Local widgets (Figma 🔗 Components, Home widgets, Dec 9, 2026) ---
function Card({ children, className, widget, dark, ...rest }) {
  const body = <div className={cx('hl-card', widget && 'hl-card--widget', dark && 'hl-card--dark', className)} {...rest}>{children}</div>;
  return dark ? <div data-theme="dark" className="hl-dark-scope">{body}</div> : body;
}

// Home/KPI: the label over the number; size l (32/40) or m (24/32); the change in Text/Success.
function Kpi({ label, value, delta, size = 'l', desc, id }) {
  return (
    <div className={cx('hl-kpi', `hl-kpi--${size}`)}>
      <p className="hl-kpi-label text-body-medium" id={id}>{label}</p>
      <p className="hl-kpi-line"><span className="hl-kpi-value num">{value}</span>{delta && <span className="hl-kpi-delta text-caption-strong-medium">{delta}</span>}</p>
      {desc && <p className="hl-kpi-desc text-body-small">{desc}</p>}
    </div>
  );
}

// The KPI strip: the numbers side by side with vertical separators, in a bordered card or bare.
function Strip({ items, bare }) {
  const inner = (
    <div className={cx('hl-strip', bare && 'hl-strip--bare')}>
      {items.map((k) => <div key={k.label} className="hl-strip-cell"><Kpi {...k} /></div>)}
    </div>
  );
  return bare ? <section aria-label="Summary">{inner}</section> : <Card className="hl-card--flush" role="region" aria-label="Summary">{inner}</Card>;
}

function More({ label }) {
  return (
    <MenuTrigger>
      <ButtonIcon size="xs" aria-label={`More: ${label}`} className="hl-more"><Icon name="more" size={16} /></ButtonIcon>
      <Popover placement="bottom end" className="srn-popover--menu">
        <Menu aria-label={label} onAction={() => toast('This menu is not in the prototype')}>
          <MenuItem id="open">Open {label}</MenuItem>
          <MenuItem id="hide">Hide from Home</MenuItem>
        </Menu>
      </Popover>
    </MenuTrigger>
  );
}

// Home/Widget header: the icon tile, the title, a Badge and More. icon off: the title alone (round 4).
function WH({ icon, title, badge, menu = true, level = 3 }) {
  const H = `h${level}`;
  return (
    <div className="hl-wh">
      {icon && <span className="hl-wh-tile" aria-hidden="true"><Icon name={icon} size={16} /></span>}
      <H className="hl-wh-title text-label-strong-large">{title}</H>
      {(badge || menu) && (
        <span className="hl-wh-end">
          {badge && <Badge tone={badge[1] || 'neutral'}>{badge[0]}</Badge>}
          {menu && <More label={title} />}
        </span>
      )}
    </div>
  );
}

// Home/Section header: the title, the description and one solid Button.
function SH({ title, desc, action, onAction, id }) {
  return (
    <div className="hl-sh">
      <div className="hl-sh-text">
        <h2 className="hl-sh-title text-subtitle-small" id={id}>{title}</h2>
        {desc && <p className="hl-sh-desc text-body-small">{desc}</p>}
      </div>
      {action && <Button size="s" onPress={onAction}>{action}</Button>}
    </div>
  );
}

// Home/Table row in a table: header, rows (cells; a row with day: is a day row) and a row button on the name.
// cols: which columns show, as the Figma C1–C4 (c1 112, c2 fills, c3 and c4 120, c4 to the end).
function Table({ label, head, rows, cols = ['c1', 'c2', 'c3', 'c4'], boxed, flat, fadeLast, viewAll, hideS = [] }) {
  // On a phone (below 768) the columns in hideS go, so the name and the amount keep their room.
  const phone = useMedia('(max-width: 767px)');
  const show = cols.map((_, i) => !(phone && hideS.includes(i)));
  const pick = (a) => a.filter((_, i) => show[i]);
  const vcols = pick(cols);
  const end = (i) => vcols[i] === 'c4';
  return (
    <div className="hl-table-wrap">
      <table className={cx('hl-table', 'text-body-medium', boxed && 'hl-table--boxed', flat && 'hl-table--flat')} aria-label={label}>
        <colgroup>{vcols.map((c, i) => <col key={i} className={c} />)}</colgroup>
        {head && <thead><tr>{pick(head).map((h, i) => <th key={i} scope="col" className={cx(end(i) && 'is-end')}>{phone && end(i) && rows.some((x) => x.cells && / USDC$/.test(x.cells.at(-1))) ? `${h}, USDC` : h}</th>)}</tr></thead>}
        <tbody>
          {rows.map((r, ri) => r.day
            ? <tr key={`d${ri}`} className="hl-day"><td colSpan={vcols.length}>{r.day}</td></tr>
            : (
              <tr key={ri} className={cx(fadeLast && ri === rows.length - 1 && 'is-faded')}>
                {r.cells.map((c, i) => (show[i] ? (
                  <td key={i} className={cx(end(pick(r.cells.map((_, j) => j)).indexOf(i)) && 'is-end', 'num')}>
                    {i === r.link && r.onPress ? <AriaButton className={({ isFocusVisible }) => cx('hl-row-btn', isFocusVisible && 'effect-focus-neutral')} onPress={r.onPress}>{c}</AriaButton> : phone && typeof c === 'string' ? c.replace(/ USDC$/, '') : c}
                  </td>
                ) : null))}
              </tr>
            ))}
        </tbody>
      </table>
      {viewAll && <div className="hl-view-all">{viewAll}</div>}
    </div>
  );
}

const Status = ({ tone, children }) => <span className={cx('hl-status', `hl-status--${tone}`)}>{children}</span>;

// Home/Group heading and its rows (AB, AE, AG): the title with a count Badge, then the day rows and rows in a box.
function Group({ title, count, children }) {
  return (
    <section className="hl-group" aria-label={title}>
      <h3 className="hl-group-head text-subtitle-small">{title} <Badge>{count}</Badge></h3>
      {children}
    </section>
  );
}

function AddTile() {
  return (
    <AriaButton onPress={notInPrototype('Opening a new account')} className={({ isFocusVisible }) => cx('hl-add', 'motion-feedback-press', isFocusVisible && 'effect-focus-neutral')}>
      <span className="hl-add-plus" aria-hidden="true"><Icon name="plus" size={20} /></span>
      <span className="text-body-strong-medium">New account</span>
      <span className="hl-add-desc text-body-small">For tax or a project</span>
    </AriaButton>
  );
}

const Filter = ({ children }) => <Button size="xs" variant="outlined" tone="secondary" trailing={<Icon name="chevron-down" size={16} />} onPress={notInPrototype('This filter')}>{children}</Button>;

// --- Plots (Serenity Chart parts) ---
function BalancePlot() {
  const { state } = useStore();
  return (
    <LinePlot series={state.balanceSeries} min={320000} max={360000} format={(v, full) => (full ? `${compactK(v)} USDC` : `${v / 1000}K`)}
      ariaLabel={`Operating balance over the last 30 days, from ${compactK(state.balanceSeries[0].value)} to ${compactK(state.balanceSeries.at(-1).value)} USDC`} />
  );
}
function SpendPlot() {
  const { state } = useStore();
  return <DonutPlot data={state.spending} total={state.spendingTotal} format={compactK} />;
}
function MonthBars({ view }) {
  const d = moneyMovement[view];
  return (
    <BarPlot series={d.series} max={d.max} slots={6} format={(v, full) => (full ? `${compactK(v)} USDC` : `${v / 1000}K`.replace(/^0K$/, '0'))}
      ariaLabel={`${view === 'in' ? 'Money in' : 'Money spent'} by month, ${d.series.map((p) => `${p.label} ${compactK(p.value)}`).join(', ')}`} />
  );
}

// --- Rows from the store ---
function useRows(open) {
  const d = useHomeData();
  const row = (key) => () => open({ kind: 'detail', key });
  return {
    ...d,
    txFull: d.tx.map((t) => ({ cells: [t.type, t.name, DAY[t.id], `${signed(t.amount)} USDC`], link: 1, onPress: row(`tx:${t.id}`) })),
    txShort: d.tx.map((t) => ({ cells: [t.name, signed(t.amount)], link: 0, onPress: row(`tx:${t.id}`) })),
    cardRows: d.cards.map((c) => ({ cells: [`${c.name} ••${c.last4}`, fmt(c.balance)], link: 0, onPress: row(`card:${c.id}`) })),
    expShort: d.state.expenses.map((e) => ({ cells: [e.merchant, fmt(e.amount)], link: 0, onPress: row(`exp:${e.id}`) })),
    expCat: d.state.expenses.map((e) => ({ cells: [e.category, e.merchant, fmt(e.amount)], link: 1, onPress: row(`exp:${e.id}`) })),
    recShort: d.state.recipients.map((r) => ({ cells: [r.name, fmt(r.amount)], link: 0, onPress: row(`rec:${r.id}`) })),
    recPaid: d.state.recipients.map((r) => ({ cells: [r.when, r.name, fmt(r.amount)], link: 1, onPress: row(`rec:${r.id}`) })),
    accShare: [d.op, d.res].map((a) => ({ cells: [`${a.name} ••${a.last4}`, `${d.share(a)}%`], link: 0, onPress: row(`acc:${a.id}`) })),
    accBal: [d.op, d.res].map((a) => ({ cells: [`${a.name} ••${a.last4}`, fmt(a.balance)], link: 0, onPress: row(`acc:${a.id}`) })),
    // Activity by day (AB, AE, AG): this week from the transactions, earlier the paid bills (Recent recipients).
    days: (status) => {
      const st = (s) => (status ? [<Status key="s" tone={s === 'In review' ? 'warning' : 'success'}>{s}</Status>] : []);
      const tr = (t) => ({ cells: [t.type, t.name, ...st('Completed'), `${signed(t.amount)} USDC`], link: 1, onPress: row(`tx:${t.id}`) });
      const bill = (r) => ({ cells: ['Paid bill', r.name, ...st('Paid'), `−${fmt(r.amount)} USDC`], link: 1, onPress: row(`rec:${r.id}`) });
      return {
        today: [{ day: 'Wed, Dec 9, 2026' }, tr(d.tx[0])],
        yesterday: [{ day: 'Tue, Dec 8, 2026' }, tr(d.tx[1])],
        earlier: [{ day: 'Oct 3, 2026' }, tr(d.tx[2]), ...d.state.recipients.flatMap((r) => [{ day: r.when }, bill(r)])],
        attention: d.state.expenses.map((e) => ({ cells: ['Expense', e.merchant, ...st('In review'), `−${fmt(e.amount)} USDC`], link: 1, onPress: row(`exp:${e.id}`) })),
        earlierCount: 1 + d.state.recipients.length,
      };
    },
  };
}

// The headers of the variants: Home with Send and Add money (F: the greeting with the date).
function Header({ open, greeting }) {
  return (
    <PageHeader toolbar={(
      <div className="lh-header-actions">
        <Button size="m" onPress={() => open({ kind: 'send' })}>Send</Button>
        <Button size="m" variant="outlined" tone="secondary" onPress={() => open({ kind: 'add-money' })}>Add money</Button>
      </div>
    )}>{greeting ? <span className="hl-greeting"><span>Hi, Dawid</span><span className="hl-greeting-date text-body-small">Wednesday, Dec 9, 2026</span></span> : 'Home'}</PageHeader>
  );
}

// --- Round 1 (F–J): the Home 1.0.a parts in cards ---
function Accounts({ d, open }) {
  return (
    <section className="hl-accounts" aria-labelledby="hl-acc">
      <h2 id="hl-acc" className="srn-gridlist-header text-label-strong-small">Accounts</h2>
      <div className="lh-account-carousel">
        {[d.op, d.res].map((a) => (
          <AccountTile key={a.id} icon={a.id === 'reserve' ? 'vault' : 'wallet'} name={a.name} number={`••${a.last4}`} amount={fmt(a.balance)}
            share={d.share(a)} caption={`${d.share(a)}% of total`} onPress={() => open({ kind: 'detail', key: `acc:${a.id}` })} />
        ))}
        <AccountTile isNew onPress={notInPrototype('Opening a new account')} />
      </div>
    </section>
  );
}
const TotalStat = ({ d }) => <div className="hl-big-total"><Stat size="l" value={fmt(d.t)} description="Operating and Reserve">Total balance, USDC</Stat></div>;
function MonthBlock({ d, stack, titled = true }) {
  return (
    <section className="hl-month" aria-labelledby="hl-month">
      {titled && <h2 className="text-subtitle-small" id="hl-month" style={{ margin: 0 }}>{d.month.label}</h2>}
      <div className={cx('hl-month-stats', stack && 'hl-month-stats--stack')}>
        <Stat value={`+${fmt(d.month.moneyIn)}`}>Money in, USDC</Stat>
        <Stat value={`−${fmt(d.month.moneyOut)}`} description={`Net ${signed(d.net)}`}>Money spent, USDC</Stat>
      </div>
    </section>
  );
}
function TxList({ d, open }) {
  return (
    <div className="lh-list-block">
      <GridList id="hl-tx" header="Transactions" onAction={(k) => open({ kind: 'detail', key: `tx:${k}` })}>
        {d.tx.map((t) => <GridListItem key={t.id} id={t.id} description={t.sub} value={`${signed(t.amount)} USDC`}>{t.name}</GridListItem>)}
      </GridList>
      <div className="lh-list-more"><Link href="/#/transactions">All transactions</Link></div>
    </div>
  );
}
function CardList({ d, open }) {
  return (
    <div className="lh-list-block">
      <GridList id="hl-cards" header="Cards" onAction={(k) => open({ kind: 'detail', key: `card:${k}` })}>
        {d.cards.map((c) => <GridListItem key={c.id} id={c.id} description={`${c.type} · ••${c.last4}`} value={`${fmt(c.balance)} USDC`}>{c.name}</GridListItem>)}
      </GridList>
      <div className="lh-list-more"><Link href="/#/cards">All cards</Link></div>
    </div>
  );
}
function ExpList({ d, open }) {
  return (
    <section className="hl-section" aria-labelledby="hl-exp">
      <h2 className="text-subtitle-small" id="hl-exp" style={{ margin: 0 }}>Expenses</h2>
      <div className="lh-list-block">
        <GridList id="hl-expenses" label="Expenses" onAction={(k) => open({ kind: 'detail', key: `exp:${k}` })}>
          {d.state.expenses.map((e) => <GridListItem key={e.id} id={e.id} description={`${e.category} · In review`} value={`${fmt(e.amount)} USDC`}>{e.merchant}</GridListItem>)}
        </GridList>
        <div className="lh-list-more"><Link onPress={() => open({ kind: 'expense' })}>Submit another expense</Link></div>
      </div>
    </section>
  );
}
function RecList({ d, open }) {
  return (
    <section className="hl-section" aria-labelledby="hl-rec">
      <h2 className="text-subtitle-small" id="hl-rec" style={{ margin: 0 }}>Recent recipients</h2>
      <div className="lh-list-block">
        <GridList id="hl-recipients" label="Recent recipients" onAction={(k) => open({ kind: 'detail', key: `rec:${k}` })}>
          {d.state.recipients.map((r) => <GridListItem key={r.id} id={r.id} description={`Paid ${r.when}`} value={`${fmt(r.amount)} USDC`}>{r.name}</GridListItem>)}
        </GridList>
      </div>
    </section>
  );
}
const BalanceChart = ({ d }) => <Chart id="hl-balance" label="Balance" value={`${compactK(d.op.balance)} USDC`} description="Last 30 days, +4.5%"><BalancePlot /></Chart>;
const SpendChart = ({ d }) => <Chart id="hl-spend" label="Spending by category" value={`${compactK(d.state.spendingTotal)} USDC`} description={d.month.label}><SpendPlot /></Chart>;

function F({ open }) {
  const d = useHomeData();
  return (
    <>
      <Header open={open} greeting />
      <div className="hl-content hl-content--16">
        <div className="hl-row hl-row--2 hl-row--stretch">
          <Card widget dark className="hl-card--32 hl-card--fill"><TotalStat d={d} /></Card>
          <Card widget className="hl-card--fill"><MonthBlock d={d} /></Card>
        </div>
        <Accounts d={d} open={open} />
        <div className="hl-row hl-row--2 hl-row--stretch">
          <Card widget><TxList d={d} open={open} /></Card>
          <Card widget><BalanceChart d={d} /></Card>
          <Card widget><CardList d={d} open={open} /></Card>
          <Card widget><SpendChart d={d} /></Card>
          <Card widget><ExpList d={d} open={open} /></Card>
          <Card widget><RecList d={d} open={open} /></Card>
        </div>
      </div>
    </>
  );
}
function G({ open }) {
  const d = useHomeData();
  return (
    <>
      <Header open={open} />
      <div className="hl-content hl-content--16">
        <Card widget className="hl-card--flush">
          <div className="hl-card-part"><TotalStat d={d} /></div>
          <div className="hl-card-part"><Accounts d={d} open={open} /></div>
          <div className="hl-card-part"><MonthBlock d={d} /></div>
        </Card>
        <Card widget><TxList d={d} open={open} /></Card>
        <div className="hl-row hl-row--2 hl-row--stretch">
          <Card widget><ExpList d={d} open={open} /></Card>
          <Card widget><RecList d={d} open={open} /></Card>
          <Card widget><BalanceChart d={d} /></Card>
          <Card widget><SpendChart d={d} /></Card>
        </div>
        <Card widget><CardList d={d} open={open} /></Card>
      </div>
    </>
  );
}
function H({ open }) {
  const d = useHomeData();
  return (
    <>
      <Header open={open} />
      <div className="hl-content hl-content--16">
        <Card widget className="hl-card--flush">
          <div className="hl-card-part"><TotalStat d={d} /></div>
          <div className="hl-card-part"><Accounts d={d} open={open} /></div>
        </Card>
        <div className="hl-row hl-row--21 hl-row--stretch">
          <Card widget><BalanceChart d={d} /></Card>
          <Card widget><MonthBlock d={d} stack /></Card>
        </div>
        <div className="hl-row hl-row--2 hl-row--stretch">
          <Card widget><TxList d={d} open={open} /></Card>
          <Card widget><SpendChart d={d} /></Card>
        </div>
        <div className="hl-row hl-row--3 hl-row--stretch">
          <Card widget><CardList d={d} open={open} /></Card>
          <Card widget><ExpList d={d} open={open} /></Card>
          <Card widget><RecList d={d} open={open} /></Card>
        </div>
      </div>
    </>
  );
}
function I({ open }) {
  const d = useHomeData();
  return (
    <>
      <Header open={open} />
      <div className="hl-content hl-content--16">
        <Card widget className="hl-card--flush">
          <div className="hl-split hl-split--2">
            <div className="hl-card-part"><TotalStat d={d} /></div>
            <div className="hl-card-part"><MonthBlock d={d} /></div>
          </div>
        </Card>
        <Accounts d={d} open={open} />
        <div className="hl-row hl-row--3 hl-row--stretch">
          <Card widget><TxList d={d} open={open} /></Card>
          <Card widget><ExpList d={d} open={open} /></Card>
          <Card widget><RecList d={d} open={open} /></Card>
        </div>
        <div className="hl-row hl-row--2 hl-row--stretch">
          <Card widget><BalanceChart d={d} /></Card>
          <Card widget><SpendChart d={d} /></Card>
        </div>
        <Card widget><CardList d={d} open={open} /></Card>
      </div>
    </>
  );
}
function J({ open }) {
  const d = useHomeData();
  return (
    <>
      <Header open={open} />
      <div className="hl-content hl-content--16">
        <TotalStat d={d} />
        <Accounts d={d} open={open} />
        <div className="hl-row hl-row--21 hl-row--stretch">
          <Card widget dark className="hl-card--fill"><BalanceChart d={d} /></Card>
          <Card widget dark className="hl-card--fill"><MonthBlock d={d} stack /></Card>
        </div>
        <div className="hl-row hl-row--2 hl-row--stretch">
          <Card widget><TxList d={d} open={open} /></Card>
          <Card widget><SpendChart d={d} /></Card>
        </div>
        <div className="hl-row hl-row--3 hl-row--stretch">
          <Card widget><CardList d={d} open={open} /></Card>
          <Card widget><ExpList d={d} open={open} /></Card>
          <Card widget><RecList d={d} open={open} /></Card>
        </div>
      </div>
    </>
  );
}

// --- Rounds 2 and 3: the new local widgets ---
const stripMonth = (d) => [
  { label: 'Total balance, USDC', value: fmt(d.t) },
  { label: 'Money in, October 2026', value: `+${fmt(d.month.moneyIn)}` },
  { label: 'Money spent, October 2026', value: `−${fmt(d.month.moneyOut)}` },
  { label: 'Net, October 2026', value: signed(d.net) },
];
const stripAccounts = (d) => [
  { label: 'Total balance, USDC', value: fmt(d.t) },
  { label: 'Operating, USDC', value: fmt(d.op.balance), delta: '+4.5%' },
  { label: 'Reserve, USDC', value: fmt(d.res.balance) },
];

// A metric card: header, the number, a line, a short table (AC, AF).
function MetricCard({ icon, title, badge, kpi, children, fill = true }) {
  return (
    <Card className={fill ? 'hl-card--fill' : undefined}>
      <WH icon={icon} title={title} badge={badge} />
      {kpi && <Kpi size="m" {...kpi} />}
      {kpi && <hr className="hl-sep" />}
      {children}
    </Card>
  );
}
const ViewAll = ({ label, href }) => <Button size="xs" variant="outlined" tone="secondary" href={href}>{label}</Button>;
function BalanceCard({ open, badge = ['Last 30 days'], desc, caption, actions, plain }) {
  const d = useHomeData();
  return (
    <>
      <WH icon={plain ? undefined : 'wallet'} title="Balance" badge={badge} menu={!plain} />
      {desc && <p className="hl-widget-desc text-body-medium">{desc}</p>}
      <Kpi size="m" label="Operating, USDC" value={compactK(d.op.balance)} delta="+4.5%" />
      <BalancePlot />
      {caption && <p className="hl-widget-caption text-body-small">{caption}</p>}
      {actions}
    </>
  );
}
function SpendCard({ desc, caption, actions, badge = ['October 2026'] }) {
  const d = useHomeData();
  return (
    <>
      <WH icon="file" title="Spending by category" badge={badge} />
      {desc && <p className="hl-widget-desc text-body-medium">{desc}</p>}
      <Kpi size="m" label="Spent, USDC" value={compactK(d.state.spendingTotal)} />
      <SpendPlot />
      {caption && <p className="hl-widget-caption text-body-small">{caption}</p>}
      {actions}
    </>
  );
}

function Z({ open }) {
  const r = useRows(open);
  const [tab, setTab] = useState('tx');
  return (
    <>
      <Header open={open} />
      <div className="hl-content">
        <Strip items={stripMonth(r)} />
        <section className="hl-section" aria-labelledby="z-acc">
          <SH id="z-acc" title="Accounts" desc="Operating and Reserve, in USDC" action="Add account" onAction={notInPrototype('Opening a new account')} />
          <div className="hl-row hl-row--3 hl-row--stretch">
            <MetricCard icon="wallet" title="Operating" kpi={{ label: 'Balance, USDC', value: fmt(r.op.balance) }}>
              <Table label="Latest on Operating" head={['Latest', 'Amount']} cols={['c2', 'c4']} rows={r.txShort} />
            </MetricCard>
            <MetricCard icon="vault" title="Reserve" kpi={{ label: 'Balance, USDC', value: fmt(r.res.balance) }}>
              <p className="text-body-small" style={{ margin: 0, color: 'var(--color-text-secondary)' }}>••{r.res.last4} · {r.share(r.res)}% of total · For tax or a project</p>
            </MetricCard>
            <MetricCard icon="credit-card" title="Cards" kpi={{ label: 'Cards', value: String(r.cards.length) }}>
              <Table label="Cards" head={['Card', 'Balance']} cols={['c2', 'c4']} rows={r.cardRows} />
            </MetricCard>
          </div>
        </section>
        <section className="hl-section">
          <TabNav name="z" label="Activity" value={tab} onChange={setTab} items={[{ id: 'tx', label: 'Transactions' }, { id: 'exp', label: 'Expenses' }, { id: 'rec', label: 'Recent recipients' }]} />
          <TabPanelOf name="z">
            {tab === 'tx' && <Table label="Transactions" head={['Type', 'Name', 'Date', 'Amount']} rows={r.txFull} hideS={[0, 2]} />}
            {tab === 'exp' && <Table label="Expenses" head={['Category', 'Name', 'Amount']} cols={['c1', 'c2', 'c4']} rows={r.expCat} />}
            {tab === 'rec' && <Table label="Recent recipients" head={['Paid', 'Name', 'Amount']} cols={['c1', 'c2', 'c4']} rows={r.recPaid} />}
          </TabPanelOf>
        </section>
      </div>
    </>
  );
}

function AA({ open }) {
  const r = useRows(open);
  return (
    <>
      <Header open={open} />
      <div className="hl-content">
        <div className="hl-filters"><Filter>October 2026</Filter><Filter>All accounts</Filter></div>
        <div className="hl-banner" role="region" aria-label="Task">
          <span className="hl-wh-tile" aria-hidden="true"><Icon name="check-circle" size={16} /></span>
          <div className="hl-banner-text">
            <p className="text-body-strong-medium">Send a proof of address</p>
            <p className="text-body-small" style={{ color: 'var(--color-text-secondary)' }}>4 tasks are waiting for you. The first one takes about 2 minutes.</p>
          </div>
          <Button size="xs" variant="outlined" tone="secondary" href="/#/tasks">Open tasks</Button>
        </div>
        <section className="hl-section" aria-labelledby="aa-month">
          <SH id="aa-month" title="This month" desc="October 2026, all accounts" />
          <Card className="hl-card--flush">
            <div className="hl-split hl-split--3">
              <div className="hl-card-part">
                <WH icon="wallet" title="Balance" badge={['Operating']} />
                <p className="hl-widget-desc text-body-medium">Operating account over the last 30 days.</p>
                <Kpi size="m" label="Balance, USDC" value={compactK(r.op.balance)} delta="+4.5%" />
                <BalancePlot />
                <div className="hl-actions"><ViewAll label="View transactions" href="/#/transactions" /></div>
              </div>
              <div className="hl-card-part">
                <WH icon="switch-horizontal" title="In and out" />
                <p className="hl-widget-desc text-body-medium">Everything that came in and went out.</p>
                <Kpi size="m" label="Money in, USDC" value={`+${fmt(r.month.moneyIn)}`} />
                <Kpi size="m" label="Money spent, USDC" value={`−${fmt(r.month.moneyOut)}`} />
                <p className="hl-widget-caption text-body-small">Net {signed(r.net)}</p>
                <div className="hl-actions"><ViewAll label="Money movement" href="/#/money-movement" /></div>
              </div>
              <div className="hl-card-part">
                <WH icon="file" title="Spending by category" />
                <p className="hl-widget-desc text-body-medium">Where the money went this month.</p>
                <Kpi size="m" label="Spent, USDC" value={compactK(r.state.spendingTotal)} />
                <SpendPlot />
                <div className="hl-actions"><ViewAll label="View expenses" href="/#/transactions" /></div>
              </div>
            </div>
          </Card>
        </section>
        <section className="hl-section" aria-labelledby="aa-act">
          <SH id="aa-act" title="Recent activity" desc="Transactions on all accounts" action="All transactions" onAction={goApp('#/transactions')} />
          <Table label="Recent activity" head={['Type', 'Name', 'Date', 'Amount']} rows={r.txFull} hideS={[0, 2]} />
        </section>
        <div className="hl-row hl-row--2 hl-row--stretch">
          <Card className="hl-card--fill"><WH icon="file" title="Expenses" badge={[`${r.state.expenses.length} in review`, 'yellow']} /><Table label="Expenses" head={['Category', 'Name', 'Amount']} cols={['c1', 'c2', 'c4']} rows={r.expCat} /></Card>
          <Card className="hl-card--fill"><WH icon="user" title="Recent recipients" /><Table label="Recent recipients" head={['Paid', 'Name', 'Amount']} cols={['c1', 'c2', 'c4']} rows={r.recPaid} /></Card>
        </div>
      </div>
    </>
  );
}

function Days({ r, status, heading }) {
  const g = r.days(status);
  const cols = status ? ['c1', 'c2', 'c3', 'c4'] : ['c1', 'c2', 'c4'];
  return (
    <>
      {heading}
      {status && <Group title="Needs attention" count={`${g.attention.length} expenses`}><Table label="Needs attention" rows={g.attention} cols={cols} boxed hideS={[0]} /></Group>}
      <Group title="Today" count="1 transaction"><Table label="Today" rows={g.today} cols={cols} boxed hideS={[0]} /></Group>
      <Group title="Yesterday" count="1 transaction"><Table label="Yesterday" rows={g.yesterday} cols={cols} boxed hideS={[0]} /></Group>
      <Group title="Earlier" count={`${g.earlierCount} transactions`}><Table label="Earlier" rows={g.earlier} cols={cols} boxed hideS={[0]} /></Group>
    </>
  );
}

function AB({ open }) {
  const r = useRows(open);
  return (
    <>
      <Header open={open} />
      <div className="hl-content">
        <Strip items={stripAccounts(r)} />
        <div className="hl-row hl-row--21">
          <section className="hl-section" aria-labelledby="ab-act">
            <SH id="ab-act" title="Activity" desc="Card payments, deposits and paid bills on all accounts" action="All transactions" onAction={goApp('#/transactions')} />
            <Days r={r} />
          </section>
          <div className="hl-col">
            <MetricCard icon="file" title="Expenses" badge={[`${r.state.expenses.length} in review`, 'yellow']} kpi={{ label: 'In review, USDC', value: fmt(r.inReview) }} fill={false}>
              <Table label="Expenses" head={['Name', 'Amount']} cols={['c2', 'c4']} rows={r.expShort} />
            </MetricCard>
            <Card><WH icon="credit-card" title="Cards" /><Table label="Cards" head={['Card', 'Balance']} cols={['c2', 'c4']} rows={r.cardRows} /></Card>
            <Card><WH icon="wallet" title="Accounts" /><Table label="Accounts" head={['Account', 'Share']} cols={['c2', 'c4']} rows={r.accShare} /></Card>
          </div>
        </div>
        <div className="hl-row hl-row--2 hl-row--stretch">
          <Card className="hl-card--fill"><BalanceCard /></Card>
          <Card className="hl-card--fill"><SpendCard /></Card>
        </div>
      </div>
    </>
  );
}

function AC({ open }) {
  const r = useRows(open);
  return (
    <>
      <Header open={open} />
      <div className="hl-content">
        <Kpi label="Total balance, USDC" value={fmt(r.t)} />
        <section className="hl-section" aria-labelledby="ac-acc">
          <SH id="ac-acc" title="Accounts" desc="Where the money is" action="Add account" onAction={notInPrototype('Opening a new account')} />
          <div className="hl-row hl-row--3 hl-row--stretch">
            {[r.op, r.res].map((a) => (
              <MetricCard key={a.id} icon={a.id === 'reserve' ? 'vault' : 'wallet'} title={a.name} kpi={{ label: 'Balance, USDC', value: fmt(a.balance), delta: a.id === 'operating' ? '+4.5%' : undefined }}>
                <Table label={`${a.name} details`} head={['Detail', 'Value']} cols={['c2', 'c4']} rows={[{ cells: ['Account', `••${a.last4}`] }, { cells: ['Share of total', `${r.share(a)}%`] }]} />
              </MetricCard>
            ))}
            <MetricCard icon="credit-card" title="Cards" kpi={{ label: 'Cards', value: String(r.cards.length) }}>
              <Table label="Cards" head={['Card', 'Balance']} cols={['c2', 'c4']} rows={r.cardRows} />
            </MetricCard>
          </div>
        </section>
        <section className="hl-section" aria-labelledby="ac-act">
          <SH id="ac-act" title="Activity" desc="What moved this month" action="All transactions" onAction={goApp('#/transactions')} />
          <div className="hl-row hl-row--3 hl-row--stretch">
            <MetricCard icon="switch-horizontal" title="Transactions" badge={['October 2026']} kpi={{ label: 'Money spent, USDC', value: `−${fmt(r.month.moneyOut)}` }}>
              <Table label="Latest transactions" head={['Latest', 'Amount']} cols={['c2', 'c4']} rows={r.txShort} />
            </MetricCard>
            <MetricCard icon="file" title="Expenses" badge={[`${r.state.expenses.length} in review`, 'yellow']} kpi={{ label: 'In review, USDC', value: fmt(r.inReview) }}>
              <Table label="Latest expenses" head={['Latest', 'Amount']} cols={['c2', 'c4']} rows={r.expShort} />
            </MetricCard>
            <MetricCard icon="user" title="Recent recipients" kpi={{ label: 'Paid since Aug 18, 2026, USDC', value: fmt(r.paid) }}>
              <Table label="Recent recipients" head={['Recipient', 'Amount']} cols={['c2', 'c4']} rows={r.recShort} />
            </MetricCard>
          </div>
        </section>
        <section className="hl-section" aria-labelledby="ac-tr">
          <SH id="ac-tr" title="Trends" desc="Balance and spending over time" />
          <div className="hl-row hl-row--2 hl-row--stretch">
            <Card className="hl-card--fill"><BalanceCard /></Card>
            <Card className="hl-card--fill"><SpendCard /></Card>
          </div>
        </section>
      </div>
    </>
  );
}

function AD({ open }) {
  const r = useRows(open);
  const [tab, setTab] = useState('overview');
  return (
    <>
      <Header open={open} />
      <div className="hl-content">
        <section className="hl-section">
          <TabNav name="ad" label="Home" value={tab} onChange={setTab} items={[{ id: 'overview', label: 'Overview' }, { id: 'accounts', label: 'Accounts' }, { id: 'activity', label: 'Activity' }]} />
          <TabPanelOf name="ad" className="hl-content" >
            {tab === 'overview' && (
              <>
                <div className="hl-filters"><Filter>Last 30 days</Filter><span className="text-body-small">vs.</span><Filter>Previous period</Filter><Filter>All accounts</Filter></div>
                <Strip items={[stripAccounts(r)[0], stripAccounts(r)[1], { label: 'Money in, USDC', value: `+${fmt(r.month.moneyIn)}` }, { label: 'Money spent, USDC', value: `−${fmt(r.month.moneyOut)}` }]} />
                <section className="hl-section" aria-labelledby="ad-tr">
                  <h2 className="text-subtitle-small" id="ad-tr" style={{ margin: 0 }}>Trends</h2>
                  <Card className="hl-card--flush">
                    <div className="hl-split hl-split--2">
                      <div className="hl-card-part">
                        <BalanceCard badge={['Live', 'green']} desc="How the Operating balance moved over the last 30 days." caption="Operating balance, daily"
                          actions={<div className="hl-actions"><ViewAll label="View transactions" href="/#/transactions" /><Button size="xs" variant="ghost" tone="secondary" href="/#/move-money">Move money</Button></div>} />
                      </div>
                      <div className="hl-card-part">
                        <SpendCard desc="Where the money went this month." caption="Share of money spent, by category"
                          actions={<div className="hl-actions"><ViewAll label="View expenses" href="/#/transactions" /><Button size="xs" variant="ghost" tone="secondary" href="/#/money-movement">Money movement</Button></div>} />
                      </div>
                    </div>
                  </Card>
                </section>
                <section className="hl-section" aria-labelledby="ad-rec">
                  <h2 className="text-subtitle-small" id="ad-rec" style={{ margin: 0 }}>Recent recipients</h2>
                  <Card style={{ padding: 'var(--gap-8)' }}>
                    <Table label="Recent recipients" head={['Paid', 'Recipient', 'Payments', 'Amount']} hideS={[2]}
                      rows={r.state.recipients.map((x) => ({ cells: [x.when, x.name, '1', `${fmt(x.amount)} USDC`], link: 1, onPress: () => open({ kind: 'detail', key: `rec:${x.id}` }) }))} />
                  </Card>
                </section>
              </>
            )}
            {tab === 'accounts' && (
              <div className="hl-row hl-row--3 hl-row--stretch">
                {[r.op, r.res].map((a) => (
                  <MetricCard key={a.id} icon={a.id === 'reserve' ? 'vault' : 'wallet'} title={a.name} kpi={{ label: 'Balance, USDC', value: fmt(a.balance), delta: a.id === 'operating' ? '+4.5%' : undefined }}>
                    <p className="text-body-small" style={{ margin: 0, color: 'var(--color-text-secondary)' }}>••{a.last4} · {r.share(a)}% of total</p>
                  </MetricCard>
                ))}
                <MetricCard icon="credit-card" title="Cards" kpi={{ label: 'Cards', value: String(r.cards.length) }}>
                  <Table label="Cards" head={['Card', 'Balance']} cols={['c2', 'c4']} rows={r.cardRows} />
                </MetricCard>
              </div>
            )}
            {tab === 'activity' && (
              <div className="hl-row hl-row--2 hl-row--stretch">
                <Card className="hl-card--fill"><WH icon="switch-horizontal" title="Transactions" /><Table label="Transactions" head={['Type', 'Name', 'Date', 'Amount']} rows={r.txFull} hideS={[0, 2]} /></Card>
                <Card className="hl-card--fill"><WH icon="file" title="Expenses" badge={[`${r.state.expenses.length} in review`, 'yellow']} /><Table label="Expenses" head={['Category', 'Name', 'Amount']} cols={['c1', 'c2', 'c4']} rows={r.expCat} /></Card>
              </div>
            )}
          </TabPanelOf>
        </section>
      </div>
    </>
  );
}

function AE({ open }) {
  const r = useRows(open);
  return (
    <>
      <Header open={open} />
      <div className="hl-content">
        <Strip items={stripMonth(r)} />
        <section className="hl-section" aria-labelledby="ae-acc">
          <SH id="ae-acc" title="Accounts" desc="Operating and Reserve, in USDC" />
          <div className="hl-row hl-row--4 hl-row--stretch">
            {[r.op, r.res].map((a) => (
              <MetricCard key={a.id} icon={a.id === 'reserve' ? 'vault' : 'wallet'} title={a.name} kpi={{ label: 'Balance, USDC', value: fmt(a.balance), delta: a.id === 'operating' ? '+4.5%' : undefined }}>
                <p className="text-body-small" style={{ margin: 0, color: 'var(--color-text-secondary)' }}>••{a.last4} · {r.share(a)}% of total</p>
              </MetricCard>
            ))}
            <MetricCard icon="credit-card" title="Cards" kpi={{ label: 'Cards', value: String(r.cards.length) }}>
              <Table label="Cards" head={['Card', 'Balance']} cols={['c2', 'c4']} rows={r.cardRows} />
            </MetricCard>
            <AddTile />
          </div>
        </section>
        <section className="hl-section" aria-labelledby="ae-act">
          <SH id="ae-act" title="Activity" desc="Card payments, deposits and paid bills on all accounts" action="All transactions" onAction={goApp('#/transactions')} />
          <Days r={r} />
        </section>
      </div>
    </>
  );
}

function AF({ open }) {
  const r = useRows(open);
  return (
    <>
      <Header open={open} />
      <div className="hl-content">
        <Strip items={stripAccounts(r)} />
        <section className="hl-section" aria-labelledby="af-act">
          <SH id="af-act" title="Activity" desc="The latest on all accounts" action="New payment" onAction={() => open({ kind: 'send' })} />
          <div className="hl-row hl-row--3 hl-row--stretch">
            <MetricCard icon="switch-horizontal" title="Transactions" badge={['October 2026']} kpi={{ label: 'Money spent, USDC', value: `−${fmt(r.month.moneyOut)}` }}>
              <Table label="Latest transactions" head={['Latest', 'Amount']} cols={['c2', 'c4']} rows={r.txShort} fadeLast viewAll={<ViewAll label="View all transactions" href="/#/transactions" />} />
            </MetricCard>
            <MetricCard icon="file" title="Expenses" badge={[`${r.state.expenses.length} in review`, 'yellow']} kpi={{ label: 'In review, USDC', value: fmt(r.inReview) }}>
              <Table label="Latest expenses" head={['Latest', 'Amount']} cols={['c2', 'c4']} rows={r.expShort} fadeLast viewAll={<ViewAll label="View all expenses" href="/#/transactions" />} />
            </MetricCard>
            <MetricCard icon="user" title="Recent recipients" kpi={{ label: 'Paid since Aug 18, 2026, USDC', value: fmt(r.paid) }}>
              <Table label="Recent recipients" head={['Recipient', 'Amount']} cols={['c2', 'c4']} rows={r.recShort} fadeLast viewAll={<ViewAll label="View all recipients" href="/#/payments" />} />
            </MetricCard>
          </div>
        </section>
        <section className="hl-section" aria-labelledby="af-money">
          <SH id="af-money" title="Money" desc="Balance and spending" />
          <div className="hl-row hl-row--2 hl-row--stretch">
            <Card className="hl-card--fill"><BalanceCard /></Card>
            <Card className="hl-card--fill"><SpendCard /></Card>
          </div>
        </section>
      </div>
    </>
  );
}

function AG({ open }) {
  const r = useRows(open);
  const [tab, setTab] = useState('all');
  return (
    <>
      <Header open={open} />
      <div className="hl-content">
        <Strip items={stripMonth(r).slice(1)} />
        <div className="hl-row hl-row--21">
          <section className="hl-section" aria-labelledby="ag-act">
            <SH id="ag-act" title="Activity" desc="Everything that moved, newest first" action="All transactions" onAction={goApp('#/transactions')} />
            <TabNav name="ag" label="Direction" value={tab} onChange={setTab} items={[{ id: 'all', label: 'All' }, { id: 'in', label: 'Money in' }, { id: 'out', label: 'Money out' }]} />
            <TabPanelOf name="ag" className="hl-section">
              {tab === 'in'
                ? <Group title="Yesterday" count="1 transaction"><Table label="Money in" rows={r.days(true).yesterday} boxed hideS={[0]} /></Group>
                : <Days r={r} status />}
            </TabPanelOf>
          </section>
          <div className="hl-col">
            <MetricCard icon="wallet" title="Accounts" kpi={{ label: 'Total balance, USDC', value: fmt(r.t) }} fill={false}>
              <Table label="Accounts" head={['Account', 'Balance']} cols={['c2', 'c4']} rows={r.accBal} />
            </MetricCard>
            <Card><WH icon="credit-card" title="Cards" /><Table label="Cards" head={['Card', 'Balance']} cols={['c2', 'c4']} rows={r.cardRows} /></Card>
          </div>
        </div>
      </div>
    </>
  );
}

function AH({ open }) {
  const r = useRows(open);
  const [tab, setTab] = useState('tx');
  return (
    <>
      <Header open={open} />
      <div className="hl-content">
        <div className="hl-row hl-row--12">
          <div className="hl-col">
            <Card><Kpi label="Total balance, USDC" value={fmt(r.t)} desc="Operating and Reserve" /></Card>
            {[r.op, r.res].map((a) => (
              <MetricCard key={a.id} icon={a.id === 'reserve' ? 'vault' : 'wallet'} title={a.name} fill={false}>
                <Kpi size="m" label="Balance, USDC" value={fmt(a.balance)} delta={a.id === 'operating' ? '+4.5%' : undefined} desc={`••${a.last4} · ${r.share(a)}% of total`} />
              </MetricCard>
            ))}
            <AddTile />
            <Card><WH icon="credit-card" title="Cards" /><Table label="Cards" head={['Card', 'Balance']} cols={['c2', 'c4']} rows={r.cardRows} /></Card>
          </div>
          <div className="hl-col">
            <Card><BalanceCard /></Card>
            <Card>
              <WH icon="switch-horizontal" title="Activity" />
              <TabNav name="ah" label="Activity" value={tab} onChange={setTab} items={[{ id: 'tx', label: 'Transactions' }, { id: 'exp', label: 'Expenses' }, { id: 'rec', label: 'Recent recipients' }]} />
              <TabPanelOf name="ah">
                {tab === 'tx' && <Table label="Transactions" head={['Type', 'Name', 'Date', 'Amount']} rows={r.txFull} hideS={[0, 2]} />}
                {tab === 'exp' && <Table label="Expenses" head={['Category', 'Name', 'Amount']} cols={['c1', 'c2', 'c4']} rows={r.expCat} />}
                {tab === 'rec' && <Table label="Recent recipients" head={['Paid', 'Name', 'Amount']} cols={['c1', 'c2', 'c4']} rows={r.recPaid} />}
              </TabPanelOf>
            </Card>
            <Card><SpendCard /></Card>
          </div>
        </div>
      </div>
    </>
  );
}

function AI({ open }) {
  const r = useRows(open);
  const mm = moneyMovement;
  return (
    <>
      <Header open={open} />
      <div className="hl-content">
        <div className="hl-filters"><Filter>By month</Filter><Filter>All accounts</Filter></div>
        <Strip items={stripMonth(r)} />
        <section className="hl-section" aria-labelledby="ai-month">
          <SH id="ai-month" title="By month" desc="Money in and money spent since September 2026" />
          <Card className="hl-card--flush">
            <div className="hl-split hl-split--2">
              <div className="hl-card-part">
                <WH icon="wallet" title="Money in" badge={['October 2026']} />
                <p className="hl-widget-desc text-body-medium">How much came in each month?</p>
                <Kpi size="m" label="October 2026, USDC" value={compactK(mm.in.total)} />
                <MonthBars view="in" />
                <p className="hl-widget-caption text-body-small">Deposits and payments received, by month</p>
                <div className="hl-actions"><ViewAll label="View money in" href="/#/money-movement" /><Button size="xs" variant="ghost" tone="secondary" onPress={() => open({ kind: 'add-money' })}>Add money</Button></div>
              </div>
              <div className="hl-card-part">
                <WH icon="send" title="Money spent" badge={['October 2026']} />
                <p className="hl-widget-desc text-body-medium">How much went out each month?</p>
                <Kpi size="m" label="October 2026, USDC" value={compactK(mm.spent.total)} />
                <MonthBars view="spent" />
                <p className="hl-widget-caption text-body-small">Average of the two months: {compactK(mm.spent.avg)}</p>
                <div className="hl-actions"><ViewAll label="View money spent" href="/#/money-movement/spent" /><Button size="xs" variant="ghost" tone="secondary" href="/#/money-movement">Money movement</Button></div>
              </div>
            </div>
          </Card>
        </section>
        <section className="hl-section" aria-labelledby="ai-latest">
          <SH id="ai-latest" title="Latest" desc="Transactions, expenses and recipients" />
          <div className="hl-row hl-row--3 hl-row--stretch">
            <Card className="hl-card--fill"><WH icon="switch-horizontal" title="Transactions" /><Table label="Latest transactions" head={['Latest', 'Amount']} cols={['c2', 'c4']} rows={r.txShort} fadeLast viewAll={<ViewAll label="View all" href="/#/transactions" />} /></Card>
            <Card className="hl-card--fill"><WH icon="file" title="Expenses" badge={[`${r.state.expenses.length} in review`, 'yellow']} /><Table label="Latest expenses" head={['Latest', 'Amount']} cols={['c2', 'c4']} rows={r.expShort} fadeLast viewAll={<ViewAll label="View all" href="/#/transactions" />} /></Card>
            <Card className="hl-card--fill"><WH icon="user" title="Recent recipients" /><Table label="Recent recipients" head={['Recipient', 'Amount']} cols={['c2', 'c4']} rows={r.recShort} fadeLast viewAll={<ViewAll label="View all" href="/#/payments" />} /></Card>
          </div>
        </section>
      </div>
    </>
  );
}

// --- Round 4: clean and minimal (title-only card headers, no icons, menus or badges) ---
const T = (title) => <WH title={title} menu={false} />;
const AllTx = () => <div><Button size="xs" variant="ghost" tone="secondary" href="/#/transactions">All transactions</Button></div>;
const narrowRows = (rows) => rows;

function AJ({ open }) {
  const r = useRows(open);
  return (
    <>
      <Header open={open} />
      <div className="hl-content hl-content--24">
        <Strip items={[{ label: 'Total balance, USDC', value: fmt(r.t) }, { label: 'Operating', value: fmt(r.op.balance), delta: '+4.5% in 30 days' }, { label: 'Reserve', value: fmt(r.res.balance) }]} />
        <div className="hl-row hl-row--21">
          <Card>{T('Activity')}<Table label="Activity" head={['Type', 'Name', 'Date', 'Amount']} rows={r.txFull.map((x) => ({ ...x, cells: [...x.cells.slice(0, 3), x.cells[3].replace(' USDC', '')] }))} hideS={[0, 2]} /><AllTx /></Card>
          <div className="hl-col">
            <Card>{T('Cards')}<Table label="Cards" cols={['c2', 'c4']} rows={narrowRows(r.cardRows)} /></Card>
            <Card>{T('Expenses in review')}<Table label="Expenses in review" cols={['c2', 'c4']} rows={r.expShort} /></Card>
          </div>
        </div>
      </div>
    </>
  );
}

function AK({ open }) {
  const r = useRows(open);
  const sec = (id, title, body) => (
    <>
      <hr className="hl-sep" />
      <section className="hl-section" aria-labelledby={id}><SH id={id} title={title} />{body}</section>
    </>
  );
  return (
    <>
      <Header open={open} />
      <div className="hl-content hl-content--24">
        <Strip bare items={[{ label: 'Total balance, USDC', value: fmt(r.t) }, { label: 'Operating', value: fmt(r.op.balance), delta: '+4.5% in 30 days' }, { label: 'Reserve', value: fmt(r.res.balance) }]} />
        {sec('ak-acc', 'Accounts', <Table label="Accounts" hideS={[1, 2]} head={['Account', 'Number', 'Share', 'Balance']} rows={[r.op, r.res].map((a) => ({ cells: [a.name, `••${a.last4}`, `${r.share(a)}%`, fmt(a.balance)], link: 0, onPress: () => open({ kind: 'detail', key: `acc:${a.id}` }) }))} />)}
        {sec('ak-act', 'Activity', <><Table label="Activity" head={['Type', 'Name', 'Date', 'Amount']} rows={r.txFull.map((x) => ({ ...x, cells: [...x.cells.slice(0, 3), x.cells[3].replace(' USDC', '')] }))} hideS={[0, 2]} /><AllTx /></>)}
        {sec('ak-cards', 'Cards', <Table label="Cards" hideS={[1]} head={['Card', 'Number', 'Balance']} cols={['c1', 'c2', 'c4']} rows={r.cards.map((c) => ({ cells: [c.name, `••${c.last4}`, fmt(c.balance)], link: 0, onPress: () => open({ kind: 'detail', key: `card:${c.id}` }) }))} />)}
      </div>
    </>
  );
}

function AL({ open }) {
  const r = useRows(open);
  return (
    <>
      <Header open={open} />
      <div className="hl-content hl-content--16 hl-content--reading">
        <Strip items={[{ label: 'Total balance, USDC', value: fmt(r.t) }, { label: 'Net, October 2026', value: signed(r.net) }]} />
        <Card>{T('Accounts')}<Table label="Accounts" hideS={[1, 2]} head={['Account', 'Number', 'Share', 'Balance']} rows={[r.op, r.res].map((a) => ({ cells: [a.name, `••${a.last4}`, `${r.share(a)}%`, fmt(a.balance)], link: 0, onPress: () => open({ kind: 'detail', key: `acc:${a.id}` }) }))} /></Card>
        <Card>{T('Operating balance')}<BalancePlot /></Card>
        <Card>{T('Activity')}<Table label="Activity" head={['Type', 'Name', 'Date', 'Amount']} rows={r.txFull.map((x) => ({ ...x, cells: [...x.cells.slice(0, 3), x.cells[3].replace(' USDC', '')] }))} hideS={[0, 2]} /><AllTx /></Card>
        <Card>{T('Cards')}<Table label="Cards" hideS={[1]} head={['Card', 'Number', 'Balance']} cols={['c1', 'c2', 'c4']} rows={r.cards.map((c) => ({ cells: [c.name, `••${c.last4}`, fmt(c.balance)], link: 0, onPress: () => open({ kind: 'detail', key: `card:${c.id}` }) }))} /></Card>
      </div>
    </>
  );
}

function AM({ open }) {
  const r = useRows(open);
  const g = r.days(false);
  const rows = [g.today, g.yesterday, [g.earlier[0], g.earlier[1]]].flat().map((x) => (x.day ? { day: x.day.replace(/^Wed, Dec 9, 2026$/, 'Today').replace(/^Tue, Dec 8, 2026$/, 'Yesterday') } : x));
  return (
    <>
      <Header open={open} />
      <div className="hl-content hl-content--16">
        <div className="hl-row hl-row--2 hl-row--stretch">
          <Card className="hl-card--32 hl-card--fill">
            <Kpi label="Total balance, USDC" value={fmt(r.t)} />
            <div className="hl-month-stats" style={{ columnGap: 'var(--gap-56)' }}>
              <Kpi size="m" label="Operating" value={fmt(r.op.balance)} delta="+4.5% in 30 days" />
              <Kpi size="m" label="Reserve" value={fmt(r.res.balance)} />
            </div>
            <hr className="hl-sep" />
            <BalancePlot />
          </Card>
          <Card className="hl-card--32 hl-card--fill">
            {T('Activity')}
            <Table label="Activity" cols={['c1', 'c2', 'c4']} rows={rows} hideS={[0]} />
            <AllTx />
          </Card>
        </div>
      </div>
    </>
  );
}

function AN({ open }) {
  const r = useRows(open);
  return (
    <>
      <Header open={open} />
      <div className="hl-content hl-content--16">
        <div className="hl-row hl-row--12">
          <div className="hl-col">
            <Card><Kpi label="Total balance, USDC" value={fmt(r.t)} /></Card>
            <Card>{T('Accounts')}<Table label="Accounts" cols={['c2', 'c4']} rows={r.accBal} /></Card>
            <Card>{T('Cards')}<Table label="Cards" cols={['c2', 'c4']} rows={r.cardRows} /></Card>
          </div>
          <div className="hl-col">
            <Card>{T('Operating balance')}<BalancePlot /></Card>
            <Card>{T('Activity')}<Table label="Activity" head={['Type', 'Name', 'Date', 'Amount']} rows={r.txFull.map((x) => ({ ...x, cells: [...x.cells.slice(0, 3), x.cells[3].replace(' USDC', '')] }))} hideS={[0, 2]} /><AllTx /></Card>
          </div>
        </div>
      </div>
    </>
  );
}

const VIEWS = { F, G, H, I, J, Z, AA, AB, AC, AD, AE, AF, AG, AH, AI, AJ, AK, AL, AM, AN };
const PANE = (v) => v.pane || (['F', 'G', 'I', 'J'].includes(v.id) ? 'white' : 'bordered');

// The switcher: previous, the list of variants by round (a Menu) with the Figma link, next. [ and ] (or Alt+← →) switch.
function Switcher({ current, onChange }) {
  const i = VARIANTS.findIndex((v) => v.id === current);
  const v = VARIANTS[i];
  const go = (n) => onChange(VARIANTS[(n + VARIANTS.length) % VARIANTS.length].id);
  return (
    <div className="hl-switcher effect-elevation-floating" role="toolbar" aria-label="Home variants">
      <ButtonIcon size="s" isSquare={false} aria-label="Previous variant" aria-keyshortcuts="[" onPress={() => go(i - 1)}><Icon name="chevron-left" size={16} /></ButtonIcon>
      <MenuTrigger>
        <AriaButton className={({ isFocusVisible }) => cx('hl-switcher-btn', 'text-label-medium', isFocusVisible && 'effect-focus-neutral')}>
          <span className="hl-switcher-letter text-caption-strong-small">{v.id}</span>
          <span className="hl-switcher-name">{v.name}</span>
          <span className="hl-switcher-count text-caption-small">{i + 1} of {VARIANTS.length}</span><span className="lh-visually-hidden">, choose another variant</span>
          <Icon name="chevron-down" size={16} />
        </AriaButton>
        <Popover placement="top" className="srn-popover--menu">
          <Menu aria-label="Home variants" selectionMode="single" selectedKeys={[current]} onAction={(k) => { if (k === 'figma') window.open(FIGMA(v.node), '_blank', 'noopener'); else if (k === 'ios-lab') location.href = '/ios-lab/'; else onChange(k); }}>
            {ROUNDS.map((rd) => (
              <MenuSection key={rd} title={<span className="text-caption-strong-small">{rd}</span>}>
                {VARIANTS.filter((x) => x.round === rd).map((x) => <MenuItem key={x.id} id={x.id} textValue={`${x.id} ${x.name}`}>{`${x.id} · ${x.name}`}</MenuItem>)}
              </MenuSection>
            ))}
            <MenuSection title={<span className="text-caption-strong-small">Figma</span>}>
              <MenuItem id="figma">{`Open ${v.id} in Figma`}</MenuItem>
              <MenuItem id="ios-lab">iOS lab (iPhone tabs)</MenuItem>
            </MenuSection>
          </Menu>
        </Popover>
      </MenuTrigger>
      <ButtonIcon size="s" isSquare={false} aria-label="Next variant" aria-keyshortcuts="]" onPress={() => go(i + 1)}><Icon name="chevron-right" size={16} /></ButtonIcon>
    </div>
  );
}

const initialVariant = () => { const q = new URLSearchParams(location.search).get('v'); return q && byId(q.toUpperCase()) ? q.toUpperCase() : 'AJ'; };

export function HomeLab({ open }) {
  const [current, setCurrent] = useState(initialVariant);
  const change = useCallback((id) => {
    setCurrent(id);
    const p = new URLSearchParams(location.search); p.set('v', id);
    history.replaceState(null, '', `${location.pathname}?${p}${location.hash}`);
    window.scrollTo(0, 0);
  }, []);
  useEffect(() => {
    const v = byId(current);
    document.documentElement.dataset.hlPane = PANE(v);
    document.title = `${v.id} · Home lab · Lighthouse`;
  }, [current]);
  useEffect(() => {
    const onKey = (e) => {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable;
      if (typing || e.metaKey || e.ctrlKey) return;
      const i = VARIANTS.findIndex((v) => v.id === current);
      const step = e.key === ']' || (e.altKey && e.key === 'ArrowRight') ? 1 : e.key === '[' || (e.altKey && e.key === 'ArrowLeft') ? -1 : 0;
      if (step) { e.preventDefault(); change(VARIANTS[(i + step + VARIANTS.length) % VARIANTS.length].id); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [current, change]);
  const View = VIEWS[current];
  return (
    <>
      <View key={current} open={open} />
      <Switcher current={current} onChange={change} />
    </>
  );
}
