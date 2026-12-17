import React, { useState } from 'react';
import { Button as AriaButton } from 'react-aria-components';
import { Button, cx } from '../serenity/Button.jsx';
import { PaymentCard, CardThumb, Switch } from '../serenity/Data.jsx';
import { toast } from '../serenity/Overlays.jsx';
import { Icon, Jewel } from '../icons.jsx';
import { fmt } from '../format.js';
import { Decor } from './NextStyle.jsx';
import { useApp, Sheet, Flow, Keypad, Typed, amountOf, Money, IconBtn, Result, focusRing } from './kit.jsx';
import { Avatar, Line, Switcher, More, Facts, Page, cls } from './Next.jsx';

// The rest of the new iOS app (Dec 17, 2026): the way in (first open, sign up, a code from the email, the identity check),
// a new card and its limit, a full invoice, the settings, help, the month and expenses. Same rules as Next.jsx: one job
// per screen, the system keyboard for words and codes, the keypad for money, sheets from the bottom.

function Field({ label, ...props }) {
  return <label className="n-field"><span className="text-body-small n-quiet">{label}</span><input className="text-body-large" {...props} /></label>;
}

// ───────────────────────────────────────────── The way in

function Entry({ title, sub, onBack, step, of, children, footer }) {
  return (
    <div className="m-screen n-page n-entry">
      <div className="n-entry-top">
        {onBack ? <IconBtn icon="chevron-left" label="Back" className="n-round" onPress={onBack} /> : <span />}
        {of && <div className="n-steps" role="img" aria-label={`Step ${step} of ${of}`}>{Array.from({ length: of }, (_, i) => <span key={i} className={i < step ? 'is-on' : undefined} />)}</div>}
        <span className="n-entry-side" />
      </div>
      <div className="n-entry-body"><h1 className="n-title">{title}</h1>{sub && <p className="text-body-large n-quiet">{sub}</p>}{children}</div>
      <div className="n-lock-foot">{footer}</div>
    </div>
  );
}

/** The code from the email: one field the phone can fill by itself. In the prototype the code is 2137. */
function Code({ onDone }) {
  const [code, setCode] = useState('');
  const wrong = code.length === 4 && code !== '2137';
  const type = (v) => { const c = v.replace(/\D/g, '').slice(0, 4); setCode(c); if (c === '2137') setTimeout(onDone, 250); };
  return (
    <>
      <input className={cx('n-code num', wrong && 'is-wrong')} autoFocus inputMode="numeric" autoComplete="one-time-code" aria-label="Code from the email" aria-invalid={wrong || undefined} placeholder="••••" value={code} onChange={(e) => type(e.target.value)} />
      <p className={cx('text-body-medium', wrong ? 'n-danger' : 'n-quiet')} role={wrong ? 'alert' : undefined}>{wrong ? 'That code isn’t right. Check the email and try again.' : 'Prototype: the code is 2137.'}</p>
      <AriaButton onPress={() => toast('We sent a new code', 'success')} className={cls('n-textbtn text-body-strong-medium')}>Send a new code</AriaButton>
    </>
  );
}

export function NStart() {
  const app = useApp();
  return (
    <div className="m-screen n-page n-lock">
      <Decor />
      <div className="n-lock-mark"><Jewel size={32} /></div>
      <div className="n-start"><h1 className="n-display">Your money. One thumb.</h1><p className="text-body-large n-quiet">A USDC account for people who work for themselves. Send it, get paid, spend it.</p></div>
      <div className="n-lock-foot"><Button size="l" onPress={() => app.go('#/signup/email')}>Create an account</Button><Button size="l" variant="outlined" tone="secondary" onPress={() => app.go('#/signin')}>I have an account</Button></div>
    </div>
  );
}

export function NSignUp({ step = 'email' }) {
  const app = useApp();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const ok = /\S+@\S+\.\S+/.test(email);
  if (step === 'code') return <Entry title="Check your email" sub={`We sent a 4-digit code to ${email || 'your email'}.`} onBack={app.back} step={2} of={3}><Code onDone={() => app.go('#/signup/faceid')} /></Entry>;
  if (step === 'faceid') {
    const on = async () => { setBusy(true); const done = await app.faceId(); setBusy(false); if (done) { toast('Face ID is on', 'success'); app.go('#/verify'); } };
    return (
      <Entry title="Sign in with a glance" sub="Face ID opens the app and stands before every payment. Your face never leaves this iPhone." step={3} of={3}
        footer={<><Button size="l" isPending={busy} onPress={on}>Turn on Face ID</Button><Button size="l" variant="outlined" tone="secondary" onPress={() => app.go('#/verify')}>Not now</Button></>}>
        <div className="n-entry-art"><Avatar icon="face-id" size="xl" /></div>
      </Entry>
    );
  }
  return (
    <Entry title="What’s your email?" sub="We send a code to check it’s yours. No password to remember." onBack={() => app.go('#/start')} step={1} of={3}
      footer={<><Button size="l" isDisabled={!ok} onPress={() => app.go('#/signup/code')}>Continue</Button><p className="text-body-small n-quiet n-center">By continuing you agree to the terms and the privacy notice.</p></>}>
      <Field label="Email" type="email" inputMode="email" autoComplete="email" autoFocus placeholder="name@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
    </Entry>
  );
}

export function NSignIn() {
  const app = useApp();
  return <Entry title="Check your email" sub="We sent a 4-digit code to d••••@firefly.co." onBack={() => app.go('#/lock')}><Code onDone={() => app.go('#/home')} /></Entry>;
}

export function NVerify({ step }) {
  const app = useApp();
  if (step === 'camera' || step === 'selfie') {
    const face = step === 'selfie';
    return (
      <div className="m-screen n-page"><div className="m-camera" data-theme="dark">
        <p className="text-body-strong-large n-center">{face ? 'Look straight at the phone' : 'Fit the front of your ID in the frame'}</p>
        <span className={cx('m-camera-frame', face && 'is-face')} aria-hidden="true" />
        <AriaButton aria-label="Take the photo" onPress={() => app.go(face ? '#/verify/done' : '#/verify/selfie')} className={cls('n-shutter')}><span /></AriaButton>
      </div></div>
    );
  }
  if (step === 'document') {
    return (
      <Entry title="Which document?" sub="Pick the one you have with you." onBack={app.back} step={2} of={3}>
        <ul className="n-list">{[['Passport', 'user'], ['ID card', 'id-card'], ['Driving licence', 'credit-card']].map(([name, icon]) => <Line key={name} lead={<Avatar icon={icon} />} title={name} chevron onPress={() => app.go('#/verify/camera')} />)}</ul>
      </Entry>
    );
  }
  if (step === 'done') return <Entry title="" footer={<Button size="l" onPress={() => app.go('#/home')}>Go to your account</Button>}><Result title="You’re verified"><p className="text-body-large">That’s all. Your account is ready.</p></Result></Entry>;
  return (
    <Entry title="Let’s check it’s you" sub="The law asks us to. It takes about 2 minutes." step={1} of={3}
      footer={<><Button size="l" onPress={() => app.go('#/verify/document')}>Start</Button><Button size="l" variant="outlined" tone="secondary" onPress={() => app.go('#/home')}>Do it later</Button></>}>
      <ul className="n-list"><Line lead={<Avatar icon="id-card" />} title="A photo of your ID" sub="Passport, ID card or driving licence" /><Line lead={<Avatar icon="camera" />} title="A selfie" sub="To match you to the photo" /></ul>
    </Entry>
  );
}

// ───────────────────────────────────────────── Cards: a new one, the limit

const DESIGNS = [['graphite', 'Graphite'], ['sand', 'Sand'], ['aurora', 'Aurora'], ['forest', 'Forest'], ['photo', 'Photo']];

export function NewCardFlow({ isOpen, onClose, step: step0 }) {
  const app = useApp();
  const [step, setStep] = useState(step0 || 'look');
  const [dir, setDir] = useState('forward');
  const [name, setName] = useState('');
  const [design, setDesign] = useState('aurora');
  const [text, setText] = useState(step0 ? '1000' : '');
  const move = (s, d = 'forward') => { setDir(d); setStep(s); };
  const limit = amountOf(text);
  const title = name.trim() || 'New card';
  const create = () => { app.dispatch({ type: 'card-create', card: { name: title, last4: '7731', type: 'Virtual', kind: 'credit', holder: 'Dawid', balance: limit, spent: 0, limit, status: 'Active', account: 'Operating ••4417', created: 'Dec 17, 2026', design } }); move('done'); };
  const footer = step === 'look' ? <Button size="l" onPress={() => move('limit')}>Continue</Button> : step === 'limit' ? <Button size="l" isDisabled={!limit} onPress={create}>Create the card</Button> : <Button size="l" onPress={onClose}>Done</Button>;
  return (
    <Flow isOpen={isOpen} onClose={onClose} onBack={step === 'limit' ? () => move('look', 'back') : null} title={step === 'done' ? 'Card ready' : 'New card'} step={step} dir={dir} footer={footer}>
      {step === 'look' && (
        <>
          <PaymentCard name={title} last4="7731" design={design} format="Virtual" />
          <div className="n-swatches" role="group" aria-label="Look">
            {DESIGNS.map(([id, label]) => <AriaButton key={id} aria-label={label} aria-pressed={design === id} onPress={() => setDesign(id)} className={(s) => cx('n-swatch', design === id && 'is-on', focusRing(s))}><CardThumb design={id} /></AriaButton>)}
          </div>
          <Field label="Name it" placeholder="Subscriptions, travel, ads…" maxLength={24} value={name} onChange={(e) => setName(e.target.value)} />
          <p className="text-body-small n-quiet">A virtual card, ready in a moment. It spends from Operating.</p>
        </>
      )}
      {step === 'limit' && (
        <div className="n-amount">
          <span className="n-chip text-label-medium">{title} · monthly limit</span>
          <Typed text={text} />
          <div className="n-amount-row">{['500', '1000', '2000'].map((v) => <AriaButton key={v} onPress={() => setText(v)} className={cls('n-chip text-label-medium')}>{fmt(Number(v)).replace('.00', '')}</AriaButton>)}</div>
          <Keypad value={text} onChange={setText} />
        </div>
      )}
      {step === 'done' && <Result title={`${title} is ready`}><p className="text-body-large">It can spend up to {fmt(limit)} USDC a month. It’s first in your cards.</p></Result>}
    </Flow>
  );
}

export function CardLimitSheet({ isOpen, onClose, id }) {
  const app = useApp();
  const card = app.state.cards.find((c) => c.id === id) || app.state.cards[0];
  const [text, setText] = useState(String(card.limit));
  const value = amountOf(text);
  const low = value > 0 && value < card.spent;
  const save = () => { app.dispatch({ type: 'card-update', id: card.id, patch: { limit: value, balance: Math.max(0, Math.round((value - card.spent) * 100) / 100) } }); toast('Limit saved', 'success'); onClose(); };
  return (
    <Sheet isOpen={isOpen} onClose={onClose} title="Monthly limit" tall footer={<Button size="l" isDisabled={!value || low} onPress={save}>Save</Button>}>
      <div className="n-amount">
        <span className="n-chip text-label-medium">{card.name}</span>
        <Typed text={text} isInvalid={low} />
        <p className={cx('text-body-small', low ? 'n-danger' : 'n-quiet')} role={low ? 'alert' : undefined}>{low ? `${fmt(card.spent)} USDC is already spent this month` : `${fmt(card.spent)} USDC spent this month`}</p>
        <Keypad value={text} onChange={setText} />
      </div>
    </Sheet>
  );
}

// ───────────────────────────────────────────── A full invoice

export function InvoiceFlow({ isOpen, onClose, to }) {
  const app = useApp();
  const { state } = app;
  const [who, setWho] = useState(to || '');
  const [q, setQ] = useState('');
  const [lines, setLines] = useState([{ name: '', amount: '' }]);
  const [due, setDue] = useState('14');
  const [sent, setSent] = useState(false);
  const names = [...new Set([...state.customers.map((c) => c.name), ...state.invoices.map((i) => i.customer)])];
  const found = names.filter((n) => !q || n.toLowerCase().includes(q.toLowerCase()));
  const fresh = q.trim().length > 1 && !names.some((n) => n.toLowerCase() === q.trim().toLowerCase());
  const set = (i, patch) => setLines(lines.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  const good = lines.filter((l) => l.name.trim() && parseFloat(l.amount) > 0);
  const sum = good.reduce((s, l) => s + parseFloat(l.amount), 0);
  const step = sent ? 'done' : who ? 'lines' : 'who';
  const send = () => {
    const n = Math.max(...state.invoices.map((i) => parseInt(i.id.replace(/\D/g, ''), 10) || 0)) + 1;
    app.dispatch({ type: 'invoice-save', invoice: { id: `INV-${String(n).padStart(4, '0')}`, customer: who, due: `in ${due} days`, dueNote: `due in ${due} days`, status: 'unpaid', items: good.map((l) => [l.name.trim(), 1, parseFloat(l.amount)]), issued: 'Dec 17, 2026', reminders: true, activity: [['Sent', 'just now'], ['Created', 'just now']] } });
    setSent(true);
  };
  const footer = step === 'lines' ? <Button size="l" isDisabled={!good.length} onPress={send}>Send{sum ? ` · ${fmt(sum)} USDC` : ''}</Button>
    : step === 'done' ? <><Button size="l" onPress={onClose}>Done</Button><Button size="l" variant="outlined" tone="secondary" onPress={() => toast('Payment link copied', 'success')}>Copy payment link</Button></> : undefined;
  return (
    <Flow isOpen={isOpen} onClose={onClose} onBack={step === 'lines' && !to ? () => setWho('') : null} title={step === 'done' ? 'Sent' : 'New invoice'} step={step} footer={footer}>
      {step === 'who' && (
        <>
          <h2 className="n-title">Who is it for?</h2>
          <label className="n-search"><Icon name="search" size={20} /><input autoFocus aria-label="Client name" placeholder="Client name" value={q} onChange={(e) => setQ(e.target.value)} /></label>
          <ul className="n-list">
            {found.map((n) => <Line key={n} lead={<Avatar name={n} />} title={n} onPress={() => setWho(n)} />)}
            {fresh && <Line lead={<Avatar icon="plus" />} title={`New client “${q.trim()}”`} sub="We add them to your clients" onPress={() => setWho(q.trim())} />}
          </ul>
        </>
      )}
      {step === 'lines' && (
        <>
          <span className="n-chip text-label-medium n-self-start"><Avatar name={who} size="s" />For {who}</span>
          {lines.map((l, i) => (
            <div key={i} className="n-lineedit">
              <Field label={`Line ${i + 1}`} placeholder="What for" value={l.name} onChange={(e) => set(i, { name: e.target.value })} />
              <Field label="USDC" inputMode="decimal" placeholder="0.00" aria-label={`Amount of line ${i + 1}`} value={l.amount} onChange={(e) => set(i, { amount: e.target.value.replace(/[^\d.]/g, '') })} />
              {lines.length > 1 && <IconBtn icon="close" label={`Remove line ${i + 1}`} size={16} className="n-round" onPress={() => setLines(lines.filter((_, j) => j !== i))} />}
            </div>
          ))}
          <AriaButton onPress={() => setLines([...lines, { name: '', amount: '' }])} className={cls('n-chip text-label-medium n-self-start')}><Icon name="plus" size={16} />Add a line</AriaButton>
          <More label={`Due in ${due} days`}><Switcher label="Due in" items={[['7', '7 days'], ['14', '14 days'], ['30', '30 days']]} value={due} onChange={setDue} /></More>
        </>
      )}
      {step === 'done' && <Result title={`${fmt(sum)} USDC invoiced`}><p className="text-body-large">{who} got the invoice with a payment link. We tell you when it is paid.</p></Result>}
    </Flow>
  );
}

// ───────────────────────────────────────────── Settings and help

export function DetailsSheet({ isOpen, onClose }) {
  const app = useApp();
  const [f, setF] = useState(app.state.settings);
  const bind = (k) => ({ value: f[k] || '', onChange: (e) => setF({ ...f, [k]: e.target.value }) });
  const save = () => { app.dispatch({ type: 'settings', patch: { first: f.first, last: f.last, phone: f.phone } }); toast('Saved', 'success'); onClose(); };
  return (
    <Sheet isOpen={isOpen} onClose={onClose} title="Your details" tall footer={<Button size="l" isDisabled={!f.first?.trim() || !f.last?.trim()} onPress={save}>Save</Button>}>
      <Field label="First name" autoComplete="given-name" {...bind('first')} />
      <Field label="Last name" autoComplete="family-name" {...bind('last')} />
      <Field label="Phone" type="tel" inputMode="tel" autoComplete="tel" {...bind('phone')} />
      <Field label="Email" type="email" value={f.email} readOnly />
      <p className="text-body-small n-quiet">To change the email, write to us from Help. We check it’s you first.</p>
    </Sheet>
  );
}

export function SecuritySheet({ isOpen, onClose }) {
  const app = useApp();
  return (
    <Sheet isOpen={isOpen} onClose={onClose} title="Security">
      <div className="n-switches">
        <Switch defaultSelected description="Opens the app and stands before every payment">Face ID</Switch>
        <Switch defaultSelected description="Your balance shows as dots until you tap it">Hide the balance in the app switcher</Switch>
      </div>
      <ul className="n-list"><Line lead={<Avatar icon="shield" />} title="This iPhone" sub="Signed in now" /></ul>
      <Button size="l" variant="outlined" tone="secondary" onPress={() => { onClose(); toast('Logged out on every device'); app.go('#/lock'); }}>Log out everywhere</Button>
    </Sheet>
  );
}

export function NotifySheet({ isOpen, onClose }) {
  return (
    <Sheet isOpen={isOpen} onClose={onClose} title="Notifications">
      <div className="n-switches">
        <Switch defaultSelected description="When money arrives or leaves">Money in and out</Switch>
        <Switch defaultSelected description="Every payment with a card">Card payments</Switch>
        <Switch defaultSelected description="Paid, late and due soon">Invoices and bills</Switch>
        <Switch description="New things in the app">News from Lighthouse</Switch>
      </div>
      <p className="text-body-small n-quiet">We always tell you about security, whatever is set here.</p>
    </Sheet>
  );
}

export function HelpSheet({ isOpen, onClose }) {
  const [text, setText] = useState('');
  return (
    <Sheet isOpen={isOpen} onClose={onClose} title="Help" tall footer={<Button size="l" isDisabled={text.trim().length < 3} onPress={() => { toast('Message sent. We answer within a day', 'success'); onClose(); }}>Send the message</Button>}>
      <More label="How long does a payment take?"><p className="text-body-medium n-quiet">Between Lighthouse accounts, about a minute. From a bank, 1 to 2 working days.</p></More>
      <More label="A card payment I don’t know"><p className="text-body-medium n-quiet">Freeze the card in Cards, then open the payment and report a problem. We take it from there.</p></More>
      <More label="I can’t sign in"><p className="text-body-medium n-quiet">Use a code from your email on the first screen. Face ID turns on again after that.</p></More>
      <label className="n-field n-field--area"><span className="text-body-small n-quiet">Or tell us what happened</span><textarea className="text-body-large" rows={4} value={text} onChange={(e) => setText(e.target.value)} /></label>
    </Sheet>
  );
}

// ───────────────────────────────────────────── The month and expenses

export function MonthSheet({ isOpen, onClose }) {
  const { state } = useApp();
  const { moneyIn, moneyOut, label } = state.month;
  const max = Math.max(moneyIn, moneyOut);
  const bar = (name, value) => <div className="n-bar"><div className="n-bar-top"><span className="text-body-medium n-quiet">{name}</span><span className="text-body-strong-medium num">{fmt(value)}</span></div><div className="n-meter" aria-hidden="true"><span style={{ width: `${(value / max) * 100}%` }} /></div></div>;
  return (
    <Sheet isOpen={isOpen} onClose={onClose} title={label} tall>
      <div className="n-hero"><span className="text-body-medium n-quiet">Net · USDC</span><Money value={moneyIn - moneyOut} sign className="n-hero-value" /></div>
      {bar('Money in', moneyIn)}{bar('Money out', moneyOut)}
      <More label="Where it went" open><Facts items={state.spending.map((c) => [c.name, `${c.pct}%`])} /></More>
    </Sheet>
  );
}

const CATEGORIES = ['Travel', 'Meals', 'Office supplies', 'Software'];

export function NExpenses() {
  const app = useApp();
  const list = app.preset.load === 'empty' ? [] : app.state.expenses;
  return (
    <Page title="Expenses" back sub={<p className="text-body-medium n-quiet">What you paid from your own pocket for the company.</p>}>
      <Button size="l" onPress={() => app.open('n-expense-new')}>Add an expense</Button>
      {list.length ? <ul className="n-list">{list.map((e) => <Line key={e.id} lead={<Avatar name={e.merchant} />} title={e.merchant} sub={`${e.category} · ${e.submitted}`} value={fmt(e.amount)} />)}</ul>
        : <div className="n-empty"><Avatar icon="tag" size="l" /><h3 className="text-body-strong-large">No expenses yet</h3><p className="text-body-medium n-quiet">Add the first one. A photo of the receipt is enough.</p></div>}
    </Page>
  );
}

export function ExpenseSheet({ isOpen, onClose }) {
  const app = useApp();
  const [merchant, setMerchant] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Travel');
  const [photo, setPhoto] = useState(false);
  const value = parseFloat(amount) || 0;
  const add = () => { app.dispatch({ type: 'expense', merchant: merchant.trim(), value, category }); toast('Expense added', 'success'); onClose(); };
  return (
    <Sheet isOpen={isOpen} onClose={onClose} title="Add an expense" tall footer={<Button size="l" isDisabled={!merchant.trim() || !value} onPress={add}>Add{value ? ` · ${fmt(value)} USDC` : ''}</Button>}>
      <Field label="Where" placeholder="Shop or company" value={merchant} onChange={(e) => setMerchant(e.target.value)} />
      <Field label="USDC" inputMode="decimal" placeholder="0.00" aria-label="Amount" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))} />
      <div className="n-amount-row n-self-start" role="group" aria-label="Category">{CATEGORIES.map((c) => <AriaButton key={c} aria-pressed={category === c} onPress={() => setCategory(c)} className={(s) => cx('n-chip text-label-medium', category === c && 'is-on', focusRing(s))}>{c}</AriaButton>)}</div>
      <AriaButton onPress={() => { setPhoto(true); toast('Receipt added', 'success'); }} className={cls('n-chip text-label-medium n-self-start')}><Icon name={photo ? 'check' : 'camera'} size={16} />{photo ? 'Receipt added' : 'Add a photo of the receipt'}</AriaButton>
    </Sheet>
  );
}

export const MORE_OVERLAYS = { 'n-card-new': NewCardFlow, 'n-card-limit': CardLimitSheet, 'n-invoice-new': InvoiceFlow, 'n-details': DetailsSheet, 'n-security': SecuritySheet, 'n-notify': NotifySheet, 'n-help': HelpSheet, 'n-month': MonthSheet, 'n-expense-new': ExpenseSheet };
