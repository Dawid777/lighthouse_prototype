import React, { useContext, useState } from 'react';
import { Link as AriaLink, Button as AriaButton } from 'react-aria-components';
import { Button, cx } from './serenity/Button.jsx';
import { Stat, Badge, Avatar, EmptyState, DescriptionList } from './serenity/Content.jsx';
import { Table, SegmentedControl, PaymentCard } from './serenity/Data.jsx';
import { Dialog, Modal, toast } from './serenity/Overlays.jsx';
import { Icon } from './icons.jsx';
import { useMedia } from './hooks.js';
import { fmt, signed } from './format.js';
import { Store } from './store.js';
import {
  PEOPLE, STATUS_TONE, TO_PAY, BALANCE, OPERATING_AVAILABLE, CARDS, ON_CARDS, CARD_CATEGORIES, BILLS, INVOICES, SETTINGS, IN_REVIEW,
} from './data.js';

// Shared pieces of the Gen Z screens (Figma section A, 1285:8140): one big number per screen (Stat l), the actions under it,
// lists of rows with an Entity icon, Status first wherever a list shows one (Alan, Dec 11, 2026).
const useTable = () => useMedia('(min-width: 768px)');
const useDesktop = () => useMedia('(min-width: 1024px)');
const go = (href) => { window.location.hash = href; };
const nyi = (what) => toast(`${what} isn't in this prototype`, 'neutral', { icon: 'info' });
const tone = (s) => STATUS_TONE[s] || 'neutral';

function Title({ children, sub, actions }) {
  return (
    <header className="gz-title">
      <div className="gz-title-text">
        <h1 className="text-subtitle-large">{children}</h1>
        {sub && <p className="text-body-medium gz-muted">{sub}</p>}
      </div>
      {actions && <div className="gz-title-actions">{actions}</div>}
    </header>
  );
}

function Section({ title, action, children, id }) {
  return (
    <section className="gz-section" aria-labelledby={id}>
      <div className="gz-section-head">
        <h2 id={id} className="text-subtitle-small">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

const Entity = ({ icon }) => <span className="gz-entity" aria-hidden="true"><Icon name={icon} size={20} /></span>;
const StatusCell = ({ status }) => <span className="gz-status-cell"><Badge tone={tone(status)}>{status}</Badge></span>;

// One row of a list: [Status][icon or avatar][title and meta][trailing]. href or onPress makes the whole row a link or button.
function Row({ status, icon, avatar, title, meta, trailing, href, onPress, action }) {
  const inner = (
    <>
      {status && <StatusCell status={status} />}
      {avatar ? <Avatar src={avatar} size="m" /> : icon && <Entity icon={icon} />}
      <span className="gz-row-text">
        <span className="text-body-large gz-row-title">{title}</span>
        {meta && <span className="text-body-small gz-muted">{meta}</span>}
      </span>
      {trailing && <span className="gz-row-trailing">{trailing}</span>}
    </>
  );
  const cls = ({ isFocusVisible, isHovered }) => cx('gz-row', 'is-action', 'motion-feedback-hover', isHovered && 'is-hovered', isFocusVisible && 'effect-focus-inset-neutral');
  return (
    <li className="gz-row-item">
      {href ? <AriaLink href={href} className={cls}>{inner}</AriaLink>
        : onPress ? <AriaButton onPress={onPress} className={cls}>{inner}</AriaButton>
        : <div className="gz-row">{inner}</div>}
      {action && <span className="gz-row-action">{action}</span>}
    </li>
  );
}
const List = ({ children, label }) => <ul className="gz-list" aria-label={label}>{children}</ul>;
const Amount = ({ n, strong }) => <span className={cx(strong ? 'text-body-strong-medium' : 'text-body-medium', 'num', n > 0 && 'gz-in')}>{n > 0 ? signed(n) : n < 0 ? signed(n) : fmt(n)}</span>;

// A transaction opens in a Dialog with its details.
function TxDialog({ tx, onClose }) {
  return (
    <Modal isOpen={!!tx} onOpenChange={(o) => !o && onClose()} width="s">
      {tx && (
        <Dialog title={tx.who} isDismissible footer={<Button variant="outlined" tone="secondary" size="m" onPress={onClose}>Close</Button>}>
          <div className="gz-dialog-body">
            <Stat size="m" value={signed(tx.amount)}>USDC</Stat>
            <DescriptionList items={[['Status', <Badge tone={tone(tx.status)}>{tx.status}</Badge>], ['Type', tx.type], ['From', tx.via], ['Date', tx.date]]} />
          </div>
        </Dialog>
      )}
    </Modal>
  );
}

function ActivityRows({ items, onOpen }) {
  const desktop = useTable();
  return (
    <List label="Activity">
      {items.map((t) => (
        <Row key={t.id} icon={t.icon} title={t.who}
          meta={desktop ? `${t.type} · ${t.via}` : `${t.status} · ${t.type} · ${t.via}`}
          trailing={<>{desktop && <Badge tone={tone(t.status)}>{t.status}</Badge>}<Amount n={t.amount} strong /></>}
          onPress={() => onOpen(t)} />
      ))}
    </List>
  );
}

// ---------- 1.0 Home ----------
export function Home() {
  const { state, dispatch } = useContext(Store);
  const [tx, setTx] = useState(null);
  const proof = state.tasks.find((t) => t.id === 'proof');
  return (
    <div className="gz-page">
      <Title>Morning, Dawid</Title>
      <div className="gz-hero">
        <Stat size="l" value={fmt(state.balance)} description="In Operating and Reserve">Total balance, USDC</Stat>
        <div className="gz-buttons">
          <Button size="l" href="#/send">Send money</Button>
          <Button size="l" variant="outlined" tone="secondary" onPress={() => nyi('Add money')}>Add money</Button>
        </div>
      </div>
      {proof && (
        <section className="gz-card" aria-labelledby="h-needs">
          <h2 id="h-needs" className="text-subtitle-small">Needs you</h2>
          <List label="Needs you">
            <Row icon="file" title={proof.title} meta={proof.meta}
              action={<Button size="s" onPress={() => { dispatch({ type: 'task', id: 'proof' }); toast('Proof of address sent', 'success', { description: 'We check it within 1 working day' }); }}>Upload</Button>} />
          </List>
        </section>
      )}
      <Section id="h-send-again" title="Send again" action={<Button variant="ghost" tone="secondary" size="s" href="#/send">See all</Button>}>
        <People onPick={(p) => go(`#/send/${p.id}`)} />
      </Section>
      <Section id="h-activity" title="Activity" action={<Button variant="ghost" tone="secondary" size="s" href="#/activity">See all</Button>}>
        <ActivityRows items={state.activity.slice(0, 5)} onOpen={setTx} />
      </Section>
      <TxDialog tx={tx} onClose={() => setTx(null)} />
    </div>
  );
}

function People({ onPick, selected }) {
  return (
    <ul className="gz-people" aria-label="People">
      {PEOPLE.map((p) => (
        <li key={p.id}>
          <AriaButton onPress={() => onPick(p)} aria-pressed={selected ? selected === p.id : undefined}
            className={({ isFocusVisible }) => cx('gz-person', 'motion-feedback-press', selected === p.id && 'is-selected', isFocusVisible && 'effect-focus-neutral')}>
            <Avatar src={p.photo} size="m" alt="" />
            <span className={selected === p.id ? "text-caption-strong-medium" : "text-caption-medium"}>{p.name}</span>
          </AriaButton>
        </li>
      ))}
    </ul>
  );
}

// ---------- 2.0 Cards ----------
export function Cards() {
  const { state } = useContext(Store);
  const desktop = useDesktop();
  const cards = CARDS.map((c) => ({ ...c, frozen: state.frozen[c.id] }));
  return (
    <div className="gz-page">
      <Title actions={<Button size="m" onPress={() => nyi('New card')}>New card</Button>}>Cards</Title>
      <Stat size="l" value={fmt(ON_CARDS)} description="Spare card isn’t active yet">On your cards, USDC</Stat>
      <ul className="gz-card-strip" aria-label="Your cards">
        {['main', 'spare', 'aws'].map((id) => cards.find((c) => c.id === id)).map((c) => (
          <li key={c.id} className="gz-card-link">
            <AriaLink href={`#/cards/${c.id}`} aria-label={`${c.name} ••${c.last4}`}
              className={({ isFocusVisible }) => cx('gz-card-anchor', 'motion-feedback-press', isFocusVisible && 'effect-focus-neutral')}>
              <PaymentCard name={c.name} company={c.name} last4={c.last4} design={c.design} format={c.format} frozen={c.frozen} />
            </AriaLink>
          </li>
        ))}
      </ul>
      <Section id="h-all-cards" title="All cards">
        <List label="All cards">
          {cards.map((c) => (
            <Row key={c.id} status={c.frozen ? 'Frozen' : c.status} icon="credit-card" title={`${c.name} ••${c.last4}`}
              meta={`${c.format} · ${c.note || `${fmt(c.available)} available`}`} href={`#/cards/${c.id}`}
              trailing={desktop ? <Icon name="chevron-right" size={20} /> : null} />
          ))}
        </List>
      </Section>
    </div>
  );
}

// ---------- 2.1 Card ----------
export function Card({ id }) {
  const { state, dispatch } = useContext(Store);
  const [shown, setShown] = useState(false);
  const [tx, setTx] = useState(null);
  const c = CARDS.find((x) => x.id === id) || CARDS[0];
  const frozen = !!state.frozen[c.id];
  const recent = state.activity.filter((t) => t.via === c.name);
  return (
    <div className="gz-page">
      <Title sub={`${c.format} · ${c.account}`}>{c.name} ••{c.last4}</Title>
      <div className="gz-card-balance">
        <div className="gz-card-big"><PaymentCard name={c.name} company={c.name} last4={c.last4} design={c.design} format={c.format} frozen={frozen} shown={shown} /></div>
        <div className="gz-hero">
          <Stat size="l" value={fmt(frozen ? 0 : c.available)} description={c.spent ? `${fmt(c.spent)} of ${fmt(c.limit)} spent in October` : `Limit ${fmt(c.limit)} a month`}>Available to spend, USDC</Stat>
          <div className="gz-buttons">
            <Button size="l" variant="outlined" tone="secondary" onPress={() => { dispatch({ type: 'freeze', id: c.id }); toast(frozen ? 'Card unfrozen' : 'Card frozen', 'success', { description: `${c.name} ••${c.last4}` }); }}>{frozen ? 'Unfreeze' : 'Freeze'}</Button>
            <Button size="l" variant="outlined" tone="secondary" onPress={() => setShown((s) => !s)}>{shown ? 'Hide details' : 'Show details'}</Button>
          </div>
        </div>
      </div>
      <Section id="h-where" title="Where it went this month">
        {c.id === 'main' ? (
          <List label="Where it went this month">
            {CARD_CATEGORIES.map((k) => <Row key={k.id} icon={k.icon} title={k.name} meta={`${k.count} payments`} trailing={<span className="text-body-medium num">{fmt(k.amount)}</span>} />)}
          </List>
        ) : <EmptyState icon="inbox" title="No payments this month" description="Spending on this card shows up here." />}
      </Section>
      <Section id="h-recent" title="Recent" action={<Button variant="ghost" tone="secondary" size="s" href="#/activity">All transactions</Button>}>
        {recent.length ? <ActivityRows items={recent} onOpen={setTx} /> : <EmptyState icon="inbox" title="No transactions yet" description="Payments with this card show up here." />}
      </Section>
      <TxDialog tx={tx} onClose={() => setTx(null)} />
    </div>
  );
}

// ---------- 3.0 Activity ----------
export function Activity() {
  const { state } = useContext(Store);
  const [view, setView] = useState('all');
  const [tx, setTx] = useState(null);
  const table = useTable();
  const items = state.activity.filter((t) => view === 'all' || (view === 'in' ? t.amount > 0 : t.amount < 0));
  const groups = [['Today', items.filter((t) => t.date === 'Today')], ['This week', items.filter((t) => t.date !== 'Today')]].filter(([, g]) => g.length);
  return (
    <div className="gz-page">
      <Title actions={<Button size="m" variant="outlined" tone="secondary" onPress={() => toast('Activity exported', 'success', { description: 'lighthouse-activity.csv' })}>Export</Button>}>Activity</Title>
      <SegmentedControl label="Show" size="s" value={view} onChange={setView} items={[{ id: 'all', label: 'All' }, { id: 'in', label: 'Money in' }, { id: 'out', label: 'Money out' }]} />
      {!items.length ? <EmptyState icon="inbox" title="Nothing here yet" description="Money in shows up here." />
        : table ? (
          <Table label="Activity" onAction={(k) => setTx(state.activity.find((t) => t.id === k))}
            columns={[{ label: 'Status' }, { label: 'Who', strong: true }, { label: 'Type' }, { label: 'Date' }, { label: 'Amount', align: 'end' }]}
            rows={items.map((t) => ({ id: t.id, Status: <Badge tone={tone(t.status)}>{t.status}</Badge>, StatusText: t.status, Who: <span className="gz-who"><Entity icon={t.icon} />{t.who}</span>, WhoText: t.who, Type: t.type, Date: t.date, Amount: <Amount n={t.amount} />, AmountText: signed(t.amount) }))} />
        ) : groups.map(([name, g]) => (
          <Section key={name} id={`h-${name}`} title={name}>
            <List label={name}>{g.map((t) => <Row key={t.id} status={t.status} icon={t.icon} title={t.who} meta={t.type} trailing={<Amount n={t.amount} strong />} onPress={() => setTx(t)} />)}</List>
          </Section>
        ))}
      <TxDialog tx={tx} onClose={() => setTx(null)} />
    </div>
  );
}

// ---------- 4.0 Payments ----------
export function Payments() {
  const { state, dispatch } = useContext(Store);
  const [view, setView] = useState('to-pay');
  const [bill, setBill] = useState(null);
  const table = useTable();
  const desktop = useDesktop();
  const bills = state.bills.filter((b) => b.view === view);
  const toPay = state.bills.filter((b) => b.view === 'to-pay');
  const overdue = toPay.filter((b) => b.status === 'Overdue').length;
  const pay = () => { dispatch({ type: 'pay', id: bill.id }); toast(`${fmt(bill.amount)} USDC paid`, 'success', { description: bill.vendor }); setBill(null); };
  return (
    <div className="gz-page">
      <Title actions={<><Button size="m" onPress={() => nyi('Upload bill')}>Upload bill</Button>{desktop && <Button size="m" variant="outlined" tone="secondary" href="#/send">Send money</Button>}</>}>Payments</Title>
      <Stat size="l" value={fmt(TO_PAY - state.bills.filter((b) => b.due === 'Today').reduce((s, b) => s + b.amount, 0))} description={overdue ? `${overdue} ${overdue === 1 ? 'bill is' : 'bills are'} overdue` : 'Nothing is overdue'}>To pay, USDC</Stat>
      <SegmentedControl label="Show" size="s" value={view} onChange={setView} items={[{ id: 'to-pay', label: 'To pay' }, { id: 'scheduled', label: 'Scheduled' }, { id: 'paid', label: 'Paid' }]} />
      {!bills.length ? <EmptyState icon="check-circle" title="You’re all caught up" description="New bills show up here." />
        : table ? (
          <Table label="Bills" onAction={(k) => { const b = state.bills.find((x) => x.id === k); if (b.view === 'to-pay') setBill(b); }}
            columns={[{ label: 'Status' }, { label: 'Vendor', strong: true }, { label: 'Invoice' }, { label: 'Due', id: 'Due' }, { label: 'Amount', align: 'end' }]}
            rows={bills.map((b) => ({ id: b.id, Status: <Badge tone={tone(b.status)}>{b.status}</Badge>, StatusText: b.status, Vendor: <span className="gz-who"><Entity icon="file" />{b.vendor}</span>, VendorText: b.vendor, Invoice: b.invoice, Due: b.due, Amount: fmt(b.amount) }))} />
        ) : (
          <List label="Bills">{bills.map((b) => <Row key={b.id} status={b.status} icon="file" title={b.vendor} meta={`${b.view === 'paid' ? 'Paid' : 'Due'} ${b.due}`} trailing={<span className="text-body-strong-medium num">{fmt(b.amount)}</span>} onPress={b.view === 'to-pay' ? () => setBill(b) : undefined} />)}</List>
        )}
      <Modal isOpen={!!bill} onOpenChange={(o) => !o && setBill(null)} width="s">
        {bill && (
          <Dialog title={`Pay ${bill.vendor}?`} footer={<><Button size="m" variant="outlined" tone="secondary" onPress={() => setBill(null)}>Cancel</Button><Button size="m" onPress={pay}>Pay {fmt(bill.amount)} USDC</Button></>}>
            <DescriptionList items={[['Invoice', bill.invoice], ['Due', bill.due], ['From', `Operating ••4417 · ${fmt(OPERATING_AVAILABLE)} available`]]} />
          </Dialog>
        )}
      </Modal>
    </div>
  );
}

// ---------- 5.0 Invoices ----------
export function Invoices() {
  const [view, setView] = useState('all');
  const table = useTable();
  const items = INVOICES.filter((i) => view === 'all' || (view === 'unpaid' ? i.status === 'Unpaid' || i.status === 'Overdue' : view === 'paid' ? i.status === 'Paid' : i.status === 'Draft'));
  return (
    <div className="gz-page">
      <Title actions={<Button size="m" onPress={() => nyi('New invoice')}>New invoice</Button>}>Invoices</Title>
      <Stat size="l" value="18,450.00" description="4 unpaid, 1 overdue">Owed to you, USDC</Stat>
      <SegmentedControl label="Show" size="s" value={view} onChange={setView} items={[{ id: 'all', label: 'All' }, { id: 'unpaid', label: 'Unpaid' }, { id: 'paid', label: 'Paid' }, { id: 'drafts', label: 'Drafts' }]} />
      {!items.length ? <EmptyState icon="file" title="No drafts" description="Invoices you start and don’t send stay here." />
        : table ? (
          <Table label="Invoices" onAction={() => nyi('The invoice page')}
            columns={[{ label: 'Status' }, { label: 'Customer', strong: true }, { label: 'Invoice' }, { label: 'Due' }, { label: 'Amount', align: 'end' }]}
            rows={items.map((i) => ({ id: i.id, Status: <Badge tone={tone(i.status)}>{i.status}</Badge>, StatusText: i.status, Customer: <span className="gz-who"><Entity icon="buildings" />{i.customer}</span>, CustomerText: i.customer, Invoice: i.invoice, Due: i.due, Amount: fmt(i.amount) }))} />
        ) : (
          <List label="Invoices">{items.map((i) => <Row key={i.id} status={i.status} icon="buildings" title={i.customer} meta={`Due ${i.due}`} trailing={<span className="text-body-strong-medium num">{fmt(i.amount)}</span>} onPress={() => nyi('The invoice page')} />)}</List>
        )}
    </div>
  );
}

// ---------- 6.0 Tasks ----------
export function Tasks() {
  const { state, dispatch } = useContext(Store);
  const review = [...state.review, ...IN_REVIEW];
  const act = (t) => {
    dispatch({ type: 'task', id: t.id });
    toast(t.done ? 'Spare card is active' : 'Sent for review', 'success', { description: t.done ? 'Physical card ••3745' : t.title });
  };
  return (
    <div className="gz-page">
      <Title sub={`${state.tasks.length} to do, ${review.length} in review`}>Tasks</Title>
      {state.tasks.length ? (
        <section className="gz-card" aria-labelledby="h-todo">
          <h2 id="h-todo" className="text-subtitle-small">To do</h2>
          <List label="To do">{state.tasks.map((t) => <Row key={t.id} icon={t.icon} title={t.title} meta={t.meta} action={<Button size="s" onPress={() => act(t)}>{t.action}</Button>} />)}</List>
        </section>
      ) : <EmptyState icon="check-circle" title="You’re all caught up" description="New tasks show up here." />}
      <Section id="h-review" title="In review">
        <List label="In review">{review.map((t) => <Row key={t.id} status="In review" icon={t.icon} title={t.title} meta={t.meta} />)}</List>
      </Section>
    </div>
  );
}

// ---------- 7.0 Settings ----------
export function Settings() {
  const { dark, setTheme } = useContext(Store);
  return (
    <div className="gz-page">
      <Title>Settings</Title>
      <div className="gz-profile">
        <Avatar src="/assets/avatar.jpg" size="m" alt="" />
        <span className="gz-row-text"><span className="text-body-large">Dawid Nowak</span><span className="text-body-small gz-muted">dawid@firefly.co · Firefly LLC</span></span>
      </div>
      <Section id="h-appearance" title="Appearance">
        <SegmentedControl label="Appearance" size="s" value={dark ? 'dark' : 'light'} onChange={(v) => setTheme(v === 'dark')} items={[{ id: 'light', label: 'Light' }, { id: 'dark', label: 'Dark' }]} />
      </Section>
      <List label="Settings">{SETTINGS.map((s) => <Row key={s.id} icon={s.icon} title={s.title} meta={s.meta} onPress={() => nyi(s.title)} trailing={<Icon name="chevron-right" size={20} />} />)}</List>
      <div><Button size="m" variant="outlined" tone="secondary" onPress={() => nyi('Log out')}>Log out</Button></div>
    </div>
  );
}

// ---------- 8.0 Send money ----------
export function Send({ to }) {
  const { dispatch } = useContext(Store);
  const [who, setWho] = useState(to || 'alan');
  const [review, setReview] = useState(false);
  const p = PEOPLE.find((x) => x.id === who) || PEOPLE[1];
  const send = () => {
    dispatch({ type: 'send', person: p, amount: 250 });
    setReview(false);
    toast('250.00 USDC sent', 'success', { description: `${p.full} gets it in about a minute` });
    go('#/home');
  };
  return (
    <div className="gz-page">
      <Title>Send money</Title>
      <Section id="h-who" title="Who gets it"><People selected={who} onPick={(x) => setWho(x.id)} /></Section>
      <Stat size="l" value="250.00" description={`From Operating ••4417 · ${fmt(OPERATING_AVAILABLE)} available`}>Amount, USDC</Stat>
      <div className="gz-card">
        <List label="Summary">
          <Row avatar={p.photo} title={p.full} meta="Arrives in about a minute" trailing={<span className="text-body-medium num">250.00</span>} />
          <Row icon="switch-horizontal" title="Fee" meta="Free between Lighthouse accounts" trailing={<span className="text-body-medium num">0.00</span>} />
        </List>
      </div>
      <div className="gz-send-action"><Button size="l" onPress={() => setReview(true)}>Review</Button></div>
      <Modal isOpen={review} onOpenChange={setReview} width="s">
        <Dialog title={`Send 250.00 USDC to ${p.name}?`} subtitle={`${p.full} gets it in about a minute. There’s no fee.`}
          footer={<><Button size="m" variant="outlined" tone="secondary" onPress={() => setReview(false)}>Cancel</Button><Button size="m" onPress={send}>Send 250.00 USDC</Button></>} />
      </Modal>
    </div>
  );
}

export { BALANCE };
