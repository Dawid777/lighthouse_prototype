import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Button as AriaButton, Link as AriaLink } from 'react-aria-components';
import { Button, cx } from '../serenity/Button.jsx';
import { PaymentCard } from '../serenity/Data.jsx';
import { toast } from '../serenity/Overlays.jsx';
import { Icon, Jewel } from '../icons.jsx';
import { total } from '../data.js';
import { fmt, signed } from '../format.js';
import { useApp, Sheet, Flow, Keypad, Typed, amountOf, Money, IconBtn, Result, ProtoNote, focusRing } from './kit.jsx';
import { PEOPLE, invTotal } from './Money.jsx';
import { bank, BankPill } from './NextBank.jsx';
import { emojiOf, AccentPicker, say, fresh, photoOf, newPeople, duk } from './NextStyle.jsx';

// Lighthouse iOS, designed again from nothing (Dec 17, 2026). Mobile only, in the black, white and grey of Serenity.
// What the owner does most is on top: see the money and what moved, send it, ask for it. The rest waits one tap away,
// behind a drop-down, three dots or a sheet that comes up from the bottom.
// - Three tabs (Home, Cards, Get paid) in a floating glass bar, and one round Send button beside it.
// - Home is the balance and the activity in one place. The balance is a drop-down of the accounts.
// - Sending is three moves: who, how much, confirm in a sheet with Face ID.
// - Tasks and bills show on Home only when something needs the owner; the lists sit under the three dots and the profile.
// Patterns taken from Cash App (the amount and the keypad), Wise (who first, a plain review), Revolut (round actions,
// the account switcher) and Mercury (one quiet list of what moved).

export const cls = (name) => (s) => cx(name, 'motion-feedback-press', focusRing(s));
const initials = (n) => n.replace(/[^\p{L}\p{N}\s]/gu, '').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
const shade = (n) => [...n].reduce((s, c) => s + c.charCodeAt(0), 0) % 4;
export const dayOf = (t) => (/^\d/.test(t.date) ? t.date.replace(/^\S+\s/, '') : 'Today');
const timeOf = (t) => (/^\d/.test(t.date) ? t.date.split(' ')[0] : t.date);
export const openInvoices = (state, name) => state.invoices.filter((i) => (!name || i.customer === name) && (i.status === 'unpaid' || i.status === 'overdue'));
export const billsDue = (state) => state.bills.filter((b) => b.group === 'inbox' && b.status !== 'Draft');

/** A round mark: initials on one of four greys picked from the name, or an icon. */
export function Avatar({ name = '', icon, size = 'm', tone, square, emoji = emojiOf(name) }) {
  if (emoji) return <span aria-hidden="true" className={cx('n-av is-emoji', `n-av--${size}`)}>{emoji}</span>;
  // /ios-14/: a photo for a person we know, the buildings icon for a business, a person icon for anyone else; never initials.
  const photo = !icon && photoOf(name);
  if (photo) return <span aria-hidden="true" className={cx('n-av is-photo', `n-av--${size}`)} style={{ backgroundImage: `url(${photo})` }} />;
  if (fresh && !icon) icon = square ? 'buildings' : newPeople.has(name) ? 'user' : duk ? 'buildings' : 'store'; // in /ios-15/ a name that is not a person is a business; a shop passes its own icon
  return <span aria-hidden="true" className={cx('n-av', `n-av--${size}`, square && 'is-square', icon ? cx('is-icon', tone && `is-${tone}`) : `n-av--${shade(name)}`)}>{icon ? <Icon name={icon} size={size === 'm' ? 20 : 24} /> : initials(name)}</span>;
}

/** One line of a list: a mark, a name, one quiet line, and what it is worth. */
export function Line({ lead, title, sub, value, valueTone, note, noteTone, chevron, onPress, href }) {
  const inner = (
    <>
      {lead}
      <span className="n-line-text"><span className="n-line-title text-body-strong-medium">{title}</span>{sub && <span className="n-line-sub text-body-small">{sub}</span>}</span>
      {(value || note) && <span className="n-line-end">{value && <span className={cx('n-line-value text-body-strong-medium num', valueTone && `is-${valueTone}`)}>{value}</span>}{note && <span className={cx('n-line-note text-body-small', noteTone && `is-${noteTone}`)}>{note}</span>}</span>}
      {chevron && <Icon name="chevron-right" size={16} className="n-line-chevron" />}
    </>
  );
  if (href) return <li><AriaLink href={href} className={cls('n-line')}>{inner}</AriaLink></li>;
  if (onPress) return <li><AriaButton onPress={onPress} className={cls('n-line')}>{inner}</AriaButton></li>;
  return <li><div className="n-line">{inner}</div></li>;
}

/** A round action with its name under it. */
export function Act({ icon, label, onPress, primary, isDisabled }) {
  return (
    <AriaButton onPress={onPress} isDisabled={isDisabled} className={cls('n-act')}>
      <span className={cx('n-act-plate', primary && 'is-primary')} aria-hidden="true"><Icon name={icon} size={24} /></span><span className="text-label-small">{label}</span>
    </AriaButton>
  );
}

/** Two or three choices in one pill; the thumb slides to the chosen one. */
export function Switcher({ label, items, value, onChange }) {
  const at = Math.max(0, items.findIndex(([id]) => id === value));
  return (
    <div className="n-switcher" role="group" aria-label={label} style={{ '--n-count': items.length, '--n-at': at }}>
      <span className="n-switcher-thumb effect-elevation-raised" aria-hidden="true" />
      {items.map(([id, text]) => <AriaButton key={id} aria-pressed={id === value} onPress={() => onChange(id)} className={(s) => cx('n-switcher-item text-label-medium', focusRing(s))}>{text}</AriaButton>)}
    </div>
  );
}

/** What is not needed at first sight: closed until asked for. */
export function More({ label, children, open }) {
  return <details className="n-more" open={open}><summary className="text-body-strong-medium"><span>{label}</span><Icon name="chevron-down" size={16} /></summary><div className="n-more-body">{children}</div></details>;
}

export function Facts({ items }) {
  return <dl className="n-facts">{items.filter(Boolean).map(([k, v]) => <div key={k}><dt className="text-body-medium">{k}</dt><dd className="text-body-strong-medium num">{v}</dd></div>)}</dl>;
}

export function Page({ title, sub, back, actions, children, label }) {
  const app = useApp();
  return (
    <div className="m-screen n-page">
      <div className="m-scroll" id="main" tabIndex={0} role="region" aria-label={label || title}>
        <header className="n-head">
          <div className="n-head-row">{back ? <IconBtn icon="chevron-left" label="Back" className="n-round" onPress={app.back} /> : <h1 className="n-title">{title}</h1>}<span className="n-head-actions">{actions}</span></div>
          {back && <h1 className="n-title">{title}</h1>}
          {sub}
        </header>
        {children}
      </div>
    </div>
  );
}

// ───────────────────────────────────────────── Home: the money and what moved

export function txMark(t) {
  if (t.type === 'Internal transfer') return <Avatar icon="transfer" />;
  if (t.amount > 0) return <Avatar icon="arrow-down-left" tone="in" />;
  if (fresh && !photoOf(t.name)) return <Avatar icon={/card/i.test(t.type || '') ? 'credit-card' : 'buildings'} />;
  return <Avatar name={t.short || t.name} />;
}

export function NHome() {
  const app = useApp();
  const { state } = app;
  const p = app.preset;
  const empty = p.load === 'empty' || p.load === 'error';
  const [acct, setAcct] = useState('all');
  const [pick, setPick] = useState(false);
  const [menu, setMenu] = useState(false);
  const [kind, setKind] = useState('all');
  const [filter, setFilter] = useState(false);
  const [q, setQ] = useState(null);
  const [shown, setShown] = useState(8);
  const account = state.accounts.find((a) => a.id === acct);
  const operating = state.accounts.find((a) => a.id === 'operating');
  const balance = empty ? 0 : account ? account.balance : total(state);
  const needs = [...state.tasks.filter((t) => t.status === 'To do'), ...billsDue(state).filter((b) => b.tone === 'red')];
  const list = useMemo(() => (empty ? [] : state.transactions).filter((t) => (!account || !t.account || t.account.startsWith(account.name))
    && (kind === 'all' || (kind === 'in' ? t.amount > 0 : kind === 'out' ? t.amount < 0 : t.type === 'Card payment'))
    && (!q || `${t.name} ${t.category}`.toLowerCase().includes(q.toLowerCase()))), [state.transactions, account, kind, q, empty]);
  const days = [];
  list.slice(0, shown).forEach((t) => { const d = dayOf(t); if (!days.length || days.at(-1)[0] !== d) days.push([d, []]); days.at(-1)[1].push(t); });
  const KINDS = [['all', 'Everything'], ['in', 'Money in'], ['out', 'Money out'], ['cards', 'Card payments']];
  return (
    <div className="m-screen n-page n-home">
      <div className="m-scroll" id="main" tabIndex={0} role="region" aria-label="Home">
        <div className="n-top">
          <AriaButton aria-label="Your profile" onPress={() => app.open('n-profile')} className={cls('n-me')}><Avatar name={`${state.settings.first} ${state.settings.last}`} /></AriaButton>
          {needs.length > 0 && !empty && (
            <AriaButton onPress={() => app.open('n-needs')} className={cls('n-needs text-label-medium')}><span className="n-dot" aria-hidden="true" />{needs.length} to do<Icon name="chevron-right" size={16} /></AriaButton>
          )}
        </div>
        <section className="n-balance" aria-label="Balance">
          <AriaButton onPress={() => setPick(true)} className={cls('n-pick text-body-medium')}>{account ? account.name : 'All accounts'} · USDC<Icon name="chevron-down" size={16} /></AriaButton>
          <h1 className="n-balance-value"><Money value={balance} /></h1>
          <span className="text-body-small n-quiet">{empty ? 'Add money to start' : acct === 'reserve' ? 'Set aside' : <><span className="num">{fmt(operating.available)}</span> ready to spend</>}</span>
        </section>
        <div className="n-acts">
          <Act icon="arrow-up-right" label="Send" primary isDisabled={empty} onPress={() => app.open('n-pay', { mode: 'send' })} />
          <Act icon="arrow-down-left" label="Request" onPress={() => app.open('n-pay', { mode: 'request' })} />
          <Act icon="plus" label="Add" onPress={() => app.open('n-add')} />
          <Act icon="more" label="More" onPress={() => setMenu(true)} />
        </div>
        <BankPill />
        <section className="n-section" aria-label="Activity">
          <div className="n-section-head">
            {q === null ? <h2 className="n-h2">Activity</h2> : (
              <label className="n-search"><Icon name="search" size={20} /><input autoFocus aria-label="Search activity" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} /></label>
            )}
            <span className="n-head-actions">
              <IconBtn icon={q === null ? 'search' : 'close'} label={q === null ? 'Search activity' : 'Close search'} className="n-round" onPress={() => setQ(q === null ? '' : null)} />
              <IconBtn icon="filter" label={kind === 'all' ? 'Filter activity' : `Filter activity, ${KINDS.find(([id]) => id === kind)[1]}`} badge={kind !== 'all'} className="n-round" onPress={() => setFilter(true)} />
            </span>
          </div>
          {p.load === 'loading' ? <div className="n-skeleton" role="status" aria-label="Loading">{[0, 1, 2, 3].map((i) => <span key={i} />)}</div>
            : !list.length ? (
              <div className="n-empty"><Avatar icon={empty ? 'wallet' : 'search'} size="l" /><h3 className="text-body-strong-large">{p.load === 'error' ? 'We couldn’t load your money' : empty ? 'No money yet' : 'Nothing here'}</h3><p className="text-body-medium n-quiet">{p.load === 'error' ? 'It is safe. Check your connection and try again.' : empty ? 'Add money from your bank or a wallet. It shows here as soon as it arrives.' : 'Try another word or filter.'}</p>
                {p.load === 'error' ? <Button size="m" variant="outlined" tone="secondary" onPress={() => toast('Trying again')}>Try again</Button> : empty ? <Button size="m" onPress={() => app.open('n-add')}>Add money</Button> : <Button size="m" variant="outlined" tone="secondary" onPress={() => { setKind('all'); setQ(null); }}>Show everything</Button>}</div>
            ) : (
              <>
                {days.map(([d, items]) => (
                  <div key={d} className="n-day">
                    <h3 className="text-body-small n-quiet">{d}</h3>
                    <ul className="n-list">{items.map((t) => <Line key={t.id} lead={txMark(t)} title={t.short || t.name} sub={t.status === 'Completed' ? t.type || t.category : `${t.type || t.category} · ${t.status}`} value={signed(t.amount)} valueTone={t.amount > 0 ? 'in' : undefined} onPress={() => app.open('n-tx', { id: t.id })} />)}</ul>
                  </div>
                ))}
                {list.length > shown && <Button size="m" variant="outlined" tone="secondary" onPress={() => setShown(shown + 20)}>Show more</Button>}
              </>
            )}
        </section>
      </div>
      <Sheet isOpen={pick} onClose={() => setPick(false)} title="Show the balance of">
        <ul className="n-list">
          {[['all', 'All accounts', total(state)], ...state.accounts.map((a) => [a.id, a.name, a.balance])].map(([id, name, value]) => (
            <Line key={id} lead={<Avatar icon={id === 'all' ? 'wallet' : id === 'reserve' ? 'vault' : 'bank'} />} title={name} sub={id === 'all' ? `${state.accounts.length} accounts` : `••${state.accounts.find((a) => a.id === id).last4}`} value={fmt(empty ? 0 : value)} note={id === acct ? 'Showing' : undefined} onPress={() => { setAcct(id); setPick(false); }} />
          ))}
        </ul>
        <Button size="l" variant="outlined" tone="secondary" onPress={() => { setPick(false); app.open('n-move'); }}>Move between accounts</Button>
      </Sheet>
      <Sheet isOpen={menu} onClose={() => setMenu(false)} title="More">
        <ul className="n-list">
          <Line lead={<Avatar icon="transfer" />} title="Move between accounts" sub="Operating and Reserve" chevron onPress={() => { setMenu(false); app.open('n-move'); }} />
          <Line lead={<Avatar icon="receipt" />} title="Bills" sub={`${billsDue(state).length} to pay`} chevron onPress={() => { setMenu(false); app.go('#/bills'); }} />
          <Line lead={<Avatar icon="bank" />} title="Add from your bank" sub="A transfer in AED" chevron onPress={() => { setMenu(false); app.open('n-bank'); }} />
          <Line lead={<Avatar icon="chart-line-up" />} title="This month" sub="Money in, money out, where it went" chevron onPress={() => { setMenu(false); app.open('n-month'); }} />
          <Line lead={<Avatar icon="tag" />} title="Expenses" sub={`${state.expenses.length} sent in`} chevron onPress={() => { setMenu(false); app.go('#/expenses'); }} />
        </ul>
      </Sheet>
      <Sheet isOpen={filter} onClose={() => setFilter(false)} title="Show">
        <ul className="n-list">
          {KINDS.map(([id, text]) => <li key={id}><AriaButton aria-pressed={kind === id} onPress={() => { setKind(id); setShown(8); setFilter(false); }} className={cls('n-line n-choice')}><span className="n-line-text"><span className="text-body-strong-medium">{text}</span></span>{kind === id && <Icon name="check" size={20} />}</AriaButton></li>)}
        </ul>
      </Sheet>
    </div>
  );
}

export function TxSheet({ isOpen, onClose, id }) {
  const app = useApp();
  const t = app.state.transactions.find((x) => x.id === id) || app.state.transactions[0];
  const person = PEOPLE.find((x) => x.full === t.name);
  return (
    <Sheet isOpen={isOpen} onClose={onClose} title={t.type || 'Transfer'} footer={person && t.amount < 0 ? <Button size="l" onPress={() => app.open('n-pay', { mode: 'send', to: person.full })}>Send again</Button> : undefined}>
      <div className="n-hero">{txMark(t)}<Money value={t.amount} sign className="n-hero-value" /><span className="text-body-medium">{t.name}</span><span className="text-body-small n-quiet">{t.status} · {t.date}</span></div>
      <More label="Details">
        <Facts items={[['Category', t.category], t.method && ['Paid with', t.method], t.account && ['Account', t.account], t.ref && ['Reference', t.ref]]} />
        <Button size="m" variant="outlined" tone="secondary" onPress={() => { toast('We’ll look into it and write to you', 'success'); onClose(); }}>Report a problem</Button>
      </More>
    </Sheet>
  );
}

// ───────────────────────────────────────────── Send and request: who, how much, confirm

export function PayFlow({ isOpen, onClose, mode = 'send', to, amount }) {
  const app = useApp();
  const { state, dispatch } = app;
  const send = mode === 'send';
  const [step, setStep] = useState(to ? 'amount' : 'who');
  const [dir, setDir] = useState('forward');
  const [who, setWho] = useState(to || '');
  const [q, setQ] = useState('');
  const [text, setText] = useState(amount || '');
  const [note, setNote] = useState('');
  const [noting, setNoting] = useState(false);
  const [from, setFrom] = useState('operating');
  const [picking, setPicking] = useState(false);
  const [review, setReview] = useState(false);
  const [busy, setBusy] = useState(false);
  const move = (s, d = 'forward') => { setDir(d); setStep(s); };
  const acc = state.accounts.find((a) => a.id === from);
  const available = from === 'operating' ? acc.available : acc.balance;
  const value = amountOf(text);
  const over = send && value > available;
  const names = send ? PEOPLE.map((x) => x.full) : [...new Set([...state.customers.map((c) => c.name), ...state.invoices.map((i) => i.customer)])];
  const found = names.filter((n) => !q || n.toLowerCase().includes(q.toLowerCase()));
  const fresh = q.trim().length > 1 && !names.some((n) => n.toLowerCase() === q.trim().toLowerCase());
  const choose = (n) => { setWho(n); move('amount'); };
  const confirm = async () => {
    setBusy(true);
    if (send && !(await app.faceId())) { setBusy(false); return; }
    if (send) dispatch({ type: 'send', from, to: who, value, note });
    else {
      const n = Math.max(...state.invoices.map((i) => parseInt(i.id.replace(/\D/g, ''), 10) || 0)) + 1;
      dispatch({ type: 'invoice-save', invoice: { id: `INV-${String(n).padStart(4, '0')}`, customer: who, due: 'Dec 31, 2026', dueNote: 'due in 14 days', status: 'unpaid', items: [[note || 'Payment request', 1, value]], issued: 'Dec 17, 2026', reminders: true, activity: [['Sent', 'just now'], ['Created', 'just now']] } });
    }
    setBusy(false); setReview(false); move('done');
  };
  const verb = send ? 'Send' : 'Request';
  const footer = step === 'amount' ? <Button size="l" isDisabled={!value || over} onPress={() => setReview(true)}>Continue</Button>
    : step === 'done' ? <><Button size="l" onPress={onClose}>Done</Button>{!send && <Button size="l" variant="outlined" tone="secondary" onPress={() => toast('Payment link copied', 'success')}>Copy payment link</Button>}</> : undefined;
  return (
    <Flow isOpen={isOpen} onClose={onClose} onBack={step === 'amount' && !to ? () => move('who', 'back') : null} title={step === 'done' ? (send ? 'Sent' : 'Requested') : send ? 'Send money' : 'Request money'} step={step} dir={dir} footer={footer}>
      {step === 'who' && (
        <>
          <h2 className="n-title">{send ? 'Who gets it?' : 'Who pays you?'}</h2>
          <label className="n-search"><Icon name="search" size={20} /><input autoFocus aria-label={send ? 'Name or wallet address' : 'Client name'} placeholder={send ? 'Name or wallet address' : 'Client name'} value={q} onChange={(e) => setQ(e.target.value)} /></label>
          {!q && (
            <div className="n-recent" role="group" aria-label="Recent">
              {names.slice(0, 5).map((n) => <AriaButton key={n} onPress={() => choose(n)} className={cls('n-recent-item')}><Avatar name={n} size="l" /><span className="text-label-small">{n.split(' ')[0]}</span></AriaButton>)}
            </div>
          )}
          <ul className="n-list">
            {found.map((n) => <Line key={n} lead={<Avatar name={n} />} title={n} sub={send ? 'Lighthouse account' : openInvoices(state, n).length ? `${openInvoices(state, n).length} unpaid` : 'Client'} onPress={() => choose(n)} />)}
            {fresh && <Line lead={<Avatar icon="plus" />} title={send ? `Send to “${q.trim()}”` : `New client “${q.trim()}”`} sub={send ? 'A new person or wallet' : 'We add them to your clients'} onPress={() => choose(q.trim())} />}
          </ul>
        </>
      )}
      {step === 'amount' && (
        <div className="n-amount">
          <AriaButton onPress={() => (to ? null : move('who', 'back'))} isDisabled={!!to} className={cls('n-chip text-label-medium')}><Avatar name={who} size="s" />{send ? 'To' : 'From'} {who}</AriaButton>
          <Typed text={text} isInvalid={over} />
          <p className={cx('text-body-small', over ? 'n-danger' : 'n-quiet')} role={over ? 'alert' : undefined}>{over ? `You have ${fmt(available)} USDC in ${acc.name}` : send ? 'No fee · arrives in about a minute' : 'They get a payment link'}</p>
          <div className="n-amount-row">
            {send && <AriaButton onPress={() => setPicking(true)} className={cls('n-chip text-label-medium')}>From {acc.name}<Icon name="chevron-down" size={16} /></AriaButton>}
            {noting ? <input className="n-note text-body-medium" autoFocus aria-label={send ? 'Note' : 'What is it for'} placeholder={send ? 'Note' : 'What is it for?'} value={note} onChange={(e) => setNote(e.target.value)} />
              : <AriaButton onPress={() => setNoting(true)} className={cls('n-chip text-label-medium')}><Icon name="edit" size={16} />{send ? 'Add a note' : 'Say what for'}</AriaButton>}
          </div>
          <Keypad value={text} onChange={setText} />
        </div>
      )}
      {step === 'done' && <Result title={`${fmt(value)} USDC ${send ? 'sent' : 'requested'}`}><p className="text-body-large">{send ? `${who} gets it in about a minute.` : `${who} got your request. We tell you when it is paid.`}</p></Result>}
      <Sheet isOpen={picking} onClose={() => setPicking(false)} title="Send from">
        <ul className="n-list">{state.accounts.map((a) => <Line key={a.id} lead={<Avatar icon={a.id === 'reserve' ? 'vault' : 'bank'} />} title={a.name} sub={`••${a.last4}`} value={fmt(a.id === 'operating' ? a.available : a.balance)} note={a.id === from ? 'Chosen' : undefined} onPress={() => { setFrom(a.id); setPicking(false); }} />)}</ul>
      </Sheet>
      <Sheet isOpen={review} onClose={() => setReview(false)} title={send ? 'Check and send' : 'Check and request'} footer={<Button size="l" isPending={busy} onPress={confirm}>{verb} {fmt(value)} USDC</Button>}>
        <div className="n-hero"><Avatar name={who} size="l" /><Money value={value} className="n-hero-value" /><span className="text-body-medium">{send ? 'to' : 'from'} {who}</span></div>
        <Facts items={send ? [['From', `${acc.name} ••${acc.last4}`], ['Arrives', 'In about a minute'], ['Fee', 'No fee'], note && ['Note', note]] : [['For', note || 'Payment request'], ['Due', 'In 14 days'], ['They pay', 'By payment link']]} />
      </Sheet>
    </Flow>
  );
}

export function AddSheet({ isOpen, onClose, step: step0 }) {
  const app = useApp();
  const [step, setStep] = useState(step0 || 'how');
  const copy = (what) => toast(`${what} copied`, 'success');
  const field = (k, v) => <div key={k}><dt className="text-body-medium">{k}</dt><dd className="text-body-strong-medium num">{v}<IconBtn icon="copy" label={`Copy ${k.toLowerCase()}`} size={16} className="n-round" onPress={() => copy(k)} /></dd></div>;
  return (
    <Sheet isOpen={isOpen} onClose={onClose} title={step === 'how' ? 'Add money' : 'From a wallet'}>
      {step === 'how' && (
        <ul className="n-list">
          <Line lead={<Avatar icon="bank" />} title="From your bank" sub={bank.pending ? 'One is on its way. See where it is' : 'A transfer, 1 to 2 working days'} chevron onPress={() => app.open('n-bank')} />
          <Line lead={<Avatar icon="wallet" />} title="From a wallet" sub="USDC, in a few minutes" chevron onPress={() => setStep('wallet')} />
        </ul>
      )}
      {step === 'wallet' && <><p className="text-body-medium n-quiet">Send only USDC to this address. Other coins can’t be brought back.</p><dl className="n-facts">{field('Address', '0x71C4…a94f')}</dl></>}
    </Sheet>
  );
}

export function MoveSheet({ isOpen, onClose }) {
  const app = useApp();
  const { state, dispatch } = app;
  const [from, setFrom] = useState('operating');
  const [text, setText] = useState('');
  const to = from === 'operating' ? 'reserve' : 'operating';
  const acc = (id) => state.accounts.find((a) => a.id === id);
  const available = from === 'operating' ? acc(from).available : acc(from).balance;
  const value = amountOf(text);
  const over = value > available;
  const go = () => { dispatch({ type: 'transfer', from, to, value }); toast(`${fmt(value)} USDC moved to ${acc(to).name}`, 'success'); onClose(); };
  return (
    <Sheet isOpen={isOpen} onClose={onClose} title="Move between accounts" tall footer={<Button size="l" isDisabled={!value || over} onPress={go}>Move{value ? ` ${fmt(value)} USDC` : ''}</Button>}>
      <div className="n-amount">
        <AriaButton onPress={() => setFrom(to)} aria-label={`From ${acc(from).name} to ${acc(to).name}. Swap`} className={cls('n-chip text-label-medium')}>{acc(from).name}<Icon name="arrow-right" size={16} />{acc(to).name}<Icon name="switch-horizontal" size={16} /></AriaButton>
        <Typed text={text} isInvalid={over} />
        <p className={cx('text-body-small', over ? 'n-danger' : 'n-quiet')} role={over ? 'alert' : undefined}>{over ? `You have ${fmt(available)} USDC in ${acc(from).name}` : `${fmt(available)} USDC in ${acc(from).name}`}</p>
        <Keypad value={text} onChange={setText} />
      </div>
    </Sheet>
  );
}

// ───────────────────────────────────────────── What needs the owner: tasks and bills

export function NeedsSheet({ isOpen, onClose }) {
  const app = useApp();
  const { state } = app;
  const tasks = state.tasks.filter((t) => t.status === 'To do');
  const late = billsDue(state).filter((b) => b.tone === 'red');
  return (
    <Sheet isOpen={isOpen} onClose={onClose} title="Needs you" tall>
      {!tasks.length && !late.length && <div className="n-empty"><Avatar icon="check" size="l" /><h3 className="text-body-strong-large">All done</h3><p className="text-body-medium n-quiet">Nothing needs you right now.</p></div>}
      {tasks.length > 0 && <ul className="n-list">{tasks.slice(0, 3).map((t) => <Line key={t.id} lead={<Avatar icon={t.icon || 'file'} />} title={t.title} sub={t.meta} chevron onPress={() => app.open('n-task', { id: t.id })} />)}</ul>}
      {tasks.length > 3 && <More label={`${tasks.length - 3} more tasks`}><ul className="n-list">{tasks.slice(3).map((t) => <Line key={t.id} lead={<Avatar icon={t.icon || 'file'} />} title={t.title} sub={t.meta} chevron onPress={() => app.open('n-task', { id: t.id })} />)}</ul></More>}
      {late.length > 0 && <More label={`${late.length} bills are late`} open={!tasks.length}><ul className="n-list">{late.map((b) => <Line key={b.id} lead={<Avatar name={b.vendor} />} title={b.vendor} sub={b.status} value={fmt(b.amount)} onPress={() => app.open('n-bill', { id: b.id })} />)}</ul></More>}
    </Sheet>
  );
}

export function TaskSheet({ isOpen, onClose, id }) {
  const app = useApp();
  const t = app.state.tasks.find((x) => x.id === id) || app.state.tasks[0];
  if (!t) return null;
  const done = () => { app.dispatch({ type: 'task-move', id: t.id, meta: 'In review. We reply by Sep 14, 2026' }); toast(t.action === 'upload' ? 'Document sent' : 'Sent for review', 'success'); onClose(); };
  return (
    <Sheet isOpen={isOpen} onClose={onClose} title={t.type || 'Task'} footer={t.status === 'To do' ? <Button size="l" onPress={done}>{t.action === 'upload' ? 'Upload document' : 'Start'}</Button> : undefined}>
      <div className="n-hero"><Avatar icon={t.icon || 'file'} size="l" /><h3 className="n-h2">{t.title}</h3><span className="text-body-medium n-quiet">{t.meta}</span></div>
      <p className="text-body-medium n-quiet n-center">It takes about 2 minutes. Your account works as usual in the meantime.</p>
    </Sheet>
  );
}

export function BillSheet({ isOpen, onClose, id }) {
  const app = useApp();
  const b = app.state.bills.find((x) => x.id === id) || app.state.bills[0];
  const [busy, setBusy] = useState(false);
  const open = b.group === 'inbox';
  const pay = async () => { setBusy(true); const ok = await app.faceId(); setBusy(false); if (!ok) return; app.dispatch({ type: 'bill-pay', id: b.id }); toast(`${b.vendor} paid`, 'success'); onClose(); };
  return (
    <Sheet isOpen={isOpen} onClose={onClose} title="Bill" footer={open ? <><Button size="l" isPending={busy} onPress={pay}>Pay {fmt(b.amount)} USDC</Button><Button size="l" variant="outlined" tone="secondary" onPress={() => { app.dispatch({ type: 'bill-schedule', id: b.id }); toast('It pays itself on the due date', 'success'); onClose(); }}>Pay on the due date</Button></> : undefined}>
      <div className="n-hero"><Avatar name={b.vendor} size="l" /><Money value={b.amount} className="n-hero-value" /><span className="text-body-medium">{b.vendor}</span><span className={cx('text-body-small', b.tone === 'red' ? 'n-danger' : 'n-quiet')}>{b.status} · due {b.due}</span></div>
      <More label="Details"><Facts items={[['Invoice', b.invoice], ['Due', b.due], ['Pay from', 'Operating ••4417'], ['Fee', 'No fee']]} /></More>
    </Sheet>
  );
}

export function NBills() {
  const app = useApp();
  const { state } = app;
  const due = billsDue(state);
  const late = due.filter((b) => b.tone === 'red');
  const soon = due.filter((b) => b.tone !== 'red');
  const rest = state.bills.filter((b) => b.group === 'paid' || b.group === 'scheduled');
  const row = (b) => <Line key={b.id} lead={<Avatar name={b.vendor} />} title={b.vendor} sub={b.group === 'paid' ? `Paid ${b.paidOn || b.due}` : b.status} value={fmt(b.amount)} noteTone="danger" onPress={() => app.open('n-bill', { id: b.id })} />;
  return (
    <Page title="Bills" back sub={<p className="text-body-medium n-quiet"><span className="num">{fmt(due.reduce((s, b) => s + b.amount, 0))}</span> USDC to pay in {due.length} bills</p>}>
      {!due.length && <div className="n-empty"><Avatar icon="check" size="l" /><h3 className="text-body-strong-large">Nothing to pay</h3><p className="text-body-medium n-quiet">New bills show here.</p></div>}
      {late.length > 0 && <section className="n-day"><h2 className="text-body-small n-danger">Late</h2><ul className="n-list">{late.map(row)}</ul></section>}
      {soon.length > 0 && <section className="n-day"><h2 className="text-body-small n-quiet">Coming up</h2><ul className="n-list">{soon.map(row)}</ul></section>}
      {rest.length > 0 && <More label={`Paid and on auto-pay (${rest.length})`}><ul className="n-list">{rest.map(row)}</ul></More>}
    </Page>
  );
}

// ───────────────────────────────────────────── Cards

export function NCards() {
  const app = useApp();
  const { state, dispatch } = app;
  const cards = state.cards.filter((c) => c.listed !== false && c.status !== 'Cancelled').slice(0, 5);
  const [at, setAt] = useState(Math.max(0, cards.findIndex((c) => c.id === (app.preset.card || 'c3'))));
  const [menu, setMenu] = useState(app.preset.sheet === 'more');
  const [details, setDetails] = useState(app.preset.sheet === 'details');
  const rail = useRef(null);
  const card = cards[at] || cards[0];
  useEffect(() => { const el = rail.current; if (el && el.children[at]) el.scrollTo({ left: el.children[at].offsetLeft - el.children[0].offsetLeft }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (cards[0]?.isNew) { setAt(0); rail.current?.scrollTo({ left: 0 }); } }, [cards[0]?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const onScroll = (e) => { const el = e.currentTarget; const w = el.children[0].offsetWidth + 12; const i = Math.round(el.scrollLeft / w); if (i !== at && cards[i]) setAt(i); };
  const freeze = () => { dispatch({ type: 'toggle-freeze', id: card.id }); toast(card.frozen ? `${card.name} works again` : `${card.name} is frozen`, 'success'); };
  const show = async () => { if (await app.faceId()) setDetails(true); };
  const tx = state.cardTransactions;
  const txRow = (t) => <Line key={t.id} lead={<Avatar name={t.merchant} />} title={t.merchant} sub={t.status === 'Completed' || !t.status ? t.date : `${t.status} · ${t.date}`} value={signed(t.amount)} valueTone={t.status === 'Declined' ? 'off' : undefined} />;
  if (!card) return <Page title="Cards"><div className="n-empty"><Avatar icon="credit-card" size="l" /><h3 className="text-body-strong-large">No cards yet</h3></div></Page>;
  return (
    <Page title="Cards" actions={<IconBtn icon="plus" label="New card" className="n-round" onPress={() => app.open('n-card-new')} />}>
      <div className="n-rail" ref={rail} onScroll={onScroll} role="group" aria-label="Your cards" tabIndex={0}>
        {cards.map((c, i) => <div key={c.id} className={cx('n-rail-item', i === at && 'is-current')}><PaymentCard name={c.name} last4={c.last4} design={c.design} format={c.type} frozen={c.frozen} /></div>)}
      </div>
      <div className="n-dots" aria-hidden="true">{cards.map((c, i) => <span key={c.id} className={i === at ? 'is-on' : undefined} />)}</div>
      <section className="n-balance n-balance--card" aria-label={card.name}>
        <span className="text-body-medium n-quiet">{card.name} · left to spend</span>
        <h2 className="n-balance-value"><Money value={card.balance} /></h2>
        <div className="n-meter" role="img" aria-label={`${fmt(card.spent)} of ${fmt(card.limit)} spent`}><span style={{ width: `${Math.min(100, (card.spent / card.limit) * 100)}%` }} /></div>
        <span className="text-body-small n-quiet"><span className="num">{fmt(card.spent)}</span> of <span className="num">{fmt(card.limit)}</span> spent this month</span>
      </section>
      <div className="n-acts n-acts--3">
        <Act icon="lock" label={card.frozen ? 'Unfreeze' : 'Freeze'} primary={card.frozen} onPress={freeze} />
        <Act icon="id-card" label="Details" isDisabled={card.frozen} onPress={show} />
        <Act icon="more" label="More" onPress={() => setMenu(true)} />
      </div>
      <section className="n-section" aria-label="Latest on this card">
        <div className="n-section-head"><h2 className="n-h2">Latest</h2></div>
        <ul className="n-list">{tx.slice(0, 3).map(txRow)}</ul>
        {tx.length > 3 && <More label={`Earlier (${tx.length - 3})`}><ul className="n-list">{tx.slice(3).map(txRow)}</ul></More>}
      </section>
      <Sheet isOpen={menu} onClose={() => setMenu(false)} title={card.name}>
        <Facts items={[['Spends from', card.account], ['Kind', `${card.type} card`]]} />
        <ul className="n-list">
          <Line lead={<Avatar icon="gauge" />} title="Monthly limit" sub={`${fmt(card.limit)} USDC`} chevron onPress={() => { setMenu(false); app.open('n-card-limit', { id: card.id }); }} />
          <Line lead={<Avatar icon="wallet" />} title="Add to Apple Wallet" chevron onPress={() => { setMenu(false); toast('Added to Apple Wallet', 'success'); }} />
          <Line lead={<Avatar icon="alert-triangle" />} title="Lost or stolen" sub="We freeze it and send a new one" chevron onPress={() => { setMenu(false); if (!card.frozen) dispatch({ type: 'toggle-freeze', id: card.id }); toast('Card frozen. A new one is on its way', 'success'); }} />
        </ul>
      </Sheet>
      <Sheet isOpen={details} onClose={() => setDetails(false)} title="Card details">
        <p className="text-body-small n-quiet">Hidden again when you close this.</p>
        <Facts items={[['Number', `4929 1182 0041 ${card.last4}`], ['Expires', '10/27'], ['Security code', '•••'], ['Name', 'Dawid Nowak']]} />
        <Button size="l" variant="outlined" tone="secondary" onPress={() => toast('Number copied', 'success')}>Copy number</Button>
      </Sheet>
    </Page>
  );
}

// ───────────────────────────────────────────── Get paid: clients and invoices

export const clientsOf = (state) => {
  const names = [...new Set([...state.customers.map((c) => c.name), ...state.invoices.map((i) => i.customer)])];
  return names.map((name) => {
    const open = openInvoices(state, name);
    return { name, info: state.customers.find((c) => c.name === name), open, owed: open.reduce((s, i) => s + invTotal(i), 0), late: open.filter((i) => i.status === 'overdue').length };
  }).sort((a, b) => b.late - a.late || b.owed - a.owed);
};
const invRow = (app, i, withName = true) => <Line key={i.id} lead={withName ? <Avatar name={i.customer} /> : <Avatar icon="file" />} title={withName ? i.customer : i.id} sub={i.status === 'paid' ? `Paid · ${i.id}` : i.status === 'draft' ? `Draft · ${i.id}` : `Due ${i.due}`} value={fmt(invTotal(i))} note={i.status === 'overdue' ? 'Late' : undefined} noteTone="danger" onPress={() => app.open('n-invoice', { id: i.id })} />;

export function NClients() {
  const app = useApp();
  const { state } = app;
  const [view, setView] = useState(app.preset.view || 'clients');
  const [q, setQ] = useState(null);
  const open = openInvoices(state);
  const late = open.filter((i) => i.status === 'overdue');
  const clients = clientsOf(state).filter((c) => !q || c.name.toLowerCase().includes(q.toLowerCase()));
  const rest = state.invoices.filter((i) => i.status === 'paid' || i.status === 'draft');
  return (
    <Page title="Get paid" back={app.chat} actions={<><IconBtn icon="plus" label="New invoice" className="n-round" onPress={() => app.open('n-invoice-new')} /><IconBtn icon={q === null ? 'search' : 'close'} label={q === null ? 'Search clients' : 'Close search'} className="n-round" onPress={() => { setQ(q === null ? '' : null); setView('clients'); }} /></>}>
      {q !== null ? <label className="n-search"><Icon name="search" size={20} /><input autoFocus aria-label="Search clients" placeholder="Client name" value={q} onChange={(e) => setQ(e.target.value)} /></label> : (
        <>
          <section className="n-balance n-balance--left" aria-label="Owed to you">
            <span className="text-body-medium n-quiet">Owed to you · USDC</span>
            <h2 className="n-balance-value"><Money value={open.reduce((s, i) => s + invTotal(i), 0)} /></h2>
            <span className={cx('text-body-small', late.length ? 'n-danger' : 'n-quiet')}>{late.length ? `${late.length} of ${open.length} invoices are late` : `${open.length} invoices on their way`}</span>
          </section>
          <Button size="l" onPress={() => app.open('n-pay', { mode: 'request' })}>Request money</Button>
          <Switcher label="Show" items={[['clients', 'Clients'], ['invoices', 'Invoices']]} value={view} onChange={setView} />
        </>
      )}
      {view === 'clients' ? (clients.length ? (
        <ul className="n-list">{clients.map((c) => <Line key={c.name} lead={<Avatar name={c.name} />} title={c.name} sub={c.open.length ? `${c.open.length} unpaid` : 'All paid'} value={c.owed ? fmt(c.owed) : undefined} note={c.late ? 'Late' : undefined} noteTone="danger" onPress={() => (app.chat ? app.go(`#/biz/${encodeURIComponent(c.name)}`) : app.open('n-client', { name: c.name }))} />)}</ul>
      ) : <div className="n-empty"><Avatar icon="search" size="l" /><h3 className="text-body-strong-large">No client by that name</h3><Button size="m" variant="outlined" tone="secondary" onPress={() => app.open('n-pay', { mode: 'request', to: q.trim() })}>Request from “{(q || '').trim()}”</Button></div>) : (
        <>
          <ul className="n-list">{[...late, ...open.filter((i) => i.status !== 'overdue')].map((i) => invRow(app, i))}</ul>
          {rest.length > 0 && <More label={`Paid and drafts (${rest.length})`}><ul className="n-list">{rest.map((i) => invRow(app, i))}</ul></More>}
        </>
      )}
    </Page>
  );
}

export function ClientSheet({ isOpen, onClose, name }) {
  const app = useApp();
  const { state } = app;
  const c = clientsOf(state).find((x) => x.name === name) || clientsOf(state)[0];
  const past = state.invoices.filter((i) => i.customer === c.name && i.status === 'paid');
  return (
    <Sheet isOpen={isOpen} onClose={onClose} title="Client" tall footer={<><Button size="l" onPress={() => app.open('n-pay', { mode: 'request', to: c.name })}>Request money</Button>{c.open.length > 0 && <Button size="l" variant="outlined" tone="secondary" onPress={() => { toast(`Reminder sent to ${c.name}`, 'success'); onClose(); }}>Send a reminder</Button>}</>}>
      <div className="n-hero"><Avatar name={c.name} size="xl" /><h3 className="n-h2">{c.name}</h3><span className={cx('text-body-medium', c.late ? 'n-danger' : 'n-quiet')}>{c.owed ? <><span className="num">{fmt(c.owed)}</span> USDC owed{c.late ? `, ${c.late} late` : ''}</> : 'Nothing owed'}</span></div>
      {c.open.length > 0 && <ul className="n-list">{c.open.map((i) => invRow(app, i, false))}</ul>}
      {past.length > 0 && <More label={`Paid (${past.length})`}><ul className="n-list">{past.map((i) => invRow(app, i, false))}</ul></More>}
      {c.info && <More label="Contact"><Facts items={[['Email', c.info.email], ['Place', c.info.place]]} /></More>}
    </Sheet>
  );
}

export function InvoiceSheet({ isOpen, onClose, id }) {
  const app = useApp();
  const i = app.state.invoices.find((x) => x.id === id) || app.state.invoices[0];
  const open = i.status === 'unpaid' || i.status === 'overdue';
  const paid = () => { app.dispatch({ type: 'invoice-update', id: i.id, patch: { status: 'paid' }, log: ['Marked as paid', 'just now'] }); toast(`${i.id} marked as paid`, 'success'); onClose(); };
  return (
    <Sheet isOpen={isOpen} onClose={onClose} title={i.id} footer={open ? <><Button size="l" onPress={() => { toast(`Reminder sent to ${i.customer}`, 'success'); onClose(); }}>Send a reminder</Button><Button size="l" variant="outlined" tone="secondary" onPress={paid}>Mark as paid</Button></> : undefined}>
      <div className="n-hero"><Avatar name={i.customer} size="l" /><Money value={invTotal(i)} className="n-hero-value" /><span className="text-body-medium">{i.customer}</span>
        <span className={cx('text-body-small', i.status === 'overdue' ? 'n-danger' : 'n-quiet')}>{i.status === 'paid' ? 'Paid' : i.status === 'draft' ? 'Draft, not sent' : `${i.status === 'overdue' ? 'Late' : 'Waiting'} · due ${i.due}`}</span></div>
      <More label="Details">
        <Facts items={[...i.items.map(([n, qn, pr]) => [qn > 1 ? `${n} × ${qn}` : n, fmt(qn * pr)]), ['Sent', i.issued]]} />
        <Button size="m" variant="outlined" tone="secondary" onPress={() => toast('Payment link copied', 'success')}>Copy payment link</Button>
      </More>
    </Sheet>
  );
}

// ───────────────────────────────────────────── Profile, the lock, the tab bar

export function ProfileSheet({ isOpen, onClose }) {
  const app = useApp();
  const { state } = app;
  const name = `${state.settings.first} ${state.settings.last}`;
  return (
    <Sheet isOpen={isOpen} onClose={onClose} title="You" tall>
      <div className="n-hero"><Avatar name={name} size="xl" /><h3 className="n-h2">{name}</h3><span className="text-body-medium n-quiet">Firefly LLC · {state.settings.email}</span></div>
      <Switcher label="Appearance" items={[['system', 'Auto'], ['light', 'Light'], ['dark', 'Dark']]} value={app.theme} onChange={app.setTheme} />
      <AccentPicker />
      {!app.chat && <>
      <ul className="n-list">
        <Line lead={<Avatar icon="check-circle" />} title="Needs you" sub={`${state.tasks.filter((t) => t.status === 'To do').length} tasks`} chevron onPress={() => app.open('n-needs')} />
        <Line lead={<Avatar icon="receipt" />} title="Bills" sub={`${billsDue(state).length} to pay`} chevron onPress={() => { onClose(); app.go('#/bills'); }} />
        <Line lead={<Avatar icon="bank" />} title="Add from your bank" chevron onPress={() => app.open('n-bank')} />
      </ul>
      </>}
      <ul className="n-list">
        <Line lead={<Avatar icon="user" />} title="Your details" chevron onPress={() => app.open('n-details')} />
        <Line lead={<Avatar icon="shield" />} title="Security" sub="Face ID is on" chevron onPress={() => app.open('n-security')} />
        <Line lead={<Avatar icon="bell" />} title="Notifications" chevron onPress={() => app.open('n-notify')} />
        <Line lead={<Avatar icon="info" />} title="Help" chevron onPress={() => app.open('n-help')} />
      </ul>
      <Button size="l" variant="outlined" tone="secondary" onPress={() => { onClose(); app.go('#/lock'); }}>Log out</Button>
    </Sheet>
  );
}

export function NLock() {
  const app = useApp();
  const [busy, setBusy] = useState(false);
  const name = `${app.state.settings.first} ${app.state.settings.last}`;
  const signIn = async () => { setBusy(true); const ok = await app.faceId({ fail: app.preset.fail }); setBusy(false); if (ok) app.go('#/home'); };
  return (
    <div className="m-screen n-page n-lock">
      <div className="n-lock-mark"><Jewel size={32} /></div>
      <div className="n-hero"><Avatar name={name} size="xl" /><h1 className="n-title">Hi, {app.state.settings.first}{say('', ' 👋')}</h1><span className="text-body-medium n-quiet">{say('Your money is where you left it.', 'Your money missed you.')}</span></div>
      <div className="n-lock-foot"><Button size="l" isPending={busy} onPress={signIn}>Sign in with Face ID</Button><Button size="l" variant="outlined" tone="secondary" onPress={() => app.go('#/signin')}>Use a code from your email</Button><AriaButton onPress={() => app.go('#/start')} className={cls('n-textbtn text-body-strong-medium')}>Not you?</AriaButton></div>
    </div>
  );
}

const TABS_NEXT = [['home', 'Home', 'home'], ['cards', 'Cards', 'credit-card'], ['clients', 'Get paid', 'users']];

/** The tab bar: a floating glass pill. The thumb springs to the chosen tab and its icon pops, as on iOS. */
export function NTabBar({ current, onSend, tabs = TABS_NEXT, toTop }) {
  // toTop (/ios-13/): the chosen tab, tapped again, scrolls its screen back to the top, as on iOS.
  const top = (id) => { if (!toTop || id !== current) return; const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches; document.getElementById('main')?.scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' }); };
  const TABS = tabs;
  const at = TABS.findIndex(([id]) => id === current);
  return (
    <div className="m-tabbar n-tabbar">
      <nav className="n-tabs effect-elevation-floating" aria-label="Main" style={{ '--n-count': TABS.length, '--n-at': Math.max(0, at) }}>
        <span className={cx('n-tabs-thumb', at < 0 && 'is-off')} aria-hidden="true" />
        {TABS.map(([id, label, icon]) => (
          <AriaLink key={id} href={`#/${id}`} onPress={() => top(id)} aria-current={current === id ? 'page' : undefined} className={(s) => cx('n-tab text-caption-strong-xsmall', focusRing(s))}>
            <Icon name={icon} size={24} bold={current === id} /><span>{label}</span>
          </AriaLink>
        ))}
      </nav>
      {onSend && <AriaButton aria-label="Send money" onPress={onSend} className={cls('n-send effect-elevation-floating')}><Icon name="arrow-up-right" size={24} /></AriaButton>}
    </div>
  );
}

export const NEXT_OVERLAYS = { 'n-pay': PayFlow, 'n-add': AddSheet, 'n-move': MoveSheet, 'n-tx': TxSheet, 'n-needs': NeedsSheet, 'n-task': TaskSheet, 'n-bill': BillSheet, 'n-client': ClientSheet, 'n-invoice': InvoiceSheet, 'n-profile': ProfileSheet };
