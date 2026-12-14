import React, { useMemo, useState } from 'react';
import { Form, Button as AriaButton, ListBox, ListBoxItem } from 'react-aria-components';
import { Button, ButtonGroup, cx } from '../serenity/Button.jsx';
import { TextField, Select } from '../serenity/Fields.jsx';
import { Dialog, Modal, toast } from '../serenity/Overlays.jsx';
import { Stat, DescriptionList, EmptyState, Avatar } from '../serenity/Content.jsx';
import { Header, Table, Tone, SegmentedControl, H2 } from '../serenity/Data.jsx';
import { GridList, GridListItem } from '../serenity/GridList.jsx';
import { RowList, Named } from '../serenity/RowList.jsx';
import { TableBar } from '../serenity/TableBar.jsx';
import { PageActions } from '../serenity/PageActions.jsx';
import { useHeaderSearch } from '../serenity/HeaderSearch.jsx';
import { useStore } from '../data.js';
import { fmt } from '../format.js';
import { IOS } from '../platform.js';
import { useMedia, usePreset } from '../hooks.js';
import { PEOPLE } from './Home.jsx';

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
const ContactAvatar = ({ c, size = 'm' }) => (c.photo ? <Avatar src={c.photo} size={size} /> : <Avatar icon={c.icon} size={size} />);
const Muted = ({ v }) => (v ? fmt(v) : <span className="lh-secondary">0.00</span>);

// #/contacts/… (the name until Dec 14, 2026) opens the same place under #/customers/….
export function ToCustomers({ parts = [] }) {
  React.useEffect(() => { location.replace(`#/customers${parts.length ? `/${parts.join('/')}` : ''}`); }, [parts.join('/')]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

export function Contacts({ parts = [], preset: initial }) {
  const preset = usePreset('customers', initial) || {};
  const [a0] = parts;
  const a = OLD_VIEWS[a0] || a0;
  React.useEffect(() => { if (OLD_VIEWS[a0]) history.replaceState(null, '', `#/customers/${OLD_VIEWS[a0]}`); }, [a0]);
  if (a && !VIEWS.some((v) => v.id === a)) return <Contact id={a} />;
  return <ContactList view0={a || 'all'} preset={preset} />;
}

// Exploration E (Figma 1418:14760, Dec 14, 2026; preview only): the list and the chosen customer side by side, from 1024.
// The face is the person's photo, else two initials on a plate (the local Avatar: Initials, departs from SR-291 to test it).
const initials = (n) => { const w = n.replace(/[^A-Za-z0-9& ]/g, '').split(' ').filter((x) => x && x !== '&'); return (w.length === 1 ? w[0].slice(0, 2) : w[0][0] + w[1][0]).toUpperCase(); };
function Face({ c, size = 'm', tone = 'sunken' }) {
  if (c.photo) return <img className={cx('srn-avatar', 'lh-face', `lh-face--${size}`)} src={c.photo} alt="" />;
  return <span className={cx('lh-face', 'lh-face--initials', `lh-face--${size}`, `lh-face--${tone}`, size === 'xxl' ? 'text-subtitle-large' : 'text-label-strong-medium')} aria-hidden="true">{initials(c.name)}</span>;
}
const oneLine = (c) => (c.owes ? `Owes you ${fmt(c.owes)}` : c.youOwe ? `You owe ${fmt(c.youOwe)}` : c.lighthouse ? 'On Lighthouse' : c.pay ? c.pay.short : 'No payments or invoices yet');
function activityOf(c) {
  return [
    ...c.invoices.map((i) => ({ id: i.id, href: `#/invoices/${i.id}`, title: `Invoice ${i.id}`, desc: i.status === 'paid' ? `Paid ${i.paidOn}` : i.status === 'cancelled' ? 'Cancelled' : `Due ${i.due}`, value: fmt(invTotal(i)) })),
    ...c.bills.map((b) => ({ id: `bill-${b.id}`, href: `#/payments/${b.id}`, title: `Bill ${b.invoice}`, desc: b.group === 'paid' ? `Paid ${b.paidOn || b.due}` : b.group === 'scheduled' ? `Auto-pay ${b.due}` : `Due ${b.due}`, value: `−${fmt(b.amount)}` })),
    ...c.sent.map((r) => ({ id: `sent-${r.id}`, href: '#/transactions', title: 'You paid', desc: r.when, value: `−${fmt(r.amount)}` })),
  ].slice(0, 5);
}
function ContactSplit({ list, selected, onSelect, empty }) {
  const c = list.find((x) => x.id === selected) || list[0];
  if (!c) return empty;
  const typeText = { Both: 'Pays you and gets paid', Customer: 'Pays you', Recipient: 'Gets paid', New: 'No payments or invoices yet' }[c.type];
  const sub = [typeText, c.email, c.place, c.lighthouse && !c.email ? 'On Lighthouse' : null].filter(Boolean).join(' · ');
  const act = activityOf(c);
  return (
    <div className="lh-split">
      <ListBox aria-label="Customers" selectionMode="single" disallowEmptySelection selectedKeys={[c.id]}
        onSelectionChange={(k) => { const id = [...k][0]; if (id) onSelect(id); }} className="lh-split-list">
        {list.map((x) => (
          <ListBoxItem key={x.id} id={x.id} textValue={x.name}
            className={({ isFocusVisible }) => cx('lh-split-item', 'motion-feedback-hover', isFocusVisible && 'effect-focus-inset-neutral')}>
            {({ isSelected }) => (<>
              <Face c={x} tone={isSelected ? 'default' : 'sunken'} />
              <span className="lh-split-text"><span className="text-body-strong-large">{x.name}</span><span className="text-body-small lh-secondary">{oneLine(x)}</span></span>
            </>)}
          </ListBoxItem>
        ))}
      </ListBox>
      <section className="lh-split-panel" aria-labelledby="split-name">
        <div className="lh-split-head">
          <Face c={c} size="xxl" tone="default" />
          <div className="lh-split-text"><h2 id="split-name" className="text-subtitle-large">{c.name}</h2><p className="text-body-medium lh-secondary">{sub}</p></div>
        </div>
        <div className="lh-split-balances">
          <div className="lh-split-balance"><span className="text-body-medium lh-secondary">Owes you</span><span className="text-subtitle-large num">{fmt(c.owes)}</span></div>
          <div className="lh-split-balance"><span className="text-body-medium lh-secondary">You owe</span><span className="text-subtitle-large num">{fmt(c.youOwe)}</span></div>
        </div>
        <ButtonGroup>
          <Button size="m" onPress={() => go(`#/transactions/send/${c.personId || c.id}`)}>Send money</Button>
          <Button size="m" variant="outlined" tone="secondary" onPress={() => go(`#/invoices/new/${c.id}`)}>New invoice</Button>
          <Button size="m" variant="ghost" tone="secondary" onPress={() => go(`#/customers/${c.id}`)}>Open page</Button>
        </ButtonGroup>
        <div className="lh-split-activity">
          <h3 className="text-subtitle-small">Recent activity</h3>
          {act.length ? (
            <ul className="lh-split-acts">
              {act.map((a) => (
                <li key={a.id}><a href={a.href} className="lh-split-act motion-feedback-hover lh-focus-link">
                  <span className="lh-split-text"><span className="text-body-strong-large">{a.title}</span><span className="text-body-small lh-secondary">{a.desc}</span></span>
                  <span className="text-body-strong-large num">{a.value}</span>
                </a></li>
              ))}
            </ul>
          ) : <p className="text-body-medium lh-secondary">Invoices you send them and money you send them show up here.</p>}
        </div>
      </section>
    </div>
  );
}

// The people and companies at the top (Figma 1.0 Recent): the ones you deal with most, as in Send money and Wise.
const RECENT = ['Alan Rutledge', 'Acme Corp', 'Kristin Watson', 'Orion Labs', 'Northwind Ltd', 'Sam Park'];

// 1.0 Customers: New customer and the search in the header (Serenity 2.0 Tables 1.4: the icon turns into the field in place;
// Figma 1.0.b and 1.0.c), Recent, the views (All, Pay you, You pay), the count and the table (Type first,
// as Status in the other 2.0 tables); below 768 the 2.0 rows with the Type first and what is open under the name.
function ContactList({ view0, preset }) {
  const roomy = useMedia('(min-width: 768px)');
  const wide1024 = useMedia('(min-width: 1024px)');
  const all = useContacts();
  const [view, setView] = useState(view0);
  const search = useHeaderSearch({ label: 'Search customers', placeholder: 'Search customers', query: preset.query });
  const { q } = search;
  const [adding, setAdding] = useState(!!preset.newOpen);
  const [picked, setPicked] = useState(preset.picked || 'acme-corp');
  const split = wide1024 && !IOS;
  const empty = !!preset.empty;
  const list = empty ? [] : all.filter(inView(view)).filter((c) => `${c.name} ${c.email || ''}`.toLowerCase().includes(q.toLowerCase()));
  const recent = RECENT.map((n) => all.find((c) => c.name === n)).filter(Boolean);
  const changeView = (v) => { setView(v); history.replaceState(null, '', v === 'all' ? '#/customers' : `#/customers/${v}`); };
  const noneYet = <EmptyState title="No customers yet" description="Add the people and companies you pay or send invoices to." action={<Button size="s" variant="outlined" tone="secondary" onPress={() => setAdding(true)}>New contact</Button>} />;
  const noMatch = <EmptyState title={`No results for “${q}”`} description="Check the spelling or try another word." action={<Button size="s" variant="outlined" tone="secondary" onPress={search.clear}>Clear search</Button>} />;
  const sub = (c) => (c.owes ? 'Owes you' : c.youOwe ? 'You owe' : c.pay ? c.pay.short : c.type === 'New' ? 'No payments or invoices yet' : 'No payment details');
  const rows = list.map((c) => ({
    id: c.id, Status: <Tone tone="neutral">{c.type}</Tone>, StatusText: c.type, Name: <Named icon={c.icon}>{c.name}</Named>, NameText: c.name,
    Pay: c.pay ? c.pay.short : <span className="lh-secondary">Not added</span>, PayText: c.pay ? c.pay.short : 'Not added', Owes: <Muted v={c.owes} />, OwesText: fmt(c.owes), YouOwe: <Muted v={c.youOwe} />, YouOweText: fmt(c.youOwe),
  }));
  return (
    <>
      <Header inline title="Customers" actions={<PageActions tools={empty ? null : search.tool}
        more={empty ? [] : [{ id: 'export', label: 'Export as CSV', icon: 'download', onPress: () => toast('Customers exported', 'success', { description: `${list.length} rows as CSV` }) }]}
        primary={{ id: 'new', label: 'New customer', icon: 'plus', onPress: () => setAdding(true) }} />} />
      {!empty && split && (
        <div className="lh-section lh-stack">
          <div className="lh-views-row"><TableBar part="views" views={VIEWS} value={view} onChange={changeView} /></div>
          <ContactSplit list={list} selected={picked} onSelect={setPicked} empty={q ? noMatch : noneYet} />
        </div>
      )}
      {empty ? <div className="lh-section">{noneYet}</div> : split ? null : (
        <div className="lh-section lh-stack">
          <section className="lh-block" aria-labelledby="h-recent">
            <h2 id="h-recent" className="text-subtitle-small">Recent</h2>
            <ul className="lh-people lh-people--contacts" aria-labelledby="h-recent">
              {recent.map((c) => (
                <li key={c.id}>
                  <AriaButton onPress={() => go(`#/customers/${c.id}`)} aria-label={c.name}
                    className={({ isFocusVisible }) => ['lh-person', 'motion-feedback-press', isFocusVisible && 'effect-focus-neutral'].filter(Boolean).join(' ')}>
                    <ContactAvatar c={c} />
                    <span className="text-caption-medium lh-person-name">{c.short}</span>
                  </AriaButton>
                </li>
              ))}
            </ul>
          </section>
          {IOS ? <SegmentedControl label="View" items={VIEWS} value={view} onChange={changeView} />
            : <div className="lh-views-row"><TableBar part="views" views={VIEWS} value={view} onChange={changeView} /></div>}
          {search.rowBare}
          {/* No count over No results (Serenity 2.0 Tables 1.5, Figma 1.0.c): the EmptyState says it. */}
          <p className={cx('text-body-small lh-secondary', q && !list.length && 'lh-visually-hidden')} aria-live="polite">{list.length} {list.length === 1 ? 'customer' : 'customers'}</p>
          {IOS || !roomy
            ? (list.length
              ? <RowList id="contacts" label="Customers" onAction={(k) => go(`#/customers/${k}`)}
                  items={list.map((c) => ({ id: c.id, status: c.type, tone: 'neutral', icon: c.icon, title: c.name, sub: sub(c), value: c.owes ? fmt(c.owes) : c.youOwe ? fmt(c.youOwe) : undefined }))} />
              : (q ? noMatch : noneYet))
            : <Table variant="lh2" label="Customers" rows={rows} onAction={(k) => go(`#/customers/${k}`)} empty={q ? noMatch : noneYet}
                columns={[{ id: 'Status', label: 'Type', width: wide1024 ? '14%' : '17%' }, { label: 'Name', strong: true, width: wide1024 ? '30%' : '37%' },
                  wide1024 && { id: 'Pay', label: 'Pay to', muted: true, width: '20%' }, { id: 'Owes', label: 'They owe you', align: 'end', strong: true, width: wide1024 ? '18%' : '23%' },
                  { id: 'YouOwe', label: 'You owe', align: 'end', strong: true }].filter(Boolean)} />}
        </div>
      )}
      <NewContactDialog isOpen={adding} onOpenChange={setAdding} />
    </>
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
        actions={<PageActions more={more} secondary={{ id: 'invoice', label: 'New invoice', onPress: () => go(`#/invoices/new/${c.id}`) }} primary={{ id: 'send', label: 'Send money', icon: 'send', onPress: () => go(sendHref) }} />} />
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
