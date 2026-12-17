import React, { useMemo, useState } from 'react';
import { Button as AriaButton } from 'react-aria-components';
import { Button, cx } from '../serenity/Button.jsx';
import { TextField } from '../serenity/Fields.jsx';
import { EmptyState } from '../serenity/Content.jsx';
import { SegmentedControl } from '../serenity/Data.jsx';
import { toast } from '../serenity/Overlays.jsx';
import { Icon } from '../icons.jsx';
import { total } from '../data.js';
import { fmt, signed } from '../format.js';
import { txIcon } from '../txIcon.js';
import { buildContacts } from '../screens/Contacts.jsx';
import {
  useApp, Screen, Sheet, Flow, Row, Group, Quick, Chips, Search, Money, Facts, Keypad, Typed, amountOf, Circle, IconBtn,
  Skeleton, Option, Result, ProtoNote, Status, focusRing,
} from './kit.jsx';

export const PEOPLE = [
  { id: 'kristin', name: 'Kristin', full: 'Kristin Watson', photo: '/assets/portrait-kristin.jpg' },
  { id: 'alan', name: 'Alan', full: 'Alan Rutledge', photo: '/assets/portrait-alice.jpg' },
  { id: 'sam', name: 'Sam', full: 'Sam Park', photo: '/assets/portrait-sampark.jpg' },
  { id: 'meilin', name: 'Mei Lin', full: 'Mei Lin Tan', photo: '/assets/portrait-meilin.jpg' },
  { id: 'priya', name: 'Priya', full: 'Priya Nair', photo: '/assets/portrait-landon.jpg' },
];
export const invTotal = (i) => i.items.reduce((s, [, q, p]) => s + q * p, 0);
const dayOf = (t) => (/^\d/.test(t.date) ? t.date.replace(/^\S+\s/, '') : 'Today');
const timeOf = (t) => (/^\d/.test(t.date) ? t.date.split(' ')[0] : 'Just now');
const TX_NOTE = { Pending: 'amber', Processing: 'amber', Failed: 'red' };

/** One transaction as a row: the icon says the kind (SR-109), the status shows only when it is not Completed. */
export function TxRow({ t, withDay }) {
  const app = useApp();
  return (
    <Row
      leading={<Circle icon={txIcon(t)} tone={t.amount > 0 ? 'green' : undefined} />}
      title={t.short || t.name}
      sub={`${t.type || 'Sent'} · ${withDay ? dayOf(t) : timeOf(t)}`}
      value={t.amount > 0 ? signed(t.amount) : `−${fmt(t.amount)}`}
      valueTone={t.status === 'Failed' ? 'off' : t.amount > 0 ? 'in' : undefined}
      note={TX_NOTE[t.status] ? t.status : undefined} noteTone={TX_NOTE[t.status]}
      onPress={() => app.open('tx', { id: t.id })} isNew={t.isNew}
    />
  );
}

// ---------- Home ----------
export function Home() {
  const app = useApp();
  const { state, dispatch } = app;
  const load = app.preset.load;
  const hour = 'Morning';
  const operating = state.accounts.find((a) => a.id === 'operating');
  const empty = load === 'empty';
  const task = state.tasks.find((t) => t.status === 'To do');
  const todo = state.tasks.filter((t) => t.status === 'To do').length;
  const owed = state.invoices.filter((i) => i.status === 'unpaid' || i.status === 'overdue');
  const overdueInv = owed.filter((i) => i.status === 'overdue').length;
  const toPay = state.bills.filter((b) => b.group === 'inbox' || b.group === 'approval').filter((b) => b.status !== 'Draft');
  const lateBills = toPay.filter((b) => b.tone === 'red').length;
  const bell = <IconBtn icon="bell" label="Notifications, 3 new" badge onPress={() => app.go('#/notifications')} />;
  if (load === 'error') {
    return (
      <Screen title={`${hour}, ${state.settings.first}`} actions={bell}>
        <EmptyState size="m" icon="cloud-off" title="We couldn’t load your money" description="Your money is safe. Check your connection and try again."
          action={<Button size="m" variant="outlined" tone="secondary" onPress={() => toast('Trying again')}>Try again</Button>} />
      </Screen>
    );
  }
  return (
    <Screen title={`${hour}, ${state.settings.first}`} actions={bell}>
      {load === 'loading' ? <><div className="m-hero"><span className="text-body-medium m-hero-label">Total balance · USDC</span><Skeleton rows={1} /></div><Skeleton rows={5} /></> : (
        <div className="d-cols">
          <div className="d-main">
          <div className="m-hero o-1">
            <span className="text-body-medium m-hero-label">Total balance · USDC</span>
            <Money value={empty ? 0 : total(state)} className="text-display-small" />
            <span className="text-body-medium m-secondary">{empty ? 'Add money to start using your account.' : <><span className="num">{fmt(operating.available)}</span> ready to spend</>}</span>
          </div>
          <div className="m-quicks o-2">
            <Quick icon="plus" label="Add money" primary onPress={() => app.open('add')} />
            <Quick icon="send" label="Send" isDisabled={empty} onPress={() => app.open('send')} />
            <Quick icon="file" label="Invoice" onPress={() => app.open('invoice-new')} />
            <Quick icon="transfer" label="Move" isDisabled={empty} onPress={() => app.open('move')} />
          </div>
          {!empty && task && !state.dismissed?.[task.id] && (
            <section className="m-ask o-3" aria-label="Needs you">
              <div className="m-ask-top">
                <Circle icon={task.icon} tone="amber" />
                <div className="m-ask-text">
                  <h2 className="text-body-strong-medium">{task.title}</h2>
                  <p className="text-body-small m-secondary">{task.meta} · about 2 minutes</p>
                </div>
                <IconBtn icon="close" label="Dismiss" size={16} className="is-plate" onPress={() => dispatch({ type: 'reminder-dismiss', id: task.id })} />
              </div>
              <div className="m-ask-actions">
                <Button size="m" variant="solid" tone="primary" onPress={() => app.open('task', { id: task.id })}>{task.action === 'upload' ? 'Upload document' : 'Open'}</Button>
                {todo > 1 && <AriaButton className={(s) => cx('m-link text-body-strong-medium', focusRing(s))} onPress={() => app.go('#/tasks')}>{todo - 1} more to do</AriaButton>}
              </div>
            </section>
          )}
          {empty ? (
            <div className="o-6"><EmptyState size="m" icon="inbox" title="No money yet" description="Add money from your bank or a wallet. It shows up here as soon as it arrives."
              action={<Button size="m" variant="solid" tone="primary" onPress={() => app.open('add')}>Add money</Button>} /></div>
          ) : (
            <Group title="Latest" link="See all" href="#/activity" className="o-6">
              {state.transactions.slice(0, 4).map((t) => <TxRow key={t.id} t={t} withDay />)}
            </Group>
          )}
          </div>
          <div className="d-rail">
          <Group title="Accounts" plain className="o-4">
            <div className="m-tiles">
              {state.accounts.map((a) => (
                <AriaButton key={a.id} className={(s) => cx('m-tile motion-feedback-press', focusRing(s))} onPress={() => app.go(`#/accounts/${a.id}`)}>
                  <span className="m-tile-top"><Circle icon={a.id === 'reserve' ? 'vault' : 'wallet'} /><span className="text-body-small num">••{a.last4}</span></span>
                  <span className="text-body-medium m-secondary">{a.name}</span>
                  <Money value={empty ? 0 : a.balance} className="text-body-strong-large" />
                </AriaButton>
              ))}
            </div>
          </Group>
          {!empty && (
            <div className="m-pair o-5">
              <AriaButton className={(s) => cx('m-tile motion-feedback-press', focusRing(s))} onPress={() => app.go('#/invoices')}>
                <span className="text-body-medium m-secondary">Owed to you</span>
                <Money value={owed.reduce((s, i) => s + invTotal(i), 0)} className="text-body-strong-large" />
                <span className={cx('text-body-small', overdueInv ? 'm-danger' : 'm-secondary')}>{overdueInv ? `${overdueInv} overdue` : `${owed.length} invoices`}</span>
              </AriaButton>
              <AriaButton className={(s) => cx('m-tile motion-feedback-press', focusRing(s))} onPress={() => app.go('#/bills')}>
                <span className="text-body-medium m-secondary">Bills to pay</span>
                <Money value={toPay.reduce((s, b) => s + b.amount, 0)} className="text-body-strong-large" />
                <span className={cx('text-body-small', lateBills ? 'm-danger' : 'm-secondary')}>{lateBills ? `${lateBills} overdue` : `${toPay.length} bills`}</span>
              </AriaButton>
            </div>
          )}
          {!empty && (
            <Group title={state.month.label} link="Insights" href="#/insights" plain className="o-7">
              <div className="m-pair">
                <div className="m-tile"><span className="text-body-medium m-secondary">Money in</span><Money value={state.month.moneyIn} sign className="text-body-strong-large" /></div>
                <div className="m-tile"><span className="text-body-medium m-secondary">Money out</span><Money value={-state.month.moneyOut} className="text-body-strong-large" /></div>
              </div>
            </Group>
          )}
          </div>
        </div>
      )}
    </Screen>
  );
}

// ---------- Activity ----------
const KINDS = [
  { id: 'all', label: 'All', test: () => true },
  { id: 'in', label: 'Money in', test: (t) => t.amount > 0 && !/internal/i.test(t.type || '') },
  { id: 'out', label: 'Money out', test: (t) => t.amount < 0 && !/internal/i.test(t.type || '') },
  { id: 'cards', label: 'Cards', test: (t) => /card/i.test(t.type || '') },
  { id: 'transfers', label: 'Transfers', test: (t) => /internal/i.test(t.type || '') },
  { id: 'attention', label: 'Pending or failed', test: (t) => t.status !== 'Completed' },
];
const SORTS = [{ id: 'date', label: 'Newest first' }, { id: 'high', label: 'Amount, high to low' }, { id: 'low', label: 'Amount, low to high' }, { id: 'name', label: 'Name, A to Z' }];
export function Activity() {
  const app = useApp();
  const { state } = app;
  const p = app.preset;
  const [kind, setKind] = useState(p.kind || 'all');
  const [q, setQ] = useState(p.q || '');
  const [sort, setSort] = useState(p.sort || 'date');
  const [sorting, setSorting] = useState(!!p.sorting);
  const list = p.load === 'empty' ? [] : state.transactions;
  const shown = useMemo(() => {
    const k = KINDS.find((x) => x.id === kind);
    const out = list.filter((t) => k.test(t) && (!q || `${t.name} ${t.category || ''}`.toLowerCase().includes(q.toLowerCase())));
    if (sort === 'high') out.sort((a, b) => Math.abs(b.amount) - Math.abs(a.amount));
    if (sort === 'low') out.sort((a, b) => Math.abs(a.amount) - Math.abs(b.amount));
    if (sort === 'name') out.sort((a, b) => a.name.localeCompare(b.name));
    return out;
  }, [list, kind, q, sort]);
  const days = useMemo(() => { const m = new Map(); shown.forEach((t) => { const d = dayOf(t); m.set(d, [...(m.get(d) || []), t]); }); return [...m]; }, [shown]);
  const actions = <IconBtn icon="sort" label={sort === 'date' ? 'Sort' : `Sort, ${SORTS.find((s) => s.id === sort).label}`} badge={sort !== 'date'} onPress={() => setSorting(true)} />;
  return (
    <Screen title="Activity" back={app.wise || undefined} actions={actions}>
      {p.load === 'loading' ? <Skeleton rows={7} /> : p.load === 'error' ? (
        <EmptyState size="m" icon="cloud-off" title="We couldn’t load your activity" description="Check your connection and try again."
          action={<Button size="m" variant="outlined" tone="secondary" onPress={() => toast('Trying again')}>Try again</Button>} />
      ) : !list.length ? (
        <EmptyState size="m" icon="inbox" title="Nothing here yet" description="Payments, deposits and transfers show up here."
          action={<Button size="m" variant="solid" tone="primary" onPress={() => app.open('add')}>Add money</Button>} />
      ) : (
        <>
          <Search label="Search activity" value={q} onChange={setQ} />
          <Chips label="Kind" items={KINDS} value={kind} onChange={setKind} />
          {state.bankPending && kind === 'all' && !q && (
            <Group><Row leading={<Circle icon="bank" tone="amber" />} title="Bank transfer" sub="10,000.00 AED · 1–2 business days" note="Waiting for your bank" noteTone="amber" onPress={() => app.open('add', { step: 'waiting' })} /></Group>
          )}
          {!shown.length ? (
            <EmptyState size="m" icon="search" title={q ? `No results for “${q}”` : 'Nothing matches'} description="Try another word or another filter."
              action={<Button size="m" variant="outlined" tone="secondary" onPress={() => { setQ(''); setKind('all'); }}>Clear</Button>} />
          ) : sort === 'date' ? days.map(([day, items]) => (
            <Group key={day} title={day}>{items.map((t) => <TxRow key={t.id} t={t} />)}</Group>
          )) : <Group title={`${shown.length} payments`}>{shown.map((t) => <TxRow key={t.id} t={t} withDay />)}</Group>}
        </>
      )}
      <Sheet isOpen={sorting} onClose={() => setSorting(false)} title="Sort by">
        <ul className="m-list">{SORTS.map((s) => <Option key={s.id} title={s.label} isSelected={sort === s.id} onPress={() => { setSort(s.id); setSorting(false); }} />)}</ul>
      </Sheet>
    </Screen>
  );
}

/** The details of one transaction, in a sheet over the list it came from. */
export function TxSheet({ isOpen, onClose, id, view }) {
  const app = useApp();
  const { state, dispatch } = app;
  const t = state.transactions.find((x) => x.id === id) || state.transactions[0];
  const [report, setReport] = useState(view === 'report' ? 'form' : null);
  const [why, setWhy] = useState('');
  if (report === 'sent') {
    return <Sheet isOpen={isOpen} onClose={onClose} title="Report a problem" footer={<Button size="l" onPress={onClose}>Done</Button>}>
      <Result title="We’re looking into it"><p className="text-body-medium">We reply in the app within 2 business days. You can follow it in Tasks.</p></Result>
    </Sheet>;
  }
  if (report === 'form') {
    return (
      <Sheet isOpen={isOpen} onClose={onClose} title="Report a problem"
        footer={<Button size="l" isDisabled={!why} onPress={() => setReport('sent')}>Send report</Button>}>
        <p className="text-body-medium m-secondary">{t.name}, {fmt(t.amount)} USDC. What went wrong?</p>
        <ul className="m-list">
          {['I don’t recognise this payment', 'I was charged twice', 'The amount is wrong', 'I didn’t get what I paid for'].map((r) => <Option key={r} title={r} isSelected={why === r} onPress={() => setWhy(r)} />)}
        </ul>
      </Sheet>
    );
  }
  const failed = t.status === 'Failed';
  return (
    <Sheet isOpen={isOpen} onClose={onClose} title={t.type || 'Payment'}>
      <div className="m-profile">
        <Circle size="l" icon={txIcon(t)} tone={t.amount > 0 ? 'green' : 'sunken'} />
        <Money value={t.amount} sign={t.amount > 0} className="text-display-small" />
        <span className="text-body-large">{t.name}</span>
        {t.status !== 'Completed' && <Status>{t.status}</Status>}
      </div>
      {failed && <p className="text-body-medium m-secondary m-center">This payment didn’t go through and no money left your account. You can try again.</p>}
      <Facts items={[['When', t.date], ['Paid with', t.method], t.category && ['Category', t.category], t.account && ['Account', t.account], t.ref && ['Reference', t.ref], t.receipt && ['Receipt', t.receipt]]} />
      <ul className="m-list">
        {t.needsReceipt && !t.receipt && <Row leading={<Circle icon="receipt" />} title="Add a receipt" sub="Take a photo or choose a file" chevron onPress={() => { dispatch({ type: 'tx-receipt', id: t.id, file: 'receipt.jpg' }); toast('Receipt added', 'success'); }} />}
        {t.amount < 0 && !/card|internal|withdrawal/i.test(t.type || '') && <Row leading={<Circle icon="repeat" />} title="Send again" chevron onPress={() => app.open('send', { to: { name: t.name } })} />}
        <Row leading={<Circle icon="share" />} title="Share details" chevron onPress={() => toast('Details copied', 'success')} />
        <Row leading={<Circle icon="alert-triangle" />} title="Report a problem" chevron onPress={() => setReport('form')} />
      </ul>
    </Sheet>
  );
}

// ---------- Account ----------
export function Account({ id }) {
  const app = useApp();
  const { state } = app;
  const a = state.accounts.find((x) => x.id === id) || state.accounts[0];
  const mine = state.transactions.filter((t) => (a.id === 'reserve' ? /reserve/i.test(t.name) : true)).slice(0, 5);
  return (
    <Screen title={a.name} sub={`Account ••${a.last4} · USDC`} back actions={<IconBtn icon="download" label="Download statement" onPress={() => toast('Statement for October 2026 saved', 'success')} />}>
      <div className="m-hero">
        <span className="text-body-medium m-hero-label">Balance</span>
        <Money value={a.balance} className="text-display-small" />
        {a.id === 'operating' && <span className="text-body-medium m-secondary"><span className="num">{fmt(a.available)}</span> ready to spend · <span className="num">{fmt(a.inFlight)}</span> held for card payments</span>}
        {a.id === 'reserve' && <span className="text-body-medium m-secondary">For tax or a project. Move it to Operating to spend it.</span>}
      </div>
      <div className="m-quicks">
        <Quick icon="plus" label="Add money" primary onPress={() => app.open('add')} />
        <Quick icon="transfer" label="Move" onPress={() => app.open('move', { from: a.id })} />
        {a.id === 'operating' && <Quick icon="send" label="Send" onPress={() => app.open('send')} />}
        <Quick icon="file" label="Statements" onPress={() => toast('Statement for October 2026 saved', 'success')} />
      </div>
      <Facts items={[['Currency', 'USDC'], ['Balance as of', '9:41am Oct 31, 2026'], ['Opened', 'Mar 2, 2026']]} />
      <Group title="Latest" link="See all" href="#/activity">{mine.map((t) => <TxRow key={t.id} t={t} withDay />)}</Group>
    </Screen>
  );
}

// ---------- Send money ----------
export function SendFlow({ isOpen, onClose, to, step: step0, amount: amount0 }) {
  const app = useApp();
  const { state, dispatch } = app;
  const available = state.accounts.find((a) => a.id === 'operating').available;
  const [step, setStep] = useState(step0 || 'amount');
  const [dir, setDir] = useState('forward');
  const [text, setText] = useState(amount0 || '');
  const [who, setWho] = useState(to || null);
  const [q, setQ] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState(step0 === 'over' ? 'over' : null);
  const [fresh, setFresh] = useState({ name: '', address: '' });
  const [busy, setBusy] = useState(false);
  const value = amountOf(text);
  const move = (s, d = 'forward') => { setDir(d); setStep(s); };
  const contacts = useMemo(() => buildContacts(state).filter((c) => c.type !== 'Customer' && !c.lighthouse), [state]);
  const found = contacts.filter((c) => !q || c.name.toLowerCase().includes(q.toLowerCase()));
  const people = PEOPLE.filter((p) => !q || p.full.toLowerCase().includes(q.toLowerCase()));
  const pick = (w) => { setWho(w); move('review'); };
  const next = () => {
    if (!value) return setError('empty');
    if (value > available) return setError('over');
    setError(null);
    return move(who ? 'review' : 'who');
  };
  const send = async () => {
    setBusy(true);
    const ok = await app.faceId();
    setBusy(false);
    if (!ok) return;
    dispatch({ type: 'send', from: 'operating', to: who.name, value, note });
    move('sent');
  };
  const back = { who: 'amount', new: 'who', review: to ? 'amount' : 'who' }[step];
  const s = step === 'over' ? 'amount' : step;
  const footer = {
    amount: <><Keypad value={text} onChange={(v) => { setText(v); setError(null); }} /><Button size="l" onPress={next}>Continue</Button></>,
    new: <Button size="l" isDisabled={!fresh.name.trim() || !fresh.address.trim()} onPress={() => pick({ name: fresh.name.trim(), fresh: true })}>Continue</Button>,
    review: <Button size="l" isPending={busy} onPress={send}>Send {fmt(value)} USDC</Button>,
    sent: <><Button size="l" onPress={onClose}>Done</Button><Button size="l" variant="outlined" tone="secondary" onPress={() => app.open('tx', { id: state.transactions[0].id })}>See payment</Button></>,
  }[s];
  return (
    <Flow isOpen={isOpen} onClose={onClose} onBack={back && s !== 'sent' ? () => move(back, 'back') : null} title={s === 'sent' ? 'Payment sent' : 'Send money'} step={s} dir={dir} footer={footer} ink={s === 'amount' || s === 'sent'}>
      {s === 'amount' && (
        <div className="m-amount-step">
          {who && <span className="m-pillbtn is-bare text-body-strong-medium">To {who.name}</span>}
          <Typed text={text} isInvalid={!!error} />
          <p className={cx('text-body-medium', error ? 'm-error' : 'm-secondary')} role={error ? 'alert' : undefined}>
            {error === 'over' ? <>That’s more than the <span className="num">{fmt(available)}</span> USDC you can send.</> : error === 'empty' ? 'Enter an amount to continue.' : <>From Operating · <span className="num">{fmt(available)}</span> ready to spend</>}
          </p>
        </div>
      )}
      {s === 'who' && (
        <>
          <h2 className="text-subtitle-medium">Who gets {fmt(value)} USDC?</h2>
          <Search label="Name, email or wallet address" value={q} onChange={setQ} />
          <div className="m-people">
            <AriaButton className={(st) => cx('m-person motion-feedback-press', focusRing(st))} onPress={() => { setFresh({ name: q, address: '' }); move('new'); }}>
              <Circle size="l" icon="plus" tone="sunken" /><span className="text-label-small">New</span>
            </AriaButton>
            {people.map((p) => (
              <AriaButton key={p.id} aria-label={p.full} className={(st) => cx('m-person motion-feedback-press', focusRing(st))} onPress={() => pick({ name: p.full, photo: p.photo })}>
                <Circle size="l" photo={p.photo} /><span className="text-label-small">{p.name}</span>
              </AriaButton>
            ))}
          </div>
          {found.length ? (
            <Group title="People and companies you pay">
              {found.map((c) => <Row key={c.id} leading={<Circle icon={c.icon} />} title={c.name} sub={c.pay?.short || 'Bank transfer'} onPress={() => pick({ name: c.name, icon: c.icon })} />)}
            </Group>
          ) : !people.length && <EmptyState size="s" icon="user-add" title={`No one called “${q}”`} description="Add them as someone new." />}
        </>
      )}
      {s === 'new' && (
        <div className="m-form">
          <h2 className="text-subtitle-medium">Someone new</h2>
          <TextField size="l" label="Name" value={fresh.name} onChange={(v) => setFresh({ ...fresh, name: v })} autoFocus />
          <TextField size="l" label="Email or wallet address" description="We tell them how to get the money." value={fresh.address} onChange={(v) => setFresh({ ...fresh, address: v })} />
        </div>
      )}
      {s === 'review' && (
        <>
          <div className="m-profile">
            {who.photo ? <Circle size="l" photo={who.photo} /> : <Circle size="l" icon={who.icon || 'user'} tone="sunken" />}
            <Money value={value} className="text-display-small" />
            <span className="text-body-large">to {who.name}</span>
          </div>
          <Facts items={[['From', 'Operating ••4417'], ['Arrives', 'In about a minute'], ['Fee', 'No fee'], ['They get', `${fmt(value)} USDC`]]} />
          <TextField size="l" label="Note" optional placeholder="What’s it for?" value={note} onChange={setNote} />
        </>
      )}
      {s === 'sent' && <Result title={`${fmt(value)} USDC sent`}><p className="text-body-large">To {who.name}. It arrives in about a minute.</p></Result>}
    </Flow>
  );
}

// ---------- Add money ----------
const NETWORKS = [
  { id: 'base', title: 'Base', sub: 'Usually under a minute' },
  { id: 'solana', title: 'Solana', sub: 'Usually under a minute' },
  { id: 'other', title: 'Another network', sub: 'Ethereum, Polygon, Arbitrum and others' },
];
const QR = Array.from({ length: 121 }, (_, i) => (((i * i * 31 + i * 17 + (i % 11) * 5) % 7) < 3));
export function AddFlow({ isOpen, onClose, step: step0 }) {
  const app = useApp();
  const { state, dispatch } = app;
  const [step, setStep] = useState(step0 || 'how');
  const [dir, setDir] = useState('forward');
  const [wallet, setWallet] = useState(step0 === 'blocked' ? '0xdead4f…91c2' : '');
  const [network, setNetwork] = useState(step0 === 'network-other' ? 'other' : null);
  const [text, setText] = useState(step0 === 'bank-minimum' ? '50' : ['bank', 'details', 'waiting'].includes(step0) ? '10000' : '');
  const [error, setError] = useState(step0 === 'blocked' ? 'blocked' : step0 === 'bank-minimum' ? 'min' : null);
  const s = { blocked: 'wallet', 'network-other': 'network', 'bank-minimum': 'bank' }[step] || step;
  const move = (x, d = 'forward') => { setDir(d); setError(null); setStep(x); };
  const aed = amountOf(text);
  const usdc = Math.max(0, (aed - 15) / 3.679);
  const copy = (what) => () => toast(`${what} copied`, 'success');
  const back = { wallet: 'how', network: 'wallet', address: 'network', terms: 'how', bank: 'terms', details: 'bank' }[s];
  const footer = {
    wallet: <Button size="l" isDisabled={!wallet.trim()} onPress={() => (/dead/i.test(wallet) ? setError('blocked') : move('network'))}>Continue</Button>,
    network: <Button size="l" isDisabled={!network || network === 'other'} onPress={() => move('address')}>Show my address</Button>,
    address: <><Button size="l" onPress={copy('Address')}>Copy address</Button><Button size="l" variant="outlined" tone="secondary" onPress={onClose}>Done</Button></>,
    terms: <Button size="l" onPress={() => move('bank')}>Accept and continue</Button>,
    bank: <><Keypad value={text} onChange={(v) => { setText(v); setError(null); }} /><Button size="l" onPress={() => (aed < 100 ? setError('min') : move('details'))}>Continue</Button></>,
    details: <Button size="l" onPress={() => { dispatch({ type: 'bank-pending' }); move('waiting'); }}>I’ve sent the money</Button>,
    waiting: <><Button size="l" onPress={onClose}>Done</Button><Button size="l" variant="outlined" tone="secondary" onPress={() => { onClose(); app.go('#/activity'); }}>See it in Activity</Button></>,
  }[s];
  return (
    <Flow isOpen={isOpen} onClose={onClose} onBack={back ? () => move(back, 'back') : null} title="Add money" step={s} dir={dir} footer={footer} ink={s === 'bank'}>
      {s === 'how' && (
        <>
          <h2 className="text-subtitle-medium">How do you want to add money?</h2>
          <ul className="m-list">
            <Row leading={<Circle icon="bank" />} title="Bank transfer" sub="1–2 business days · Fee shown before you confirm" chevron onPress={() => move('terms')} />
            <Row leading={<Circle icon="wallet" />} title="USDC from a wallet" sub="Within an hour · No Lighthouse fee" chevron onPress={() => move('wallet')} />
          </ul>
          <p className="text-body-medium m-secondary">You have <span className="num">{fmt(state.accounts[0].available)}</span> USDC ready to spend now.</p>
        </>
      )}
      {s === 'wallet' && (
        <div className="m-form">
          <h2 className="text-subtitle-medium">Which wallet are you sending from?</h2>
          <p className="text-body-medium m-secondary">We check the wallet once, before you send anything.</p>
          <TextField size="l" label="Wallet address" placeholder="0x… or a Solana address" value={wallet} onChange={(v) => { setWallet(v); setError(null); }} isInvalid={error === 'blocked'}
            errorMessage={error === 'blocked' ? 'We can’t take money from this wallet. Use another wallet or a bank transfer.' : undefined} autoFocus />
          <ProtoNote>an address with “dead” in it can’t be used.</ProtoNote>
        </div>
      )}
      {s === 'network' && (
        <>
          <h2 className="text-subtitle-medium">Which network will your wallet send on?</h2>
          <p className="text-body-medium m-secondary">Pick the one your wallet or exchange shows when you send USDC.</p>
          <ul className="m-list">{NETWORKS.map((n) => <Option key={n.id} title={n.title} sub={n.sub} isSelected={network === n.id} onPress={() => setNetwork(n.id)} />)}</ul>
          {network === 'other' && <p className="text-body-medium m-error" role="alert">Lighthouse takes USDC on Base and Solana only. Money sent on another network can’t be recovered. Use a bank transfer instead.</p>}
        </>
      )}
      {s === 'address' && (
        <>
          <h2 className="text-subtitle-medium">Send USDC on {network === 'solana' ? 'Solana' : 'Base'} to this address</h2>
          <div className="m-qr" role="img" aria-label="QR code of your deposit address">
            <svg viewBox="0 0 11 11" shapeRendering="crispEdges">{QR.map((on, i) => on && <rect key={i} x={i % 11} y={Math.floor(i / 11)} width="1" height="1" fill="var(--color-fill-staticblack-primary-default)" />)}</svg>
          </div>
          <Facts items={[['Address', network === 'solana' ? '7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU' : '0x71C7656EC7ab88b098defB751B7401B5f6d8976F'], ['Network', network === 'solana' ? 'Solana' : 'Base'], ['Takes', 'USDC only'], ['Minimum', '5.00 USDC']]} />
          <p className="text-body-medium m-secondary">The money shows in Activity as soon as the network confirms it.</p>
        </>
      )}
      {s === 'terms' && (
        <>
          <h2 className="text-subtitle-medium">Bank transfers are run by our partner</h2>
          <p className="text-body-medium m-secondary">[Partner name] takes your bank transfer and turns it into USDC in your Lighthouse account.</p>
          <ul className="m-list"><Row leading={<Circle icon="file" />} title="[Partner name] terms" sub="Version 1.0" chevron onPress={() => toast('The terms open here')} /></ul>
          <p className="text-body-small m-secondary">By accepting, you agree to [Partner name] terms. You do this once.</p>
        </>
      )}
      {s === 'bank' && (
        <div className="m-amount-step">
          <Typed text={text} code="AED" isInvalid={!!error} />
          {error === 'min' ? <p className="text-body-medium m-error" role="alert">The smallest transfer is 100.00 AED.</p>
            : <p className="text-body-medium m-secondary">You get about <span className="num">{fmt(usdc)}</span> USDC</p>}
          <p className="text-body-small m-secondary">Fee <span className="num">15.00</span> AED · 1 USDC = <span className="num">3.6790</span> AED</p>
        </div>
      )}
      {s === 'details' && (
        <>
          <h2 className="text-subtitle-medium">Send {fmt(aed)} AED from your bank</h2>
          <p className="text-body-medium m-secondary">Use these details in your banking app. The account is in your name.</p>
          <Facts items={[['Name', 'Dawid Nowak'], ['IBAN', 'AE07 0331 2345 6789 0123 456'], ['Bank', '[Partner bank]'], ['Amount', `${fmt(aed)} AED`], ['You get', `${fmt(usdc)} USDC`], ['Valid until', '11:59pm Dec 8, 2026']]} />
          <Button size="m" variant="outlined" tone="secondary" onPress={copy('Bank details')}>Copy all details</Button>
        </>
      )}
      {s === 'waiting' && <Result tone="wait" icon="bank" title="Waiting for your bank"><p className="text-body-large">Bank transfers take 1–2 business days. We tell you when the money is in.</p></Result>}
    </Flow>
  );
}

// ---------- Move money between your accounts ----------
export function MoveFlow({ isOpen, onClose, from: from0 = 'operating', step: step0 }) {
  const app = useApp();
  const { state, dispatch } = app;
  const [from, setFrom] = useState(from0);
  const [step, setStep] = useState(step0 || 'amount');
  const [dir, setDir] = useState('forward');
  const [text, setText] = useState(step0 ? '2000' : '');
  const [error, setError] = useState(null);
  const to = from === 'operating' ? 'reserve' : 'operating';
  const acc = (id) => state.accounts.find((a) => a.id === id);
  const room = from === 'operating' ? acc(from).available : acc(from).balance;
  const value = amountOf(text);
  const move = (x, d = 'forward') => { setDir(d); setStep(x); };
  const footer = {
    amount: <><Keypad value={text} onChange={(v) => { setText(v); setError(null); }} /><Button size="l" onPress={() => (!value ? setError('empty') : value > room ? setError('over') : move('review'))}>Continue</Button></>,
    review: <Button size="l" onPress={() => { dispatch({ type: 'transfer', from, to, value }); move('done'); }}>Move {fmt(value)} USDC</Button>,
    done: <Button size="l" onPress={onClose}>Done</Button>,
  }[step];
  return (
    <Flow isOpen={isOpen} onClose={onClose} onBack={step === 'review' ? () => move('amount', 'back') : null} title="Move money" step={step} dir={dir} footer={footer} ink={step !== 'review'}>
      {step === 'amount' && (
        <div className="m-amount-step">
          <AriaButton className={(s) => cx('m-pillbtn is-bare text-body-strong-medium motion-feedback-press', focusRing(s))} onPress={() => { setFrom(to); setError(null); }} aria-label={`From ${acc(from).name} to ${acc(to).name}. Swap`}>
            {acc(from).name} <Icon name="arrow-right" size={16} /> {acc(to).name} <Icon name="switch-horizontal" size={20} />
          </AriaButton>
          <Typed text={text} isInvalid={!!error} />
          <p className={cx('text-body-medium', error ? 'm-error' : 'm-secondary')} role={error ? 'alert' : undefined}>
            {error === 'over' ? <>{acc(from).name} has <span className="num">{fmt(room)}</span> USDC to move.</> : error === 'empty' ? 'Enter an amount to continue.' : <><span className="num">{fmt(room)}</span> USDC in {acc(from).name}</>}
          </p>
        </div>
      )}
      {step === 'review' && (
        <>
          <div className="m-profile"><Circle size="l" icon="transfer" tone="sunken" /><Money value={value} className="text-display-small" /><span className="text-body-large">{acc(from).name} to {acc(to).name}</span></div>
          <Facts items={[['From', `${acc(from).name} ••${acc(from).last4}`], ['To', `${acc(to).name} ••${acc(to).last4}`], ['Arrives', 'Right away'], ['Fee', 'No fee']]} />
        </>
      )}
      {step === 'done' && <Result title={`${fmt(value)} USDC moved`}><p className="text-body-large">It’s in {acc(to).name} now.</p></Result>}
    </Flow>
  );
}

// ---------- The plus of the tab bar ----------
export function ActionsSheet({ isOpen, onClose }) {
  const app = useApp();
  const items = [
    ['send', 'Send money', 'To a person, a company or a wallet', () => app.open('send')],
    ['plus', 'Add money', 'From your bank or a wallet', () => app.open('add')],
    ['transfer', 'Move money', 'Between Operating and Reserve', () => app.open('move')],
    ['file', 'New invoice', 'Ask a customer to pay you', () => app.open('invoice-new')],
    ['receipt', 'Pay a bill', 'See what is due', () => { onClose(); app.go('#/bills'); }],
    ['credit-card', 'New card', 'Virtual, ready in a moment', () => app.open('card-new')],
  ];
  return (
    <Sheet isOpen={isOpen} onClose={onClose} title="What do you want to do?">
      <ul className="m-list">{items.map(([icon, title, sub, run]) => <Row key={title} leading={<Circle icon={icon} />} title={title} sub={sub} chevron onPress={run} />)}</ul>
    </Sheet>
  );
}

// ---------- Notifications ----------
export function Notifications() {
  const app = useApp();
  const empty = app.preset.load === 'empty';
  const items = [
    ['arrow-down-left', 'Payment from Firefly', '1,200.00 USDC is in Operating', '9:02am', () => app.open('tx', { id: 't2' }), 'green'],
    ['alert-triangle', 'Tax Bureau Inc is 21 days late', 'A bill of 11,600.00 USDC', 'Yesterday', () => app.open('bill', { id: 'b1' }), 'red'],
    ['credit-card', 'Datadog was declined', 'AWS billing ••0330 · 49.00 USDC', 'Yesterday', () => app.go('#/cards/c4'), 'red'],
    ['file', 'Alex Smith opened INV-0013', 'Due Nov 7, 2026', 'Oct 9, 2026', () => app.go('#/invoices/INV-0013')],
    ['check-circle', 'Main card activated', 'Physical card ••5555', 'Aug 28, 2026', () => app.go('#/cards/c3')],
  ];
  return (
    <Screen title="Notifications" back actions={<IconBtn icon="settings" label="Notification settings" onPress={() => app.go('#/settings/notifications')} />}>
      {empty ? <EmptyState size="m" icon="inbox" title="You’re all caught up" description="New activity shows up here." /> : (
        <ul className="m-list">
          {items.map(([icon, title, sub, when, run, tone]) => <Row key={title} leading={<Circle icon={icon} tone={tone} />} title={title} sub={`${when} · ${sub}`} onPress={run} />)}
        </ul>
      )}
    </Screen>
  );
}

// ---------- Insights (Money movement on the web) ----------
export function Insights() {
  const app = useApp();
  const { state } = app;
  const [view, setView] = useState(app.preset.view || 'in');
  const m = { in: { label: 'Money in', total: state.month.moneyIn, avg: 11400, series: [['Sep', 12375], ['Oct', state.month.moneyIn]], items: [['Stripe payout', 'Payout', 8450], ['Northwind Ltd', 'Customer payment', 3150], ['Meridian Health', 'Customer payment', 1975], ['Acme Corp', 'Customer payment', 1450]] },
    out: { label: 'Money out', total: state.month.moneyOut, avg: 82600, series: [['Sep', 76196.63], ['Oct', state.month.moneyOut]], items: [['DBS ••4417, August', 'Withdrawal', -78900], ['DBS ••4417', 'Withdrawal', -3000], ['Apple', 'Card payment', -1299], ['AWS', 'Card payment', -412.6]] } }[view];
  const max = Math.max(...m.series.map(([, v]) => v));
  return (
    <Screen title="Insights" sub={state.month.label} back actions={<IconBtn icon="download" label="Download statement" onPress={() => toast('Statement for October 2026 saved', 'success')} />}>
      <SegmentedControl size="m" label="View" items={[{ id: 'in', label: 'Money in' }, { id: 'out', label: 'Money out' }]} value={view} onChange={setView} />
      <div className="m-hero">
        <span className="text-body-medium m-hero-label">{m.label} · USDC</span>
        <Money value={m.total} className="text-display-small" />
        <span className="text-body-medium m-secondary">A usual month is about <span className="num">{fmt(m.avg)}</span></span>
      </div>
      <div className="m-columns" role="img" aria-label={`${m.label}: ${m.series.map(([l, v]) => `${l} ${fmt(v)}`).join(', ')}`}>
        {m.series.map(([label, v], i) => (
          <div key={label} className={cx('m-column', i === m.series.length - 1 && 'is-now')}>
            <span className="text-caption-medium num">{fmt(v)}</span><i style={{ height: `${Math.round((v / max) * 60)}%` }} /><span className="text-caption-medium">{label}</span>
          </div>
        ))}
      </div>
      {view === 'out' && (
        <Group title="Where it went" plain>
          <div className="m-bars">
            {state.spending.map((c) => (
              <div className="m-bar-row" key={c.name}>
                <div className="m-bar-row-top"><span className="text-body-medium">{c.name}</span><span className="text-body-strong-medium num">{c.pct}%</span></div>
                <div className="m-meter-track"><span className="m-meter-fill" style={{ width: `${c.pct}%` }} /></div>
              </div>
            ))}
          </div>
        </Group>
      )}
      <Group title={view === 'in' ? 'Biggest payments in' : 'Biggest payments out'}>
        {m.items.map(([name, type, amount]) => <Row key={name + amount} leading={<Circle icon={amount > 0 ? 'arrow-down-left' : /card/i.test(type) ? 'credit-card' : 'arrow-up-right'} tone={amount > 0 ? 'green' : undefined} />} title={name} sub={type} value={amount > 0 ? signed(amount) : `−${fmt(amount)}`} valueTone={amount > 0 ? 'in' : undefined} />)}
      </Group>
    </Screen>
  );
}
