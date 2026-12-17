import React, { useMemo, useState } from 'react';
import { Button as AriaButton } from 'react-aria-components';
import { Button, cx } from '../serenity/Button.jsx';
import { TextField } from '../serenity/Fields.jsx';
import { EmptyState } from '../serenity/Content.jsx';
import { SegmentedControl, Switch } from '../serenity/Data.jsx';
import { toast } from '../serenity/Overlays.jsx';
import { fmt } from '../format.js';
import { buildContacts } from '../screens/Contacts.jsx';
import { invTotal } from './Money.jsx';
import {
  useApp, Screen, Sheet, Flow, Row, Group, Quick, Chips, Search, Money, Facts, Circle, IconBtn, Option, Result, Status, Skeleton, focusRing,
} from './kit.jsx';

const tryAgain = <Button size="m" variant="outlined" tone="secondary" onPress={() => toast('Trying again')}>Try again</Button>;

// ---------- Bills (Payments on the web) ----------
const BILL_VIEWS = [
  { id: 'pay', label: 'To pay', test: (b) => (b.group === 'inbox' || b.group === 'approval') && b.status !== 'Draft' },
  { id: 'scheduled', label: 'Auto-pay', test: (b) => b.group === 'scheduled' },
  { id: 'paid', label: 'Paid', test: (b) => b.group === 'paid' },
  { id: 'drafts', label: 'Drafts', test: (b) => b.status === 'Draft' },
];
const billNote = (b) => (b.group === 'approval' ? [null] : b.tone === 'red' ? [b.status, 'red'] : b.tone === 'amber' ? [b.status, 'amber'] : b.group === 'paid' ? ['Paid', 'green'] : [b.status]);
export function Bills() {
  const app = useApp();
  const { state } = app;
  const p = app.preset;
  const [view, setView] = useState(p.view || 'pay');
  const [q, setQ] = useState('');
  const v = BILL_VIEWS.find((x) => x.id === view);
  const list = p.load === 'empty' ? [] : state.bills.filter((b) => v.test(b) && (!q || b.vendor.toLowerCase().includes(q.toLowerCase())));
  const late = list.filter((b) => b.tone === 'red');
  const rest = list.filter((b) => b.tone !== 'red');
  const row = (b) => { const [note, tone] = billNote(b); return <Row key={b.id} leading={<Circle icon="file" />} title={b.vendor} sub={`${b.group === 'paid' ? 'Was due' : 'Due'} ${b.due}`} value={fmt(b.amount)} note={note} noteTone={tone} onPress={() => app.open('bill', { id: b.id })} />; };
  return (
    <Screen title="Bills" back actions={<IconBtn icon="upload" label="Upload a bill" onPress={() => toast('The camera opens here, to scan a bill')} />}>
      {p.load === 'loading' ? <Skeleton rows={6} /> : p.load === 'error' ? <EmptyState size="m" icon="cloud-off" title="We couldn’t load your bills" description="Check your connection and try again." action={tryAgain} /> : (
        <>
          <Chips label="View" items={BILL_VIEWS.map((x) => ({ ...x, count: x.id === 'pay' ? state.bills.filter(x.test).length : undefined }))} value={view} onChange={setView} />
          {p.load !== 'empty' && <Search label="Search bills" value={q} onChange={setQ} />}
          {!list.length ? (
            <EmptyState size="m" icon={q ? 'search' : 'check-circle'} title={q ? `No results for “${q}”` : view === 'pay' ? 'You’re all caught up' : 'Nothing here'} description={q ? 'Check the spelling or try another word.' : view === 'pay' ? 'No bills to pay right now.' : 'Bills show up here when there are some.'} />
          ) : view === 'pay' ? (
            <>
              {late.length > 0 && <Group title={`Overdue · ${fmt(late.reduce((s, b) => s + b.amount, 0))}`}>{late.map(row)}</Group>}
              {rest.length > 0 && <Group title="Coming up">{rest.map(row)}</Group>}
            </>
          ) : <Group>{list.map(row)}</Group>}
        </>
      )}
    </Screen>
  );
}

export function BillSheet({ isOpen, onClose, id }) {
  const app = useApp();
  const { state, dispatch } = app;
  const b = state.bills.find((x) => x.id === id) || state.bills[0];
  const [busy, setBusy] = useState(false);
  const paid = b.group === 'paid';
  const pay = async () => {
    setBusy(true); const ok = await app.faceId(); setBusy(false);
    if (!ok) return;
    dispatch({ type: 'bill-pay', id: b.id }); onClose(); toast(`${fmt(b.amount)} USDC paid to ${b.vendor}`, 'success');
  };
  const [note, tone] = billNote(b);
  return (
    <Sheet isOpen={isOpen} onClose={onClose} title="Bill"
      footer={paid ? <Button size="l" variant="outlined" tone="secondary" onPress={() => toast('Receipt saved', 'success')}>Download receipt</Button> : <>
        <Button size="l" isPending={busy} onPress={pay}>Pay {fmt(b.amount)} USDC</Button>
        {b.group !== 'scheduled' && <Button size="l" variant="outlined" tone="secondary" onPress={() => { dispatch({ type: 'bill-schedule', id: b.id }); onClose(); toast(`${b.vendor} is on auto-pay`, 'success', { description: `We pay it on ${b.due}.` }); }}>Pay on the due date</Button>}
      </>}>
      <div className="m-profile">
        <Circle size="l" icon="file" tone={b.tone === 'red' ? 'red' : 'sunken'} />
        <Money value={b.amount} className="text-display-small" />
        <span className="text-body-large">{b.vendor}</span>
        {note && <Status tone={tone === 'red' ? 'red' : tone === 'amber' ? 'amber' : tone === 'green' ? 'green' : 'neutral'}>{note}</Status>}
      </div>
      <Facts items={[['Invoice', b.invoice], ['Due', b.due], paid && ['Paid on', b.paidOn || b.due], ['Pay from', 'Operating ••4417'], ['Fee', 'No fee']]} />
    </Sheet>
  );
}

// ---------- Invoices ----------
const INV_VIEWS = [{ id: 'all', label: 'All' }, { id: 'unpaid', label: 'Unpaid' }, { id: 'overdue', label: 'Overdue' }, { id: 'paid', label: 'Paid' }, { id: 'draft', label: 'Drafts' }];
const INV_ORDER = { overdue: 0, unpaid: 1, draft: 2, paid: 3, cancelled: 4 };
const INV_LABEL = { overdue: ['Overdue', 'red'], unpaid: ['Unpaid', 'azure'], draft: ['Draft', 'neutral'], paid: ['Paid', 'green'], cancelled: ['Cancelled', 'neutral'] };
const isPerson = (name) => name === 'Alex Smith';
export function Invoices() {
  const app = useApp();
  const { state } = app;
  const p = app.preset;
  const [view, setView] = useState(p.view || 'all');
  const all = p.load === 'empty' ? [] : state.invoices.filter((i) => !i.archived);
  const open = all.filter((i) => i.status === 'unpaid' || i.status === 'overdue');
  const overdue = all.filter((i) => i.status === 'overdue');
  const paid = all.filter((i) => i.status === 'paid');
  const sum = (l) => l.reduce((s, i) => s + invTotal(i), 0);
  const list = all.filter((i) => view === 'all' || i.status === view).sort((a, b) => INV_ORDER[a.status] - INV_ORDER[b.status]);
  const actions = <IconBtn icon="plus" label="New invoice" onPress={() => app.open('invoice-new')} />;
  if (p.load === 'loading') return <Screen title="Invoices" back actions={actions}><Skeleton rows={6} /></Screen>;
  if (p.load === 'error') return <Screen title="Invoices" back actions={actions}><EmptyState size="m" icon="cloud-off" title="We couldn’t load your invoices" description="Check your connection and try again." action={tryAgain} /></Screen>;
  if (!all.length) return <Screen title="Invoices" back actions={actions}><EmptyState size="m" icon="file" title="No invoices yet" description="Send an invoice and get paid in USDC, by bank transfer or by card." action={<Button size="m" onPress={() => app.open('invoice-new')}>New invoice</Button>} /></Screen>;
  return (
    <Screen title="Invoices" back actions={actions}>
      <div className="m-tiles" role="group" aria-label="Totals" tabIndex={0}>
        <div className="m-tile"><span className="text-body-medium m-secondary">Outstanding</span><Money value={sum(open)} className="text-body-strong-large m-tile-value" /><span className="text-body-small m-secondary">{open.length} invoices</span></div>
        <div className="m-tile is-danger"><span className="text-body-medium m-secondary">Overdue</span><Money value={sum(overdue)} className="text-body-strong-large m-tile-value" /><span className="text-body-small m-secondary">{overdue.length} invoices</span></div>
        <div className="m-tile"><span className="text-body-medium m-secondary">Paid, last 90 days</span><Money value={sum(paid)} className="text-body-strong-large m-tile-value" /><span className="text-body-small m-secondary">{paid.length} invoices</span></div>
      </div>
      <Chips label="View" items={INV_VIEWS} value={view} onChange={setView} />
      {list.length ? (
        <Group>
          {list.map((i) => (
            <Row key={i.id} leading={<Circle icon={isPerson(i.customer) ? 'user' : 'buildings'} />} title={i.customer}
              sub={`${i.id} · ${i.status === 'paid' ? `Paid ${i.paidOn}` : i.dueNote || `Due ${i.due}`}`} value={fmt(invTotal(i))}
              note={i.status === 'unpaid' ? (i.viewed ? 'Opened' : undefined) : INV_LABEL[i.status][0]} noteTone={i.status === 'overdue' ? 'red' : i.status === 'paid' ? 'green' : undefined}
              onPress={() => app.go(`#/invoices/${i.id}`)} />
          ))}
        </Group>
      ) : <EmptyState size="m" icon="inbox" title={`No ${INV_VIEWS.find((x) => x.id === view).label.toLowerCase()} invoices`} description="Try another view." />}
    </Screen>
  );
}

export function Invoice({ id }) {
  const app = useApp();
  const { state, dispatch } = app;
  const i = state.invoices.find((x) => x.id === id) || state.invoices[0];
  const [sheet, setSheet] = useState(app.preset.sheet || null);
  const amount = invTotal(i);
  const [label, tone] = INV_LABEL[i.status];
  const open = i.status === 'unpaid' || i.status === 'overdue';
  const update = (patch, log, text) => { dispatch({ type: 'invoice-update', id: i.id, patch, log: [log, 'Just now'] }); setSheet(null); toast(text, 'success'); };
  return (
    <Screen title={i.id} sub={i.customer} back actions={<IconBtn icon="more" label="More" onPress={() => setSheet('more')} />}>
      <div className="m-hero">
        <div className="m-badge-row"><Status tone={tone}>{label}</Status>{i.viewed && open && <span className="text-body-small m-secondary">Opened by the customer</span>}</div>
        <Money value={amount} className="text-display-small" />
        <span className={cx('text-body-medium', i.status === 'overdue' ? 'm-danger' : 'm-secondary')}>{i.status === 'paid' ? `Paid on ${i.paidOn}` : i.status === 'draft' ? 'Not sent yet' : `Due ${i.due}${i.dueNote ? `, ${i.dueNote}` : ''}`}</span>
      </div>
      {open && (
        <div className="m-quicks">
          <Quick icon="send" label="Remind" primary={i.status === 'overdue'} onPress={() => update({}, 'Reminder sent', `Reminder sent to ${i.customer}`)} />
          <Quick icon="check-circle" label="Mark paid" onPress={() => setSheet('paid')} />
          <Quick icon="share" label="Share link" onPress={() => toast('Payment link copied', 'success')} />
          <Quick icon="download" label="PDF" onPress={() => toast(`${i.id}.pdf saved`, 'success')} />
        </div>
      )}
      {i.status === 'draft' && <div className="m-inline"><Button size="l" onPress={() => app.open('invoice-new', { draft: i })}>Continue editing</Button><Button size="l" variant="outlined" tone="danger" onPress={() => setSheet('delete')}>Delete</Button></div>}
      <Group title="Items">
        {i.items.map(([what, q, price]) => <Row key={what} title={what} sub={`${q} × ${fmt(price)}`} value={fmt(q * price)} />)}
      </Group>
      <Facts items={[['Bill to', i.customer], ['Issued', i.issued], ['Due', i.due], ['Reminders', i.reminders ? 'On' : 'Off'], ['Paid into', 'Operating ••4417']]} />
      <Group title="Activity" plain>
        <ul className="m-timeline">{i.activity.map(([what, when], n) => <li key={n}><span className="text-body-strong-medium">{what}</span><span className="text-body-small m-secondary">{when}</span></li>)}</ul>
      </Group>
      <Sheet isOpen={sheet === 'paid'} onClose={() => setSheet(null)} title="Mark as paid?" footer={<Button size="l" onPress={() => update({ status: 'paid', paidOn: 'Oct 8, 2026' }, 'Marked as paid', `${i.id} marked as paid`)}>Mark as paid</Button>}>
        <p className="text-body-large">Use this when {i.customer} paid you outside Lighthouse. We stop the reminders and close the payment link.</p>
      </Sheet>
      <Sheet isOpen={sheet === 'delete' || sheet === 'cancel'} onClose={() => setSheet(null)} title={sheet === 'delete' ? 'Delete this draft?' : 'Cancel this invoice?'}
        footer={<Button size="l" tone="danger" onPress={() => { if (sheet === 'delete') { dispatch({ type: 'invoice-delete', id: i.id }); toast('Draft deleted'); app.go('#/invoices'); } else update({ status: 'cancelled' }, 'Cancelled', `${i.id} cancelled`); }}>{sheet === 'delete' ? 'Delete draft' : 'Cancel invoice'}</Button>}>
        <p className="text-body-large">{sheet === 'delete' ? 'The draft is removed for good.' : `${i.customer} can no longer pay it. We tell them it was cancelled.`}</p>
      </Sheet>
      <Sheet isOpen={sheet === 'more'} onClose={() => setSheet(null)} title={i.id}>
        <ul className="m-list">
          <Row leading={<Circle icon="download" />} title="Download PDF" onPress={() => { setSheet(null); toast(`${i.id}.pdf saved`, 'success'); }} />
          <Row leading={<Circle icon="user" />} title={`See ${i.customer}`} chevron onPress={() => { setSheet(null); app.go(`#/customers/${buildContacts(state).find((c) => c.name === i.customer)?.id}`); }} />
          <Row leading={<Circle icon="copy" />} title="Make a copy" onPress={() => { setSheet(null); app.open('invoice-new', { draft: i }); }} />
          {open && <Row leading={<Circle icon="close-circle" tone="red" />} title="Cancel invoice" onPress={() => setSheet('cancel')} />}
        </ul>
      </Sheet>
    </Screen>
  );
}

const TERMS = [{ id: '7', label: 'In 7 days', due: 'Oct 15, 2026' }, { id: '15', label: 'In 15 days', due: 'Oct 23, 2026' }, { id: '30', label: 'In 30 days', due: 'Nov 7, 2026' }];
export function NewInvoiceFlow({ isOpen, onClose, draft, step: step0, customer: customer0, failed }) {
  const app = useApp();
  const { state, dispatch } = app;
  const [step, setStep] = useState(step0 || 'details');
  const [dir, setDir] = useState('forward');
  const [customer, setCustomer] = useState(draft?.customer || customer0 || '');
  const [items, setItems] = useState(draft?.items || []);
  const [term, setTerm] = useState('30');
  const [ways, setWays] = useState({ bank: true, card: true, usdc: true });
  const [reminders, setReminders] = useState(true);
  const [note, setNote] = useState(draft ? 'Thanks for the project. It was a pleasure.' : '');
  const [sheet, setSheet] = useState(null);
  const [item, setItem] = useState({ what: '', q: '1', price: '' });
  const [errors, setErrors] = useState(step0 === 'errors');
  const [fail, setFail] = useState(!!failed);
  const amount = items.reduce((s, [, q, p]) => s + q * p, 0);
  const due = TERMS.find((t) => t.id === term).due;
  const move = (x, d = 'forward') => { setDir(d); setStep(x); };
  const s = step === 'errors' ? 'details' : step;
  const number = `INV-00${35 + state.invoices.filter((i) => i.isNew).length}`;
  const send = () => {
    if (fail) { setFail(false); return toast('We couldn’t send the invoice. Try again', 'danger'); }
    dispatch({ type: 'invoice-save', invoice: { id: number, customer, due, dueNote: `due ${TERMS.find((t) => t.id === term).label.toLowerCase()}`, status: 'unpaid', items, issued: 'Oct 8, 2026', reminders, isNew: true, activity: [['Sent', 'Just now'], ['Created', 'Just now']] } });
    return move('sent');
  };
  const customers = state.customers;
  const back = { payment: 'details', review: 'payment' }[s];
  const footer = {
    details: <Button size="l" onPress={() => (customer && items.length ? move('payment') : setErrors(true))}>Continue</Button>,
    payment: <Button size="l" isDisabled={!Object.values(ways).some(Boolean)} onPress={() => move('review')}>Continue</Button>,
    review: <Button size="l" onPress={send}>Send invoice</Button>,
    sent: <><Button size="l" onPress={() => { onClose(); app.go(`#/invoices/${state.invoices[0].id}`); }}>See invoice</Button><Button size="l" variant="outlined" tone="secondary" onPress={() => toast('Payment link copied', 'success')}>Copy payment link</Button></>,
  }[s];
  return (
    <Flow isOpen={isOpen} onClose={onClose} onBack={back ? () => move(back, 'back') : null} title={s === 'sent' ? 'Invoice sent' : 'New invoice'} step={s} dir={dir} footer={footer}>
      {s !== 'sent' && <div className="m-steps" role="img" aria-label={`Step ${['details', 'payment', 'review'].indexOf(s) + 1} of 3`}>{['details', 'payment', 'review'].map((x, n) => <span key={x} className={n <= ['details', 'payment', 'review'].indexOf(s) ? 'is-done' : undefined} />)}</div>}
      {s === 'details' && (
        <>
          <h2 className="text-subtitle-medium">Who is it for, and what for?</h2>
          <Group title="Bill to">
            <Row leading={<Circle icon={customer ? (isPerson(customer) ? 'user' : 'buildings') : 'user-add'} />} title={customer || 'Choose a customer'} sub={customer ? customers.find((c) => c.name === customer)?.email : undefined} chevron onPress={() => setSheet('customer')} />
          </Group>
          {errors && !customer && <p className="text-body-medium m-error" role="alert">Choose who the invoice is for.</p>}
          <Group title="Items" link="Add item" onLink={() => { setItem({ what: '', q: '1', price: '' }); setSheet('item'); }}>
            {items.length ? items.map(([what, q, price], n) => <Row key={what + n} title={what} sub={`${q} × ${fmt(price)}`} value={fmt(q * price)} onPress={() => setItems(items.filter((_, k) => k !== n))} note="Tap to remove" />)
              : <Row leading={<Circle icon="plus" />} title="Add the first item" sub="A service or a product" onPress={() => setSheet('item')} />}
          </Group>
          {errors && !items.length && <p className="text-body-medium m-error" role="alert">Add at least one item.</p>}
          <Group title="Pay by" plain><Chips label="Due" items={TERMS} value={term} onChange={setTerm} /><p className="text-body-small m-secondary">Due {due}</p></Group>
          {amount > 0 && <Facts items={[['Total', `${fmt(amount)} USDC`]]} />}
        </>
      )}
      {s === 'payment' && (
        <>
          <h2 className="text-subtitle-medium">How can {customer.split(' ')[0]} pay?</h2>
          <div className="m-switches">
            <Switch isSelected={ways.bank} onChange={(v) => setWays({ ...ways, bank: v })} description="1–2 business days">Bank transfer</Switch>
            <Switch isSelected={ways.card} onChange={(v) => setWays({ ...ways, card: v })} description="Right away">Card</Switch>
            <Switch isSelected={ways.usdc} onChange={(v) => setWays({ ...ways, usdc: v })} description="Right away, no fee">USDC from a wallet</Switch>
          </div>
          <div className="m-switches"><Switch isSelected={reminders} onChange={setReminders} description="3 days before it’s due, on the day and 7 days after">Send reminders</Switch></div>
          <Facts items={[['Paid into', 'Operating ••4417'], ['You get', `${fmt(amount)} USDC`]]} />
          <TextField size="l" label="Note for the customer" optional value={note} onChange={setNote} />
        </>
      )}
      {s === 'review' && (
        <>
          <h2 className="text-subtitle-medium">Check it before it goes</h2>
          <article className="m-doc" aria-label="Invoice preview">
            <div className="m-doc-head"><div><p className="text-body-strong-large">Firefly LLC</p><p className="text-body-small m-secondary">Invoice {number}</p></div><Status tone="neutral">Preview</Status></div>
            <div><p className="text-body-small m-secondary">Bill to</p><p className="text-body-strong-medium">{customer}</p><p className="text-body-small m-secondary">{customers.find((c) => c.name === customer)?.email}</p></div>
            {items.map(([what, q, price], n) => <div className="m-doc-line text-body-medium" key={what + n}><span>{what}</span><span className="num">{fmt(q * price)}</span></div>)}
            <div className="m-doc-line m-doc-total text-body-strong-large"><span>Total, USDC</span><span className="num">{fmt(amount)}</span></div>
            <p className="text-body-small m-secondary">Issued Oct 8, 2026 · Due {due}</p>
            {note && <p className="text-body-medium">{note}</p>}
          </article>
          <Facts items={[['Sent to', customers.find((c) => c.name === customer)?.email || customer], ['Ways to pay', [ways.bank && 'Bank transfer', ways.card && 'Card', ways.usdc && 'USDC'].filter(Boolean).join(', ')], ['Reminders', reminders ? 'On' : 'Off']]} />
        </>
      )}
      {s === 'sent' && <Result title={`${number} is on its way`}><p className="text-body-large">{customer} gets an email with a link to pay {fmt(amount)} USDC. We tell you when they open it.</p></Result>}
      <Sheet isOpen={sheet === 'customer'} onClose={() => setSheet(null)} title="Bill to">
        <ul className="m-list">
          {customers.map((c) => <Option key={c.id} leading={<Circle icon={c.company ? 'user' : 'buildings'} />} title={c.name} sub={c.email} isSelected={customer === c.name} onPress={() => { setCustomer(c.name); setSheet(null); }} />)}
          <Row leading={<Circle icon="plus" />} title="New customer" chevron onPress={() => { setSheet(null); app.open('customer-new'); }} />
        </ul>
      </Sheet>
      <Sheet isOpen={sheet === 'item'} onClose={() => setSheet(null)} title="Add item"
        footer={<Button size="l" isDisabled={!item.what.trim() || !(Number(item.price) > 0)} onPress={() => { setItems([...items, [item.what.trim(), Number(item.q) || 1, Number(item.price)]]); setSheet(null); }}>Add item</Button>}>
        <div className="m-form">
          <TextField size="l" label="What is it?" placeholder="Website design" value={item.what} onChange={(v) => setItem({ ...item, what: v })} autoFocus />
          <div className="m-pair">
            <TextField size="l" label="Quantity" inputMode="numeric" value={item.q} onChange={(v) => setItem({ ...item, q: v })} />
            <TextField size="l" label="Price" suffix="USDC" inputMode="decimal" value={item.price} onChange={(v) => setItem({ ...item, price: v })} />
          </div>
        </div>
      </Sheet>
    </Flow>
  );
}

// ---------- Customers ----------
const C_VIEWS = [{ id: 'all', label: 'All' }, { id: 'pay-you', label: 'Pay you' }, { id: 'you-pay', label: 'You pay' }];
const inView = (view) => (c) => view === 'all' || (view === 'pay-you' ? c.type === 'Customer' || c.type === 'Both' : c.type === 'Recipient' || c.type === 'Both');
const roleOf = (c) => ({ Both: 'Pays you and gets paid', Customer: 'Pays you', Recipient: 'You pay them', New: 'New' }[c.type]);
export function Customers() {
  const app = useApp();
  const p = app.preset;
  const [view, setView] = useState(p.view || 'all');
  const [q, setQ] = useState(p.q || '');
  const all = useMemo(() => (p.load === 'empty' ? [] : buildContacts(app.state)), [app.state, p.load]);
  const list = all.filter(inView(view)).filter((c) => !q || c.name.toLowerCase().includes(q.toLowerCase()));
  const actions = <IconBtn icon="plus" label="New customer" onPress={() => app.open('customer-new')} />;
  if (!all.length) return <Screen title="Customers" back actions={actions}><EmptyState size="m" icon="users" title="No customers yet" description="People and companies you pay or invoice show up here." action={<Button size="m" onPress={() => app.open('customer-new')}>New customer</Button>} /></Screen>;
  return (
    <Screen title="Customers" back actions={actions}>
      <Search label="Search customers" value={q} onChange={setQ} />
      <Chips label="View" items={C_VIEWS} value={view} onChange={setView} />
      {list.length ? (
        <Group title={`${list.length} customers`}>
          {list.map((c) => <Row key={c.id} leading={c.photo ? <Circle photo={c.photo} /> : <Circle icon={c.icon} />} title={c.name} sub={roleOf(c)} chevron href={`#/customers/${c.id}`} isNew={c.isNew} />)}
        </Group>
      ) : <EmptyState size="m" icon="search" title={`No results for “${q}”`} description="Check the spelling or try another word." action={<Button size="m" variant="outlined" tone="secondary" onPress={() => setQ('')}>Clear search</Button>} />}
    </Screen>
  );
}

export function Customer({ id }) {
  const app = useApp();
  const all = useMemo(() => buildContacts(app.state), [app.state]);
  const c = all.find((x) => x.id === id) || all[0];
  const openInv = c.invoices.filter((i) => i.status === 'unpaid' || i.status === 'overdue');
  const openBills = c.bills.filter((b) => b.group !== 'paid');
  const paidInv = c.invoices.filter((i) => i.status === 'paid').slice(0, 3);
  return (
    <Screen back largeTitle={false} title={c.name} actions={<IconBtn icon="edit" label="Edit customer" onPress={() => toast('Editing opens here')} />}>
      <div className="m-profile">
        {c.photo ? <Circle size="xl" photo={c.photo} /> : <Circle size="xl" icon={c.icon} tone="sunken" />}
        <h2 className="text-subtitle-large">{c.name}</h2>
        <p className="text-body-medium m-secondary">{[roleOf(c), c.email, c.place].filter(Boolean).join(' · ')}</p>
      </div>
      <div className="m-quicks">
        <Quick icon="send" label="Pay" primary onPress={() => app.open('send', { to: { name: c.name, photo: c.photo, icon: c.icon } })} />
        <Quick icon="file" label="Invoice" onPress={() => app.open('invoice-new', { customer: app.state.customers.some((x) => x.name === c.name) ? c.name : '' })} />
        <Quick icon="mail" label="Email" onPress={() => toast(c.email ? `Email to ${c.email} opens here` : 'No email saved yet')} />
      </div>
      {(openInv.length > 0 || openBills.length > 0) && (
        <Group title="Open now">
          {openInv.map((i) => <Row key={i.id} leading={<Circle icon="file" tone={i.status === 'overdue' ? 'red' : undefined} />} title={`Owes you · ${i.id}`} sub={i.dueNote || `Due ${i.due}`} value={fmt(invTotal(i))} href={`#/invoices/${i.id}`} />)}
          {openBills.map((b) => <Row key={b.id} leading={<Circle icon="receipt" tone={b.tone === 'red' ? 'red' : undefined} />} title={`You owe · ${b.invoice}`} sub={`Due ${b.due}`} value={fmt(b.amount)} onPress={() => app.open('bill', { id: b.id })} />)}
        </Group>
      )}
      <Group title="How you pay them" plain><Facts items={c.pay ? c.pay.rows : [['Method', 'Not set yet']]} /></Group>
      {(paidInv.length > 0 || c.sent.length > 0) && (
        <Group title="Last payments">
          {c.sent.map((r) => <Row key={r.id} leading={<Circle icon="arrow-up-right" />} title="You paid" sub={r.when} value={`−${fmt(r.amount)}`} />)}
          {paidInv.map((i) => <Row key={i.id} leading={<Circle icon="arrow-down-left" tone="green" />} title={`Paid you · ${i.id}`} sub={i.paidOn} value={`+${fmt(invTotal(i))}`} valueTone="in" href={`#/invoices/${i.id}`} />)}
        </Group>
      )}
    </Screen>
  );
}

export function NewCustomerSheet({ isOpen, onClose }) {
  const { dispatch } = useApp();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [kind, setKind] = useState('company');
  return (
    <Sheet isOpen={isOpen} onClose={onClose} title="New customer" tall
      footer={<Button size="l" isDisabled={!name.trim()} onPress={() => { dispatch({ type: 'customer-create', customer: { name: name.trim(), email: email.trim(), place: '', company: kind === 'person' ? name.trim() : undefined } }); onClose(); toast(`${name.trim()} added`, 'success'); }}>Save customer</Button>}>
      <div className="m-form">
        <TextField size="l" label="Name" value={name} onChange={setName} autoFocus />
        <TextField size="l" label="Email" optional type="email" description="Invoices go to this address." value={email} onChange={setEmail} />
      </div>
      <ul className="m-list">
        <Option title="A company" isSelected={kind === 'company'} onPress={() => setKind('company')} />
        <Option title="A person" isSelected={kind === 'person'} onPress={() => setKind('person')} />
      </ul>
    </Sheet>
  );
}

// ---------- Tasks ----------
export function Tasks() {
  const app = useApp();
  const { state } = app;
  const p = app.preset;
  const [view, setView] = useState(p.view || 'todo');
  const todo = p.load === 'empty' ? [] : state.tasks.filter((t) => t.status === 'To do');
  const review = state.tasks.filter((t) => t.status === 'In review');
  const done = state.completedTasks;
  const views = [{ id: 'todo', label: `To do ${todo.length}` }, { id: 'review', label: `In review ${review.length}` }, { id: 'done', label: `Done ${done.length}` }];
  return (
    <Screen title="Tasks" sub="Things Lighthouse needs from you" back>
      <SegmentedControl size="m" label="Status" items={views} value={view} onChange={setView} />
      {view === 'todo' && (todo.length ? (
        <Group>{todo.map((t) => <Row key={t.id} leading={<Circle icon={t.icon} tone={t.warn ? 'amber' : undefined} />} title={t.title} sub={`${t.meta} · ${t.type}`} value={t.amount ? fmt(t.amount) : undefined} onPress={() => app.open('task', { id: t.id })} />)}</Group>
      ) : <EmptyState size="m" icon="check-circle" title="You’re all caught up" description="Nothing to do right now. We tell you when something comes up." />)}
      {view === 'review' && <Group>{review.map((t) => <Row key={t.id} leading={<Circle icon={t.icon} />} title={t.title} sub={`${t.meta} · ${t.type}`} value={t.amount ? fmt(t.amount) : undefined} onPress={() => app.open('task', { id: t.id })} />)}</Group>}
      {view === 'done' && <Group>{done.map((t) => <Row key={t.id} leading={<Circle icon={t.icon || 'check-circle'} tone="green" />} title={t.title} sub={`${t.date} · ${t.result}`} value={t.amount ? fmt(t.amount) : undefined} />)}</Group>}
    </Screen>
  );
}

const TASK_COPY = {
  upload: ['Send a bill or a bank statement from the last 3 months. It has to show your name and your address.', 'Send document', 'We reply by Sep 15, 2026'],
  verify: ['Once a year we check it’s still you. You need your ID and about 2 minutes.', 'Start', 'We reply by Sep 30, 2026'],
  activate: ['Type the last 4 digits printed on the card that arrived.', 'Activate card'],
  answer: ['Three short questions about the payment of 18.20 USDC at Grab, so we can ask for your money back.', 'Send answers', 'We reply by Sep 24, 2026'],
  deposit: ['25,000.00 USDC arrived on Sep 1, 2026. Tell us where it came from, so we can add it to your balance.', 'Send details', 'We reply by Sep 17, 2026'],
  tax: ['Tell us the country where you pay tax this year.', 'Confirm', 'We reply by Oct 3, 2026'],
};
export function TaskSheet({ isOpen, onClose, id }) {
  const app = useApp();
  const { state, dispatch } = app;
  const [task] = useState(() => state.tasks.find((t) => t.id === id) || state.tasks[0]);
  const [value, setValue] = useState('');
  const [error, setError] = useState(null);
  const [answers, setAnswers] = useState({});
  if (!task) return null;
  if (task.status === 'In review') {
    return <Sheet isOpen={isOpen} onClose={onClose} title={task.title} footer={<Button size="l" variant="outlined" tone="secondary" onPress={() => app.open('help-message')}>Ask about this</Button>}>
      <div className="m-profile"><Circle size="l" icon={task.icon} tone="sunken" /><Status tone="neutral">In review</Status></div>
      <p className="text-body-large m-center">We have what we need and are looking at it. {task.meta}. You don’t need to do anything.</p>
      <Facts items={[['Kind', task.type], task.amount && ['Amount', `${fmt(task.amount)} USDC`]]} />
    </Sheet>;
  }
  const [copy, cta, reply] = TASK_COPY[task.action] || TASK_COPY.upload;
  const ready = { upload: !!value, activate: value.length === 4, answer: Object.keys(answers).length === 3, deposit: !!value, tax: !!value.trim(), verify: true }[task.action];
  const submit = () => {
    if (task.action === 'activate') {
      if (value !== '3745') return setError('Those digits don’t match the card. Check and try again.');
      dispatch({ type: 'task-resolve', id: task.id, result: 'Physical card ••3745', status: 'Done', tone: 'green' });
      onClose(); return toast('Spare card activated', 'success');
    }
    dispatch({ type: 'task-move', id: task.id, meta: reply, title: task.action === 'upload' ? 'Proof of address' : undefined });
    onClose(); return toast('Sent. We’re looking at it', 'success', { description: reply });
  };
  const questions = [['Did you take this ride?', ['Yes', 'No']], ['Were you charged the right amount?', ['Yes', 'No, too much']], ['Did you contact Grab?', ['Yes', 'Not yet']]];
  return (
    <Sheet isOpen={isOpen} onClose={onClose} title={task.title} tall={task.action === 'answer'} footer={<Button size="l" isDisabled={!ready} onPress={submit}>{cta}</Button>}>
      <p className="text-body-large">{copy}</p>
      <p className={cx('text-body-medium', task.warn ? 'm-danger' : 'm-secondary')}>{task.meta}</p>
      {task.action === 'upload' && (value
        ? <ul className="m-list"><Row leading={<Circle icon="file" tone="green" />} title={value} sub="Ready to send" note="Remove" onPress={() => setValue('')} /></ul>
        : <ul className="m-list"><Row leading={<Circle icon="camera" />} title="Take a photo" chevron onPress={() => setValue('Photo, Dec 16, 2026.jpg')} /><Row leading={<Circle icon="folder" />} title="Choose a file" chevron onPress={() => setValue('bank-statement-november.pdf')} /></ul>)}
      {task.action === 'activate' && <TextField size="l" label="Last 4 digits" inputMode="numeric" maxLength={4} value={value} onChange={(v) => { setValue(v.replace(/\D/g, '')); setError(null); }} isInvalid={!!error} errorMessage={error} description="Prototype: the digits are 3745." />}
      {task.action === 'answer' && questions.map(([question, opts], n) => (
        <Group key={question} title={question}>{opts.map((o) => <Option key={o} title={o} isSelected={answers[n] === o} onPress={() => setAnswers({ ...answers, [n]: o })} />)}</Group>
      ))}
      {task.action === 'deposit' && <ul className="m-list">{['A customer paid me', 'My own savings', 'I sold something', 'Something else'].map((o) => <Option key={o} title={o} isSelected={value === o} onPress={() => setValue(o)} />)}</ul>}
      {task.action === 'tax' && <TextField size="l" label="Country" placeholder="Singapore" value={value} onChange={setValue} />}
    </Sheet>
  );
}

// ---------- Expenses ----------
export function Expenses() {
  const app = useApp();
  const { state } = app;
  return (
    <Screen title="Expenses" sub="Costs you paid yourself" back actions={<IconBtn icon="plus" label="Submit an expense" onPress={() => app.open('expense')} />}>
      <Group title="In review">
        {state.expenses.map((e) => <Row key={e.id} leading={<Circle icon="receipt" />} title={e.merchant} sub={`${e.category} · ${e.submitted}`} value={fmt(e.amount)} isNew={e.isNew} />)}
      </Group>
      <AriaButton className={(s) => cx('m-link text-body-strong-medium', focusRing(s))} onPress={() => app.open('expense')}>Submit another expense</AriaButton>
    </Screen>
  );
}
export function ExpenseSheet({ isOpen, onClose }) {
  const { dispatch } = useApp();
  const [merchant, setMerchant] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Travel');
  return (
    <Sheet isOpen={isOpen} onClose={onClose} title="Submit an expense" tall
      footer={<Button size="l" isDisabled={!merchant.trim() || !(Number(amount) > 0)} onPress={() => { dispatch({ type: 'expense', merchant: merchant.trim(), value: Number(amount), category }); onClose(); toast('Expense submitted', 'success'); }}>Submit expense</Button>}>
      <div className="m-form">
        <TextField size="l" label="Where did you pay?" value={merchant} onChange={setMerchant} autoFocus />
        <TextField size="l" label="Amount" suffix="USDC" inputMode="decimal" value={amount} onChange={setAmount} />
      </div>
      <Chips label="Category" items={['Travel', 'Meals', 'Office supplies', 'Software'].map((c) => ({ id: c, label: c }))} value={category} onChange={setCategory} />
    </Sheet>
  );
}
