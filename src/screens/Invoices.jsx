import React, { useState } from 'react';
import { Form, MenuTrigger } from 'react-aria-components';
import { Button, ButtonGroup, ButtonIcon, Link, cx } from '../serenity/Button.jsx';
import { TextField, NumberField, Select, TextArea, DatePicker, Checkbox } from '../serenity/Fields.jsx';
import { parseDate } from '@internationalized/date';
import { StepList } from '../serenity/StepList.jsx';
import { DockedAside, navAside, OpenRow } from '../serenity/Aside.jsx';
import { useHeaderSearch } from '../serenity/HeaderSearch.jsx';
import { Dialog, Modal, Menu, MenuItem, MenuSection, MenuSeparator, Popover, toast } from '../serenity/Overlays.jsx';
import { Icon } from '../icons.jsx';
import { Stat, DescriptionList, EmptyState } from '../serenity/Content.jsx';
import { Meter, Banner } from '../serenity/Status.jsx';
import { Header, Table, Tone, SegmentedControl, Switch, ComboBox, H2, Item } from '../serenity/Data.jsx';
import { useStore } from '../data.js';
import { GridList, GridListItem } from '../serenity/GridList.jsx';
import { fmt } from '../format.js';
import { IOS } from '../platform.js';
import { useMedia, useWide } from '../hooks.js';
import { TableBar } from '../serenity/TableBar.jsx';
import { RowList, Named } from '../serenity/RowList.jsx';
import { KpiStrip, SplitBar } from '../serenity/Summary.jsx';
import { Chart, BarPlot } from '../serenity/Chart.jsx';
import { compactK } from '../format.js';
import { Avatar } from '../serenity/Content.jsx';
import { PageActions } from '../serenity/PageActions.jsx';
import { useFilters, FilterButton, FiltersDialog, FilterTags, NoMatches, SortButton, sortItems, orderName } from '../serenity/Filters.jsx';
import { usePreset } from '../hooks.js';
import { useContacts, NewContactDialog } from './Contacts.jsx';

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
// mark as paid, cancel, reminders), 1.4 Reminders. Routes: #/invoices, #/invoices/new, #/invoices/new/<contact>,
// #/invoices/<id>, #/invoices/reminders. 1.3 Customers moved to its own tab, Customers (Dec 11 and 14, 2026):
// #/invoices/customers and #/invoices/customers/<id> open #/customers/pay-you and the customer.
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
  const docked = useWide() && !IOS;
  const [a, b] = parts;
  // After Mercury (Figma 3. Invoices: after Mercury, 1431:28215, Dec 14, 2026): the web editor is full focus with its steps and
  // the live preview; the iPhone keeps its form (iOS unchanged).
  if (a === 'new') return IOS ? <NewInvoiceClassic to={b} /> : <InvoiceEditor to={b} preset={preset} />;
  if (a === 'customers') return <ToContacts id={b} />;
  if (a === 'reminders') return <Reminders />;
  // From 1024 a row opens the invoice beside the list (Figma 3.0.a, the docked panel of the shell); its page is
  // #/invoices/<id>/page (the full-page icon of the panel). Below 1024 #/invoices/<id> is the page.
  if (a && (b === 'page' || !docked)) return <InvoiceDetail id={a} preset={preset} />;
  return (
    <>
      <OpenRow id={docked ? a : undefined}><InvoiceList preset={preset} openId={docked ? a : undefined} /></OpenRow>
      {docked && <InvoiceAside id={a} preset={preset} />}
    </>
  );
}

const dockedNow = () => !IOS && window.matchMedia('(min-width: 1024px)').matches;
const dayOf = (d) => Date.parse(String(d || '').replace(/^.*?([A-Z][a-z]{2} \d{1,2}, \d{4}).*$/, '$1')) || 0;
// The prototype's today is Oct 8, 2026; Paid in the last 90 days counts from Jul 10, 2026.
const PAID_SINCE = Date.parse('Jul 10, 2026');
const isPerson = (state, name) => !!state.customers.find((c) => c.name === name && c.company);
// The list's own order: overdue (most days late first), then waiting (soonest due first), then paid (newest first), drafts last.
const listOrder = (l) => {
  const rank = (i) => ({ overdue: 0, unpaid: 1, paid: 2, draft: 3 }[i.status] ?? 4);
  const late = (i) => (i.status === 'overdue' ? -(parseInt(i.dueNote, 10) || 0) : i.status === 'paid' ? -dayOf(i.paidOn) : dayOf(i.due));
  return l.map((i, n) => [i, n]).sort((x, y) => rank(x[0]) - rank(y[0]) || late(x[0]) - late(y[0]) || x[1] - y[1]).map(([i]) => i);
};
const listTone = { overdue: 'red', unpaid: 'amber', paid: 'green', draft: 'neutral', cancelled: 'neutral' };
const listLabel = { overdue: 'Overdue', unpaid: 'Unpaid', paid: 'Paid', draft: 'Draft', cancelled: 'Cancelled' };

// One figure tile of the Invoices list (after Mercury, Dec 14, 2026). The amount keeps its format (43,530.00); only the
// cents are set smaller and raised, so a screen reader still reads one number.
function InvTile({ value, label, desc, tone }) {
  const dot = value.lastIndexOf('.');
  return (
    <div className="lh-inv-tile">
      <p className={cx('text-web-heading-small', 'lh-inv-tile-value', 'num', tone === 'danger' && 'is-danger')}>
        {dot < 0 ? value : <>{value.slice(0, dot)}<span className="lh-inv-tile-cents">{value.slice(dot)}</span></>}
      </p>
      <p className="text-web-body-medium lh-inv-tile-label">{label}</p>
      <p className="text-web-label-small lh-inv-tile-desc num">{desc}</p>
    </div>
  );
}

// 3.0 Invoices (Figma 1431:28217): New invoice, Search, Filters and More in the header; three quiet figures (Outstanding,
// Overdue, Paid in the last 90 days, Stat m); the saved views in the title row from 1024 (Dec 14, 2026); the table across the
// Pane: Status first, Customer, Amount, Due, Invoice, Sent (Invoice and Sent step aside while an invoice is open beside it).
// States: 3.0.b loading (Skeleton), 3.0.c no invoices yet, 3.0.d couldn’t load (EmptyState m, Try again), 3.0.e More.
const InvoiceList = React.memo(function InvoiceList({ preset = {}, openId }) {
  const { state } = useStore();
  const [load, setLoad] = useState(preset.load || 'ready');
  const fields = [
    { id: 'status', label: 'Status', options: ['Overdue', 'Waiting', 'Paid', 'Draft'], get: (i) => INV_STATUS[i.status] },
    { id: 'customer', label: 'Customer', options: state.customers.map((c) => c.name), get: (i) => i.customer },
  ];
  const filters = useFilters(fields, preset.filters, preset.filtersOpen);
  const [sort, setSort] = useState(preset.sort || null);
  const [view, setView] = useState(() => (location.hash.includes('view=drafts') ? 'drafts' : 'all'));
  const search = useHeaderSearch({ label: 'Search invoices', placeholder: 'Search invoices', query: preset.query });
  const { q } = search;
  const all = load === 'empty' ? [] : state.invoices.filter((i) => !i.archived);
  const filter = { all: (i) => i.status !== 'cancelled' && i.status !== 'draft', unpaid: (i) => i.status === 'unpaid' || i.status === 'overdue', paid: (i) => i.status === 'paid', drafts: (i) => i.status === 'draft' }[view];
  const inView = listOrder(all.filter(filter)).filter((i) => !q || `${i.customer} ${i.id}`.toLowerCase().includes(q.toLowerCase()));
  const list = sortItems(inView.filter(filters.test), INV_SORTS, sort);
  const by = (k) => all.filter((i) => i.status === k);
  const sumOf = (l) => l.reduce((s, i) => s + totalOf(i), 0);
  const owed = [...by('unpaid'), ...by('overdue')];
  const paid90 = by('paid').filter((i) => dayOf(i.paidOn) >= PAID_SINCE);
  const count = (l) => `${l.length} ${l.length === 1 ? 'invoice' : 'invoices'}`;
  const roomy = useMedia('(min-width: 768px)');
  const wide1024 = useMedia('(min-width: 1024px)');
  const slim = wide1024 && !!openId;
  const roomier = useMedia('(min-width: 1280px)');
  const tight = slim && !roomier; // a panel under 1280 leaves the table under 500
  const openRow = (k) => (dockedNow() ? navAside : go)(`#/invoices/${k}`);
  const rows = list.map((i) => ({
    id: i.id, Status: <Tone tone={listTone[i.status]}>{listLabel[i.status]}</Tone>, StatusText: listLabel[i.status],
    Customer: <Named icon={isPerson(state, i.customer) ? 'user' : 'buildings'}>{i.customer}</Named>, CustomerText: i.customer,
    Amount: fmt(totalOf(i)), Due: i.due, Invoice: i.status === 'draft' ? 'Draft' : i.id, Sent: i.status === 'draft' ? 'Not sent' : i.issued,
  }));
  const none = all.length === 0;
  const empty = view === 'drafts'
    ? <EmptyState title="No drafts" description="Invoices you start but don’t send are saved here automatically." />
    : q ? <EmptyState title={`No results for “${q}”`} description="Check the spelling or try another word." action={<Button size="s" variant="outlined" tone="secondary" onPress={search.clear}>Clear search</Button>} />
      : <EmptyState title="No invoices yet" description="Send your first invoice. Customers pay by bank transfer, card or USDC." />;
  const busy = load === 'loading';
  const failed = load === 'error';
  const ready = !busy && !failed;
  const figures = [
    { value: fmt(sumOf(owed)), label: 'Outstanding, USDC', desc: count(owed) },
    { value: fmt(sumOf(by('overdue'))), label: 'Overdue, USDC', desc: count(by('overdue')), tone: by('overdue').length ? 'danger' : undefined },
    { value: fmt(sumOf(paid90)), label: 'Paid in the last 90 days, USDC', desc: count(paid90) },
  ];
  const skel = (w) => <span className="srn-skeleton" style={{ width: w }} />;
  return (
    <div className="lh-inv-wide lh-contents">
      <Header inline title="Invoices"
        toggles={!ready || none ? undefined : IOS ? <SegmentedControl label="View" items={LIST_VIEWS} value={view} onChange={setView} /> : <TableBar part="views" views={LIST_VIEWS} value={view} onChange={setView} />}
        actions={<PageActions tools={ready && !none ? <>{!IOS && search.tool}<FilterButton filters={filters} /></> : null}
          more={ready && !none ? [
            { id: 'reminders', label: 'Reminder settings', icon: 'notifications', onPress: () => go('#/invoices/reminders') },
            { id: 'export', label: 'Export as CSV', icon: 'download', onPress: () => toast('Invoices exported', 'success', { description: `${list.length} rows as CSV` }) },
          ] : []}
          primary={{ id: 'new', label: 'New invoice', icon: 'plus', onPress: () => go('#/invoices/new') }} />} />
      {failed ? (
        <div className="lh-section"><EmptyState size="m" headingLevel={2} icon="cloud-off" title="Couldn’t load your invoices" description="Check your connection, then try again."
          action={<Button size="s" variant="outlined" tone="secondary" onPress={() => setLoad('ready')}>Try again</Button>} /></div>
      ) : none && !busy ? (
        <div className="lh-section"><EmptyState size="l" headingLevel={2} title="No invoices yet" description="Send your first invoice. Customers pay by bank transfer, card or USDC." /></div>
      ) : (
        <div className="lh-section lh-stack" aria-busy={busy || undefined}>
          {busy && <span className="lh-visually-hidden" role="status">Loading</span>}
          {/* The iPhone keeps its one big number (iOS unchanged, Dec 11, 2026). */}
          {IOS ? (!busy && <Stat size="l" value={figures[0].value} description={`${owed.length} unpaid, ${by('overdue').length} overdue`}>Owed to you, USDC</Stat>)
            // Web (user, Dec 14, 2026: "very much like Mercury"): three bordered tiles of equal width, the amount with smaller
            // cents, the label under it and the count under that; Overdue in the danger colour while any invoice is overdue,
            // as its red badge in the table.
            : <div className={cx('lh-inv-tiles', busy && 'motion-loop-shimmer')} aria-hidden={busy || undefined}>
              {figures.map((f) => (busy
                ? <div key={f.label} className="lh-inv-tile">{skel(120)}{skel(140)}{skel(64)}</div>
                : <InvTile key={f.label} {...f} />))}
            </div>}
          {search.rowBare}
          <FilterTags filters={filters} shown={list.length} noun={['invoice', 'invoices']} />
          {(IOS || !roomy) && inView.length > 0 && !busy && <div className="lh-sort-row"><SortButton sorts={INV_SORTS} sort={sort} onSortChange={setSort} /></div>}
          {busy
            ? <div className="lh-skeleton-rows motion-loop-shimmer" aria-hidden="true">{[0, 1, 2, 3, 4].map((n) => <div key={n} className="lh-skeleton-row">{skel(64)}{skel(roomy ? 200 : 140)}{skel(80)}{roomy && skel(96)}</div>)}</div>
            : filters.applied && !list.length
              ? <NoMatches filters={filters} what="invoices" />
              : IOS || !roomy
                ? (list.length
                  ? <RowList id="invoices" label="Invoices" onAction={(k) => go(`#/invoices/${k}`)}
                      items={list.map((i) => ({ id: i.id, status: listLabel[i.status], tone: listTone[i.status], icon: isPerson(state, i.customer) ? 'user' : 'buildings', title: i.customer,
                        sub: i.status === 'draft' ? 'Not sent' : `${i.id} · ${i.status === 'paid' ? `paid ${i.paidOn}` : `due ${i.due}`}`, value: fmt(totalOf(i)) }))} />
                  : empty)
                : <Table variant="lh2" label="Invoices" rows={rows} onAction={openRow} currentKey={openId} empty={empty} sorts={INV_SORTS} sort={sort} onSortChange={setSort}
                    columns={tight ? [{ label: 'Status', width: '23%' }, { label: 'Customer', strong: true, width: '33%' }, { label: 'Amount', align: 'end', strong: true, width: '19%' }, { label: 'Due', muted: true }] : [{ label: 'Status', width: wide1024 ? '12%' : '16%' }, { label: 'Customer', strong: true, width: wide1024 && !slim ? '25%' : '34%' },
                      { label: 'Amount', align: 'end', strong: true, width: wide1024 && !slim ? '13%' : '20%' }, { label: 'Due', muted: true, width: wide1024 && !slim ? '15%' : undefined },
                      wide1024 && !slim && { label: 'Invoice', muted: true, width: '13%' }, wide1024 && !slim && { label: 'Sent', muted: true }].filter(Boolean)} />}
          {!busy && list.length > 0 && <p className="text-body-small lh-secondary">Showing {list.length} of {list.length}</p>}
        </div>
      )}
      <FiltersDialog filters={filters} />
    </div>
  );
});

// 3.0.a Invoice open beside the list (Figma 1433:28422): the docked panel (Size/360). Previous and next move through the list,
// full page opens #/invoices/<id>/page, More holds Download PDF, Duplicate, reminders and Cancel invoice; X closes. The status,
// the amount and its due date, Send reminder and Mark as paid, then Details, Items, Payment page and Activity.
// 3.0.f Send reminder: sent at once, a Toast and a line in Activity. 3.0.g Mark as paid: the dialog; 3.0.h paid with Undo.
function InvoiceAside({ id, preset = {} }) {
  const { state, dispatch } = useStore();
  const inv = id && state.invoices.find((i) => i.id === id);
  const [dialog, setDialog] = useState(preset.dialog || null);
  const [paid, setPaid] = useState({ date: today(), method: 'Bank transfer', ref: '' });
  const close = () => navAside('#/invoices');
  const order = listOrder(state.invoices.filter((i) => !i.archived && i.status !== 'cancelled' && i.status !== 'draft'));
  const at = inv ? order.findIndex((i) => i.id === inv.id) : -1;
  const step = (d) => { const n = order[at + d]; if (n) navAside(`#/invoices/${n.id}`); };
  if (!inv) return <DockedAside id={undefined} />;
  const total = totalOf(inv);
  const c = state.customers.find((x) => x.name === inv.customer);
  const open = inv.status === 'unpaid' || inv.status === 'overdue';
  const update = (patch, log) => dispatch({ type: 'invoice-update', id: inv.id, patch, log });
  const remind = () => { update({}, [`Reminder sent to ${c?.email || inv.customer}`, 'Just now']); toast(`Reminder sent to ${inv.customer}`, 'success'); };
  const markPaid = () => {
    const before = { status: inv.status, paidOn: inv.paidOn, paidWith: inv.paidWith };
    update({ status: 'paid', paidOn: paid.date, paidWith: paid.method }, ['Marked as paid', 'Just now']); setDialog(null);
    toast(`${inv.id} marked as paid`, 'success', { action: { label: 'Undo', onPress: () => dispatch({ type: 'invoice-update', id: inv.id, patch: { ...before, activity: inv.activity } }) } });
  };
  const more = [
    { id: 'pdf', label: 'Download PDF', icon: 'download', onPress: () => toast(`${inv.id}.pdf downloaded`, 'success') },
    { id: 'duplicate', label: 'Duplicate', icon: 'copy', onPress: () => go('#/invoices/new') },
    ...(open ? [{ id: 'reminders', label: inv.reminders ? 'Turn off reminders' : 'Turn on reminders', icon: 'notifications', onPress: () => { update({ reminders: !inv.reminders }); toast(inv.reminders ? 'Reminders off for this invoice' : 'Reminders on for this invoice'); } },
      { id: 'cancel', label: 'Cancel invoice', icon: 'close-circle', danger: true, onPress: () => setDialog('cancel') }] : []),
  ];
  const tools = (
    <>
      <ButtonIcon size="s" isSquare={false} aria-label="Previous invoice" isDisabled={at <= 0} onPress={() => step(-1)}><Icon name="chevron-up" size={16} /></ButtonIcon>
      <ButtonIcon size="s" isSquare={false} aria-label="Next invoice" isDisabled={at < 0 || at >= order.length - 1} onPress={() => step(1)}><Icon name="chevron-down" size={16} /></ButtonIcon>
      <ButtonIcon size="s" isSquare={false} aria-label="Open the full invoice" onPress={() => go(`#/invoices/${inv.id}/page`)}><Icon name="full-screen" size={16} /></ButtonIcon>
      <MenuTrigger>
        <ButtonIcon size="s" isSquare={false} aria-label="More"><Icon name="more" size={16} /></ButtonIcon>
        <Popover placement="bottom end" className="srn-popover--menu">
          <Menu aria-label="Invoice actions" onAction={(k) => more.find((m) => m.id === k)?.onPress()}>
            {more.map((m) => <MenuItem key={m.id} id={m.id} className={m.danger ? 'is-danger' : undefined} leading={<Icon name={m.icon} size={16} />}>{m.label}</MenuItem>)}
          </Menu>
        </Popover>
      </MenuTrigger>
    </>
  );
  const link = `lighthouse.app/pay/${inv.id}`;
  const sub = { unpaid: `Due ${inv.due}`, overdue: `Was due ${inv.due}`, paid: `Paid ${inv.paidOn}${inv.paidWith ? ` by ${inv.paidWith.toLowerCase()}` : ''}`, cancelled: 'Cancelled' }[inv.status] || '';
  const label = inv.status === 'paid' ? `${inv.customer} paid, USDC` : inv.status === 'cancelled' ? 'Cancelled, USDC' : `${inv.customer} owes you, USDC`;
  return (
    <>
      <DockedAside id={inv.id} title={inv.id} titleId="inv-aside-title" onClose={close} tools={tools}>
        <div className="lh-stack-s">
          <div><Tone tone={listTone[inv.status]}>{listLabel[inv.status]}</Tone></div>
          <Stat size="m" value={fmt(total)} description={sub}>{label}</Stat>
        </div>
        {open && (
          <div className="lh-inv-aside-acts">
            <Button size="s" variant="outlined" tone="secondary" onPress={remind}>Send reminder</Button>
            <Button size="s" variant="outlined" tone="secondary" onPress={() => setDialog('paid')}>Mark as paid</Button>
          </div>
        )}
        <section className="lh-aside-sec" aria-labelledby="inv-a-details"><h3 id="inv-a-details" className="text-label-strong-medium">Details</h3>
          <ul className="lh-aside-list">
            {[['Customer', inv.customer], ['Email', c?.email || '—'], ['Invoice date', inv.issued], ['Due date', inv.due], ['Paid to', inv.account || 'Operating ••4417'], ['Ways to pay', 'Bank transfer, card, USDC']]
              .map(([k, v]) => <li key={k} className="text-body-medium"><span className="lh-secondary">{k}</span><span>{v}</span></li>)}
          </ul>
        </section>
        <section className="lh-aside-sec" aria-labelledby="inv-a-items"><h3 id="inv-a-items" className="text-label-strong-medium">Items</h3>
          <ul className="lh-aside-list">
            {inv.items.map(([d, qn, p], n) => <li key={n} className="text-body-medium"><span className="lh-secondary">{d}, {qn} × {fmt(p)}</span><span className="num">{fmt(qn * p)}</span></li>)}
            <li className="text-body-medium"><span className="lh-secondary">Total, USDC</span><span className="num text-label-strong-medium">{fmt(total)}</span></li>
          </ul>
        </section>
        {inv.status !== 'cancelled' && (
          <section className="lh-aside-sec" aria-labelledby="inv-a-page"><h3 id="inv-a-page" className="text-label-strong-medium">Payment page</h3>
            <div className="lh-inv-link"><Link href={`#/invoices/${inv.id}/page`}>{link}</Link>
              <ButtonIcon size="s" isSquare={false} aria-label="Copy the payment page link" onPress={() => { try { navigator.clipboard.writeText(link); } catch { /* */ } toast('Link copied', 'success'); }}><Icon name="copy" size={16} /></ButtonIcon></div>
          </section>
        )}
        <section className="lh-aside-sec" aria-labelledby="inv-a-act"><h3 id="inv-a-act" className="text-label-strong-medium">Activity</h3>
          <ul className="lh-inv-activity">{inv.activity.map(([what, when], n) => <li key={n}><span className="text-body-medium">{what}</span><span className="text-body-small lh-secondary">{when}</span></li>)}</ul>
        </section>
      </DockedAside>
      <Modal isOpen={dialog === 'paid'} onOpenChange={(o) => !o && setDialog(null)}>
        <Form onSubmit={(e) => { e.preventDefault(); markPaid(); }}>
          <Dialog title="Mark as paid" subtitle={`Use this when ${inv.customer} paid you outside Lighthouse. The payment link will stop working.`}
            footer={<ButtonGroup><Button slot="close" variant="outlined" tone="secondary" size="m">Cancel</Button><Button type="submit" size="m">Mark as paid</Button></ButtonGroup>}>
            <Select label="Paid on" items={[today(), 'Yesterday', 'Oct 6, 2026']} selectedKey={paid.date} onSelectionChange={(x) => setPaid({ ...paid, date: x })} size="l" />
            <Select label="Paid with" items={['Bank transfer', 'Card', 'Cash', 'Other']} selectedKey={paid.method} onSelectionChange={(x) => setPaid({ ...paid, method: x })} size="l" />
            <TextField label="Note" optional size="l" placeholder="e.g. Wire ref. 88213" value={paid.ref} onChange={(x) => setPaid({ ...paid, ref: x })} />
          </Dialog>
        </Form>
      </Modal>
      <Modal isOpen={dialog === 'cancel'} onOpenChange={(o) => !o && setDialog(null)}>
        <Dialog title={`Cancel ${inv.id}?`} subtitle={`${inv.customer} won’t be able to pay it and the payment link will stop working. You can’t undo this.`}
          footer={<ButtonGroup><Button slot="close" variant="outlined" tone="secondary" size="m">Keep invoice</Button><Button size="m" tone="danger" onPress={() => { update({ status: 'cancelled', cancelledOn: 'today' }, ['Cancelled', 'Just now']); setDialog(null); toast('Invoice cancelled'); }}>Cancel invoice</Button></ButtonGroup>} />
      </Modal>
    </>
  );
}
const today = () => 'Oct 8, 2026';

// 3.1 New invoice (Figma 1434:28658, after Mercury): full focus, no Sidebar. On the left the steps (StepList: Details, Payment,
// Review) and the form; on the right the invoice as the customer gets it, updated as you type, with Invoice and Payment page
// (SegmentedControl, SR-048). X closes and keeps the draft. Below 1024 the preview opens from the top bar in a Modal.
// States: 3.1.e Bill to open, 3.1.f Add item, 3.1.g errors on Continue, 3.1.h couldn’t send (danger Banner, SR-239), 3.1.d sent.
const STEPS = [{ id: 'details', label: 'Details' }, { id: 'payment', label: 'Payment' }, { id: 'review', label: 'Review' }];
// Due date (decision 1A, Dec 14, 2026): a Serenity DatePicker (SR-174, SR-175), typed or picked, no earlier than the invoice
// date; the line under it counts the days from the invoice date. The store keeps it as text ("Nov 7, 2026", SR-101).
const PROTO_TODAY = parseDate('2026-10-08');
const toCal = (t) => { const m = /^([A-Z][a-z]{2}) (\d{1,2}), (\d{4})$/.exec(t || ''); return m ? parseDate(`${m[3]}-${String(MONTHS3.indexOf(m[1]) + 1).padStart(2, '0')}-${m[2].padStart(2, '0')}`) : null; };
const dueIn = (inv) => { const d = toCal(inv.due); const from = inv.issued || PROTO_TODAY; if (!d) return undefined; const n = d.compare(from); return n === 0 ? (inv.issued ? 'On the invoice date' : 'Today') : n === 1 ? 'In 1 day' : n > 1 ? `In ${n} days` : undefined; };
const WAYS = [['bank', 'Bank transfer', 'pays in SGD or AED to your account details.'], ['card', 'Card', 'pays on the payment page.'], ['usdc', 'USDC', 'sends USDC on Base or Solana.']];
function InvoiceEditor({ to, preset = {} }) {
  const { state, dispatch } = useStore();
  const contacts = useContacts();
  const wide = useMedia('(min-width: 1024px)');
  const [step, setStep] = useState(preset.step || 'details');
  const [view, setView] = useState(preset.view || 'invoice');
  const [inv, setInv] = useState(() => ({
    customer: preset.blank ? '' : contacts.find((x) => x.id === to)?.name || 'Alex Smith', no: null, issued: parseDate('2026-10-08'), due: 'Nov 7, 2026', repeat: false,
    account: 'Operating ••4417', ways: { bank: true, card: true, usdc: true }, note: preset.blank ? '' : 'Thanks for the project, Alex. It was a pleasure.', copy: true,
    items: preset.blank ? [] : [['Brand identity', 1, 2400], ['Website design', 1, 3200]],
  }));
  const [errors, setErrors] = useState(preset.errors ? { customer: 'Choose who the invoice is for.', items: 'Add at least one item.' } : {});
  const [itemOpen, setItemOpen] = useState(!!preset.itemOpen);
  const [item, setItem] = useState({ d: '', q: 1, p: NaN });
  const [custOpen, setCustOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(!!preset.failed);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [no] = useState(() => { let n; do { n = `INV-${String(nextNo++).padStart(4, '0')}`; } while (state.invoices.some((i) => i.id === n)); return n; });
  const total = totalOf(inv);
  const c = contacts.find((x) => x.name === inv.customer);
  const first = (inv.customer || 'the customer').split(' ')[0];
  const ways = WAYS.filter(([k]) => inv.ways[k]).map(([, l]) => l);
  const waysText = ways.length ? ways.join(', ').replace(/, ([^,]*)$/, ' or $1') : '—';
  const issuedText = inv.issued ? fmtDate(inv.issued) : '—';
  const check = () => {
    const e = {};
    if (!c) e.customer = 'Choose who the invoice is for.';
    if (!inv.items.length) e.items = 'Add at least one item.';
    setErrors(e); return !e.customer && !e.items;
  };
  const checkDates = () => {
    const d = toCal(inv.due);
    const e = { ...errors, due: !d ? 'Enter a due date, or pick one from the calendar.' : inv.issued && d.compare(inv.issued) < 0 ? 'The due date can’t be before the invoice date.' : undefined };
    setErrors(e); return !e.due;
  };
  const saveDraft = () => dispatch({ type: 'invoice-save', invoice: { id: `DRAFT-${no}`, customer: inv.customer || 'No customer yet', due: inv.due, status: 'draft', items: inv.items, issued: '—', reminders: true, activity: [['Saved automatically', 'Just now']] } });
  const closeEditor = () => { if (step !== 'sent') { saveDraft(); toast('Draft saved', 'neutral', { description: 'Find it in Drafts' }); } go('#/invoices'); };
  const send = () => {
    if (preset.failOnSend && !failed) { setSending(true); setTimeout(() => { setSending(false); setFailed(true); }, 900); return; }
    setSending(true);
    setTimeout(() => {
      setSending(false); setFailed(false);
      dispatch({ type: 'invoice-save', invoice: { id: no, customer: inv.customer, due: inv.due, dueNote: dueIn(inv) ? `due ${dueIn(inv).replace(/^In/, 'in').replace('On the invoice date', 'on the invoice date')}` : undefined, status: 'unpaid', items: inv.items, issued: issuedText, account: inv.account, reminders: true, activity: [['Sent to ' + (c?.email || inv.customer), 'Just now'], ['Created', 'Just now']] } });
      setStep('sent');
    }, 700);
  };
  const next = () => {
    if (step === 'details') { if (check()) setStep('payment'); return; }
    if (step === 'payment') { if (checkDates()) setStep('review'); return; }
    if (step === 'review') send();
  };
  const back = () => setStep(step === 'review' ? 'payment' : 'details');
  const saveItem = (e) => {
    e.preventDefault(); if (!item.d.trim() || !(item.p > 0)) return;
    const row = [item.d.trim(), item.q || 1, item.p];
    setInv({ ...inv, items: item.i == null ? [...inv.items, row] : inv.items.map((x, j) => (j === item.i ? row : x)) });
    setErrors({ ...errors, items: undefined }); setItem({ d: '', q: 1, p: NaN }); setItemOpen(false);
  };
  const removeItem = () => { setInv({ ...inv, items: inv.items.filter((_, j) => j !== item.i) }); setItem({ d: '', q: 1, p: NaN }); setItemOpen(false); };
  const typed = inv.customer.trim();
  const custItems = [...contacts.filter((x) => !typed || c || x.name.toLowerCase().includes(typed.toLowerCase())).map((x) => ({ id: x.name, label: x.name, description: x.email || (x.pay ? x.pay.short : 'No email yet') })),
    { id: '__new', label: typed && !c ? `New customer “${typed}”` : 'New customer', leading: <Icon name="plus" size={16} /> }];
  const link = `lighthouse.app/pay/${no}`;

  const paper = view === 'invoice' ? (
    <article className="lh-inv-paper effect-elevation-raised" aria-label={`Invoice ${no}, preview`}>
      <div className="lh-inv-paper-head">
        <p className="text-subtitle-large">Invoice</p>
        <div className="lh-inv-paper-id"><span className="text-label-strong-medium">{no}</span><span className="text-body-small lh-secondary">Issued {issuedText}</span></div>
      </div>
      <div className="lh-inv-paper-parties">
        <div className="lh-stack-xs text-body-small"><span className="lh-secondary">From</span><span>Firefly LLC</span><span>dawid@firefly.co</span><span>Singapore</span></div>
        <div className="lh-stack-xs text-body-small"><span className="lh-secondary">Bill to</span><span>{c ? c.name : 'Customer'}</span>{c?.email && <span>{c.email}</span>}</div>
      </div>
      <p className="text-body-strong-large num">{fmt(total)} USDC due {inv.due}</p>
      <table className="lh-inv-paper-items text-body-small">
        <thead><tr><th className="lh-secondary">Item</th><th className="lh-secondary is-end">Qty</th><th className="lh-secondary is-end">Price</th><th className="lh-secondary is-end">Amount</th></tr></thead>
        <tbody>{inv.items.map(([d, qn, p], n) => <tr key={n}><td>{d}</td><td className="is-end num">{qn}</td><td className="is-end num">{fmt(p)}</td><td className="is-end num">{fmt(qn * p)}</td></tr>)}</tbody>
        <tfoot><tr><td colSpan={3} className="text-label-strong-medium">Total, USDC</td><td className="is-end num text-label-strong-medium">{fmt(total)}</td></tr></tfoot>
      </table>
      <div className="lh-stack-xs text-body-small"><span className="lh-secondary">Ways to pay</span><span>Pay online at {link} by {waysText.replace(/Bank transfer|Card/g, (m) => m.toLowerCase())}.</span></div>
      {inv.note && <div className="lh-stack-xs text-body-small"><span className="lh-secondary">Note</span><span>{inv.note}</span></div>}
    </article>
  ) : (
    <article className="lh-inv-paper effect-elevation-raised" aria-label="Payment page, preview">
      <p className="text-subtitle-large">Invoice from Firefly LLC</p>
      <Stat size="m" value={fmt(total)} description={`${no} for ${c ? c.name : 'your customer'}`}>USDC, due {inv.due}</Stat>
      <div><Link onPress={() => toast(`${no}.pdf downloaded`, 'success')}>Download invoice</Link></div>
      {inv.note && <div className="lh-stack-xs"><span className="text-body-small lh-secondary">Note from Firefly LLC</span><span className="text-body-medium">{inv.note}</span></div>}
      <div className="lh-stack-s"><p className="text-label-medium">Pay with</p>
        {ways.map((w) => <Button key={w} size="l" variant="outlined" tone="secondary" className="lh-full" onPress={() => toast(`${c ? c.name : 'Your customer'} pays by ${w.toLowerCase()} here`, 'neutral', { quiet: true })}>{w}</Button>)}
      </div>
    </article>
  );
  const preview = (
    <>
      <SegmentedControl label="Preview" items={[{ id: 'invoice', label: 'Invoice' }, { id: 'page', label: 'Payment page' }]} value={view} onChange={setView} />
      {view === 'page' && <p className="text-body-small lh-secondary">{link}</p>}
      {paper}
    </>
  );

  let title; let body; let foot;
  if (step === 'sent') {
    title = null;
    body = (
      <div className="lh-stack lh-inv-sent">
        <span className="lh-inv-sent-mark" aria-hidden="true"><Icon name="check-circle" size={40} /></span>
        <div className="lh-stack-s"><h2 className="text-subtitle-large">Invoice sent</h2>
          <p className="text-body-large lh-secondary">{inv.customer} gets it by email now. We let you know when it’s opened and when it’s paid.</p></div>
        <Stat size="m" value={fmt(total)} description={`Due ${inv.due}`}>{inv.customer} owes you, USDC</Stat>
        <div className="lh-inv-link-field">
          <TextField label="Payment page" size="l" value={link} isReadOnly className="lh-grow" />
          <ButtonIcon size="l" variant="outlined" isSquare={false} aria-label="Copy the payment page link" onPress={() => { try { navigator.clipboard.writeText(link); } catch { /* */ } toast('Link copied', 'success'); }}><Icon name="copy" size={20} /></ButtonIcon>
        </div>
      </div>
    );
    foot = <><Button size="l" onPress={() => go(wide ? `#/invoices/${no}` : `#/invoices/${no}`)}>See invoice</Button><Button size="l" variant="outlined" tone="secondary" onPress={() => { location.hash = '#/invoices/new'; location.reload(); }}>New invoice</Button></>;
  } else if (step === 'details') {
    title = 'Details';
    body = (
      <>
        <ComboBox label="Bill to" placeholder="Choose a customer" items={custItems} allowsCustomValue defaultOpen={!!preset.billOpen}
          selectedKey={c ? c.name : null} defaultInputValue={inv.customer} description={c && !errors.customer ? c.email : undefined}
          onSelectionChange={(k) => { if (k === '__new') setCustOpen(true); else if (k) { setInv({ ...inv, customer: k }); setErrors({ ...errors, customer: undefined }); } }}
          onInputChange={(t) => { if (!contacts.some((x) => x.name === t)) setInv((x) => ({ ...x, customer: t })); }} isInvalid={!!errors.customer} errorMessage={errors.customer} />
        <TextField label="Invoice number" size="l" value={no} isReadOnly description="The next free number" />
        <div className="lh-stack lh-stack--tight">
          {inv.items.length > 0
            ? <GridList id="inv-items" header="Items" onAction={(k) => { const i = Number(k); const [d, qn, pr] = inv.items[i]; setItem({ d, q: qn, p: pr, i }); setItemOpen(true); }}>
                {inv.items.map(([d, qn, pr], i) => <GridListItem key={`${d}-${i}`} id={String(i)} description={`${qn} × ${fmt(pr)}`} value={`${fmt(qn * pr)} USDC`}>{d}</GridListItem>)}
              </GridList>
            : <p className="text-body-small lh-secondary">Items</p>}
          <Button size="m" variant="outlined" tone="secondary" onPress={() => { setItem({ d: '', q: 1, p: NaN }); setItemOpen(true); }}>Add item</Button>
          {errors.items && <p className="srn-field-error text-body-small" role="alert">{errors.items}</p>}
        </div>
        <div className="lh-inv-total text-body-medium"><span className="lh-secondary">Total, USDC</span><span className="num text-label-strong-medium">{fmt(total)}</span></div>
      </>
    );
  } else if (step === 'payment') {
    title = 'Payment';
    body = (
      <>
        <div className="lh-inv-dates">
          <DatePicker label="Invoice date" value={inv.issued} today={PROTO_TODAY} onChange={(d) => setInv({ ...inv, issued: d })} />
          <DatePicker label="Due date" value={toCal(inv.due)} minValue={inv.issued || undefined} today={PROTO_TODAY}
            onChange={(d) => { setInv({ ...inv, due: d ? fmtDate(d) : '' }); if (errors.due) setErrors({ ...errors, due: undefined }); }}
            isInvalid={!!errors.due} errorMessage={errors.due} description={errors.due ? undefined : dueIn(inv)} />
        </div>
        <Switch leading isSelected={inv.repeat} onChange={(v) => setInv({ ...inv, repeat: v })} description="Send it again every month">Repeat this invoice</Switch>
        <Select label="Paid to" items={['Operating ••4417', 'Reserve ••1794']} selectedKey={inv.account} onSelectionChange={(x) => setInv({ ...inv, account: x })} size="l" description="Payments land in this account" />
        <fieldset className="lh-inv-ways"><legend className="text-label-medium">Ways to pay</legend>
          {WAYS.map(([k, l, d]) => (
            <Checkbox key={k} isSelected={inv.ways[k]} onChange={(v) => setInv({ ...inv, ways: { ...inv.ways, [k]: v } })}>
              <span className="lh-stack-xs"><span>{l}</span><span className="text-body-small lh-secondary">{first} {d}</span></span>
            </Checkbox>
          ))}
        </fieldset>
        <TextArea label={`Note for ${first}`} optional value={inv.note} onChange={(x) => setInv({ ...inv, note: x })} rows={3} />
      </>
    );
  } else {
    title = 'Review';
    const rowsR = [['Bill to', inv.customer], ['Sent to', c?.email || '—'], ['Invoice', no], ['Amount', `${fmt(total)} USDC`], ['Invoice date', issuedText], ['Due date', `${inv.due}${dueIn(inv) ? `, ${dueIn(inv).toLowerCase()}` : ''}`],
      ['Repeats', inv.repeat ? 'Every month' : 'No'], ['Paid to', inv.account], ['Ways to pay', ways.map((w, n) => (n && w === 'Card' ? 'card' : w)).join(', ') || '—'], ...(inv.note ? [['Note', inv.note]] : [])];
    body = (
      <>
        {failed && <Banner tone="danger" title="Couldn’t send the invoice">Your draft is saved. Check your connection, then send it again.</Banner>}
        <DescriptionList items={rowsR} />
        <Checkbox isSelected={inv.copy} onChange={(v) => setInv({ ...inv, copy: v })}>Send me a copy at dawid@firefly.co</Checkbox>
      </>
    );
  }
  if (step !== 'sent') {
    foot = (
      <>
        {step !== 'details' && <Button size="l" variant="outlined" tone="secondary" onPress={back}>Back</Button>}
        <Button size="l" isPending={sending} pendingLabel="Sending" onPress={next}>{step === 'review' ? 'Send invoice' : 'Continue'}</Button>
      </>
    );
  }
  return (
    <div className="lh-inv-editor">
      <div className="lh-inv-editor-main">
        <div className="lh-inv-editor-top">
          <ButtonIcon size="s" isSquare={false} aria-label="Close" onPress={closeEditor}><Icon name="close" size={20} /></ButtonIcon>
          <h1 className="text-label-strong-medium lh-grow">New invoice</h1>
          {step !== 'sent' && <span className="text-body-small lh-secondary">Draft saved</span>}
          {!wide && <Button size="s" variant="outlined" tone="secondary" onPress={() => setPreviewOpen(true)}>Preview</Button>}
        </div>
        {step !== 'sent' && <div className="lh-inv-editor-steps"><StepList label="Invoice steps" steps={STEPS} current={step} onStep={setStep} /></div>}
        <Form className="lh-inv-editor-form" validationBehavior="aria" onSubmit={(e) => { e.preventDefault(); next(); }}>
          {title && <h2 className="text-subtitle-large">{title}</h2>}
          {body}
        </Form>
        <div className="lh-inv-editor-foot">{foot}</div>
      </div>
      {wide && <aside className="lh-inv-editor-preview" aria-label="Preview">{preview}</aside>}
      <Modal isOpen={previewOpen} onOpenChange={setPreviewOpen} width="m">
        <Dialog title="Preview" isDismissible><div className="lh-inv-preview-modal">{preview}</div></Dialog>
      </Modal>
      <Modal isOpen={itemOpen} onOpenChange={setItemOpen} width="m">
        <Form onSubmit={saveItem}>
          <Dialog title={item.i == null ? 'Add item' : 'Edit item'} footer={<ButtonGroup>{item.i != null && <Button variant="ghost" tone="danger" size="m" onPress={removeItem}>Remove</Button>}<Button slot="close" variant="outlined" tone="secondary" size="m">Cancel</Button><Button type="submit" size="m">{item.i == null ? 'Add item' : 'Save'}</Button></ButtonGroup>}>
            <TextField label="Description" size="l" autoFocus value={item.d} onChange={(x) => setItem({ ...item, d: x })} isRequired placeholder="Website design" description="Shows on the invoice" />
            <NumberField label="Quantity" size="l" value={item.q} onChange={(x) => setItem({ ...item, q: x })} minValue={1} />
            <NumberField label="Unit price" size="l" suffix="USDC" value={item.p} onChange={(x) => setItem({ ...item, p: x })} minValue={0} formatOptions={{ minimumFractionDigits: 2 }} isRequired
              description={item.p > 0 ? `Line total ${fmt((item.q || 1) * item.p)} USDC` : undefined} />
          </Dialog>
        </Form>
      </Modal>
      <NewContactDialog isOpen={custOpen} onOpenChange={setCustOpen} initialName={typed && !c ? typed : ''} onAdded={(name) => { setInv({ ...inv, customer: name }); setErrors({ ...errors, customer: undefined }); }} />
    </div>
  );
}
const MONTHS3 = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const fmtDate = (d) => `${MONTHS3[d.month - 1]} ${d.day}, ${d.year}`;

let nextNo = 14;
function NewInvoiceClassic({ to }) {
  const { state, dispatch } = useStore();
  const contacts = useContacts();
  const [step, setStep] = useState('form');
  const [inv, setInv] = useState({ customer: contacts.find((x) => x.id === to)?.name || 'Alex Smith', due: 'Nov 7, 2026', account: 'Operating ••4417', items: [['Brand identity', 1, 2400], ['Website design', 1, 3200]] });
  const [errors, setErrors] = useState({});
  const [itemOpen, setItemOpen] = useState(false);
  const [item, setItem] = useState({ d: '', q: 1, p: NaN });
  const [custOpen, setCustOpen] = useState(false);
  const [cust, setCust] = useState({ kind: 'Business', name: '', email: '', country: 'United Kingdom', address: '', tax: '' });
  // The next free number (the list holds INV-0015 to INV-0034 since Dec 10, 2026).
  const [no] = useState(() => { let n; do { n = `INV-${String(nextNo++).padStart(4, '0')}`; } while (state.invoices.some((i) => i.id === n)); return n; });
  const total = totalOf(inv);
  // Bill to lists everyone in Customers (Figma 👷 Design: Customers, 1.3), by name; New customer last.
  const c = contacts.find((x) => x.name === inv.customer);
  const check = () => {
    const e = {};
    if (!c) e.customer = 'Choose a contact or add a new one.';
    if (!inv.items.length) e.items = 'Add at least one item';
    const d = toCal(inv.due);
    if (!d) e.due = 'Enter a due date, or pick one from the calendar.';
    else if (d.compare(PROTO_TODAY) < 0) e.due = 'The due date can’t be in the past. Pick today or later.';
    setErrors(e); return !e.customer && !e.items && !e.due;
  };
  const save = (status) => {
    dispatch({ type: 'invoice-save', invoice: { id: status === 'draft' ? `DRAFT-${no}` : no, customer: inv.customer, due: inv.due, dueNote: dueIn(inv) ? `due ${dueIn(inv).replace(/^In/, 'in').replace('On the invoice date', 'today')}` : undefined, status, items: inv.items, issued: 'Today', reminders: true, activity: status === 'draft' ? [['Saved as draft', 'Just now']] : [['Sent', 'Just now'], ['Created', 'Just now']] } });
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
  const about = (x) => `${x.type === 'Both' ? 'Customer and recipient' : x.type === 'New' ? 'Contact' : x.type} · ${x.email || (x.pay ? x.pay.short : 'no email yet')}`;
  const custItems = [...contacts.filter((x) => !typed || c || x.name.toLowerCase().includes(typed.toLowerCase())).map((x) => ({ id: x.name, label: x.name, description: about(x) })),
    ...(!c && typed ? [{ id: '__new', label: `New customer “${typed}”`, leading: <Icon name="plus" size={16} /> }] : [])];
  return (
    <div className="lh-narrow">
      <Header title="New invoice" crumbs={[{ label: 'Invoices', href: '#/invoices' }, { label: 'New invoice' }]} />
      <Form onSubmit={(e) => { e.preventDefault(); if (check()) setStep('preview'); }} validationBehavior="aria" className="lh-section lh-form lh-form--wide">
        <Stat size="l" value={fmt(total)}>Total, USDC</Stat>
        <ComboBox label="Bill to" placeholder="Search customers" items={custItems} allowsCustomValue
          selectedKey={c ? c.name : null} defaultInputValue={inv.customer} description={c ? (c.email || about(c)) : undefined}
          onSelectionChange={(k) => { if (k === '__new') { setCust({ ...cust, name: typed }); setCustOpen(true); } else if (k) { setInv({ ...inv, customer: k }); setErrors({ ...errors, customer: undefined }); } }}
          onInputChange={(t) => { if (!contacts.some((x) => x.name === t)) setInv((x) => ({ ...x, customer: t })); }} isInvalid={!!errors.customer} errorMessage={errors.customer} />
        {/* iPhone (decision 2A, Dec 14, 2026): a DatePicker whose calendar opens in a bottom Sheet (SR-175), no longer a Select of four dates. */}
        <DatePicker label="Due date" value={toCal(inv.due)} minValue={PROTO_TODAY} today={PROTO_TODAY}
          onChange={(d) => { setInv({ ...inv, due: d ? fmtDate(d) : '' }); if (errors.due) setErrors({ ...errors, due: undefined }); }}
          isInvalid={!!errors.due} errorMessage={errors.due} description={errors.due ? undefined : dueIn(inv)} />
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
      <NewContactDialog isOpen={custOpen} onOpenChange={setCustOpen} initialName={cust.name} onAdded={(name) => { setInv({ ...inv, customer: name }); setErrors({ ...errors, customer: undefined }); }} />
    </div>
  );
}

function InvoiceDetail({ id, preset = {} }) {
  const { state, dispatch } = useStore();
  const inv = state.invoices.find((i) => i.id === id);
  const [dialog, setDialog] = useState(preset.dialog || null);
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
      <Header inline title={draft ? 'Draft' : inv.id} crumbs={[{ label: 'Invoices', href: '#/invoices' }, { label: draft ? 'Draft' : inv.id }]} badges={<Tone tone={s.badge[1]}>{s.badge[0]}</Tone>} actions={<PageActions tools={share} {...actions} />} />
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

// The Customers tab replaced Invoices › Customers (Dec 11 and 14, 2026): the old addresses open their new place.
function ToContacts({ id }) {
  const { state } = useStore();
  const c = id && state.customers.find((x) => x.id === id);
  React.useEffect(() => { location.replace(c ? `#/customers/${c.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}` : '#/customers/pay-you'); }, [c]);
  return null;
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
