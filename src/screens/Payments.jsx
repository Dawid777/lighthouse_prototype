import React, { useState } from 'react';
import { FileTrigger, MenuTrigger } from 'react-aria-components';
import { Button, ButtonIcon } from '../serenity/Button.jsx';
import { toast, Popover, Menu, MenuItem } from '../serenity/Overlays.jsx';
import { Icon } from '../icons.jsx';
import { useWide, usePreset, useMedia } from '../hooks.js';
import { TableBar } from '../serenity/TableBar.jsx';
import { Stat, EmptyState } from '../serenity/Content.jsx';
import { Meter } from '../serenity/Status.jsx';
import { Chart, BarPlot } from '../serenity/Chart.jsx';
import { GridList, GridListItem } from '../serenity/GridList.jsx';
import { Header, Table, Tone, SegmentedControl, H2 } from '../serenity/Data.jsx';
import { useStore } from '../data.js';
import { IOS } from '../platform.js';
import { moneyMovement } from '../seed.js';
import { fmt, signed, compactK } from '../format.js';

const go = (h) => { location.hash = h; };

// Payments (Figma 51:5678): 1.0 Inbox, 1.0.a To pay (Stage 1 is one person, so nothing waits for someone's approval; decision 1B, Dec 8, 2026), 1.0.b Scheduled, 1.0.c Paid (the SegmentedControl views),
// 1.0.d You’re all caught up and 1.0.e Couldn’t load. From 1024 up the bills are a Table; below it they are GridLists by
// group (Overdue, Due soon, To pay, Scheduled, Drafts). preset: { view, state: 'empty' | 'error' }.
const VIEWS = [{ id: 'inbox', label: 'Inbox' }, { id: 'approval', label: 'To pay' }, { id: 'scheduled', label: 'Scheduled' }, { id: 'paid', label: 'Paid' }];
const GROUPS = [
  ['Overdue', (b) => /late/.test(b.status), (b) => b.status],
  ['Due soon', (b) => /^Due/.test(b.status), (b) => b.status],
  ['To pay', (b) => b.group === 'approval', (b) => `Due · ${b.due}`],
  ['Scheduled', (b) => b.group === 'scheduled', (b) => `Auto-pay, ${b.due}`],
  ['Drafts', (b) => b.status === 'Draft', (b) => (/^No /.test(b.invoice) ? 'Draft, no invoice no.' : `Draft, due ${b.due}`)],
  ['Paid', (b) => b.group === 'paid', (b) => `Paid · ${b.due}`],
];

export function Payments({ preset: initial }) {
  const preset = usePreset('payments', initial);
  const { state } = useStore();
  const wide = useMedia('(min-width: 768px)') && !IOS;
  const desk = useMedia('(min-width: 1280px)') && !IOS;
  const [view, setView] = useState(preset.view || 'inbox');
  const [load, setLoad] = useState(preset.state || 'ready');
  const all = load === 'empty' ? [] : state.bills;
  const open = all.filter((b) => b.group !== 'paid');
  const bills = view === 'inbox' ? open : all.filter((b) => b.group === view);
  const inbox = all.filter((b) => b.group === 'inbox' && b.status !== 'Draft');
  const toPay = inbox.reduce((s, b) => s + b.amount, 0);
  const overdue = inbox.filter((b) => /late/.test(b.status)).reduce((s, b) => s + b.amount, 0);
  const soon = inbox.filter((b) => /^Due/.test(b.status));
  const openBill = (k) => { const b = state.bills.find((x) => x.id === k); toast(`${b.vendor}: bill details open here in the product`); };
  const rows = bills.map((b) => ({ id: b.id, Vendor: b.vendor, Invoice: b.invoice, Due: b.due, Amount: `${fmt(b.amount)} USDC`, Status: <Tone tone={b.tone}>{b.status}</Tone> }));
  const viewEmpty = { approval: 'No bills to pay', scheduled: 'Nothing scheduled', paid: 'No bills paid yet', inbox: 'Nothing to pay' }[view];
  // Page actions at the top right in the PageHeader on every width (comment #47, Dec 8, 2026); below 768 Upload bill moves into More.
  const upload = <FileTrigger onSelect={(f) => f && f[0] && toast(`${f[0].name} added to the Inbox`, 'success')}><Button size={wide || IOS ? 'm' : 's'} variant="outlined" tone="secondary">Upload bill</Button></FileTrigger>;
  const tools = (
    <>
      <ButtonIcon size="s" isSquare={false} aria-label="Recipients" onPress={() => toast('Recipients open here in the product')}><Icon name="users" size={16} /></ButtonIcon>
      <MenuTrigger>
        <ButtonIcon size="s" isSquare={false} aria-label="More"><Icon name="more" size={16} /></ButtonIcon>
        <Popover placement="bottom end" className="srn-popover--menu">
          <Menu aria-label="More" onAction={(k) => { if (k === 'upload') { toast('The file picker opens here'); return; } try { navigator.clipboard.writeText('bills@firefly.lighthouse.co'); } catch { /* */ } toast('Email address copied', 'success', { description: 'bills@firefly.lighthouse.co' }); }}>
            {!wide && !IOS && <MenuItem id="upload" leading={<Icon name="download" size={16} />}>Upload bill</MenuItem>}
            <MenuItem id="email" leading={<Icon name="copy" size={16} />}>Copy the bills email address</MenuItem>
          </Menu>
        </Popover>
      </MenuTrigger>
      {!IOS && <Button size={wide ? 'm' : 's'} onPress={() => go('#/transactions/send')}>Send money</Button>}
      {!IOS && wide && upload}
    </>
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
        toggles={IOS ? <SegmentedControl label="View" items={VIEWS} value={view} onChange={setView} /> : desk ? <TableBar part="views" views={VIEWS} value={view} onChange={setView} /> : undefined} />
      {!IOS && !desk && <div className="lh-section lh-views-row"><TableBar part="views" views={VIEWS} value={view} onChange={setView} /></div>}
      {IOS && (
        <div className="lh-actions lh-actions--start">
          <Button size="m" onPress={() => go('#/transactions/send')}>Send money</Button>
          {upload}
        </div>
      )}
      <div className="lh-section lh-stack">
        {nothing || (
          <>
            <div className="lh-pay-summary">
              <Stat size="l" value={fmt(toPay)}>To pay, USDC</Stat>
              <div className="srn-stat"><Meter label="Overdue" value={toPay ? (overdue / toPay) * 100 : 0} valueLabel={`${fmt(overdue)} of ${fmt(toPay)} USDC`} tone="neutral" /><p className="text-web-label-small srn-stat-desc">Oldest 21 days late</p></div>
              <Stat value={fmt(soon.reduce((s, b) => s + b.amount, 0))} description={`${soon.length} bills, by Sep 5, 2026`}>Due this week, USDC</Stat>
            </div>
            {wide
              ? <Table label={`Bills: ${VIEWS.find((v) => v.id === view).label}`} columns={[{ label: 'Vendor', strong: true }, { label: 'Status' }, { label: 'Invoice' }, { id: 'Due', label: view === 'paid' ? 'Paid on' : 'Due' }, { label: 'Amount', align: 'end' }]} rows={rows}
                  onAction={openBill} empty={<EmptyState title={viewEmpty} description="Bills you upload or forward to bills@firefly.lighthouse.co land here." />} />
              : bills.length
                ? GROUPS.map(([name, test, desc]) => {
                  const list = bills.filter(test);
                  return list.length ? (
                    <GridList key={name} id={`bills-${name.replace(/\W+/g, '-')}`} header={`${name} · ${list.length}`} onAction={openBill} className="lh-grouped">
                      {list.map((b) => <GridListItem key={b.id} id={b.id} description={desc(b)} value={`${fmt(b.amount)} USDC`}>{b.vendor}</GridListItem>)}
                    </GridList>
                  ) : null;
                })
                : <EmptyState title={viewEmpty} description="Bills you upload or forward to bills@firefly.lighthouse.co land here." />}
          </>
        )}
      </div>
      {!IOS && !nothing && <div className="lh-section lh-table-bar"><TableBar part="pages" views={VIEWS} value={view} onChange={setView} /></div>}
    </>
  );
}

// Money movement (Figma 84:7472): Money in · Money spent (SegmentedControl), the month stepper, the month total, the bar
// chart from the first month with data (Sep) on the Figma axes, the list, and 1.0.c the empty month (November, Money in).
const MONTHS = ['October 2026', 'November 2026'];
export function MoneyMovement({ parts = [] }) {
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
