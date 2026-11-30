import React, { useState } from 'react';
import { Form } from 'react-aria-components';
import { Button, ButtonGroup, cx } from '../serenity/Button.jsx';
import { TextField, Select, TextArea, NumberField } from '../serenity/Fields.jsx';
import { Dialog, Modal, toast } from '../serenity/Overlays.jsx';
import { Stat, EmptyState } from '../serenity/Content.jsx';
import { Header, Tone, Tabs, Card, Item, Alert, RadioGroup } from '../serenity/Data.jsx';

// The internal consoles (Figma: Compliance console 471:7471, Support console 474:7471) at #/console/compliance/... and
// #/console/support/...: each draws the app shell with its own Sidebar (CONSOLES). Support also holds the customer-app
// screens it hands off to (#/console/support/app/...), drawn in the customer's own app shell.
const go = (h) => { location.hash = h; };

// The Sidebar of each console (Figma Sidebar items and icons) and which item is current for each screen.
const CONSOLES = {
  compliance: {
    brand: 'Lighthouse Compliance',
    nav: [['queue', 'Queue', 'inbox', 'compliance'], ['mine', 'My cases', 'folder', 'compliance/mine'], ['approvals', 'Approvals', 'check-circle', 'compliance/approval'], ['customers', 'Customers', 'users', 'compliance/customer'], ['reporting', 'Reporting', 'lock', 'compliance/STR-0019'], ['privacy', 'Privacy and breach', 'shield', 'compliance/BRE-0042'], ['config', 'Configuration', 'settings', 'compliance/configuration']],
    current: { 'SCR-2291': 'mine', 'EDD-0331': 'mine' },
  },
  support: {
    brand: 'Lighthouse Support',
    nav: [['queue', 'Queue', 'inbox', 'support'], ['mine', 'My contacts', 'folder', 'support/CT-10482'], ['money', 'Money cases', 'lock', 'support/MC-0213'], ['customers', 'Customers', 'users', 'support/customer'], ['approvals', 'Approvals', 'check-circle', 'support/correction'], ['escalations', 'Escalations', 'shield', 'support/escalations'], ['config', 'Configuration', 'settings', 'support/configuration']],
    current: { 'CT-10490': 'mine' },
  },
};

// The shell for a console path: its Sidebar items, brand and current item; null for the customer-app screens.
export function consoleShell(parts = []) {
  const [which = 'compliance', sub] = parts;
  if (which === 'support' && sub === 'app') return null;
  const c = CONSOLES[which] || CONSOLES.compliance;
  const path = [which, sub].filter(Boolean).join('/');
  const items = c.nav.map(([id, label, icon, to]) => ({ id: `${which}-${id}`, label, icon, href: `#/console/${to}` }));
  const curId = c.current[sub] || (c.nav.find(([, , , to]) => to === path) || c.nav[0])[0];
  return { brand: c.brand, nav: items, homeHref: `#/console/${which}`, currentHref: items.find((i) => i.id === `${which}-${curId}`).href };
}

export function Console({ parts = [], preset = {} }) {
  return route(parts.join('/') || 'compliance', preset);
}

function route(p, preset) {
  switch (p) {
    case 'compliance': return <ComplianceQueue />;
    case 'compliance/mine': return <ComplianceQueue tab="mine" />;
    case 'compliance/SCR-2291': return <ScreeningCase preset={preset} />;
    case 'compliance/customer': return <ComplianceCustomer />;
    case 'compliance/EDD-0331': return <EddCase preset={preset} />;
    case 'compliance/approval': return <FourEyes />;
    case 'compliance/BRE-0042': return <Breach />;
    case 'compliance/STR-0019': return <Reporting />;
    case 'support': return <SupportQueue preset={preset} />;
    case 'support/CT-10482': return <ContactCase preset={preset} />;
    case 'support/CT-10490': return <ContactUnconfirmed />;
    case 'support/customer': return <SupportCustomer preset={preset} />;
    case 'support/MC-0213': return <MoneyCase preset={preset} />;
    case 'support/correction': return <Correction />;
    case 'support/app/help': return <AppHelp preset={preset} />;
    case 'support/app/contact': return <AppContact preset={preset} />;
    case 'support/app/signin': return <AppSignIn preset={preset} />;
    case 'support/app/dispute': return <AppDispute />;
    case 'support/app/data': return <AppData />;
    case 'support/app/deposit': return <AppDeposit />;
    default: return <><Header title="Not designed yet" /><div className="lh-section"><EmptyState size="m" headingLevel={2} icon="inbox" title="This part of the console isn’t in the prototype" description="Queue, cases, customers, approvals and reporting are. Open them from the Sidebar." /></div></>;
  }
}

// A justification dialog: opening evidence or revealing identifiers records who looked, why and when.
function Justify({ isOpen, onClose, title, onDone }) {
  const [purpose, setPurpose] = useState(null);
  const [err, setErr] = useState('');
  return (
    <Modal isOpen={isOpen} onOpenChange={(o) => !o && onClose()} width="m">
      <Form onSubmit={(e) => { e.preventDefault(); if (!purpose) { setErr('Choose why you need it.'); return; } onDone(purpose); }}>
        <Dialog title={title} subtitle="Opening it records your name, the time and your reason in the case’s access trail."
          footer={<ButtonGroup><Button slot="close" variant="outlined" tone="secondary" size="m">Cancel</Button><Button type="submit" size="m">Open</Button></ButtonGroup>}>
          <Select label="Purpose" items={['Verify the match', 'Source of funds', 'Customer request', 'Regulator request']} selectedKey={purpose} onSelectionChange={(x) => { setPurpose(x); setErr(''); }} isInvalid={!!err} errorMessage={err} />
          <TextArea label="Note" optional />
        </Dialog>
      </Form>
    </Modal>
  );
}

// The case header of the Figma consoles: the title, then the Case meta row (Badges, the note, the actions at the end).
const CaseHeader = ({ title, badges, note, actions }) => (
  <>
    <Header title={title} />
    {(badges || note || actions) && (
      <div className="lh-section lh-case-meta">
        {badges}
        {note && <p className="text-body-small lh-secondary lh-case-note">{note}</p>}
        {actions && <div className="lh-case-actions">{actions}</div>}
      </div>
    )}
  </>
);
const Columns = ({ main, side }) => <div className="lh-section lh-console-grid"><div className="lh-stack lh-stack--16">{main}</div><div className="lh-stack lh-stack--16">{side}</div></div>;
const StatStrip = ({ children }) => <div className="lh-section lh-stat-row lh-stat-row--4">{children}</div>;
const CardActions = ({ children }) => <div className="lh-card-actions">{children}</div>;

/* ---------------- Compliance ---------------- */
function ComplianceQueue({ tab: initialTab = 'unclaimed' }) {
  const [tab, setTab] = useState(initialTab);
  const group = (title, tone, n, rows) => (
    <section className="lh-stack lh-stack--16" aria-label={title}>
      <h2 className="text-subtitle-small lh-group-head">{title} <Tone tone={tone}>{n}</Tone></h2>
      <div className="srn-card">
        {rows.map(([l, d, v, b, bt, to]) => <Item key={l} label={l} description={d} value={v} badge={<Tone tone={bt}>{b}</Tone>} onPress={to ? () => go(to) : () => toast(`${l} opens here`)} />)}
      </div>
    </section>
  );
  return (
    <>
      <Header title="Queue" />
      <div className="lh-section lh-case-meta">
        <p className="text-body-small lh-secondary lh-case-note">Intake healthy · last case received 2 min ago</p>
        <div className="lh-case-actions"><Button size="m" onPress={() => go('#/console/compliance/SCR-2291')}>Take next case</Button></div>
      </div>
      <StatStrip>
        <Stat value="4" description="1 awaiting approval">My open cases</Stat><Stat value="23" description="across 8 case types">Unclaimed</Stat>
        <Stat value="3" description="raised to an officer">At risk</Stat><Stat value="2" description="oldest 3 h">Awaiting my approval</Stat>
      </StatStrip>
      <div className="lh-section">
        <Tabs label="Cases" value={tab} onChange={setTab} items={[{ id: 'unclaimed', label: 'Unclaimed · 23' }, { id: 'mine', label: 'My cases · 4' }, { id: 'views', label: 'Saved views' }]}>
          {tab === 'views' ? <EmptyState title="No saved views" description="Filter the queue and choose Save view to keep it here." /> : (
            <div className="lh-stack lh-stack--16">
              <div className="lh-filter-row">
                {['All case types', 'All jurisdictions', 'All risk bands', 'All clock states'].map((f) => <Select key={f} aria-label={f} items={[f]} selectedKey={f} className="lh-filter-select" />)}
                <Button size="s" variant="ghost" tone="secondary" onPress={() => toast('View saved')}>Save view</Button>
              </div>
              {tab === 'mine' ? group('My cases', 'neutral', 4, [['Onboarding screening match', 'SCR-2291 · CUS-•••1904 · customer waiting', '3 h left', 'Customer waiting', 'red', '#/console/compliance/SCR-2291'], ['Enhanced due diligence', 'EDD-0331 · CUS-•••5512 · 2 of 3 documents in', '2 days left', 'Internal window', 'yellow', '#/console/compliance/EDD-0331'], ['Transaction monitoring alert', 'TM-8809 · awaiting approval', '5 days left', 'Awaiting approval', 'azure', '#/console/compliance/approval'], ['Complaint', 'CMP-0412 · linked to transaction TX-99812', '9 days left', 'Service target', 'neutral']]) : (
                <>
                  {group('At risk', 'red', 3, [['Breach event', 'BRE-0042 · UAE and Singapore · statutory', 'UAE: 14 h left', 'Statutory', 'red', '#/console/compliance/BRE-0042'], ['Data-subject request, erasure', 'DSR-0118 · CUS-•••7730 · statutory, Cayman', '2 days left', 'Statutory', 'red'], ['Onboarding screening match', 'SCR-2291 · CUS-•••1904 · customer waiting', '3 h left', 'Customer waiting', 'red', '#/console/compliance/SCR-2291']])}
                  {group('Approaching', 'yellow', 3, [['Residence mismatch', 'ONB-0074 · CUS-•••6620 · customer waiting', '20 h left', 'Customer waiting', 'yellow'], ['Enhanced due diligence', 'EDD-0331 · CUS-•••5512 · 2 of 3 documents in', '2 days left', 'Internal window', 'yellow', '#/console/compliance/EDD-0331'], ['Transaction monitoring alert', 'TM-8812 · rule TM-R14 v7', '3 days left', 'Internal target', 'neutral']])}
                  {group('Normal', 'neutral', 17, [['Ongoing re-screening hit', 'SCR-2288 · precautionary restriction in force', '6 days left', 'Internal target', 'neutral'], ['Complaint', 'CMP-0412 · linked to transaction TX-99812', '9 days left', 'Service target', 'neutral'], ['Transaction monitoring alert', 'TM-8809 · owned by Priya Nair', '5 days left', 'Awaiting approval', 'azure', '#/console/compliance/approval']])}
                </>
              )}
            </div>
          )}
        </Tabs>
      </div>
    </>
  );
}

const releaseActions = (to) => <><Button size="m" variant="ghost" tone="secondary" onPress={() => { toast('Case released to the queue'); go(to); }}>Release</Button><Button size="m" variant="outlined" tone="secondary" onPress={() => toast('Reassign opens a person picker')}>Reassign</Button></>;

function ScreeningCase({ preset }) {
  const [outcome, setOutcome] = useState(preset.outcome || null);
  const [reason, setReason] = useState('Date of birth differs');
  const [evidence, setEvidence] = useState(!!preset.justify);
  const [opened, setOpened] = useState(false);
  const [note, setNote] = useState('');
  const [done, setDone] = useState(false);
  if (done) return <><Header title="SCR-2291 · Onboarding screening match" /><div className="lh-section"><EmptyState size="m" headingLevel={2} icon="check-circle" title="SCR-2291 closed as a false positive" description="Daniel’s onboarding continues with no further manual step." action={<Button size="s" variant="outlined" tone="secondary" href="#/console/compliance">Back to the queue</Button>} /></div></>;
  return (
    <>
      <CaseHeader title="SCR-2291 · Onboarding screening match" badges={<><Tone tone="azure">In review</Tone><Tone tone="red">Customer waiting · 3 h left</Tone></>}
        note="Owned by you since 10:04am UTC · internal target, not a legal deadline" actions={releaseActions('#/console/compliance')} />
      <Columns
        main={<>
          <Card title="What fired" caption="screening-config v12">
            <Item label="List" description="OFAC SDN, refreshed 6:00am UTC Nov 24, 2026" />
            <Item label="Matched entity" description="Daniel R. Ramos · SDN-44120" />
            <Item label="Match score" description="Name 92 · date of birth 0 · nationality 0" value="87" />
          </Card>
          <Card title="Customer and matched entity, field by field">
            <Item label="Full name" description="Customer: Daniel Reyes Ramos · Match: Daniel R. Ramos" badge={<Tone>Similar</Tone>} />
            <Item label="Date of birth" description="Customer: Mar 14, 1991 · Match: Sep 2, 1964" badge={<Tone tone="red">Differs</Tone>} />
            <Item label="Nationality" description="Customer: Philippines · Match: Venezuela" badge={<Tone tone="red">Differs</Tone>} />
            <Item label="Residence" description="Customer: Singapore · Match: unknown" badge={<Tone>No data</Tone>} />
          </Card>
          <Card title="Evidence">
            <Item label="Passport" description={opened ? 'Sumsub · opened by you just now' : 'Sumsub · retrievable · opening it records your view'} badge={opened ? <Tone tone="azure">Opened</Tone> : null} onPress={() => setEvidence(true)} />
            <Item label="Proof of address" description="Reap · partner-held, no copy exists" onPress={() => toast('Request sent to Reap')} />
          </Card>
          <Card title="Case notes"><TextArea aria-label="Working note" placeholder="Add a working note" value={note} onChange={setNote} />{note && <CardActions><Button size="s" variant="outlined" tone="secondary" onPress={() => { toast('Note added'); setNote(''); }}>Add note</Button></CardActions>}</Card>
        </>}
        side={<>
          <Card title="Customer" caption="Lighthouse · read 10:04am UTC">
            <Item label="Name" value="Daniel R••• R•••s" /><Item label="Residence" description="Declared and verified" value="Singapore" /><Item label="Risk rating" description="Model v3, no override" value="Medium" /><Item label="Status" value="Onboarding blocked" />
            <CardActions><Button size="s" variant="outlined" tone="secondary" href="#/console/compliance/customer">Open customer view</Button></CardActions>
          </Card>
          <Card title="Decision">
            <RadioGroup label="Outcome" description={outcome ? undefined : 'Choosing an outcome shows what it requires.'} options={['True positive', 'False positive', 'Escalate']} value={outcome} onChange={setOutcome} />
            {outcome === 'False positive' && (
              <>
                <Select aria-label="Reason" label="Reason" items={['Date of birth differs', 'Nationality differs', 'Different person, other evidence']} selectedKey={reason} onSelectionChange={setReason} />
                <TextArea label="Detail" optional placeholder="Add detail if the reason needs it" />
                <Alert tone="info" title="This clears the last screening hold">Daniel’s onboarding continues with no further manual step.</Alert>
              </>
            )}
            {outcome === 'True positive' && <Alert tone="warning" title="This blocks the customer and opens a report">A true positive goes to an officer for approval (four eyes) before anything changes.</Alert>}
            {outcome === 'Escalate' && <TextArea label="Why escalate" />}
            <CardActions>
              <Button size="m" isDisabled={!outcome} onPress={() => {
                if (outcome === 'False positive') { setDone(true); toast('Decision recorded', 'success'); }
                else { toast(outcome === 'Escalate' ? 'Escalated to an officer' : 'Sent for approval'); go('#/console/compliance'); }
              }}>{outcome === 'False positive' ? 'Record false positive' : 'Record decision'}</Button>
            </CardActions>
          </Card>
        </>} />
      <Justify isOpen={evidence} onClose={() => setEvidence(false)} title="Open the passport?" onDone={() => { setEvidence(false); setOpened(true); toast('Passport opened · view recorded'); }} />
    </>
  );
}

function ComplianceCustomer() {
  const [reveal, setReveal] = useState(false);
  const [shown, setShown] = useState(false);
  return (
    <>
      <CaseHeader title="Customer CUS-•••5512" badges={<><Tone tone="green">Active</Tone><Tone tone="yellow">1 restriction in force</Tone></>} note="Every part shows its source and when it was read"
        actions={<Button size="m" variant="outlined" tone="secondary" onPress={() => (shown ? setShown(false) : setReveal(true))}>{shown ? 'Mask identifiers' : 'Reveal identifiers'}</Button>} />
      <StatStrip>
        <Stat value="High" description="Override by Sam Park · was Medium">Risk rating</Stat><Stat value="12,480.00" description="Ledger · read 10:21am UTC">Balance, USDC</Stat>
        <Stat value="300.00" description="1 card authorisation">Holds</Stat><Stat value="5" description="2 open, 3 closed">Cases</Stat>
      </StatStrip>
      <Columns
        main={<>
          <Card title="Profile" caption="Lighthouse identity record · read 10:21am UTC">
            <Item label="Name" value={shown ? 'Mei Lin Tan' : 'Mei Lin T••'} /><Item label="Date of birth" value={shown ? 'Jun 12, 1988' : '•• ••• 1988'} />
            <Item label="Residence" description="Declared and verified" value="Cayman Islands" /><Item label="Tax number" description={shown ? 'Revealed by you · recorded' : 'Masked until revealed'} value={shown ? 'KY 2210 4410' : '•••• 4410'} />
          </Card>
          <Card title="Verification and screening" caption="Sumsub · read 10:21am UTC">
            <Item label="Identity verification" description="Passport and selfie · Mar 4, 2024" value="Passed" /><Item label="Onboarding screening" description="Clear · Mar 4, 2024" badge={<Tone tone="green">Clear</Tone>} />
            <Item label="Re-screening" description="Hit dispositioned · Oct 2, 2026" badge={<Tone>False positive</Tone>} />
          </Card>
          <Card title="Cases" caption="Lighthouse case store · read 10:21am UTC">
            <Item label="EDD-0331 · Enhanced due diligence" description="Open · 2 of 3 documents in" badge={<Tone tone="azure">In review</Tone>} onPress={() => go('#/console/compliance/EDD-0331')} />
            <Item label="CMP-0398 · Complaint" description="Open · card declined abroad" badge={<Tone>Open</Tone>} />
            <Item label="SCR-2104 · Re-screening hit" description="Closed Oct 2, 2026 · false positive" badge={<Tone>Closed</Tone>} />
          </Card>
        </>}
        side={<>
          <Card title="Card and account" caption="Reap">
            <Alert tone="warning" title="Reap read failed" action={<Button size="s" variant="outlined" tone="secondary" onPress={() => toast('Reap still can’t be reached')}>Retry</Button>}>Showing the last known state from 3 h ago. Check again before deciding on card access.</Alert>
            <Item label="Card ••7712" description="Virtual · last known 7:18am UTC" value="Frozen" /><Item label="Account ••5512" description="Last known 7:18am UTC" value="Open" />
          </Card>
          <Card title="Restrictions in force" caption="Restriction engine · read 10:21am UTC">
            <Item label="Card freeze, precautionary" description="Cause: EDD-0331 · applied by Sam Park" badge={<Tone tone="green">Fully applied</Tone>} />
          </Card>
        </>} />
      <Justify isOpen={reveal} onClose={() => setReveal(false)} title="Reveal identifiers?" onDone={() => { setReveal(false); setShown(true); toast('Identifiers revealed · view recorded'); }} />
    </>
  );
}

function EddCase({ preset }) {
  const [outcome, setOutcome] = useState(preset.applied || preset.confirm ? 'Restrict' : null);
  const [restriction, setRestriction] = useState('Card freeze, precautionary');
  const [confirm, setConfirm] = useState(!!preset.confirm);
  const [applied, setApplied] = useState(!!preset.applied);
  return (
    <>
      <CaseHeader title="EDD-0331 · Enhanced due diligence" badges={<><Tone tone="azure">In review</Tone><Tone tone="yellow">Internal window · 2 days left</Tone></>} note="Owned by you · documents requested Nov 18, 2026"
        actions={releaseActions('#/console/compliance')} />
      {applied && <div className="lh-section"><Alert tone="danger" title="Restriction partially applied: card payments are still possible" action={<Button size="s" variant="outlined" tone="secondary" onPress={() => document.getElementById('legs')?.scrollIntoView()}>View legs</Button>}>The Lighthouse ledger hold is in force. The Reap card block failed and is retrying, and the operations team has been alerted.</Alert></div>}
      <Columns
        main={<>
          <Card title="What triggered it" caption="risk-config v8">
            <Item label="Trigger" description="Cumulative card spend above 50,000.00 in 30 days" /><Item label="Documents requested" description="Source of funds, bank statements, employment letter" />
            <Item label="Received" description="Bank statements, employment letter" value="2 of 3" />
          </Card>
          {applied && (
            <div id="legs"><Card title={`Restriction · ${restriction}`} caption="Applied 10:32am UTC by you">
              <Item label="Ledger hold" description="Lighthouse · outgoing transfers blocked" badge={<Tone tone="green">Applied</Tone>} />
              <Item label="Card authorisation block" description="Reap · partner leg, retrying every 5 min" badge={<Tone tone="red">Failed, retrying</Tone>} />
              <p className="text-body-small lh-secondary">What the customer can still do: card payments, receiving deposits, viewing balance.</p>
            </Card></div>
          )}
          <Card title="Customer" caption="Lighthouse · read 10:21am UTC">
            <Item label="Mei Lin T••" description="CUS-•••5512 · Cayman Islands" onPress={() => go('#/console/compliance/customer')} /><Item label="Risk rating" description="Override by Sam Park" value="High" />
          </Card>
        </>}
        side={
          <Card title="Decision">
            <RadioGroup label="Outcome" options={['Approve', 'Restrict', 'Exit the relationship']} value={outcome} onChange={setOutcome} isDisabled={applied} />
            {outcome === 'Restrict' && <Select aria-label="Restriction" label="Restriction" items={['Card freeze, precautionary', 'Outgoing transfers blocked', 'Full account freeze']} selectedKey={restriction} onSelectionChange={setRestriction} isDisabled={applied} />}
            {outcome === 'Exit the relationship' && <Alert tone="warning" title="Needs a second approver">An exit goes to an officer for approval before anything changes.</Alert>}
            <CardActions>
              <Button size="m" isDisabled={!outcome || applied} onPress={() => {
                if (outcome === 'Restrict') setConfirm(true);
                else if (outcome === 'Approve') { toast('Case approved and closed', 'success'); go('#/console/compliance'); }
                else { toast('Sent for approval'); go('#/console/compliance/approval'); }
              }}>{applied ? 'Decision recorded' : 'Record decision'}</Button>
            </CardActions>
          </Card>
        } />
      <Modal isOpen={confirm} onOpenChange={setConfirm} width="m">
        <Dialog title="Apply the restriction?" subtitle={`${restriction} runs in two places. Each leg reports back on its own.`}
          footer={<ButtonGroup><Button slot="close" variant="outlined" tone="secondary" size="m">Cancel</Button><Button size="m" onPress={() => { setConfirm(false); setApplied(true); toast('Restriction applied, 1 leg retrying'); }}>Apply</Button></ButtonGroup>}>
          <Item label="Ledger hold" description="Lighthouse · outgoing transfers blocked" /><Item label="Card authorisation block" description="Reap · partner leg" />
        </Dialog>
      </Modal>
    </>
  );
}

function FourEyes() {
  const [ret, setRet] = useState(false);
  const [reason, setReason] = useState('');
  return (
    <>
      <CaseHeader title="Approve a decision on EDD-0329" badges={<><Tone tone="azure">Awaiting your approval</Tone><Tone tone="yellow">Internal window · 1 day left</Tone></>} note="Submitted by Priya Nair at 9:12am UTC · the clock keeps running"
        actions={<><Button size="m" variant="outlined" tone="secondary" onPress={() => setRet(true)}>Return with reason</Button><Button size="m" onPress={() => { toast('Decision approved · passkey confirmed', 'success'); go('#/console/compliance'); }}>Approve</Button></>} />
      <Columns
        main={<>
          <Card title="Submitted decision" caption="Submitted 9:12am UTC">
            <Item label="Outcome" description="Exit the relationship" /><Item label="Rationale" description="Source of funds not provided after two reminders. Statements show pass-through transfers to unrelated third parties." /><Item label="Configuration" description="risk-config v8" />
          </Card>
          <Card title="Evidence Priya viewed" caption="Access trail">
            <Item label="Bank statements, Jun to Oct" description="Sumsub · viewed 8:40am UTC · purpose: source of funds" /><Item label="Employment letter" description="Sumsub · viewed 8:47am UTC" />
          </Card>
        </>}
        side={<>
          <Card title="Case as Priya saw it" caption="Snapshot at submission">
            <Item label="Customer" description="CUS-•••2287 · United Arab Emirates" /><Item label="Risk rating" description="Model v3" value="High" /><Item label="Restrictions in force" description="None" />
            <CardActions><Button size="s" variant="outlined" tone="secondary" href="#/console/compliance/EDD-0331">Open case</Button></CardActions>
          </Card>
          <Card title="Your queue"><Item label="2 approvals waiting" description="Oldest 3 h" onPress={() => go('#/console/compliance')} /></Card>
        </>} />
      <Modal isOpen={ret} onOpenChange={setRet}>
        <Form onSubmit={(e) => { e.preventDefault(); if (!reason.trim()) return; setRet(false); toast('Returned to Priya'); go('#/console/compliance'); }}>
          <Dialog title="Return to Priya?" subtitle="She gets your reason and the case goes back to her."
            footer={<ButtonGroup><Button slot="close" variant="outlined" tone="secondary" size="m">Cancel</Button><Button type="submit" size="m">Return</Button></ButtonGroup>}>
            <TextArea label="Reason" autoFocus value={reason} onChange={setReason} isRequired />
          </Dialog>
        </Form>
      </Modal>
    </>
  );
}

function Breach() {
  const [extracted, setExtracted] = useState(['UAE']);
  return (
    <>
      <CaseHeader title="BRE-0042 · Breach event" badges={<><Tone tone="azure">In review</Tone><Tone tone="red">Statutory</Tone></>} note="Owned by Sam Park · trigger set 9:10pm UTC Nov 23, 2026 by Sam Park"
        actions={<Button size="m" variant="outlined" tone="secondary" onPress={() => toast('Scope editor opens here')}>Revise scope</Button>} />
      <div className="lh-section"><Alert tone="danger" title="Next: notify the UAE Data Office in 14 h 20 min" action={<Button size="s" variant="outlined" tone="secondary" onPress={() => { setExtracted(['UAE', 'Singapore', 'Cayman Islands']); toast('Affected customers extracted'); }}>Extract affected customers</Button>}>72 hours from the trigger, due 9:10pm UTC Nov 26, 2026 (10:10pm Nov 26, 2026 your time).</Alert></div>
      <Columns
        main={<>
          <Card title="Clocks, one per jurisdiction" caption="Each runs from the trigger">
            <Item label="United Arab Emirates" description="UAE Data Office · 72 hours" value="14 h left" badge={<Tone tone="red">At risk</Tone>} />
            <Item label="Singapore" description="PDPC · 3 calendar days" value="2 days left" badge={<Tone tone="yellow">Approaching</Tone>} />
            <Item label="Cayman Islands" description="Ombudsman · 5 days · added to scope Nov 24, 2026" value="3 days left" badge={<Tone>Normal</Tone>} />
          </Card>
          <Card title="Scope revisions"><Item label="Cayman Islands added" description="8:02am UTC Nov 24, 2026 · Sam Park · clock runs from the trigger" /><Item label="Scope opened: UAE, Singapore" description="9:40pm UTC Nov 23, 2026 · Sam Park" /></Card>
        </>}
        side={<>
          <Card title="Trigger"><Item label="Event" description="Unauthorised access to a support export" /><Item label="Trigger time" description="Set by Sam Park" value="9:10pm UTC Nov 23, 2026" /></Card>
          <Card title="Affected customers">
            {[['UAE', 412, 'Extracted 9:30am UTC'], ['Singapore', 188], ['Cayman Islands', 57]].map(([j, n, when]) => <Item key={j} label={j} description={extracted.includes(j) ? (when || 'Extracted just now') : 'Not extracted yet'} value={String(n)} />)}
          </Card>
        </>} />
    </>
  );
}

function Reporting() {
  const [rec, setRec] = useState({ ref: '', date: 'Nov 24, 2026', body: 'Cayman Islands FRA' });
  const [filed, setFiled] = useState(false);
  const [err, setErr] = useState('');
  return (
    <>
      <CaseHeader title="STR-0019 · Suspicious activity report" badges={filed ? <Tone tone="green">Filed</Tone> : <><Tone tone="yellow">Generated</Tone><Tone tone="red">Not filed</Tone></>} note="Visible to the reporting group only · decision to report by Sam Park, Nov 22, 2026" />
      <Columns
        main={<>
          <Card title="Report" caption="goAML · generated 9:55am UTC Nov 24, 2026">
            <Item label="STR-0019.xml" description="sha256 9f2c…e41a · 48 KB" /><Item label="Downloaded" description="Sam Park · 9:57am UTC" />
            <CardActions><Button size="s" variant="outlined" tone="secondary" onPress={() => toast('STR-0019.xml downloaded · recorded')}>Download</Button></CardActions>
          </Card>
          <Card title="Filing record" caption="Saved records can’t be changed">
            {filed ? <Item label={rec.ref} description={`${rec.body} · ${rec.date}`} badge={<Tone tone="green">Recorded</Tone>} /> : (
              <Form onSubmit={(e) => { e.preventDefault(); if (!rec.ref.trim()) { setErr('Enter the reference the FRA gave you.'); return; } setFiled(true); toast('Filing recorded', 'success'); }} className="lh-stack">
                <TextField label="FRA reference" placeholder="FRA-2026-11-04417" value={rec.ref} onChange={(x) => { setRec({ ...rec, ref: x }); setErr(''); }} isInvalid={!!err} errorMessage={err} />
                <TextField label="Filed on" value={rec.date} onChange={(x) => setRec({ ...rec, date: x })} />
                <Select label="Filed with" items={['Cayman Islands FRA', 'UAE FIU', 'Singapore STRO']} selectedKey={rec.body} onSelectionChange={(x) => setRec({ ...rec, body: x })} />
                <CardActions><Button type="submit" size="m">Save filing record</Button></CardActions>
              </Form>
            )}
          </Card>
        </>}
        side={<>
          <Card title="Status">
            <Item label="Preparing" description="Mandatory data complete · 9:40am Nov 24, 2026" badge={<Tone tone="green">Done</Tone>} /><Item label="Generated" description="9:55am Nov 24, 2026" badge={<Tone tone="green">Done</Tone>} />
            <Item label="Filed and recorded" description={filed ? 'Just now' : 'Waiting for the filing record'} badge={<Tone tone={filed ? 'green' : 'red'}>{filed ? 'Done' : 'Outstanding'}</Tone>} />
          </Card>
          <Card title="Linked case"><Item label="TM-8790 · Transaction monitoring alert" description="Escalated by Priya Nair · Nov 21, 2026" /></Card>
        </>} />
    </>
  );
}

/* ---------------- Support ---------------- */
const QUEUE_TABS = [{ id: 'all', label: 'All' }, { id: 'contacts', label: 'Contacts' }, { id: 'money', label: 'Money cases' }, { id: 'partner', label: 'Partner-late' }];
function SupportQueue({ preset }) {
  const [tab, setTab] = useState('all');
  const [owner, setOwner] = useState('Anyone');
  const [state, setState] = useState(preset.queue || 'live');
  const LABELS = ['Close to breach', 'Waiting on support', 'Waiting on partners', 'Waiting on customers'];
  const open = (to, l) => (to ? () => go(to) : () => toast(`${l} opens here`));
  const show = (k) => tab === 'all' || tab === k;
  return (
    <>
      <Header title="Queue" />
      <StatStrip>
        {state === 'error' ? LABELS.map((l) => <Stat key={l} value="—">{l}</Stat>)
          : state === 'empty' ? LABELS.map((l) => <Stat key={l} value="0" description="Nothing waiting">{l}</Stat>)
            : <><Stat value="5" description="Reply due within 1 h">Close to breach</Stat><Stat value="21" description="Oldest 5 h">Waiting on support</Stat><Stat value="9" description="3 past the partner's commitment">Waiting on partners</Stat><Stat value="14" description="Clocks paused">Waiting on customers</Stat></>}
      </StatStrip>
      <div className="lh-section">
        <Tabs label="Queue" value={tab} onChange={setTab} items={QUEUE_TABS}>
          <div className="lh-stack lh-stack--16">
            <div className="lh-filter-row"><Select label="Owner" items={['Anyone', 'You', 'Unassigned']} selectedKey={owner} onSelectionChange={setOwner} className="lh-filter-select" /></div>
            {state === 'error' ? <Alert tone="danger" title="The queue couldn’t load" action={<Button size="s" variant="outlined" tone="secondary" onPress={() => setState('live')}>Retry</Button>}>This isn’t an empty queue: work may be waiting. Last loaded at 10:12am UTC. If retrying doesn’t help, tell the operations lead.</Alert>
              : state === 'empty' ? (
                <Card title="Nothing in the queue" caption="No contacts or money cases are waiting. New ones appear here as they arrive, with the one closest to its deadline first.">
                  <p className="lh-case-meta-inline text-body-small lh-secondary"><Tone tone="green">Live</Tone> Updated 10:21am UTC</p>
                </Card>
              ) : (
                <>
                  {(show('contacts') || show('money')) && (
                    <Card title="Close to breach" caption="Ordered by time left against each commitment">
                      {show('contacts') && <Item label="CT-10482 · Withdrawal hasn’t arrived" description="Mei Lin T•• · 3 contacts grouped · with you" value="1 h 20 min" badge={<Tone tone="azure">With support</Tone>} onPress={open('#/console/support/CT-10482')} />}
                      {show('contacts') && <Item label="CT-10477 · Card declined abroad" description="Jonas W•• · unassigned" value="42 min" badge={<Tone>Received</Tone>} onPress={open(null, 'CT-10477')} />}
                      {show('money') && <Item label="MC-0213 · Reported missing deposit" description="Owner Priya Nair · USDC on Solana · 2 days" value="Due today" badge={<Tone tone="yellow">Money case</Tone>} onPress={open('#/console/support/MC-0213')} />}
                    </Card>
                  )}
                  {show('partner') && (
                    <Card title="Waiting on partners" caption="Partner health: Reap degraded since 8:40am UTC">
                      <Item label="PE-0091 · Reap · card authorisation stuck" description="Raised 2 days ago · committed response 24 h" value="Partner-late" badge={<Tone tone="red">Partner-late</Tone>} onPress={open(null, 'PE-0091')} />
                      {tab === 'all' && <Item label="PE-0094 · Ramp provider · SEPA return" description="Raised 6 h ago · committed response 1 business day" badge={<Tone>Inside commitment</Tone>} onPress={open(null, 'PE-0094')} />}
                      {tab === 'all' && <Item label="PE-0095 · Sumsub · verification session stuck" description="Raised 3 h ago · committed response 4 h" badge={<Tone>Inside commitment</Tone>} onPress={open(null, 'PE-0095')} />}
                    </Card>
                  )}
                  {show('contacts') && (
                    <Card title="Waiting on customers" caption="Clocks paused until the customer replies">
                      <Item label="CT-10431 · Statement for a visa application" description="Asked for the date range · 1 day ago" value="Closes in 6 days" onPress={open(null, 'CT-10431')} />
                      <Item label="CT-10418 · Change of address" description="Told where to update it in the app · 2 days ago" value="Closes in 5 days" onPress={open(null, 'CT-10418')} />
                    </Card>
                  )}
                </>
              )}
          </div>
        </Tabs>
      </div>
    </>
  );
}

const THREAD = [
  ['Mei Lin T••', '6:04pm Nov 22, 2026', 'I sent 2,000 USDC to my bank on Friday and it still isn’t there. Where is it?', 'customer'],
  ['Priya Nair', '6:30pm Nov 22, 2026', 'Thanks, Mei Lin. The transfer has left Lighthouse and is with our banking partner. We’ll update you by Monday.', 'sent'],
  ['Priya Nair', '6:31pm Nov 22, 2026', 'Ramp ref RMP-55102. Bank leg not confirmed yet. Re-check on Monday.', 'note'],
  ['Mei Lin T••', 'Today 9:12am', 'It’s Monday and still nothing. This is the third time I’m asking.', 'customer'],
];
// Serenity Message (author on, time on): the author line above the bubble, the text and the time inside it; solid for the
// viewer's own side (the agent in the consoles, the customer in the app), subtle for the other side.
const MSG_TAG = { sent: 'Sent · in message center', note: 'Internal note · never sent' };
function Thread({ items, own = ['sent', 'note'] }) {
  return (
    <ol className="lh-thread">
      {items.map(([who, when, text, kind], i) => (
        <li key={i} className="srn-message">
          <p className="text-body-small srn-message-author">{who}{MSG_TAG[kind] ? ` · ${MSG_TAG[kind]}` : ''}</p>
          <div className={cx('srn-message-bubble', own.includes(kind) ? 'is-solid' : 'is-subtle')}>
            <p className="text-body-medium">{text}</p>
            <p className="text-body-small srn-message-time">{when}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

// 2.0 Contact (and 2.0.b Escalate, 5.0 Resolve, 7.0 Data request): the conversation, the reply, and on the side the
// identity, what the app attached, where the money is and the customer as they see it.
function ContactCase({ preset = {} }) {
  const [msgs, setMsgs] = useState(THREAD);
  const [reply, setReply] = useState('');
  const [dialog, setDialog] = useState(preset.dialog || null);
  const [status, setStatus] = useState('With support');
  const [decision, setDecision] = useState('Convert to a complaint');
  const add = (kind) => { if (!reply.trim()) { toast('Write the reply first'); return; } setMsgs([...msgs, ['Priya Nair', 'Just now', reply.trim(), kind]]); setReply(''); toast(kind === 'note' ? 'Note added' : 'Reply sent'); };
  const close = (o) => !o && setDialog(null);
  return (
    <>
      <CaseHeader title="Withdrawal hasn’t arrived" badges={<><Tone tone="azure">{status}</Tone><Tone tone="yellow">Reply due in 1 h 20 min</Tone></>} note="CT-10482 · owned by you · 2 earlier contacts grouped"
        actions={<><Button size="m" variant="ghost" tone="secondary" onPress={() => setDialog('escalate')}>Escalate</Button><Button size="m" variant="outlined" tone="secondary" onPress={() => setDialog('resolve')}>Resolve</Button></>} />
      <Columns
        main={<>
          <Card title="Conversation" caption="Every reply also appears in the customer’s message center"><Thread items={msgs} /></Card>
          <Card title="Reply">
            <Select label="Approved text" items={['Withdrawal in recovery · bank leg pending', 'Withdrawal completed', 'Bank details wrong', 'Data request received']} defaultSelectedKey="Withdrawal in recovery · bank leg pending" onSelectionChange={(k) => k === 'Data request received' && setDialog('data')} />
            <TextArea label="Message to Mei Lin" placeholder="Write a reply" value={reply} onChange={setReply} rows={3} description="Don’t promise a timeline, refund or outcome that isn’t recorded. Never ask for a password, code or card number." />
            <CardActions>
              <Button size="m" variant="ghost" tone="secondary" onPress={() => add('note')}>Add internal note</Button>
              <Button size="m" variant="outlined" tone="secondary" onPress={() => { setStatus('Waiting for customer'); toast('Asked for the bank transfer reference'); }}>Ask for information</Button>
              <Button size="m" onPress={() => add('sent')}>Send reply</Button>
            </CardActions>
          </Card>
        </>}
        side={<>
          <Card title="Identity"><Item label="Confirmed account holder" description="Sent from a signed-in session" badge={<Tone tone="green">Confirmed</Tone>} onPress={() => toast('Session details open here')} /></Card>
          <Card title="Attached by the app" caption="Shown to Mei Lin before she sent it">
            <Item label="Withdrawal WD-•••3381" description="2,000.00 USDC to bank ••4471" value="Nov 21, 2026" onPress={() => toast('Withdrawal details open here')} />
            <Item label="Viewed from" description="Withdrawal details" onPress={() => toast('The screen she wrote from')} />
          </Card>
          <Card title="Where the money is">
            <Item label="Last known" description="Sent to the ramp provider · 4:02pm UTC Nov 21, 2026" badge={<Tone tone="yellow">In transit</Tone>} onPress={() => toast('Ledger entry opens here')} />
            <Item label="Fresh status" description="Ramp provider · requested 10:14am UTC" badge={<Tone tone="yellow">Bank leg pending</Tone>} onPress={() => toast('Partner status opens here')} />
            <CardActions><Button size="m" variant="outlined" tone="secondary" onPress={() => toast('Status re-checked · bank leg still pending')}>Re-check status</Button><Button size="m" variant="ghost" tone="secondary" onPress={() => toast('Escalated to the ramp provider')}>Escalate to partner</Button></CardActions>
          </Card>
          <Card title="Customer" caption="As Mei Lin sees it">
            <Item label="Can send and receive" description="No restrictions shown to the customer" onPress={() => go('#/console/support/customer')} />
            <Item label="Balance" description="Available" value="10,480.00 USDC" onPress={() => go('#/console/support/customer')} />
            <Item label="Card ••7712" description="Virtual" value="Active" onPress={() => go('#/console/support/customer')} />
            <CardActions><Button size="s" variant="outlined" tone="secondary" href="#/console/support/customer">Open customer view</Button></CardActions>
          </Card>
        </>} />
      <Modal isOpen={dialog === 'escalate'} onOpenChange={close} width="m">
        <Dialog title="Escalate to compliance" subtitle="Compliance takes it from here. You’ll see that it was received, and nothing about what happens next."
          footer={<ButtonGroup><Button slot="close" variant="outlined" tone="secondary" size="m">Cancel</Button><Button size="m" onPress={() => { setDialog(null); setStatus('With compliance'); toast('Escalated to compliance'); }}>Escalate</Button></ButtonGroup>}>
          <TextArea label="Note for compliance" placeholder="What the customer said and why it needs compliance" />
          <Select label="Approved text to send Mei Lin" items={['We’re reviewing your request', 'We need a little more time']} defaultSelectedKey="We’re reviewing your request" />
        </Dialog>
      </Modal>
      <Modal isOpen={dialog === 'resolve'} onOpenChange={close} width="m">
        <Dialog title="Resolve CT-10482"
          footer={<ButtonGroup><Button slot="close" variant="outlined" tone="secondary" size="m">Cancel</Button><Button size="m" onPress={() => { setDialog(null); setStatus(decision === 'Convert to a complaint' ? 'Complaint CMP-0412' : 'Resolved'); toast(decision === 'Convert to a complaint' ? 'Converted to complaint CMP-0412 and resolved' : 'Contact resolved · reopen window 7 days'); }}>{decision === 'Convert to a complaint' ? 'Convert and resolve' : 'Resolve'}</Button></ButtonGroup>}>
          <Select label="Outcome" items={['Customer unhappy with delay', 'Answered', 'Fixed for the customer']} defaultSelectedKey="Customer unhappy with delay" />
          <Alert tone="info" title="Is this a complaint?">This outcome suggests dissatisfaction. Mei Lin asked three times. If it’s a complaint, its clock starts at her first message on 6:04pm Nov 22, 2026.</Alert>
          <RadioGroup label="Decision" options={['Convert to a complaint', 'Not a complaint']} value={decision} onChange={setDecision} description={decision === 'Convert to a complaint' ? 'Mei Lin gets the complaint reference and when to expect a response.' : undefined} />
        </Dialog>
      </Modal>
      <Modal isOpen={dialog === 'data'} onOpenChange={close} width="m">
        <Dialog title="Record a data request"
          footer={<ButtonGroup><Button slot="close" variant="outlined" tone="secondary" size="m">Cancel</Button><Button size="m" onPress={() => { setDialog(null); toast('Data request recorded · DSR-0121'); }}>Record request</Button></ButtonGroup>}>
          <RadioGroup label="Mei Lin asked to" options={['Get a copy of her data', 'Correct her data', 'Delete her data']} defaultValue="Delete her data" />
          <Item label="Received" description="Mei Lin’s message · today, 9:12am · the clock starts here" />
          <Select label="Approved reply" items={['Data request received']} defaultSelectedKey="Data request received" />
          <p className="text-body-small lh-secondary">Don’t fulfil it or say what will be deleted or kept. The data protection team answers that, including what must be kept by law.</p>
        </Dialog>
      </Modal>
    </>
  );
}

// 2.0.a Not confirmed: a contact from outside the app; account details stay hidden until re-verification matches.
function ContactUnconfirmed() {
  const [sent, setSent] = useState(false);
  const [started, setStarted] = useState(false);
  const [taken, setTaken] = useState(false);
  return (
    <>
      <CaseHeader title="Lost my phone, can’t sign in" badges={<><Tone>{taken ? 'With you' : 'Received'}</Tone><Tone tone="yellow">Not confirmed</Tone></>} note="CT-10490 · sent from the sign-in screen · reply due in 3 h"
        actions={!taken && <Button size="m" onPress={() => { setTaken(true); toast('CT-10490 is yours'); }}>Take</Button>} />
      <div className="lh-section"><Alert tone="warning" title="Not confirmed as the account holder">Account details stay hidden until re-verification matches. Reply neutrally, and never ask for a password, code, card number or other secret.</Alert></div>
      <Columns
        main={<>
          <Card title="Conversation"><Thread items={[['m••••@proton.me', 'Today 7:48am', 'I lost my phone with the authenticator app and I can’t sign in. Please help, my card is on it.', 'customer'], ...(sent ? [['Priya Nair', 'Just now', 'We’ve sent you a secure link to confirm it’s you. It works for 24 hours.', 'sent']] : [])]} /></Card>
          <Card title="Reply">
            <Select label="Approved text" items={['Lost second factor · neutral reply', 'Forgot password · neutral reply']} defaultSelectedKey="Lost second factor · neutral reply" />
            <TextArea label="Message" placeholder="Write a reply" rows={3} />
            <CardActions><Button size="m" onPress={() => { setSent(true); toast('Reply sent'); }}>Send reply</Button></CardActions>
          </Card>
        </>}
        side={<>
          <Card title="Identity" caption="Only re-verification with Sumsub confirms the sender">
            <Item label="Confirmation" description="Contact from outside the app" value="Not confirmed" />
            <Item label="Re-verification" description={started ? 'Link sent by email, expires in 24 h' : 'Not sent yet'} value={started ? 'Link sent' : 'Not started'} />
            {!started && <CardActions><Button size="m" onPress={() => { setStarted(true); toast('Re-verification link sent'); }}>Start re-verification</Button></CardActions>}
          </Card>
          <Card title="Customer" caption="Appears once the contact is confirmed." />
          <Card title="If the card is at risk" caption="Treat a suspected takeover as urgent. The customer can freeze the card in the app once signed in." />
        </>} />
    </>
  );
}

// 3.0 Customer view (and 6.0 Start a dispute, 6.0.a Not available): what the customer sees, worded as in the app.
function SupportCustomer({ preset = {} }) {
  const [dispute, setDispute] = useState(preset.dispute || null);
  const [reveal, setReveal] = useState(false);
  const [shown, setShown] = useState(false);
  return (
    <>
      <CaseHeader title="Mei Lin T••" badges={<Tone tone="green">Confirmed</Tone>} note="CUS-•••5512 · worded as the customer sees it · every view is logged"
        actions={<Button size="m" variant="outlined" tone="secondary" onPress={() => (shown ? setShown(false) : setReveal(true))}>{shown ? 'Mask identifiers' : 'Reveal identifiers'}</Button>} />
      <StatStrip>
        <Stat value="10,480.00" description="USDC · ledger · read 10:21am UTC">Available balance</Stat><Stat value="2,000.00" description="1 withdrawal to bank">In transit</Stat>
        <Stat value="1" description="3 messages grouped">Open contacts</Stat><Stat value="0" description="None open">Complaints and disputes</Stat>
      </StatStrip>
      <Columns
        main={<>
          <Card title="What Mei Lin can do now">
            <Item label="Send and receive money" badge={<Tone tone="green">Available</Tone>} /><Item label="Pay with the card" badge={<Tone tone="green">Available</Tone>} /><Item label="Withdraw to a bank" description="1 withdrawal in recovery" badge={<Tone tone="green">Available</Tone>} />
          </Card>
          <Card title="Recent transactions" caption="States as shown in the app">
            <Item label="Withdrawal to bank ••4471" description="Nov 21, 2026 · bank leg pending" value="−2,000.00" badge={<Tone tone="yellow">In recovery</Tone>} onPress={() => go('#/console/support/CT-10482')} />
            <Item label="Card · Grab Singapore" description="Nov 20, 2026 · completed" value="−18.40" onPress={() => setDispute('start')} />
            <Item label="Card · Apple.com" description="Today · pending" value="−9.99" onPress={() => setDispute('na')} />
            <Item label="Deposit · USDC on Solana" description="Nov 18, 2026 · completed" value="+3,500.00" />
          </Card>
          <Card title="What Mei Lin has been told" caption="Message center">
            <Item label="Support reply" description="6:30pm Nov 22, 2026 · CT-10482" onPress={() => go('#/console/support/CT-10482')} /><Item label="Withdrawal is taking longer" description="9:00am Nov 22, 2026 · automatic" />
          </Card>
        </>}
        side={<>
          <Card title="Cards" caption="Reap">
            <Alert tone="warning" title="Reap can’t be reached" action={<Button size="s" variant="outlined" tone="secondary" onPress={() => toast('Still unreachable')}>Retry</Button>}>Card states last refreshed 7:18am UTC, 3 h ago.</Alert>
            <Item label="Card ••7712" description="Virtual · last refreshed 7:18am UTC" value="Active" />
          </Card>
          <Card title="Profile" caption="Identifiers masked until revealed">
            <Item label="Email" description={shown ? 'meilin.tan@proton.me' : 'm••••@proton.me'} /><Item label="Phone" description={shown ? '+65 9184 4410' : '+65 •••• 4410'} /><Item label="Residence" description="Singapore" />
          </Card>
          <Card title="Contacts and cases">
            <Item label="CT-10482 · Withdrawal hasn’t arrived" description="With you · 3 messages" badge={<Tone tone="azure">With support</Tone>} onPress={() => go('#/console/support/CT-10482')} />
            <Item label="CT-10211 · Card limit question" description="Closed Oct 3, 2026" badge={<Tone>Closed</Tone>} />
          </Card>
        </>} />
      <Modal isOpen={!!dispute} onOpenChange={(o) => !o && setDispute(null)} width="m">
        {dispute === 'start' ? (
          <Dialog title="Start a dispute"
            footer={<ButtonGroup><Button slot="close" variant="outlined" tone="secondary" size="m">Cancel</Button><Button size="m" onPress={() => { setDispute(null); toast('Dispute started · Mei Lin signs it in the app'); }}>Start dispute</Button></ButtonGroup>}>
            <Item label="Card · Grab Singapore" description="Nov 20, 2026 · cleared · card ••7712" value="−18.40" badge={<Tone>142 days left</Tone>} />
            <Select label="Reason" items={['Charged more than once', 'Didn’t receive the goods', 'Amount is wrong']} defaultSelectedKey="Charged more than once" />
            <TextArea label="What Mei Lin told you" placeholder="In her words" />
            <Alert tone="info" title="Mei Lin signs it">This reason needs Mei Lin’s signature. She’ll get it in the app, and you can’t sign for her. Don’t promise an outcome: tell her the dispute is with our card partner.</Alert>
          </Dialog>
        ) : (
          <Dialog title="Start a dispute"
            footer={<ButtonGroup><Button slot="close" variant="outlined" tone="secondary" size="m">Cancel</Button><Button size="m" isDisabled>Start dispute</Button></ButtonGroup>}>
            <Item label="Card · Apple.com" description="Today · pending · card ••7712" value="−9.99" />
            <Alert tone="warning" title="This payment can’t be disputed yet">It’s still pending. Mei Lin can dispute it once it clears, for up to 180 days.</Alert>
          </Dialog>
        )}
      </Modal>
      <Justify isOpen={reveal} onClose={() => setReveal(false)} title="Reveal identifiers?" onDone={() => { setReveal(false); setShown(true); toast('Identifiers revealed · view recorded'); }} />
    </>
  );
}

// 4.0 Money case (and 4.0.a Request correction).
function MoneyCase({ preset = {} }) {
  const [requested, setRequested] = useState(false);
  const [dialog, setDialog] = useState(preset.correction ? 'correction' : null);
  const [outcome, setOutcome] = useState(null);
  return (
    <>
      <CaseHeader title="Reported missing deposit" badges={<><Tone>Owned by Priya Nair</Tone><Tone tone="yellow">{requested ? 'Correction requested' : 'Correction to request'}</Tone></>} note="MC-0213 · opened Nov 22, 2026 · customer told a named person holds it"
        actions={<><Button size="m" variant="ghost" tone="secondary" onPress={() => toast('Reassign opens a person picker')}>Reassign</Button><Button size="m" variant="outlined" tone="secondary" onPress={() => (outcome ? (toast('Money case closed'), go('#/console/support')) : toast('Choose an outcome first'))}>Close with outcome</Button></>} />
      <Columns
        main={<>
          <Card title="What the customer reported" caption="From the funding journey · 11:40am UTC Nov 22, 2026">
            <Item label="Network" description="USDC on Solana" /><Item label="Transaction reference" description="5hT9…aQ2e" /><Item label="Amount" description="1,250.00 USDC" />
          </Card>
          <Card title="Where the money is">
            <Item label="Last known" description="Not seen by Lighthouse · 11:40am UTC Nov 22, 2026" badge={<Tone>Not located</Tone>} />
            <Item label="Fresh status" description="Custody partner · 10:14am UTC · received to the deposit address" badge={<Tone tone="green">Located</Tone>} />
            <p className="text-body-small lh-secondary">The platform didn’t credit it automatically: the memo was missing. A correction is due.</p>
            <CardActions>
              <Button size="m" variant="outlined" tone="secondary" onPress={() => toast('Status re-checked · still located')}>Re-check status</Button>
              <Button size="m" isDisabled={requested} onPress={() => setDialog('correction')}>{requested ? 'Correction requested' : 'Request correction'}</Button>
            </CardActions>
          </Card>
        </>}
        side={<>
          <Card title="Partner escalation" caption="PE-0097 · Reap custody">
            <Item label="Raised" description="2:02pm UTC Nov 22, 2026 by Priya Nair" /><Item label="Partner reference" description="REAP-77410" /><Item label="Committed response" description="24 h" value="Answered" badge={<Tone>Inside commitment</Tone>} />
          </Card>
          {requested && <Card title="Correction"><Item label="Credit 1,250.00 USDC to the customer" description="Waiting for a second approver" badge={<Tone tone="azure">Awaiting approval</Tone>} onPress={() => go('#/console/support/correction')} /></Card>}
          <Card title="Outcome" caption="Required to close">
            <RadioGroup aria-label="Outcome" options={['Credited or returned', 'Received but not creditable', 'Never received']} value={outcome} onChange={setOutcome} />
          </Card>
        </>} />
      <Modal isOpen={dialog === 'correction'} onOpenChange={(o) => !o && setDialog(null)} width="m">
        <Dialog title="Request a correction" subtitle="Corrections post as reversal entries. A second person approves before anything posts, and you can’t approve your own."
          footer={<ButtonGroup><Button slot="close" variant="outlined" tone="secondary" size="m">Cancel</Button><Button size="m" onPress={() => { setDialog(null); setRequested(true); toast('Correction sent for approval · passkey confirmed'); }}>Verify and request</Button></ButtonGroup>}>
          <NumberField label="Amount, USDC" defaultValue={1250} formatOptions={{ minimumFractionDigits: 2 }} />
          <Select label="Direction" items={['Credit to the customer', 'Debit from the customer']} defaultSelectedKey="Credit to the customer" />
          <Select label="Reason code" items={['Deposit received without memo', 'Duplicate credit', 'Wrong network']} defaultSelectedKey="Deposit received without memo" />
          <p className="text-body-small lh-secondary">Evidence attached: MC-0213, custody partner status 10:14am UTC, PE-0097.</p>
        </Dialog>
      </Modal>
    </>
  );
}

// 4.0.b Correction to approve: the four-eyes approval by someone who wasn’t on the case.
function Correction() {
  return (
    <>
      <CaseHeader title="Approve a correction for MC-0213" badges={<Tone tone="azure">Awaiting your approval</Tone>} note="Requested by Priya Nair at 10:31am UTC · you weren’t involved in this case"
        actions={<><Button size="m" variant="outlined" tone="secondary" onPress={() => { toast('Returned to Priya with your reason'); go('#/console/support'); }}>Reject with reason</Button><Button size="m" onPress={() => { toast('Correction posted · passkey confirmed', 'success'); go('#/console/support'); }}>Approve</Button></>} />
      <Columns
        main={<>
          <Card title="Correction">
            {[['Amount', '1,250.00 USDC'], ['Direction', 'Credit to the customer'], ['Reason code', 'Deposit received without memo'], ['Posts as', 'Reversal entry attached to the deposit']].map(([l, d]) => <Item key={l} label={l} description={d} />)}
          </Card>
          <Card title="Evidence">
            {[['Custody partner status', 'Received to the deposit address · 10:14am UTC'], ['Partner escalation PE-0097', 'Answered by Reap inside its commitment'], ['Customer report', 'USDC on Solana · 5hT9…aQ2e']].map(([l, d]) => <Item key={l} label={l} description={d} />)}
          </Card>
        </>}
        side={<>
          <Card title="Customer"><Item label="Mei Lin T••" description="CUS-•••5512" /><Item label="Balance after posting" description="11,730.00 USDC" /></Card>
          <Card title="Before you approve" caption="Approving asks for your passkey. The customer sees the correction attached to the deposit it corrects." />
        </>} />
    </>
  );
}

/* ---------------- Customer app (what support hands off to) ---------------- */
// Figma Support console 2.0–2.4: the customer's own app (its Sidebar, no item current), and 3.0–3.2: sign-in and recovery,
// a full-focus page with the Lighthouse wordmark.
const Meta = ({ badge, note }) => (
  <div className="lh-section lh-case-meta">
    <Tone tone={badge[1]}>{badge[0]}</Tone>
    <p className="text-body-small lh-secondary lh-case-note">{note}</p>
  </div>
);
const Single = ({ children }) => <div className="lh-section lh-stack lh-stack--16 lh-app-frame">{children}</div>;
const ATTACHED = <Item label="Withdrawal to bank ••4471" description="2,000.00 USDC · Nov 21, 2026" badge={<Tone>Attached</Tone>} onPress={() => toast('Withdrawal details open here')} />;

// 2.0 Get help, 2.0.a Not sent.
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
              <Button size="m" onPress={() => { if (!msg.trim()) { toast('Write a few words first'); return; } setFailed(false); go('#/console/support/app/contact'); }}>Send message</Button>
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

// 2.1 Contact thread and its states: Default (received), 2.1.a Waiting for you, 2.1.b Reply late, 2.1.c Resolved,
// 2.1.d Now a complaint.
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

// 2.2 Sign your dispute.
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
            <div className="lh-case-actions"><Button size="m" variant="ghost" tone="secondary" onPress={() => go('#/console/support/app/help')}>Something’s wrong</Button><Button size="m" isDisabled={signed} onPress={() => { setSigned(true); toast('Dispute signed and sent', 'success'); }}>{signed ? 'Signed and sent' : 'Sign and send'}</Button></div>
          </div>
        </Card>
      </Single>
    </>
  );
}

// 2.3 Data request received.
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

// 2.4 Missing deposit: a named person holds it.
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

// 3.0 Sign in (3.0.a contact support, 3.0.b forgot password), 3.1 Contact acknowledged, 3.2 Recovery (3.2.a complete,
// 3.2.b not confirmed, 3.2.c link expired). The same text whether or not an account exists for the email.
const SIGNIN_STEP = { signin: 'signin', contact: 'contact', forgot: 'contact', ack: 'ack', confirm: 'confirm', done: 'done', failed: 'failed', expired: 'expired' };
function AppSignIn({ preset = {} }) {
  const [step, setStep] = useState(SIGNIN_STEP[preset.signin] || 'signin');
  const [what, setWhat] = useState(preset.signin === 'forgot' ? 'I forgot my password' : 'I lost my phone or second factor');
  const h = (t) => <h1 className="text-subtitle-large lh-signin-title">{t}</h1>;
  const p = (t) => <p className="text-body-medium lh-secondary">{t}</p>;
  let body;
  if (step === 'signin') body = (<>{h('Sign in')}<TextField label="Email" size="l" defaultValue="m••••@proton.me" /><TextField label="Password" size="l" type="password" defaultValue="••••••••••" /><Button size="l" onPress={() => toast('That password doesn’t match. Try again or contact support.')}>Sign in</Button>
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
      <a href="#/console/support" className="lh-signin-brand text-subtitle-small">Lighthouse</a>
      <div key={step} className="lh-signin-panel motion-navigate-fade">{body}</div>
    </main>
  );
}
