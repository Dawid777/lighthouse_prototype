import React, { useState } from 'react';
import { Button as AriaButton } from 'react-aria-components';
import { Button, cx } from '../serenity/Button.jsx';
import { TextField } from '../serenity/Fields.jsx';
import { EmptyState } from '../serenity/Content.jsx';
import { PaymentCard, CardThumb, Switch } from '../serenity/Data.jsx';
import { toast } from '../serenity/Overlays.jsx';
import { CARD_DESIGNS } from '../seed.js';
import { fmt, signed } from '../format.js';
import {
  useApp, Screen, Sheet, Flow, Row, Group, Quick, Chips, Search, Money, Facts, Circle, IconBtn, Option, Result, Status, focusRing, Skeleton,
} from './kit.jsx';

const listed = (state) => state.cards.filter((c) => c.listed !== false);
const CATEGORIES = [['travel', 'Travel'], ['restaurants', 'Restaurants'], ['software', 'Software and subscriptions'], ['gambling', 'Gambling'], ['cash', 'Cash withdrawals']];
const DEFAULT_ON = { travel: true, restaurants: true, software: true, gambling: false, cash: false };
const usedTone = (c) => (c.spent >= c.limit ? 'red' : c.spent / c.limit >= 0.75 ? 'amber' : undefined);
const unavailable = (c) => c.status === 'Suspended';

function Meter({ value, max, tone, left, right }) {
  return (
    <div className="m-meter">
      <div className="m-meter-track" role="meter" aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} aria-label="Spent of the monthly limit"><span className={cx('m-meter-fill', tone && `is-${tone}`)} style={{ width: `${Math.min(100, Math.round((value / max) * 100))}%` }} /></div>
      <div className="m-meter-legend text-body-small"><span className="num">{left}</span><span>{right}</span></div>
    </div>
  );
}

// ---------- Cards: one card at a time, the others one tap away ----------
export function Cards({ id }) {
  const app = useApp();
  const { state, dispatch } = app;
  const p = app.preset;
  const cards = listed(state);
  const [picked, setPicked] = useState(id || p.card || 'c3');
  const [all, setAll] = useState(false);
  const [more, setMore] = useState(!!p.more);
  const card = state.cards.find((c) => c.id === (id || picked)) || state.cards.find((c) => c.id.startsWith(id || picked)) || cards[0];
  const actions = <><IconBtn icon="search" label="All cards" onPress={() => app.go('#/cards/all')} /><IconBtn icon="plus" label="New card" onPress={() => app.open('card-new')} /></>;
  if (p.load === 'loading') return <Screen title="Cards" actions={actions}><Skeleton rows={6} /></Screen>;
  if (p.load === 'error') return <Screen title="Cards" actions={actions}><EmptyState size="m" icon="cloud-off" title="We couldn’t load your cards" description="Your cards still work. Try again in a moment." action={<Button size="m" variant="outlined" tone="secondary" onPress={() => toast('Trying again')}>Try again</Button>} /></Screen>;
  if (p.load === 'empty' || !card) {
    return <Screen title="Cards" actions={actions}><EmptyState size="m" icon="credit-card" title="No cards yet" description="Make a virtual card in a moment. It spends from your Lighthouse balance."
      action={<Button size="m" variant="solid" tone="primary" onPress={() => app.open('card-new')}>New card</Button>} /></Screen>;
  }
  const off = unavailable(card);
  const tx = state.cardTransactions;
  const approval = state.approval && state.approval.card === card.id ? state.approval : null;
  const showDetails = async () => { if (await app.faceId()) app.open('card-details', { id: card.id }); };
  const share = [['Software and subscriptions', 0.62], ['Travel', 0.21], ['Restaurants', 0.17]];
  return (
    <Screen title={id ? `${card.name}` : 'Cards'} sub={id ? `${card.type} card ••${card.last4}` : undefined} back={!!id} actions={actions}>
      {!id && (
        <div className="m-chips" role="group" aria-label="Your cards">
          {cards.slice(0, 6).map((c) => (
            <AriaButton key={c.id} aria-pressed={c.id === card.id} className={(s) => cx('m-pillbtn text-label-medium motion-feedback-press', focusRing(s), c.id === card.id && 'm-chip is-selected')} onPress={() => setPicked(c.id)}>
              <CardThumb design={c.design} frozen={c.frozen} />{c.name}
            </AriaButton>
          ))}
          <AriaButton className={(s) => cx('m-pillbtn is-bare text-label-medium motion-feedback-press', focusRing(s))} onPress={() => app.go('#/cards/all')}>All {cards.length}</AriaButton>
        </div>
      )}
      <div className="d-cols d-cols--even">
      <div className="d-main">
      <PaymentCard name={card.name} last4={card.last4} design={card.design} format={card.type} frozen={card.frozen} status={off ? 'Unavailable' : undefined} />
      {approval && (
        <section className="m-ask" aria-label="Approve a payment">
          <div className="m-ask-top"><Circle icon="lock" tone="amber" /><div className="m-ask-text"><h2 className="text-body-strong-medium">Approve {approval.merchant}?</h2><p className="text-body-small m-secondary"><span className="num">{fmt(approval.amount)}</span> USDC, online payment</p></div></div>
          <div className="m-ask-actions"><Button size="m" onPress={() => app.open('card-approve', { id: card.id })}>Review</Button></div>
        </section>
      )}
      {off ? (
        <section className="m-ask" aria-label="Card unavailable">
          <div className="m-ask-text"><h2 className="text-body-strong-medium">This card is unavailable</h2><p className="text-body-medium m-secondary">It can’t be used for payments right now. Contact us and we’ll help.</p></div>
          <div className="m-ask-actions"><Button size="m" variant="outlined" tone="secondary" onPress={() => app.open('help-message')}>Contact support</Button></div>
        </section>
      ) : (
        <>
          <div className="m-hero">
            <span className="text-body-medium m-hero-label">Left to spend · USDC</span>
            <Money value={card.balance} className="text-display-small" />
            {card.reserved && <span className="text-body-small m-secondary"><span className="num">{fmt(card.reserved.amount)}</span> held for {card.reserved.merchant}</span>}
          </div>
          <Meter value={card.spent} max={card.limit} tone={usedTone(card)} left={`${fmt(card.spent)} of ${fmt(card.limit)} spent`} right="Resets Nov 1, 2026" />
        </>
      )}
      <div className="m-quicks">
        <Quick icon="lock" label={card.frozen ? 'Unfreeze' : 'Freeze'} primary={card.frozen} isDisabled={off} onPress={() => (card.frozen ? (dispatch({ type: 'toggle-freeze', id: card.id }), toast(`${card.name} works again`, 'success')) : app.open('card-freeze', { id: card.id }))} />
        <Quick icon="id-card" label="Details" isDisabled={off || card.frozen} onPress={showDetails} />
        <Quick icon="settings" label="Settings" isDisabled={off} onPress={() => app.go(`#/cards/${card.id}/settings`)} />
        <Quick icon="more" label="More" onPress={() => setMore(true)} />
      </div>
      {card.frozen && <p className="text-body-medium m-secondary">Frozen {card.frozenAt ? `since ${card.frozenAt}` : ''}. Nothing can be paid with this card until you unfreeze it.</p>}
      <Facts items={[['Spends from', card.account], ['Created', card.created], card.replaces && ['Replaces', `Card ••${card.replaces}`], card.inWallet && ['Apple Wallet', 'Added']]} />
      </div>
      <div className="d-rail">
      <Group title="Latest on this card" link={all ? undefined : `All ${tx.length}`} onLink={() => setAll(true)}>
        {(all ? tx : tx.slice(0, 4)).map((t) => (
          <Row key={t.id} leading={<Circle icon={t.amount > 0 ? 'arrow-down-left' : 'credit-card'} tone={t.amount > 0 ? 'green' : undefined} />} title={t.merchant} sub={`${t.type} · ${t.date}`}
            value={t.amount > 0 ? signed(t.amount) : `−${fmt(t.amount)}`} valueTone={t.status === 'Declined' ? 'off' : t.amount > 0 ? 'in' : undefined}
            note={t.status === 'Paid' ? undefined : t.status === 'Receipt missing' ? 'No receipt' : t.status} noteTone={t.status === 'Declined' ? 'red' : 'amber'}
            onPress={() => app.open('cardtx', { id: t.id, card: card.id })} />
        ))}
      </Group>
      {!off && card.spent > 0 && (
        <Group title="Where it went this month" plain>
          <div className="m-bars">
            {share.map(([name, part]) => (
              <div className="m-bar-row" key={name}>
                <div className="m-bar-row-top"><span className="text-body-medium">{name}</span><span className="text-body-strong-medium num">{fmt(card.spent * part)}</span></div>
                <div className="m-meter-track"><span className="m-meter-fill" style={{ width: `${Math.round(part * 100)}%` }} /></div>
              </div>
            ))}
          </div>
        </Group>
      )}
      </div>
      </div>
      <Sheet isOpen={more} onClose={() => setMore(false)} title={`${card.name} ••${card.last4}`}>
        <ul className="m-list">
          {!card.inWallet && !off && <Row leading={<Circle icon="wallet" />} title="Add to Apple Wallet" sub="Pay with your iPhone" chevron onPress={() => { dispatch({ type: 'card-wallet', id: card.id }); setMore(false); toast('Added to Apple Wallet', 'success'); }} />}
          <Row leading={<Circle icon="copy" />} title="Copy billing address" sub="12 Marina Boulevard, Singapore 018982" onPress={() => { setMore(false); toast('Billing address copied', 'success'); }} />
          <Row leading={<Circle icon="file" />} title="See all payments in Activity" chevron onPress={() => { setMore(false); app.go('#/activity'); }} />
          <Row leading={<Circle icon="alert-triangle" tone="red" />} title="Report lost or stolen" sub="Blocks this card and sends a new one" chevron onPress={() => { setMore(false); app.open('card-report', { id: card.id }); }} />
        </ul>
      </Sheet>
    </Screen>
  );
}

// ---------- All cards ----------
const VIEWS = [{ id: 'all', label: 'All' }, { id: 'Physical', label: 'Physical' }, { id: 'Virtual', label: 'Virtual' }, { id: 'off', label: 'Frozen or unavailable' }];
export function AllCards() {
  const app = useApp();
  const [q, setQ] = useState(app.preset.q || '');
  const [view, setView] = useState(app.preset.view || 'all');
  const cards = listed(app.state).filter((c) => (view === 'all' || (view === 'off' ? c.frozen || unavailable(c) : c.type === view)) && (!q || `${c.name} ${c.last4}`.toLowerCase().includes(q.toLowerCase())));
  return (
    <Screen title="All cards" back actions={<IconBtn icon="plus" label="New card" onPress={() => app.open('card-new')} />}>
      <Search label="Search by name or last 4 digits" value={q} onChange={setQ} />
      <Chips label="View" items={VIEWS} value={view} onChange={setView} />
      {cards.length ? (
        <Group title={`${cards.length} cards`}>
          {cards.map((c) => (
            <Row key={c.id} leading={<Circle card={c} />} title={c.name} sub={`${c.type} ••${c.last4}`} value={fmt(c.balance)}
              note={c.frozen ? 'Frozen' : unavailable(c) ? 'Unavailable' : `of ${fmt(c.limit)}`} noteTone={unavailable(c) ? 'red' : usedTone(c)} onPress={() => app.go(`#/cards/${c.id}`)} isNew={c.isNew} />
          ))}
        </Group>
      ) : <EmptyState size="m" icon="search" title={q ? `No results for “${q}”` : 'No cards here'} description="Check the spelling or try another view." action={<Button size="m" variant="outlined" tone="secondary" onPress={() => { setQ(''); setView('all'); }}>Clear</Button>} />}
    </Screen>
  );
}

// ---------- Card settings: the one place a card changes ----------
export function CardSettings({ id }) {
  const app = useApp();
  const { state, dispatch } = app;
  const card = state.cards.find((c) => c.id === id) || listed(state)[0];
  const [name, setName] = useState(card.name);
  const [month, setMonth] = useState(String(card.limit));
  const [day, setDay] = useState(card.controls?.perDay ? String(card.controls.perDay) : '');
  const [each, setEach] = useState(card.controls?.perPayment ? String(card.controls.perPayment) : '');
  const [cats, setCats] = useState(card.controls?.categories || DEFAULT_ON);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(app.preset.error ? 'Enter a limit of at least 1.00 USDC.' : null);
  const risky = Number(month) !== card.limit || day !== (card.controls?.perDay ? String(card.controls.perDay) : '') || each !== (card.controls?.perPayment ? String(card.controls.perPayment) : '') || JSON.stringify(cats) !== JSON.stringify(card.controls?.categories || DEFAULT_ON);
  const save = async () => {
    if (!(Number(month) >= 1)) return setError('Enter a limit of at least 1.00 USDC.');
    setError(null);
    if (risky) { setBusy(true); const ok = await app.faceId(); setBusy(false); if (!ok) return null; }
    dispatch({ type: 'card-update', id: card.id, patch: { name: name.trim() || card.name } });
    dispatch({ type: 'card-controls', id: card.id, perMonth: Number(month), controls: { perDay: Number(day) || null, perPayment: Number(each) || null, categories: cats } });
    toast('Card settings saved', 'success');
    return app.back();
  };
  return (
    <Screen title="Card settings" sub={`${card.name} ••${card.last4}`} back className="has-no-tabs"
      footer={<Button size="l" isPending={busy} onPress={save}>Save changes</Button>}>
      <div className="m-form">
        <TextField size="l" label="Card name" value={name} onChange={setName} />
        <TextField size="l" label="Monthly limit" suffix="USDC" inputMode="decimal" value={month} onChange={(v) => { setMonth(v); setError(null); }} isInvalid={!!error} errorMessage={error}
          description={`${fmt(card.spent)} USDC spent, resets Nov 1, 2026. The card can never spend more than your balance.`} />
        <TextField size="l" label="Daily limit" optional suffix="USDC" inputMode="decimal" value={day} onChange={setDay} />
        <TextField size="l" label="Limit for one payment" optional suffix="USDC" inputMode="decimal" value={each} onChange={setEach} />
      </div>
      <Group title="Where it works" plain>
        <div className="m-switches">
          {CATEGORIES.map(([key, label]) => <Switch key={key} isSelected={!!cats[key]} onChange={(on) => setCats({ ...cats, [key]: on })}>{label}</Switch>)}
        </div>
        <p className="text-body-small m-secondary">Changing a limit or where the card works asks for {app.id.your}.</p>
      </Group>
    </Screen>
  );
}

// ---------- Sheets of a card ----------
export function CardDetailsSheet({ isOpen, onClose, id, recording }) {
  const { state } = useApp();
  const card = state.cards.find((c) => c.id === id) || listed(state)[0];
  return (
    <Sheet isOpen={isOpen} onClose={onClose} title="Card details" footer={<Button size="l" onPress={onClose}>Hide details</Button>}>
      {recording ? <EmptyState size="m" icon="lock" title="Hidden while the screen is recorded" description="Stop the recording to see the card details." /> : (
        <>
          <div className="m-secret"><span className="text-body-small m-secondary">Card number</span><span className="text-number-large num">4242 4242 4242 {card.last4}</span></div>
          <div className="m-pair">
            <div className="m-secret"><span className="text-body-small m-secondary">Expires</span><span className="text-number-large num">10/27</span></div>
            <div className="m-secret"><span className="text-body-small m-secondary">Security code</span><span className="text-number-large num">318</span></div>
          </div>
          <p className="text-body-small m-secondary">Name on card: Dawid Nowak. The details hide by themselves after 5 minutes.</p>
        </>
      )}
    </Sheet>
  );
}

export function CardFreezeSheet({ isOpen, onClose, id }) {
  const { state, dispatch } = useApp();
  const card = state.cards.find((c) => c.id === id) || listed(state)[0];
  return (
    <Sheet isOpen={isOpen} onClose={onClose} title={`Freeze ${card.name}?`}
      footer={<Button size="l" onPress={() => { dispatch({ type: 'toggle-freeze', id: card.id }); onClose(); toast(`${card.name} is frozen`, 'success', { description: 'Unfreeze it any time.' }); }}>Freeze card</Button>}>
      <p className="text-body-large">Payments stop right away, in shops, online and in Apple Wallet. You can unfreeze the card any time.</p>
      {card.reserved && <p className="text-body-medium m-secondary"><span className="num">{fmt(card.reserved.amount)}</span> USDC for {card.reserved.merchant} is already on its way and still goes through.</p>}
    </Sheet>
  );
}

export function CardReportSheet({ isOpen, onClose, id }) {
  const app = useApp();
  const { state, dispatch } = app;
  const card = state.cards.find((c) => c.id === id) || listed(state)[0];
  return (
    <Sheet isOpen={isOpen} onClose={onClose} title="Report lost or stolen"
      footer={<>
        <Button size="l" variant="solid" tone="danger" onPress={() => { dispatch({ type: 'card-replace', id: card.id }); onClose(); toast('Card blocked. Your new card is ready', 'success'); app.go(`#/cards/${card.id}r`); }}>Report and replace</Button>
        {!card.frozen && <Button size="l" variant="outlined" tone="secondary" onPress={() => { dispatch({ type: 'toggle-freeze', id: card.id }); onClose(); toast(`${card.name} is frozen`, 'success'); }}>Freeze instead</Button>}
      </>}>
      <p className="text-body-large">We block {card.name} ••{card.last4} for good and give you a new card with a new number. This can’t be undone.</p>
      <p className="text-body-medium m-secondary">Not sure where it is? Freeze it instead. You can unfreeze a frozen card when you find it.</p>
    </Sheet>
  );
}

export function CardTxSheet({ isOpen, onClose, id, card: cardId, view }) {
  const app = useApp();
  const { state, dispatch } = app;
  const t = state.cardTransactions.find((x) => x.id === id) || state.cardTransactions[0];
  const card = state.cards.find((c) => c.id === cardId) || state.cards.find((c) => c.id === 'c4');
  const [step, setStep] = useState(view || 'details');
  const [why, setWhy] = useState('');
  const allowed = card.controls?.categories?.[t.category] !== false && view !== 'blocked';
  if (step === 'report') {
    return (
      <Sheet isOpen={isOpen} onClose={onClose} title="Report a problem" footer={<Button size="l" isDisabled={!why} onPress={() => setStep('sent')}>Send report</Button>}>
        <p className="text-body-medium m-secondary">{t.merchant}, {fmt(t.amount)} USDC. What went wrong?</p>
        <ul className="m-list">{['I don’t recognise this payment', 'I was charged twice', 'The amount is wrong', 'I didn’t get what I paid for'].map((r) => <Option key={r} title={r} isSelected={why === r} onPress={() => setWhy(r)} />)}</ul>
      </Sheet>
    );
  }
  if (step === 'sent') return <Sheet isOpen={isOpen} onClose={onClose} title="Report a problem" footer={<Button size="l" onPress={onClose}>Done</Button>}><Result title="We’re looking into it"><p className="text-body-medium">We reply in the app within 2 business days. You can follow it in Tasks.</p></Result></Sheet>;
  return (
    <Sheet isOpen={isOpen} onClose={onClose} title={t.type}>
      <div className="m-profile">
        <Circle size="l" icon={t.amount > 0 ? 'arrow-down-left' : 'credit-card'} tone={t.amount > 0 ? 'green' : 'sunken'} />
        <Money value={t.amount} sign={t.amount > 0} className="text-display-small" />
        <span className="text-body-large">{t.merchant}</span>
        {t.status !== 'Paid' && <Status>{t.status}</Status>}
      </div>
      {t.status === 'Declined' && (allowed
        ? <p className="text-body-medium m-secondary m-center">Software payments were off for this card. They’re allowed now, so the next payment goes through.</p>
        : <section className="m-ask"><div className="m-ask-text"><h2 className="text-body-strong-medium">This card doesn’t take software payments</h2><p className="text-body-medium m-secondary">No money left your account. Allow the category and ask {t.merchant} to try again.</p></div>
          <div className="m-ask-actions"><Button size="m" onPress={async () => { if (await app.faceId()) { dispatch({ type: 'card-category', id: card.id, category: t.category, on: true }); toast('Software payments allowed', 'success'); } }}>Allow this category</Button></div></section>)}
      {t.status === 'Pending' && <p className="text-body-medium m-secondary m-center">The shop hasn’t finished this payment yet. The money is held until it does.</p>}
      <Facts items={[['When', t.date], ['Card', `${card.name} ••${card.last4}`], ['Status', t.status]]} />
      <ul className="m-list">
        {t.status === 'Receipt missing' && <Row leading={<Circle icon="receipt" />} title="Add a receipt" sub="Take a photo or choose a file" chevron onPress={() => toast('Receipt added', 'success')} />}
        {t.amount < 0 && t.status !== 'Declined' && <Row leading={<Circle icon="alert-triangle" />} title="Report a problem" chevron onPress={() => setStep('report')} />}
      </ul>
    </Sheet>
  );
}

/** 3-D Secure in the app (PT-7): approve one online payment with Face ID before the time runs out. */
export function CardApproveSheet({ isOpen, onClose, expired }) {
  const app = useApp();
  const { state, dispatch } = app;
  const a = state.approval || { merchant: 'Booking.com', amount: 318.4, card: 'c4' };
  const card = state.cards.find((c) => c.id === a.card);
  const done = (text) => { dispatch({ type: 'approval', approval: null }); onClose(); toast(text, 'success'); };
  if (expired) return <Sheet isOpen={isOpen} onClose={onClose} title="This request ran out" footer={<Button size="l" onPress={() => done('Request closed')}>OK</Button>}><p className="text-body-large">The payment to {a.merchant} wasn’t approved in time and didn’t go through. Start it again in the shop.</p></Sheet>;
  return (
    <Sheet isOpen={isOpen} onClose={onClose} title="Approve this payment?"
      footer={<><Button size="l" onPress={async () => { if (await app.faceId()) done(`Payment to ${a.merchant} approved`); }}>Approve with {app.id.a}</Button><Button size="l" variant="outlined" tone="secondary" onPress={() => done('Payment declined')}>Decline</Button></>}>
      <div className="m-profile"><Circle size="l" icon="lock" tone="sunken" /><Money value={a.amount} className="text-display-small" /><span className="text-body-large">{a.merchant}</span></div>
      <Facts items={[['Card', `${card.name} ••${card.last4}`], ['Where', 'Online'], ['Approve within', '4 minutes']]} />
      <p className="text-body-small m-secondary">Only approve a payment you started yourself.</p>
    </Sheet>
  );
}

// ---------- New card ----------
export function NewCardFlow({ isOpen, onClose, step: step0 }) {
  const app = useApp();
  const { dispatch } = app;
  const [step, setStep] = useState(step0 || 'form');
  const [name, setName] = useState(step0 === 'ready' ? 'Client gifts' : '');
  const [type, setType] = useState('Virtual');
  const [design, setDesign] = useState('graphite');
  const [limit, setLimit] = useState('');
  const [error, setError] = useState(null);
  const create = () => {
    if (!name.trim()) return setError('Give the card a name, so you can find it later.');
    dispatch({ type: 'card-create', card: { id: 'cnew', name: name.trim(), last4: '2046', type, kind: 'debit', holder: 'Dawid', balance: Number(limit) || 1000, spent: 0, limit: Number(limit) || 1000, status: 'Active', account: 'Operating ••4417', created: 'Dec 16, 2026', design } });
    return setStep('ready');
  };
  const footer = step === 'form' ? <Button size="l" onPress={create}>Create card</Button>
    : <><Button size="l" onPress={() => { dispatch({ type: 'card-wallet', id: 'cnew' }); onClose(); toast('Added to Apple Wallet', 'success'); app.go('#/cards/cnew'); }}>Add to Apple Wallet</Button><Button size="l" variant="outlined" tone="secondary" onPress={() => { onClose(); app.go('#/cards/cnew'); }}>See card</Button></>;
  return (
    <Flow isOpen={isOpen} onClose={onClose} title={step === 'form' ? 'New card' : 'Card ready'} step={step} footer={footer}>
      {step === 'form' ? (
        <>
          <PaymentCard name={name || 'New card'} last4="••••" design={design} format={type} />
          <div className="m-chips" role="group" aria-label="Card design">
            {CARD_DESIGNS.map((d) => (
              <AriaButton key={d.id} aria-pressed={design === d.id} className={(s) => cx('m-pillbtn text-label-medium motion-feedback-press', focusRing(s), design === d.id && 'm-chip is-selected')} onPress={() => setDesign(d.id)}><CardThumb design={d.id} />{d.name}</AriaButton>
            ))}
          </div>
          <div className="m-form">
            <TextField size="l" label="Card name" placeholder="Subscriptions, travel, a project" value={name} onChange={(v) => { setName(v); setError(null); }} isInvalid={!!error} errorMessage={error} />
            <TextField size="l" label="Monthly limit" optional suffix="USDC" inputMode="decimal" value={limit} onChange={setLimit} description="The card can never spend more than your balance." />
          </div>
          <Group title="Kind of card">
            <Option title="Virtual" sub="Ready now, for online payments and Apple Wallet" isSelected={type === 'Virtual'} onPress={() => setType('Virtual')} />
            <Option title="Physical" sub="Arrives by post in 5 to 7 business days" isSelected={type === 'Physical'} onPress={() => setType('Physical')} />
          </Group>
        </>
      ) : (
        <>
          <PaymentCard name={name} last4="2046" design={design} format={type} />
          <Result title={`${name} is ready`}><p className="text-body-large">{type === 'Virtual' ? 'Use it online now, or add it to Apple Wallet to pay with your iPhone.' : 'Your card is on its way. Use it online now.'}</p></Result>
        </>
      )}
    </Flow>
  );
}
