import React, { useState } from 'react';
import { Button } from '../serenity/Button.jsx';
import { TextField, TextArea } from '../serenity/Fields.jsx';
import { toast } from '../serenity/Overlays.jsx';
import { Header, Tone, Card, Item, Alert, RadioGroup } from '../serenity/Data.jsx';
import { Columns, CardActions, Thread } from './Console.jsx';

const go = (h) => { location.hash = h; };

// Help in the customer app (Figma 👷 Design: Help, 1.0–1.4): Get help, the contact thread and its states, signing a
// dispute support started, a data request and a missing deposit held by a person. Routes: #/help, #/help/contact,
// #/help/dispute, #/help/data, #/help/deposit. Support console agents see the other side of each.
export function Help({ parts = [], preset = {} }) {
  const p = parts[0];
  if (p === 'contact') return <AppContact preset={preset} />;
  if (p === 'dispute') return <AppDispute />;
  if (p === 'data') return <AppData />;
  if (p === 'deposit') return <AppDeposit />;
  return <AppHelp preset={preset} />;
}

const Meta = ({ badge, note }) => (
  <div className="lh-section lh-case-meta">
    <Tone tone={badge[1]}>{badge[0]}</Tone>
    <p className="text-body-small lh-secondary lh-case-note">{note}</p>
  </div>
);
const Single = ({ children }) => <div className="lh-section lh-stack lh-stack--16 lh-app-frame">{children}</div>;
const ATTACHED = <Item label="Withdrawal to bank ••4471" description="2,000.00 USDC · Nov 21, 2026" badge={<Tone>Attached</Tone>} onPress={() => toast('Withdrawal details open here')} />;

// 1.0 Get help, 1.0.a Not sent.
function AppHelp({ preset = {} }) {
  const [msg, setMsg] = useState(preset.failed ? 'I sent 2,000 USDC to my bank on Friday and it still isn’t there. Where is it?' : '');
  const [failed, setFailed] = useState(!!preset.failed);
  return (
    <>
      <Header title="Get help" />
      {failed && <div className="lh-section"><Alert tone="danger" title="Your message wasn’t sent">We kept what you wrote. Check your connection and try again.</Alert></div>}
      <Columns
        main={
          <Card title="Write to us">
            <Item label="Withdrawal to bank ••4471" description="2,000.00 USDC · Nov 21, 2026 · sending" badge={<Tone>Attached</Tone>} onPress={() => toast('Withdrawal details open here')} />
            <p className="text-body-small lh-secondary">We attach this withdrawal so you don’t have to describe it. Support sees only what’s shown here.</p>
            <TextArea label="What’s happening?" placeholder="Describe it in your own words" value={msg} onChange={setMsg} rows={3} />
            <div className="lh-card-foot">
              <p className="text-body-small lh-secondary">A person replies within 1 business day. Replies also arrive in your messages.</p>
              <Button size="m" onPress={() => { if (!msg.trim()) { toast('Write a few words first'); return; } setFailed(false); go('#/help/contact'); }}>Send message</Button>
            </div>
          </Card>
        }
        side={<>
          <Card title="Help for this withdrawal" caption="You can still write to us at any time">
            <Item label="Why bank withdrawals can take 3 business days" onPress={() => toast('Help article opens here')} /><Item label="What “sending” means for a withdrawal" onPress={() => toast('Help article opens here')} /><Item label="Check the bank details you used" onPress={() => toast('Help article opens here')} />
          </Card>
          <Card title="Your conversations"><Item label="Card limit question" description="Resolved Oct 3, 2026" badge={<Tone tone="green">Resolved</Tone>} onPress={() => toast('Conversation opens here')} /></Card>
        </>} />
    </>
  );
}

// 1.1 Contact thread and its states: Default (received), 1.1.a Waiting for you, 1.1.b Reply late, 1.1.c Resolved,
// 1.1.d Now a complaint.
const FIRST = ['You', '6:04pm Nov 22, 2026', 'I sent 2,000 USDC to my bank on Friday and it still isn’t there. Where is it?', 'customer'];
const CONTACT_STATES = {
  received: { badge: ['Received', 'neutral'], note: 'Reference CT-10482 · we’ll reply by today, 5:00pm', alert: null, extra: [], form: ['Add to your message', 'Send'], next: 'A person from support reads your message and replies here. You’ll get a notification.' },
  waiting: { badge: ['Waiting for you', 'yellow'], note: 'Reference CT-10482', alert: ['warning', 'Support needs one thing from you', 'The transfer reference your bank shows for Nov 21, 2026. You’ll find it in your bank app under incoming transfers.'], extra: [['Priya · Lighthouse Support', 'Today 10:20am', 'Thanks, Mei Lin. To trace this with our banking partner, could you send the reference your bank shows for Nov 21, 2026?', 'support']], form: ['Your reply', 'Send reply'], next: 'We’ll pick it up again as soon as you reply. If we don’t hear back in 7 days, we’ll mark this resolved and you can reopen it.' },
  late: { badge: ['Reply late', 'red'], note: 'Reference CT-10482', alert: ['danger', 'Our reply is late, sorry', 'We said we’d reply by 1:00pm today. Your message is with a person, and you don’t need to write again.'], extra: [], form: ['Add to your message', 'Send'], next: 'A person from support reads your message and replies here. You’ll get a notification.' },
  resolved: { badge: ['Resolved', 'green'], note: 'Reference CT-10482 · resolved today, 2:05pm', alert: ['info', 'Still not sorted?', 'Reply within 7 days and this conversation reopens. After that, start a new one.'], extra: [['Priya · Lighthouse Support', 'Today 2:05pm', 'The withdrawal reached your bank at 1:52pm. It can take until tomorrow to show in your bank app.', 'support']], form: ['Reopen', 'Send and reopen'], next: 'Nothing. If it still isn’t in your bank tomorrow, reply here.' },
  complaint: { badge: ['Complaint', 'azure'], note: 'Complaint CMP-0412 · from contact CT-10482', alert: ['info', 'This is now a complaint', 'Reference CMP-0412. We’ll confirm we’ve received it within 2 business days and send a final response within 15 business days of your first message on Nov 22, 2026.'], extra: [['Priya · Lighthouse Support', 'Today 10:40am', 'I’m sorry this has taken so long. I’ve recorded it as a complaint so it’s reviewed separately from your question.', 'support']], form: null, next: 'A complaints handler reviews what happened. Your withdrawal question stays with support in the meantime.' },
};
function AppContact({ preset = {} }) {
  const [s, setS] = useState(preset.contact || 'received');
  const [sent, setSent] = useState([]);
  const [msg, setMsg] = useState('');
  const c = CONTACT_STATES[s];
  const send = () => { if (!msg.trim()) { toast('Write a message first'); return; } setSent([...sent, ['You', 'Just now', msg.trim(), 'customer']]); setMsg(''); if (s === 'resolved' || s === 'waiting') setS('received'); toast('Message sent'); };
  return (
    <>
      <Header title="Withdrawal hasn’t arrived" />
      <Meta badge={c.badge} note={c.note} />
      {c.alert && <div className="lh-section"><Alert tone={c.alert[0]} title={c.alert[1]}>{c.alert[2]}</Alert></div>}
      <Columns
        main={<>
          <Card title="Conversation"><Thread own={['customer']} items={[FIRST, ...c.extra, ...sent]} /></Card>
          {c.form && (
            <Card title={c.form[0]}>
              <TextArea aria-label={c.form[0]} placeholder="Write a message" value={msg} onChange={setMsg} rows={3} />
              <CardActions><Button size="m" onPress={send}>{c.form[1]}</Button></CardActions>
            </Card>
          )}
        </>}
        side={<>
          <Card title="About">{ATTACHED}</Card>
          <Card title="What happens next" caption={c.next} />
        </>} />
    </>
  );
}

// 1.2 Sign your dispute.
function AppDispute() {
  const [signed, setSigned] = useState(false);
  return (
    <>
      <Header title="Sign your dispute" />
      <Single>
        <Alert tone="info" title="Support started this dispute for you">We need your signature before we can send it to our card partner. Signing confirms the details below are right.</Alert>
        <Card title="Dispute">
          <Item label="Card · Grab Singapore" description="Nov 20, 2026 · card ••7712" value="−18.40" /><Item label="Reason" description="Charged more than once" /><Item label="What you told us" description="I was charged twice for the same ride." />
          <div className="lh-card-foot">
            <p className="text-body-small lh-secondary">Link valid for 7 days. We’ll update you here and in your messages.</p>
            <div className="lh-case-actions"><Button size="m" variant="ghost" tone="secondary" onPress={() => go('#/help')}>Something’s wrong</Button><Button size="m" isDisabled={signed} onPress={() => { setSigned(true); toast('Dispute signed and sent', 'success'); }}>{signed ? 'Signed and sent' : 'Sign and send'}</Button></div>
          </div>
        </Card>
      </Single>
    </>
  );
}

// 1.3 Data request received.
function AppData() {
  return (
    <>
      <Header title="Delete my data" />
      <Meta badge={['Data request', 'azure']} note="Request DSR-0088 · from conversation CT-10490" />
      <Single>
        <Alert tone="info" title="Your request is recorded">We’ll respond within 30 days of your message on Nov 24, 2026. Our data protection team will tell you what we delete and anything we must keep by law.</Alert>
        <Card title="Conversation"><Thread own={['customer']} items={[['You', '9:12am Nov 24, 2026', 'Please delete all my data, I’m closing my account.', 'customer']]} /></Card>
      </Single>
    </>
  );
}

// 1.4 Missing deposit: a named person holds it.
function AppDeposit() {
  return (
    <>
      <Header title="Deposit you reported" />
      <Meta badge={['With Priya, operations', 'azure']} note="Reported Nov 22, 2026 · 1,250.00 USDC on Solana" />
      <Single>
        <Alert tone="info" title="Priya from our operations team is tracing it">She’s checking with our custody partner and will tell you the outcome here: credited, returned, or what happened to it.</Alert>
        <Card title="What we know">
          <Item label="Your report" description="USDC on Solana · 5hT9…aQ2e" value="1,250.00" /><Item label="Latest check" description="Today 10:14am · received by our custody partner" badge={<Tone tone="green">Located</Tone>} />
        </Card>
      </Single>
    </>
  );
}

// Sign in and recovery (Figma 👷 Design: Sign up, section 2): 2.0 Sign in (2.0.a contact support, 2.0.b forgot password),
// 2.1 Contact acknowledged, 2.2 Recovery (2.2.a complete, 2.2.b not confirmed, 2.2.c link expired). The same text whether
// or not an account exists for the email. Route: #/signin.
const SIGNIN_STEP = { signin: 'signin', contact: 'contact', forgot: 'contact', ack: 'ack', confirm: 'confirm', done: 'done', failed: 'failed', expired: 'expired' };
export function SignIn({ preset = {} }) {
  const [step, setStep] = useState(SIGNIN_STEP[preset.signin] || 'signin');
  const [what, setWhat] = useState(preset.signin === 'forgot' ? 'I forgot my password' : 'I lost my phone or second factor');
  const h = (t) => <h1 className="text-subtitle-small lh-signin-title">{t}</h1>;
  const p = (t) => <p className="text-body-medium lh-secondary">{t}</p>;
  let body;
  if (step === 'signin') body = (<>{h('Sign in')}<TextField label="Email" size="l" defaultValue="m••••@proton.me" /><TextField label="Password" size="l" type="password" defaultValue="••••••••••" /><Button size="l" onPress={() => go('#/home')}>Sign in</Button>
    <div className="lh-signin-links"><Button size="l" variant="ghost" tone="secondary" onPress={() => { setWhat('I forgot my password'); setStep('contact'); }}>Forgot your password?</Button><Button size="l" variant="ghost" tone="secondary" onPress={() => { setWhat('I lost my phone or second factor'); setStep('contact'); }}>Can’t sign in another way? Contact support</Button></div></>);
  else if (step === 'contact') body = (<>{h('Contact support')}{what !== 'I forgot my password' && p('We’ll reply by email. You don’t need to be signed in.')}
    <RadioGroup label="What’s happening?" options={['I forgot my password', 'I lost my phone or second factor', 'I think someone else has access']} value={what} onChange={setWhat} />
    {what === 'I forgot my password'
      ? <><Alert tone="info" title="You can reset it yourself">It’s faster than waiting for support, and your second factor keeps the account safe.</Alert><Button size="l" onPress={() => toast('Reset link sent to m••••@proton.me')}>Reset password</Button></>
      : <><TextField label="Email" size="l" defaultValue="m••••@proton.me" /><TextArea label="Anything that helps" optional placeholder="For example, when you last signed in" /><p className="text-body-small lh-secondary">We’ll never ask for your password, codes or card number.</p><Button size="l" onPress={() => setStep('ack')}>Send to support</Button></>}</>);
  else if (step === 'ack') body = (<>{h('Thanks, we’ve got it')}{p('If m••••@proton.me belongs to a Lighthouse account, we’ll email you the next step within 1 business day.')}{p('Didn’t get an email? Check spam, or make sure it’s the address you signed up with.')}<Button size="l" variant="outlined" tone="secondary" onPress={() => setStep('signin')}>Back to sign in</Button></>);
  else if (step === 'confirm') body = (<>{h('Confirm it’s you')}{p('To add a new second factor, we need to check that you’re the account holder. Our verification partner Sumsub does this.')}<div className="srn-card"><Item label="Photo of the ID you signed up with" /><Item label="A short selfie video" /></div><div><Tone>Link expires in 23 h</Tone></div><Button size="l" onPress={() => setStep('done')}>Start verification</Button></>);
  else if (step === 'done') body = (<>{h('You’re back in')}{p('Set up a new second factor to finish. We’ve sent a notice to your email and phone that a factor is being changed.')}<Button size="l" onPress={() => toast('Second factor setup opens here')}>Set up new second factor</Button></>);
  else if (step === 'failed') body = (<>{h('We couldn’t confirm it’s you')}{p('Your account stays protected and nothing has changed. If you think this is a mistake, contact us again.')}<Button size="l" variant="outlined" tone="secondary" onPress={() => setStep('contact')}>Contact support again</Button></>);
  else body = (<>{h('This link has expired')}{p('Links work for 24 hours. Contact us again and we’ll send a new one.')}<Button size="l" onPress={() => setStep('contact')}>Contact support</Button></>);
  return (
    <main id="main" tabIndex={-1} className="lh-signin-page">
      <a href="#/signin" className="lh-signin-brand text-subtitle-small">Lighthouse</a>
      <div key={step} className="lh-signin-panel motion-navigate-fade">{body}</div>
    </main>
  );
}
