import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Form, MenuTrigger, Button as AriaButton, CheckboxGroup, Label, Link as AriaLink } from 'react-aria-components';
import { Checkbox } from '../serenity/Fields.jsx';
import { Disclosure } from '../serenity/Layout.jsx';
import { useFilters, FilterButton, FiltersDialog, FilterTags, NoMatches, SortButton, sortItems } from '../serenity/Filters.jsx';
import { Button, ButtonGroup, ButtonIcon, cx } from '../serenity/Button.jsx';
import { TextField, Select } from '../serenity/Fields.jsx';
import { Dialog, Modal, Sheet, toast, Popover, Menu, MenuItem } from '../serenity/Overlays.jsx';
import { Icon } from '../icons.jsx';
import { Stat, DescriptionList, EmptyState, Avatar, Badge } from '../serenity/Content.jsx';
import { Header, Tone, SegmentedControl, Switch, H2, Item, DropZone } from '../serenity/Data.jsx';
import { useStore } from '../data.js';
import { fmt } from '../format.js';
import { useWide, useMedia } from '../hooks.js';
import { IOS } from '../platform.js';

const go = (h) => { location.hash = h; };

// Tasks (Figma 63:5056): Stage 1 has one account owner (specification for the designer, section 2), so a task is something
// Lighthouse asks the owner to do (5.1 documents and yearly checks, 5.4 card activation and dispute questions), never an
// approval between people. Since Dec 17, 2026 one column of tasks (To do, In review and Done one under another) with the
// selected task beside it, in place of the board of three columns and of the centred dialog. From 1024 the list is a Pane of
// its own (up to Size/480, it scrolls by itself) and the details take the rest of the width; one task is always selected, so
// they have no X. From 768 to 1023 a task opens in a Sheet from the end edge; on a phone and on iOS as its own page.
// Routes: #/tasks (the first task to do), #/tasks/<id>.
export function Tasks({ parts = [], preset }) {
  const sheet = useMedia('(min-width: 768px)') && !IOS;
  const split = useWide() && !IOS;
  const id = parts[0];
  if (id && !sheet) return <TaskDetail id={id} />;
  return (
    <>
      <TaskList preset={preset} id={id} split={split} />
      {sheet && !split && <TaskSheet key={id || 'none'} id={id} />}
    </>
  );
}

const findTask = (state, id) => (id && (state.tasks.find((x) => x.id === id) || state.completedTasks.find((x) => x.id === id))) || undefined;

// One column in three groups: To do and In review hold the open tasks, Done what is finished. A group with nothing in it is
// left out. With nothing open, the all-caught-up EmptyState stands beside the list from 1024 and over the Done group below
// it; with no task at all, it is the page.
const GROUPS = [['To do', 'azure'], ['In review', 'azure'], ['Done', 'green']];
const CAUGHT_UP = { icon: 'check-circle', title: 'You’re all caught up', description: 'When we need something from you, like a document or a check, it shows up here.' };

// Filters (Dec 10, 2026; Serenity Filters, SR-189 to SR-197): the filters Button: Icon in the PageHeader opens Dialog: Filters
// (Modal m: one Disclosure per filter, Cancel, Save and Apply); applied filters show as a FilterBar between the header and
// the list, one Tag: Filter per field, Clear all with a Toast and Undo, and the result count. Nothing changes before Apply.
const KINDS = ['Account checks', 'Cards', 'Payment disputes', 'Money and wallets'];
export const kindOf = (t) => (/dispute/i.test(`${t.type || ''} ${t.result || ''}`) ? 'Payment disputes' : t.icon === 'credit-card' ? 'Cards' : t.icon === 'bank' || t.icon === 'wallet' ? 'Money and wallets' : 'Account checks');
const STATUSES = ['To do', 'In review', 'Done'];
// The shared filters and sorting (Filters.jsx, Dec 10, 2026): Kind, then Status; the list sorts inside every group by the
// date on the card or the amount, from the sort icon beside the filters icon in the PageHeader (Dec 15, 2026).
const FIELDS = [
  { id: 'kinds', label: 'Kind', options: KINDS, get: kindOf },
  { id: 'statuses', label: 'Status', options: STATUSES, get: (t) => t.status },
];
const SORTS = [
  { id: 'date', label: 'Date', kind: 'date', get: (t) => t.date || t.meta },
  { id: 'amount', label: 'Amount', kind: 'number', get: (t) => t.amount },
];

function TaskList({ preset = {}, id, split }) {
  const { state } = useStore();
  const filters = useFilters(FIELDS, preset.filters, preset.filtersOpen);
  const [sort, setSort] = useState(preset.sort || null);
  const open = state.tasks;
  const done = state.completedTasks;
  // 2.0 (Figma Tasks 1.0): the caption counts the two open groups, "6 to do, 4 in review".
  const nTodo = open.filter((t) => t.status === 'To do').length, nReview = open.filter((t) => t.status === 'In review').length;
  const caption = open.length ? [nTodo && `${nTodo} to do`, nReview && `${nReview} in review`].filter(Boolean).join(', ') : 'No open tasks';
  const itemsOf = (label) => sortItems((label === 'Done' ? done : open.filter((t) => t.status === label)).filter(filters.test), SORTS, sort);
  const applied = filters.applied;
  const shown = GROUPS.reduce((n, [label]) => n + itemsOf(label).length, 0);
  const groups = applied && filters.value.statuses.length ? GROUPS.filter(([l]) => filters.value.statuses.includes(l)) : GROUPS;
  const any = open.length + done.length > 0;
  // The task beside the list: the one opened, else the first task to do; with filters on, the first one left. With nothing to
  // do the details say so until a task is picked.
  const visible = groups.flatMap(([label]) => itemsOf(label));
  const first = applied ? visible[0] : itemsOf('To do')[0];
  const current = split ? (visible.find((t) => t.id === id) || first) : undefined;
  const list = useRef(null);
  // An address or another page can open a task further down: its card comes into view once both Panes are laid out.
  useEffect(() => {
    if (!id || !split) return undefined;
    const r = setTimeout(() => list.current?.querySelector('.is-selected')?.scrollIntoView({ block: 'nearest' }), 0);
    return () => clearTimeout(r);
  }, [id, split]);
  return (
    <>
      <Header inline title="Tasks" description={caption} actions={<><FilterButton filters={filters} />{any && <SortButton sorts={SORTS} sort={sort} onSortChange={setSort} />}</>} />
      <div ref={list} className="lh-section lh-stack lh-task-list">
        <FilterTags filters={filters} shown={shown} />
        {!any
          ? <EmptyState {...CAUGHT_UP} />
          : applied && !shown
            ? <NoMatches filters={filters} what="tasks" />
            : (
              // Every task is the same white card with a Stroke/Subtle edge: the icon and two lines on top, then the date and the
              // amount; no action button on the card (Dec 11, 2026, 20:00), the action is with the details.
              <div className="lh-board">
                {!split && !nTodo && !applied && <EmptyState size="m" {...CAUGHT_UP} />}
                {groups.map(([label]) => {
                  const items = itemsOf(label);
                  if (!items.length) return null;
                  const hid = `tg-${label.replace(/\s/g, '')}`;
                  return (
                    <section key={label} className="lh-board-col" aria-labelledby={hid}>
                      <h2 id={hid} className="lh-board-head"><span className="text-subtitle-small">{label}</span><span className="text-body-medium lh-muted num">{items.length}</span></h2>
                      <ul className="lh-board-cards" aria-label={label}>
                        {items.map((t) => <li key={t.id}><BoardCard t={t} column={label} isSelected={current?.id === t.id} onOpen={IOS && label === 'Done' ? undefined : () => go(`#/tasks/${t.id}`)} /></li>)}
                      </ul>
                    </section>
                  );
                })}
              </div>
            )}
      </div>
      {split && any && !(applied && !shown) && <TaskAside t={current} id={id} />}
      <FiltersDialog filters={filters} />
    </>
  );
}

// The 2.0 task card (Dec 11, 2026). The title area is the card's button (its hit area covers the card), so the whole card opens
// the task. Every group has the same card; the footer holds the date and the amount.
function BoardCard({ t, column, onOpen, isSelected }) {
  const done = column === 'Done';
  const sub = done ? t.result : t.type;
  const meta = done ? t.date : t.meta;
  const text = (
    <>
      <span className="lh-entity" aria-hidden="true"><Icon name={t.icon || 'check-circle'} size={20} /></span>
      <span className="lh-row-text"><span className="text-body-large lh-task-title">{t.title}</span><span className="text-body-small lh-muted lh-task-title">{sub}</span></span>
    </>
  );
  return (
    // The focus ring of the title button is drawn on the whole card (data-focus-ring marks the part that draws it).
    <div className={cx('lh-board-card', onOpen && 'is-action', isSelected && 'is-selected')} data-focus-ring={onOpen ? '' : undefined}>
      {onOpen
        ? <AriaButton onPress={onOpen} aria-current={isSelected || undefined} className="lh-board-top lh-board-hit">{text}</AriaButton>
        : <div className="lh-board-top">{text}</div>}
      <div className="lh-board-foot">
        <span className={cx('text-body-small num', t.warn && !done ? 'lh-warning' : 'lh-muted')}>{meta}</span>
        {t.amount != null && <span className="text-body-strong-medium num">{fmt(t.amount)} USDC</span>}
      </div>
    </div>
  );
}

// TaskCard (local to Lighthouse, Figma 🔗 Components 883:8954), one anatomy for every task since Dec 10, 2026: the kind of
// task as an Entity on a round plate beside the title and its type (two lines, cut with an ellipsis), then one footer line
// with the date on the left (Text/Warning when it is due soon) and the amount on the right when the task has one. Every
// card has the same two rows, so cards in a column line up; Done cards look the same and do not open.
function TaskCard({ t, done, onPress, isSelected }) {
  const meta = done ? t.date : t.meta;
  const body = (
    <>
      <span className="lh-task-top">
        <span className="lh-task-icon" aria-hidden="true"><Icon name={t.icon || 'check-circle'} size={16} /></span>
        <span className="lh-task-text">
          <span className="text-body-strong-medium lh-task-title">{t.title}</span>
          <span className="text-caption-medium lh-secondary lh-task-title">{done ? t.result : t.type}</span>
        </span>
      </span>
      <span className="lh-task-foot">
        <span className={cx('text-caption-medium num', t.warn && !done ? 'lh-warning' : 'lh-secondary')}>{meta}</span>
        {t.amount != null && <span className="text-body-strong-medium num">{fmt(t.amount)} USDC</span>}
      </span>
    </>
  );
  if (!onPress) return <div className="lh-task-card is-done">{body}</div>;
  return <AriaButton onPress={onPress} aria-current={isSelected || undefined} className={({ isFocusVisible }) => cx('lh-task-card', 'motion-feedback-press', isSelected && 'is-selected', isFocusVisible && 'effect-focus-neutral')}>{body}</AriaButton>;
}

// What each task shows (Figma Tasks 1.1.a–1.1.e): the panel title, the badge, the Stat (or none), the details and the one
// main action (SheetContent footer: one primary button). A task in review has no action: we tell the owner when we reply.
const DETAILS = {
  k1: { title: 'Send a proof of address', badge: ['Due Sep 12, 2026', 'amber'], desc: 'We need it to confirm your business address.', rows: [['What we need', 'A bank statement or a utility\u00A0bill'], ['Dated', 'In the last 3 months'], ['Name on it', 'Dawid Nowak'], ['Address', 'The one on file']], action: 'Send document' },
  k2: { title: 'Verify your identity again', badge: ['Due Sep 30, 2026', 'azure'], rows: [['Why', 'We check every account once a year'], ['Takes', 'About 3 minutes'], ['You need', 'Your ID and your phone']], action: 'Verify again' },
  k3: { title: 'Activate Spare card', badge: ['Delivered Sep 4, 2026', 'neutral'], rows: [['Card', 'Physical ••3745'], ['Delivered to', 'Your address on file'], ['Until then', 'Use Main card or a virtual card']], action: 'Activate card' },
  k4: { title: 'Grab', badge: ['Payment dispute', 'azure'], stat: ['18.20', 'Amount, USDC', 'Card payment · Aug 23, 2026'], rows: [['Card', 'Main card ••5555'], ['Questions', '3, about 2 minutes'], ['Opened', 'Sep 3, 2026']], action: 'Answer questions' },
  k5: { title: 'Deli 77', badge: ['In review', 'neutral'], stat: ['63.53', 'Amount, USDC', 'Card payment · Aug 27, 2026'], rows: [['Card', 'Main card ••5555'], ['Sent', 'Sep 2, 2026'], ['We reply by', 'Sep 26, 2026']] },
  k6: { title: 'Your sending wallet', badge: ['In review', 'neutral'], rows: [['Wallet', '0x71C2…9A4F'], ['Network', 'Base'], ['We reply by', 'Sep 8, 2026']] },
  // More examples (Dec 10, 2026; Figma Tasks 1.0): a deposit we need details for, the yearly tax residency check, a second
  // dispute and a phone number change in review. Panels: Figma Tasks 1.1.f Deposit details and 1.1.g Tax residency.
  k7: { title: 'Add details to a deposit', badge: ['Due Sep 15, 2026', 'azure'], stat: ['25,000.00', 'Amount, USDC', 'Bank transfer · Sep 3, 2026'], rows: [['From', 'Northwind Ltd'], ['To', 'Operating'], ['What we need', 'What the payment was for'], ['Takes', 'About 2 minutes']], action: 'Add details' },
  k8: { title: 'Confirm your tax residency', badge: ['Due Oct 1, 2026', 'azure'], rows: [['Why', 'We check every account once a year'], ['Country on file', 'Singapore'], ['Takes', 'About 1 minute']], action: 'Confirm' },
  k9: { title: 'Uber', badge: ['In review', 'neutral'], stat: ['24.60', 'Amount, USDC', 'Card payment · Aug 25, 2026'], rows: [['Card', 'Main card ••5555'], ['Sent', 'Sep 4, 2026'], ['We reply by', 'Sep 24, 2026']] },
  k10: { title: 'New phone number', badge: ['In review', 'neutral'], rows: [['New number', '+65 •••• 4821'], ['Sent', 'Sep 5, 2026'], ['We reply by', 'Sep 9, 2026']] },
};
// Done tasks open too since Dec 17, 2026 (Figma Tasks 1.1.h): what came of it and when, no action.
const DONE = {
  d0: { stat: ['15.99', 'Amount, USDC', 'Payment dispute'], rows: [['Result', 'Refunded'], ['Finished', 'Aug 30, 2026']] },
  d1: { rows: [['Card', 'Physical ••5555'], ['Finished', 'Aug 28, 2026']] },
  d2: { rows: [['Account', 'DBS ••4417'], ['Finished', 'Aug 22, 2026']] },
};
const detailsOf = (t) => (t.result
  ? { title: t.title, badge: ['Done', 'green'], rows: [['Task', t.result], ['Finished', t.date]], ...DONE[t.id] }
  : DETAILS[t.id] || { title: t.title, badge: [t.status, t.tone], rows: [['Task', t.type], ['Status', t.status]] });

// Shared by the Sheet and the phone page: the one action of a task. Sending something moves the task to In review; activating
// the card finishes it (Figma 1.0.b Document sent, 1.0.e Card activated).
function useTaskAction(t) {
  const { dispatch } = useStore();
  const [pending, setPending] = useState(false);
  // A document task takes its file in the DropZone first; Send document stays on and, pressed early, the DropZone says what
  // is missing (SR-130).
  const [file, setFileName] = useState(null);
  const [missing, setMissing] = useState(false);
  const setFile = (f) => { setFileName(f); setMissing(false); };
  const tid = t && t.id;
  useEffect(() => { setFileName(null); setMissing(false); setPending(false); }, [tid]);
  const run = () => {
    if (t.action === 'upload' && !file) { setMissing(true); return; }
    setPending(true);
    setTimeout(() => {
      if (t.action === 'activate') { dispatch({ type: 'task-resolve', id: t.id, result: 'Physical card ••3745', status: 'Done', tone: 'green' }); toast('Spare card is active', 'success', { description: 'Physical card ••3745' }); }
      else if (t.action === 'upload') { dispatch({ type: 'task-move', id: t.id, title: 'Proof of address', meta: 'We reply by Sep 10, 2026' }); toast('Document sent', 'success', { description: 'We’ll reply by Sep 10, 2026' }); }
      else if (t.action === 'verify') { dispatch({ type: 'task-move', id: t.id, title: 'Identity check', meta: 'We reply by Sep 9, 2026' }); toast('Verification sent', 'success', { description: 'We’ll reply by Sep 9, 2026' }); }
      else if (t.action === 'deposit') { dispatch({ type: 'task-move', id: t.id, title: 'Deposit details', meta: 'We reply by Sep 12, 2026' }); toast('Details sent', 'success', { description: 'We’ll reply by Sep 12, 2026' }); }
      else if (t.action === 'tax') { dispatch({ type: 'task-move', id: t.id, title: 'Tax residency', meta: 'We reply by Sep 11, 2026' }); toast('Tax residency sent', 'success', { description: 'We’ll reply by Sep 11, 2026' }); }
      else if (t.action === 'answer') { dispatch({ type: 'task-move', id: t.id, meta: 'We reply by Sep 27, 2026' }); toast('Answers sent', 'success', { description: 'We’ll reply by Sep 27, 2026' }); }
      go('#/tasks');
    }, 600);
  };
  return { pending, run, file, setFile, missing };
}

// What every way of opening a task shows: the badge, a line on why we ask, the details and, for a
// document, the DropZone (Serenity DropZone with a FileTrigger).
function TaskBody({ t, a, size, heading, badge = true }) {
  const d = detailsOf(t);
  return (
    <>
      {badge && <div><Tone tone={d.badge[1]}>{d.badge[0]}</Tone></div>}
      {d.desc && <p className="text-body-medium lh-secondary lh-flush">{d.desc}</p>}
      <TaskFacts t={t} size={size} heading={heading} />
      {t.action === 'upload' && (
        <div className="lh-stack lh-stack--tight">
          <DropZone label="Drag your document here" description="PDF, JPG or PNG, up to 10 MB" button="Choose file" file={a.file} onFile={a.setFile} />
          {a.missing && <span role="alert" className="text-body-small srn-field-error">Add your document first.</span>}
        </div>
      )}
    </>
  );
}

function TaskFacts({ t, size = 'm', heading }) {
  const d = detailsOf(t);
  const list = <DescriptionList items={d.rows} />;
  return (
    <>
      {d.stat && <Stat size={size} value={d.stat[0]} description={d.stat[2]}>{d.stat[1]}</Stat>}
      {heading ? <section className="lh-stack" aria-labelledby="td"><H2 id="td">Details</H2>{list}</section> : list}
    </>
  );
}

// Figma 1.1 at 768: the list stays under the Scrim, the task slides in from the end edge.
function TaskSheet({ id }) {
  const { state } = useStore();
  const t = findTask(state, id);
  const a = useTaskAction(t);
  const d = t ? detailsOf(t) : {};
  const close = () => go('#/tasks');
  return (
    <Sheet position="end" isOpen={!!t} onOpenChange={(o) => !o && close()}>
      {t && (
        <Dialog isDismissible title={d.title} className="lh-task-dialog"
          footer={d.action && t.action ? <ButtonGroup><Button size="m" onPress={a.run} isPending={a.pending} pendingLabel="Working">{d.action}</Button></ButtonGroup> : undefined}>
          <TaskBody t={t} a={a} />
        </Dialog>
      )}
    </Sheet>
  );
}

// Figma 1.1 at 1440: the details in the second Pane of the shell, never a dialog: focus is not trapped. Focus moves to the
// title when a card is pressed and when the action moved the task on and the next one took its place, never on load or when
// a filter changes what is selected.
function TaskAside({ t, id }) {
  const [slot, setSlot] = useState(null);
  useLayoutEffect(() => { setSlot(document.getElementById('lh-aside')); }, []);
  const a = useTaskAction(t || {});
  const head = useRef(null);
  const loaded = useRef(false);
  const acted = useRef(false);
  const shown = t ? t.id : 'caught-up';
  useEffect(() => {
    const move = loaded.current && (acted.current || id);
    loaded.current = true;
    acted.current = false;
    if (!move) return undefined;
    const r = setTimeout(() => head.current?.focus({ preventScroll: true }), 60);
    return () => clearTimeout(r);
  }, [shown]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!slot) return null;
  if (!t) {
    return createPortal(
      <section className="lh-aside lh-aside--task lh-aside--empty motion-enter-fade" aria-label="Task details" ref={head} tabIndex={-1}><EmptyState size="m" headingLevel={2} {...CAUGHT_UP} /></section>,
      slot,
    );
  }
  const d = detailsOf(t);
  const run = () => { acted.current = t.action !== 'upload' || !!a.file; a.run(); };
  return createPortal(
    <section className="lh-aside lh-aside--task" aria-labelledby="task-aside-title">
      <div key={t.id} className="lh-task-detail motion-enter-fade">
        <div className="lh-task-detail-head">
          <h2 id="task-aside-title" ref={head} tabIndex={-1} className="text-subtitle-medium srn-dialog-title lh-flush">{d.title}</h2>
          <div><Tone tone={d.badge[1]}>{d.badge[0]}</Tone></div>
        </div>
        <TaskBody t={t} a={a} badge={false} />
        {d.action && t.action && <ButtonGroup className="lh-task-detail-foot"><Button size="m" onPress={run} isPending={a.pending} pendingLabel="Working">{d.action}</Button></ButtonGroup>}
      </div>
    </section>,
    slot,
  );
}

// Phone (390) and iOS: the task as its own page with its one action.
function TaskDetail({ id }) {
  const { state } = useStore();
  const t = findTask(state, id);
  const a = useTaskAction(t);
  if (!t) return <div className="lh-section"><EmptyState size="m" headingLevel={1} icon="check-circle" title="This task is done" description="You’ll find it under Done." action={<Button size="s" variant="outlined" tone="secondary" href="#/tasks">Back to Tasks</Button>} /></div>;
  const d = detailsOf(t);
  return (
    <>
      <Header inline title={d.title} crumbs={[{ label: 'Tasks', href: '#/tasks' }, { label: d.title }]} badges={<Tone tone={d.badge[1]}>{d.badge[0]}</Tone>} />
      <div className="lh-section lh-stack lh-inv-detail">
        <div className="lh-detail-main lh-stack">
          <TaskBody t={t} a={a} size="l" heading badge={false} />
          {d.action && t.action && <div className="lh-stack lh-stack--tight lh-draft-actions"><Button size="l" onPress={a.run} isPending={a.pending} pendingLabel="Working">{d.action}</Button></div>}
        </div>
      </div>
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
  // Lighthouse 2.0 (Figma Gen Z, section A, 7.0 Settings 1290:34953): #/settings is the list itself, the profile on top.
  if (!parts[0]) return <SettingsHome theme={theme} onTheme={onTheme} />;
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

const SETTINGS_ROWS = [
  { id: 'account', title: 'Account', meta: 'Name, email, photo', icon: 'user', href: '#/settings/account' },
  { id: 'security', title: 'Security', meta: 'Passkey, second factor', icon: 'shield' },
  { id: 'notifications', title: 'Notifications', meta: 'Push and email', icon: 'bell' },
  { id: 'preferences', title: 'Preferences', meta: 'Theme, language', icon: 'settings', href: '#/settings/preferences' },
  { id: 'privacy', title: 'Privacy and data', meta: 'Download or delete your data', icon: 'lock', href: '#/settings/privacy' },
  { id: 'help', title: 'Help', meta: 'Questions and support', icon: 'info', href: '#/help' },
];
function SettingsHome({ theme, onTheme }) {
  const { state } = useStore();
  const s = state.settings;
  return (
    <>
      <header className="lh-title"><h1 className="text-subtitle-large">Settings</h1></header>
      <div className="lh-section lh-profile">
        <Avatar src="/assets/avatar.jpg" size="m" />
        <span className="lh-row-text"><span className="text-body-large">{s.first} {s.last}</span><span className="text-body-small lh-muted">{s.email} · Firefly LLC</span></span>
      </div>
      <section className="lh-section lh-block" aria-labelledby="h-appearance">
        <div className="lh-block-head"><h2 id="h-appearance" className="text-subtitle-small">Appearance</h2></div>
        <div><SegmentedControl label="Appearance" size="s" items={[{ id: 'light', label: 'Light' }, { id: 'dark', label: 'Dark' }, { id: 'system', label: 'Auto' }]} value={theme} onChange={onTheme} /></div>
      </section>
      <div className="lh-section">
        <ul className="lh-rows" aria-label="Settings">
          {SETTINGS_ROWS.map((r) => (
            <li key={r.id} className="lh-row-item">
              {(() => {
                const cls = ({ isFocusVisible, isHovered }) => cx('lh-row', 'motion-feedback-hover', isHovered && 'is-hovered', isFocusVisible && 'effect-focus-inset-neutral');
                const inner = <><span className="lh-entity" aria-hidden="true"><Icon name={r.icon} size={20} /></span><span className="lh-row-text"><span className="text-body-large">{r.title}</span><span className="text-body-small lh-muted">{r.meta}</span></span><span className="lh-entity" aria-hidden="true"><Icon name="chevron-right" size={20} /></span></>;
                return r.href ? <AriaLink href={r.href} className={cls}>{inner}</AriaLink> : <AriaButton onPress={() => toast(`${r.title} opens here in the product`)} className={cls}>{inner}</AriaButton>;
              })()}
            </li>
          ))}
        </ul>
      </div>
      <div className="lh-section"><Button size="m" variant="outlined" tone="secondary" onPress={() => toast('Log out is turned off in the prototype')}>Log out</Button></div>
    </>
  );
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
