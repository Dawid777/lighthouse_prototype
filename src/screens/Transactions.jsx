import React, { useEffect, useRef, useState } from 'react';
import { Form, MenuTrigger } from 'react-aria-components';
import { Button, ButtonGroup, ButtonIcon, cx } from '../serenity/Button.jsx';
import { TextField, NumberField, Select } from '../serenity/Fields.jsx';
import { Dialog, Modal, Sheet, toast, Popover, Menu, MenuItem, MenuSection } from '../serenity/Overlays.jsx';
import { KpiStrip } from '../serenity/Summary.jsx';
import { Stat, DescriptionList, EmptyState, Avatar } from '../serenity/Content.jsx';
import { PEOPLE } from './Home.jsx';
import { useContacts } from './Contacts.jsx';
import { Header, Table, Tone, Switch, DropZone, H2, Item } from '../serenity/Data.jsx';
import { SearchField, Input, Group, Button as AriaButton, NumberField as AriaNumberField } from 'react-aria-components';
import { Icon } from '../icons.jsx';
import { useStore } from '../data.js';
import { IOS, stepUp } from '../platform.js';
import { usePreset, useWide, useMedia } from '../hooks.js';
import { TableBar } from '../serenity/TableBar.jsx';
import { RowList, Named } from '../serenity/RowList.jsx';

// Saved views of the web list (Tables B2 bottom bar): every transaction, money in, money out.
const DIRECTIONS = [{ id: 'all', label: 'All' }, { id: 'in', label: 'Money in' }, { id: 'out', label: 'Money out' }];
import { GridList, GridListItem } from '../serenity/GridList.jsx';
import { fmt, signed } from '../format.js';
import { PageActions } from '../serenity/PageActions.jsx';
import { DockedAside, navAside, OpenRow } from '../serenity/Aside.jsx';
import { useFilters, FilterButton, FiltersDialog, FilterTags, NoMatches, SortButton, sortItems, orderName } from '../serenity/Filters.jsx';

// Transactions (Figma 47:9901): 1.0 the month's list with a type filter, 1.1 transaction details with the receipt, 1.2
// Transfer funds (form, review, done), 1.3 Send money (pick a recipient). Routes: #/transactions, #/transactions/<id>,
// #/transactions/send.
const go = (h) => { location.hash = h; };
const statusTone = { Completed: 'green', Pending: 'amber', Failed: 'red', Processing: 'azure', 'Waiting for your bank': 'yellow' };
const TYPES = ['All types', 'Card payment', 'Deposit', 'Withdrawal', 'Reward', 'Internal transfer'];
// Below 1024 (Figma 1.0.a All, 1.0.b Filtered at 768 and 390) the list is grouped by day: the time and the type in the
// description, the state first when it isn't Completed.
// Filters and sorting, the same on every list (Filters.jsx, Dec 10, 2026): Type and Status in Dialog: Filters (the direction
// is the view); Merchant, Date and Amount sort. Card payments alone turn the summary into card spend.
const TX_FIELDS = [
  { id: 'type', label: 'Type', options: TYPES.slice(1), get: (t) => t.type },
  { id: 'status', label: 'Status', options: ['Completed', 'Pending', 'Failed'], get: (t) => t.status },
];
const TX_SORTS = [
  { id: 'Merchant', label: 'Merchant', kind: 'text', get: (t) => t.name },
  { id: 'Date', label: 'Date', kind: 'date', get: (t) => t.date },
  { id: 'Amount', label: 'Amount', kind: 'number', get: (t) => t.amount },
];
const dayOf = (t) => t.date.split(' ').slice(1).join(' ');
// The icon of a transaction, as on Home's Activity (Figma 2.0): money in, a transfer, a bill, a card payment.
const txIcon = (t) => (t.amount > 0 ? 'arrow-down-left' : /transfer|withdrawal/i.test(t.type || '') ? 'switch-horizontal' : /bill|invoice/i.test(t.type || '') ? 'file' : 'credit-card');
const BANK_PENDING = { id: 'bank-pending', name: 'Bank transfer', type: 'Deposit, from 10,000.00 AED', sub: 'Waiting for your bank', date: '2:05pm Dec 1, 2026', amount: 2714.05, status: 'Waiting for your bank' };
const describe = (t, card) => {
  const time = t.date.split(' ')[0];
  const what = card ? (t.status === 'Completed' ? `Card ${t.card}` : t.card) : (t.status === 'Completed' ? t.type : t.type.replace('Card payment', 'Card'));
  return `${t.status === 'Completed' ? '' : `${t.status} · `}${what}, ${time}`;
};

// Dec 10, 2026: on the web a transaction opens in a panel, never its own page; the list keeps its view and filter. Dec 11,
// 2026: from 1024 it slides in beside the list as the docked panel, as Cards and Tasks do (Sheet § Docked panel); 768–1023 a
// Sheet from the end edge, below 768 a centred Modal (SR-276). The iPhone keeps the pushed page.
const dockedNow = () => !IOS && window.matchMedia('(min-width: 1024px)').matches;
export function Transactions({ parts = [], open, preset: initial }) {
  const preset = usePreset('transactions', initial);
  const [id] = parts;
  const docked = useWide() && !IOS;
  if (id === 'send') return <SendMoney open={open} to={parts[1]} preset={initial || {}} />;
  if (id && IOS) return <TransactionDetail id={id} />;
  return (
    <>
      <OpenRow id={docked ? id : undefined}><TransactionList open={open} preset={preset} /></OpenRow>
      {!IOS && (docked ? <TransactionAside id={id} /> : <TransactionPanel key={id || 'none'} id={id} />)}
    </>
  );
}

const TransactionList = React.memo(function TransactionList({ open, preset = {} }) {
  const { state } = useStore();
  const [load, setLoad] = useState(preset.state || 'ready');
  const filters = useFilters(TX_FIELDS, preset.type ? { type: [preset.type] } : preset.filters, preset.filtersOpen);
  const [sort, setSort] = useState(preset.sort || null);
  const [dir, setDir] = useState('all');
  const byType = state.transactions.filter(filters.test);
  const list = sortItems(dir === 'all' ? byType : byType.filter((t) => (dir === 'in' ? t.amount > 0 : t.amount < 0)), TX_SORTS, sort);
  const card = filters.value.type.length === 1 && filters.value.type[0] === 'Card payment';
  // Sums leave out what did not go through (Failed); Pending counts, as the money is on its way.
  const counted = list.filter((t) => t.status !== 'Failed');
  const inSum = counted.filter((t) => t.amount > 0).reduce((s, t) => s + t.amount, 0);
  const outSum = counted.filter((t) => t.amount < 0).reduce((s, t) => s - t.amount, 0);
  const pending = list.filter((t) => t.amount < 0 && t.status === 'Pending').reduce((s, t) => s - t.amount, 0);
  const pendingAll = list.filter((t) => t.status === 'Pending').reduce((s, t) => s + Math.abs(t.amount), 0);
  const count = (f) => counted.filter(f).length;
  const roomy = useMedia('(min-width: 768px)') && !IOS;
  const desk = useMedia('(min-width: 1280px)') && !IOS;
  const headViews = useMedia('(min-width: 1024px)') && !IOS;
  const desktop = useWide();
  // Figma Transactions 1.0.e and iOS 1.3.a Bank transfer pending (decision 1A, Dec 2, 2026): the transfer in progress sits on
  // top until the money is added, and opens its status (Add money 2.3); it is not counted in the sums or the balance.
  const bank = (state.bankPending || preset.bankPending) && !filters.applied && dir !== 'out' ? BANK_PENDING : null;
  const shown = bank ? [bank, ...list] : list;
  const openRow = (k) => (k === BANK_PENDING.id ? open({ kind: 'add-money', step: 'status', preset: { method: 'bank', stage: 'waiting' } }) : (dockedNow() ? navAside : go)(`#/transactions/${k}`));
  const days = [...new Set(shown.map(dayOf))];
  return (
    <>
      {/* Lighthouse 2.0 (user, Dec 14, 2026): from 1024 up the views sit in the PageHeader title row, centred (Serenity PageHeader Navigation); below 1024 in their own row under the title. */}
      <Header inline togglesCentred navCentred title={IOS ? 'Activity' : 'Transactions'}
        toggles={headViews && load === 'ready' ? <TableBar part="views" views={DIRECTIONS} value={dir} onChange={setDir} /> : undefined}
        actions={<>
        <PageActions
          tools={<FilterButton filters={filters} />}
          more={[
            // Lighthouse 2.0 (decision 2A, Dec 11, 2026): on a phone the long title keeps the row, so Send money moves to
            // the top of More and the header keeps its icons (SR-276).
            ...(!roomy && !IOS ? [{ id: 'send', label: 'Send money', icon: 'send', onPress: () => go('#/transactions/send') }] : []),
            { id: 'move', label: 'Move money', icon: 'switch-horizontal', description: 'Between your own accounts', onPress: () => open({ kind: 'transfer' }) },
            { id: 'export', label: 'Export as CSV', icon: 'download', onPress: () => toast('Transactions exported', 'success', { description: `${shown.length} rows as CSV` }) },
            { id: 'statement', label: 'Download statement', icon: 'file', onPress: () => toast('Statement downloaded', 'success', { description: 'November 2026, PDF' }) },
          ]}
          secondary={{ id: 'add', label: 'Add money', icon: 'arrow-down-left', onPress: () => open({ kind: 'add-money' }) }}
          primary={!roomy && !IOS ? undefined : { id: 'send', label: 'Send money', icon: 'send', onPress: () => go('#/transactions/send') }} />
      </>} />
      {/* Lighthouse 2.0 (Dec 11, 2026): the views in their own row under the title at every width, as in Figma. */}
      {!IOS && !headViews && load === 'ready' && <div className="lh-section lh-views-row"><TableBar part="views" views={DIRECTIONS} value={dir} onChange={setDir} /></div>}
      {load !== 'ready' ? (
        <div className="lh-section">
          {load === 'error'
            ? <EmptyState size="m" headingLevel={2} icon="cloud-off" title="We couldn’t load transactions" description="Check your connection and try again." action={<Button size="s" variant="outlined" tone="secondary" onPress={() => setLoad('ready')}>Try again</Button>} />
            : <EmptyState size="l" headingLevel={2} icon="switch-horizontal" title="No transactions yet" description="Add money to see your first transaction here." action={<Button size="s" variant="outlined" tone="secondary" onPress={() => open({ kind: 'add-money' })}>Add money</Button>} />}
        </div>
      ) : (
      <div className="lh-section lh-stack">
        {/* FilterBar (Tag: Filter "Type is Card payments", Clear all, the result count), only while the filter applies. */}
        <FilterTags filters={filters} shown={list.length} />
        {/* Lighthouse 2.0 (Figma Gen Z, section A, 3.0 Activity): no numbers strip, the list itself, Status first. */}
        {/* A phone list sorts from the Sort button over it (SR-287); from 768 the column headers sort. */}
        {!roomy && list.length > 0 && <div className="lh-sort-row"><SortButton sorts={TX_SORTS} sort={sort} onSortChange={setSort} /></div>}
        {/* Tables B2: a table from 768 (Status after the merchant, SR-205; below 1024 without the Type column), a list by day on a phone. */}
        {filters.applied && !list.length
          ? <NoMatches filters={filters} what="transactions" />
          : roomy
          ? <TxTable items={shown} card={card} desktop={desktop} onAction={openRow} sorts={TX_SORTS} sort={sort} onSortChange={setSort} />
          : sort && sort.column !== 'Date'
          // Sorted by merchant or amount, the phone list drops the days and becomes one list in that order.
          ? (
            <RowList id="tx-sorted" heading={orderName(TX_SORTS.find((x) => x.id === sort.column), sort)} onAction={openRow}
              items={shown.map((t) => ({ id: t.id, status: t.status, tone: statusTone[t.status], icon: txIcon(t), title: t.name, sub: t.id === BANK_PENDING.id ? BANK_PENDING.sub : `${card ? (t.card || t.type) : t.type} · ${dayOf(t)}`, value: signed(t.amount), positive: t.amount > 0 }))} />
          )
          : days.map((day) => (
            <RowList key={day} id={`day-${day.replace(/\W+/g, '-')}`} heading={day} onAction={openRow}
              items={shown.filter((t) => dayOf(t) === day).map((t) => ({ id: t.id, status: t.status, tone: statusTone[t.status], icon: txIcon(t), title: t.name, sub: t.id === BANK_PENDING.id ? BANK_PENDING.sub : `${card ? (t.card || t.type) : t.type} · ${t.date.split(' ')[0]}`, value: signed(t.amount), positive: t.amount > 0 }))} />
          ))}
      </div>
      )}
      {!IOS && load === 'ready' && <div className="lh-section lh-table-bar"><TableBar part="pages" views={DIRECTIONS} value={dir} onChange={setDir} /></div>}
      <FiltersDialog filters={filters} />
    </>
  );
});

// What a transaction shows, in the panel and on the iPhone page: the amount, its details and, for a card payment, the receipt.
// The Lighthouse 2.0 transactions table (Figma 2.0 tables, Dec 11, 2026), shared by Transactions and Home's Activity so the
// two read the same: Status, Who (icon and name), Type (Card when the list is card payments; from 1024), Date, Amount.
export function TxTable({ items, onAction, label = 'Transactions', card = false, desktop = true, sorts, sort, onSortChange, currentKey }) {
  const wideCols = card || desktop;
  const rows = items.map((t) => ({ id: t.id, Merchant: <Named icon={txIcon(t)}>{t.name}</Named>, MerchantText: t.name, Type: card ? (t.card || '—') : t.type, Date: dayOf(t), DateText: t.date, Amount: signed(t.amount), Status: <Tone tone={statusTone[t.status] || 'neutral'}>{t.status}</Tone> }));
  return (
    <Table variant="lh2" label={label} rows={rows} onAction={onAction} sorts={sorts} sort={sort} onSortChange={onSortChange} currentKey={currentKey}
      columns={[{ id: 'Merchant', label: 'Who', strong: true, width: wideCols ? '29.5%' : '36%' }, { label: 'Status', width: wideCols ? '16%' : '18%' }, wideCols && { label: card ? 'Card' : 'Type', id: 'Type', muted: true, width: '18%' }, { label: 'Date', muted: true, width: wideCols ? '16%' : '22%' }, { label: 'Amount', align: 'end', strong: true }].filter(Boolean)} />
  );
}
// A transaction as a 2.0 list row on a phone (Home's Activity, a sorted Transactions list): the type and the day under it.
export const txRowItem = (t) => ({ id: t.id, status: t.status, tone: statusTone[t.status], icon: txIcon(t), title: t.name, sub: `${t.type} · ${dayOf(t)}`, value: signed(t.amount), positive: t.amount > 0 });

function TxFacts({ t, size = 'm', heading }) {
  const { dispatch } = useStore();
  const rows = [['Type', t.type], t.card && ['Card', t.method], !t.card && t.method && ['Method', t.method], ['Account', t.account], ['Date', t.date], ['Category', t.category], ['Reference', t.ref]];
  return (
    <>
      <Stat size={size} value={signed(t.amount)}>Amount, USDC</Stat>
      {heading ? <section className="lh-stack" aria-labelledby="tx-details"><H2 id="tx-details">Details</H2><DescriptionList items={rows} /></section> : <DescriptionList items={rows} />}
      {t.type === 'Card payment' && (
        <section className="lh-stack" aria-labelledby="tx-receipt"><H2 id="tx-receipt">Receipt</H2>
          <DropZone label="Add a receipt" description={Math.abs(t.amount) > 75 ? 'Required above 75.00 USDC. PDF, JPG or PNG, up to 10 MB' : 'PDF, JPG or PNG, up to 10 MB'} file={t.receipt}
            onFile={(f) => { dispatch({ type: 'tx-receipt', id: t.id, file: f }); toast('Receipt added', 'success'); }} />
        </section>
      )}
    </>
  );
}

// The panel (Dialog isDismissible): the name, the status Badge, the facts; one footer action where the transaction has one
// (a failed withdrawal: Try again; a settled card payment: Report a problem). 768–1023 a Sheet, below 768 a Modal.
// The one footer action of a transaction, in the docked panel, the Sheet and the Modal.
function txAction(t, close) {
  return !t ? null : t.status === 'Failed' && t.type === 'Withdrawal'
    ? <Button size="m" onPress={() => { close(); toast('Withdrawal sent again', 'success', { description: `${signed(t.amount).replace('−', '')} USDC to DBS ••4417` }); }}>Try again</Button>
    : t.type === 'Card payment' && t.status === 'Completed'
      ? <Button size="m" variant="outlined" tone="secondary" onPress={() => toast('Report a problem opens here', undefined, { description: 'The dispute form of Cards 1.5.d' })}>Report a problem</Button>
      : null;
}

// From 1024: the docked panel beside the list (Cards and Tasks open the same way).
function TransactionAside({ id }) {
  const { state } = useStore();
  const t = id && state.transactions.find((x) => x.id === id);
  const close = () => navAside('#/transactions');
  const action = txAction(t, close);
  return (
    <DockedAside id={t ? t.id : undefined} title={t && t.name} titleId="tx-aside-title" onClose={close} footer={action ? <ButtonGroup>{action}</ButtonGroup> : undefined}>
      {t && <><div><Tone tone={statusTone[t.status] || 'neutral'}>{t.status}</Tone></div><TxFacts t={t} /></>}
    </DockedAside>
  );
}

function TransactionPanel({ id }) {
  const { state } = useStore();
  const wide = useMedia('(min-width: 768px)');
  const t = id && state.transactions.find((x) => x.id === id);
  const close = () => go('#/transactions');
  const action = txAction(t, close);
  const body = t && (
    <Dialog isDismissible title={t.name} footer={action ? <ButtonGroup>{action}</ButtonGroup> : undefined}>
      <div><Tone tone={statusTone[t.status] || 'neutral'}>{t.status}</Tone></div>
      <TxFacts t={t} />
    </Dialog>
  );
  if (wide) return <Sheet position="end" isOpen={!!t} onOpenChange={(o) => !o && close()}>{body}</Sheet>;
  return <Modal width="m" isOpen={!!t} onOpenChange={(o) => !o && close()}>{body}</Modal>;
}

// iPhone: the transaction as a pushed page (Toolbar with Back).
function TransactionDetail({ id }) {
  const { state } = useStore();
  const t = state.transactions.find((x) => x.id === id);
  if (!t) return <div className="lh-section"><p className="text-body-medium">This transaction isn’t here anymore. <a href="#/transactions">Back to Transactions</a></p></div>;
  return (
    <>
      <Header title={t.name} crumbs={[{ label: 'Transactions', href: '#/transactions' }, { label: t.name }]} badges={<Tone tone={statusTone[t.status] || 'neutral'}>{t.status}</Tone>} />
      <div className="lh-section lh-stack">
        <TxFacts t={t} size="l" heading />
      </div>
    </>
  );
}

// Send money (Figma "👷 Design: Payments", 1. Payments (Lighthouse 2.0), after Cash App, Dec 11, 2026): the amount first as
// the page's one big number (centred on the phone, typed in place), then who gets it (New and the Send again people), a
// note, the summary card once both are set, and Review (size l; on the phone in a bar at the bottom, in reach of the thumb).
// Review checks what is missing and says it in place (1.1.e) instead of a greyed-out button. New opens 1.1.f: search a
// name, email or wallet address, or send to what you typed. A person opens the page with them picked
// (#/transactions/send/<person>).
// The people and companies in Customers (Dec 11 and 14, 2026) other than the Lighthouse people already in the row.
function NewRecipient({ isOpen, onClose, onPick, initialQuery = '' }) {
  const CONTACTS = useContacts().filter((c) => !c.personId).map((c) => ({ id: c.id, full: c.name, short: c.short, icon: c.icon, sub: [c.type === 'Both' ? 'Customer and recipient' : c.type, c.email || (c.pay && c.pay.short)].filter(Boolean).join(' · ') }));
  const [q, setQ] = useState(initialQuery);
  const t = q.trim().toLowerCase();
  const matches = t ? CONTACTS.filter((c) => `${c.full} ${c.sub}`.toLowerCase().includes(t)) : CONTACTS.slice(0, 3);
  const items = matches.length || !t ? matches : [{ id: 'typed', full: q.trim(), sub: 'Send to someone who isn’t here yet' }];
  return (
    <Modal width="m" isOpen={isOpen} onOpenChange={(o) => !o && onClose()}>
      <Dialog title="Send to someone new" isDismissible>
        <TextField label="Name, email or wallet address" size="l" autoFocus value={q} onChange={setQ} autoComplete="off" />
        <GridList id="send-new" label="People you can send to" onAction={(k) => { const c = items.find((i) => i.id === k); onPick({ id: k === 'typed' ? `new-${t}` : c.id, full: c.full, name: c.short || c.full.split(' ')[0], icon: c.icon }); }}>
          {items.map((c) => <GridListItem key={c.id} id={c.id} description={c.sub}>{c.full}</GridListItem>)}
        </GridList>
      </Dialog>
    </Modal>
  );
}
function SendMoney({ open, to: initialTo, preset = {} }) {
  const { state } = useStore();
  const from = state.accounts.find((a) => a.id === 'operating');
  // A contact page opens Send money with that contact picked (#/transactions/send/<customer>, Customers 1.1).
  const contact = useContacts().find((c) => c.id === initialTo && !c.personId);
  const [extra, setExtra] = useState(contact ? [{ id: contact.id, full: contact.name, name: contact.short, icon: contact.icon }] : []);
  const people = [...extra, ...PEOPLE];
  const [who, setWho] = useState(PEOPLE.some((p) => p.id === initialTo) ? initialTo : contact ? contact.id : null);
  const [amount, setAmount] = useState(preset.amount ?? NaN);
  const [note, setNote] = useState(preset.note ?? '');
  const [tried, setTried] = useState(!!preset.showErrors);
  const [adding, setAdding] = useState(!!preset.newOpen);
  const amountRef = useRef(null);
  const peopleRef = useRef(null);
  const person = people.find((p) => p.id === who);
  const over = amount > from.available;
  const noAmount = !(amount > 0);
  const amountMsg = over ? `More than the ${fmt(from.available)} available in ${from.name} ••${from.last4}` : tried && noAmount ? 'Enter an amount.' : null;
  const whoMsg = tried && !person ? 'Choose who gets it.' : null;
  const review = () => {
    if (!person || noAmount || over) { setTried(true); (noAmount || over ? amountRef : peopleRef).current?.focus(); return; }
    open({ kind: 'send', step: 'review', draft: { to: person.full, amount, from: 'operating', note: note.trim() }, page: true });
  };
  const pick = (p) => { if (!people.some((x) => x.id === p.id)) setExtra((e) => [p, ...e]); setWho(p.id); setAdding(false); };
  return (
    <>
      <Header title="Send money" />
      <div className="lh-section lh-send">
        <AriaNumberField className="srn-stat srn-stat--l lh-send-amount" aria-label="Amount, USDC" value={amount} onChange={setAmount} minValue={0}
          formatOptions={{ minimumFractionDigits: 2, maximumFractionDigits: 2 }} isInvalid={!!amountMsg}>
          <Input ref={amountRef} placeholder="0.00" className={({ isFocusVisible }) => cx('text-web-display-large srn-stat-value num lh-send-input', isFocusVisible && 'effect-focus-neutral')} aria-describedby="send-amount-label send-amount-desc" />
          <p id="send-amount-label" className="text-web-body-large srn-stat-label">Amount, USDC</p>
          <p id="send-amount-desc" className={cx('text-web-label-small srn-stat-desc num', amountMsg && 'lh-danger-text')} role={amountMsg ? 'alert' : undefined}>
            {amountMsg || `From ${from.name} ••${from.last4} · ${fmt(from.available)} available`}
          </p>
        </AriaNumberField>
        <section className="lh-block" aria-labelledby="h-send-to">
          <h2 id="h-send-to" className="text-subtitle-small">Who gets it</h2>
          <ul className="lh-people" aria-label="Who gets it" aria-describedby={whoMsg ? 'send-who-error' : undefined}>
            <li>
              <AriaButton onPress={() => setAdding(true)} aria-label="Send to someone new"
                className={({ isFocusVisible }) => cx('lh-person', 'motion-feedback-press', isFocusVisible && 'effect-focus-neutral')}>
                <Avatar icon="plus" size="m" />
                <span className="text-caption-medium">New</span>
              </AriaButton>
            </li>
            {people.map((p, i) => (
              <li key={p.id}>
                <AriaButton ref={i === 0 ? peopleRef : undefined} onPress={() => setWho(p.id)} aria-pressed={who === p.id} aria-label={p.full}
                  className={({ isFocusVisible }) => cx('lh-person', 'motion-feedback-press', who === p.id && 'is-picked', isFocusVisible && 'effect-focus-neutral')}>
                  {p.photo ? <Avatar src={p.photo} size="m" /> : <Avatar icon={p.icon || 'user'} size="m" />}
                  <span className="text-caption-medium lh-person-name">{p.name}</span>
                </AriaButton>
              </li>
            ))}
          </ul>
          {whoMsg && <p id="send-who-error" className="text-body-small lh-danger-text" role="alert">{whoMsg}</p>}
        </section>
        <TextField className="lh-send-note" label="Note" size="l" placeholder="What’s it for?" value={note} onChange={setNote} autoComplete="off" />
        {person && amount > 0 && (
          <ul className="lh-soft-card lh-send-summary motion-enter-fade" aria-label="What leaves your account">
            <li className="lh-send-row">{person.photo ? <Avatar src={person.photo} size="m" /> : <Avatar icon={person.icon || 'user'} size="m" />}<span className="lh-send-text"><span className="text-label-strong-medium">{person.full}</span><span className="text-body-small lh-secondary">Arrives in about a minute</span></span><span className="text-label-strong-medium num">{fmt(amount)}</span></li>
            <li className="lh-send-row"><span className="lh-send-icon"><Icon name="switch-horizontal" size={20} /></span><span className="lh-send-text"><span className="text-label-strong-medium">Fee</span><span className="text-body-small lh-secondary">Free between Lighthouse accounts</span></span><span className="text-label-strong-medium num">0.00</span></li>
          </ul>
        )}
        <div className="lh-send-actions"><Button size="l" onPress={review}>Review</Button></div>
      </div>
      {adding && <NewRecipient isOpen={adding} onClose={() => setAdding(false)} onPick={pick} initialQuery={preset.query ?? ''} />}
    </>
  );
}

// Move money between your own accounts (1.2, named Transfer funds in Figma until Dec 10, 2026): the form, the review and the done step, in one Modal.
export function TransferDialog({ isOpen, onClose, initialStep = 'form' }) {
  const { state, dispatch } = useStore();
  const [step, setStep] = useState(initialStep);
  const [v, setV] = useState({ amount: 10000, from: 'operating', to: initialStep === 'form' ? null : 'reserve', repeat: false, period: 'Monthly', note: '' });
  const [toErr, setToErr] = useState('');
  const [err, setErr] = useState('');
  const [pending, setPending] = useState(false);
  useEffect(() => { if (v.to && v.from === v.to) setV((x) => ({ ...x, to: null })); }, [v.from, v.to]);
  const acc = (x) => state.accounts.find((a) => a.id === x);
  const label = (a) => `${a.name} ${a.id === 'operating' ? '••4417' : '••1794'}`;
  const available = (x) => (x === 'operating' ? acc(x).available : acc(x).balance);
  const submit = (e) => {
    e.preventDefault();
    if (!(v.amount > 0)) { setErr('Enter an amount above 0.'); return; }
    if (v.amount > available(v.from)) { setErr(`That is more than the ${fmt(available(v.from))} USDC available.`); return; }
    if (!v.to) { setToErr('Choose the account to move it to.'); return; }
    setStep('review');
  };
  const confirm = async () => { if (!(await stepUp())) return; setPending(true); setTimeout(() => { dispatch({ type: 'transfer', from: v.from, to: v.to, value: v.amount, note: v.note }); setPending(false); setStep('done'); toast(`Moved ${fmt(v.amount)} USDC to ${acc(v.to).name}`, 'success'); }, 600); };
  let body;
  if (step === 'form') {
    body = (
      <Form onSubmit={submit} validationBehavior="aria">
        <Dialog title="Move money"
          footer={<ButtonGroup><Button slot="close" variant="outlined" tone="secondary" size="m">Cancel</Button><Button type="submit" size="m">Continue</Button></ButtonGroup>}>
          <NumberField label="Amount" suffix="USDC" autoFocus value={v.amount} onChange={(x) => { setV({ ...v, amount: x }); setErr(''); }} isInvalid={!!err} errorMessage={err} formatOptions={{ minimumFractionDigits: 2 }} minValue={0}
            description={`${fmt(acc(v.from).balance)} USDC available`} />
          <Select label="From" items={state.accounts.map((a) => ({ id: a.id, label: `${label(a)}` }))} selectedKey={v.from} onSelectionChange={(x) => setV({ ...v, from: x })} description={`${fmt(acc(v.from).balance)} USDC`} />
          <Select label="To" placeholder="Select an account" items={state.accounts.filter((a) => a.id !== v.from).map((a) => ({ id: a.id, label: label(a) }))} selectedKey={v.to} onSelectionChange={(x) => { setV({ ...v, to: x }); setToErr(''); }} description="Instant, no fee" isInvalid={!!toErr} errorMessage={toErr} />
          <TextField label="Reference" optional placeholder="Shows on both accounts" value={v.note} onChange={(x) => setV({ ...v, note: x })} />
          <Switch leading isSelected={v.repeat} onChange={(x) => setV({ ...v, repeat: x })} description="Repeat this transfer every week or month.">Set up auto transfer</Switch>
          {v.repeat && <Select label="Repeat" items={['Weekly', 'Monthly']} selectedKey={v.period} onSelectionChange={(x) => setV({ ...v, period: x })} />}
        </Dialog>
      </Form>
    );
  } else if (step === 'review') {
    body = (
      <Dialog title="Review transfer"
        footer={<ButtonGroup><Button variant="outlined" tone="secondary" size="m" onPress={() => setStep('form')} isDisabled={pending}>Back</Button><Button size="m" autoFocus onPress={confirm} isPending={pending} pendingLabel="Transferring" leading={IOS ? <Icon name="face-id" size={16} /> : null}>{IOS ? `Transfer ${fmt(v.amount)} USDC` : 'Transfer'}</Button></ButtonGroup>}>
        <Stat value={fmt(v.amount)} description="Runs as soon as you confirm">Amount, USDC</Stat>
        <DescriptionList items={[['From', `${label(acc(v.from))}, Firefly LLC`], ['To', `${label(acc(v.to))}, Firefly LLC`], ['Arrives', 'Instant, as soon as you confirm'], ['Fee', 'No fee'], v.repeat && ['Repeats', v.period]]} />
        <p className="text-body-small lh-secondary">By selecting Transfer, you authorise Lighthouse to move the amount shown above from {acc(v.from).name} to {acc(v.to).name}.</p>
      </Dialog>
    );
  } else {
    body = (
      <Dialog title="Your transfer is done" footer={<ButtonGroup><Button slot="close" size="m" autoFocus>Done</Button></ButtonGroup>}>
        <p className="text-body-large">{fmt(v.amount)} USDC is in {acc(v.to).name} now.</p>
        <DescriptionList items={[['Amount', `${fmt(v.amount)} USDC`], ['From', label(acc(v.from))], ['To', label(acc(v.to))], ['Date', 'Just now']]} />
      </Dialog>
    );
  }
  return (
    <Modal width="m" isOpen={isOpen} onOpenChange={(o) => !o && onClose()} isDismissable={!pending}>
      <div key={step} className="motion-navigate-axis lh-step">{body}</div>
    </Modal>
  );
}
