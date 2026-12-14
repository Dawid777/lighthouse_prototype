import React, { useState } from 'react';
import { Form, MenuTrigger } from 'react-aria-components';
import { Button, ButtonGroup, ButtonIcon, cx } from '../serenity/Button.jsx';
import { TextField, Select, TextArea, NumberField, DatePicker } from '../serenity/Fields.jsx';
import { parseDate } from '@internationalized/date';
import { Dialog, Modal, Popover, Menu, MenuItem, toast } from '../serenity/Overlays.jsx';
import { DescriptionList, EmptyState, Avatar } from '../serenity/Content.jsx';
import { Banner } from '../serenity/Status.jsx';
import { Icon, Logo } from '../icons.jsx';
import { Header, Tone, Card, Item, RadioGroup, Table, SegmentedControl, TabNav, TabPanelOf, Pagination, H2 } from '../serenity/Data.jsx';

// The internal consoles (Figma: Compliance console 471:7471, Support console 474:7471) at #/... and
// #/...: each draws the app shell with its own Sidebar (CONSOLES). Support also holds the customer-app
// screens it hands off to (#/app/...), drawn in the customer's own app shell.
const go = (h) => { location.hash = h; };

// The Sidebar of each console (Figma Sidebar items and icons) and which item is current for each screen.
const CONSOLES = {
  compliance: {
    brand: 'Compliance',
    nav: [['queue', 'Queue', 'inbox', 'compliance'], ['mine', 'My cases', 'folder', 'compliance/mine'], ['approvals', 'Approvals', 'check-circle', 'compliance/approval'], ['customers', 'Customers', 'users', 'compliance/customer'], ['reporting', 'Reporting', 'lock', 'compliance/STR-0019'], ['privacy', 'Privacy and breach', 'shield', 'compliance/BRE-0042'], ['config', 'Configuration', 'settings', 'compliance/configuration']],
    current: { 'SCR-2291': 'mine', 'EDD-0331': 'mine' },
  },
  support: {
    brand: 'Support',
    nav: [['queue', 'Queue', 'inbox', 'support'], ['mine', 'My contacts', 'folder', 'support/CT-10482'], ['money', 'Money cases', 'lock', 'support/MC-0213'], ['customers', 'Customers', 'users', 'support/customer'], ['approvals', 'Approvals', 'check-circle', 'support/correction'], ['escalations', 'Escalations', 'shield', 'support/escalations'], ['config', 'Configuration', 'settings', 'support/configuration']],
    current: { 'CT-10490': 'mine' },
  },
};

// The shell for a console path ([console, screen]): its Sidebar items, brand and current item.
export function consoleShell(parts = []) {
  const [which = 'compliance', sub] = parts;
  const c = CONSOLES[which] || CONSOLES.compliance;
  const path = [which, sub].filter(Boolean).join('/');
  const items = c.nav.map(([id, label, icon, to]) => ({ id: `${which}-${id}`, label, icon, href: `#/${to.split('/').slice(1).join('/')}` }));
  const curId = c.current[sub] || (c.nav.find(([, , , to]) => to === path) || c.nav[0])[0];
  return { brand: c.brand, nav: items, homeHref: '#/', currentHref: items.find((i) => i.id === `${which}-${curId}`).href };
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
    case 'compliance/BRE-0042': return <Breach preset={preset} />;
    case 'compliance/STR-0019': return <Reporting />;
    case 'support': return <SupportQueue preset={preset} />;
    case 'support/CT-10482': return <ContactCase preset={preset} />;
    case 'support/CT-10490': return <ContactUnconfirmed />;
    case 'support/customer': return <SupportCustomer preset={preset} />;
    case 'support/MC-0213': return <MoneyCase preset={preset} />;
    case 'support/correction': return <Correction preset={preset} />;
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

// Step-up (UX-103, UX-110, UX-134, ADI-2): a high-impact action names itself, then asks for the passkey; the browser's
// passkey window is the system's. 'waiting' while it is open, 'failed' when it isn't confirmed (nothing happens then).
// A confirmation covers that one action. The prototype confirms after a moment.
function usePasskey(initial = 'idle') {
  const [state, setState] = useState(initial);
  const run = (onDone) => { setState('waiting'); setTimeout(() => { setState('idle'); onDone(); }, 1200); };
  return [state, run];
}

export const Columns = ({ main, side }) => <div className="lh-section lh-console-grid"><div className="lh-stack lh-stack--16">{main}</div><div className="lh-stack lh-stack--16">{side}</div></div>;
export const CardActions = ({ children }) => <div className="lh-card-actions">{children}</div>;

/* ---------------- Record and table pages ----------------
   Dec 2, 2026 (Serenity review, decision 2A): the queues follow Serenity 2.0: Tables, 1. Full-screen table (B2: the title, search,
   filters and export as icon buttons, the Table, a bottom bar with the saved views and Pagination; SR-200, SR-203), and the case
   pages follow Dashboard, 2. Campaign details (Breadcrumbs, the ID as the caption, Tabs, groups on the page without cards or a side
   column; SR-217, SR-218, SR-270). Conditions on a page are Banners (SR-239); a decision opens in a Dialog. */
const iconButton = (label, icon, props = {}) => <ButtonIcon size="s" isSquare={false} aria-label={label} {...props}><Icon name={icon} size={16} /></ButtonIcon>;
function MoreMenu({ items }) {
  return (
    <MenuTrigger>
      {iconButton('More', 'more')}
      <Popover placement="bottom end" className="srn-popover--menu">
        <Menu aria-label="More" onAction={(k) => { const it = items.find(([id]) => id === k); if (it) it[2](); }}>
          {items.map(([id, label]) => <MenuItem key={id} id={id}>{label}</MenuItem>)}
        </Menu>
      </Popover>
    </MenuTrigger>
  );
}
// A record’s Activity (SR-275): an embedded table, When, Who (the person’s Avatar, the app icon for a system event), What.
// One library portrait per person, the same on every screen (SR-291); the signed-in agent keeps the Sidebar account photo.
const PORTRAIT = { 'You': '/assets/avatar.jpg', 'Priya Nair': '/assets/avatar.jpg', 'Mei Lin T••': '/assets/portrait-meilin.jpg', 'Sam Park': '/assets/portrait-sampark.jpg' };
function Who({ name, kind }) {
  const src = PORTRAIT[name];
  return (
    <span className="lh-who">
      {kind === 'system' ? <span className="lh-who-mark" aria-hidden="true"><Logo size={24} /></span>
        : src ? <Avatar src={src} size="xs" />
          : <span className="srn-avatar srn-avatar--xs lh-who-icon" aria-hidden="true"><Icon name="user" size={16} /></span>}
      {name}
    </span>
  );
}
const ActivityTable = ({ rows }) => (
  <Sec title="Activity">
    <Table label="Activity" columns={[{ label: 'When' }, { label: 'Who' }, { label: 'What' }]}
      rows={rows.map(([when, who, kind, what], i) => ({ id: String(i), When: when, Who: <Who name={who} kind={kind} />, What: what }))} />
  </Sec>
);
function Record({ id, crumbs, title, caption, badges, tabs, more, actions, activity, initialTab, children }) {
  const [tab, setTab] = useState(initialTab && tabs.includes(initialTab) ? initialTab : tabs[0]);
  return (
    <>
      <Header inline togglesCentred title={title} caption={caption} crumbs={crumbs} badges={badges}
        toggles={<TabNav name={id} label={`${caption} sections`} items={tabs.map((t) => ({ id: t, label: t }))} value={tab} onChange={setTab} />}
        actions={<>{actions}{more && <MoreMenu items={more} />}</>} />
      <TabPanelOf name={id}>
        <div className="lh-section lh-stack lh-stack--40">
          {tab === tabs[0] ? children : tab === 'Activity' && activity ? <ActivityTable rows={activity} /> : <EmptyState size="s" headingLevel={2} icon="inbox" title={`No ${tab.toLowerCase()} yet`} description={`${tab} for ${caption} will appear here.`} />}
        </div>
      </TabPanelOf>
    </>
  );
}
const Sec = ({ title, children, className }) => <section className={cx('lh-stack', className)} aria-label={title}><H2>{title}</H2>{children}</section>;
const KV = ({ title, items }) => <Sec title={title}><DescriptionList columns items={items} /></Sec>;
const Pair = ({ children }) => <div className="lh-pair">{children}</div>;
// A table in a record (SR-204, SR-273): columns by label; each row an array in column order, its first value the row id.
function RecordTable({ title, columns, rows, onAction }) {
  return (
    <Sec title={title}>
      <Table label={title} columns={columns.map((label) => ({ label }))} onAction={onAction}
        rows={rows.map((r) => Object.fromEntries([['id', r[0]], ...columns.map((c, i) => [c, Array.isArray(r[i]) ? <Tone tone={r[i][1]}>{r[i][0]}</Tone> : r[i]])]))} />
    </Sec>
  );
}
const sButton = (label, onPress, variant) => <Button size="s" variant={variant} tone={variant ? 'secondary' : undefined} onPress={onPress}>{label}</Button>;

// The table page of a queue: the title and its icon actions, the Table, the bottom bar (views on the left, Pagination on the right).
function QueuePage({ actions, columns, rows, views, view, onView, onAction, empty, error }) {
  return (
    <>
      <Header inline title="Queue" actions={actions} />
      <div className="lh-section lh-queue">
        <Table label="Queue" selectionMode="multiple" columns={columns.map((label) => ({ label }))} onAction={onAction} empty={empty}
          rows={rows.map((r) => Object.fromEntries([['id', r[0]], ...columns.map((c, i) => [c, Array.isArray(r[i]) ? <Tone tone={r[i][1]}>{r[i][0]}</Tone> : r[i]])]))} />
        {!error && (
          <div className="lh-table-bar">
            <div className="lh-table-views"><SegmentedControl label="Views" items={views} value={view} onChange={onView} /></div>
            <Pagination page={1} pages={1} />
          </div>
        )}
      </div>
    </>
  );
}

/* ---------------- Compliance ---------------- */
const CQ = [
  ['BRE-0042', ['At risk', 'red'], 'Breach event', 'UAE and Singapore', 'Statutory', '14h left', 'Unassigned'],
  ['DSR-0118', ['At risk', 'red'], 'Data-subject request, erasure', 'CUS-•••7730', 'Statutory', '2d left', 'Unassigned'],
  ['SCR-2291', ['At risk', 'red'], 'Onboarding screening match', 'CUS-•••1904', 'Customer waiting', '3h left', 'Unassigned'],
  ['ONB-0074', ['Approaching', 'yellow'], 'Residence mismatch', 'CUS-•••6620', 'Customer waiting', '20h left', 'Unassigned'],
  ['EDD-0331', ['Approaching', 'yellow'], 'Enhanced due diligence', 'CUS-•••5512', 'Internal window', '2d left', 'Unassigned'],
  ['TM-8812', ['Approaching', 'yellow'], 'Transaction monitoring alert', 'Rule TM-R14 v7', 'Internal target', '3d left', 'Unassigned'],
  ['SCR-2288', ['Normal', 'neutral'], 'Ongoing re-screening hit', 'CUS-•••2047', 'Internal target', '6d left', 'Unassigned'],
  ['CMP-0412', ['Normal', 'neutral'], 'Complaint', 'TX-99812', 'Service target', '9d left', 'Unassigned'],
  ['TM-8809', ['Normal', 'neutral'], 'Transaction monitoring alert', 'CUS-•••3381', 'Awaiting approval', '5d left', 'Priya Nair'],
];
const CQ_MINE = ['SCR-2291', 'EDD-0331', 'TM-8809', 'CMP-0412'];
const CQ_LINK = { 'SCR-2291': '#/SCR-2291', 'EDD-0331': '#/EDD-0331', 'BRE-0042': '#/BRE-0042', 'TM-8809': '#/approval' };
function ComplianceQueue({ tab = 'unclaimed' }) {
  const [view, setView] = useState(tab);
  const rows = view === 'mine' ? CQ.filter((r) => CQ_MINE.includes(r[0])).map((r) => [...r.slice(0, 6), r[0] === 'TM-8809' ? r[6] : 'You'])
    : view === 'statutory' ? CQ.filter((r) => r[4] === 'Statutory') : CQ;
  return (
    <QueuePage view={view} onView={setView} views={[{ id: 'unclaimed', label: 'Unclaimed' }, { id: 'mine', label: 'My cases' }, { id: 'statutory', label: 'Statutory' }]}
      columns={['ID', 'Status', 'Case', 'Subject', 'Clock', 'Time left', 'Owner']} rows={rows}
      onAction={(k) => (CQ_LINK[k] ? go(CQ_LINK[k]) : toast(`${k} opens here`))}
      actions={<><Button size="s" onPress={() => go('#/SCR-2291')}>Take next case</Button>{iconButton('Search cases', 'search', { onPress: () => toast('Search opens here') })}{iconButton('Filters', 'filter', { onPress: () => toast('Filters open here') })}{iconButton('Export', 'download', { onPress: () => toast('Queue exported') })}</>} />
  );
}

const release = (to) => [['release', 'Release', () => { toast('Case released to the queue'); go(to); }]];
const reassign = sButton('Reassign', () => toast('Reassign opens a person picker'), 'outlined');

// 2.0 Default, 2.0.a False positive selected (the Record decision Dialog), 2.0.b Evidence justification.
function ScreeningCase({ preset }) {
  const [decide, setDecide] = useState(!!preset.outcome);
  const [outcome, setOutcome] = useState(preset.outcome || null);
  const [err, setErr] = useState('');
  const [reason, setReason] = useState('Date of birth differs');
  const [evidence, setEvidence] = useState(!!preset.justify);
  const [opened, setOpened] = useState(false);
  const [done, setDone] = useState(false);
  const crumbs = [{ label: 'My cases', href: '#/mine' }, { label: 'Onboarding screening match' }];
  if (done) return <><Header inline title="Onboarding screening match" caption="SCR-2291" crumbs={crumbs} badges={<Tone tone="green">Closed</Tone>} /><div className="lh-section"><EmptyState size="m" headingLevel={2} icon="check-circle" title="SCR-2291 closed as a false positive" description="Daniel’s onboarding continues with no further manual step." action={<Button size="s" variant="outlined" tone="secondary" href="#/">Back to the queue</Button>} /></div></>;
  const submit = (e) => {
    e.preventDefault();
    if (!outcome) { setErr('Choose an outcome.'); return; }
    setDecide(false);
    if (outcome === 'False positive') { setDone(true); toast('Decision recorded', 'success'); }
    else { toast(outcome === 'Escalate' ? 'Escalated to an officer' : 'Sent for approval'); go('#/'); }
  };
  return (
    <>
      <Record id="scr-2291" initialTab={preset.tab} activity={[['Today 10:04am', 'You', 'photo', 'Took the case from the queue'], ['Today 9:58am', 'Sumsub', 'system', 'Made the passport retrievable for this case'], ['Today 7:04am', 'System', 'system', 'Opened the case: OFAC SDN match, score 87']]} crumbs={crumbs} title="Onboarding screening match" caption="SCR-2291" tabs={['Overview', 'Evidence', 'Notes', 'Activity']}
        badges={<><Tone tone="azure">In review</Tone><Tone tone="yellow">Customer waiting</Tone></>} more={release('#/')}
        actions={<><Button size="s" onPress={() => setDecide(true)}>Record decision</Button>{reassign}</>}>
        <Pair>
          <KV title="What fired" items={[['Configuration', 'screening-config v12'], ['List', 'OFAC SDN, refreshed 6:00am UTC Nov 24, 2026'], ['Matched entity', 'Daniel R. Ramos · SDN-44120'], ['Match score', '87 (name 92, date of birth 0, nationality 0)']]} />
          <KV title="Customer" items={[['Name', 'Daniel R••• R•••s'], ['Residence', 'Singapore, declared and verified'], ['Risk rating', 'Medium, model v3, no override'], ['Status', 'Onboarding blocked'], ['Clock', '3h left, internal target'], ['Owner', 'You, since 10:04am UTC']]} />
        </Pair>
        <RecordTable title="Field by field" columns={['Field', 'Customer', 'Match', 'Result']}
          rows={[['Full name', 'Daniel Reyes Ramos', 'Daniel R. Ramos', ['Similar', 'neutral']], ['Date of birth', 'Mar 14, 1991', 'Sep 2, 1964', ['Differs', 'red']], ['Nationality', 'Philippines', 'Venezuela', ['Differs', 'red']], ['Residence', 'Singapore', 'Unknown', ['No data', 'neutral']]]} />
        <RecordTable title="Evidence" columns={['Document', 'Source', 'Access', 'Status']} onAction={(k) => (k === 'Passport' ? setEvidence(true) : toast('Request sent to Reap'))}
          rows={[['Passport', 'Sumsub', opened ? 'Opened by you just now' : 'Opening it records your view', opened ? ['Opened', 'azure'] : ['Open', 'azure']], ['Proof of address', 'Reap', 'Partner-held, no copy exists', ['Partner request', 'neutral']]]} />
      </Record>
      <Modal isOpen={decide} onOpenChange={setDecide} width="m">
        <Form onSubmit={submit}>
          <Dialog title="Record a decision"
            footer={<ButtonGroup><Button slot="close" variant="outlined" tone="secondary" size="m">Cancel</Button><Button type="submit" size="m">{outcome === 'False positive' ? 'Record false positive' : 'Record decision'}</Button></ButtonGroup>}>
            <RadioGroup label="Outcome" options={['True positive', 'False positive', 'Escalate']} value={outcome} onChange={(v) => { setOutcome(v); setErr(''); }} isInvalid={!!err} errorMessage={err} />
            {outcome === 'False positive' && (
              <>
                <Select label="Reason it is not a match" items={['Date of birth differs', 'Nationality differs', 'Different person, other evidence']} selectedKey={reason} onSelectionChange={setReason} />
                <TextArea label="Rationale" optional placeholder="Add detail if the reason needs it" description="Optional when a configured reason fits." />
                <Banner tone="info" title="Last screening hold">Recording this clears it, and Daniel’s onboarding continues with no manual step.</Banner>
              </>
            )}
            {outcome === 'True positive' && <Banner tone="warning" title="Needs an officer’s approval">A true positive goes to an officer (four eyes) before anything changes, and opens a report.</Banner>}
            {outcome === 'Escalate' && <TextArea label="Why escalate" />}
          </Dialog>
        </Form>
      </Modal>
      <Justify isOpen={evidence} onClose={() => setEvidence(false)} title="Open the passport from Sumsub?" onDone={() => { setEvidence(false); setOpened(true); toast('Passport opened · view recorded'); }} />
    </>
  );
}

function ComplianceCustomer() {
  const [reveal, setReveal] = useState(false);
  const [shown, setShown] = useState(false);
  return (
    <>
      <Record id="cus-5512" crumbs={[{ label: 'Customers', href: '#/customer' }, { label: 'Mei Lin T••' }]} title={shown ? 'Mei Lin Tan' : 'Mei Lin T••'} caption="CUS-•••5512" tabs={['Overview', 'Cases', 'Activity']}
        badges={<><Tone tone="green">Active</Tone><Tone tone="yellow">1 restriction</Tone></>}
        actions={sButton(shown ? 'Mask identifiers' : 'Reveal identifiers', () => (shown ? setShown(false) : setReveal(true)), 'outlined')}>
        <Banner tone="warning" title="Couldn’t read Reap">Card and account show the last known state from 3h ago. Check again before you decide on card access.</Banner>
        <Pair>
          <KV title="Profile" items={[['Name', shown ? 'Mei Lin Tan' : 'Mei Lin T••'], ['Date of birth', shown ? 'Jun 12, 1988' : '•• ••• 1988'], ['Residence', 'Cayman Islands, declared and verified'], ['Tax number', shown ? 'KY 2210 4410, revealed by you' : '•••• 4410, masked until revealed']]} />
          <KV title="Account" items={[['Risk rating', 'High, override by Sam Park (was Medium)'], ['Balance', '12,480.00 USDC, read 10:21am UTC'], ['Holds', '300.00 USDC, 1 card authorisation'], ['Card ••7712', 'Frozen, last known 7:18am UTC'], ['Account ••5512', 'Open, last known 7:18am UTC']]} />
        </Pair>
        <RecordTable title="Verification and screening" columns={['Check', 'Detail', 'Date', 'Result']}
          rows={[['Identity verification', 'Passport and selfie', 'Mar 4, 2024', ['Passed', 'green']], ['Onboarding screening', 'Clear', 'Mar 4, 2024', ['Clear', 'green']], ['Re-screening', 'Hit dispositioned', 'Oct 2, 2026', ['False positive', 'neutral']]]} />
        <RecordTable title="Cases" columns={['ID', 'Case', 'Detail', 'Status']} onAction={(k) => (k === 'EDD-0331' ? go('#/EDD-0331') : toast(`${k} opens here`))}
          rows={[['EDD-0331', 'Enhanced due diligence', '2 of 3 documents in', ['In review', 'azure']], ['CMP-0398', 'Complaint', 'Card declined abroad', ['Open', 'azure']], ['SCR-2104', 'Re-screening hit', 'Closed Oct 2, 2026, false positive', ['Closed', 'neutral']]]} />
        <RecordTable title="Restrictions in force" columns={['Restriction', 'Cause', 'Applied by', 'Status']}
          rows={[['Card freeze, precautionary', 'EDD-0331', 'Sam Park', ['Fully applied', 'green']]]} />
      </Record>
      <Justify isOpen={reveal} onClose={() => setReveal(false)} title="Reveal identifiers?" onDone={() => { setReveal(false); setShown(true); toast('Identifiers revealed · view recorded'); }} />
    </>
  );
}

// 4.0 Default (Apply … ? with the legs), 4.0.a Partially applied; 2.2 Waiting for your passkey, 2.2.a Passkey not confirmed.
function EddCase({ preset }) {
  const [decide, setDecide] = useState(false);
  const [outcome, setOutcome] = useState(preset.applied || preset.confirm ? 'Restrict' : null);
  const [err, setErr] = useState('');
  const [restriction, setRestriction] = useState('Card freeze, precautionary');
  const [confirm, setConfirm] = useState(!!preset.confirm);
  const [applied, setApplied] = useState(!!preset.applied);
  const [passkey, verify] = usePasskey(preset.stepup);
  const submit = (e) => {
    e.preventDefault();
    if (!outcome) { setErr('Choose an outcome.'); return; }
    setDecide(false);
    if (outcome === 'Restrict') setConfirm(true);
    else if (outcome === 'Approve') { toast('Case approved and closed', 'success'); go('#/'); }
    else { toast('Sent for approval'); go('#/approval'); }
  };
  return (
    <>
      <Record id="edd-0331" initialTab={preset.tab} activity={[['Today 10:21am', 'You', 'photo', 'Read the customer record'], ['Nov 21, 2026', 'Mei Lin T••', 'icon', 'Sent bank statements and an employment letter'], ['9:00am Nov 18, 2026', 'You', 'photo', 'Requested source of funds, bank statements and an employment letter'], ['8:40am Nov 18, 2026', 'System', 'system', 'Opened the case: card spend above 50,000.00 USDC in 30 days']]} crumbs={[{ label: 'My cases', href: '#/mine' }, { label: 'Enhanced due diligence' }]} title="Enhanced due diligence" caption="EDD-0331" tabs={['Overview', 'Evidence', 'Notes', 'Activity']}
        badges={<><Tone tone="azure">In review</Tone><Tone tone="yellow">{applied ? 'Restricted' : 'Internal window'}</Tone></>} more={release('#/')}
        actions={<>{!applied && <Button size="s" onPress={() => setDecide(true)}>Record decision</Button>}{reassign}</>}>
        {applied && <Banner tone="danger" title="Card block failed, retrying">The ledger hold is in force. Card payments are still possible until the Reap block applies; operations have been alerted.</Banner>}
        <Pair>
          <KV title="What triggered it" items={[['Configuration', 'risk-config v8'], ['Trigger', 'Card spend above 50,000.00 USDC in 30 days'], ['Requested', 'Source of funds, bank statements, employment letter'], ['Received', '2 of 3: bank statements, employment letter'], ['Clock', '2d left, internal window']]} />
          <KV title="Customer" items={[['Name', 'Mei Lin T••'], ['Customer', 'CUS-•••5512'], ['Residence', 'Cayman Islands'], ['Risk rating', 'High, override by Sam Park'], ['Owner', 'You, documents requested Nov 18, 2026']]} />
        </Pair>
        {applied && <RecordTable title="Restriction legs" columns={['Leg', 'Where', 'Detail', 'Status']} rows={[['Ledger hold', 'Lighthouse', 'Outgoing transfers blocked', ['Applied', 'green']], ['Card authorisation block', 'Reap', 'Retrying every 5m', ['Failed, retrying', 'red']]]} />}
      </Record>
      <Modal isOpen={decide} onOpenChange={setDecide} width="m">
        <Form onSubmit={submit}>
          <Dialog title="Record a decision" footer={<ButtonGroup><Button slot="close" variant="outlined" tone="secondary" size="m">Cancel</Button><Button type="submit" size="m">Continue</Button></ButtonGroup>}>
            <RadioGroup label="Outcome" options={['Approve', 'Restrict', 'Exit the relationship']} value={outcome} onChange={(v) => { setOutcome(v); setErr(''); }} isInvalid={!!err} errorMessage={err} />
            {outcome === 'Restrict' && <Select label="Restriction profile" items={['Card freeze, precautionary', 'Outgoing transfers blocked', 'Full account freeze']} selectedKey={restriction} onSelectionChange={setRestriction} />}
            {outcome === 'Exit the relationship' && <Banner tone="warning" title="Needs a second approver">An exit goes to an officer for approval before anything changes.</Banner>}
          </Dialog>
        </Form>
      </Modal>
      <Modal isOpen={confirm} onOpenChange={(o) => passkey !== 'waiting' && setConfirm(o)} width="m">
        <Dialog title={`Apply “${restriction}”?`} subtitle="This profile tries two legs. Each one reports its own result."
          footer={<ButtonGroup><Button slot="close" variant="outlined" tone="secondary" size="m" isDisabled={passkey === 'waiting'}>Cancel</Button><Button size="m" isPending={passkey === 'waiting'} pendingLabel="Waiting for your passkey" onPress={() => verify(() => { setConfirm(false); setApplied(true); toast('Restriction applied, 1 leg retrying'); })}>{passkey === 'failed' ? 'Try again' : 'Verify and apply'}</Button></ButtonGroup>}>
          <Item label="Ledger hold" description="Lighthouse · blocks outgoing transfers" badge={<Tone>Lighthouse</Tone>} onPress={() => toast('Leg details open here')} />
          <Item label="Card authorisation block" description="Reap · depends on the partner" badge={<Tone tone="yellow">Partner</Tone>} onPress={() => toast('Leg details open here')} />
          <p className="text-body-small">Mei Lin keeps: receiving deposits and viewing her balance. Her message won’t mention screening or reporting.</p>
          {passkey === 'failed'
            ? <p className="text-body-small lh-danger-text" role="alert">Your passkey wasn’t confirmed, so nothing was applied. Try again when you’re ready.</p>
            : <p className="text-body-small lh-secondary">{passkey === 'waiting' ? 'Confirm with your passkey in the window your browser opens. This approval covers this action only.' : 'You’ll confirm with your passkey. This approval covers this action only.'}</p>}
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
      <Record id="edd-0329" crumbs={[{ label: 'Approvals', href: '#/approval' }, { label: 'Approve a decision' }]} title="Approve a decision" caption="EDD-0329" tabs={['Overview', 'Evidence', 'Activity']}
        badges={<><Tone tone="azure">Awaiting your approval</Tone><Tone tone="yellow">Internal window</Tone></>}
        actions={<><Button size="s" onPress={() => { toast('Decision approved · passkey confirmed', 'success'); go('#/'); }}>Approve</Button>{sButton('Return with reason', () => setRet(true), 'outlined')}</>}>
        <Pair>
          <KV title="Submitted decision" items={[['Outcome', 'Exit the relationship'], ['Rationale', 'Source of funds not provided after two reminders. Statements show pass-through transfers to unrelated third parties.'], ['Configuration', 'risk-config v8'], ['Submitted by', 'Priya Nair at 9:12am UTC'], ['Clock', '1d left, keeps running']]} />
          <KV title="Case at submission" items={[['Customer', 'CUS-•••2287, United Arab Emirates'], ['Risk rating', 'High, model v3'], ['Restrictions', 'None in force']]} />
        </Pair>
        <RecordTable title="Evidence Priya viewed" columns={['Document', 'Source', 'Viewed', 'Purpose']} rows={[['Bank statements, Jun to Oct 2026', 'Sumsub', '8:40am UTC', 'Source of funds'], ['Employment letter', 'Sumsub', '8:47am UTC', 'Source of funds']]} />
      </Record>
      <Modal isOpen={ret} onOpenChange={setRet}>
        <Form onSubmit={(e) => { e.preventDefault(); if (!reason.trim()) return; setRet(false); toast('Returned to Priya'); go('#/'); }}>
          <Dialog title="Return to Priya?" subtitle="She gets your reason and the case goes back to her."
            footer={<ButtonGroup><Button slot="close" variant="outlined" tone="secondary" size="m">Cancel</Button><Button type="submit" size="m">Return</Button></ButtonGroup>}>
            <TextArea label="Reason" autoFocus value={reason} onChange={setReason} isRequired />
          </Dialog>
        </Form>
      </Modal>
    </>
  );
}

function Breach({ preset = {} }) {
  const [extracted, setExtracted] = useState(['UAE']);
  const aff = [['UAE', 412, '9:30am UTC'], ['Singapore', 188], ['Cayman Islands', 57]].map(([j, n, when]) => [j, extracted.includes(j) ? `${n}, extracted ${when || 'just now'}` : `${n}, not extracted yet`]);
  return (
    <Record id="bre-0042" initialTab={preset.tab} activity={[['9:30am Nov 24, 2026', 'System', 'system', 'Extracted 412 UAE customers'], ['8:02am Nov 24, 2026', 'Sam Park', 'icon', 'Added Cayman Islands to the scope'], ['9:40pm Nov 23, 2026', 'Sam Park', 'icon', 'Opened the scope: UAE and Singapore'], ['9:10pm Nov 23, 2026', 'Sam Park', 'icon', 'Set the trigger: unauthorised access to a support export']]} crumbs={[{ label: 'Privacy and breach', href: '#/BRE-0042' }, { label: 'Breach event' }]} title="Breach event" caption="BRE-0042" tabs={['Overview', 'Customers', 'Activity']}
      badges={<><Tone tone="azure">In review</Tone><Tone tone="red">Statutory</Tone></>}
      actions={<><Button size="s" onPress={() => { setExtracted(['UAE', 'Singapore', 'Cayman Islands']); toast('Affected customers extracted'); }}>Extract customers</Button>{sButton('Revise scope', () => toast('Scope editor opens here'), 'outlined')}</>}>
      <Banner tone="warning" title="UAE notice due in 14h20m">Notify the UAE Data Office by 9:10pm Nov 26, 2026 UTC (10:10pm your time), 72h from the trigger.</Banner>
      <RecordTable title="Clocks" columns={['Jurisdiction', 'Regulator', 'Window', 'Time left', 'Status']}
        rows={[['United Arab Emirates', 'UAE Data Office', '72h', '14h left', ['At risk', 'red']], ['Singapore', 'PDPC', '3 calendar days', '2d left', ['Approaching', 'yellow']], ['Cayman Islands', 'Ombudsman', '5 days', '3d left', ['Normal', 'neutral']]]} />
      <Pair>
        <KV title="Trigger" items={[['Event', 'Unauthorised access to a support export'], ['Trigger time', '9:10pm Nov 23, 2026 UTC'], ['Set by', 'Sam Park'], ['Owner', 'Sam Park']]} />
        <KV title="Affected customers" items={aff} />
      </Pair>
      <RecordTable title="Scope revisions" columns={['When (UTC)', 'Who', 'What']} rows={[['8:02am Nov 24, 2026', 'Sam Park', 'Added Cayman Islands, clock runs from the trigger'], ['9:40pm Nov 23, 2026', 'Sam Park', 'Opened scope: UAE and Singapore']]} />
    </Record>
  );
}

function Reporting() {
  const [rec, setRec] = useState({ ref: '', date: parseDate('2026-11-24'), body: 'Cayman Islands FRA' });
  const [filed, setFiled] = useState(false);
  const [err, setErr] = useState('');
  return (
    <Record id="str-0019" crumbs={[{ label: 'Reporting', href: '#/STR-0019' }, { label: 'Suspicious activity report' }]} title="Suspicious activity report" caption="STR-0019" tabs={['Overview', 'Activity']}
      badges={filed ? <Tone tone="green">Filed</Tone> : <><Tone tone="azure">Generated</Tone><Tone tone="yellow">Not filed</Tone></>}
      actions={sButton('Download', () => toast('STR-0019.xml downloaded · recorded'), 'outlined')}>
      <Pair>
        <KV title="Report" items={[['File', 'STR-0019.xml, 48 KB'], ['Checksum', 'sha256 9f2c…e41a'], ['Generated', '9:55am Nov 24, 2026 UTC in goAML'], ['Downloaded', 'Sam Park at 9:57am UTC'], ['Visible to', 'Reporting group only']]} />
        <KV title="Status" items={[['Preparing', 'Done, data complete 9:40am Nov 24, 2026'], ['Generated', 'Done, 9:55am Nov 24, 2026'], ['Filed', filed ? `Done, ${rec.ref}` : 'Waiting for the filing record'], ['Linked case', 'TM-8790, escalated by Priya Nair'], ['Decision', 'Sam Park, Nov 22, 2026']]} />
      </Pair>
      <Sec title="Filing record" className="lh-form-col">
        {filed ? <DescriptionList columns items={[['Reference', rec.ref], ['Submitted', rec.date ? `${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][rec.date.month - 1]} ${rec.date.day}, ${rec.date.year}` : '—'], ['Regulator', rec.body]]} /> : (
          <Form onSubmit={(e) => { e.preventDefault(); if (!rec.ref.trim()) { setErr('Enter the reference the regulator gave you.'); return; } setFiled(true); toast('Filing recorded', 'success'); }} className="lh-stack lh-stack--24">
            <TextField label="Submission reference" placeholder="FRA-2026-11-04417" value={rec.ref} onChange={(x) => { setRec({ ...rec, ref: x }); setErr(''); }} isInvalid={!!err} errorMessage={err} />
            {/* Every date field is a DatePicker (SR-174, Dec 14, 2026); a filing can't be dated after the console's today, Nov 24, 2026. */}
            <DatePicker label="Date submitted" value={rec.date} onChange={(d) => setRec({ ...rec, date: d })} maxValue={parseDate('2026-11-24')} today={parseDate('2026-11-24')} />
            <Select label="Regulator" items={['Cayman Islands FRA', 'UAE FIU', 'Singapore STRO']} selectedKey={rec.body} onSelectionChange={(x) => setRec({ ...rec, body: x })} />
            <div className="lh-console-actions"><Button type="submit" size="m">Save filing record</Button></div>
          </Form>
        )}
      </Sec>
    </Record>
  );
}

/* ---------------- Support ---------------- */
const SQ = [
  ['CT-10482', ['With support', 'azure'], 'Withdrawal hasn’t arrived', 'Mei Lin T••', 'You', '1h20m left', 'Reply due', 'contacts'],
  ['CT-10477', ['Received', 'neutral'], 'Card declined abroad', 'Jonas W••', 'Unassigned', '42m left', 'Reply due', 'contacts'],
  ['MC-0213', ['Money case', 'yellow'], 'Reported missing deposit', 'Mei Lin T••', 'Priya Nair', 'Due today', 'Correction', 'money'],
  ['PE-0091', ['Partner-late', 'red'], 'Reap · card authorisation stuck', '3 customers', 'Reap', '1d over', 'Partner reply', 'partner'],
  ['PE-0094', ['Inside commitment', 'neutral'], 'Ramp provider · SEPA return', '1 customer', 'Ramp provider', '18h left', 'Partner reply', 'partner-ok'],
  ['PE-0095', ['Inside commitment', 'neutral'], 'Sumsub · verification session stuck', '1 customer', 'Sumsub', '1h left', 'Partner reply', 'partner-ok'],
  ['CT-10431', ['Waiting on customer', 'muted'], 'Statement for a visa application', 'Ana R••', 'You', 'Closes in 6d', 'Paused', 'contacts'],
  ['CT-10418', ['Waiting on customer', 'muted'], 'Change of address', 'Tomás K••', 'You', 'Closes in 5d', 'Paused', 'contacts'],
];
const SQ_LINK = { 'CT-10482': '#/CT-10482', 'MC-0213': '#/MC-0213' };
function SupportQueue({ preset }) {
  const [view, setView] = useState('all');
  const [state, setState] = useState(preset.queue || 'live');
  const rows = state !== 'live' ? [] : SQ.filter((r) => view === 'all' || r[7] === view).map((r) => r.slice(0, 7));
  const empty = state === 'error'
    ? <EmptyState size="m" headingLevel={2} icon="cloud-off" title="We couldn’t load the queue" description="Check your connection and try again." action={<Button size="s" variant="outlined" tone="secondary" onPress={() => setState('live')}>Try again</Button>} />
    : <EmptyState size="m" headingLevel={2} icon="check-circle" title="You’re all caught up" description="New contacts and cases will appear here." />;
  return (
    <QueuePage view={view} onView={setView} error={state === 'error'} empty={empty}
      views={[{ id: 'all', label: 'All' }, { id: 'contacts', label: 'Contacts' }, { id: 'money', label: 'Money cases' }, { id: 'partner', label: 'Partner-late' }]}
      columns={['ID', 'Status', 'Subject', 'Customer', 'Owner', 'Time left', 'Clock']} rows={rows}
      onAction={(k) => (SQ_LINK[k] ? go(SQ_LINK[k]) : toast(`${k} opens here`))}
      actions={<>{iconButton('Search the queue', 'search', { onPress: () => toast('Search opens here') })}{iconButton('Filters', 'filter', { onPress: () => toast('Filters open here: owner, status and clock') })}{iconButton('Export', 'download', { onPress: () => toast('Queue exported') })}</>} />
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
export function Thread({ items, own = ['sent', 'note'] }) {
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

// 2.0 Contact (and 2.0.b Escalate, 5.0 Resolve, 7.0 Data request, 2.1 Idle timeout): the conversation and the reply, then
// the contact, where the money is and the customer’s view, each a group on the page.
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
      <Record id="ct-10482" initialTab={preset.tab} activity={[['Today 9:12am', 'Mei Lin T••', 'icon', 'Wrote again: the third time she asked'], ['6:31pm Nov 22, 2026', 'Priya Nair', 'icon', 'Added an internal note'], ['6:30pm Nov 22, 2026', 'Priya Nair', 'icon', 'Sent a reply to the message center'], ['6:04pm Nov 22, 2026', 'System', 'system', 'Grouped 2 earlier contacts'], ['6:04pm Nov 22, 2026', 'Mei Lin T••', 'icon', 'Opened the contact from Withdrawal details']]} crumbs={[{ label: 'My contacts', href: '#/CT-10482' }, { label: 'Withdrawal hasn’t arrived' }]} title="Withdrawal hasn’t arrived" caption="CT-10482" tabs={['Conversation', 'Customer', 'Activity']}
        badges={<><Tone tone="azure">{status}</Tone><Tone tone="yellow">Reply due</Tone></>}
        more={[['recheck', 'Re-check status', () => toast('Status re-checked · bank leg still pending')], ['partner', 'Escalate to partner', () => toast('Escalated to the ramp provider')]]}
        actions={<>{sButton('Escalate', () => setDialog('escalate'), 'outlined')}{sButton('Resolve', () => setDialog('resolve'), 'outlined')}</>}>
        <Sec title="Conversation"><Thread items={msgs} /></Sec>
        <Sec title="Reply" className="lh-form-col">
          <Select label="Approved text" items={['Withdrawal in recovery · bank leg pending', 'Withdrawal completed', 'Bank details wrong', 'Data request received']} defaultSelectedKey="Withdrawal in recovery · bank leg pending" onSelectionChange={(k) => k === 'Data request received' && setDialog('data')} />
          <TextArea label="Message to Mei Lin" placeholder="Write a reply" value={reply} onChange={setReply} rows={3} description="Don’t promise a timeline, refund or outcome that isn’t recorded. Never ask for a password, code or card number." />
          <div className="lh-console-actions">
            <Button size="m" variant="outlined" tone="secondary" onPress={() => add('note')}>Add internal note</Button>
            <Button size="m" variant="outlined" tone="secondary" onPress={() => { setStatus('Waiting for customer'); toast('Asked for the bank transfer reference'); }}>Ask for information</Button>
            <Button size="m" onPress={() => add('sent')}>Send reply</Button>
          </div>
        </Sec>
        <Pair>
          <KV title="Contact" items={[['Owner', 'You'], ['Reply due', 'In 1h20m'], ['Grouped', '2 earlier contacts'], ['Identity', 'Confirmed, sent from a signed-in session']]} />
          <KV title="Where the money is" items={[['Withdrawal', 'WD-•••3381, 2,000.00 USDC to bank ••4471, Nov 21, 2026'], ['Last known', 'Sent to the ramp provider, 4:02pm Nov 21, 2026 UTC'], ['Fresh status', 'Bank leg pending, requested 10:14am UTC'], ['Viewed from', 'Withdrawal details']]} />
        </Pair>
        <KV title="Customer’s view" items={[['Send and receive', 'No restrictions shown'], ['Balance', '10,480.00 USDC available'], ['Card ••7712', 'Virtual, active']]} />
      </Record>
      <Modal isOpen={dialog === 'escalate'} onOpenChange={close} width="m">
        <Dialog title="Escalate to compliance" subtitle="Compliance takes it from here. You’ll see that it was received, and nothing about what happens next."
          footer={<ButtonGroup><Button slot="close" variant="outlined" tone="secondary" size="m">Cancel</Button><Button size="m" onPress={() => { setDialog(null); setStatus('With compliance'); toast('Escalated to compliance'); }}>Escalate</Button></ButtonGroup>}>
          <TextArea label="Note for compliance" placeholder="What the customer said and why it needs compliance" />
          <Select label="Approved text to send Mei Lin" items={['We’re reviewing your request', 'We need a little more time']} defaultSelectedKey="We’re reviewing your request" />
        </Dialog>
      </Modal>
      <Modal isOpen={dialog === 'resolve'} onOpenChange={close} width="m">
        <Dialog title="Resolve CT-10482"
          footer={<ButtonGroup><Button slot="close" variant="outlined" tone="secondary" size="m">Cancel</Button><Button size="m" onPress={() => { setDialog(null); setStatus(decision === 'Convert to a complaint' ? 'Complaint CMP-0412' : 'Resolved'); toast(decision === 'Convert to a complaint' ? 'Converted to complaint CMP-0412' : 'Contact resolved'); }}>{decision === 'Convert to a complaint' ? 'Convert and resolve' : 'Resolve'}</Button></ButtonGroup>}>
          <Select label="Outcome" items={['Customer unhappy with delay', 'Answered', 'Fixed for the customer']} defaultSelectedKey="Customer unhappy with delay" />
          <Banner tone="warning" title="Is this a complaint?">This outcome suggests dissatisfaction. Mei Lin asked three times. If it’s a complaint, its clock starts at her first message on 6:04pm Nov 22, 2026.</Banner>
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
    <Record id="ct-10490" crumbs={[{ label: 'My contacts', href: '#/CT-10482' }, { label: 'Lost phone, can’t sign in' }]} title="Lost phone, can’t sign in" caption="CT-10490" tabs={['Conversation', 'Activity']}
      badges={<><Tone>{taken ? 'With you' : 'Received'}</Tone><Tone tone="yellow">Not confirmed</Tone></>}
      actions={<>{!started && sButton('Start re-verification', () => { setStarted(true); toast('Re-verification link sent'); }, 'outlined')}{!taken && sButton('Take', () => { setTaken(true); toast('CT-10490 is yours'); }, 'outlined')}</>}>
      <Banner tone="warning" title="Sender not confirmed">Account details stay hidden until re-verification matches. Reply neutrally and never ask for a password, code, card number or other secret.</Banner>
      <Sec title="Conversation"><Thread items={[['m••••@proton.me', 'Today 7:48am', 'I lost my phone with the authenticator app and I can’t sign in. Please help, my card is on it.', 'customer'], ...(sent ? [['Priya Nair', 'Just now', 'We’ve sent you a secure link to confirm it’s you. It works for 24 hours.', 'sent']] : [])]} /></Sec>
      <Sec title="Reply" className="lh-form-col">
        <Select label="Approved text" items={['Lost second factor · neutral reply', 'Forgot password · neutral reply']} defaultSelectedKey="Lost second factor · neutral reply" />
        <TextArea label="Message" placeholder="Write a reply" rows={3} description="This text is the same whether or not an account exists for the address." />
        <div className="lh-console-actions"><Button size="m" onPress={() => { setSent(true); toast('Reply sent'); }}>Send reply</Button></div>
      </Sec>
      <Pair>
        <KV title="Identity" items={[['Confirmation', 'Not confirmed, contact from outside the app'], ['Re-verification', started ? 'Link sent, expires in 24h' : 'Not started, the link expires in 24h'], ['Confirms by', 'Sumsub re-verification only'], ['Reply due', 'In 3h']]} />
        <KV title="Card at risk" items={[['What to do', 'Treat a suspected takeover as urgent'], ['Customer can', 'Freeze the card in the app once signed in'], ['Customer', 'Shown once the contact is confirmed']]} />
      </Pair>
    </Record>
  );
}

// 3.0 Customer view (and 6.0 Start a dispute, 6.0.a Not available): what the customer sees, worded as in the app.
function SupportCustomer({ preset = {} }) {
  const [dispute, setDispute] = useState(preset.dispute || null);
  const [reveal, setReveal] = useState(false);
  const [shown, setShown] = useState(false);
  return (
    <>
      <Record id="cus-5512-support" crumbs={[{ label: 'Customers', href: '#/customer' }, { label: 'Mei Lin T••' }]} title={shown ? 'Mei Lin Tan' : 'Mei Lin T••'} caption="CUS-•••5512" tabs={['Overview', 'Transactions', 'Activity']}
        badges={<Tone tone="green">Confirmed</Tone>}
        actions={sButton(shown ? 'Mask identifiers' : 'Reveal identifiers', () => (shown ? setShown(false) : setReveal(true)), 'outlined')}>
        <Banner tone="warning" title="Couldn’t reach Reap">Card states were last refreshed at 7:18am UTC, 3h ago.</Banner>
        <Pair>
          <KV title="What she can do" items={[['Send and receive', 'Available'], ['Pay with the card', 'Available'], ['Withdraw to a bank', 'Available, 1 withdrawal in recovery']]} />
          <KV title="Account" items={[['Balance', '10,480.00 USDC available, read 10:21am UTC'], ['In transit', '2,000.00 USDC, 1 withdrawal to bank'], ['Card ••7712', 'Virtual, active, refreshed 7:18am UTC'], ['Email', shown ? 'meilin.tan@proton.me' : 'm••••@proton.me'], ['Phone', shown ? '+65 9184 4410' : '+65 •••• 4410'], ['Residence', 'Singapore']]} />
        </Pair>
        <RecordTable title="Recent transactions" columns={['Transaction', 'Date', 'Amount, USDC', 'Status']}
          onAction={(k) => (k === 'Card · Grab Singapore' ? setDispute('start') : k === 'Card · Apple.com' ? setDispute('na') : k.startsWith('Withdrawal') ? go('#/CT-10482') : null)}
          rows={[['Withdrawal to bank ••4471', 'Nov 21, 2026', '−2,000.00', ['In recovery', 'yellow']], ['Card · Apple.com', 'Today', '−9.99', ['Pending', 'neutral']], ['Card · Grab Singapore', 'Nov 20, 2026', '−18.40', ['Completed', 'green']], ['Deposit · USDC on Solana', 'Nov 18, 2026', '+3,500.00', ['Completed', 'green']]]} />
        <RecordTable title="Messages sent" columns={['Message', 'Sent', 'Source']} rows={[['Support reply', '6:30pm Nov 22, 2026', 'CT-10482'], ['Withdrawal is taking longer', '9:00am Nov 22, 2026', 'Automatic']]} />
        <RecordTable title="Contacts and cases" columns={['ID', 'Subject', 'Detail', 'Status']} onAction={(k) => k === 'CT-10482' && go('#/CT-10482')}
          rows={[['CT-10482', 'Withdrawal hasn’t arrived', 'With you, 3 messages', ['With support', 'azure']], ['CT-10211', 'Card limit question', 'Closed Oct 3, 2026', ['Closed', 'neutral']]]} />
      </Record>
      <Modal isOpen={!!dispute} onOpenChange={(o) => !o && setDispute(null)} width="m">
        {dispute === 'start' ? (
          <Dialog title="Start a dispute"
            footer={<ButtonGroup><Button slot="close" variant="outlined" tone="secondary" size="m">Cancel</Button><Button size="m" onPress={() => { setDispute(null); toast('Dispute started · Mei Lin signs it in the app'); }}>Start dispute</Button></ButtonGroup>}>
            <Item label="Card · Grab Singapore" description="Nov 20, 2026 · cleared · card ••7712" value="−18.40" badge={<Tone>142 days left</Tone>} />
            <Select label="Reason" items={['Charged more than once', 'Didn’t receive the goods', 'Amount is wrong']} defaultSelectedKey="Charged more than once" />
            <TextArea label="What Mei Lin told you" placeholder="In her words" />
            <Banner tone="info" title="Mei Lin signs it">This reason needs her signature in the app; you can’t sign for her. Don’t promise an outcome: the dispute is with our card partner.</Banner>
          </Dialog>
        ) : (
          <Dialog title="Start a dispute" footer={<ButtonGroup><Button slot="close" variant="outlined" tone="secondary" size="m">Close</Button></ButtonGroup>}>
            <Item label="Card · Apple.com" description="Today · pending · card ••7712" value="−9.99" />
            <Banner tone="warning" title="Can’t be disputed yet">It’s still pending. Mei Lin can dispute it once it clears, for up to 180 days.</Banner>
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
  return (
    <>
      <Record id="mc-0213" initialTab={preset.tab} activity={[['Today 10:14am', 'System', 'system', 'Custody partner located the deposit'], ['2:02pm Nov 22, 2026', 'Priya Nair', 'icon', 'Raised PE-0097 with Reap custody'], ['11:41am Nov 22, 2026', 'System', 'system', 'Opened the money case for Priya Nair'], ['11:40am Nov 22, 2026', 'Mei Lin T••', 'icon', 'Reported the missing deposit in the funding journey']]} crumbs={[{ label: 'Money cases', href: '#/MC-0213' }, { label: 'Reported missing deposit' }]} title="Reported missing deposit" caption="MC-0213" tabs={['Overview', 'Evidence', 'Activity']}
        badges={<Tone tone="yellow">{requested ? 'Correction requested' : 'Correction to request'}</Tone>}
        more={[['recheck', 'Re-check status', () => toast('Status re-checked · still located')], ['close', 'Close with outcome', () => toast('Choose an outcome to close')]]}
        actions={<>{!requested && <Button size="s" onPress={() => setDialog('correction')}>Request correction</Button>}{reassign}</>}>
        <Pair>
          <KV title="What was reported" items={[['Network', 'USDC on Solana'], ['Reference', '5hT9…aQ2e'], ['Amount', '1,250.00 USDC'], ['Reported', '11:40am Nov 22, 2026 UTC, funding journey'], ['Owner', 'Priya Nair, opened Nov 22, 2026']]} />
          <KV title="Where the money is" items={[['Last known', 'Not located, not seen by Lighthouse'], ['Fresh status', 'Located: received to the deposit address 10:14am UTC'], ['Why', 'The memo was missing, so it wasn’t credited'], ['Close with', 'Credited or returned, not creditable, or never received']]} />
        </Pair>
        <KV title="Partner escalation" items={[['Escalation', 'PE-0097, Reap custody'], ['Raised', '2:02pm Nov 22, 2026 UTC by Priya Nair'], ['Partner reference', 'REAP-77410'], ['Response', 'Answered inside the 24h commitment']]} />
        {requested && <RecordTable title="Correction" columns={['Correction', 'Approver', 'Status']} onAction={() => go('#/correction')} rows={[['Credit 1,250.00 USDC to the customer', 'Waiting for a second approver', ['Awaiting approval', 'azure']]]} />}
      </Record>
      <Modal isOpen={dialog === 'correction'} onOpenChange={(o) => !o && setDialog(null)} width="m">
        <Dialog title="Request a correction" subtitle="Corrections post as reversal entries. A second person approves before anything posts, and you can’t approve your own."
          footer={<ButtonGroup><Button slot="close" variant="outlined" tone="secondary" size="m">Cancel</Button><Button size="m" onPress={() => { setDialog(null); setRequested(true); toast('Correction sent for approval · passkey confirmed'); }}>Verify and request</Button></ButtonGroup>}>
          <NumberField label="Amount" suffix="USDC" defaultValue={1250} formatOptions={{ minimumFractionDigits: 2 }} />
          <Select label="Direction" items={['Credit to the customer', 'Debit from the customer']} defaultSelectedKey="Credit to the customer" />
          <Select label="Reason code" items={['Deposit received without memo', 'Duplicate credit', 'Wrong network']} defaultSelectedKey="Deposit received without memo" />
          <p className="text-body-small lh-secondary">Evidence attached: MC-0213, custody partner status 10:14am UTC, PE-0097.</p>
        </Dialog>
      </Modal>
    </>
  );
}

// 4.0.b Correction to approve, 2.2 Waiting for your passkey, 2.2.a Passkey not confirmed: the four-eyes approval.
function Correction({ preset = {} }) {
  const [passkey, verify] = usePasskey(preset.stepup);
  return (
    <Record id="mc-0213-approve" crumbs={[{ label: 'Approvals', href: '#/correction' }, { label: 'Approve a correction' }]} title="Approve a correction" caption="MC-0213" tabs={['Overview', 'Evidence']}
      badges={<Tone tone="azure">Awaiting your approval</Tone>}
      actions={<><Button size="s" isPending={passkey === 'waiting'} pendingLabel="Waiting for your passkey" onPress={() => verify(() => { toast('Correction posted · passkey confirmed', 'success'); go('#/'); })}>{passkey === 'failed' ? 'Try again' : 'Approve'}</Button>{sButton('Reject with reason', () => { toast('Returned to Priya with your reason'); go('#/'); }, 'outlined')}</>}>
      {passkey === 'failed'
        ? <Banner tone="danger" title="Passkey not confirmed">Nothing was approved. Try again when you’re ready.</Banner>
        : <Banner tone="info" title="Your passkey confirms it">{passkey === 'waiting' ? 'Confirm with your passkey in the window your browser opens. This approval covers this correction only.' : 'Approving asks for your passkey. Mei Lin sees the correction attached to the deposit it corrects.'}</Banner>}
      <Pair>
        <KV title="Correction" items={[['Amount', '1,250.00 USDC'], ['Direction', 'Credit to the customer'], ['Reason code', 'Deposit received without memo'], ['Posts as', 'Reversal entry attached to the deposit'], ['Requested by', 'Priya Nair at 10:31am UTC']]} />
        <KV title="Customer" items={[['Name', 'Mei Lin T••'], ['Customer', 'CUS-•••5512'], ['Balance after', '11,730.00 USDC'], ['Your role', 'Not involved in this case']]} />
      </Pair>
      <RecordTable title="Evidence" columns={['Evidence', 'Detail']} rows={[['Custody partner status', 'Received to the deposit address, 10:14am UTC'], ['Partner escalation PE-0097', 'Answered by Reap inside its commitment'], ['Customer report', 'USDC on Solana, 5hT9…aQ2e']]} />
    </Record>
  );
}
