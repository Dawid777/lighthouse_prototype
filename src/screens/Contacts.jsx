import React, { useMemo, useState } from 'react';
import { Form } from 'react-aria-components';
import { Button, ButtonGroup, ButtonIcon, Link, cx } from '../serenity/Button.jsx';
import { TextField, Select } from '../serenity/Fields.jsx';
import { Dialog, Modal, toast } from '../serenity/Overlays.jsx';
import { Stat, DescriptionList, EmptyState } from '../serenity/Content.jsx';
import { Header, Table, Tone, SegmentedControl, H2 } from '../serenity/Data.jsx';
import { GridList, GridListItem } from '../serenity/GridList.jsx';
import { RowList, Named } from '../serenity/RowList.jsx';
import { TableBar } from '../serenity/TableBar.jsx';
import { PageActions } from '../serenity/PageActions.jsx';
import { useHeaderSearch } from '../serenity/HeaderSearch.jsx';
import { useStore } from '../data.js';
import { fmt } from '../format.js';
import { IOS } from '../platform.js';
import { useMedia, usePreset, useWide } from '../hooks.js';
import { PEOPLE } from './Home.jsx';
import { Icon } from '../icons.jsx';
import { DockedAside, navAside, OpenRow } from '../serenity/Aside.jsx';

// Customers (Figma 👷 Design: Customers, section 1. Customers (Lighthouse 2.0); built as Contacts Dec 11, 2026, renamed Customers
// Dec 14, 2026): one list of the companies and people you pay or invoice. It replaces Invoices › Customers (2A). Type is never chosen by hand: a contact is
// a Customer once you invoice them, a Recipient once you pay them (a bill, a transfer, a Lighthouse account), Both when both.
// Routes: #/customers (All), #/customers/pay-you, #/customers/you-pay, #/customers/<id>; the old #/contacts addresses and the old
// view ids (customers, recipients) redirect.
const go = (h) => { location.hash = h; };
// Dec 14, 2026 (decision 3A): the views say who pays whom, so no view repeats the tab's name.
export const VIEWS = [{ id: 'all', label: 'All' }, { id: 'pay-you', label: 'Pay you' }, { id: 'you-pay', label: 'You pay' }];
const OLD_VIEWS = { customers: 'pay-you', recipients: 'you-pay' };
export const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const invTotal = (inv) => inv.items.reduce((s, [, q, p]) => s + q * p, 0);
const hash = (s) => [...s].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);

// How you pay them: the Lighthouse account of a person on Lighthouse (free, about a minute), a bank account or a USDC wallet.
// Prototype data: the account endings are placeholders, the Figma ones where Figma names them.
const PAY = {
  'Acme Corp': ['Bank transfer, SGD', 'OCBC ••6021', 'Acme Corp Pte Ltd'],
  'Orion Labs': ['Bank transfer, EUR', 'Bank ••3318', 'Orion Labs GmbH'],
  'Northwind Traders': ['Bank transfer, SGD', 'Bank ••8810', 'Northwind Traders Pte Ltd'],
  'Cold Brew Co.': ['USDC on Base', 'USDC ••9f2a', 'Cold Brew Co.'],
  Singtel: ['Bank transfer, SGD', 'Bank ••4471', 'Singapore Telecommunications Ltd'],
};
const payOf = (c) => {
  if (c.lighthouse) return { short: 'Lighthouse', rows: [['Method', 'Lighthouse account'], ['Arrives', 'In about a minute'], ['Fee', 'Free']] };
  if (c.payMethod) return { short: c.payMethod, rows: [['Method', c.payMethod]] };
  const known = PAY[c.name];
  if (known) return { short: known[1], rows: [['Method', known[0]], ['Account', known[1]], ['Account name', known[2]]] };
  if (c.recipient) { const end = String(1000 + (hash(c.name) % 9000)); return { short: `Bank ••${end}`, rows: [['Method', 'Bank transfer, SGD'], ['Account', `Bank ••${end}`], ['Account name', c.name]] }; }
  return null;
};

// Every contact, built from what the prototype already knows: customers and their invoices, the vendors of bills, the
// recipients of transfers, the people on Lighthouse (Send money) and the contacts added here.
export function buildContacts(state) {
  const map = new Map();
  const add = (name, patch) => {
    const c = map.get(name) || { id: slug(name), name, kind: 'company', invoices: [], bills: [], sent: [] };
    Object.assign(c, patch || {});
    map.set(name, c);
    return c;
  };
  state.customers.forEach((c) => add(c.name, { email: c.email, place: c.place, kind: c.company ? 'person' : 'company', customer: true }));
  state.invoices.forEach((i) => { if (i.customer && i.status !== 'draft') add(i.customer, { customer: true }).invoices.push(i); });
  state.bills.forEach((b) => add(b.vendor, { recipient: true }).bills.push(b));
  state.recipients.forEach((r) => add(r.name, { recipient: true }).sent.push(r));
  PEOPLE.forEach((p) => add(p.full, { kind: 'person', photo: p.photo, lighthouse: true, recipient: true, personId: p.id }));
  (state.contacts || []).forEach((c) => add(c.name, { ...c, isNew: true }));
  return [...map.values()].map((c) => {
    const owes = c.invoices.filter((i) => i.status === 'unpaid' || i.status === 'overdue').reduce((s, i) => s + invTotal(i), 0);
    const youOwe = c.bills.filter((b) => b.group !== 'paid').reduce((s, b) => s + b.amount, 0);
    const type = c.customer && c.recipient ? 'Both' : c.customer ? 'Customer' : c.recipient ? 'Recipient' : 'New';
    const short = c.kind === 'person' ? c.name.split(' ')[0] : c.name.replace(/ (Ltd|Inc|LLC|Corp\.?)$/, '');
    return { ...c, owes, youOwe, type, short, pay: payOf(c), icon: c.kind === 'person' ? 'user' : 'buildings' };
  }).sort((a, b) => a.name.localeCompare(b.name));
}
export function useContacts() {
  const { state } = useStore();
  return useMemo(() => buildContacts(state), [state]);
}
const inView = (view) => (c) => view === 'all' || (view === 'pay-you' ? c.type === 'Customer' || c.type === 'Both' : c.type === 'Recipient' || c.type === 'Both');

// #/contacts/… (the name until Dec 14, 2026) opens the same place under #/customers/….
export function ToCustomers({ parts = [] }) {
  React.useEffect(() => { location.replace(`#/customers${parts.length ? `/${parts.join('/')}` : ''}`); }, [parts.join('/')]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

// Dec 14, 2026 (exploration F chosen, after Mercury Recipients, in the look of the 2.0 tables): from 1024 a customer opens in
// the docked panel beside the table (as Cards, Tasks, Transactions and Payments); its page is #/customers/<id>/page. Below
// 1024 and on iOS a customer opens its page at #/customers/<id>.
const dockedNow = () => !IOS && window.matchMedia('(min-width: 1024px)').matches;
// The list stays mounted while a customer opens beside it (the page keeps its key), so the view the hash names is applied
// here, and closing the panel goes back to the view it was opened from.
const lastView = { id: 'all', closing: false };
const viewHash = (v) => (v === 'all' ? '#/customers' : `#/customers/${v}`);
export function Contacts({ parts = [], preset: initial }) {
  const preset = usePreset('customers', initial) || {};
  const docked = useWide() && !IOS;
  const [a0, a1] = parts;
  const a = OLD_VIEWS[a0] || a0;
  React.useEffect(() => { if (OLD_VIEWS[a0]) history.replaceState(null, '', `#/customers/${OLD_VIEWS[a0]}`); }, [a0]);
  const isView = !a || VIEWS.some((v) => v.id === a);
  if (!isView && (!docked || a1 === 'page')) return <Contact id={a} />;
  const openId = isView ? undefined : a;
  return (
    <>
      <OpenRow id={docked ? openId : undefined}><ContactList view0={isView ? a || 'all' : lastView.id} viewFromHash={isView ? a || 'all' : null} preset={preset} openId={openId} /></OpenRow>
      {docked && <ContactAside id={openId} />}
    </>
  );
}

// The last payment either way, from what the prototype knows: what you sent them, a bill you paid, an invoice they paid.
function lastPayment(c) {
  if (c.sent.length) return `You paid ${c.sent[0].when}`;
  const bill = c.bills.find((b) => b.group === 'paid');
  if (bill) return `You paid ${bill.paidOn || bill.due}`;
  const inv = c.invoices.find((i) => i.status === 'paid');
  if (inv) return `Paid you ${inv.paidOn}`;
  return 'Never';
}
const payHref = (c) => `#/transactions/send/${c.personId || c.id}`;
const canPay = (c) => c.recipient || !c.customer;

// 1.0 Customers (Dec 14, 2026, exploration F after Mercury in the look of the 2.0 tables): New customer and the search in the
// header (Serenity 2.0 Tables 1.4), the views (All, Pay you, You pay), the count and the table: Type first (as Status in the
// other 2.0 tables), Name, How you pay them, Last payment and Pay / Invoice in the row. No balances: what is owed lives in
// Invoices and Payments, and the open customer's panel links to it. Below 768 the 2.0 rows with the last payment under the name.
function ContactList({ view0, viewFromHash, preset, openId }) {
  const roomy = useMedia('(min-width: 768px)');
  const wide1024 = useMedia('(min-width: 1024px)');
  const all = useContacts();
  const [view, setView] = useState(view0);
  const search = useHeaderSearch({ label: 'Search customers', placeholder: 'Search customers', query: preset.query });
  const { q } = search;
  const [adding, setAdding] = useState(!!preset.newOpen);
  const empty = !!preset.empty;
  const list = empty ? [] : all.filter(inView(view)).filter((c) => `${c.name} ${c.email || ''}`.toLowerCase().includes(q.toLowerCase()));
  React.useEffect(() => {
    if (!viewFromHash) return;
    // Closing the panel lands on #/customers (so the slide-out starts at once); the view it was opened from stays.
    if (lastView.closing) { lastView.closing = false; if (lastView.id !== 'all') history.replaceState(null, '', viewHash(lastView.id)); return; }
    setView(viewFromHash);
  }, [viewFromHash]);
  lastView.id = view;
  const changeView = (v) => { setView(v); history.replaceState(null, '', viewHash(v)); };
  const openRow = (k) => (dockedNow() ? navAside : go)(`#/customers/${k}`);
  const slim = wide1024 && !!openId; // as Figma 1.0.d: How you pay them hides while the panel is open
  const noneYet = <EmptyState title="No customers yet" description="Add the people and companies you pay or send invoices to." action={<Button size="s" variant="outlined" tone="secondary" onPress={() => setAdding(true)}>New customer</Button>} />;
  const noMatch = <EmptyState title={`No results for “${q}”`} description="Check the spelling or try another word." action={<Button size="s" variant="outlined" tone="secondary" onPress={search.clear}>Clear search</Button>} />;
  const rows = list.map((c) => ({
    id: c.id, Status: <Tone tone="neutral">{c.type}</Tone>, StatusText: c.type, Name: <Named icon={c.icon}>{c.name}</Named>, NameText: c.name,
    Pay: c.pay ? c.pay.short : <span className="lh-secondary">Not added</span>, PayText: c.pay ? c.pay.short : 'Not added',
    Last: lastPayment(c), LastText: lastPayment(c),
    Actions: (
      <span className="lh-row-acts">
        {canPay(c) && <ButtonIcon size="xxs" isSquare={false} aria-label={`Pay ${c.name}`} onPress={() => go(payHref(c))}><Icon name="send" size={16} /></ButtonIcon>}
        {c.customer && <ButtonIcon size="xxs" isSquare={false} aria-label={`Invoice ${c.name}`} onPress={() => go(`#/invoices/new/${c.id}`)}><Icon name="file" size={16} /></ButtonIcon>}
      </span>
    ),
    ActionsText: [canPay(c) && 'Pay', c.customer && 'Invoice'].filter(Boolean).join(', '),
  }));
  return (
    <>
      {/* Lighthouse 2.0 (user, Dec 14, 2026): from 1024 up the views sit in the PageHeader title row, centred (Serenity PageHeader Navigation); below 1024 in their own row under the title. */}
      <Header inline togglesCentred title="Customers" toggles={wide1024 && !IOS && !empty ? <TableBar part="views" views={VIEWS} value={view} onChange={changeView} /> : undefined}
        actions={<PageActions primaryIcon tools={empty ? null : search.tool}
        more={empty ? [] : [{ id: 'export', label: 'Export as CSV', icon: 'download', onPress: () => toast('Customers exported', 'success', { description: `${list.length} rows as CSV` }) }]}
        primary={{ id: 'new', label: 'New customer', icon: 'plus', onPress: () => setAdding(true) }} />} />
      {empty ? <div className="lh-section">{noneYet}</div> : (
        <div className="lh-section lh-stack">
          {IOS ? <SegmentedControl label="View" items={VIEWS} value={view} onChange={changeView} />
            : !wide1024 && <div className="lh-views-row"><TableBar part="views" views={VIEWS} value={view} onChange={changeView} /></div>}
          {search.rowBare}
          {/* No count over No results (Serenity 2.0 Tables 1.5, Figma 1.0.c): the EmptyState says it. */}
          <p className={cx('text-body-small lh-secondary', q && !list.length && 'lh-visually-hidden')} aria-live="polite">{list.length} {list.length === 1 ? 'customer' : 'customers'}</p>
          {IOS || !roomy
            ? (list.length
              ? <RowList id="contacts" label="Customers" onAction={(k) => go(`#/customers/${k}`)}
                  items={list.map((c) => ({ id: c.id, status: c.type, tone: 'neutral', icon: c.icon, title: c.name, sub: lastPayment(c) === 'Never' ? (c.pay ? c.pay.short : 'No payment details') : lastPayment(c) }))} />
              : (q ? noMatch : noneYet))
            : <Table variant="lh2" label="Customers" rows={rows} onAction={openRow} currentKey={openId} empty={q ? noMatch : noneYet}
                columns={[{ id: 'Status', label: 'Type', width: wide1024 ? '14%' : '17%' }, { label: 'Name', strong: true, width: wide1024 ? '30%' : '35%' },
                  wide1024 && !slim && { id: 'Pay', label: 'How you pay them', muted: true, width: '20%' }, { id: 'Last', label: 'Last payment', muted: true, width: wide1024 ? '22%' : '28%' },
                  { id: 'Actions', label: 'Actions', align: 'end' }].filter(Boolean)} />}
        </div>
      )}
      <NewContactDialog isOpen={adding} onOpenChange={setAdding} />
    </>
  );
}

// From 1024 the customer opens beside the table (DockedAside, as Transactions and Payments): what they are and how to reach
// them, how you pay them, what is open now (each a link to its invoice or bill) and the last payments; Pay and Invoice in
// the footer; Open customer page for the whole record.
function ContactAside({ id }) {
  const all = useContacts();
  const c = id && all.find((x) => x.id === id);
  const close = () => { lastView.closing = true; navAside('#/customers'); };
  const typeText = c && { Both: 'Pays you and gets paid', Customer: 'Pays you', Recipient: 'Gets paid', New: 'No payments or invoices yet' }[c.type];
  const open = c ? [
    ...c.invoices.filter((i) => i.status === 'unpaid' || i.status === 'overdue').map((i) => ({ id: i.id, href: `#/invoices/${i.id}`, label: `${i.id}, due ${i.due}`, value: fmt(invTotal(i)) })),
    ...c.bills.filter((b) => b.group !== 'paid').map((b) => ({ id: `b-${b.id}`, href: `#/payments/${b.id}`, label: `Bill ${b.invoice}, due ${b.due}`, value: fmt(b.amount) })),
  ] : [];
  const paid = c ? [
    ...c.invoices.filter((i) => i.status === 'paid').map((i) => ({ id: i.id, label: `Paid you, ${i.paidOn}`, value: fmt(invTotal(i)) })),
    ...c.sent.map((r) => ({ id: `s-${r.id}`, label: `You paid, ${r.when}`, value: fmt(r.amount) })),
    ...c.bills.filter((b) => b.group === 'paid').map((b) => ({ id: `p-${b.id}`, label: `You paid, ${b.paidOn || b.due}`, value: fmt(b.amount) })),
  ].slice(0, 3) : [];
  const footer = c && (
    <ButtonGroup>
      {canPay(c) && <Button size="m" onPress={() => go(payHref(c))}>Pay</Button>}
      {c.customer && <Button size="m" variant={canPay(c) ? 'outlined' : undefined} tone={canPay(c) ? 'secondary' : undefined} onPress={() => go(`#/invoices/new/${c.id}`)}>Invoice</Button>}
    </ButtonGroup>
  );
  return (
    <DockedAside id={c ? c.id : undefined} title={c && c.name} titleId="ct-aside-title" onClose={close} footer={footer}>
      {c && (
        <>
          <div className="lh-stack-s">
            <div><Tone tone="neutral">{c.type}</Tone></div>
            <p className="text-body-medium lh-secondary">{[typeText, c.email, c.place, c.lighthouse && !c.email ? 'On Lighthouse' : null].filter(Boolean).join(' · ')}</p>
          </div>
          <section className="lh-aside-sec" aria-labelledby="ct-a-pay"><h3 id="ct-a-pay" className="text-label-strong-medium">How you pay them</h3>
            {c.pay ? <DescriptionList items={c.pay.rows} /> : <p className="text-body-medium lh-secondary">No payment details yet. Add them the first time you pay them.</p>}
          </section>
          {open.length > 0 && (
            <section className="lh-aside-sec" aria-labelledby="ct-a-open"><h3 id="ct-a-open" className="text-label-strong-medium">Open now</h3>
              <ul className="lh-aside-list">{open.map((o) => <li key={o.id}><a className="lh-aside-link lh-focus-link text-body-medium" href={o.href}><span className="lh-secondary">{o.label}</span><span className="num">{o.value} ›</span></a></li>)}</ul>
            </section>
          )}
          <section className="lh-aside-sec" aria-labelledby="ct-a-paid"><h3 id="ct-a-paid" className="text-label-strong-medium">Last payments</h3>
            {paid.length ? <ul className="lh-aside-list">{paid.map((o) => <li key={o.id} className="text-body-medium"><span className="lh-secondary">{o.label}</span><span className="num">{o.value}</span></li>)}</ul>
              : <p className="text-body-medium lh-secondary">No payments yet.</p>}
          </section>
          <div><Link href={`#/customers/${c.id}/page`}>Open customer page</Link></div>
        </>
      )}
    </DockedAside>
  );
}

// 1.2 New contact (Figma 1366:9301): Company or Person, the name, email, country, the optional address and how to pay them.
// No type to pick: it follows what you do with the contact.
export function NewContactDialog({ isOpen, onOpenChange, initialName = '', onAdded }) {
  const { dispatch } = useStore();
  const blank = { kind: 'Company', name: initialName, email: '', country: 'Singapore', address: '', pay: null };
  const [v, setV] = useState(blank);
  const [tried, setTried] = useState(false);
  React.useEffect(() => { if (isOpen) { setV({ ...blank, name: initialName }); setTried(false); } }, [isOpen, initialName]); // eslint-disable-line react-hooks/exhaustive-deps
  const nameErr = tried && !v.name.trim() ? `Enter the ${v.kind === 'Company' ? 'company name' : 'full name'}.` : undefined;
  const emailErr = tried && !/@/.test(v.email) ? 'Enter an email address, like name@company.com.' : undefined;
  const save = (e) => {
    e.preventDefault(); setTried(true);
    if (!v.name.trim() || !/@/.test(v.email)) return;
    dispatch({ type: 'contact-create', contact: { name: v.name.trim(), email: v.email.trim(), place: v.country, kind: v.kind === 'Person' ? 'person' : 'company', payMethod: v.pay || undefined } });
    onAdded && onAdded(v.name.trim());
    onOpenChange(false);
    toast('Customer added', 'success', { description: v.name.trim() });
  };
  return (
    <Modal isOpen={isOpen} onOpenChange={onOpenChange} width="m">
      <Form onSubmit={save} validationBehavior="aria">
        <Dialog title="New customer" footer={<ButtonGroup><Button slot="close" variant="outlined" tone="secondary" size="m">Cancel</Button><Button type="submit" size="m">Save customer</Button></ButtonGroup>}>
          <SegmentedControl label="Customer type" items={['Company', 'Person']} value={v.kind} onChange={(x) => setV({ ...v, kind: x })} />
          <TextField label={v.kind === 'Company' ? 'Company name' : 'Full name'} size="l" autoFocus value={v.name} onChange={(x) => setV({ ...v, name: x })} isInvalid={!!nameErr} errorMessage={nameErr} />
          <TextField label="Email" type="email" size="l" value={v.email} onChange={(x) => setV({ ...v, email: x })} isInvalid={!!emailErr} errorMessage={emailErr} />
          <Select label="Country" size="l" items={['Singapore', 'United Arab Emirates', 'United Kingdom', 'United States', 'Germany', 'Portugal', 'Poland']} selectedKey={v.country} onSelectionChange={(x) => setV({ ...v, country: x })} />
          <TextField label="Address" optional size="l" placeholder="e.g. 10 Anson Road, Singapore" value={v.address} onChange={(x) => setV({ ...v, address: x })} />
          <Select label="How to pay them" optional size="l" placeholder="Add later" items={['Bank account', 'USDC wallet', 'Lighthouse account']} selectedKey={v.pay} onSelectionChange={(x) => setV({ ...v, pay: x })}
            description="A bank account, USDC wallet or Lighthouse account." />
        </Dialog>
      </Form>
    </Modal>
  );
}

// 1.1 Contact (Figma 1365:9918): Send money and New invoice; one big number (what they owe you, or what you owe them);
// Details, How you pay them and Activity (their invoices, your bills from them and what you sent them, in one list).
function Contact({ id }) {
  const all = useContacts();
  const c = all.find((x) => x.id === id);
  if (!c) {
    return (
      <>
        <Header title="Customer" crumbs={[{ label: 'Customers', href: '#/customers' }, { label: 'Customer' }]} />
        <div className="lh-section"><EmptyState title="This customer isn’t here any more" description="It may have been deleted." action={<Button size="s" variant="outlined" tone="secondary" href="#/contacts">Go to Customers</Button>} /></div>
      </>
    );
  }
  const big = c.owes ? [c.owes, 'Owes you, USDC'] : c.youOwe ? [c.youOwe, 'You owe, USDC'] : [0, 'Owes you, USDC'];
  const desc = [c.email, c.place].filter(Boolean).join(' · ') || (c.lighthouse ? 'On Lighthouse' : '');
  const typeText = { Both: 'Customer and recipient', Customer: 'Customer', Recipient: 'Recipient', New: 'No payments or invoices yet' }[c.type];
  const other = c.owes ? ['You owe', `${fmt(c.youOwe)} USDC`] : ['Owes you', `${fmt(c.owes)} USDC`];
  const activity = [
    ...c.invoices.map((i) => ({ id: i.id, href: `#/invoices/${i.id}`, title: i.id, desc: `Invoice · ${i.status === 'paid' ? `Paid ${i.paidOn}` : i.status === 'overdue' ? `${i.dueNote}, due ${i.due}` : i.status === 'cancelled' ? 'Cancelled' : `due ${i.due}`}`, value: `${fmt(invTotal(i))} USDC` })),
    ...c.bills.map((b) => ({ id: `bill-${b.id}`, href: `#/payments/${b.id}`, title: b.invoice, desc: `Bill · ${b.group === 'paid' ? `Paid ${b.paidOn || b.due}` : b.group === 'scheduled' ? `Auto-pay ${b.due}` : `due ${b.due}`}`, value: `−${fmt(b.amount)} USDC` })),
    ...c.sent.map((r) => ({ id: `sent-${r.id}`, href: '#/transactions', title: 'Payment', desc: `Sent ${r.when}`, value: `−${fmt(r.amount)} USDC` })),
  ];
  const sendHref = `#/transactions/send/${c.personId || c.id}`;
  const copyEmail = () => { try { navigator.clipboard.writeText(c.email); } catch { /* */ } toast('Email copied', 'success', { description: c.email }); };
  const more = [
    { id: 'edit', label: 'Edit', icon: 'edit', onPress: () => toast('Customer details open here') },
    c.email && { id: 'copy', label: 'Copy email', icon: 'copy', onPress: copyEmail },
    { id: 'delete', label: 'Delete customer', icon: 'close-circle', danger: true, description: 'Their invoices and payments stay', onPress: () => toast('Customer deleted') },
  ].filter(Boolean);
  return (
    <>
      <Header title={c.name} crumbs={[{ label: 'Customers', href: '#/customers' }, { label: c.name }]}
        actions={<PageActions more={more} secondary={{ id: 'invoice', label: 'New invoice', icon: 'file', onPress: () => go(`#/invoices/new/${c.id}`) }} primary={{ id: 'send', label: 'Send money', icon: 'send', onPress: () => go(sendHref) }} />} />
      <div className="lh-section lh-stack">
        <Stat size="l" value={fmt(big[0])} description={desc}>{big[1]}</Stat>
      </div>
      <section className="lh-section lh-stack lh-contact-section" aria-labelledby="ct-details"><H2 id="ct-details">Details</H2>
        <DescriptionList items={[['Type', typeText], other, c.isNew ? ['Added', 'Today'] : ['Customer since', 'Jul 2, 2026']]} />
      </section>
      <section className="lh-section lh-stack lh-contact-section" aria-labelledby="ct-pay"><H2 id="ct-pay">How you pay them</H2>
        {c.pay ? <DescriptionList items={c.pay.rows} />
          : <><p className="text-body-medium lh-secondary">No payment details yet. Add them now or the first time you send them money.</p>
            <div><Button size="s" variant="outlined" tone="secondary" onPress={() => toast('Payment details open here')}>Add payment details</Button></div></>}
      </section>
      {activity.length
        ? <GridList id="contact-activity" header="Activity" onAction={(k) => { const a = activity.find((x) => x.id === k); if (a) go(a.href); }}>
            {activity.map((a) => <GridListItem key={a.id} id={a.id} description={a.desc} value={a.value}>{a.title}</GridListItem>)}
          </GridList>
        : <section className="lh-section lh-stack" aria-labelledby="ct-act"><H2 id="ct-act">Activity</H2><EmptyState size="m" headingLevel={3} title="No activity yet" description="Invoices you send them and money you send them show up here." /></section>}
    </>
  );
}
