import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { Button as AriaButton, Link as AriaLink } from 'react-aria-components';
import { Button, cx } from '../serenity/Button.jsx';
import { CardThumb, PaymentCard } from '../serenity/Data.jsx';
import { toast } from '../serenity/Overlays.jsx';
import { Icon, Jewel } from '../icons.jsx';
import { total } from '../data.js';
import { fmt, signed } from '../format.js';
import { useApp, Sheet, Keypad, Typed, amountOf, IconBtn, focusRing } from './kit.jsx';
import { PEOPLE, invTotal } from './Money.jsx';
import { skin, CountUp, emojiOf } from './NextStyle.jsx';
import { Avatar, Line, Facts, cls, billsDue, openInvoices } from './Next.jsx';
import { Now, person, bizOf, href, prefill, requestFrom, NEW_PEOPLE, NEW_BIZ } from './NextChat.jsx';

// Two takes of the new iOS app after two other products (Dec 17, 2026). The screens, the data and the flows are those of
// /ios-9/; what changes is the look and, with it, how the app is laid out: what the tabs are and where paying starts.
//
// /ios-10/, after Cash App (the app of 2026 on Mobbin, and Buck's visual identity: bold, few rules, one green):
// - Three tabs in a small floating pill with no words: Money (it shows the balance), Pay, Activity.
// - Pay is the keypad on a green screen. The amount comes first, then who: Request or Pay.
// - Money holds everything that sits still: the balance, the card peeking from behind, the accounts, the paperwork.
//   Cards and Paperwork are no longer tabs; they open from Money and come back to it.

// ───────────────────────────────────────────── Shared: the balance can hide

const KEY = 'lh-hide-balance';
const subs = new Set();
let hiddenNow = (() => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } })();
const setHidden = (v) => { hiddenNow = v; try { localStorage.setItem(KEY, v ? '1' : '0'); } catch { /* lasts this visit */ } subs.forEach((f) => f()); };
export const useHidden = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => hiddenNow);
/** 1,787,361.30 as 1.8M: what fits in a tab. */
export const compact = (v) => (v >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : v >= 1e4 ? `${Math.round(v / 1e3)}K` : v >= 1e3 ? `${(v / 1e3).toFixed(1)}K` : String(Math.round(v)));

const Svg = ({ children, size = 24 }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{children}</svg>;
const Clock = () => <Svg><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></Svg>;
const Eye = ({ off }) => <Svg size={20}><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" />{off && <path d="M4 4l16 16" />}</Svg>;

function HideBtn() {
  const hidden = useHidden();
  return <AriaButton aria-label={hidden ? 'Show the balance' : 'Hide the balance'} aria-pressed={hidden} onPress={() => setHidden(!hidden)} className={cls('m-iconbtn k-eye')}><Eye off={!hidden} /></AriaButton>;
}

function AccountSheet({ id, onClose }) {
  const app = useApp();
  const account = app.state.accounts.find((a) => a.id === id);
  return (
    <Sheet isOpen={!!account} onClose={onClose} title={account?.name || 'Account'} footer={<><Button size="l" onPress={() => { onClose(); app.open('n-move'); }}>Move between accounts</Button><Button size="l" variant="outlined" tone="secondary" onPress={() => { onClose(); app.go('#/activity'); }}>See activity</Button></>}>
      {account && <>
        <div className="n-hero"><Avatar icon={account.id === 'reserve' ? 'vault' : 'bank'} emoji={emojiOf(account.id)} size="l" /><span className="n-hero-value num">{fmt(account.balance)}</span><span className="text-body-medium n-quiet">USDC · ••{account.last4}</span></div>
        {account.id === 'operating' ? <Facts items={[['Ready to spend', fmt(account.available)], ['Reserved for cards and bills', fmt(Math.round((account.balance - account.available) * 100) / 100)]]} /> : <p className="text-body-medium n-quiet n-center">Money you set aside. Move it to Operating to spend it.</p>}
      </>}
    </Sheet>
  );
}

/** A white card on the grey page: a name, one number, one quiet line. The whole card is the button. */
function Tile({ title, value, sub, subTone, end, onPress, href: to, children }) {
  const inner = (
    <>
      <span className="k-tile-text">
        <span className="k-tile-title">{title}</span>
        {value !== undefined && <span className="k-tile-value num">{value}</span>}
        {sub && <span className={cx('text-body-small', subTone === 'danger' ? 'n-danger' : 'n-quiet')}>{sub}</span>}
        {children}
      </span>
      {end}
    </>
  );
  return to ? <AriaLink href={to} className={cls('k-tile')}>{inner}</AriaLink> : <AriaButton onPress={onPress} className={cls('k-tile')}>{inner}</AriaButton>;
}
const Plate = ({ icon }) => <span className="k-tile-plate" aria-hidden="true"><Icon name={icon} size={24} /></span>;

// ───────────────────────────────────────────── Cash App: Money

export function CashHome() {
  const app = useApp();
  const { state } = app;
  const load = app.preset.load;
  const empty = load === 'empty' || load === 'error';
  const hidden = useHidden();
  const [acc, setAcc] = useState(null);
  const operating = state.accounts.find((a) => a.id === 'operating');
  const card = state.cards.find((c) => c.id === 'c3') || state.cards.find((c) => c.listed !== false && c.status !== 'Cancelled');
  const open = openInvoices(state);
  const due = billsDue(state);
  const lateIn = open.filter((i) => i.status === 'overdue').length;
  const lateOut = due.filter((b) => b.tone === 'red').length;
  const { moneyIn, moneyOut, label } = state.month;
  const dots = 28; const on = Math.max(1, Math.round((moneyIn / (moneyIn + moneyOut)) * dots));
  const mask = (v) => (hidden ? '••••' : v);
  return (
    <div className="m-screen n-page n-home k-money">
      <div className="m-scroll" id="main" tabIndex={0} role="region" aria-label="Money">
        <header className="k-top">
          <h1 className="k-top-title">Money</h1>
          <span className="n-head-actions">
            <IconBtn icon="search" label="Find people and businesses" className="k-top-btn" onPress={() => app.go('#/pay')} />
            <AriaButton aria-label="Your profile" onPress={() => app.open('n-profile')} className={cls('n-me')}><Avatar name={`${state.settings.first} ${state.settings.last}`} /></AriaButton>
          </span>
        </header>
        {card && !empty && (
          <AriaLink href="#/cards" className={cls('k-strip')}>
            <span className="k-strip-pill text-label-medium"><CardThumb design={card.design} frozen={card.frozen} />{card.name}</span>
            <span className="text-body-medium num">{card.frozen ? 'Frozen' : <>{mask(fmt(card.balance))} left</>}</span>
          </AriaLink>
        )}
        <div className="k-body">
          <section className="k-balance" aria-label="Balance">
            <div className="k-balance-row"><span className="text-body-strong-medium">Balance · USDC</span><HideBtn /></div>
            <p className="k-balance-value">{load === 'loading' ? '…' : hidden ? '••••' : <CountUp value={empty ? 0 : total(state)} />}</p>
            <span className="text-body-small n-quiet">{load === 'error' ? 'We couldn’t load your money. It is safe.' : empty ? 'Add money to start' : <><span className="num">{mask(fmt(operating.available))}</span> ready to spend</>}</span>
          </section>
          <div className="k-two">
            <AriaButton onPress={() => app.open('n-add')} className={cls('k-pill text-body-strong-medium')}>Add money</AriaButton>
            <AriaButton isDisabled={empty} onPress={() => app.open('n-move')} className={cls('k-pill text-body-strong-medium')}>Move</AriaButton>
          </div>
          {load === 'error' ? <Button size="m" variant="outlined" tone="secondary" onPress={() => toast('Trying again')}>Try again</Button> : !empty && load !== 'loading' && (
            <>
              <Now />
              {state.accounts.map((a) => <Tile key={a.id} title={a.name} value={mask(fmt(a.balance))} sub={a.id === 'reserve' ? 'Set aside' : <><span className="num">{mask(fmt(a.available))}</span> ready to spend</>} end={<Plate icon={a.id === 'reserve' ? 'vault' : 'bank'} />} onPress={() => setAcc(a.id)} />)}
              <Tile title={label} onPress={() => app.open('n-month')} end={<span className="text-body-small n-quiet num">{mask(signed(moneyIn))} in</span>}>
                <span className="k-dots" role="img" aria-label={`In ${fmt(moneyIn)}, out ${fmt(moneyOut)}`}>{Array.from({ length: dots }, (_, i) => <i key={i} className={i < on ? 'is-on' : undefined} />)}</span>
              </Tile>
              <h2 className="k-h2">Paperwork</h2>
              <Tile title="Get paid" value={mask(fmt(open.reduce((s, i) => s + invTotal(i), 0)))} sub={lateIn ? `${lateIn} of ${open.length} invoices late` : `${open.length} invoice${open.length === 1 ? '' : 's'} unpaid`} subTone={lateIn ? 'danger' : undefined} end={<Plate icon="arrow-down-left" />} href="#/clients" />
              <Tile title="Bills" value={mask(fmt(due.reduce((s, b) => s + b.amount, 0)))} sub={lateOut ? `${lateOut} of ${due.length} bills late` : `${due.length} to pay`} subTone={lateOut ? 'danger' : undefined} end={<Plate icon="arrow-up-right" />} href="#/bills" />
              <Tile title="Expenses" sub={`${state.expenses.length} sent in`} end={<Icon name="chevron-right" size={16} className="n-line-chevron" />} href="#/expenses" />
            </>
          )}
        </div>
      </div>
      <AccountSheet id={acc} onClose={() => setAcc(null)} />
    </div>
  );
}

// ───────────────────────────────────────────── Cash App: Pay, the keypad first

export function KPay() {
  const app = useApp();
  const { state } = app;
  const [text, setText] = useState(app.preset.amount || '');
  const operating = state.accounts.find((a) => a.id === 'operating');
  const value = amountOf(text);
  const over = value > operating.available;
  useEffect(() => { prefill.text = ''; prefill.note = ''; }, []);
  const btn = (kind) => (s) => cx('k-btn text-body-strong-medium motion-feedback-press', kind, focusRing(s));
  return (
    <div className="m-screen k-pay">
      <header className="k-pay-top">
        <IconBtn icon="search" label="Find people and businesses" className="k-pay-ico" onPress={() => app.go('#/pay')} />
        <AriaButton aria-label="Your profile" onPress={() => app.open('n-profile')} className={cls('n-me')}><Avatar name={`${state.settings.first} ${state.settings.last}`} /></AriaButton>
      </header>
      <div className="k-pay-amount" id="main" tabIndex={0} role="region" aria-label="Pay or request">
        <h1 className="lh-visually-hidden">Pay or request</h1>
        <Typed text={text} />
        <p className="text-body-medium k-pay-hint" role={over ? 'alert' : undefined}>{over ? `You have ${fmt(operating.available)} USDC ready to spend` : <><span className="num">{fmt(operating.available)}</span> USDC ready to spend</>}</p>
      </div>
      <Keypad value={text} onChange={setText} />
      <div className="k-pay-btns">
        <AriaButton isDisabled={!value} onPress={() => app.open('k-to', { mode: 'request', amount: text })} className={btn('is-ghost')}>Request</AriaButton>
        <AriaButton isDisabled={!value || over} onPress={() => app.open('k-to', { mode: 'send', amount: text })} className={btn('is-ink')}>Pay</AriaButton>
      </div>
    </div>
  );
}

/** After the amount: who, and what it is for. A person gets it after Face ID; a business goes on to its reference. */
export function ToSheet({ isOpen, onClose, mode = 'send', amount = '', to = null }) {
  const app = useApp();
  const { state, dispatch } = app;
  const send = mode === 'send';
  const value = amountOf(amount);
  const [q, setQ] = useState('');
  const [note, setNote] = useState('');
  const [who, setWho] = useState(to);
  const [busy, setBusy] = useState(false);
  const has = (n) => !q || n.toLowerCase().includes(q.toLowerCase());
  const people = [...PEOPLE.map((p) => p.full), ...NEW_PEOPLE].filter(has);
  const biz = bizOf(state).filter((b) => has(b.name)).sort((x, y) => (send ? y.toPay - x.toPay : y.owed - x.owed)).slice(0, q ? 8 : 4);
  const isPerson = who && person(who);
  const confirm = async () => {
    if (!isPerson) { prefill.text = amount; prefill.note = note.trim(); onClose(); app.go(href(who, send ? 'pay' : 'invoice')); return; }
    if (send) { setBusy(true); const ok = await app.faceId(); setBusy(false); if (!ok) return; dispatch({ type: 'send', from: 'operating', to: who, value, note: note.trim() }); } else requestFrom(who, value, note.trim());
    onClose(); app.go(href(who));
  };
  const row = (name, sub, square) => (
    <li key={name}>
      <AriaButton aria-pressed={who === name} onPress={() => setWho(who === name ? null : name)} className={cls('n-line')}>
        <Avatar name={name} square={square} />
        <span className="n-line-text"><span className="n-line-title text-body-strong-medium">{name}</span><span className="n-line-sub text-body-small">{sub}</span></span>
        <span className={cx('k-radio', who === name && 'is-on')} aria-hidden="true">{who === name && <Icon name="check" size={16} />}</span>
      </AriaButton>
    </li>
  );
  const fresh = q.trim().length > 1 && !people.length && !biz.length;
  const verb = send ? 'Pay' : 'Request';
  return (
    <Sheet isOpen={isOpen} onClose={onClose} title={`${verb} ${fmt(value)} USDC`} tall
      footer={<Button size="l" isPending={busy} isDisabled={!who} onPress={confirm}>{!who ? 'Choose who' : isPerson ? `${verb} ${fmt(value)} USDC` : send ? 'Continue' : 'Make an invoice'}</Button>}>
      <div className="k-tofor">
        <label className="k-tofor-row"><span className="text-body-strong-medium">To</span><input aria-label="To" placeholder="Name" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <label className="k-tofor-row"><span className="text-body-strong-medium">For</span><input aria-label="For" placeholder={send ? 'Dinner, rent, thanks…' : 'What it is for'} value={note} onChange={(e) => setNote(e.target.value)} /></label>
      </div>
      {people.length > 0 && <section className="n-day"><h3 className="text-body-small n-quiet">People</h3><ul className="n-list">{people.map((n) => row(n, 'Lighthouse account'))}</ul></section>}
      {biz.length > 0 && <section className="n-day"><h3 className="text-body-small n-quiet">Businesses</h3><ul className="n-list">{biz.map((b) => row(b.name, send ? (b.bills.length ? `${b.bills.length} to pay` : 'Business') : b.open.length ? `${b.open.length} unpaid` : 'Business', true))}</ul></section>}
      {fresh && (
        <ul className="n-list">
          <Line lead={<Avatar icon="plus" />} title={`A new person, “${q.trim()}”`} sub="Has a Lighthouse account" onPress={() => { NEW_PEOPLE.add(q.trim()); setWho(q.trim()); setQ(''); }} />
          <Line lead={<Avatar icon="plus" square />} title={`A new business, “${q.trim()}”`} sub="A company you pay or invoice" onPress={() => { NEW_BIZ.add(q.trim()); setWho(q.trim()); setQ(''); }} />
        </ul>
      )}
    </Sheet>
  );
}

// ───────────────────────────────────────────── Tab bars

/** Cash App: three tabs in a small pill, no words. Money shows the balance itself. */
function CashTabs({ current }) {
  const app = useApp();
  const hidden = useHidden();
  const at = ['home', 'keypad', 'activity'].indexOf(current);
  const tab = (id, label, body) => <AriaLink key={id} href={`#/${id}`} aria-label={label} aria-current={current === id ? 'page' : undefined} className={(s) => cx('n-tab k-tab', focusRing(s))}>{body}</AriaLink>;
  return (
    <div className="m-tabbar n-tabbar k-tabbar">
      <nav className="n-tabs k-tabs effect-elevation-floating" aria-label="Main" style={{ '--n-count': 3, '--n-at': Math.max(0, at) }}>
        <span className={cx('n-tabs-thumb', at < 0 && 'is-off')} aria-hidden="true" />
        {tab('home', 'Money', hidden ? <Icon name="bank" size={24} /> : <span className="k-tab-bal num">{compact(total(app.state))}</span>)}
        {tab('keypad', 'Pay', <Jewel size={24} />)}
        {tab('activity', 'Activity', <Clock />)}
      </nav>
    </div>
  );
}

// ───────────────────────────────────────────── Ugly Cash
//
// /ios-11/, after Ugly Cash (the App Store screens of 2026): a clean, light wallet with stickers thrown on it.
// - Four tabs with words and a sticker in the middle of the bar: Wallet, Apps, Send, Cashback, Activity.
//   (Ugly Cash has Loyalty and Invite; Lighthouse has cashback and no invites, so the last two are Cashback and Activity.)
// - Wallet starts with the card itself, then the balance in a white box with a tag for what it earns, then two buttons.
// - Apps is the place for everything else, each with an Open pill: the accounts, a bank transfer, the paperwork, help.
// - Send is a dark screen of its own: the amount in a pixel face on a black panel, keys like concrete.

const Grid = () => <Svg><rect x="4" y="4" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="3.25" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="3.25" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" /></Svg>;
const Chat = () => <Svg size={20}><path d="M21 11.5a8.5 8.5 0 0 1-12.4 7.6L3 20.5l1.5-5.2A8.5 8.5 0 1 1 21 11.5Z" /></Svg>;
export const Sticker = ({ tone = 'yellow', className, children }) => <span className={cx('u-sticker', `is-${tone}`, className)}>{children}</span>;
const Tag = ({ children }) => <span className="u-tag num">{children}</span>;
const cashback = (state) => {
  const paid = state.transactions.filter((t) => t.type === 'Reward');
  const spent = state.cards.filter((c) => c.listed !== false && c.status !== 'Cancelled').slice(0, 5).reduce((s, c) => s + (c.spent || 0), 0); // the cards the Cards screen shows
  return { paid, earned: paid.filter((t) => t.status === 'Completed').reduce((s, t) => s + t.amount, 0), coming: paid.filter((t) => t.status !== 'Completed').reduce((s, t) => s + t.amount, 0), month: Math.round(spent) / 100, spent };
};

export function UglyHome() {
  const app = useApp();
  const { state } = app;
  const load = app.preset.load;
  const empty = load === 'empty' || load === 'error';
  const hidden = useHidden();
  const operating = state.accounts.find((a) => a.id === 'operating');
  const card = state.cards.find((c) => c.id === 'c3') || state.cards.find((c) => c.listed !== false && c.status !== 'Cancelled');
  const back = cashback(state);
  return (
    <div className="m-screen n-page n-home u-wallet">
      <div className="m-scroll" id="main" tabIndex={0} role="region" aria-label="Wallet">
        <header className="u-top">
          <AriaButton aria-label="Your profile" onPress={() => app.open('n-profile')} className={cls('u-logo')}><Jewel size={24} /></AriaButton>
          <h1 className="lh-visually-hidden">Wallet</h1>
          <span className="n-head-actions"><HideBtn /><AriaButton aria-label="Help" onPress={() => app.open('n-help')} className={cls('m-iconbtn u-ico')}><Chat /></AriaButton></span>
        </header>
        {card && <AriaLink href="#/cards" aria-label={`${card.name}, card ending ${card.last4}. Open your cards`} className={cls('u-plastic')}><PaymentCard name={card.name} last4={card.last4} design={card.design} format={card.type} frozen={card.frozen} /></AriaLink>}
        <section className="u-box u-balance" aria-label="Balance">
          <div className="u-box-row"><span className="text-body-strong-medium">Balance</span><span className="u-rate text-body-small">Cashback of <Tag>1%</Tag> on cards<Sticker tone="yellow" className="u-boost">no fees</Sticker></span></div>
          <p className="u-balance-value">{load === 'loading' ? '…' : hidden ? '••••' : <CountUp value={empty ? 0 : total(state)} />}</p>
          <span className="u-note text-body-small">{load === 'error' ? 'We couldn’t load your money. It is safe.' : empty ? 'Balance in USDC · add money to start' : <>Balance in USDC · <span className="num">{hidden ? '••••' : fmt(operating.available)}</span> ready to spend</>}</span>
        </section>
        <div className="u-two">
          <AriaButton onPress={() => app.open('n-add')} className={cls('u-btn text-body-strong-medium')}><Icon name="download" size={20} />Add funds</AriaButton>
          <AriaButton isDisabled={empty} onPress={() => app.open('n-move')} className={cls('u-btn text-body-strong-medium')}><Icon name="switch-horizontal" size={20} />Move</AriaButton>
        </div>
        {load === 'error' ? <Button size="m" variant="outlined" tone="secondary" onPress={() => toast('Trying again')}>Try again</Button> : !empty && load !== 'loading' && (
          <>
            <AriaLink href="#/rewards" className={cls('u-box u-loyal')}>
              <span className="u-box-row"><span className="text-body-strong-medium">Cashback this month</span><span className="u-rate text-body-small"><Tag>1%</Tag> back</span></span>
              <span className="u-loyal-value num">{hidden ? '••••' : fmt(back.month)}</span>
            </AriaLink>
            <Now />
          </>
        )}
      </div>
    </div>
  );
}

const AppRow = ({ lead, title, sub, onPress, href: to }) => {
  const inner = <>{lead}<span className="n-line-text"><span className="n-line-title text-body-strong-medium">{title}</span><span className="n-line-sub text-body-small">{sub}</span></span><span className="u-open text-label-medium">Open</span></>;
  return <li>{to ? <AriaLink href={to} className={cls('n-line')}>{inner}</AriaLink> : <AriaButton onPress={onPress} className={cls('n-line')}>{inner}</AriaButton>}</li>;
};

export function UglyApps() {
  const app = useApp();
  const { state } = app;
  const [acc, setAcc] = useState(null);
  const [held, setHeld] = useState(app.preset.held || false);
  const open = openInvoices(state);
  const due = billsDue(state);
  const todo = state.tasks.filter((t) => t.status === 'To do').length;
  const lateIn = open.filter((i) => i.status === 'overdue').length;
  const lateOut = due.filter((b) => b.tone === 'red').length;
  return (
    <div className="m-screen n-page u-apps">
      <div className="m-scroll" id="main" tabIndex={0} role="region" aria-label="Apps">
        <header className="n-head"><div className="n-head-row"><h1 className="n-title">Apps</h1></div></header>
        <section className="u-box" aria-label="Accounts">
          <h2 className="u-box-title text-body-strong-medium">Accounts</h2>
          <ul className="n-list">
            {state.accounts.map((a) => <AppRow key={a.id} lead={<Avatar icon={a.id === 'reserve' ? 'vault' : 'bank'} emoji={emojiOf(a.id)} />} title={a.name} sub={<><span className="num">{fmt(a.balance)}</span> USDC</>} onPress={() => setAcc(a.id)} />)}
            <AppRow lead={<Avatar icon="bank" />} title="Bank transfer" sub="Add money from your bank" onPress={() => app.open('n-bank')} />
          </ul>
        </section>
        <section className="u-box" aria-label="Paperwork">
          <h2 className="u-box-title text-body-strong-medium">Paperwork</h2>
          <ul className="n-list">
            <AppRow lead={<Avatar icon="arrow-down-left" />} title="Get paid" sub={lateIn ? `${lateIn} of ${open.length} invoices late` : `${open.length} invoices unpaid`} href="#/clients" />
            <AppRow lead={<Avatar icon="arrow-up-right" />} title="Bills" sub={lateOut ? `${lateOut} of ${due.length} bills late` : `${due.length} to pay`} href="#/bills" />
            <AppRow lead={<Avatar icon="tag" />} title="Expenses" sub={`${state.expenses.length} sent in`} href="#/expenses" />
          </ul>
        </section>
        <AriaButton onPress={() => setHeld(true)} className={cls('u-box u-held')}>
          <span className="n-line-text"><span className="text-body-strong-medium">USDC is not a bank deposit</span><span className="text-body-small n-quiet">How it works and where your money is</span></span>
          <Sticker tone="pink" className="u-held-s1">read me</Sticker><Sticker tone="yellow" className="u-held-s2">2 min</Sticker>
        </AriaButton>
        <div className="u-duo">
          <AriaButton onPress={() => app.open('n-help')} className={cls('u-box u-mini')}><span className="u-mini-label text-body-small">Help</span><span className="text-body-strong-medium">Talk to us</span><Chat /></AriaButton>
          <AriaLink href="#/pay" className={cls('u-box u-mini')}><span className="u-mini-label text-body-small">People</span><span className="text-body-strong-medium">Everyone you pay</span><Icon name="users" size={20} /></AriaLink>
        </div>
        {todo > 0 && <AriaButton onPress={() => app.open('n-needs')} className={cls('u-box u-mini is-wide')}><span className="u-mini-label text-body-small">Needs you</span><span className="text-body-strong-medium">{todo} to do</span><Icon name="check-circle" size={20} /></AriaButton>}
      </div>
      <AccountSheet id={acc} onClose={() => setAcc(null)} />
      <Sheet isOpen={held} onClose={() => setHeld(false)} title="How your money is held" footer={<Button size="l" onPress={() => setHeld(false)}>Got it</Button>}>
        <ul className="u-facts text-body-large">
          <li>Your balance is USDC, a digital dollar. It is not a bank deposit.</li>
          <li>It is not covered by deposit insurance.</li>
          <li>A partner holds it for you. It stays yours.</li>
        </ul>
      </Sheet>
    </div>
  );
}

export function UglyRewards() {
  const app = useApp();
  const back = cashback(app.state);
  return (
    <div className="m-screen n-page u-rewards">
      <div className="m-scroll" id="main" tabIndex={0} role="region" aria-label="Cashback">
        <header className="n-head"><div className="n-head-row"><h1 className="n-title">Cashback</h1></div></header>
        <section className="u-box u-earned" aria-label="Earned so far">
          <div className="u-box-row"><span className="text-body-strong-medium">Earned so far</span><span className="u-rate text-body-small"><Tag>1%</Tag> on every card payment<Sticker tone="blue" className="u-boost">earn</Sticker></span></div>
          <p className="u-balance-value"><span className="m-money num">{fmt(back.earned).split('.')[0]}<span className="m-money-cents">.{fmt(back.earned).split('.')[1]}</span></span></p>
          <span className="u-note text-body-small">Paid in USDC to Operating, once a month</span>
        </section>
        <section className="u-box" aria-label="This month">
          <Facts items={[['Spent by card this month', fmt(back.spent)], ['Cashback so far', fmt(back.month)], back.coming > 0 && ['On its way', fmt(back.coming)]]} />
        </section>
        <section className="n-day" aria-label="Paid">
          <h2 className="text-body-strong-medium">Paid</h2>
          {back.paid.length ? <ul className="n-list">{back.paid.map((t) => <Line key={t.id} lead={<Avatar icon="tag" tone="in" />} title={t.name} sub={t.status === 'Completed' ? t.date.replace(/^\S+\s/, '') : t.status} value={signed(t.amount)} valueTone="in" onPress={() => app.open('n-tx', { id: t.id })} />)}</ul>
            : <p className="text-body-medium n-quiet">Nothing yet. Pay by card and 1% comes back.</p>}
        </section>
        <Button size="m" variant="outlined" tone="secondary" onPress={() => app.go('#/cards')}>See your cards</Button>
      </div>
    </div>
  );
}

/** Send: a dark screen of its own. The amount first, then who. */
export function UglyPay() {
  const app = useApp();
  const { state } = app;
  const [text, setText] = useState(app.preset.amount || '');
  const operating = state.accounts.find((a) => a.id === 'operating');
  const value = amountOf(text);
  const over = value > operating.available;
  useEffect(() => { prefill.text = ''; prefill.note = ''; }, []);
  const btn = (kind) => (s) => cx('u-send-btn motion-feedback-press', kind, focusRing(s));
  return (
    <div className="m-screen u-send" data-theme="dark">
      <header className="u-send-top"><IconBtn icon="close" label="Close" className="u-send-x" onPress={app.back} /><span className="u-send-scrawl" aria-hidden="true">Send</span><span className="u-send-x" aria-hidden="true" /></header>
      <div className="u-send-panel" id="main" tabIndex={0} role="region" aria-label="Send or request">
        <h1 className="lh-visually-hidden">Send or request</h1>
        <Typed text={text} />
        <p className="text-body-small u-send-hint" role={over ? 'alert' : undefined}>{over ? `You have ${fmt(operating.available)} USDC ready to spend` : <><span className="num">{fmt(operating.available)}</span> USDC ready to spend</>}</p>
        <div className="u-send-row">
          <AriaLink href="#/pay" className={(s) => cx('u-send-link text-label-medium', focusRing(s))}><Icon name="users" size={20} />People</AriaLink>
          <span className="u-send-acts">
            <AriaButton isDisabled={!value} onPress={() => app.open('k-to', { mode: 'request', amount: text })} className={btn('is-ask')}>Request</AriaButton>
            <AriaButton isDisabled={!value || over} onPress={() => app.open('k-to', { mode: 'send', amount: text })} className={btn('is-go')}>Send</AriaButton>
          </span>
        </div>
      </div>
      <Keypad value={text} onChange={setText} />
    </div>
  );
}

/** Ugly Cash: four tabs with words, and Send as a sticker stuck in the middle of the bar. */
function UglyTabs({ current }) {
  const tab = (id, label, icon, extra) => <AriaLink key={id} href={`#/${id}`} aria-current={current === id ? 'page' : undefined} className={(s) => cx('u-tab text-caption-strong-xsmall', focusRing(s))}>{icon}<span>{label}</span>{extra}</AriaLink>;
  return (
    <div className="m-tabbar u-tabbar">
      <nav className="u-tabs" aria-label="Main">
        {tab('home', 'Wallet', <Icon name="wallet" size={24} bold={current === 'home'} />)}
        {tab('apps', 'Apps', <Grid />)}
        <AriaLink href="#/keypad" aria-label="Send" className={(s) => cx('u-sendtab motion-feedback-press', focusRing(s))}><span className="u-sendtab-face"><Jewel size={28} /></span></AriaLink>
        {tab('rewards', 'Cashback', <Icon name="tag" size={24} bold={current === 'rewards'} />, <span className="u-sticker is-blue u-earn" aria-hidden="true">earn</span>)}
        {tab('activity', 'Activity', <Icon name="receipt" size={24} bold={current === 'activity'} />)}
      </nav>
    </div>
  );
}

export const SKIN_ROUTES = { cash: { home: CashHome, keypad: KPay }, ugly: { home: UglyHome, apps: UglyApps, rewards: UglyRewards, keypad: UglyPay } };
const TAB_OF = {
  cash: { home: 'home', cards: 'home', paper: 'home', clients: 'home', bills: 'home', expenses: 'home', pay: 'home', keypad: 'keypad', activity: 'activity' },
  ugly: { home: 'home', cards: 'home', apps: 'apps', paper: 'apps', clients: 'apps', bills: 'apps', expenses: 'apps', pay: 'apps', rewards: 'rewards', activity: 'activity' },
};
export function SkinTabBar({ route }) {
  if (skin === 'cash') return <CashTabs current={TAB_OF.cash[route]} />;
  if (skin === 'ugly') return <UglyTabs current={TAB_OF.ugly[route]} />;
  return null;
}
export const SKIN_OVERLAYS = { 'k-to': ToSheet };
