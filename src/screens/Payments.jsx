import React, { useState } from 'react';
import { FileTrigger, MenuTrigger } from 'react-aria-components';
import { Button, ButtonGroup, ButtonIcon } from '../serenity/Button.jsx';
import { toast, Popover, Menu, MenuItem, Dialog, Modal, Sheet } from '../serenity/Overlays.jsx';
import { KpiStrip } from '../serenity/Summary.jsx';
import { DescriptionList } from '../serenity/Content.jsx';
import { Icon } from '../icons.jsx';
import { useWide, usePreset, useMedia } from '../hooks.js';
import { DockedAside, navAside, OpenRow } from '../serenity/Aside.jsx';
import { TableBar } from '../serenity/TableBar.jsx';
import { RowList, Named } from '../serenity/RowList.jsx';
import { Stat, EmptyState } from '../serenity/Content.jsx';
import { Meter } from '../serenity/Status.jsx';
import { Chart, BarPlot } from '../serenity/Chart.jsx';
import { GridList, GridListItem } from '../serenity/GridList.jsx';
import { Header, Table, Tone, SegmentedControl, H2 } from '../serenity/Data.jsx';
import { useStore } from '../data.js';
import { PageActions } from '../serenity/PageActions.jsx';
import { IOS } from '../platform.js';
import { moneyMovement } from '../seed.js';
import { useFilters, FilterButton, FiltersDialog, FilterTags, NoMatches, SortButton, sortItems, orderName } from '../serenity/Filters.jsx';
import { fmt, signed, compactK } from '../format.js';

const go = (h) => { location.hash = h; };

// Payments (Figma 51:5678): 1.0 Inbox, 1.0.a To pay (Stage 1 is one person, so nothing waits for someone's approval; decision 1B, Dec 8, 2026), 1.0.b Scheduled, 1.0.c Paid (the SegmentedControl views),
// 1.0.d You’re all caught up and 1.0.e Couldn’t load. From 1024 up the bills are a Table; below it they are GridLists by
// group (Overdue, Due soon, To pay, Scheduled, Drafts). preset: { view, state: 'empty' | 'error' }.
const VIEWS = [{ id: 'inbox', label: 'Inbox' }, { id: 'approval', label: 'To pay' }, { id: 'scheduled', label: 'Scheduled' }, { id: 'paid', label: 'Paid' }];
const GROUPS = [
  ['Overdue', (b) => /late/.test(b.status), (b) => b.status],
  ['Due soon', (b) => /^Due (tomorrow|in)/.test(b.status), (b) => b.status],
  ['To pay', (b) => b.group === 'approval', (b) => `Due · ${b.due}`],
  ['Scheduled', (b) => b.group === 'scheduled', (b) => `Auto-pay, ${b.due}`],
  ['Drafts', (b) => b.status === 'Draft', (b) => (/^No /.test(b.invoice) ? 'Draft, no invoice no.' : `Draft, due ${b.due}`)],
  ['Paid', (b) => b.group === 'paid', (b) => `Paid · ${b.due}`],
];

// Filters and sorting, the same on every list (Filters.jsx, Dec 10, 2026): Status (the phone groups) and Amount in Dialog:
// Filters (the views stay the views); Vendor, Due and Amount sort.
const statusOf = (b) => { const g = GROUPS.find(([, test]) => test(b)); return g ? (g[0] === 'Drafts' ? 'Draft' : g[0]) : 'To pay'; };
const sizeOf = (b) => (b.amount < 1000 ? 'Under 1,000 USDC' : b.amount <= 10000 ? '1,000 to 10,000 USDC' : 'Over 10,000 USDC');
const BILL_FIELDS = [
  { id: 'status', label: 'Status', options: ['Overdue', 'Due soon', 'To pay', 'Scheduled', 'Draft', 'Paid'], get: statusOf },
  { id: 'amount', label: 'Amount', options: ['Under 1,000 USDC', '1,000 to 10,000 USDC', 'Over 10,000 USDC'], get: sizeOf },
];
const BILL_SORTS = [
  { id: 'Vendor', label: 'Vendor', kind: 'text', get: (b) => b.vendor },
  { id: 'Due', label: 'Due', kind: 'date', get: (b) => b.due },
  { id: 'Amount', label: 'Amount', kind: 'number', get: (b) => b.amount },
];

// Dec 10, 2026: a bill opens in a panel with Pay now and Put on auto-pay; the list stays. Route #/payments/<bill>. Dec 11,
// 2026: from 1024 it slides in beside the list as the docked panel, as Cards and Tasks do (Sheet § Docked panel); 768–1023 a
// Sheet from the end edge, below 768 a centred Modal (SR-276).
const dockedNow = () => !IOS && window.matchMedia('(min-width: 1024px)').matches;
export function Payments({ preset: initial, parts = [] }) {
  const docked = useWide() && !IOS;
  const id = parts[0];
  return (
    <>
      <OpenRow id={docked ? id : undefined}><PaymentList preset={initial} /></OpenRow>
      {!IOS && (docked ? <BillAside id={id} /> : <BillPanel key={id || 'none'} id={id} />)}
    </>
  );
}

const PaymentList = React.memo(function PaymentList({ preset: initial }) {
  const preset = usePreset('payments', initial);
  const { state } = useStore();
  const wide = useMedia('(min-width: 768px)') && !IOS;
  const wide1024 = useMedia('(min-width: 1024px)');
  const desk = useMedia('(min-width: 1280px)') && !IOS;
  const headViews = useMedia('(min-width: 1024px)') && !IOS;
  const [view, setView] = useState(preset.view || 'inbox');
  const [load, setLoad] = useState(preset.state || 'ready');
  const all = load === 'empty' ? [] : state.bills;
  const open = all.filter((b) => b.group !== 'paid');
  const filters = useFilters(BILL_FIELDS, preset.filters, preset.filtersOpen);
  const [sort, setSort] = useState(preset.sort || null);
  const inView = view === 'inbox' ? open : all.filter((b) => b.group === view);
  const bills = sortItems(inView.filter(filters.test), BILL_SORTS, sort);
  // The summary after Kevin Dukkon (Dec 10, 2026): what is open, what is late, what is due this week (Sep 2–8, 2026) and
  // what pays itself; the bar splits the open total by when it is due.
  const sum = (l) => l.reduce((s, b) => s + b.amount, 0);
  const unpaid = open.filter((b) => b.status !== 'Draft');
  const late = unpaid.filter((b) => /late/.test(b.status));
  const soon = unpaid.filter((b) => /^Due (tomorrow|in)/.test(b.status));
  const auto = unpaid.filter((b) => b.group === 'scheduled');
  const oldest = late.reduce((m, b) => Math.max(m, parseInt(b.status, 10) || 0), 0);
  const openBill = (k) => (IOS ? toast(`${state.bills.find((x) => x.id === k).vendor}: bill details open here in the product`) : (dockedNow() ? navAside : go)(`#/payments/${k}`));
  const rows = bills.map((b) => ({ id: b.id, Vendor: <Named icon="file">{b.vendor}</Named>, VendorText: b.vendor, Invoice: b.invoice, Due: b.due, Amount: fmt(b.amount), Status: <Tone tone={b.tone}>{b.status}</Tone> }));
  const viewEmpty = { approval: 'No bills to pay', scheduled: 'Nothing scheduled', paid: 'No bills paid yet', inbox: 'Nothing to pay' }[view];
  // Page actions at the top right in the PageHeader on every width (comment #47, Dec 8, 2026); below 768 Upload bill moves into More.
  const upload = <FileTrigger onSelect={(f) => f && f[0] && toast(`${f[0].name} added to the Inbox`, 'success')}><Button size={wide || IOS ? 'm' : 's'} variant="outlined" tone="secondary">Upload bill</Button></FileTrigger>;
  const copyEmail = () => { try { navigator.clipboard.writeText('bills@firefly.lighthouse.co'); } catch { /* */ } toast('Email address copied', 'success', { description: 'bills@firefly.lighthouse.co' }); };
  const tools = (
    <PageActions tools={<FilterButton filters={filters} />}
      more={[
        { id: 'recipients', label: 'Recipients', icon: 'users', onPress: () => toast('Recipients open here in the product') },
        { id: 'email', label: 'Copy the bills email address', icon: 'copy', description: 'Forward bills to it, they land in the Inbox', onPress: copyEmail },
        { id: 'export', label: 'Export as CSV', icon: 'download', onPress: () => toast('Payments exported', 'success', { description: 'CSV' }) },
      ]}
      secondary={{ id: 'send', label: 'Send money', icon: 'send', onPress: () => go('#/transactions/send') }}
      primary={{ id: 'upload', label: 'Upload bill', icon: 'upload', file: true, onSelect: (f) => f && f[0] && toast(`${f[0].name} added to the Inbox`, 'success') }} />
  );
  const nothing = load === 'error'
    ? <EmptyState size="m" headingLevel={2} icon="cloud-off" title="We couldn’t load payments" description="Check your connection and try again." action={<Button size="s" variant="outlined" tone="secondary" onPress={() => setLoad('ready')}>Try again</Button>} />
    : load === 'empty' && view === 'inbox'
      ? <EmptyState size="l" headingLevel={2} icon="check-circle" title="You’re all caught up" description="New bills will appear here." />
      : null;
  return (
    <>
      {/* Web: the views in the PageHeader title row, right of the title, from 1280 up (Dec 9, 2026), in a row under the PageHeader below 1280; Pagination at the end of the page; iPhone keeps them under the title. */}
      <Header inline togglesCentred navCentred title="Payments" actions={tools}
        toggles={IOS ? <SegmentedControl label="View" items={VIEWS} value={view} onChange={setView} /> : headViews && !nothing ? <TableBar part="views" views={VIEWS} value={view} onChange={setView} /> : undefined} />
      <div className="lh-section lh-stack">
        {nothing || (
          <>
            <FilterTags filters={filters} shown={bills.length} noun={['bill', 'bills']} />
            {/* Lighthouse 2.0 (Figma Gen Z, section A, 4.0 Payments): one big number, what is left to pay. */}
            <Stat size="l" value={fmt(sum(unpaid))} description={late.length ? `${late.length} ${late.length === 1 ? 'bill is' : 'bills are'} overdue` : 'Nothing is overdue'}>To pay, USDC</Stat>
            {/* Lighthouse 2.0 (Dec 11, 2026): the saved views sit under the big number at every width, as in Figma. */}
            {/* Lighthouse 2.0 (user, Dec 14, 2026): from 1024 up the views sit in the PageHeader title row, centred (Serenity PageHeader Navigation); below 1024 in their own row under the title. */}
            {!IOS && !headViews && <div className="lh-views-row"><TableBar part="views" views={VIEWS} value={view} onChange={setView} /></div>}
            {!wide && inView.length > 0 && <div className="lh-sort-row"><SortButton sorts={BILL_SORTS} sort={sort} onSortChange={setSort} /></div>}
            {filters.applied && !bills.length
              ? <NoMatches filters={filters} what="bills" />
              : wide
              ? <Table variant="lh2" label={`Bills: ${VIEWS.find((v) => v.id === view).label}`} sorts={BILL_SORTS} sort={sort} onSortChange={setSort} columns={[{ label: 'Vendor', strong: true, width: wide1024 ? '29.5%' : '36%' }, { label: 'Status', width: wide1024 ? '16%' : '18%' }, wide1024 && { label: 'Invoice', muted: true, width: '18%' }, { id: 'Due', label: view === 'paid' ? 'Paid on' : 'Due', muted: true, width: wide1024 ? '16%' : '22%' }, { label: 'Amount', align: 'end', strong: true }].filter(Boolean)} rows={rows}
                  onAction={openBill} empty={<EmptyState title={viewEmpty} description="Bills you upload or forward to bills@firefly.lighthouse.co land here." />} />
              : bills.length
                // Lighthouse 2.0 (Figma 2.0 Payments 390): one list, Status first, in the order of the groups (or of the sort).
                ? <RowList id="bills" label={`Bills: ${VIEWS.find((v) => v.id === view).label}`} onAction={openBill}
                    items={(sort ? bills.map((b) => [b, GROUPS.find(([, test]) => test(b))]) : GROUPS.flatMap((g) => bills.filter(g[1]).map((b) => [b, g])))
                      .map(([b, g]) => { const k = g ? g[0] : ''; const [status, tone] = { Overdue: ['Overdue', 'red'], 'Due soon': ['Due soon', 'amber'], 'To pay': ['Due', 'amber'], Scheduled: ['Scheduled', 'azure'], Drafts: ['Draft', 'neutral'], Paid: ['Paid', 'green'] }[k] || [b.status, b.tone];
                        return { id: b.id, status, tone, icon: 'file', title: b.vendor, sub: g ? g[2](b) : b.due, value: fmt(b.amount) }; })} />
                : <EmptyState title={viewEmpty} description="Bills you upload or forward to bills@firefly.lighthouse.co land here." />}
          </>
        )}
      </div>
      {!IOS && !nothing && <div className="lh-section lh-table-bar"><TableBar part="pages" views={VIEWS} value={view} onChange={setView} /></div>}
      <FiltersDialog filters={filters} />
    </>
  );
});

// The bill's one or two actions and its facts, shared by the docked panel, the Sheet and the Modal.
function useBill(id, close) {
  const { state, dispatch } = useStore();
  const [pending, setPending] = useState(false);
  const b = id && state.bills.find((x) => x.id === id);
  const pay = () => { setPending(true); setTimeout(() => { dispatch({ type: 'bill-pay', id: b.id }); toast(`Paid ${b.vendor}`, 'success', { description: `${fmt(b.amount)} USDC from Operating ••4417` }); close(); }, 600); };
  const schedule = () => { dispatch({ type: 'bill-schedule', id: b.id }); toast(`${b.vendor} is on auto-pay`, 'success', { description: `Pays on ${b.due}` }); close(); };
  let footer;
  if (b && b.group === 'paid') footer = <Button size="m" variant="outlined" tone="secondary" onPress={() => toast('The receipt downloads in the product')}>Download receipt</Button>;
  else if (b && b.status === 'Draft') footer = <Button size="m" onPress={() => toast('The bill opens for editing in the product')}>Finish bill</Button>;
  else if (b && b.group === 'scheduled') footer = <><Button size="m" variant="outlined" tone="secondary" onPress={() => toast('Auto-pay turned off in the product')}>Turn off auto-pay</Button><Button size="m" onPress={pay} isPending={pending} pendingLabel="Paying">Pay now</Button></>;
  else if (b) footer = <>{!/late/.test(b.status) && <Button size="m" variant="outlined" tone="secondary" onPress={schedule}>Pay on due date</Button>}<Button size="m" onPress={pay} isPending={pending} pendingLabel="Paying">{`Pay ${fmt(b.amount)} USDC`}</Button></>;
  const facts = b && (
    <>
      <div><Tone tone={b.tone}>{b.status}</Tone></div>
      <Stat size="m" value={fmt(b.amount)}>Amount, USDC</Stat>
      <DescriptionList items={[
        ['Invoice', b.invoice],
        [b.group === 'paid' ? 'Paid on' : 'Due', b.paidOn || b.due],
        [b.group === 'paid' ? 'Paid from' : 'Pay from', 'Operating ••4417'],
        ['Method', 'Bank transfer, no fee'],
        ['Added', b.status === 'Draft' ? 'Uploaded by you' : 'Forwarded to bills@firefly.lighthouse.co'],
      ]} />
    </>
  );
  return { b, footer, facts };
}

// From 1024: the docked panel beside the list (Cards and Tasks open the same way).
function BillAside({ id }) {
  const close = () => navAside('#/payments');
  const { b, footer, facts } = useBill(id, close);
  return (
    <DockedAside id={b ? b.id : undefined} title={b && b.vendor} titleId="bill-aside-title" onClose={close} footer={b && <ButtonGroup>{footer}</ButtonGroup>}>
      {facts}
    </DockedAside>
  );
}

// 768–1023 a Sheet from the end edge, below 768 a centred Modal (Dialog isDismissible).
function BillPanel({ id }) {
  const wide = useMedia('(min-width: 768px)');
  const close = () => go('#/payments');
  const { b, footer, facts } = useBill(id, close);
  const body = b && <Dialog isDismissible title={b.vendor} footer={<ButtonGroup>{footer}</ButtonGroup>}>{facts}</Dialog>;
  if (wide) return <Sheet position="end" isOpen={!!b} onOpenChange={(o) => !o && close()}>{body}</Sheet>;
  return <Modal width="m" isOpen={!!b} onOpenChange={(o) => !o && close()}>{body}</Modal>;
}

// Money movement (Figma 84:7472): Money in · Money spent (SegmentedControl), the month stepper, the month total, the bar
// chart from the first month with data (Sep) on the Figma axes, the list, and 1.0.c the empty month (November, Money in).
const MONTHS = ['October 2026', 'November 2026'];
export function MoneyMovement({ parts = [], open = () => {} }) {
  const [view, setView] = useState(parts[0] === 'spent' ? 'spent' : 'in');
  const [m, setM] = useState(0);
  const month = MONTHS[m];
  const d = moneyMovement[view];
  const empty = m === 1 && view === 'in';
  const total = empty ? 0 : d.total;
  const series = empty ? [d.series[1], { label: 'Nov', value: 0 }] : d.series;
  const sign = view === 'in' ? '' : '−';
  return (
    <>
      <Header inline togglesCentred navCentred title="Money movement" crumbs={[{ label: 'Home', href: '#/home' }, { label: 'Money movement' }]}
        actions={<PageActions
          // Decision 2A (Dec 14, 2026): Download statement lives in More, so the view switch sits centred on the title row.
          more={[{ id: 'statement', label: 'Download statement', icon: 'file', onPress: () => toast('Statement downloaded', 'success', { description: `${month}, PDF` }) },
            { id: 'export', label: 'Export as CSV', icon: 'download', onPress: () => toast('Money movement exported', 'success', { description: `${month}, CSV` }) }]}
          primary={{ id: 'move', label: 'Move money', icon: 'switch-horizontal', onPress: () => open({ kind: 'transfer' }) }} />}
        toggles={<SegmentedControl label="Direction" items={[{ id: 'in', label: 'Money in' }, { id: 'spent', label: 'Money spent' }]} value={view} onChange={setView} />} />
      <div className="lh-section lh-stack">
        <div className="lh-month-step">
          <ButtonIcon size="s" isSquare={false} aria-label="Previous month" isDisabled={m === 0} onPress={() => setM(m - 1)}><Icon name="chevron-left" size={16} /></ButtonIcon>
          <h2 className="text-body-medium lh-month-label" aria-live="polite">{month}</h2>
          <ButtonIcon size="s" isSquare={false} aria-label="Next month" isDisabled={m === MONTHS.length - 1} onPress={() => setM(m + 1)}><Icon name="chevron-right" size={16} /></ButtonIcon>
        </div>
        <Stat size="l" value={`${total ? sign : ''}${fmt(total)}`} description={`Last 3 month average: ${sign}${fmt(d.avg)}`}>{view === 'in' ? 'Money in, USDC' : 'Money spent, USDC'}</Stat>
        <Chart id={`mm-${view}`} label={view === 'in' ? 'Money in by month' : 'Money spent by month'} value={`${total ? compactK(total) : '0'} USDC`} description={empty ? 'Oct – Nov 2026' : 'Sep – Oct 2026'}>
          <BarPlot series={series} max={d.max} slots={6} format={(v, full) => (full ? `${compactK(v)} USDC` : `${v / 1000}K`.replace(/^0K$/, '0'))} ariaLabel={`${view === 'in' ? 'Money in' : 'Money spent'} by month, ${series.map((p) => `${p.label} ${p.value ? compactK(p.value) : 'none'}`).join(', ')}`} />
        </Chart>
        {empty
          ? <EmptyState title="Nothing came in this month" description="Deposits and incoming payments will show up here." />
          : (
            <GridList id={`mm-list-${view}`} header="Transactions" onAction={() => go('#/transactions')}>
              {d.items.map(([n, t, a]) => <GridListItem key={n} id={n} description={t} value={`${signed(a)} USDC`}>{n}</GridListItem>)}
            </GridList>
          )}
      </div>
    </>
  );
}

// Move money (Figma 84:7474): Transfer, Deposit and Request, the payments to act on and the open requests.
export function MoveMoney({ open }) {
  const { state } = useStore();
  const inbox = state.bills.filter((b) => b.group === 'inbox' && b.status !== 'Draft');
  const approval = state.bills.filter((b) => b.group === 'approval');
  const scheduled = state.bills.filter((b) => b.group === 'scheduled');
  const requests = state.invoices.filter((i) => i.status === 'unpaid' || i.status === 'overdue');
  return (
    <>
      <Header title="Move money" actions={<>
        <Button size="m" variant="outlined" tone="secondary" onPress={() => open({ kind: 'transfer' })}>Transfer</Button>
        <Button size="m" variant="outlined" tone="secondary" onPress={() => open({ kind: 'add-money' })}>Deposit</Button>
        <Button size="m" variant="outlined" tone="secondary" onPress={() => go('#/invoices/new')}>Request</Button>
      </>} />
      <div className="lh-section lh-columns">
        <div className="lh-column">
          <GridList id="mm-payments" header="Payments" onAction={() => go('#/payments')}>
            <GridListItem id="inbox" description={inbox.length ? `${inbox.length} bills` : 'Nothing to pay'} value={`${fmt(inbox.reduce((s, b) => s + b.amount, 0))} USDC`}>Inbox</GridListItem>
            <GridListItem id="approval" description={approval.length ? `${approval.length} payments` : 'No payments waiting'} value={`${fmt(approval.reduce((s, b) => s + b.amount, 0))} USDC`}>To pay</GridListItem>
            <GridListItem id="scheduled" description={scheduled.length ? `${scheduled.length} payments` : 'Nothing scheduled'} value={`${fmt(scheduled.reduce((s, b) => s + b.amount, 0))} USDC`}>Scheduled</GridListItem>
          </GridList>
        </div>
        <div className="lh-column">
          {requests.length ? (
            <GridList id="mm-requests" header="Requests" onAction={(k) => go(`#/invoices/${k}`)}>
              {requests.map((i) => <GridListItem key={i.id} id={i.id} description={`${i.status === 'overdue' ? 'Overdue' : 'Due'} ${i.due}`} value={`${fmt(i.items.reduce((s, [, q, p]) => s + q * p, 0))} USDC`}>{i.customer}</GridListItem>)}
            </GridList>
          ) : (
            <section className="lh-stack" aria-labelledby="req"><H2 id="req">Requests</H2><EmptyState title="No open requests" description="Ask a customer to pay and it will show up here." /></section>
          )}
        </div>
      </div>
    </>
  );
}
