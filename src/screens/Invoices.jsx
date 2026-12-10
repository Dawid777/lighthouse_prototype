import React, { useState } from 'react';
import { Form, MenuTrigger } from 'react-aria-components';
import { Button, ButtonGroup, ButtonIcon } from '../serenity/Button.jsx';
import { TextField, NumberField, Select, TextArea } from '../serenity/Fields.jsx';
import { Dialog, Modal, Menu, MenuItem, MenuSection, MenuSeparator, Popover, toast } from '../serenity/Overlays.jsx';
import { Icon } from '../icons.jsx';
import { Stat, DescriptionList, EmptyState } from '../serenity/Content.jsx';
import { Meter, Banner } from '../serenity/Status.jsx';
import { Header, Table, Tone, SegmentedControl, Switch, ComboBox, H2, Item } from '../serenity/Data.jsx';
import { useStore } from '../data.js';
import { GridList, GridListItem } from '../serenity/GridList.jsx';
import { fmt } from '../format.js';
import { IOS } from '../platform.js';
import { useMedia } from '../hooks.js';
import { TableBar } from '../serenity/TableBar.jsx';
import { KpiStrip, SplitBar } from '../serenity/Summary.jsx';
import { Chart, BarPlot } from '../serenity/Chart.jsx';
import { compactK } from '../format.js';
import { Avatar } from '../serenity/Content.jsx';
import { PageActions } from '../serenity/PageActions.jsx';
import { useFilters, FilterButton, FiltersDialog, FilterTags, NoMatches, SortButton, sortItems, orderName } from '../serenity/Filters.jsx';
import { usePreset } from '../hooks.js';

// Filters and sorting, the same on every list (Filters.jsx, Dec 10, 2026). Invoices: Status and Customer in Dialog: Filters;
// Customer, Invoice, Due and Amount sort. Customers: Type and Balance; Customer and Owes you sort.
const INV_STATUS = { overdue: 'Overdue', unpaid: 'Waiting', paid: 'Paid', draft: 'Draft' };
const INV_SORTS = [
  { id: 'Customer', label: 'Customer', kind: 'text', get: (i) => i.customer },
  { id: 'Invoice', label: 'Invoice', kind: 'text', get: (i) => (i.status === 'draft' ? '' : i.id) },
  { id: 'Due', label: 'Due', kind: 'date', get: (i) => i.due },
  { id: 'Amount', label: 'Amount', kind: 'number', get: (i) => totalOf(i) },
];
const LIST_VIEWS = [{ id: 'all', label: 'All' }, { id: 'unpaid', label: 'Unpaid' }, { id: 'paid', label: 'Paid' }, { id: 'drafts', label: 'Drafts' }];

// Invoices (Figma 55:12505): 1.0 the list (All · Unpaid · Paid · Drafts) and its empty states, 1.1 New invoice (customer,
// items, preview, sent, errors), 1.2 invoice details (unpaid, paid, overdue, draft, cancelled; More menu, payment link,
// mark as paid, cancel, reminders), 1.3 Customers, 1.4 Reminders. Routes: #/invoices, #/invoices/new,
// #/invoices/<id>, #/invoices/customers, #/invoices/customers/<id>, #/invoices/reminders.
const go = (h) => { location.hash = h; };
export const totalOf = (inv) => inv.items.reduce((s, [, q, p]) => s + q * p, 0);
const STATUS = {
  unpaid: (i) => ({ label: i.listViewed ? 'Viewed' : (i.dueNote ? i.dueNote.replace(/^due/, 'Due') : `Due ${i.due}`), tone: 'azure', badge: ['Unpaid', 'azure'] }),
  overdue: (i) => ({ label: i.dueNote || 'Overdue', tone: 'red', badge: ['Overdue', 'red'] }),
  paid: () => ({ label: 'Paid', tone: 'green', badge: ['Paid', 'green'] }),
  draft: () => ({ label: 'Draft', tone: 'neutral', badge: ['Draft', 'neutral'] }),
  cancelled: () => ({ label: 'Cancelled', tone: 'neutral', badge: ['Cancelled', 'neutral'] }),
};
const st = (i) => STATUS[i.status](i);
// Figma 1.0: Customers and More (Reminders) as icon buttons in the PageHeader and New invoice next to them, top right on every
// width (comment #47, Dec 8, 2026).

export function Invoices({ parts = [], preset: initial }) {
  const preset = usePreset('invoices', initial) || {};
  const [a, b] = parts;
  if (a === 'new') return <NewInvoice />;
  if (a === 'customers') return b ? <Customer id={b} /> : <Customers preset={preset} />;
  if (a === 'reminders') return <Reminders />;
  if (a) return <InvoiceDetail id={a} />;
  return <InvoiceList preset={preset} />;
}

function InvoiceList({ preset = {} }) {
  const desk = useMedia('(min-width: 1280px)') && !IOS;
  const { state } = useStore();
  const fields = [
    { id: 'status', label: 'Status', options: ['Overdue', 'Waiting', 'Paid', 'Draft'], get: (i) => INV_STATUS[i.status] },
    { id: 'customer', label: 'Customer', options: state.customers.map((c) => c.name), get: (i) => i.customer },
  ];
  const filters = useFilters(fields, preset.filters, preset.filtersOpen);
  const [sort, setSort] = useState(preset.sort || null);
  const [view, setView] = useState(() => (location.hash.includes('view=drafts') ? 'drafts' : 'all'));
  const filter = { all: (i) => i.status !== 'cancelled' && i.status !== 'draft', unpaid: (i) => i.status === 'unpaid' || i.status === 'overdue', paid: (i) => i.status === 'paid', drafts: (i) => i.status === 'draft' }[view];
  const rank = (i) => (i.status === 'overdue' ? 0 : i.status === 'paid' ? 2 : 1);
  const late = (i) => (i.status === 'overdue' ? -(parseInt(i.dueNote, 10) || 0) : 0);
  const inView = state.invoices.filter((i) => !i.archived && filter(i)).map((i, n) => [i, n]).sort((x, y) => rank(x[0]) - rank(y[0]) || late(x[0]) - late(y[0]) || x[1] - y[1]).map(([i]) => i);
  const list = sortItems(inView.filter(filters.test), INV_SORTS, sort);
  // The summary after Kevin Dukkon (Dec 10, 2026): what customers owe, what is late, what came in and what is not sent yet;
  // the bar splits everything invoiced by status.
  const live = state.invoices.filter((i) => !i.archived);
  const by = (k) => live.filter((i) => i.status === k);
  const sumOf = (l) => l.reduce((s, i) => s + totalOf(i), 0);
  const owed = [...by('unpaid'), ...by('overdue')];
  const outstanding = sumOf(owed);
  const overdue = sumOf(by('overdue'));
  const person = (name) => state.customers.find((c) => c.name === name && c.company);
  // SR-291: an organisation is the buildings icon, a person the user icon (Alex Smith); never initials.
  const who = (name) => <span className="lh-cell-entity"><Avatar size="xs" icon={person(name) ? 'user' : 'buildings'} /><span>{name}</span></span>;
  const rows = list.map((i) => ({ id: i.id, Customer: who(i.customer), CustomerText: i.customer, Invoice: i.status === 'draft' ? 'Draft' : i.id, Due: i.due, Amount: `${fmt(totalOf(i))} USDC`, Status: <Tone tone={st(i).tone}>{st(i).label}</Tone> }));
  const roomy = useMedia('(min-width: 768px)');
  const empty = view === 'drafts'
    ? <EmptyState title="No drafts" description="Invoices you start but don’t send are saved here automatically." />
    : <EmptyState title="No invoices yet" description="Create one in under a minute. Customers pay by card, bank transfer or USDC." action={<Button size="s" variant="outlined" tone="secondary" href="#/invoices/new">New invoice</Button>} />;
  return (
    <>
      <Header inline togglesCentred navCentred title="Invoices" actions={<PageActions tools={IOS ? <><FilterButton filters={filters} /><ButtonIcon size="s" isSquare={false} aria-label="New invoice" onPress={() => go('#/invoices/new')}><Icon name="plus" size={16} /></ButtonIcon></> : <FilterButton filters={filters} />}
          more={[
            { id: 'customers', label: 'Customers', icon: 'users', onPress: () => go('#/invoices/customers') },
            { id: 'reminders', label: 'Reminder settings', icon: 'notifications', onPress: () => go('#/invoices/reminders') },
            { id: 'export', label: 'Export as CSV', icon: 'download', onPress: () => toast('Invoices exported', 'success', { description: `${list.length} rows as CSV` }) },
          ]}
          secondary={IOS || !by('overdue').length ? undefined : { id: 'remind', label: `Send reminders (${by('overdue').length} overdue)`, onPress: () => toast(`Reminders sent to ${by('overdue').length} customers`, 'success') }}
          primary={IOS ? undefined : { id: 'new', label: 'New invoice', icon: 'plus', onPress: () => go('#/invoices/new') }} />} toggles={IOS ? <SegmentedControl label="View" items={LIST_VIEWS} value={view} onChange={setView} /> : desk && state.invoices.length > 0 ? <TableBar part="views" views={LIST_VIEWS} value={view} onChange={setView} /> : undefined} />
      {!IOS && !desk && state.invoices.length > 0 && <div className="lh-section lh-views-row"><TableBar part="views" views={LIST_VIEWS} value={view} onChange={setView} /></div>}
      {/* On the iPhone the create action is the + in the toolbar (iOS 2.4.a, SR-077); the web keeps the button. */}
      <div className="lh-section lh-stack">
        <FilterTags filters={filters} shown={list.length} noun={['invoice', 'invoices']} />
        {state.invoices.length > 0 && (
          <KpiStrip title="Invoices" aside="Oct 8, 2026 · USDC" items={[
            { label: 'Outstanding', value: fmt(outstanding), desc: `${owed.length} invoices waiting` },
            { label: 'Overdue', value: fmt(overdue), tone: overdue ? 'danger' : undefined, desc: `${by('overdue').length} invoices late` },
            { label: 'Paid', value: fmt(sumOf(by('paid'))), desc: `${by('paid').length} invoices since Aug 18, 2026` },
            { label: 'Drafts', value: fmt(sumOf(by('draft'))), desc: `${by('draft').length} not sent yet` },
          ]}>
            <SplitBar label="Everything invoiced, by status" items={[
              { label: 'Paid', value: sumOf(by('paid')), display: fmt(sumOf(by('paid'))), color: 'var(--color-chart-success-bold)' },
              { label: 'Waiting', value: sumOf(by('unpaid')), display: fmt(sumOf(by('unpaid'))), color: 'var(--color-chart-neutral-default)' },
              { label: 'Overdue', value: overdue, display: fmt(overdue), color: 'var(--color-chart-danger-bold)' },
              { label: 'Drafts', value: sumOf(by('draft')), display: fmt(sumOf(by('draft'))), color: 'var(--color-stroke-strong)' },
            ]} />
          </KpiStrip>
        )}
        {state.invoices.length > 0 && !IOS && roomy && (
          <div className="lh-inv-visual">
            <OwedBy invoices={owed} who={who} />
            <section className="lh-kpi-card lh-kpi-card--pad">
              <Chart id="inv-paid" label="Paid by month" value={`${compactK(sumOf(by('paid')))} USDC`} description="Jul – Oct 2026">
                <BarPlot series={paidByMonth(by('paid'))} max={10000} slots={4} format={(v, full) => (full ? `${compactK(v)} USDC` : `${v / 1000}K`.replace(/^0K$/, '0'))}
                  ariaLabel={`Paid by month, ${paidByMonth(by('paid')).map((p) => `${p.label} ${p.value ? compactK(p.value) : 'none'}`).join(', ')}`} />
              </Chart>
            </section>
          </div>
        )}
        {(IOS || !roomy) && inView.length > 0 && <div className="lh-sort-row"><SortButton sorts={INV_SORTS} sort={sort} onSortChange={setSort} /></div>}
        {filters.applied && !list.length
          ? <NoMatches filters={filters} what="invoices" />
          : (IOS || !roomy) && sort && list.length
          // Sorted, the phone list drops its status groups and becomes one list in that order.
          ? (
            <GridList id="inv-sorted" header={orderName(INV_SORTS.find((x) => x.id === sort.column), sort)} onAction={(id) => go(`#/invoices/${id}`)} className="lh-grouped">
              {list.map((i) => <GridListItem key={i.id} id={i.id} description={`${i.status === 'paid' ? `Paid ${i.paidOn}` : i.status === 'draft' ? 'Draft' : st(i).label} · ${i.status === 'draft' ? 'no number yet' : i.id}`} value={`${fmt(totalOf(i))} USDC`}>{i.customer}</GridListItem>)}
            </GridList>
          )
          : IOS || !roomy
          // On a phone the table becomes a GridList grouped by status (iOS 2.4.a, web 390, SR-082).
          ? (list.length ? [['overdue', 'Overdue'], ['unpaid', 'Unpaid'], ['paid', 'Paid'], ['draft', 'Drafts']].map(([k, head]) => {
              const g = list.filter((i) => i.status === k); if (!g.length) return null;
              return (
                <GridList key={k} id={`inv-${k}`} header={`${head} · ${g.length}`} onAction={(id) => go(`#/invoices/${id}`)} className="lh-grouped">
                  {g.map((i) => <GridListItem key={i.id} id={i.id} description={`${k === 'paid' ? `Paid ${i.paidOn}` : k === 'draft' ? 'Draft' : st(i).label} · ${i.status === 'draft' ? 'no number yet' : i.id}`} value={`${fmt(totalOf(i))} USDC`}>{i.customer}</GridListItem>)}
                </GridList>
              );
            }) : empty)
          : <Table label="Invoices" columns={[{ label: 'Customer', strong: true }, { label: 'Status' }, { label: 'Invoice' }, { label: 'Due' }, { label: 'Amount', align: 'end' }]} rows={rows} onAction={(k) => go(`#/invoices/${k}`)} empty={empty}
              sorts={INV_SORTS} sort={sort} onSortChange={setSort} />}
      </div>
      {/* Web: the views and Pagination in the bottom bar (Tables B2, SR-203); none while there are no invoices at all. */}
      {!IOS && state.invoices.length > 0 && list.length > 0 && <div className="lh-section lh-table-bar"><TableBar part="pages" views={LIST_VIEWS} value={view} onChange={setView} /></div>}
      <FiltersDialog filters={filters} />
    </>
  );
}

// Who owes you (Dec 10, 2026): one row per customer with open invoices, the amount and a bar of its share of the
// outstanding total (overdue in Chart/Danger), the largest first.
function OwedBy({ invoices, who }) {
  const per = {};
  invoices.forEach((i) => { const p = per[i.customer] || (per[i.customer] = { name: i.customer, sum: 0, late: false }); p.sum += totalOf(i); p.late = p.late || i.status === 'overdue'; });
  const rows = Object.values(per).sort((a, b) => b.sum - a.sum);
  const max = rows.reduce((m, r) => Math.max(m, r.sum), 1);
  return (
    <section className="lh-kpi-card lh-kpi-card--pad" aria-labelledby="owed-by">
      <div className="lh-owed-head">
        <h2 id="owed-by" className="text-label-strong-medium">Who owes you</h2>
        <p className="text-body-small lh-secondary num">{fmt(rows.reduce((s, r) => s + r.sum, 0))} USDC outstanding</p>
      </div>
      <ul className="lh-owed">
        {rows.map((r) => (
          <li key={r.name} className="lh-owed-row">
            <span className="lh-owed-name text-body-medium">{who(r.name)}</span>
            <span className="lh-owed-track" aria-hidden="true"><span className={r.late ? 'lh-owed-fill is-late' : 'lh-owed-fill'} style={{ width: `${(r.sum / max) * 100}%` }} /></span>
            <span className="text-body-medium num lh-owed-sum">{fmt(r.sum)}{r.late && <span className="lh-visually-hidden">, overdue</span>}</span>
          </li>
        ))}
      </ul>
      {rows.some((r) => r.late) && <p className="text-body-small lh-secondary lh-owed-note"><span className="lh-split-dot lh-owed-dot" aria-hidden="true" />Overdue</p>}
    </section>
  );
}

const MONTH_OF = (d) => d.split(' ')[0];
function paidByMonth(paid) {
  return ['Jul', 'Aug', 'Sep', 'Oct'].map((m) => ({ label: m, value: paid.filter((i) => MONTH_OF(i.paidOn || '') === m).reduce((s, i) => s + totalOf(i), 0) }));
}

let nextNo = 14;
function NewInvoice() {
  const { state, dispatch } = useStore();
  const [step, setStep] = useState('form');
  const [inv, setInv] = useState({ customer: 'Alex Smith', due: 'Nov 7, 2026', account: 'Operating ••4417', items: [['Brand identity', 1, 2400], ['Website design', 1, 3200]] });
  const [errors, setErrors] = useState({});
  const [itemOpen, setItemOpen] = useState(false);
  const [item, setItem] = useState({ d: '', q: 1, p: NaN });
  const [custOpen, setCustOpen] = useState(false);
  const [cust, setCust] = useState({ kind: 'Business', name: '', email: '', country: 'United Kingdom', address: '', tax: '' });
  const [no] = useState(() => `INV-${String(nextNo++).padStart(4, '0')}`);
  const total = totalOf(inv);
  const c = state.customers.find((x) => x.name === inv.customer);
  const check = () => {
    const e = {};
    if (!c) e.customer = 'Choose a customer or add a new one.';
    if (!inv.items.length) e.items = 'Add at least one item';
    setErrors(e); return !e.customer && !e.items;
  };
  const save = (status) => {
    dispatch({ type: 'invoice-save', invoice: { id: status === 'draft' ? `DRAFT-${no}` : no, customer: inv.customer, due: inv.due, dueNote: 'due in 30 days', status, items: inv.items, issued: 'Today', reminders: true, activity: status === 'draft' ? [['Saved as draft', 'Just now']] : [['Sent', 'Just now'], ['Created', 'Just now']] } });
  };

  if (step === 'sent') {
    return (
      <div className="lh-narrow">
        <Header title="Invoice sent" crumbs={[{ label: 'Invoices', href: '#/invoices' }, { label: no }]} />
        <div className="lh-section lh-form">
          <EmptyState size="m" headingLevel={2} icon="check-circle" title="Invoice sent" description={`${inv.customer} gets it by email.`} />
          <DescriptionList items={[['Invoice', no], ['Customer', inv.customer], ['Due', inv.due], ['Amount', `${fmt(total)} USDC`]]} />
          <ButtonGroup><Button size="l" variant="outlined" tone="secondary" onPress={() => { try { navigator.clipboard.writeText(`pay.lighthouse.co/${no.toLowerCase()}`); } catch { /* */ } toast('Payment link copied', 'success'); }}>Copy payment link</Button><Button size="l" href={`#/invoices/${no}`}>View invoice</Button></ButtonGroup>
        </div>
      </div>
    );
  }
  if (step === 'preview') {
    return (
      <div className="lh-narrow">
        <Header title="Preview" crumbs={[{ label: 'Invoices', href: '#/invoices' }, { label: 'New invoice' }]} />
        <div className="lh-section lh-form">
          <article className="lh-invoice-paper" aria-labelledby="paper-title">
            <h2 id="paper-title" className="text-subtitle-small">Invoice {no}</h2>
            <DescriptionList items={[['From', 'Studio North Ltd'], ['Billed to', `${inv.customer}${c?.company ? `, ${c.company}` : ''}`], ['Issued', 'Today'], ['Due', inv.due],
              ...inv.items.map(([d, q, p]) => [d, `${q} × ${fmt(p)} = ${fmt(q * p)}`]), ['Subtotal', fmt(total)], ['Total', `${fmt(total)} USDC`], ['Pay online', `pay.lighthouse.co/${no.toLowerCase()}`], ['Pay with', 'Card, bank transfer or USDC']]} />
            <p className="text-body-medium lh-secondary">Thank you for your business.</p>
          </article>
          <div className="lh-stack lh-stack--tight"><Button size="l" onPress={() => { save('unpaid'); toast(`Invoice sent to ${inv.customer}`, 'success'); setStep('sent'); }}>Send invoice</Button><Button size="l" variant="outlined" tone="secondary" onPress={() => setStep('form')}>Edit</Button></div>
        </div>
      </div>
    );
  }
  const saveItem = (e) => {
    e.preventDefault(); if (!item.d.trim() || !(item.p > 0)) return;
    const row = [item.d.trim(), item.q || 1, item.p];
    setInv({ ...inv, items: item.i == null ? [...inv.items, row] : inv.items.map((x, j) => (j === item.i ? row : x)) });
    setErrors({ ...errors, items: undefined }); setItem({ d: '', q: 1, p: NaN }); setItemOpen(false);
  };
  const removeItem = () => { setInv({ ...inv, items: inv.items.filter((_, j) => j !== item.i) }); setItem({ d: '', q: 1, p: NaN }); setItemOpen(false); };
  const typed = inv.customer.trim();
  const custItems = [...state.customers.filter((x) => !typed || c || x.name.toLowerCase().includes(typed.toLowerCase())).map((x) => ({ id: x.name, label: x.name, description: x.email })),
    ...(!c && typed ? [{ id: '__new', label: `New customer “${typed}”`, leading: <Icon name="plus" size={16} /> }] : [])];
  return (
    <div className="lh-narrow">
      <Header title="New invoice" crumbs={[{ label: 'Invoices', href: '#/invoices' }, { label: 'New invoice' }]} />
      <Form onSubmit={(e) => { e.preventDefault(); if (check()) setStep('preview'); }} validationBehavior="aria" className="lh-section lh-form lh-form--wide">
        <Stat size="l" value={fmt(total)}>Total, USDC</Stat>
        <ComboBox label="Bill to" placeholder="Search customers" items={custItems} allowsCustomValue
          selectedKey={c ? c.name : null} defaultInputValue={inv.customer} description={c ? c.email : undefined}
          onSelectionChange={(k) => { if (k === '__new') { setCust({ ...cust, name: typed }); setCustOpen(true); } else if (k) { setInv({ ...inv, customer: k }); setErrors({ ...errors, customer: undefined }); } }}
          onInputChange={(t) => { if (!state.customers.some((x) => x.name === t)) setInv((x) => ({ ...x, customer: t })); }} isInvalid={!!errors.customer} errorMessage={errors.customer} />
        <Select label="Due date" items={['Oct 22, 2026', 'Nov 7, 2026', 'Nov 22, 2026', 'Dec 7, 2026']} selectedKey={inv.due} onSelectionChange={(x) => setInv({ ...inv, due: x })} size="l"
          description={{ 'Oct 22, 2026': 'In 14 days', 'Nov 7, 2026': 'In 30 days', 'Nov 22, 2026': 'In 45 days', 'Dec 7, 2026': 'In 60 days' }[inv.due]} />
        <div className="lh-stack lh-stack--tight">
          {inv.items.length > 0 && (
            <GridList id="inv-items" header="Items" onAction={(k) => { const i = Number(k); const [d, q, pr] = inv.items[i]; setItem({ d, q, p: pr, i }); setItemOpen(true); }}>
              {inv.items.map(([d, q, pr], i) => <GridListItem key={`${d}-${i}`} id={String(i)} description={`${q} × ${fmt(pr)}`} value={`${fmt(q * pr)} USDC`}>{d}</GridListItem>)}
            </GridList>
          )}
          {errors.items && <p className="srn-field-error text-body-small" role="alert">{errors.items}</p>}
          <Button size="m" variant="outlined" tone="secondary" onPress={() => { setItem({ d: '', q: 1, p: NaN }); setItemOpen(true); }}>Add item</Button>
        </div>
        <Select label="Paid to" items={['Operating ••4417', 'Reserve ••1794']} selectedKey={inv.account} onSelectionChange={(x) => setInv({ ...inv, account: x })} size="l" description="Customers pay by card, bank transfer or USDC" />
        <div className="lh-stack lh-stack--tight">
          <Button size="l" onPress={() => { if (!check()) return; save('unpaid'); toast(`Invoice sent to ${inv.customer}`, 'success'); setStep('sent'); }}>Send invoice</Button>
          <Button type="submit" size="l" variant="outlined" tone="secondary">Preview</Button>
        </div>
      </Form>

      <Modal isOpen={itemOpen} onOpenChange={setItemOpen} width="m">
        <Form onSubmit={saveItem}>
          <Dialog title={item.i == null ? 'Add item' : 'Edit item'} isDismissible footer={<ButtonGroup>{item.i != null && <Button variant="ghost" tone="danger" size="m" onPress={removeItem}>Remove</Button>}<Button type="submit" size="m">{item.i == null ? 'Add item' : 'Save'}</Button></ButtonGroup>}>
            <TextField label="Description" autoFocus value={item.d} onChange={(x) => setItem({ ...item, d: x })} isRequired placeholder="Website design" />
            <NumberField label="Quantity" value={item.q} onChange={(x) => setItem({ ...item, q: x })} minValue={1} />
            <NumberField label="Price" suffix="USDC" value={item.p} onChange={(x) => setItem({ ...item, p: x })} minValue={0} formatOptions={{ minimumFractionDigits: 2 }} isRequired />
          </Dialog>
        </Form>
      </Modal>
      <NewCustomerDialog isOpen={custOpen} onOpenChange={setCustOpen} initialName={cust.name} onAdded={(name) => { setInv({ ...inv, customer: name }); setErrors({ ...errors, customer: undefined }); }} />
    </div>
  );
}

function InvoiceDetail({ id }) {
  const { state, dispatch } = useStore();
  const inv = state.invoices.find((i) => i.id === id);
  const [dialog, setDialog] = useState(null);
  const [paid, setPaid] = useState({ date: 'Today', method: 'Bank transfer', ref: '' });
  const [reason, setReason] = useState('');
  if (!inv) return <div className="lh-section"><EmptyState size="m" headingLevel={1} title="This invoice isn’t here anymore" description="It may have been deleted." action={<Button size="s" variant="outlined" tone="secondary" href="#/invoices">Back to Invoices</Button>} /></div>;
  const s = st(inv); const total = totalOf(inv); const first = inv.customer.split(' ')[0];
  const update = (patch, log, msg) => { dispatch({ type: 'invoice-update', id, patch, log }); if (msg) toast(msg, 'success'); setDialog(null); };
  const draft = inv.status === 'draft';
  const open = inv.status === 'unpaid' || inv.status === 'overdue';
  const sub = { unpaid: inv.dueNote || `due ${inv.due}`, overdue: inv.dueNote, paid: `paid ${inv.paidOn}`, draft: 'not sent', cancelled: `cancelled ${inv.cancelledOn || 'today'}` }[inv.status];
  const duplicate = () => { dispatch({ type: 'invoice-save', invoice: { ...inv, id: `DRAFT-${inv.id}-copy`, status: 'draft', activity: [['Duplicated', 'Just now']] } }); toast('Duplicated as a draft'); go(`#/invoices/DRAFT-${inv.id}-copy`); };
  const deleteDraft = () => { dispatch({ type: 'invoice-delete', id }); toast('Draft deleted'); go('#/invoices?view=drafts'); };
  const tool = (label, icon, onPress) => <ButtonIcon key={label} size="s" isSquare={false} aria-label={label} onPress={onPress}><Icon name={icon} size={16} /></ButtonIcon>;
  const pdf = () => toast(`${inv.id}.pdf downloaded`, 'success');
  // Dec 10, 2026 (decision 3a, departs from SR-217 where Edit was the primary everywhere): the primary follows the status.
  // Draft: Send invoice + Edit; unpaid or overdue: Send reminder + Mark as paid; paid or cancelled: Download PDF only.
  // Share stays an icon; Duplicate, reminders and Cancel invoice sit in More.
  const share = !draft && inv.status !== 'cancelled' ? tool('Share', 'share', () => setDialog('link')) : null;
  const sendDraft = () => { if (!inv.customer || !inv.items.length) { go('#/invoices/new'); return; } update({ status: 'unpaid' }, ['Sent', 'Just now'], `Invoice sent to ${inv.customer}`); };
  const actions = draft
    ? { more: [{ id: 'duplicate', label: 'Duplicate', icon: 'copy', onPress: duplicate }, { id: 'delete', label: 'Delete draft', icon: 'close-circle', danger: true, onPress: deleteDraft }],
      secondary: { id: 'edit', label: 'Edit', onPress: () => go('#/invoices/new') },
      primary: { id: 'send', label: 'Send invoice', icon: 'send', onPress: sendDraft } }
    : open
      ? { more: [
          { id: 'pdf', label: 'Download PDF', icon: 'download', onPress: pdf },
          { id: 'duplicate', label: 'Duplicate', icon: 'copy', onPress: duplicate },
          { id: 'reminders', label: inv.reminders ? 'Turn off reminders' : 'Turn on reminders', icon: 'notifications', onPress: () => update({ reminders: !inv.reminders }, null, inv.reminders ? 'Reminders off for this invoice' : 'Reminders on for this invoice') },
          { id: 'cancel', label: 'Cancel invoice', icon: 'close-circle', danger: true, onPress: () => setDialog('cancel') },
        ],
        secondary: { id: 'paid', label: 'Mark as paid', onPress: () => setDialog('paid') },
        primary: { id: 'remind', label: 'Send reminder', icon: 'notifications', onPress: () => setDialog('remind') } }
      : { more: [{ id: 'duplicate', label: 'Duplicate', icon: 'copy', onPress: duplicate }],
        secondary: { id: 'pdf', label: 'Download PDF', onPress: pdf } };
  return (
    <>
      <Header title={draft ? 'Draft' : inv.id} crumbs={[{ label: 'Invoices', href: '#/invoices' }, { label: draft ? 'Draft' : inv.id }]} badges={<Tone tone={s.badge[1]}>{s.badge[0]}</Tone>} actions={<PageActions tools={share} {...actions} />} />
      <div className="lh-section lh-stack lh-inv-detail">
        <div className="lh-detail-main lh-stack">
          <Stat size="l" value={fmt(total)} description={`${inv.customer} · ${sub}`}>Amount, USDC</Stat>
          {draft && <Banner tone="neutral" title="Only you can see this">Saved automatically. Send it when it’s ready.</Banner>}
          {open && !inv.reminders && <Banner tone="neutral" title="Reminders are off for this invoice">{inv.customer} won’t get automatic emails. Turn them on from More.</Banner>}
          <section className="lh-stack" aria-labelledby="inv-d"><H2 id="inv-d">Details</H2>
            <DescriptionList items={[['Customer', inv.customer], ...inv.items.map(([d, q, p]) => [d, `${fmt(q * p)} USDC`]), ['Total', `${fmt(total)} USDC`],
              ...(inv.status === 'paid' ? [['Received to', 'Operating ••4417'], ['Paid with', inv.paidWith || 'Card ••1290'], ['Paid on', inv.paidOn]] : [['Due', inv.due]])]} />
          </section>
        </div>
        <section className="lh-detail-side lh-stack" aria-labelledby="inv-a"><H2 id="inv-a">Activity</H2>
          <DescriptionList items={inv.activity.map(([a, b]) => [a, b])} />
        </section>
      </div>

      <Modal isOpen={dialog === 'link'} onOpenChange={(o) => !o && setDialog(null)}>
        <Dialog title="Payment link" isDismissible>
          <div className="lh-qr" role="img" aria-label={`QR code for pay.lighthouse.co/${inv.id.toLowerCase()}`}>{Array.from({ length: 81 }, (_, i) => <span key={i} className={(i * 7 + (i % 9) * 3) % 5 < 2 ? 'on' : ''} />)}</div>
          <TextField label="Link" value={`pay.lighthouse.co/${inv.id.toLowerCase()}`} isReadOnly />
          <ButtonGroup><Button size="l" variant="outlined" tone="secondary" onPress={() => toast('QR saved')}>Save QR</Button><Button size="l" onPress={() => { try { navigator.clipboard.writeText(`pay.lighthouse.co/${inv.id.toLowerCase()}`); } catch { /* */ } toast('Payment link copied', 'success'); }}>Copy link</Button></ButtonGroup>
        </Dialog>
      </Modal>
      <Modal isOpen={dialog === 'paid'} onOpenChange={(o) => !o && setDialog(null)}>
        <Form onSubmit={(e) => { e.preventDefault(); update({ status: 'paid', paidOn: paid.date, paidWith: paid.method }, ['Marked as paid', 'Just now'], 'Marked as paid'); }}>
          <Dialog title="Mark as paid" subtitle={`Use this when ${inv.customer} paid you outside Lighthouse. The payment link will stop working.`}
            footer={<ButtonGroup><Button slot="close" variant="outlined" tone="secondary" size="m">Cancel</Button><Button type="submit" size="m">Mark as paid</Button></ButtonGroup>}>
            <Select label="Paid on" items={['Today', 'Yesterday', 'Oct 12, 2026']} selectedKey={paid.date} onSelectionChange={(x) => setPaid({ ...paid, date: x })} />
            <Select label="Paid with" items={['Bank transfer', 'Card', 'Cash', 'Other']} selectedKey={paid.method} onSelectionChange={(x) => setPaid({ ...paid, method: x })} />
            <TextField label="Reference" optional placeholder="e.g. Wire ref. 88213" value={paid.ref} onChange={(x) => setPaid({ ...paid, ref: x })} />
          </Dialog>
        </Form>
      </Modal>
      <Modal isOpen={dialog === 'cancel'} onOpenChange={(o) => !o && setDialog(null)}>
        <Dialog title={`Cancel ${inv.id}?`} subtitle={`${inv.customer} won’t be able to pay it and the payment link will stop working. You can’t undo this.`}
          footer={<ButtonGroup><Button slot="close" variant="outlined" tone="secondary" size="m">Keep invoice</Button><Button size="m" tone="danger" onPress={() => update({ status: 'cancelled', cancelledOn: 'today' }, ['Cancelled', 'Just now'], 'Invoice cancelled')}>Cancel invoice</Button></ButtonGroup>}>
          <TextArea label="Reason" optional value={reason} onChange={setReason} />
        </Dialog>
      </Modal>
      <Modal isOpen={dialog === 'remind'} onOpenChange={(o) => !o && setDialog(null)}>
        <Dialog title="Send a reminder?" subtitle={`${first} will get a polite email with the payment link.`}
          footer={<ButtonGroup><Button slot="close" variant="outlined" tone="secondary" size="m">Cancel</Button><Button size="m" onPress={() => update({}, ['Reminder sent', 'Just now'], 'Reminder sent')}>Send reminder</Button></ButtonGroup>} />
      </Modal>
    </>
  );
}

// Figma 1.1.e New customer: Business or Individual, the name, email, country, and the optional address and tax ID.
function NewCustomerDialog({ isOpen, onOpenChange, initialName = '', onAdded }) {
  const { dispatch } = useStore();
  const [cust, setCust] = useState({ kind: 'Business', name: initialName, email: '', country: 'United Kingdom', address: '', tax: '' });
  React.useEffect(() => { if (isOpen) setCust((x) => ({ ...x, name: initialName })); }, [isOpen, initialName]);
  const add = (e) => { e.preventDefault(); if (!cust.name.trim() || !/@/.test(cust.email)) return; dispatch({ type: 'customer-create', customer: { name: cust.name.trim(), email: cust.email.trim(), place: cust.country } }); onAdded && onAdded(cust.name.trim()); onOpenChange(false); toast('Customer added', 'success'); };
  return (
    <Modal isOpen={isOpen} onOpenChange={onOpenChange} width="m">
      <Form onSubmit={add}>
        <Dialog title="New customer" footer={<ButtonGroup><Button slot="close" variant="outlined" tone="secondary" size="m">Cancel</Button><Button type="submit" size="m">Add customer</Button></ButtonGroup>}>
          <SegmentedControl label="Customer type" items={['Business', 'Individual']} value={cust.kind} onChange={(x) => setCust({ ...cust, kind: x })} />
          <TextField label={cust.kind === 'Business' ? 'Business name' : 'Full name'} autoFocus value={cust.name} onChange={(x) => setCust({ ...cust, name: x })} isRequired />
          <TextField label="Email" type="email" value={cust.email} onChange={(x) => setCust({ ...cust, email: x })} isRequired />
          <Select label="Country" items={['United Kingdom', 'United States', 'Singapore', 'Germany', 'Portugal', 'Poland']} selectedKey={cust.country} onSelectionChange={(x) => setCust({ ...cust, country: x })} />
          <TextField label="Address" optional placeholder="e.g. 10 King Street, London" value={cust.address} onChange={(x) => setCust({ ...cust, address: x })} />
          {cust.kind === 'Business' && <TextField label="Tax ID" optional placeholder="e.g. GB123456789" value={cust.tax} onChange={(x) => setCust({ ...cust, tax: x })} />}
        </Dialog>
      </Form>
    </Modal>
  );
}

// 1.3.a Customers: New customer, the search, the count and the Table.
const CUSTOMER_FIELDS = [
  { id: 'type', label: 'Type', options: ['Organization', 'Person'], get: (c) => (c.company ? 'Person' : 'Organization') },
  { id: 'balance', label: 'Balance', options: ['Owes you', 'All paid', 'New'], get: (c) => c.balance },
];
const CUSTOMER_SORTS = [
  { id: 'Customer', label: 'Customer', kind: 'text', get: (c) => c.name },
  { id: 'Owes', label: 'Owes you', kind: 'number', get: (c) => c.owes },
];

function Customers({ preset = {} }) {
  const roomy = useMedia('(min-width: 768px)');
  const { state } = useStore();
  const [q, setQ] = useState('');
  const filters = useFilters(CUSTOMER_FIELDS, preset.filters, preset.filtersOpen);
  const [sort, setSort] = useState(preset.sort || null);
  const [adding, setAdding] = useState(false);
  const owes = (name) => state.invoices.filter((i) => i.customer === name && (i.status === 'unpaid' || i.status === 'overdue')).reduce((s, i) => s + totalOf(i), 0);
  const last = (name) => state.invoices.find((i) => i.customer === name);
  // Every customer with what the filters and sorting read: what they owe and whether they are new.
  const all = state.customers.map((c) => ({ ...c, owes: owes(c.name), balance: !last(c.name) ? 'New' : owes(c.name) ? 'Owes you' : 'All paid' }));
  const list = sortItems(all.filter((c) => filters.test(c) && `${c.name} ${c.email}`.toLowerCase().includes(q.toLowerCase())), CUSTOMER_SORTS, sort);
  const label = (l) => (l.status === 'overdue' ? 'Overdue' : st(l).label);
  const rows = list.map((c) => { const l = last(c.name); return { id: c.id, Customer: c.name, Email: c.email, Last: l ? l.id : '—', Owes: `${fmt(owes(c.name))} USDC`, Status: l ? <Tone tone={owes(c.name) ? st(l).tone : 'green'}>{owes(c.name) ? label(l) : 'All paid'}</Tone> : <Tone>New</Tone> }; });
  return (
    <>
      <Header title="Customers" crumbs={[{ label: 'Invoices', href: '#/invoices' }, { label: 'Customers' }]}
        actions={IOS ? <><FilterButton filters={filters} /><ButtonIcon size="s" isSquare={false} aria-label="New customer" onPress={() => setAdding(true)}><Icon name="plus" size={16} /></ButtonIcon></>
          : <PageActions tools={<FilterButton filters={filters} />} more={[{ id: 'export', label: 'Export as CSV', icon: 'download', onPress: () => toast('Customers exported', 'success', { description: `${list.length} rows as CSV` }) }]}
            secondary={{ id: 'invoice', label: 'New invoice', onPress: () => go('#/invoices/new') }}
            primary={{ id: 'new', label: 'New customer', icon: 'plus', onPress: () => setAdding(true) }} />} />
      <div className="lh-section lh-stack">
        <TextField aria-label="Search customers" size="l" placeholder="Search by name or email" value={q} onChange={setQ} />
        {filters.applied
          ? <FilterTags filters={filters} shown={list.length} noun={['customer', 'customers']} />
          : <p className="text-body-small lh-secondary" aria-live="polite">{list.length} customers</p>}
        {(IOS || !roomy) && all.length > 0 && <div className="lh-sort-row"><SortButton sorts={CUSTOMER_SORTS} sort={sort} onSortChange={setSort} /></div>}
        {filters.applied && !list.length
          ? <NoMatches filters={filters} what="customers" />
          : IOS
          // On the iPhone the table becomes a GridList (iOS 2.4.g, SR-082): who owes you, what their last invoice says, the amount.
          ? (list.length ? (
              <GridList id="customers" header="Owes you" onAction={(k) => go(`#/invoices/customers/${k}`)} className="lh-grouped">
                {list.map((c) => { const l = last(c.name); const o = owes(c.name);
                  return <GridListItem key={c.id} id={c.id} description={l ? (o ? label(l) : 'All paid') : 'New'} value={`${fmt(o)} USDC`}>{c.name}</GridListItem>; })}
              </GridList>
            ) : <EmptyState title={q ? 'No customer matches' : 'No customers yet'} description="Add a customer once and pick them on every new invoice." />)
          : <Table label="Customers" columns={[{ label: 'Customer', strong: true }, { label: 'Email' }, { id: 'Last', label: 'Last invoice' }, { id: 'Owes', label: 'Owes you', align: 'end' }, { label: 'Status' }]} rows={rows} onAction={(k) => go(`#/invoices/customers/${k}`)}
              sorts={CUSTOMER_SORTS} sort={sort} onSortChange={setSort}
              empty={<EmptyState title={q ? 'No customer matches' : 'No customers yet'} description="Add a customer once and pick them on every new invoice." />} />}
      </div>
      <NewCustomerDialog isOpen={adding} onOpenChange={setAdding} />
      <FiltersDialog filters={filters} />
    </>
  );
}

// 1.3.b Customer: what they owe, New invoice and Email, the Summary and their invoices.
function Customer({ id }) {
  const roomy = useMedia('(min-width: 768px)');
  const { state } = useStore();
  const c = state.customers.find((x) => x.id === id);
  if (!c) return null;
  const list = state.invoices.filter((i) => i.customer === c.name && i.status !== 'draft');
  const invoiced = list.filter((i) => i.status !== 'cancelled').reduce((s, i) => s + totalOf(i), 0);
  const paid = list.filter((i) => i.status === 'paid').reduce((s, i) => s + totalOf(i), 0);
  const desc = (i) => (i.status === 'paid' ? `Paid ${i.paidOn}` : i.status === 'overdue' ? `${i.dueNote} · due ${i.due}` : i.status === 'cancelled' ? 'Cancelled' : `Due ${i.due}`);
  const copyEmail = () => { try { navigator.clipboard.writeText(c.email); } catch { /* */ } toast('Email copied', 'success', { description: c.email }); };
  const more = [
    { id: 'copy', label: 'Copy email', icon: 'copy', onPress: copyEmail },
    { id: 'delete', label: 'Delete customer', icon: 'close-circle', danger: true, description: 'Their invoices stay', onPress: () => toast('Customer deleted') },
  ];
  return (
    <>
      <Header title={c.name} crumbs={[{ label: 'Customers', href: '#/invoices/customers' }, { label: c.name }]}
        actions={<PageActions more={more} secondary={IOS ? undefined : { id: 'edit', label: 'Edit', onPress: () => toast('Customer details open here') }} primary={IOS ? undefined : { id: 'new', label: 'New invoice', icon: 'plus', onPress: () => go('#/invoices/new') }} />} />
      <div className="lh-section lh-stack">
        <Stat size="l" value={fmt(invoiced - paid)} description={`${c.email} · ${c.place}`}>Owes you, USDC</Stat>
      </div>
      {IOS && <div className="lh-actions"><Button size="l" href="#/invoices/new">New invoice</Button><Button size="l" variant="outlined" tone="secondary" href={`mailto:${c.email}`}>Email</Button></div>}
      <section className="lh-section lh-stack" aria-labelledby="cs"><H2 id="cs">Summary</H2><DescriptionList items={[['Invoiced', `${fmt(invoiced)} USDC`], ['Paid', `${fmt(paid)} USDC`], ['Owes you', `${fmt(invoiced - paid)} USDC`]]} /></section>
      <GridList id="cust-invoices" header="Invoices" onAction={(k) => go(`#/invoices/${k}`)}>
        {list.map((i) => <GridListItem key={i.id} id={i.id} description={desc(i)} value={`${fmt(totalOf(i))} USDC`}>{i.id}</GridListItem>)}
      </GridList>
    </>
  );
}

function Reminders() {
  const [on, setOn] = useState({ all: true, before: true, due: true, after: true, every: false });
  const [preview, setPreview] = useState(false);
  const set = (k) => (v) => { setOn({ ...on, [k]: v }); toast('Changes saved', 'success'); };
  return (
    <div className="lh-narrow">
      <Header title="Reminders" description="We’ll nudge customers by email so you don’t have to chase payments." crumbs={[{ label: 'Invoices', href: '#/invoices' }, { label: 'Reminders' }]} />
      <div className="lh-section lh-form lh-form--wide">
        <Switch leading isSelected={on.all} onChange={set('all')} description="For all unpaid invoices">Automatic reminders</Switch>
        <section className="lh-stack" aria-labelledby="send-r"><H2 id="send-r">Send a reminder</H2>
          <Switch leading isDisabled={!on.all} isSelected={on.before} onChange={set('before')} description="Friendly heads-up">3 days before due date</Switch>
          <Switch leading isDisabled={!on.all} isSelected={on.due} onChange={set('due')} description="“Your invoice is due today”">On the due date</Switch>
          <Switch leading isDisabled={!on.all} isSelected={on.after} onChange={set('after')} description="Polite follow-up">3 days after due date</Switch>
          <Switch leading isDisabled={!on.all} isSelected={on.every} onChange={set('every')} description="Stops when the invoice is paid">Every 7 days until paid</Switch>
        </section>
        <Item label="Preview email" description="Includes the payment link and PDF" onPress={() => setPreview(true)} />
        <p className="text-body-small lh-secondary">You can turn reminders off for a single invoice from its More menu.</p>
      </div>
      <Modal isOpen={preview} onOpenChange={setPreview} width="m">
        <Dialog title="Reminder email" isDismissible
          footer={<div className="srn-foot-end"><Button size="m" variant="outlined" tone="secondary" onPress={() => toast('Test email sent to dawid@firefly.com', 'success')}>Send me a test</Button></div>}>
          <DescriptionList items={[['From', 'Studio North Ltd via Lighthouse'], ['To', 'alex@smithstudio.com']]} />
          <hr className="srn-separator" />
          <h3 className="text-body-strong-large">INV-0013 is due in 3 days</h3>
          <p className="text-body-medium">Hi Alex, a friendly heads-up that invoice INV-0013 for 5,600.00 USDC from Studio North Ltd is due on Nov 7, 2026. You can pay by card, bank transfer or USDC.</p>
          <Button size="l">Pay 5,600.00 USDC</Button>
          <p className="text-body-small lh-secondary">Invoice PDF attached · Sent 3 days before the due date</p>
        </Dialog>
      </Modal>
    </div>
  );
}
