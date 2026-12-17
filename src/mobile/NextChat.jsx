import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Button as AriaButton, Link as AriaLink } from 'react-aria-components';
import { Button, cx } from '../serenity/Button.jsx';
import { Switch, CardThumb } from '../serenity/Data.jsx';
import { toast } from '../serenity/Overlays.jsx';
import { Icon } from '../icons.jsx';
import { total } from '../data.js';
import { fmt, signed } from '../format.js';
import { useApp, Sheet, Keypad, Typed, amountOf, Money, IconBtn, focusRing } from './kit.jsx';
import { PEOPLE, invTotal } from './Money.jsx';
import { bank } from './NextBank.jsx';
import { Avatar, Line, Act, Switcher, More, Facts, Page, cls, txMark, dayOf, clientsOf, billsDue, openInvoices } from './Next.jsx';

// The new iOS app, second take (Dec 17, 2026): less on every screen, and paying as a conversation.
// - Four tabs: Home, Activity, Payments, Cards. Home holds only the balance, four actions and two numbers that may need
//   the owner (owed to you, to pay). What moved has its own tab, with filters.
// - Payments is a list of who the owner deals with, in two kinds that never mix:
//   · People (round marks): a chat. Money goes back and forth as bubbles; Send and Request sit at the bottom; Face ID and
//     it is gone, no review screen. After Revolut's chat.
//   · Businesses (square marks): a ledger. Bills and invoices as documents, Pay and Invoice at the bottom; paying asks
//     for a reference and shows the details to check before Face ID.

const person = (name) => PEOPLE.some((p) => p.full === name) || NEW_PEOPLE.has(name);
const NEW_PEOPLE = new Set();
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

const SEEN = new Set(); // money that arrived and was looked at in this visit

/** One card, never more: what matters most right now. A transfer on its way, money that just arrived, then a task, a late
    bill, a late invoice; when nothing waits, the month so far. A scenario can ask for one kind (preset.now). */
function Now() {
  const app = useApp();
  const { state } = app;
  const [, bump] = useState(0);
  const want = app.preset.now;
  const is = (kind, ok) => (want ? want === kind : ok);
  const today = state.transactions[0] && dayOf(state.transactions[0]);
  const arrived = state.transactions.find((t) => t.amount > 0 && dayOf(t) === today && t.type !== 'Reward' && !SEEN.has(t.id));
  const tasks = state.tasks.filter((t) => t.status === 'To do');
  const bill = billsDue(state).find((b) => b.tone === 'red');
  const late = openInvoices(state).find((i) => i.status === 'overdue');
  const card = (label, title, sub, onPress, icon, tone) => (
    <AriaButton onPress={onPress} className={cls('c-now')}>
      <Avatar icon={icon} tone={tone} />
      <span className="n-line-text"><span className="text-body-small n-quiet">{label}</span><span className="text-body-strong-medium">{title}</span><span className="text-body-small n-quiet">{sub}</span></span>
      <Icon name="chevron-right" size={16} className="n-line-chevron" />
    </AriaButton>
  );
  if (is('transfer', bank.pending) && bank.pending) return card('On its way', 'Bank transfer on its way', <><span className="num">{fmt(bank.pending.aed)}</span> AED · {bank.pending.stage === 'wait' ? 'waiting for the bank' : 'changing to USDC'}</>, () => app.open('n-bank'), 'bank');
  if (is('arrived', arrived) && arrived) return card('Just arrived', <><span className="num">{signed(arrived.amount)}</span> {/^Payment from /.test(arrived.name) ? `from ${arrived.name.replace('Payment from ', '')}` : arrived.name}</>, `${arrived.date === 'Just now' ? 'Just now' : `Today, ${arrived.date.split(' ')[0]}`} · in Operating`, () => { SEEN.add(arrived.id); bump((n) => n + 1); app.open('n-tx', { id: arrived.id }); }, 'arrow-down-left', 'in');
  if (is('task', tasks.length) && tasks.length) return card(`Needs you · ${tasks.length} to do`, tasks[0].title, tasks[0].meta, () => app.open('n-needs'), tasks[0].icon || 'file');
  if (is('bill', bill) && bill) return card('Late bill', <>{bill.vendor} · <span className="num">{fmt(bill.amount)}</span></>, bill.status, () => app.open('n-bill', { id: bill.id }), 'receipt');
  if (is('late', late) && late) return card('Late invoice', `${late.customer} owes ${fmt(invTotal(late))}`, `${late.id} · was due ${late.due}`, () => app.open('n-invoice', { id: late.id }), 'file');
  const { moneyIn, moneyOut, label } = state.month;
  const max = Math.max(moneyIn, moneyOut, 1);
  return (
    <AriaButton onPress={() => app.open('n-month')} className={cls('c-now c-now--month')}>
      <span className="c-now-head"><span className="text-body-small n-quiet">{label}</span><Icon name="chevron-right" size={16} className="n-line-chevron" /></span>
      {[['In', moneyIn], ['Out', moneyOut]].map(([name, value]) => <span key={name} className="c-now-bar"><span className="text-body-small n-quiet">{name}</span><span className="n-meter" aria-hidden="true"><span style={{ width: `${(value / max) * 100}%` }} /></span><span className="text-body-strong-medium num">{fmt(value)}</span></span>)}
    </AriaButton>
  );
}

export function CHome() {
  const app = useApp();
  const { state } = app;
  const load = app.preset.load;
  const empty = load === 'empty' || load === 'error';
  const [acct, setAcct] = useState('all');
  const [pick, setPick] = useState(false);
  const [menu, setMenu] = useState(false);
  const account = state.accounts.find((a) => a.id === acct);
  const operating = state.accounts.find((a) => a.id === 'operating');
  const card = state.cards.find((c) => c.id === 'c3') || state.cards.find((c) => c.listed !== false);
  const open = openInvoices(state);
  const due = billsDue(state);
  const lateIn = open.filter((i) => i.status === 'overdue').length;
  const lateOut = due.filter((b) => b.tone === 'red').length;
  return (
    <div className="m-screen n-page n-home">
      <div className="m-scroll" id="main" tabIndex={0} role="region" aria-label="Home">
        <div className="n-top">
          <AriaButton aria-label="Your profile" onPress={() => app.open('n-profile')} className={cls('n-me')}><Avatar name={`${state.settings.first} ${state.settings.last}`} /></AriaButton>
        </div>
        <section className="n-balance c-balance" aria-label="Balance">
          <AriaButton onPress={() => setPick(true)} className={cls('n-pick text-body-medium')}>{account ? account.name : 'All accounts'} · USDC<Icon name="chevron-down" size={16} /></AriaButton>
          <h1 className="n-balance-value">{load === 'loading' ? '…' : <Money value={empty ? 0 : account ? account.balance : total(state)} />}</h1>
          <span className="text-body-small n-quiet">{load === 'error' ? 'We couldn’t load your money. It is safe.' : empty ? 'Add money to start' : acct === 'reserve' ? 'Set aside' : <><span className="num">{fmt(operating.available)}</span> ready to spend</>}</span>
        </section>
        <div className="n-acts">
          <Act icon="arrow-up-right" label="Send" primary isDisabled={empty} onPress={() => app.open('c-who', { mode: 'send' })} />
          <Act icon="arrow-down-left" label="Request" onPress={() => app.open('c-who', { mode: 'request' })} />
          <Act icon="plus" label="Add" onPress={() => app.open('n-add')} />
          <Act icon="more" label="More" onPress={() => setMenu(true)} />
        </div>
        {load === 'error' ? <Button size="m" variant="outlined" tone="secondary" onPress={() => toast('Trying again')}>Try again</Button> : !empty && load !== 'loading' && (
          <div className="c-below">
            <Now />
            {app.preset.tiles && <div className="c-tiles">
              <AriaLink href="#/clients" className={cls('c-tile')}><span className="text-body-small n-quiet">Owed to you</span><Money value={open.reduce((s, i) => s + invTotal(i), 0)} className="c-tile-value" /><span className={cx('text-body-small', lateIn ? 'n-danger' : 'n-quiet')}>{lateIn ? `${lateIn} late` : `${open.length} invoice${open.length === 1 ? '' : 's'}`}</span></AriaLink>
              <AriaLink href="#/bills" className={cls('c-tile')}><span className="text-body-small n-quiet">To pay</span><Money value={due.reduce((s, b) => s + b.amount, 0)} className="c-tile-value" /><span className={cx('text-body-small', lateOut ? 'n-danger' : 'n-quiet')}>{lateOut ? `${lateOut} late` : `${due.length} bill${due.length === 1 ? '' : 's'}`}</span></AriaLink>
            </div>}
            {card && (
              <AriaLink href="#/cards" className={cls('c-card c-card--limit')}>
                <span className="c-card-top"><CardThumb design={card.design} frozen={card.frozen} /><span className="text-body-strong-medium">{card.name} ••{card.last4}</span><Icon name="chevron-right" size={16} className="n-line-chevron" /></span>
                <span className="c-card-nums"><span className="text-body-medium"><strong className="num">{fmt(card.balance)}</strong> {card.frozen ? 'left · frozen' : 'left to spend'}</span><span className="text-body-small n-quiet">of <span className="num">{fmt(card.limit)}</span> this month</span></span>
                <span className="n-meter" aria-hidden="true"><span style={{ width: `${Math.min(100, (card.spent / card.limit) * 100)}%` }} /></span>
              </AriaLink>
            )}
          </div>
        )}
      </div>
      <Sheet isOpen={pick} onClose={() => setPick(false)} title="Show the balance of">
        <ul className="n-list">
          {[['all', 'All accounts', total(state)], ...state.accounts.map((a) => [a.id, a.name, a.balance])].map(([id, name, value]) => (
            <Line key={id} lead={<Avatar icon={id === 'all' ? 'wallet' : id === 'reserve' ? 'vault' : 'bank'} />} title={name} sub={id === 'all' ? `${state.accounts.length} accounts` : `••${state.accounts.find((a) => a.id === id).last4}`} value={fmt(empty ? 0 : value)} note={id === acct ? 'Showing' : undefined} onPress={() => { setAcct(id); setPick(false); }} />
          ))}
        </ul>
        <Button size="l" variant="outlined" tone="secondary" onPress={() => { setPick(false); app.open('n-move'); }}>Move between accounts</Button>
      </Sheet>
      <Sheet isOpen={menu} onClose={() => setMenu(false)} title="More">
        <ul className="n-list">
          <Line lead={<Avatar icon="transfer" />} title="Move between accounts" sub="Operating and Reserve" chevron onPress={() => { setMenu(false); app.open('n-move'); }} />
          <Line lead={<Avatar icon="arrow-down-left" />} title="Get paid" sub={`${open.length} invoices unpaid`} note={lateIn ? `${lateIn} late` : undefined} noteTone="danger" chevron onPress={() => { setMenu(false); app.go('#/clients'); }} />
          <Line lead={<Avatar icon="receipt" />} title="Bills" sub={`${due.length} to pay`} note={lateOut ? `${lateOut} late` : undefined} noteTone="danger" chevron onPress={() => { setMenu(false); app.go('#/bills'); }} />
          <Line lead={<Avatar icon="chart-line-up" />} title="This month" sub="Money in, money out, where it went" chevron onPress={() => { setMenu(false); app.open('n-month'); }} />
          <Line lead={<Avatar icon="bank" />} title="Add from your bank" sub="A transfer in AED" chevron onPress={() => { setMenu(false); app.open('n-bank'); }} />
          <Line lead={<Avatar icon="tag" />} title="Expenses" sub={`${state.expenses.length} sent in`} chevron onPress={() => { setMenu(false); app.go('#/expenses'); }} />
        </ul>
      </Sheet>
    </div>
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
    <Page title="Activity" actions={<IconBtn icon="filter" label={extra.length ? `Filters, ${extra.length} on` : 'Filters'} badge={extra.length > 0} className="n-round" onPress={() => setSheet(true)} />}>
      <label className="n-search"><Icon name="search" size={20} /><input aria-label="Search activity" placeholder="Name or category" value={q} onChange={(e) => setQ(e.target.value)} /></label>
      <div className="c-chips" role="group" aria-label="Kind">
        {KINDS.map(([id, text]) => <AriaButton key={id} aria-pressed={kind === id} onPress={() => { setKind(id); setShown(12); }} className={(s) => cx('n-chip text-label-medium', kind === id && 'is-on', focusRing(s))}>{text}</AriaButton>)}
      </div>
      {extra.length > 0 && <div className="c-chips" role="group" aria-label="Filters on">{extra.map(([text, off]) => <AriaButton key={text} aria-label={`${text}. Remove`} onPress={off} className={cls('n-chip text-label-medium')}>{text}<Icon name="close" size={16} /></AriaButton>)}</div>}
      {list.length > 0 && narrowed && <p className="c-sum text-body-small n-quiet"><span>{list.length} payments</span>{sum(1) > 0 && <span className="num">in {signed(sum(1))}</span>}{sum(-1) < 0 && <span className="num">out {signed(sum(-1))}</span>}</p>}
      {!list.length ? (
        <div className="n-empty"><Avatar icon={all.length ? 'search' : 'receipt'} size="l" /><h2 className="text-body-strong-large">{all.length ? 'Nothing matches' : 'Nothing moved yet'}</h2><p className="text-body-medium n-quiet">{all.length ? 'Try fewer filters or another word.' : 'Payments show here as they happen.'}</p>{all.length > 0 && <Button size="m" variant="outlined" tone="secondary" onPress={clear}>Clear filters</Button>}</div>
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
  const last = (name) => { const x = threadOf(state, name).at(-1); return x ? `${x.kind === 'request' ? 'You asked for' : x.dir === 'out' ? 'You sent' : 'You got'} ${fmt(x.amount)} · ${x.day}` : 'No payments yet'; };
  return (
    <Page title="Payments" actions={<IconBtn icon="plus" label="Someone new" className="n-round" onPress={() => app.open('c-new', { kind: view === 'people' ? 'person' : 'business' })} />}>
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
          <p className={cx('text-body-small', over ? 'n-danger' : 'n-quiet')} role={over ? 'alert' : undefined}>{over ? `You have ${fmt(available)} USDC in ${acc.name}` : send ? `${fmt(available)} USDC in ${acc.name}` : business ? 'They get an invoice' : 'They get a request in the chat'}</p>
          {send && <AriaButton onPress={() => setFrom(from === 'operating' ? 'reserve' : 'operating')} aria-label={`From ${acc.name}. Change`} className={cls('n-chip text-label-medium')}>From {acc.name}<Icon name="switch-horizontal" size={16} /></AriaButton>}
          <label className="n-field c-ref"><span className="text-body-small n-quiet">{business ? 'Reference' : 'Note, if you like'}</span><input className="text-body-large" aria-label={business ? 'Reference' : 'Note'} placeholder={business ? 'Invoice number or what it’s for' : 'Dinner, rent, thanks…'} value={note} onChange={(e) => setNote(e.target.value)} /></label>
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
        {!items.length && <div className="n-empty"><Avatar name={name} size="xl" /><p className="text-body-medium n-quiet">Nothing between you and {name.split(' ')[0]} yet. Send or ask for money below.</p></div>}
        {items.map((x) => {
          const head = x.day !== day; day = x.day;
          return (
            <React.Fragment key={x.id}>
              {head && <p className="c-chat-day text-body-small n-quiet">{x.day}</p>}
              <div className={cx('c-bubble', x.dir === 'out' ? 'is-out' : 'is-in', x.kind === 'request' && 'is-ask', x.time === 'Now' && 'motion-enter-pop')}>
                <span className="text-body-small c-bubble-label">{x.kind === 'request' ? 'You asked for' : x.dir === 'out' ? 'You sent' : 'You got'}</span>
                <Money value={x.amount} className="c-bubble-value" />
                {x.note && <span className="text-body-medium">{x.note}</span>}
                <span className="text-body-small c-bubble-label">{x.kind === 'request' ? 'Waiting · ' : ''}{x.time}</span>
                {x.kind === 'request' && <AriaButton onPress={() => cancel(x.id)} className={cls('n-chip text-label-medium')}>Cancel</AriaButton>}
              </div>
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

export const CHAT_TABS = [['home', 'Home', 'home'], ['activity', 'Activity', 'receipt'], ['pay', 'Payments', 'transfer'], ['cards', 'Cards', 'credit-card']];
export const CHAT_OVERLAYS = { 'c-who': WhoSheet, 'c-new': NewSheet, 'n-pay': PayRedirect };
