import React, { useEffect, useState } from 'react';
import { Button as AriaButton } from 'react-aria-components';
import { Button, cx } from '../serenity/Button.jsx';
import { TextField, TextArea, OTPField } from '../serenity/Fields.jsx';
import { EmptyState } from '../serenity/Content.jsx';
import { Switch } from '../serenity/Data.jsx';
import { toast } from '../serenity/Overlays.jsx';
import { Jewel, AppleMark } from '../icons.jsx';
import { useApp, Screen, Sheet, Row, Group, Search, Facts, Circle, Option, Result, ProtoNote, focusRing } from './kit.jsx';

const ME = '/assets/avatar.jpg';

// ---------- More ----------
export function More() {
  const app = useApp();
  const { state } = app;
  const overdueInv = state.invoices.filter((i) => i.status === 'overdue').length;
  const lateBills = state.bills.filter((b) => b.tone === 'red' && b.group !== 'paid').length;
  const todo = state.tasks.filter((t) => t.status === 'To do').length;
  return (
    <Screen title="More">
      <ul className="m-list">
        <Row leading={<Circle photo={ME} size="l" />} title={`${state.settings.first} ${state.settings.last}`} sub="Firefly LLC" chevron href="#/settings/account" />
      </ul>
      <Group title="Get paid and pay">
        <Row leading={<Circle icon="file" />} title="Invoices" note={overdueInv ? `${overdueInv} overdue` : undefined} noteTone="red" chevron href="#/invoices" />
        <Row leading={<Circle icon="receipt" />} title="Bills" note={lateBills ? `${lateBills} overdue` : undefined} noteTone="red" chevron href="#/bills" />
        <Row leading={<Circle icon="users" />} title="Customers" chevron href="#/customers" />
        <Row leading={<Circle icon="tag" />} title="Expenses" chevron href="#/expenses" />
      </Group>
      <Group title="Your money">
        <Row leading={<Circle icon="chart-line-up" />} title="Insights" sub="Money in and out, month by month" chevron href="#/insights" />
        <Row leading={<Circle icon="wallet" />} title="Operating" sub="Account ••4417" chevron href="#/accounts/operating" />
        <Row leading={<Circle icon="vault" />} title="Reserve" sub="Account ••9021" chevron href="#/accounts/reserve" />
      </Group>
      <Group title="Account">
        <Row leading={<Circle icon="check-circle" />} title="Tasks" note={todo ? `${todo} to do` : undefined} noteTone="amber" chevron href="#/tasks" />
        <Row leading={<Circle icon="settings" />} title="Settings" chevron href="#/settings" />
        <Row leading={<Circle icon="info" />} title="Help" chevron href="#/help" />
      </Group>
      <Button size="l" variant="outlined" tone="secondary" onPress={() => { toast('Logged out'); app.go('#/lock'); }}>Log out</Button>
    </Screen>
  );
}

// ---------- Settings ----------
const THEMES = [['system', 'Same as this iPhone'], ['light', 'Light'], ['dark', 'Dark']];
export function Settings({ page }) {
  const app = useApp();
  const { state, dispatch } = app;
  const s = state.settings;
  const [form, setForm] = useState({ first: s.first, last: s.last, phone: s.phone });
  const [faceId, setFaceId] = useState(true);
  const [sure, setSure] = useState(false);
  const set = (patch) => dispatch({ type: 'settings', patch });
  if (page === 'account') {
    return (
      <Screen title="Your details" back className="has-no-tabs" footer={<Button size="l" onPress={() => { set(form); toast('Changes saved', 'success'); app.back(); }}>Save changes</Button>}>
        <div className="m-profile"><Circle photo={ME} size="xl" /><AriaButton className={(st) => cx('m-link text-body-strong-medium', focusRing(st))} onPress={() => toast('Your photos open here')}>Change photo</AriaButton></div>
        <div className="m-form">
          <TextField size="l" label="First name" value={form.first} onChange={(v) => setForm({ ...form, first: v })} />
          <TextField size="l" label="Last name" value={form.last} onChange={(v) => setForm({ ...form, last: v })} />
          <TextField size="l" label="Phone" type="tel" value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} />
        </div>
        <Facts items={[['Email', s.email], ['Business', 'Firefly LLC'], ['Lives in', 'Singapore']]} />
        <p className="text-body-small m-secondary">To change your email, business or country, message us in Help. We check it’s you first.</p>
      </Screen>
    );
  }
  if (page === 'security') {
    return (
      <Screen title="Security" back>
        <div className="m-switches">
          <Switch isSelected={faceId} onChange={async (on) => { if (on || await app.faceId()) { setFaceId(on); toast(`${app.id.cap} is ${on ? 'on' : 'off'}`, 'success'); } }} description={app.desktop ? 'Sign in and approve payments with your fingerprint or the PIN of this computer' : 'Sign in and approve payments with your face'}>{app.id.cap}</Switch>
        </div>
        <Group title="Where you’re signed in">
          <Row leading={<Circle icon="lock" />} title={app.desktop ? 'This computer' : 'This iPhone'} sub="Singapore · now" />
          <Row leading={<Circle icon="sidebar" />} title={app.desktop ? 'Lighthouse on an iPhone' : 'Safari on a Mac'} sub="Singapore · Oct 30, 2026" note="Sign out" onPress={() => toast('Signed out of the other device', 'success')} />
        </Group>
      </Screen>
    );
  }
  if (page === 'appearance') {
    return (
      <Screen title="Appearance" back>
        <ul className="m-list">{THEMES.map(([id, label]) => <Option key={id} title={id === 'system' && app.desktop ? 'Same as this computer' : label} isSelected={app.theme === id} onPress={() => app.setTheme(id)} />)}</ul>
      </Screen>
    );
  }
  if (page === 'notifications') {
    return (
      <Screen title="Notifications" back>
        <Group title="Always on" plain>
          <div className="m-switches">
            <Switch isSelected isDisabled description="We ask you to approve an online payment">Payment approvals</Switch>
            <Switch isSelected isDisabled description="Sign-ins and changes to your account">Security</Switch>
          </div>
        </Group>
        <Group title="Your choice" plain>
          <div className="m-switches">
            <Switch defaultSelected description="Card payments, money in and money out">Payments</Switch>
            <Switch defaultSelected description="Bills due and invoices paid or late">Bills and invoices</Switch>
            <Switch isSelected={s.newsletter} onChange={(v) => set({ newsletter: v })} description="What’s new in Lighthouse, by email">News</Switch>
          </div>
        </Group>
      </Screen>
    );
  }
  if (page === 'privacy') {
    return (
      <Screen title="Privacy and data" back>
        <div className="m-switches">
          <Switch isSelected={s.analytics} onChange={(v) => set({ analytics: v })} description="Helps us fix what doesn’t work">Share how you use the app</Switch>
          <Switch isSelected={s.marketing} onChange={(v) => set({ marketing: v })} description="Offers picked for you">Personal offers</Switch>
        </div>
        <ul className="m-list">
          <Row leading={<Circle icon="download" />} title="Get a copy of your data" sub="Ready within 30 days, by email" chevron onPress={() => toast('Request sent. We email you when it’s ready', 'success')} />
          <Row leading={<Circle icon="file" />} title="Terms and privacy" chevron onPress={() => toast('The terms open here')} />
        </ul>
        <Button size="l" variant="outlined" tone="danger" onPress={() => setSure(true)}>Close my account…</Button>
        <Sheet isOpen={sure} onClose={() => setSure(false)} title="Close your account?" footer={<Button size="l" variant="outlined" tone="secondary" onPress={() => { setSure(false); app.open('help-message'); }}>Message us to close it</Button>}>
          <p className="text-body-large">First move or withdraw all your money. Then message us and we close the account within 5 business days.</p>
        </Sheet>
      </Screen>
    );
  }
  return (
    <Screen title="Settings" back>
      <ul className="m-list">
        <Row leading={<Circle icon="user" />} title="Your details" sub={s.email} chevron href="#/settings/account" />
        <Row leading={<Circle icon="face-id" />} title="Security" sub={`${app.id.cap} is on`} chevron href="#/settings/security" />
        <Row leading={<Circle icon="bell" />} title="Notifications" chevron href="#/settings/notifications" />
        <Row leading={<Circle icon="settings" />} title="Appearance" sub={THEMES.find(([id]) => id === app.theme)[1]} chevron href="#/settings/appearance" />
        <Row leading={<Circle icon="shield" />} title="Privacy and data" chevron href="#/settings/privacy" />
      </ul>
      <p className="text-body-small m-secondary m-center">Lighthouse 2.0 · Language: English</p>
    </Screen>
  );
}

// ---------- Help ----------
const TOPICS = ['Money I added hasn’t arrived', 'A card payment I don’t recognise', 'My card was declined', 'How do bank transfers work?', 'Is my money protected?', 'Change my email or phone'];
export function Help() {
  const app = useApp();
  const [q, setQ] = useState('');
  const topics = TOPICS.filter((t) => t.toLowerCase().includes(q.toLowerCase()));
  const waiting = app.preset.waiting;
  return (
    <Screen title="Help" back>
      <Search label="Search help" value={q} onChange={setQ} />
      {waiting && <Group title="Your messages"><Row leading={<Circle icon="mail" tone="amber" />} title="Money I added hasn’t arrived" sub="We reply by 5:00pm Oct 9, 2026" note="Waiting" noteTone="amber" onPress={() => toast('The conversation opens here')} /></Group>}
      <Group title="Common questions">
        {topics.length ? topics.map((t) => <Row key={t} title={t} chevron onPress={() => toast('The article opens here')} />) : <Row title={`Nothing about “${q}”`} sub="Message us instead" />}
      </Group>
      <Group title="Still stuck?">
        <Row leading={<Circle icon="mail" />} title="Message us" sub="We reply within 1 business day" chevron onPress={() => app.open('help-message')} />
        <Row leading={<Circle icon="alert-triangle" tone="red" />} title="Lost or stolen card" sub="Block it right away" chevron href="#/cards" />
      </Group>
    </Screen>
  );
}
export function HelpMessageSheet({ isOpen, onClose, sent: sent0 }) {
  const [topic, setTopic] = useState('');
  const [text, setText] = useState('');
  const [sent, setSent] = useState(!!sent0);
  if (sent) return <Sheet isOpen={isOpen} onClose={onClose} title="Message us" footer={<Button size="l" onPress={onClose}>Done</Button>}><Result title="Message sent"><p className="text-body-large">We reply here and by email within 1 business day.</p></Result></Sheet>;
  return (
    <Sheet isOpen={isOpen} onClose={onClose} title="Message us" tall footer={<Button size="l" isDisabled={!topic || !text.trim()} onPress={() => setSent(true)}>Send message</Button>}>
      <Group title="What is it about?">{['A payment', 'A card', 'Adding money', 'My account'].map((t) => <Option key={t} title={t} isSelected={topic === t} onPress={() => setTopic(t)} />)}</Group>
      <TextArea label="What happened?" rows={4} value={text} onChange={setText} description="We add your account details for you." />
    </Sheet>
  );
}

// ---------- First open, sign up, sign in ----------
export function Start() {
  const app = useApp();
  return (
    <Screen largeTitle={false} title="Lighthouse" className="has-no-tabs" footer={<>
      <Button size="l" onPress={() => app.go('#/signup')}>Create account</Button>
      <Button size="l" variant="outlined" tone="secondary" onPress={() => app.go('#/signin')}>I already have an account</Button>
    </>}>
      <div className="m-intro">
        <div className="m-intro-art" aria-hidden="true" />
        <Jewel />
        <h2 className="text-title-small">Your money in USDC. Simple.</h2>
        <p className="text-body-large m-secondary">Get paid, pay and spend with a card. No account fees.</p>
      </div>
    </Screen>
  );
}

const COUNTRIES = ['Singapore', 'United Arab Emirates', 'Australia', 'Germany', 'Poland', 'United Kingdom', 'United States'];
const OPEN_IN = ['Singapore', 'United Arab Emirates'];
export function SignUp({ step = 'country' }) {
  const app = useApp();
  const p = app.preset;
  const [country, setCountry] = useState(p.country || '');
  const [q, setQ] = useState('');
  const [email, setEmail] = useState(p.email || '');
  const [code, setCode] = useState(p.code || '');
  const [error, setError] = useState(p.error || null);
  const go = (s) => app.go(`#/signup/${s}`);
  const steps = ['country', 'email', 'code', 'terms', 'faceid'];
  const bar = <div className="m-steps" role="img" aria-label={`Step ${steps.indexOf(step) + 1} of ${steps.length}`}>{steps.map((s, n) => <span key={s} className={n <= steps.indexOf(step) ? 'is-done' : undefined} />)}</div>;
  if (step === 'unavailable') {
    return <Screen largeTitle={false} title="Create account" back className="has-no-tabs" footer={<Button size="l" variant="outlined" tone="secondary" onPress={() => app.go('#/signup')}>Choose another country</Button>}>
      <Result tone="wait" icon="info" title={`Lighthouse isn’t in ${country || 'Germany'} yet`}><p className="text-body-large">We can’t open an account for you today. Leave your email and we tell you when that changes.</p></Result>
      <TextField size="l" label="Email" type="email" value={email} onChange={setEmail} />
    </Screen>;
  }
  if (step === 'country') {
    const list = COUNTRIES.filter((c) => c.toLowerCase().includes(q.toLowerCase()));
    return (
      <Screen title="Where do you live?" sub="We ask first, because the rules depend on it." back={() => app.go('#/start')} className="has-no-tabs"
        footer={<Button size="l" isDisabled={!country} onPress={() => (OPEN_IN.includes(country) ? go('email') : go('unavailable'))}>Continue</Button>}>
        {bar}
        <Search label="Search countries" value={q} onChange={setQ} />
        <ul className="m-list">{list.map((c) => <Option key={c} title={c} isSelected={country === c} onPress={() => setCountry(c)} />)}</ul>
      </Screen>
    );
  }
  if (step === 'email') {
    const next = () => (/^\S+@\S+\.\S+$/.test(email) ? go('code') : setError('Enter an email address, like name@example.com.'));
    return (
      <Screen title="What’s your email?" sub="We send a code to check it’s yours." back className="has-no-tabs" footer={<Button size="l" onPress={next}>Continue</Button>}>
        {bar}
        <TextField size="l" label="Email" type="email" placeholder="name@example.com" value={email} onChange={(v) => { setEmail(v); setError(null); }} isInvalid={!!error} errorMessage={error} autoFocus />
        <p className="text-body-medium m-secondary m-center">or</p>
        <Button size="l" variant="outlined" tone="secondary" leading={<AppleMark />} onPress={() => go('terms')}>Continue with Apple</Button>
      </Screen>
    );
  }
  if (step === 'code') {
    const check = (v) => { setCode(v); setError(null); if (v.length === 4) { if (v === '2137') go('terms'); else setError('That code isn’t right. Check the email and try again.'); } };
    return (
      <Screen title="Enter the code" sub={`We sent 4 digits to ${email || 'name@example.com'}.`} back className="has-no-tabs"
        footer={<Button size="l" variant="outlined" tone="secondary" onPress={() => toast('New code sent', 'success')}>Send a new code</Button>}>
        {bar}
        <OTPField label="Code" length={4} value={code} onChange={check} isInvalid={!!error} errorMessage={error} autoFocus />
        <ProtoNote>the code is 2137.</ProtoNote>
      </Screen>
    );
  }
  if (step === 'terms') {
    return (
      <Screen title="Three things to know" sub="Short and honest, before you open the account." back className="has-no-tabs"
        footer={<><Button size="l" onPress={() => go('faceid')}>I understand, continue</Button><p className="text-body-small m-secondary m-center">By continuing, you agree to the Terms and the Privacy notice.</p></>}>
        {bar}
        <ul className="m-list">
          <Row leading={<Circle icon="wallet" />} title="Your balance is in USDC" sub={<span className="m-row-sub--wrap">A digital dollar. It is not a bank deposit.</span>} />
          <Row leading={<Circle icon="shield" />} title="No deposit guarantee" sub={<span className="m-row-sub--wrap">Government deposit protection doesn’t cover it.</span>} />
          <Row leading={<Circle icon="vault" />} title="A partner holds the money" sub={<span className="m-row-sub--wrap">A licensed partner keeps it safe for you.</span>} />
        </ul>
        <AriaButton className={(s) => cx('m-link text-body-strong-medium', focusRing(s))} onPress={() => toast('The terms open here')}>Read the Terms and the Privacy notice</AriaButton>
      </Screen>
    );
  }
  return (
    <Screen largeTitle={false} title="Create account" back className="has-no-tabs" footer={<>
      <Button size="l" onPress={async () => { if (await app.faceId()) { toast(`${app.id.cap} is on`, 'success'); app.go('#/verify'); } }}>{app.desktop ? 'Create a passkey' : 'Turn on Face ID'}</Button>
      <Button size="l" variant="outlined" tone="secondary" onPress={() => app.go('#/verify')}>Not now</Button>
    </>}>
      {bar}
      <Result tone="wait" icon="face-id" title={app.desktop ? 'Sign in without a password' : 'Sign in with a look'}><p className="text-body-large">{app.desktop ? 'A passkey signs you in and approves payments with your fingerprint or the PIN of this computer.' : 'Face ID signs you in and approves payments. No password to remember.'}</p></Result>
    </Screen>
  );
}

export function SignIn({ step = 'email' }) {
  const app = useApp();
  const [email, setEmail] = useState(app.preset.email || '');
  const [code, setCode] = useState('');
  const [error, setError] = useState(null);
  if (step === 'code') {
    const check = (v) => { setCode(v); setError(null); if (v.length === 4) { if (v === '2137') { toast('Signed in', 'success'); app.go('#/home'); } else setError('That code isn’t right. Check the email and try again.'); } };
    return (
      <Screen title="Enter the code" sub={`If ${email || 'that address'} has an account, we sent it 4 digits.`} back className="has-no-tabs" footer={<Button size="l" variant="outlined" tone="secondary" onPress={() => toast('New code sent', 'success')}>Send a new code</Button>}>
        <OTPField label="Code" length={4} value={code} onChange={check} isInvalid={!!error} errorMessage={error} autoFocus />
        <ProtoNote>the code is 2137.</ProtoNote>
      </Screen>
    );
  }
  return (
    <Screen title="Sign in" sub="We send a code to your email." back={() => app.go('#/start')} className="has-no-tabs"
      footer={<Button size="l" onPress={() => (/^\S+@\S+\.\S+$/.test(email) ? app.go('#/signin/code') : setError('Enter an email address, like name@example.com.'))}>Continue</Button>}>
      <TextField size="l" label="Email" type="email" placeholder="name@example.com" value={email} onChange={(v) => { setEmail(v); setError(null); }} isInvalid={!!error} errorMessage={error} autoFocus />
      <AriaButton className={(s) => cx('m-link text-body-strong-medium', focusRing(s))} onPress={() => app.open('help-message')}>I can’t get into my email</AriaButton>
    </Screen>
  );
}

/** Welcome back: Face ID is the way in; the email code is the other way. */
export function Lock() {
  const app = useApp();
  const [busy, setBusy] = useState(false);
  const signIn = async () => { setBusy(true); const ok = await app.faceId({ fail: app.preset.fail }); setBusy(false); if (ok) { toast('Signed in', 'success'); app.go('#/home'); } };
  return (
    <Screen largeTitle={false} title="Lighthouse" className="has-no-tabs" footer={<>
      <Button size="l" isPending={busy} onPress={signIn}>Sign in with {app.id.a}</Button>
      <Button size="l" variant="outlined" tone="secondary" onPress={() => app.go('#/signin')}>Use a code from your email</Button>
    </>}>
      <div className="m-result">
        <Circle photo={ME} size="xl" />
        <div className="m-result-copy"><h2 className="text-subtitle-large">Welcome back, {app.state.settings.first}</h2><p className="text-body-large">d••••@firefly.co</p></div>
        <AriaButton className={(s) => cx('m-link text-body-strong-medium', focusRing(s))} onPress={() => app.go('#/start')}>Not you? Use another account</AriaButton>
      </div>
    </Screen>
  );
}

// ---------- Identity verification ----------
const DOCS = [['passport', 'Passport'], ['id', 'National ID card'], ['licence', 'Driving licence']];
export function Verify({ step = 'intro' }) {
  const app = useApp();
  const [doc, setDoc] = useState('passport');
  const go = (s) => app.go(`#/verify/${s}`);
  const hold = app.preset.hold;
  useEffect(() => {
    if (step !== 'checking' || hold) return undefined;
    const t = setTimeout(() => go('done'), 2400);
    return () => clearTimeout(t);
  }, [step, hold]); // eslint-disable-line react-hooks/exhaustive-deps
  if (step === 'camera' || step === 'selfie') {
    const face = step === 'selfie';
    return (
      <div className="m-camera" data-theme="dark">
        <div><h1 className="text-subtitle-medium">{face ? 'Now a selfie' : `Photo of your ${DOCS.find(([id]) => id === doc)[1].toLowerCase()}`}</h1><p className="text-body-medium">{face ? 'Put your face in the oval and look at the camera.' : 'Fit the photo page in the frame. Avoid glare.'}</p></div>
        <div className={cx('m-camera-frame', face && 'is-face')} aria-hidden="true" />
        <AriaButton aria-label="Take the photo" className={(s) => cx('m-shutter motion-feedback-press', s.isFocusVisible && 'effect-focus-staticwhite')} onPress={() => go(face ? 'checking' : app.preset.unreadable ? 'unreadable' : 'selfie')} />
      </div>
    );
  }
  if (step === 'unreadable') {
    return <Screen largeTitle={false} title="Verify your identity" back className="has-no-tabs" footer={<Button size="l" onPress={() => go('camera')}>Take it again</Button>}>
      <Result tone="danger" title="We can’t read that photo"><p className="text-body-large">Hold the phone still, with the whole page in the frame and no glare.</p></Result>
    </Screen>;
  }
  if (step === 'checking') {
    return <Screen largeTitle={false} title="Verify your identity" className="has-no-tabs" footer={<Button size="l" variant="outlined" tone="secondary" onPress={() => app.go('#/home')}>Go to Home</Button>}>
      <Result tone="wait" title="We’re checking your details"><p className="text-body-large">Most checks finish in a few minutes. Some take up to 1 business day. We send a notification when it’s done, so you can close the app.</p></Result>
    </Screen>;
  }
  if (step === 'done') {
    return <Screen largeTitle={false} title="Verify your identity" className="has-no-tabs" footer={<Button size="l" onPress={() => app.go('#/home')}>Go to your account</Button>}>
      <Result title="You’re verified"><p className="text-body-large">Your account is open. Add money to start.</p></Result>
    </Screen>;
  }
  if (step === 'failed') {
    return <Screen largeTitle={false} title="Verify your identity" className="has-no-tabs" footer={<Button size="l" variant="outlined" tone="secondary" onPress={() => app.go('#/start')}>Close</Button>}>
      <Result tone="danger" title="We can’t open an account for you"><p className="text-body-large">We’re not able to offer you a Lighthouse account. We can’t share more about this decision.</p></Result>
    </Screen>;
  }
  if (step === 'document') {
    return (
      <Screen title="Which document?" sub="Use one that hasn’t expired." back className="has-no-tabs" footer={<Button size="l" onPress={() => go('camera')}>Open the camera</Button>}>
        <ul className="m-list">{DOCS.map(([id, label]) => <Option key={id} leading={<Circle icon="id-card" />} title={label} isSelected={doc === id} onPress={() => setDoc(id)} />)}</ul>
        <p className="text-body-small m-secondary">Lighthouse asks to use the camera on the next step.</p>
      </Screen>
    );
  }
  return (
    <Screen title="Let’s check it’s you" sub="The law asks us to. It takes about 2 minutes." className="has-no-tabs"
      footer={<><Button size="l" onPress={() => go('document')}>Start</Button><Button size="l" variant="outlined" tone="secondary" onPress={() => { toast('Saved. Pick it up any time, on any device'); app.go('#/start'); }}>Finish later</Button></>}>
      <ul className="m-list">
        <Row leading={<Circle icon="id-card" />} title="A photo of your ID" sub="Passport, ID card or driving licence" />
        <Row leading={<Circle icon="face-id" />} title="A selfie" sub="To match you with the ID" />
      </ul>
      <p className="text-body-medium m-secondary">Your photos are used only for this check and are kept safe.</p>
    </Screen>
  );
}

export function NotFound() {
  const app = useApp();
  return <Screen title="Not here" back><EmptyState size="m" icon="inbox" title="This screen doesn’t exist" description="Go back to Home." action={<Button size="m" onPress={() => app.go('#/home')}>Go to Home</Button>} /></Screen>;
}
