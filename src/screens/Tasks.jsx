import React, { useState } from 'react';
import { Form, MenuTrigger, Button as AriaButton } from 'react-aria-components';
import { Button, ButtonGroup, ButtonIcon, cx } from '../serenity/Button.jsx';
import { TextField, Select } from '../serenity/Fields.jsx';
import { Dialog, Modal, Sheet, toast, Popover, Menu, MenuItem } from '../serenity/Overlays.jsx';
import { Icon } from '../icons.jsx';
import { Stat, DescriptionList, EmptyState, Avatar, Badge } from '../serenity/Content.jsx';
import { Header, Tone, SegmentedControl, Switch, H2, Item } from '../serenity/Data.jsx';
import { useStore } from '../data.js';
import { fmt } from '../format.js';
import { useWide, useMedia, usePreset } from '../hooks.js';
import { IOS } from '../platform.js';

const go = (h) => { location.hash = h; };

// Tasks (Figma 63:5057, rebuilt Dec 8, 2026 on the card board 885:13514): 1.0 Incomplete · Completed as TaskCards grouped by
// status (a board of three columns from 1024, the groups one under another below it), 1.0.d all caught up, and 1.1 the task
// in a Sheet from the end edge (position=end, Dialog inside) from 768; on a phone and on iOS the task opens as its own page.
// Routes: #/tasks, #/tasks/<id>, #/tasks/<id>/decline.
export function Tasks({ parts = [], preset }) {
  const sheet = useMedia('(min-width: 768px)') && !IOS;
  if (parts[0] && !sheet) return <TaskDetail id={parts[0]} declining={parts[1] === 'decline'} />;
  return (
    <>
      <TaskList preset={preset} />
      {sheet && <TaskSheet key={parts[0] || 'none'} id={parts[0]} declining={parts[1] === 'decline'} />}
    </>
  );
}

const GROUPS = {
  open: [['Needs approval', 'azure'], ['Needs review', 'amber'], ['Scheduled', 'neutral']],
  done: [['Approved', 'green'], ['Declined', 'red'], ['Done', 'neutral']],
};
const doneGroup = (t) => (t.status === 'Approved' || t.status === 'Declined' ? t.status : 'Done');
// Library portraits (SR-291), the same person everywhere: person4 Darrell, person5 Alice, person6 Landon, person7 Kristin.
const PORTRAIT = { 'Darrell Steward': 'darrell', 'Alice Cooper': 'alice', 'Landon Shepherd': 'landon', 'Kristin Watson': 'kristin' };

function TaskList({ preset }) {
  const { state } = useStore();
  const p = usePreset('tasks', preset);
  const [view, setView] = useState(p.view || 'open');
  const wide = useWide();
  const open = view === 'open';
  const list = open ? state.tasks : state.completedTasks;
  const caption = open ? (state.tasks.length ? `${state.tasks.length} open` : 'No open tasks') : `${state.completedTasks.length} completed this month`;
  return (
    <>
      <Header inline title="Tasks" description={caption} toggles={<SegmentedControl label="View" items={[{ id: 'open', label: 'Incomplete' }, { id: 'done', label: 'Completed' }]} value={view} onChange={setView} />} />
      <div className="lh-section">
        {!list.length
          ? <EmptyState icon="check-circle" title="You’re all caught up" description="New approvals and reviews will show up here." />
          : (
            <div className={cx('lh-task-board', wide && 'lh-task-board--columns')}>
              {GROUPS[view].map(([label, tone]) => {
                const items = list.filter((t) => (open ? t.status : doneGroup(t)) === label);
                if (!items.length && !wide) return null;
                const hid = `tg-${label.replace(/\s/g, '')}`;
                return (
                  <section key={label} className="lh-task-col" aria-labelledby={hid}>
                    <h2 id={hid} className="lh-task-col-head"><Badge tone={tone}>{label}</Badge><span className="text-body-medium lh-secondary num">{items.length}</span></h2>
                    <div className="lh-task-cards">
                      {items.map((t) => <TaskCard key={t.id} t={t} done={!open} onPress={open ? () => go(`#/tasks/${t.id}`) : undefined} />)}
                    </div>
                  </section>
                );
              })}
            </div>
          )}
      </div>
    </>
  );
}

// TaskCard (local to Lighthouse, Figma 🔗 Components 883:8954): the kind of task as an Entity on a round plate, the title and
// its type, the amount (Subtitle/Medium), and a footer with who asked (Avatar xs, portrait) and a meta line; a deadline in
// Text/Warning. On the board the card is Surface/Default in a Surface/Sunken column; below 1024 it is Surface/Sunken.
function TaskCard({ t, done, onPress }) {
  const person = !done && t.person;
  const meta = done ? t.date : t.meta;
  const body = (
    <>
      <span className="lh-task-icon" aria-hidden="true"><Icon name={t.icon || 'check-circle'} size={20} /></span>
      <span className="lh-task-text">
        <span className="text-body-strong-medium">{t.title}</span>
        <span className="text-caption-medium lh-secondary">{done ? t.result : t.type}</span>
      </span>
      {t.amount != null && <span className="text-subtitle-medium num">{fmt(t.amount)} USDC</span>}
      {(person || meta) && (
        <span className="lh-task-foot">
          {person && <span className="lh-task-person"><Avatar src={`/assets/portrait-${PORTRAIT[person]}.jpg`} size="xs" /><span className="text-caption-medium lh-secondary">{person}</span></span>}
          {meta && <span className={cx('text-caption-medium num', t.warn ? 'lh-warning' : 'lh-secondary')}>{meta}</span>}
        </span>
      )}
    </>
  );
  if (!onPress) return <div className="lh-task-card">{body}</div>;
  return <AriaButton onPress={onPress} className={({ isFocusVisible }) => cx('lh-task-card', 'motion-feedback-press', isFocusVisible && 'effect-focus-neutral')}>{body}</AriaButton>;
}

// Shared by the Sheet and the phone page: what the task is, approve, decline with a reason.
function useTaskActions(t) {
  const { dispatch } = useStore();
  const [pending, setPending] = useState(false);
  const isPayment = t && (t.request || /Payment|transfer|monthly/i.test(t.type));
  const sub = t ? (t.amount != null ? `${fmt(t.amount)} USDC${t.request ? ' to Meridian' : ''}` : t.title) : '';
  const noun = isPayment ? 'Payment' : 'Request';
  const undo = t && { label: 'Undo', onPress: () => dispatch({ type: 'task-undo', id: t.id }) };
  const approve = () => { setPending(true); setTimeout(() => { dispatch({ type: 'task-resolve', id: t.id, result: 'Approved by you', status: 'Approved', tone: 'green' }); toast(`${noun} approved`, 'success', { description: sub, action: undo }); go('#/tasks'); }, 600); };
  const decline = (reason) => { dispatch({ type: 'task-resolve', id: t.id, result: reason.trim() ? `Declined: ${reason.trim()}` : 'Declined by you', status: 'Declined', tone: 'red' }); toast(`${noun} declined`, 'neutral', { description: sub, icon: 'notifications', action: undo }); go('#/tasks'); };
  const approveLabel = !t ? '' : t.status === 'Needs review' ? 'Mark as reviewed' : t.amount != null ? `Approve ${fmt(t.amount)} USDC` : 'Approve';
  const requester = !t ? '' : t.request ? 'Kristin Watson' : t.by === '—' ? 'The requester' : t.by;
  return { isPayment, pending, approve, decline, approveLabel, requester };
}

function TaskFacts({ t }) {
  const { state } = useStore();
  return (
    <>
      {t.amount != null && <Stat value={fmt(t.amount)} description={`Requested by ${t.request ? 'Kristin Watson · Sep 2, 2026' : t.by}`}>Amount, USDC</Stat>}
      <DescriptionList items={t.request
        ? [['From', 'Operating account'], ['Balance', `${fmt(state.accounts[0].balance)} USDC`], ['To', 'Meridian Health Supplies'], ['Invoice', '#MH-2291']]
        : [['Task', t.title], ['Type', t.type], ['Requested by', t.by], ['Status', t.status]]} />
    </>
  );
}

// Figma 1.1.a and 1.1.b at 1440 and 768: the board stays under the Scrim, the task slides in from the end edge. Decline turns
// the same Sheet into "Decline this payment?" with the optional reason; Cancel goes back to the task.
function TaskSheet({ id, declining }) {
  const { state } = useStore();
  const t = id && state.tasks.find((x) => x.id === id);
  const [mode, setMode] = useState(declining ? 'decline' : 'task');
  const [reason, setReason] = useState('');
  const a = useTaskActions(t);
  const close = () => go('#/tasks');
  return (
    <Sheet position="end" isOpen={!!t} onOpenChange={(o) => !o && close()}>
      {t && (mode === 'task'
        ? (
          <Dialog isDismissible title={a.isPayment ? 'Payment request' : t.type}
            footer={<ButtonGroup><Button variant="outlined" tone="secondary" size="m" onPress={() => setMode('decline')} isDisabled={a.pending}>Decline</Button><Button size="m" onPress={a.approve} isPending={a.pending} pendingLabel="Approving">{a.approveLabel}</Button></ButtonGroup>}>
            <div><Tone tone={t.request ? 'amber' : t.tone}>{t.request ? 'Expires in 6 hours' : t.status}</Tone></div>
            <TaskFacts t={t} />
          </Dialog>
        )
        : (
          <Form onSubmit={(e) => { e.preventDefault(); a.decline(reason); }} validationBehavior="aria" className="lh-sheet-form">
            <Dialog isDismissible title={a.isPayment ? 'Decline this payment?' : 'Decline this request?'}
              footer={<ButtonGroup><Button variant="outlined" tone="secondary" size="m" onPress={() => setMode('task')}>Cancel</Button><Button type="submit" size="m" tone="danger">Decline</Button></ButtonGroup>}>
              <TaskFacts t={t} />
              <TextField label="Reason" optional size="l" autoFocus placeholder="Duplicate invoice" value={reason} onChange={setReason} description={`${a.requester} will see this with the declined request.`} />
            </Dialog>
          </Form>
        ))}
    </Sheet>
  );
}

// Phone (390) and iOS: the task as its own page, Approve and Decline one under the other; Decline asks for the reason in a
// Modal (a bottom Sheet on iOS).
function TaskDetail({ id, declining }) {
  const { state } = useStore();
  const t = state.tasks.find((x) => x.id === id);
  const [decline, setDecline] = useState(!!declining);
  const [reason, setReason] = useState('');
  const a = useTaskActions(t);
  if (!t) return <div className="lh-section"><EmptyState size="m" headingLevel={1} icon="check-circle" title="This task is done" description="Someone approved or declined it." action={<Button size="s" variant="outlined" tone="secondary" href="#/tasks">Back to Tasks</Button>} /></div>;
  return (
    <>
      <Header inline title={a.isPayment ? 'Payment request' : t.type} crumbs={[{ label: 'Tasks', href: '#/tasks' }, { label: a.isPayment ? 'Payment request' : t.type }]} badges={<Tone tone={t.request ? 'amber' : t.tone}>{t.request ? 'Expires in 6 hours' : t.status}</Tone>}
        actions={(
          <MenuTrigger>
            <ButtonIcon size="s" isSquare={false} aria-label="More"><Icon name="more" size={16} /></ButtonIcon>
            <Popover placement="bottom end" className="srn-popover--menu">
              <Menu aria-label="Task actions" onAction={(k) => toast(k === 'remind' ? 'Reminder sent to Kristin Watson' : 'Task link copied')}>
                <MenuItem id="copy" leading={<Icon name="copy" size={16} />}>Copy link</MenuItem>
                <MenuItem id="remind" leading={<Icon name="notifications" size={16} />}>Remind requester</MenuItem>
              </Menu>
            </Popover>
          </MenuTrigger>
        )} />
      <div className="lh-section lh-stack lh-inv-detail">
        <div className="lh-detail-main lh-stack">
          {t.amount != null && <Stat size="l" value={fmt(t.amount)} description={`Requested by ${t.request ? 'Kristin Watson · Sep 2, 2026' : t.by}`}>Amount, USDC</Stat>}
          <section className="lh-stack" aria-labelledby="td"><H2 id="td">Details</H2>
            <DescriptionList items={t.request
              ? [['From', 'Operating account'], ['Balance', `${fmt(state.accounts[0].balance)} USDC`], ['To', 'Meridian Health Supplies'], ['Invoice', '#MH-2291']]
              : [['Task', t.title], ['Type', t.type], ['Requested by', t.by], ['Status', t.status]]} />
          </section>
          <div className="lh-stack lh-stack--tight lh-draft-actions">
            <Button size="l" onPress={a.approve} isPending={a.pending} pendingLabel="Approving">{a.approveLabel}</Button>
            <Button size="l" variant="outlined" tone="secondary" onPress={() => setDecline(true)} isDisabled={a.pending}>Decline</Button>
          </div>
        </div>
      </div>
      <Modal isOpen={decline} onOpenChange={setDecline}>
        <Form onSubmit={(e) => { e.preventDefault(); a.decline(reason); }} validationBehavior="aria">
          <Dialog title={a.isPayment ? 'Decline this payment?' : 'Decline this request?'}
            footer={<ButtonGroup><Button slot="close" variant="outlined" tone="secondary" size="m">Cancel</Button><Button type="submit" size="m" tone="danger">Decline</Button></ButtonGroup>}>
            <TextField label="Reason" optional size="l" autoFocus placeholder="Duplicate invoice" value={reason} onChange={setReason} description={`${a.requester} will see this with the declined request.`} />
          </Dialog>
        </Form>
      </Modal>
    </>
  );
}

// Settings (Figma 1.0 Settings): Account (save with a button), Preferences and Privacy and data (save automatically).
// No sub-navigation in Figma: breadcrumbs "Settings > <page>", the pages are reached from the Account Menu. Routes: #/settings,
// #/settings/preferences, #/settings/privacy.
const CITIES = { Poland: ['Warsaw', 'Kraków', 'Gdańsk'], Singapore: ['Singapore'], 'United Kingdom': ['London', 'Manchester'], 'United States': ['New York', 'San Francisco', 'Austin'] };
const PAGES = { account: 'Account', preferences: 'Preferences', privacy: 'Privacy and data' };

export function Settings({ parts = [], theme, onTheme }) {
  const { state, dispatch } = useStore();
  const tab = PAGES[parts[0]] ? parts[0] : 'account';
  const s = state.settings;
  const [deactivate, setDeactivate] = useState(false);
  const save = (patch) => { dispatch({ type: 'settings', patch }); toast('Changes saved', 'success'); };
  const header = <Header title={PAGES[tab]} crumbs={[{ label: 'Settings', href: '#/settings' }, { label: PAGES[tab] }]} description={tab === 'account' ? undefined : 'Changes save automatically.'} />;
  let body;
  if (tab === 'preferences') {
    body = (
      <div className="lh-form">
        <div className="srn-field"><span className="text-label-medium">Theme</span>
          <SegmentedControl label="Theme" items={[{ id: 'system', label: 'Auto' }, { id: 'light', label: 'Light' }, { id: 'dark', label: 'Dark' }]} value={theme} onChange={(t) => { onTheme(t); toast('Changes saved', 'success'); }} /></div>
        <Select label="Language" size="l" items={['English', 'Polski', 'Deutsch', 'Español']} selectedKey={s.language} onSelectionChange={(x) => save({ language: x })} />
        <Select label="Time zone" size="l" placeholder="Select a time zone" description="Detected from this device." items={['Europe/Warsaw (UTC+01:00)', 'Europe/London (UTC+00:00)', 'Asia/Singapore (UTC+08:00)', 'America/New_York (UTC−05:00)']} selectedKey={s.timeZone} onSelectionChange={(x) => save({ timeZone: x })} />
        <Switch leading isSelected={s.newsletter} onChange={(x) => save({ newsletter: x })} description="Receive a personalized email digest">Newsletter</Switch>
      </div>
    );
  } else if (tab === 'privacy') {
    body = (
      <>
        <div className="lh-form">
          <H2>Cookie preferences</H2>
          <Switch leading isSelected isDisabled description="Always on: Lighthouse needs them to work">Essential cookies</Switch>
          <Switch leading isSelected={s.analytics} onChange={(x) => save({ analytics: x })} description="Show us which pages people use">Analytics cookies</Switch>
          <Switch leading isSelected={s.marketing} onChange={(x) => save({ marketing: x })} description="Let partners show you relevant ads">Marketing cookies</Switch>
          <p className="text-body-small lh-secondary">Lighthouse and its partners use cookies to provide a better, safer and faster service.</p>
          <div className="lh-stack lh-stack--tight">
            <h2 className="text-label-small lh-section-label">Your data</h2>
            <Item label="Export your data" description="Request an archive of your data" onPress={() => toast('We’ll email you a link within 24 hours')} />
          </div>
          <Button size="l" variant="outlined" tone="danger" className="lh-full" onPress={() => setDeactivate(true)}>Deactivate account…</Button>
        </div>
        <Modal isOpen={deactivate} onOpenChange={setDeactivate}>
          <Dialog title="Deactivate your account?" subtitle="You’ll lose access to Lighthouse right away. Your company’s data stays with Firefly LLC."
            footer={<ButtonGroup className="srn-button-row"><Button slot="close" variant="outlined" tone="secondary" size="m">Keep account</Button><Button size="m" tone="danger" onPress={() => { setDeactivate(false); toast('Deactivation is turned off in the prototype'); }}>Deactivate</Button></ButtonGroup>} />
        </Modal>
      </>
    );
  } else {
    body = <AccountForm s={s} dispatch={dispatch} />;
  }
  return <div className="lh-narrow lh-settings">{header}{body}</div>;
}

function AccountForm({ s, dispatch }) {
  const [v, setV] = useState({ first: s.first, last: s.last, title: s.title, country: s.country, city: s.city, phone: s.phone, linkedin: s.linkedin || '', x: s.x || '' });
  const [err, setErr] = useState({});
  const set = (k) => (x) => setV((o) => ({ ...o, [k]: x, ...(k === 'country' ? { city: null } : {}) }));
  const submit = (e) => {
    e.preventDefault();
    const n = { first: v.first.trim() ? null : 'Enter your first name', last: v.last.trim() ? null : 'Enter your last name', country: v.country ? null : 'Select a country' };
    setErr(n);
    if (Object.values(n).some(Boolean)) return;
    dispatch({ type: 'settings', patch: v });
    toast('Changes saved', 'success', { description: 'Account details' });
  };
  return (
    <Form className="lh-form" onSubmit={submit} validationBehavior="aria">
      <div className="lh-avatar-edit"><Avatar src="/assets/avatar.jpg" size="xl" alt="" /><Button size="s" variant="outlined" tone="secondary" onPress={() => toast('Photo picker opens here')}>Change photo</Button></div>
      <div className="lh-email-row">
        <TextField label="Email" size="l" value={s.email} isDisabled />
        <Button size="l" variant="outlined" tone="secondary" onPress={() => toast('Email change opens in a Dialog in the product')}>Change</Button>
      </div>
      <TextField label="First name" size="l" value={v.first} onChange={set('first')} errorMessage={err.first} isInvalid={!!err.first} autoComplete="given-name" />
      <TextField label="Last name" size="l" value={v.last} onChange={set('last')} errorMessage={err.last} isInvalid={!!err.last} autoComplete="family-name" />
      <TextField label="Role" optional size="l" value={v.title} onChange={set('title')} autoComplete="organization-title" />
      <Select label="Country" size="l" placeholder="Select a country" items={Object.keys(CITIES)} selectedKey={v.country} onSelectionChange={set('country')} errorMessage={err.country} isInvalid={!!err.country} />
      <Select label="City" optional size="l" placeholder="Select a city" items={v.country ? CITIES[v.country] : []} isDisabled={!v.country} selectedKey={v.city} onSelectionChange={set('city')} />
      <TextField label="Phone" optional size="l" type="tel" value={v.phone} onChange={set('phone')} autoComplete="tel" />
      <TextField label="LinkedIn" optional size="l" placeholder="linkedin.com/in/your-name" value={v.linkedin} onChange={set('linkedin')} />
      <TextField label="X" optional size="l" placeholder="x.com/your-name" value={v.x} onChange={set('x')} />
      <div><Button type="submit" size="l" className="lh-full-phone">Save changes</Button></div>
      <div className="lh-stack lh-stack--tight lh-settings-security">
        <h2 className="text-label-small lh-section-label">Security</h2>
        <Item label="Password" description="Change or reset your password" onPress={() => toast('Password change opens in a Dialog in the product')} />
        <Item label="Two-factor authentication" description="Codes from an authenticator app" value="Off" onPress={() => toast('Two-factor setup opens in a Dialog in the product')} />
      </div>
    </Form>
  );
}
