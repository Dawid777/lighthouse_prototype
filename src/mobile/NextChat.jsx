import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Button as AriaButton, Link as AriaLink } from 'react-aria-components';
import { Button, cx } from '../serenity/Button.jsx';
import { Switch } from '../serenity/Data.jsx';
import { toast } from '../serenity/Overlays.jsx';
import { Icon } from '../icons.jsx';
import { total } from '../data.js';
import { fmt, signed } from '../format.js';
import { useApp, Sheet, Keypad, Typed, amountOf, Money, IconBtn, focusRing } from './kit.jsx';
import { PEOPLE, invTotal } from './Money.jsx';
import { bank } from './NextBank.jsx';
import { level, say, emojiOf, CountUp, Reaction, QuickAmounts, Aurora, lean, fresh, newPeople } from './NextStyle.jsx';
import { Avatar, Line, Act, Switcher, More, Facts, Page, cls, txMark, dayOf, clientsOf, billsDue, openInvoices } from './Next.jsx';

// The new iOS app, second take (Dec 17, 2026): less on every screen, and paying as a conversation.
// - Four tabs: Home, Activity, Payments, Cards. Home holds only the balance, four actions and two numbers that may need
//   the owner (owed to you, to pay). What moved has its own tab, with filters.
// - Payments is a list of who the owner deals with, in two kinds that never mix:
//   · People (round marks): a chat. Money goes back and forth as bubbles; Send and Request sit at the bottom; Face ID and
//     it is gone, no review screen. After Revolut's chat.
//   · Businesses (square marks): a ledger. Bills and invoices as documents, Pay and Invoice at the bottom; paying asks
//     for a reference and shows the details to check before Face ID.

// The same app with three tabs (/ios-12/, Dec 17, 2026): Home, Payments, Cards.
// - Paperwork is folded into Payments: what is owed to the owner and what the owner owes are two numbers above the list
//   (they open Get paid and Bills); the businesses under them already come with the late ones first.
// - Activity leaves the tab bar: Home shows the latest three payments with See all, and a search button; Activity opens
//   from Home as a screen with Back, with the same search and filters.
// - Expenses and the month open from More in Activity.
// - Going deeper keeps the tab bar, with the tab the screen belongs to chosen; only a chat and a ledger, which have their
//   own Request / Send and Invoice / Pay bar at the bottom, take its place.
// VITE_THREE=1 builds the same app for a host that does not keep the address (a copy published as one page).
export const three = lean || import.meta.env.VITE_THREE === '1' || /\/ios-12(\/|$)/.test(location.pathname);
// /ios-13/ (Dec 18, 2026) takes the three tabs one step further, after a walk through /ios-12/:
// - Home: three actions (Send, Request, Add); what needs the owner is one slim row; the latest payments come before the
//   accounts, so they are on the first screen; Move sits with the accounts it moves between.
// - Payments: no People / Businesses switch. People are a row of faces (person to person), businesses a list under them
//   (business to business), and the two numbers (Get paid, Bills) sit with the businesses they are about and carry the
//   name of the screen they open.
// - Activity: the month is one row above the list; there is no More. Expenses are not in this take.
// - The chosen tab, tapped again, goes back to the top; a sheet can be pulled down to close it.
export { lean };
let searchFirst = false; // Home's search button opens Activity with the search field ready

const person = (name) => PEOPLE.some((p) => p.full === name) || NEW_PEOPLE.has(name);
const NEW_PEOPLE = newPeople;
const REQUESTS = new Map(); // requests made in this visit, by person
const PAST = { // what went between the owner and each person before, so a chat is not empty
  'Kristin Watson': [['in', 60, 'Tickets', 'Aug 12, 2026', '6:40pm'], ['out', 120, 'Dinner', 'Aug 14, 2026', '9:12pm']],
  'Alan Rutledge': [['out', 45, 'Taxi', 'Aug 9, 2026', '11:05pm']],
  'Sam Park': [['in', 250, 'Logo work', 'Aug 3, 2026', '2:30pm'], ['out', 18.5, 'Coffee', 'Aug 20, 2026', '8:15am']],
  'Mei Lin Tan': [['out', 300, 'Photos', 'Jul 28, 2026', '4:00pm']],
  'Priya Nair': [],
};
const threadOf = (state, name) => [
  ...(PAST[name] || []).map(([dir, amount, note, day, time], i) => ({ id: `p${i}`, dir, amount, note, day, time })),
  ...state.transactions.filter((t) => t.name === name).reverse().map((t) => ({ id: t.id, dir: 'out', amount: -t.amount, note: t.category === 'Transfer' ? '' : t.category, day: dayOf(t), time: t.date === 'Just now' ? 'Now' : t.date.split(' ')[0] })),
  ...(REQUESTS.get(name) || []),
].sort((a, b) => (a.day === 'Today') - (b.day === 'Today'));
const bizOf = (state) => {
  const clients = clientsOf(state);
  const names = [...new Set([...clients.map((c) => c.name), ...state.bills.map((b) => b.vendor), ...state.recipients.map((r) => r.name)])].filter((n) => !person(n));
  return [...names, ...[...NEW_BIZ].filter((n) => !names.includes(n))].map((name) => {
    const c = clients.find((x) => x.name === name);
    const bills = billsDue(state).filter((b) => b.vendor === name);
    return { name, owed: c?.owed || 0, open: c?.open || [], late: c?.late || 0, bills, toPay: bills.reduce((s, b) => s + b.amount, 0), lateBills: bills.filter((b) => b.tone === 'red').length };
  }).sort((a, b) => (b.late + b.lateBills) - (a.late + a.lateBills) || (b.owed + b.toPay) - (a.owed + a.toPay));
};
const NEW_BIZ = new Set();
const href = (name, action) => `#/${person(name) ? 'chat' : 'biz'}/${encodeURIComponent(name)}${action ? `/${action}` : ''}`;

// ───────────────────────────────────────────── Home: the balance and what may need you

/** Only when something waits: a transfer on its way, or a task. On an ordinary day it is not there. */
function Now() {
  const app = useApp();
  const tasks = app.state.tasks.filter((t) => t.status === 'To do');
  const card = (label, title, sub, onPress, icon) => (
    <AriaButton onPress={onPress} className={cls(cx('c-now', lean && 'c-now--slim'))}>
      <Avatar icon={icon} />
      <span className="n-line-text"><span className="text-body-small n-quiet">{label}</span><span className="text-body-strong-medium">{title}</span>{!lean && <span className="text-body-small n-quiet">{sub}</span>}</span>
      <Icon name="chevron-right" size={16} className="n-line-chevron" />
    </AriaButton>
  );
  const calm = fresh ? null : level >= 3 ? <p className="g-calm text-body-medium n-quiet">Nothing waits. Enjoy your day ✌️</p> : null;
  if (app.preset.now === 'none') return calm;
  if (bank.pending) return card('On its way', 'Bank transfer on its way', <><span className="num">{fmt(bank.pending.aed)}</span> AED · {bank.pending.stage === 'wait' ? 'waiting for the bank' : 'changing to USDC'}</>, () => app.open('n-bank'), 'bank');
  if (tasks.length) return card(`Needs you · ${tasks.length} to do`, tasks[0].title, tasks[0].meta, () => app.open('n-needs'), tasks[0].icon || 'file');
  return calm;
}

/** Home, after what the other apps put there (Cash App, Mercury, Monzo, Revolut, Wise on Mobbin): the balance with the
    actions right under it, a card only when something waits, where the money sits, and the month in one line. */
export function CHome() {
  const app = useApp();
  const { state } = app;
  const load = app.preset.load;
  const empty = load === 'empty' || load === 'error';
  const [acc, setAcc] = useState(null);
  const operating = state.accounts.find((a) => a.id === 'operating');
  const account = state.accounts.find((a) => a.id === acc);
  const { moneyIn, moneyOut, label } = state.month;
  const recent = three ? app.preset.recent !== false : app.preset.recent; // with three tabs the latest payments are Home's way into Activity
  const accountsPart = (
    <section className="n-day" aria-label="Accounts">
              {lean ? <div className="c-latest-head"><h2 className="text-body-small n-quiet">Accounts</h2><AriaButton onPress={() => app.open('n-move')} className={cls('n-textbtn text-body-strong-medium')}>Move</AriaButton></div> : <h2 className="text-body-small n-quiet">Accounts</h2>}
              <ul className="n-list">
                {state.accounts.map((a) => <Line key={a.id} lead={<Avatar icon={a.id === 'reserve' ? 'vault' : 'bank'} emoji={emojiOf(a.id)} />} title={a.name} sub={a.id === 'reserve' ? 'Set aside' : <><span className="num">{fmt(a.available)}</span> {fresh ? 'available' : 'ready to spend'}</>} value={fmt(a.balance)} onPress={() => setAcc(a.id)} />)}
              </ul>
            </section>
  );
  return (
    <div className="m-screen n-page n-home">
      <Aurora />
      <div className="m-scroll" id="main" tabIndex={0} role="region" aria-label="Home">
        {fresh ? <div className="n-top n-top--end"><IconBtn icon="search" label="Search" className="n-round" onPress={() => app.go('#/search')} /><IconBtn icon="user" label="Your profile" className="n-round" onPress={() => app.open('n-profile')} /></div>
          : <div className="n-top"><AriaButton aria-label="Your profile" onPress={() => app.open('n-profile')} className={cls('n-me')}><Avatar name={`${state.settings.first} ${state.settings.last}`} /></AriaButton>{three && !empty && load !== 'loading' && <IconBtn icon="search" label="Search activity" className="n-round" onPress={() => { searchFirst = true; app.go('#/activity'); }} />}</div>}
        <section className="n-balance c-balance" aria-label="Balance">
          <span className="text-body-medium n-quiet">{fresh ? 'Total balance, USDC' : 'Total · USDC'}</span>
          <h1 className="n-balance-value">{load === 'loading' ? '…' : level >= 1 ? <CountUp value={empty ? 0 : total(state)} /> : <Money value={empty ? 0 : total(state)} />}</h1>
          <span className="text-body-small n-quiet">{load === 'error' ? 'We couldn’t load your money. It is safe.' : empty ? 'Add money to start' : <><span className="num">{fmt(operating.available)}</span> {fresh ? 'available to spend' : 'ready to spend'}</>}</span>
        </section>
        <div className={cx('n-acts', lean && 'n-acts--3')}>
          <Act icon="arrow-up-right" label="Send" primary isDisabled={empty} onPress={() => app.open('c-who', { mode: 'send' })} />
          <Act icon="arrow-down-left" label="Request" onPress={() => app.open('c-who', { mode: 'request' })} />
          <Act icon="plus" label="Add" onPress={() => app.open('n-add')} />
          {!lean && <Act icon="switch-horizontal" label="Move" isDisabled={empty} onPress={() => app.open('n-move')} />}
        </div>
        {load === 'error' ? <Button size="m" variant="outlined" tone="secondary" onPress={() => toast('Trying again')}>Try again</Button> : !empty && load !== 'loading' && (
          <>
            <Now />
            {!lean && accountsPart}
            {recent ? (
              <section className="n-day" aria-label="Latest">
                {three ? <div className="c-latest-head"><h2 className="text-body-small n-quiet">Latest</h2><AriaLink href="#/activity" className={cls('n-textbtn text-body-strong-medium')}>See all</AriaLink></div> : <h2 className="text-body-small n-quiet">Latest</h2>}
                <ul className="n-list">{state.transactions.slice(0, three ? 3 : 2).map((t) => <Line key={t.id} lead={txMark(t)} title={t.short || t.name} sub={t.status === 'Completed' || !three ? t.type || t.category : `${t.type || t.category} · ${t.status}`} value={signed(t.amount)} valueTone={t.amount > 0 ? 'in' : undefined} onPress={() => app.open('n-tx', { id: t.id })} />)}</ul>
                {!three && <AriaLink href="#/activity" className={cls('n-textbtn text-body-strong-medium')}>See all</AriaLink>}
              </section>
            ) : (
              <AriaButton onPress={() => app.open('n-month')} className={cls('c-month')}>
                <span className="c-month-head"><span className="text-body-small n-quiet">{label}</span><Icon name="chevron-right" size={16} className="n-line-chevron" /></span>
                <span className="c-month-nums"><span><span className="text-body-small n-quiet">Money in</span><span className="text-body-strong-large num">{signed(moneyIn)}</span></span><span><span className="text-body-small n-quiet">Money out</span><span className="text-body-strong-large num">{signed(-moneyOut)}</span></span></span>
              </AriaButton>
            )}
            {lean && accountsPart}
          </>
        )}
      </div>
      <Sheet isOpen={!!account} onClose={() => setAcc(null)} title={account?.name || 'Account'} footer={<><Button size="l" onPress={() => { setAcc(null); app.open('n-move'); }}>Move between accounts</Button><Button size="l" variant="outlined" tone="secondary" onPress={() => { setAcc(null); app.go('#/activity'); }}>See activity</Button></>}>
        {account && <>
          <div className="n-hero"><Avatar icon={account.id === 'reserve' ? 'vault' : 'bank'} size="l" /><Money value={account.balance} className="n-hero-value" /><span className="text-body-medium n-quiet">USDC · ••{account.last4}</span></div>
          {account.id === 'operating' ? <Facts items={[['Ready to spend', fmt(account.available)], ['Reserved for cards and bills', fmt(Math.round((account.balance - account.available) * 100) / 100)]]} /> : <p className="text-body-medium n-quiet n-center">Money you set aside. Move it to Operating to spend it.</p>}
        </>}
      </Sheet>
    </div>
  );
}

// ───────────────────────────────────────────── Paperwork: invoices, bills and expenses

/** The fifth tab. What is owed to the owner, what the owner owes, what was spent out of pocket: three doors, and under
    them only what is late. */
export function CPaper() {
  const app = useApp();
  const { state } = app;
  const open = openInvoices(state);
  const due = billsDue(state);
  const lateIn = open.filter((i) => i.status === 'overdue');
  const lateOut = due.filter((b) => b.tone === 'red');
  const late = [...lateOut.map((b) => ({ id: b.id, name: b.vendor, sub: `Bill · ${b.status}`, value: -b.amount, go: () => app.open('n-bill', { id: b.id }) })),
    ...lateIn.map((i) => ({ id: i.id, name: i.customer, sub: `Invoice · was due ${i.due}`, value: invTotal(i), go: () => app.open('n-invoice', { id: i.id }) }))];
  const [all, setAll] = useState(false);
  return (
    <Page title="Paperwork" actions={<IconBtn icon="plus" label="New invoice" className="n-round" onPress={() => app.open('n-invoice-new')} />}>
      <ul className="n-list">
        <Line lead={<Avatar icon="arrow-down-left" />} title="Get paid" sub={`${open.length} invoice${open.length === 1 ? '' : 's'} unpaid`} value={fmt(open.reduce((s, i) => s + invTotal(i), 0))} note={lateIn.length ? `${lateIn.length} late` : undefined} noteTone="danger" href="#/clients" />
        <Line lead={<Avatar icon="arrow-up-right" />} title="Bills" sub={`${due.length} to pay`} value={fmt(due.reduce((s, b) => s + b.amount, 0))} note={lateOut.length ? `${lateOut.length} late` : undefined} noteTone="danger" href="#/bills" />
        <Line lead={<Avatar icon="tag" />} title="Expenses" sub={`${state.expenses.length} sent in`} chevron href="#/expenses" />
      </ul>
      {late.length > 0 && (
        <section className="n-day" aria-label="Late">
          <h2 className="text-body-small n-danger">Late</h2>
          <ul className="n-list">{late.slice(0, all ? late.length : 3).map((x) => <Line key={x.id} lead={<Avatar name={x.name} square />} title={x.name} sub={x.sub} value={signed(x.value)} valueTone={x.value > 0 ? 'in' : undefined} onPress={x.go} />)}</ul>
          {late.length > 3 && !all && <Button size="m" variant="outlined" tone="secondary" onPress={() => setAll(true)}>Show {late.length - 3} more</Button>}
        </section>
      )}
    </Page>
  );
}

// ───────────────────────────────────────────── Activity: what moved, and a way to narrow it

const KINDS = [['all', 'All'], ['in', 'In'], ['out', 'Out'], ['cards', 'Cards'], ['transfers', 'Transfers']];
const WHEN = [['all', 'Any time'], ['week', 'Last 7 days'], ['month', 'This month']];
const inWhen = (t, when) => when === 'all' || t.date === 'Just now' || (when === 'month' ? /Aug \d+, 2026/.test(t.date) : (parseInt((t.date.match(/Aug (\d+), 2026/) || [])[1], 10) || 0) >= 21);

export function CActivity() {
  const app = useApp();
  const { state } = app;
  const p = app.preset;
  const [q, setQ] = useState('');
  const [kind, setKind] = useState(p.kind || 'all');
  const [acct, setAcct] = useState('all');
  const [when, setWhen] = useState(p.when || 'all');
  const [pending, setPending] = useState(false);
  const [sheet, setSheet] = useState(!!p.filters);
  const [shown, setShown] = useState(12);
  const [more, setMore] = useState(!!p.more);
  const field = useRef(null);
  // From Home's search button the field is ready to type in; after the screen itself took the focus (App.jsx does that on every step).
  useEffect(() => { if (!searchFirst) return undefined; searchFirst = false; const t = setTimeout(() => field.current?.focus(), 60); return () => clearTimeout(t); }, []);
  const match = (t, k = kind, a = acct, w = when, pe = pending) => (a === 'all' || !t.account || t.account.toLowerCase().startsWith(a))
    && (k === 'all' || (k === 'in' ? t.amount > 0 : k === 'out' ? t.amount < 0 : k === 'cards' ? t.type === 'Card payment' : t.type !== 'Card payment' && t.type !== 'Reward'))
    && inWhen(t, w) && (!pe || t.status !== 'Completed') && (!q || `${t.name} ${t.category}`.toLowerCase().includes(q.toLowerCase()));
  const all = p.load === 'empty' ? [] : state.transactions;
  const list = useMemo(() => all.filter((t) => match(t)), [all, kind, acct, when, pending, q]); // eslint-disable-line react-hooks/exhaustive-deps
  const days = [];
  list.slice(0, shown).forEach((t) => { const d = dayOf(t); if (!days.length || days.at(-1)[0] !== d) days.push([d, []]); days.at(-1)[1].push(t); });
  const extra = [acct !== 'all' && [acct === 'operating' ? 'Operating' : 'Reserve', () => setAcct('all')], when !== 'all' && [WHEN.find(([id]) => id === when)[1], () => setWhen('all')], pending && ['Not finished', () => setPending(false)]].filter(Boolean);
  const sum = (sign) => list.filter((t) => Math.sign(t.amount) === sign).reduce((s, t) => s + t.amount, 0);
  const narrowed = kind !== 'all' || extra.length > 0 || q;
  const clear = () => { setKind('all'); setAcct('all'); setWhen('all'); setPending(false); setQ(''); };
  return (
    <Page title="Activity" back={three} actions={<><IconBtn icon="filter" label={extra.length ? `Filters, ${extra.length} on` : 'Filters'} badge={extra.length > 0} className="n-round" onPress={() => setSheet(true)} />{three && !lean && <IconBtn icon="more" label="More" className="n-round" onPress={() => setMore(true)} />}</>}>
      <label className="n-search"><Icon name="search" size={20} /><input aria-label="Search activity" placeholder="Name or category" ref={field} value={q} onChange={(e) => setQ(e.target.value)} /></label>
      <div className="c-chips" role="group" aria-label="Kind">
        {KINDS.map(([id, text]) => <AriaButton key={id} aria-pressed={kind === id} onPress={() => { setKind(id); setShown(12); }} className={(s) => cx('n-chip text-label-medium', kind === id && 'is-on', focusRing(s))}>{text}</AriaButton>)}
      </div>
      {extra.length > 0 && <div className="c-chips" role="group" aria-label="Filters on">{extra.map(([text, off]) => <AriaButton key={text} aria-label={`${text}. Remove`} onPress={off} className={cls('n-chip text-label-medium')}>{text}<Icon name="close" size={16} /></AriaButton>)}</div>}
      {list.length > 0 && narrowed && <p className="c-sum text-body-small n-quiet"><span>{list.length} payments</span>{sum(1) > 0 && <span className="num">in {signed(sum(1))}</span>}{sum(-1) < 0 && <span className="num">out {signed(sum(-1))}</span>}</p>}
      {lean && !narrowed && list.length > 0 && (
        <AriaButton onPress={() => app.open('n-month')} className={cls('c-now c-now--slim')}>
          <Avatar icon="chart-line-up" />
          <span className="n-line-text"><span className="text-body-strong-medium">{state.month.label}</span><span className="text-body-small n-quiet num">{signed(state.month.moneyIn)} in · {signed(-state.month.moneyOut)} out</span></span>
          <Icon name="chevron-right" size={16} className="n-line-chevron" />
        </AriaButton>
      )}
      {!list.length ? (
        <div className="n-empty"><Avatar icon={all.length ? 'search' : 'receipt'} size="l" /><h2 className="text-body-strong-large">{all.length ? 'Nothing matches' : say('Nothing moved yet', 'Quiet in here')}</h2><p className="text-body-medium n-quiet">{all.length ? 'Try fewer filters or another word.' : 'Payments show here as they happen.'}</p>{all.length > 0 && <Button size="m" variant="outlined" tone="secondary" onPress={clear}>Clear filters</Button>}</div>
      ) : (
        <>
          {days.map(([d, items]) => (
            <section key={d} className="n-day"><h2 className="text-body-small n-quiet">{d}</h2>
              <ul className="n-list">{items.map((t) => <Line key={t.id} lead={txMark(t)} title={t.short || t.name} sub={t.status === 'Completed' ? t.type || t.category : `${t.type || t.category} · ${t.status}`} value={signed(t.amount)} valueTone={t.amount > 0 ? 'in' : undefined} onPress={() => app.open('n-tx', { id: t.id })} />)}</ul>
            </section>
          ))}
          {list.length > shown && <Button size="m" variant="outlined" tone="secondary" onPress={() => setShown(shown + 20)}>Show more</Button>}
        </>
      )}
      <Sheet isOpen={sheet} onClose={() => setSheet(false)} title="Filters" footer={<><Button size="l" onPress={() => setSheet(false)}>Show {list.length} payments</Button>{extra.length > 0 && <Button size="l" variant="outlined" tone="secondary" onPress={clear}>Clear filters</Button>}</>}>
        <div className="c-filter"><h3 className="text-body-strong-medium">Account</h3><Switcher label="Account" items={[['all', 'All'], ['operating', 'Operating'], ['reserve', 'Reserve']]} value={acct} onChange={setAcct} /></div>
        <div className="c-filter"><h3 className="text-body-strong-medium">When</h3><Switcher label="When" items={WHEN} value={when} onChange={setWhen} /></div>
        <div className="n-switches"><Switch isSelected={pending} onChange={setPending} description="Pending, processing or declined">Only not finished</Switch></div>
      </Sheet>
      {three && (
        <Sheet isOpen={more} onClose={() => setMore(false)} title="More">
          <ul className="n-list">
            <Line lead={<Avatar icon="chart-line-up" />} title={state.month.label} sub="Money in, money out and where it went" chevron onPress={() => { setMore(false); app.open('n-month'); }} />
            <Line lead={<Avatar icon="tag" />} title="Expenses" sub="What you paid from your own pocket" chevron onPress={() => { setMore(false); app.go('#/expenses'); }} />
          </ul>
        </Sheet>
      )}
    </Page>
  );
}

// ───────────────────────────────────────────── Payments: people and businesses

export function CPay() {
  const app = useApp();
  const { state } = app;
  const [view, setView] = useState(app.preset.view || 'people');
  const [q, setQ] = useState('');
  const has = (n) => !q || n.toLowerCase().includes(q.toLowerCase());
  const people = [...PEOPLE.map((p) => p.full), ...NEW_PEOPLE].filter(has);
  const biz = bizOf(state).filter((b) => has(b.name));
  const open = openInvoices(state);
  const due = billsDue(state);
  const lateIn = open.filter((i) => i.status === 'overdue').length;
  const lateOut = due.filter((b) => b.tone === 'red').length;
  const tile = (to, label, value, count, late, one) => (
    <AriaLink href={to} className={cls('c-tile')}>
      <span className="c-month-head"><span className="text-body-small n-quiet">{label}</span><Icon name="chevron-right" size={16} className="n-line-chevron" /></span><Money value={value} className="c-tile-value" />
      <span className={cx('text-body-small', late ? 'n-danger' : 'n-quiet')}>{late ? `${late} late` : `${count} ${one}${count === 1 ? '' : 's'}`}</span>
    </AriaLink>
  );
  const last = (name) => { const x = threadOf(state, name).at(-1); return x ? `${x.kind === 'request' ? 'You asked for' : x.dir === 'out' ? 'You sent' : 'You got'} ${fmt(x.amount)} · ${x.day}` : 'No payments yet'; };
  const bizLine = (b) => <Line key={b.name} lead={<Avatar name={b.name} square />} title={b.name} sub={[b.open.length && `${b.open.length} unpaid invoice${b.open.length > 1 ? 's' : ''}`, b.bills.length && `${b.bills.length} bill${b.bills.length > 1 ? 's' : ''} to pay`].filter(Boolean).join(' · ') || 'Nothing open'} note={b.late + b.lateBills ? 'Late' : undefined} noteTone="danger" href={href(b.name)} />;
  // /ios-13/: one screen, no switch. People are faces in a row, businesses a list with their two numbers above it.
  if (lean) return (
    <Page title="Payments" actions={<IconBtn icon="plus" label="Someone new" className="n-round" onPress={() => app.open('c-new', { kind: 'person' })} />}>
      <label className="n-search"><Icon name="search" size={20} /><input aria-label="Search people and businesses" placeholder="Name" value={q} onChange={(e) => { setQ(e.target.value); }} /></label>
      {q ? (
        people.length + biz.length ? (
          <ul className="n-list">{people.map((n) => <Line key={n} lead={<Avatar name={n} />} title={n} sub={last(n)} href={href(n)} />)}{biz.map(bizLine)}</ul>
        ) : <div className="n-empty"><Avatar icon="search" size="l" /><h2 className="text-body-strong-large">No one by that name</h2><Button size="m" variant="outlined" tone="secondary" onPress={() => app.open('c-new', { kind: 'person', name: q.trim() })}>Add “{q.trim()}”</Button></div>
      ) : (
        <>
          <section className="n-day" aria-label="People">
            <h2 className="text-body-small n-quiet">People</h2>
            <ul className="c-faces">
              {people.map((n) => <li key={n}><AriaLink href={href(n)} aria-label={n} className={cls('c-face')}><Avatar name={n} size="l" /><span className="text-body-small">{n.split(' ')[0]}</span></AriaLink></li>)}
              <li><AriaButton onPress={() => app.open('c-new', { kind: 'person' })} aria-label="New person" className={cls('c-face c-face--new')}><Avatar icon="plus" size="l" /><span className="text-body-small">New</span></AriaButton></li>
            </ul>
          </section>
          <section className="n-day c-biz" aria-label="Businesses">
            <h2 className="text-body-small n-quiet">Businesses</h2>
            {(open.length > 0 || due.length > 0) && (
              <nav className="c-tiles" aria-label="Invoices and bills">
                {open.length > 0 && tile('#/clients', 'Get paid', open.reduce((sum, i) => sum + invTotal(i), 0), open.length, lateIn, 'invoice')}
                {due.length > 0 && tile('#/bills', 'Bills', due.reduce((sum, x) => sum + x.amount, 0), due.length, lateOut, 'bill')}
              </nav>
            )}
            <ul className="n-list">{biz.map(bizLine)}</ul>
          </section>
        </>
      )}
    </Page>
  );
  return (
    <Page title="Payments" actions={<IconBtn icon="plus" label="Someone new" className="n-round" onPress={() => app.open('c-new', { kind: view === 'people' ? 'person' : 'business' })} />}>
      {three && !q && (open.length > 0 || due.length > 0) && (
        <nav className="c-tiles" aria-label="Invoices and bills">
          {open.length > 0 && tile('#/clients', 'Owed to you', open.reduce((s, i) => s + invTotal(i), 0), open.length, lateIn, 'invoice')}
          {due.length > 0 && tile('#/bills', 'To pay', due.reduce((s, b) => s + b.amount, 0), due.length, lateOut, 'bill')}
        </nav>
      )}
      <label className="n-search"><Icon name="search" size={20} /><input aria-label="Search people and businesses" placeholder="Name" value={q} onChange={(e) => { setQ(e.target.value); }} /></label>
      <Switcher label="Show" items={[['people', 'People'], ['business', 'Businesses']]} value={view} onChange={setView} />
      {view === 'people' ? (
        people.length ? <ul className="n-list">{people.map((n) => <Line key={n} lead={<Avatar name={n} />} title={n} sub={last(n)} href={href(n)} />)}</ul>
          : <div className="n-empty"><Avatar icon="search" size="l" /><h2 className="text-body-strong-large">No one by that name</h2><Button size="m" variant="outlined" tone="secondary" onPress={() => app.open('c-new', { kind: 'person', name: q.trim() })}>Add “{q.trim()}”</Button></div>
      ) : (
        biz.length ? <ul className="n-list">{biz.map((b) => <Line key={b.name} lead={<Avatar name={b.name} square />} title={b.name} sub={[b.open.length && `${b.open.length} unpaid invoice${b.open.length > 1 ? 's' : ''}`, b.bills.length && `${b.bills.length} bill${b.bills.length > 1 ? 's' : ''} to pay`].filter(Boolean).join(' · ') || 'Nothing open'} note={b.late + b.lateBills ? 'Late' : undefined} noteTone="danger" href={href(b.name)} />)}</ul>
          : <div className="n-empty"><Avatar icon="search" size="l" /><h2 className="text-body-strong-large">No business by that name</h2><Button size="m" variant="outlined" tone="secondary" onPress={() => app.open('c-new', { kind: 'business', name: q.trim() })}>Add “{q.trim()}”</Button></div>
      )}
    </Page>
  );
}

/** From Home: who is it? People first, then the businesses with something open. */
export function WhoSheet({ isOpen, onClose, mode = 'send' }) {
  const app = useApp();
  const [q, setQ] = useState('');
  const has = (n) => !q || n.toLowerCase().includes(q.toLowerCase());
  const people = [...PEOPLE.map((p) => p.full), ...NEW_PEOPLE].filter(has);
  const biz = bizOf(app.state).filter((b) => has(b.name)).sort((x, y) => (mode === 'send' ? y.toPay - x.toPay : y.owed - x.owed)).slice(0, q ? 8 : 4); // who you are most likely to pay, or to invoice
  const go = (n) => { onClose(); app.go(href(n, person(n) ? mode : mode === 'send' ? 'pay' : 'invoice')); };
  return (
    <Sheet isOpen={isOpen} onClose={onClose} title={mode === 'send' ? 'Send to' : 'Request from'} tall>
      <label className="n-search"><Icon name="search" size={20} /><input aria-label="Name" placeholder="Name" value={q} onChange={(e) => setQ(e.target.value)} /></label>
      {people.length > 0 && <section className="n-day"><h3 className="text-body-small n-quiet">People</h3><ul className="n-list">{people.map((n) => <Line key={n} lead={<Avatar name={n} />} title={n} sub="Lighthouse account" onPress={() => go(n)} />)}</ul></section>}
      {biz.length > 0 && <section className="n-day"><h3 className="text-body-small n-quiet">Businesses</h3><ul className="n-list">{biz.map((b) => <Line key={b.name} lead={<Avatar name={b.name} square />} title={b.name} sub={mode === 'send' ? (b.bills.length ? `${b.bills.length} to pay` : 'Business') : b.open.length ? `${b.open.length} unpaid` : 'Business'} onPress={() => go(b.name)} />)}</ul></section>}
      {q.trim().length > 1 && !people.length && !biz.length && <ul className="n-list"><Line lead={<Avatar icon="plus" />} title={`A new person, “${q.trim()}”`} sub="Has a Lighthouse account" onPress={() => { NEW_PEOPLE.add(q.trim()); go(q.trim()); }} /><Line lead={<Avatar icon="plus" square />} title={`A new business, “${q.trim()}”`} sub="A company you pay or invoice" onPress={() => { NEW_BIZ.add(q.trim()); go(q.trim()); }} /></ul>}
    </Sheet>
  );
}

export function NewSheet({ isOpen, onClose, kind: kind0 = 'person', name: name0 = '' }) {
  const app = useApp();
  const [kind, setKind] = useState(kind0);
  const [name, setName] = useState(name0);
  const [address, setAddress] = useState('');
  const ok = name.trim().length > 1 && (kind === 'person' || address.trim().length > 5);
  const add = () => { (kind === 'person' ? NEW_PEOPLE : NEW_BIZ).add(name.trim()); onClose(); app.go(href(name.trim())); };
  return (
    <Sheet isOpen={isOpen} onClose={onClose} title="Someone new" footer={<Button size="l" isDisabled={!ok} onPress={add}>Add</Button>}>
      <Switcher label="Kind" items={[['person', 'A person'], ['business', 'A business']]} value={kind} onChange={setKind} />
      <label className="n-field"><span className="text-body-small n-quiet">{kind === 'person' ? 'Name or @tag' : 'Company name'}</span><input className="text-body-large" autoFocus value={name} onChange={(e) => setName(e.target.value)} /></label>
      {kind === 'business' && <label className="n-field"><span className="text-body-small n-quiet">USDC wallet address</span><input className="text-body-large" placeholder="0x…" value={address} onChange={(e) => setAddress(e.target.value)} /></label>}
      <p className="text-body-small n-quiet">{kind === 'person' ? 'People get money in a chat, in about a minute.' : 'Businesses get payments with a reference, so their books match yours.'}</p>
    </Sheet>
  );
}

/** How much, from the bottom. To a person: Face ID and it is gone. To a business: a reference, then the details to check. */
function AmountSheet({ isOpen, onClose, mode, who, business, bill, onDone }) {
  const app = useApp();
  const { state } = app;
  const send = mode === 'send';
  const [text, setText] = useState(bill ? String(bill.amount) : '');
  const [note, setNote] = useState(bill?.invoice || '');
  const [from, setFrom] = useState('operating');
  const [check, setCheck] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (isOpen) { setText(bill ? String(bill.amount) : ''); setNote(bill?.invoice || ''); setCheck(false); } }, [isOpen, bill?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const acc = state.accounts.find((a) => a.id === from);
  const available = from === 'operating' ? acc.available : acc.balance;
  const value = amountOf(text);
  const over = send && value > available;
  const needsRef = business && send && !note.trim();
  const confirm = async () => {
    setBusy(true);
    if (send && !(await app.faceId())) { setBusy(false); return; }
    setBusy(false);
    onDone({ value, note: note.trim(), from });
    onClose();
  };
  const label = `${send ? (business ? 'Pay' : 'Send') : 'Request'} ${value ? `${fmt(value)} USDC` : ''}`.trim();
  return (
    <Sheet isOpen={isOpen} onClose={onClose} title={check ? 'Check the details' : `${send ? (business ? 'Pay' : 'Send to') : 'Request from'} ${who}`} tall
      footer={check ? <><Button size="l" isPending={busy} onPress={confirm}>{label}</Button><Button size="l" variant="outlined" tone="secondary" onPress={() => setCheck(false)}>Change</Button></>
        : <Button size="l" isPending={busy} isDisabled={!value || over || needsRef} onPress={business && send ? () => setCheck(true) : confirm}>{business && send ? 'Continue' : label}</Button>}>
      {check ? (
        <>
          <div className="n-hero"><Avatar name={who} size="l" square /><Money value={value} className="n-hero-value" /><span className="text-body-medium">to {who}</span></div>
          <Facts items={[['Reference', note], ['From', `${acc.name} ••${acc.last4}`], ['Arrives', 'In about a minute'], ['Fee', 'No fee']]} />
          <p className="text-body-small n-quiet">A payment to a business can’t be pulled back. Check the name and the reference.</p>
        </>
      ) : (
        <div className="n-amount">
          <Typed text={text} isInvalid={over} />
          <p className={cx('text-body-small', over ? 'n-danger' : 'n-quiet')} role={over ? 'alert' : undefined}>{over ? `You have ${fmt(available)} USDC in ${acc.name}` : send ? (fresh ? `${fmt(available)} USDC available in ${acc.name}` : `${fmt(available)} USDC in ${acc.name}`) : business ? 'They get an invoice' : 'They get a request in the chat'}</p>
          {send && <AriaButton onPress={() => setFrom(from === 'operating' ? 'reserve' : 'operating')} aria-label={`From ${acc.name}. Change`} className={cls('n-chip text-label-medium')}>From {acc.name}<Icon name="switch-horizontal" size={16} /></AriaButton>}
          <label className="n-field c-ref"><span className="text-body-small n-quiet">{business ? 'Reference' : 'Note, if you like'}</span><input className="text-body-large" aria-label={business ? 'Reference' : 'Note'} placeholder={business ? 'Invoice number or what it’s for' : 'Dinner, rent, thanks…'} value={note} onChange={(e) => setNote(e.target.value)} /></label>
          {!business && !bill && <QuickAmounts onPick={setText} />}
          <Keypad value={text} onChange={setText} />
        </div>
      )}
    </Sheet>
  );
}

function ThreadBar({ name, sub, square }) {
  const app = useApp();
  return <header className="c-bar"><IconBtn icon="chevron-left" label="Back" className="n-round" onPress={app.back} /><div className="c-bar-who"><h1 className="text-body-strong-large">{name}</h1><span className="text-body-small n-quiet">{sub}</span></div><Avatar name={name} square={square} /></header>;
}

/** A person: a chat. */
export function CThread({ name: raw = '', action }) {
  const app = useApp();
  const { state, dispatch } = app;
  const name = decodeURIComponent(raw) || PEOPLE[0].full;
  const [mode, setMode] = useState(action === 'send' || action === 'request' ? action : null);
  const [, bump] = useState(0);
  const end = useRef(null);
  const items = threadOf(state, name);
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [items.length]);
  const done = ({ value, note, from }) => {
    if (mode === 'send') dispatch({ type: 'send', from, to: name, value, note });
    else { REQUESTS.set(name, [...(REQUESTS.get(name) || []), { id: `r${Date.now()}`, kind: 'request', dir: 'out', amount: value, note, day: 'Today', time: 'Now' }]); bump((n) => n + 1); }
  };
  const cancel = (id) => { REQUESTS.set(name, REQUESTS.get(name).filter((r) => r.id !== id)); bump((n) => n + 1); toast('Request cancelled'); };
  let day = null;
  return (
    <div className="m-screen n-page c-thread">
      <ThreadBar name={name} sub="Lighthouse account" />
      <div className="m-scroll c-chat" id="main" tabIndex={0} role="log" aria-label={`Payments with ${name}`}>
        {!items.length && <div className="n-empty"><Avatar name={name} size="xl" /><p className="text-body-medium n-quiet">{say(`Nothing between you and ${name.split(' ')[0]} yet. Send or ask for money below.`, `Nothing between you two yet. Break the ice 👇`)}</p></div>}
        {items.map((x) => {
          const head = x.day !== day; day = x.day;
          return (
            <React.Fragment key={x.id}>
              {head && <p className="c-chat-day text-body-small n-quiet">{x.day}</p>}
              <div className={cx('c-bubble', x.dir === 'out' ? 'is-out' : 'is-in', x.kind === 'request' && 'is-ask', x.time === 'Now' && 'motion-enter-pop is-new')}>
                <span className="text-body-small c-bubble-label">{x.kind === 'request' ? 'You asked for' : x.dir === 'out' ? 'You sent' : 'You got'}</span>
                <Money value={x.amount} className="c-bubble-value" />
                {x.note && <span className="text-body-medium">{x.note}</span>}
                <span className="text-body-small c-bubble-label">{x.kind === 'request' ? 'Waiting · ' : ''}{x.time}</span>
                {x.kind === 'request' && <AriaButton onPress={() => cancel(x.id)} className={cls('n-chip text-label-medium')}>Cancel</AriaButton>}
              </div>
              {x.kind !== 'request' && <Reaction id={x.id} out={x.dir === 'out'} />}
            </React.Fragment>
          );
        })}
        <span ref={end} />
      </div>
      <div className="c-compose"><Button size="l" variant="outlined" tone="secondary" onPress={() => setMode('request')}>Request</Button><Button size="l" onPress={() => setMode('send')}>Send</Button></div>
      <AmountSheet isOpen={!!mode} onClose={() => setMode(null)} mode={mode || 'send'} who={name} onDone={done} />
    </div>
  );
}

/** A business: a ledger of documents. */
export function CBiz({ name: raw = '', action }) {
  const app = useApp();
  const { state, dispatch } = app;
  const name = decodeURIComponent(raw) || 'Northwind Ltd';
  const b = bizOf(state).find((x) => x.name === name) || { name, owed: 0, open: [], late: 0, bills: [], toPay: 0, lateBills: 0 };
  const [pay, setPay] = useState(action === 'pay' ? { bill: b.bills[0] } : null);
  const paid = [...state.bills.filter((x) => x.vendor === name && x.group === 'paid').map((x) => ({ id: x.id, title: `Bill ${x.invoice || ''}`.trim(), sub: `You paid · ${x.paidOn || x.due}`, value: -x.amount })),
    ...state.invoices.filter((i) => i.customer === name && i.status === 'paid').map((i) => ({ id: i.id, title: `Invoice ${i.id}`, sub: 'They paid', value: invTotal(i) })),
    ...state.transactions.filter((t) => t.name === name).map((t) => ({ id: t.id, title: t.category === 'Transfer' ? 'Payment' : t.category, sub: `You paid · ${t.date}`, value: t.amount }))];
  useEffect(() => { if (action === 'invoice') app.open('n-invoice-new', { to: name }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const done = ({ value, note, from }) => {
    if (pay?.bill && value === pay.bill.amount) dispatch({ type: 'bill-pay', id: pay.bill.id });
    else dispatch({ type: 'send', from, to: name, value, note });
    toast(`${fmt(value)} USDC paid to ${name}`, 'success');
  };
  const nothing = !b.bills.length && !b.open.length && !paid.length;
  return (
    <div className="m-screen n-page c-thread">
      <ThreadBar name={name} sub="Business" square />
      <div className="m-scroll" id="main" tabIndex={0} role="region" aria-label={name}>
        {(b.owed > 0 || b.toPay > 0) && (
          <div className="c-tiles">
            {b.owed > 0 && <div className="c-tile"><span className="text-body-small n-quiet">Owes you</span><Money value={b.owed} className="c-tile-value" /><span className={cx('text-body-small', b.late ? 'n-danger' : 'n-quiet')}>{b.late ? `${b.late} late` : `${b.open.length} invoice${b.open.length === 1 ? '' : 's'}`}</span></div>}
            {b.toPay > 0 && <div className="c-tile"><span className="text-body-small n-quiet">You owe</span><Money value={b.toPay} className="c-tile-value" /><span className={cx('text-body-small', b.lateBills ? 'n-danger' : 'n-quiet')}>{b.lateBills ? `${b.lateBills} late` : `${b.bills.length} bill${b.bills.length === 1 ? '' : 's'}`}</span></div>}
          </div>
        )}
        {nothing && <div className="n-empty"><Avatar name={name} size="xl" square /><p className="text-body-medium n-quiet">No bills, invoices or payments with {name} yet.</p></div>}
        {b.bills.length > 0 && <section className="n-day"><h2 className="text-body-small n-quiet">Bills to pay</h2><ul className="n-list">{b.bills.map((x) => <Line key={x.id} lead={<Avatar icon="receipt" square />} title={x.invoice || 'Bill'} sub={x.status} value={fmt(x.amount)} note={x.tone === 'red' ? 'Late' : undefined} noteTone="danger" onPress={() => setPay({ bill: x })} />)}</ul></section>}
        {b.open.length > 0 && <section className="n-day"><h2 className="text-body-small n-quiet">Invoices you sent</h2><ul className="n-list">{b.open.map((i) => <Line key={i.id} lead={<Avatar icon="file" square />} title={i.id} sub={`Due ${i.due}`} value={fmt(invTotal(i))} note={i.status === 'overdue' ? 'Late' : undefined} noteTone="danger" onPress={() => app.open('n-invoice', { id: i.id })} />)}</ul></section>}
        {paid.length > 0 && <More label={`Settled (${paid.length})`} open={!b.bills.length && !b.open.length}><ul className="n-list">{paid.map((x) => <Line key={x.id} lead={<Avatar icon="check" square />} title={x.title} sub={x.sub} value={signed(x.value)} valueTone={x.value > 0 ? 'in' : undefined} />)}</ul></More>}
      </div>
      <div className="c-compose"><Button size="l" variant="outlined" tone="secondary" onPress={() => app.open('n-invoice-new', { to: name })}>Invoice</Button><Button size="l" onPress={() => setPay({})}>Pay</Button></div>
      <AmountSheet isOpen={!!pay} onClose={() => setPay(null)} mode="send" who={name} business bill={pay?.bill} onDone={done} />
    </div>
  );
}

/** The old send flow is not in this version: whoever asks for it lands in the right thread. */
function PayRedirect({ onClose, mode = 'send', to }) {
  const app = useApp();
  useEffect(() => { onClose(); if (to) app.go(href(to, person(to) ? mode : mode === 'send' ? 'pay' : 'invoice')); else app.open('c-who', { mode }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

export const CHAT_TABS = [['home', 'Home', 'home'], ['activity', 'Activity', 'receipt'], ['pay', 'Payments', 'transfer'], ['cards', 'Cards', 'credit-card'], ['paper', 'Paperwork', 'file']];
export const THREE_TABS = [['home', 'Home', 'home'], ['pay', 'Payments', 'transfer'], ['cards', 'Cards', 'credit-card']];
/** The tab a screen belongs to, with three tabs. */
export const THREE_TAB_OF = { home: 'home', search: 'home', activity: 'home', expenses: 'home', pay: 'pay', paper: 'pay', clients: 'pay', bills: 'pay', cards: 'cards' };
export const CHAT_OVERLAYS = { 'c-who': WhoSheet, 'c-new': NewSheet, 'n-pay': PayRedirect };
// For the search screen of /ios-14/ (NextFresh.jsx).
export { bizOf, href as linkTo, NEW_PEOPLE, threadOf };
