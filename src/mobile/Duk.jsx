import React, { useMemo, useRef, useState, useEffect } from 'react';
import { Button as AriaButton, Link as AriaLink } from 'react-aria-components';
import { Button, cx } from '../serenity/Button.jsx';
import { Switch, PaymentCard } from '../serenity/Data.jsx';
import { toast } from '../serenity/Overlays.jsx';
import { Icon } from '../icons.jsx';
import { total } from '../data.js';
import { fmt, signed } from '../format.js';
import { useApp, Sheet, Money, IconBtn, focusRing } from './kit.jsx';
import { PEOPLE, invTotal } from './Money.jsx';
import { Avatar, Switcher, Facts, Page, cls, txMark, dayOf, billsDue, openInvoices } from './Next.jsx';
import { bizOf, linkTo, NEW_PEOPLE, threadOf } from './NextChat.jsx';

// /ios-15/ (Dec 18, 2026): the iOS app designed again from zero, the way Kevin Dukkon (kevdu.co) draws software.
// What is taken from his work (status board, credit usage, data-viz cards, app center, account search):
// - a quiet grey ground and white cards with a hairline, small radii, no shadows doing the work of structure;
// - a card is a small tool: a title with a count, a body, and a grey foot with what to do next;
// - numbers are the content: a label above, tabular figures, a thin split bar or a row of blocks instead of a chart;
// - state is a dot and a small tinted tag, the same everywhere; filters are tabs with a dot and a count;
// - lists read as tables: a grey row for the day with its sum, then rows.
// Four tabs: Overview, Activity, Payments, Cards. The flows under them (send, request, add, move, bills, invoices,
// tasks, profile) are the ones of the earlier takes, in this skin.
// Figma: page "👷 Design: iOS app after Kevin Dukkon".

export const DUK_TABS = [['home', 'Overview', 'home'], ['activity', 'Activity', 'receipt'], ['pay', 'Payments', 'transfer'], ['cards', 'Cards', 'credit-card']];
export const DUK_TAB_OF = { home: 'home', search: 'home', activity: 'activity', expenses: 'activity', pay: 'pay', paper: 'pay', clients: 'pay', bills: 'pay', chat: 'pay', biz: 'pay', cards: 'cards' };

const share = (part, whole) => (whole ? Math.round((part / whole) * 100) : 0);
const timeOf = (t) => (/^\d/.test(t.date) ? t.date.split(' ')[0] : 'Today');
const TONE = { Pending: 'amber', Processing: 'amber', Declined: 'red', Failed: 'red', Late: 'red', Due: 'amber' };

/** A small tinted tag: the one way a state is shown. */
export function Tag({ tone = 'neutral', children }) {
  return <span className={cx('d-tag text-caption-strong-xsmall', `is-${tone}`)}>{children}</span>;
}

/** A card as a small tool: a title with a count, a body, a grey foot. */
function Widget({ title, count, action, foot, children, label, className }) {
  return (
    <section className={cx('d-card', className)} aria-label={label || title}>
      {title && <header className="d-card-head"><h2 className="text-body-strong-medium">{title}</h2>{count != null && <span className="d-count text-caption-strong-xsmall num">{count}</span>}<span className="d-fill" />{action}</header>}
      {children}
      {foot && <footer className="d-card-foot">{foot}</footer>}
    </section>
  );
}

/** A row of a card: a mark, two lines, and what it is worth or its state. */
function Row({ lead, title, sub, value, valueTone, tag, tagTone, chevron, onPress, href }) {
  const inner = (
    <>
      {lead}
      <span className="d-row-text"><span className="d-row-title text-body-strong-medium">{title}</span>{sub && <span className="d-row-sub text-body-small">{sub}</span>}</span>
      {(value || tag) && <span className="d-row-end">{value && <span className={cx('text-body-strong-medium num', valueTone && `is-${valueTone}`)}>{value}</span>}{tag && <Tag tone={tagTone}>{tag}</Tag>}</span>}
      {chevron && <Icon name="chevron-right" size={16} className="d-row-chevron" />}
    </>
  );
  if (href) return <li><AriaLink href={href} className={cls('d-row')}>{inner}</AriaLink></li>;
  if (onPress) return <li><AriaButton onPress={onPress} className={cls('d-row')}>{inner}</AriaButton></li>;
  return <li><div className="d-row">{inner}</div></li>;
}
const txRow = (app, t, withDay) => <Row key={t.id} lead={txMark(t)} title={t.short || t.name} sub={`${t.type || t.category} · ${withDay ? dayOf(t) : timeOf(t)}`} value={signed(t.amount)} valueTone={t.status === 'Declined' ? 'off' : t.amount > 0 ? 'in' : undefined} tag={t.status !== 'Completed' ? t.status : undefined} tagTone={TONE[t.status]} onPress={() => app.open('n-tx', { id: t.id })} />;

/** A thin bar split by share, with one colour per part. */
function Split({ parts, label }) {
  return <div className="d-split" role="img" aria-label={label}>{parts.map(([id, value]) => <span key={id} className={`is-${id}`} style={{ flexGrow: Math.max(value, 0.0001) }} />)}</div>;
}
/** A row of equal blocks, some filled: how much of a limit is used, or how many of a set are late. */
function Blocks({ of, on, tone, label }) {
  return <div className="d-blocks" role="img" aria-label={label}>{Array.from({ length: of }, (_, i) => <span key={i} className={i < on ? cx('is-on', tone && `is-${tone}`) : undefined} />)}</div>;
}

// ───────────────────────────────────────────── Overview

export function DHome() {
  const app = useApp();
  const { state } = app;
  const load = app.preset.load;
  const empty = load === 'empty' || load === 'error';
  const busy = load === 'loading';
  const sum = empty ? 0 : total(state);
  const operating = state.accounts.find((a) => a.id === 'operating');
  const tasks = state.tasks.filter((t) => t.status === 'To do');
  const lateBills = billsDue(state).filter((b) => b.tone === 'red');
  const lateInv = openInvoices(state).filter((i) => i.status === 'overdue');
  const needs = app.preset.now === 'none' ? [] : [
    tasks[0] && { id: 'task', title: tasks[0].title, sub: (tasks[0].meta || 'To do').replace(/^Needs you · /, '').replace(/^./, (c) => c.toUpperCase()), tag: `${tasks.length} to do`, tone: 'red', run: () => app.open('n-needs') },
    lateBills.length && { id: 'bills', title: `${lateBills.length} ${lateBills.length === 1 ? 'bill is' : 'bills are'} late`, sub: `${fmt(lateBills.reduce((s, b) => s + b.amount, 0))} USDC to pay`, tag: 'Late', tone: 'red', run: () => app.go('#/bills') },
    lateInv.length && { id: 'inv', title: `${lateInv.length} ${lateInv.length === 1 ? 'invoice is' : 'invoices are'} late`, sub: `${fmt(lateInv.reduce((s, i) => s + invTotal(i), 0))} USDC owed to you`, tag: 'Late', tone: 'amber', run: () => app.go('#/clients') },
  ].filter(Boolean);
  const { moneyIn, moneyOut, label } = state.month;
  const top = Math.max(moneyIn, moneyOut, 1);
  return (
    <div className="m-screen n-page d-page">
      <div className="m-scroll" id="main" tabIndex={0} role="region" aria-label="Overview">
        <div className="d-top">
          <AriaButton aria-label="Your profile" onPress={() => app.open('n-profile')} className={cls('d-space')}><span className="d-logo"><img src="/assets/lighthouse.svg" alt="" /></span><span className="text-body-strong-medium">{state.settings.company || 'Firefly LLC'}</span><Icon name="chevron-down" size={16} /></AriaButton>
          <IconBtn icon="search" label="Search" className="n-round" onPress={() => app.go('#/search')} />
        </div>
        <section className="d-card" aria-label="Balance">
          <div className="d-card-body">
            <div className="d-kpi-head"><span className="text-body-small n-quiet">Total balance</span><span className="d-count text-caption-strong-xsmall">USDC</span></div>
            <h1 className="d-metric d-metric--xl num">{busy ? '…' : <Money value={sum} />}</h1>
            <p className="text-body-small n-quiet">{load === 'error' ? 'We couldn’t load your money. It is safe.' : empty ? 'Add money to start' : busy ? 'Loading your accounts' : <><span className="num">{fmt(operating.available)}</span> available to spend</>}</p>
            {!empty && !busy && (
              <>
                <Split parts={state.accounts.map((a) => [a.id, a.balance])} label={state.accounts.map((a) => `${a.name} ${share(a.balance, sum)}%`).join(', ')} />
                <ul className="d-legend">
                  {state.accounts.map((a) => <li key={a.id}><span className={`d-dot is-${a.id}`} /><span className="text-body-medium">{a.name}</span><span className="text-body-small n-quiet num">{share(a.balance, sum)}%</span><span className="d-fill" /><span className="text-body-strong-medium num">{fmt(a.balance)}</span></li>)}
                </ul>
              </>
            )}
          </div>
          {!empty && !busy && <footer className="d-card-foot"><span className="text-body-small n-quiet">{state.accounts.length} accounts</span><span className="d-fill" /><AriaButton onPress={() => app.open('n-move')} className={cls('d-link text-body-strong-medium')}>Move money<Icon name="arrow-right" size={16} /></AriaButton></footer>}
        </section>
        <div className="d-acts">
          <AriaButton isDisabled={empty} onPress={() => app.open('c-who', { mode: 'send' })} className={(s) => cx('d-act is-primary text-body-strong-medium motion-feedback-press', focusRing(s))}><Icon name="arrow-up-right" size={20} />Send</AriaButton>
          <AriaButton onPress={() => app.open('c-who', { mode: 'request' })} className={cls('d-act text-body-strong-medium')}><Icon name="arrow-down-left" size={20} />Request</AriaButton>
          <AriaButton onPress={() => app.open('n-add')} className={cls('d-act text-body-strong-medium')}><Icon name="plus" size={20} />Add</AriaButton>
        </div>
        {load === 'error' && <Button size="m" variant="outlined" tone="secondary" onPress={() => toast('Trying again')}>Try again</Button>}
        {!empty && !busy && (
          <>
            {needs.length > 0 && (
              <Widget title="Needs attention" count={needs.length}>
                <ul className="d-rows">{needs.map((n) => <Row key={n.id} lead={<span className={`d-dot is-${n.tone}`} />} title={n.title} sub={n.sub} tag={n.tag} tagTone={n.tone} chevron onPress={n.run} />)}</ul>
              </Widget>
            )}
            <Widget title={label} action={<AriaButton onPress={() => app.open('n-month')} className={cls('d-link text-body-strong-medium')}>Details</AriaButton>} foot={<><span className="text-body-small n-quiet">Net</span><span className="d-fill" /><span className="text-body-strong-medium num">{signed(moneyIn - moneyOut)}</span></>}>
              <div className="d-cells">
                <div className="d-cell"><span className="text-body-small n-quiet"><span className="d-dot is-in" />Money in</span><span className="d-metric num">{signed(moneyIn)}</span><div className="d-bar"><span className="is-in" style={{ width: `${(moneyIn / top) * 100}%` }} /></div></div>
                <div className="d-cell"><span className="text-body-small n-quiet"><span className="d-dot is-out" />Money out</span><span className="d-metric num">{signed(-moneyOut)}</span><div className="d-bar"><span className="is-out" style={{ width: `${(moneyOut / top) * 100}%` }} /></div></div>
              </div>
            </Widget>
            <Widget title="Recent activity" foot={<><span className="text-body-small n-quiet">{state.transactions.length} payments</span><span className="d-fill" /><AriaLink href="#/activity" className={cls('d-link text-body-strong-medium')}>View all<Icon name="arrow-right" size={16} /></AriaLink></>}>
              <ul className="d-rows">{state.transactions.slice(0, 4).map((t) => txRow(app, t, true))}</ul>
            </Widget>
          </>
        )}
      </div>
    </div>
  );
}

// ───────────────────────────────────────────── Activity: a status board of what moved

const KINDS = [['all', 'All'], ['in', 'In', 'in'], ['out', 'Out', 'out'], ['cards', 'Cards', 'azure'], ['pending', 'Not finished', 'amber']];
const WHEN = [['all', 'Any time'], ['week', 'Last 7 days'], ['month', 'This month']];
const isKind = (t, k) => k === 'all' || (k === 'in' ? t.amount > 0 : k === 'out' ? t.amount < 0 : k === 'cards' ? t.type === 'Card payment' : t.status !== 'Completed');
const inWhen = (t, when) => when === 'all' || t.date === 'Just now' || (when === 'month' ? /Aug \d+, 2026/.test(t.date) : (parseInt((t.date.match(/Aug (\d+), 2026/) || [])[1], 10) || 0) >= 21);

export function DActivity() {
  const app = useApp();
  const { state } = app;
  const p = app.preset;
  const [q, setQ] = useState('');
  const [kind, setKind] = useState(p.kind || 'all');
  const [acct, setAcct] = useState('all');
  const [when, setWhen] = useState(p.when || 'all');
  const [sheet, setSheet] = useState(!!p.filters);
  const [shown, setShown] = useState(14);
  const all = p.load === 'empty' ? [] : state.transactions;
  const base = useMemo(() => all.filter((t) => (acct === 'all' || !t.account || t.account.toLowerCase().startsWith(acct)) && inWhen(t, when) && (!q || `${t.name} ${t.category} ${t.type}`.toLowerCase().includes(q.toLowerCase()))), [all, acct, when, q]);
  const list = base.filter((t) => isKind(t, kind));
  const days = [];
  list.slice(0, shown).forEach((t) => { const d = dayOf(t); if (!days.length || days.at(-1)[0] !== d) days.push([d, []]); days.at(-1)[1].push(t); });
  const on = (acct !== 'all') + (when !== 'all');
  const clear = () => { setKind('all'); setAcct('all'); setWhen('all'); setQ(''); };
  return (
    <Page title="Activity" actions={<IconBtn icon="filter" label={on ? `Filters, ${on} on` : 'Filters'} badge={on > 0} className="n-round" onPress={() => setSheet(true)} />}>
      <label className="n-search"><Icon name="search" size={20} /><input aria-label="Search activity" placeholder="Name or category" value={q} onChange={(e) => setQ(e.target.value)} /></label>
      <div className="d-tabs" role="group" aria-label="Kind">
        {KINDS.map(([id, text, tone]) => <AriaButton key={id} aria-pressed={kind === id} onPress={() => { setKind(id); setShown(14); }} className={(s) => cx('d-tab text-body-strong-medium', kind === id && 'is-on', focusRing(s))}>{tone && <span className={`d-dot is-${tone}`} />}{text}<span className="d-count text-caption-strong-xsmall num">{base.filter((t) => isKind(t, id)).length}</span></AriaButton>)}
      </div>
      {!list.length ? (
        <div className="n-empty"><Avatar icon={all.length ? 'search' : 'receipt'} size="l" /><h2 className="text-body-strong-large">{all.length ? 'Nothing matches' : 'Nothing moved yet'}</h2><p className="text-body-medium n-quiet">{all.length ? 'Try fewer filters or another word.' : 'Payments show here as they happen.'}</p>{all.length > 0 && <Button size="m" variant="outlined" tone="secondary" onPress={clear}>Clear filters</Button>}</div>
      ) : (
        <Widget label="Payments by day" foot={list.length > shown ? <><span className="text-body-small n-quiet">{shown} of {list.length}</span><span className="d-fill" /><AriaButton onPress={() => setShown(shown + 20)} className={cls('d-link text-body-strong-medium')}>Show more</AriaButton></> : <span className="text-body-small n-quiet">{list.length} {list.length === 1 ? 'payment' : 'payments'}</span>}>
          {days.map(([d, items]) => (
            <div key={d} className="d-day" role="group" aria-label={d}>
              <div className="d-dayrow"><h2 className="text-body-small">{d}</h2><span className="d-fill" /><span className="text-body-small num">{signed(items.filter((t) => t.status !== 'Declined').reduce((s, t) => s + t.amount, 0))}</span></div>
              <ul className="d-rows">{items.map((t) => txRow(app, t))}</ul>
            </div>
          ))}
        </Widget>
      )}
      <Sheet isOpen={sheet} onClose={() => setSheet(false)} title="Filters" footer={<><Button size="l" onPress={() => setSheet(false)}>Show {list.length} payments</Button>{on > 0 && <Button size="l" variant="outlined" tone="secondary" onPress={clear}>Clear filters</Button>}</>}>
        <div className="c-filter"><h3 className="text-body-strong-medium">Account</h3><Switcher label="Account" items={[['all', 'All'], ['operating', 'Operating'], ['reserve', 'Reserve']]} value={acct} onChange={setAcct} /></div>
        <div className="c-filter"><h3 className="text-body-strong-medium">When</h3><Switcher label="When" items={WHEN} value={when} onChange={setWhen} /></div>
      </Sheet>
    </Page>
  );
}

// ───────────────────────────────────────────── Payments: what is owed, what to pay, and who

export function DPay() {
  const app = useApp();
  const { state } = app;
  const [q, setQ] = useState('');
  const has = (n) => !q || n.toLowerCase().includes(q.toLowerCase());
  const people = [...PEOPLE.map((x) => x.full), ...NEW_PEOPLE].filter(has);
  const biz = bizOf(state).filter((b) => has(b.name));
  const open = openInvoices(state);
  const due = billsDue(state);
  const lateIn = open.filter((i) => i.status === 'overdue').length;
  const lateOut = due.filter((b) => b.tone === 'red').length;
  const last = (name) => { const x = threadOf(state, name).at(-1); return x ? `${x.kind === 'request' ? 'You asked for' : x.dir === 'out' ? 'You sent' : 'You got'} ${fmt(x.amount)} · ${x.day}` : 'No payments yet'; };
  const kpi = (to, name, value, count, late, one) => (
    <AriaLink href={to} className={cls('d-card d-kpi')}>
      <span className="d-kpi-head"><span className="text-body-small n-quiet">{name}</span><span className="d-fill" /><Icon name="chevron-right" size={16} className="d-row-chevron" /></span>
      <Money value={value} className="d-metric" />
      <Blocks of={count} on={late} tone="red" label={`${late} of ${count} late`} />
      <span className="text-body-small n-quiet">{late ? <><span className="d-dot is-red" />{late} late · </> : null}{count} {one}{count === 1 ? '' : 's'}</span>
    </AriaLink>
  );
  const bizRow = (b) => <Row key={b.name} lead={<Avatar name={b.name} square />} title={b.name} sub={[b.open.length && `${b.open.length} unpaid invoice${b.open.length > 1 ? 's' : ''}`, b.bills.length && `${b.bills.length} bill${b.bills.length > 1 ? 's' : ''} to pay`].filter(Boolean).join(' · ') || 'Nothing open'} tag={b.late + b.lateBills ? 'Late' : undefined} tagTone="red" chevron href={linkTo(b.name)} />;
  const personRow = (n) => <Row key={n} lead={<Avatar name={n} />} title={n} sub={last(n)} chevron href={linkTo(n)} />;
  return (
    <Page title="Payments" actions={<IconBtn icon="plus" label="Someone new" className="n-round" onPress={() => app.open('c-new', { kind: 'person' })} />}>
      <label className="n-search"><Icon name="search" size={20} /><input aria-label="Search people and businesses" placeholder="Name" value={q} onChange={(e) => setQ(e.target.value)} /></label>
      {q && !(people.length + biz.length) ? (
        <div className="n-empty"><Avatar icon="search" size="l" /><h2 className="text-body-strong-large">No one by that name</h2><Button size="m" variant="outlined" tone="secondary" onPress={() => app.open('c-new', { kind: 'person', name: q.trim() })}>Add “{q.trim()}”</Button></div>
      ) : (
        <>
          {!q && (open.length > 0 || due.length > 0) && (
            <nav className="d-kpis" aria-label="Invoices and bills">
              {open.length > 0 && kpi('#/clients', 'Get paid', open.reduce((s, i) => s + invTotal(i), 0), open.length, lateIn, 'invoice')}
              {due.length > 0 && kpi('#/bills', 'Bills', due.reduce((s, x) => s + x.amount, 0), due.length, lateOut, 'bill')}
            </nav>
          )}
          {people.length > 0 && (
            <Widget title="People" count={people.length} action={!q && <AriaButton onPress={() => app.open('c-new', { kind: 'person' })} className={cls('d-link text-body-strong-medium')}>New person</AriaButton>}>
              <ul className="d-rows">{people.map(personRow)}</ul>
            </Widget>
          )}
          {biz.length > 0 && (
            <Widget title="Businesses" count={biz.length}>
              <ul className="d-rows">{biz.map(bizRow)}</ul>
            </Widget>
          )}
        </>
      )}
    </Page>
  );
}

// ───────────────────────────────────────────── Cards

export function DCards() {
  const app = useApp();
  const { state, dispatch } = app;
  const cards = state.cards.filter((c) => c.listed !== false && c.status !== 'Cancelled').slice(0, 5);
  const [at, setAt] = useState(Math.max(0, cards.findIndex((c) => c.id === (app.preset.card || 'c3'))));
  const [details, setDetails] = useState(app.preset.sheet === 'details');
  const rail = useRef(null);
  const card = cards[at] || cards[0];
  useEffect(() => { const el = rail.current; if (el && el.children[at]) el.scrollTo({ left: el.children[at].offsetLeft - el.children[0].offsetLeft }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (cards[0]?.isNew) { setAt(0); rail.current?.scrollTo({ left: 0 }); } }, [cards[0]?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const onScroll = (e) => { const el = e.currentTarget; const w = el.children[0].offsetWidth + 12; const i = Math.round(el.scrollLeft / w); if (i !== at && cards[i]) setAt(i); };
  const freeze = () => { dispatch({ type: 'toggle-freeze', id: card.id }); toast(card.frozen ? `${card.name} works again` : `${card.name} is frozen`, 'success'); };
  const show = async () => { if (await app.faceId()) setDetails(true); };
  if (!card) return <Page title="Cards"><div className="n-empty"><Avatar icon="credit-card" size="l" /><h2 className="text-body-strong-large">No cards yet</h2></div></Page>;
  const used = Math.min(1, card.spent / card.limit);
  const tx = state.cardTransactions;
  return (
    <Page title="Cards" actions={<IconBtn icon="plus" label="New card" className="n-round" onPress={() => app.open('n-card-new')} />}>
      <div className="n-rail" ref={rail} onScroll={onScroll} role="group" aria-label="Your cards" tabIndex={0}>
        {cards.map((c, i) => <div key={c.id} className={cx('n-rail-item', i === at && 'is-current')}><PaymentCard name={c.name} last4={c.last4} design={c.design} format={c.type} frozen={c.frozen} /></div>)}
      </div>
      <div className="n-dots" aria-hidden="true">{cards.map((c, i) => <span key={c.id} className={i === at ? 'is-on' : undefined} />)}</div>
      <Widget label={`${card.name}, spending`} foot={<><span className="text-body-small n-quiet">Monthly limit <span className="num">{fmt(card.limit)}</span></span><span className="d-fill" /><AriaButton onPress={() => app.open('n-card-limit', { id: card.id })} className={cls('d-link text-body-strong-medium')}>Change</AriaButton></>}>
        <div className="d-card-body">
          <div className="d-kpi-head"><span className="text-body-small n-quiet">{card.name} · left to spend</span><span className="d-fill" />{card.frozen ? <Tag tone="azure">Frozen</Tag> : <Tag tone={used > 0.9 ? 'red' : 'neutral'}>{Math.round(used * 100)}% used</Tag>}</div>
          <h2 className="d-metric d-metric--xl num"><Money value={card.balance} /></h2>
          <Blocks of={20} on={Math.round(used * 20)} label={`${fmt(card.spent)} of ${fmt(card.limit)} spent`} />
          <p className="text-body-small n-quiet"><span className="num">{fmt(card.spent)}</span> spent this month</p>
        </div>
      </Widget>
      <Widget title="Controls">
        <ul className="d-rows">
          <li><div className="d-row d-row--switch"><Avatar icon="lock" /><Switch isSelected={!!card.frozen} onChange={freeze} description="Stops payments until you unfreeze it">Freeze card</Switch></div></li>
          <Row lead={<Avatar icon="id-card" />} title="Card details" sub="Number, expiry and security code" chevron onPress={show} />
          <Row lead={<Avatar icon="wallet" />} title="Add to Apple Wallet" sub={`Spends from ${card.account}`} chevron onPress={() => toast('Added to Apple Wallet', 'success')} />
          <Row lead={<Avatar icon="alert-triangle" />} title="Lost or stolen" sub="We freeze it and send a new one" chevron onPress={() => { if (!card.frozen) dispatch({ type: 'toggle-freeze', id: card.id }); toast('Card frozen. A new one is on its way', 'success'); }} />
        </ul>
      </Widget>
      <Widget title="Latest" count={tx.length}>
        <ul className="d-rows">{tx.slice(0, 5).map((t) => <Row key={t.id} lead={<Avatar icon="store" />} title={t.merchant} sub={t.date} value={signed(t.amount)} valueTone={t.status === 'Declined' ? 'off' : undefined} tag={t.status && t.status !== 'Completed' ? t.status : undefined} tagTone={TONE[t.status]} />)}</ul>
      </Widget>
      <Sheet isOpen={details} onClose={() => setDetails(false)} title="Card details">
        <p className="text-body-small n-quiet">Hidden again when you close this.</p>
        <Facts items={[['Number', `4929 1182 0041 ${card.last4}`], ['Expires', '10/27'], ['Security code', '•••'], ['Name', 'Dawid Nowak']]} />
        <Button size="l" variant="outlined" tone="secondary" onPress={() => toast('Number copied', 'success')}>Copy number</Button>
      </Sheet>
    </Page>
  );
}
