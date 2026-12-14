import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { Form, MenuTrigger, SearchField, Input, Group, Link as AriaLink } from 'react-aria-components';
import { Button, ButtonGroup, ButtonIcon, Link, cx } from '../serenity/Button.jsx';
import { TextField, NumberField, Select } from '../serenity/Fields.jsx';
import { Dialog, Modal, Popover, Menu, MenuItem, MenuSection, toast } from '../serenity/Overlays.jsx';
import { DescriptionList, EmptyState, Stat } from '../serenity/Content.jsx';
import { Meter, Banner } from '../serenity/Status.jsx';
import { Header, Table, Tone, SegmentedControl, TabNav, TabPanelOf, Switch, PaymentCard, CardThumb, SwatchPicker, Pagination, H2 } from '../serenity/Data.jsx';
import { GridList, GridListItem } from '../serenity/GridList.jsx';
import { Icon } from '../icons.jsx';
import { useStore } from '../data.js';
import { useWide, useMedia } from '../hooks.js';
import { TableBar } from '../serenity/TableBar.jsx';
import { RowList, Named } from '../serenity/RowList.jsx';
import { KpiStrip } from '../serenity/Summary.jsx';

const CARD_VIEWS = [{ id: 'all', label: 'All cards' }, { id: 'Physical', label: 'Physical' }, { id: 'Virtual', label: 'Virtual' }];
// Filters and sorting, the same on every list (Filters.jsx, Dec 10, 2026): Status in Dialog: Filters (the type is the view);
// the Card and Spent this month columns sort.
const CARD_FIELDS = [{ id: 'status', label: 'Status', options: ['Active', 'Frozen', 'Suspended'], get: (c) => (c.frozen ? 'Frozen' : c.status) }];
// How much of its limit a card has spent this month, in %; null when the card has no limit.
const limitUsed = (c) => (c.limit > 0 ? ((c.spent || 0) / c.limit) * 100 : null);
const CARD_SORTS = [{ id: 'Card', label: 'Card', kind: 'text', get: (c) => c.name }, { id: 'Limit', label: 'Limit used', kind: 'number', get: (c) => limitUsed(c) ?? -1 }, { id: 'Spent', label: 'Spent this month', kind: 'number', get: (c) => c.spent }];
import { CARD_DESIGNS } from '../seed.js';
import { fmt, signed, compactK } from '../format.js';
import { Chart, BarPlot } from '../serenity/Chart.jsx';
import { PageActions } from '../serenity/PageActions.jsx';
import { useFilters, FilterButton, FiltersDialog, FilterTags, NoMatches, SortButton, sortItems } from '../serenity/Filters.jsx';
import { IOS, stepUp } from '../platform.js';

// Cards (Figma 25:7122), frame by frame:
// 1.0 list (the saved views next to the title, no Subscriptions: comments #48 and #49, Dec 8, 2026; Table with select boxes and Pagination from 1024, a list below; one cardholder, so no Cardholder column and no groups, decision 1B, Dec 8, 2026),
// 1.0.b Card cancelled (the row gone, Toast), 1.1 card (Overview) and its states, 1.2 Edit card, 1.3 New card, 1.4 Card
// ready, 1.5 Transactions, 1.6 Spend controls. iOS adds Add to Apple Wallet and the 3-D Secure approval (2.1.t–2.1.w).
// Routes: #/cards, #/cards/new, #/cards/<id>, #/cards/<id>/settings (#/cards/<id>/edit goes there too),
// #/cards/<id>/transactions, #/cards/<id>/ready.
const go = (h) => { location.hash = h; };
const statusTone = { Active: 'green', Suspended: 'red', Frozen: 'azure', Unavailable: 'neutral' };
const txTone = { Paid: 'green', Declined: 'red', 'Receipt missing': 'amber', Pending: 'neutral' };
export const LIMIT_TYPES = [
  { id: 'Per transaction', label: 'Per transaction', phrase: 'per transaction' },
  { id: 'Monthly', label: 'Monthly', phrase: 'a month' },
  { id: 'Total', label: 'Total', phrase: 'in total' },
  { id: 'Single use', label: 'Single use', phrase: 'for a single use' },
];
const ACCOUNTS = [{ id: 'Card float ••6034', label: 'Card float ••6034' }, { id: 'Operating ••4417', label: 'Operating ••4417' }, { id: 'Reserve ••1794', label: 'Reserve ••1794' }];
const limitText = (c) => `${fmt(c.limit)} USDC ${(LIMIT_TYPES.find((l) => l.id === (c.period || 'Monthly')) || LIMIT_TYPES[1]).phrase}`;


// A preset may open a state of the page once: the Cancel card Dialog, or a Toast that a previous step left (1.0.b, 1.1.c).
// It is used up on first read, so moving around the page afterwards starts clean.
let presetUsed = false;
function takePreset(preset) {
  if (presetUsed || !preset) return {};
  presetUsed = true;
  return preset;
}

// Docked card panel (Figma Cards 1.0.j Card selected, Dec 10, 2026, after Mercury): from 1024 on the web a card opens beside
// the list in the second Pane of the shell (Sheet § Docked panel, as on Tasks), the list stays where it was and the open
// row is marked; the panel holds the card, Edit card, Freeze and More, what it spent this month and its facts. The card's
// own page (Overview, Transactions) moves to #/cards/<id>/overview and stays one click away (More › Open card page).
// Below 1024 and on iOS a card still opens its page. Routes: #/cards/<id> (the panel from 1024), #/cards/<id>/overview.
export function Cards({ parts = [], preset, open }) {
  const [id, sub] = parts;
  const [p] = useState(() => takePreset(preset));
  useEffect(() => { if (p.toast) { const [title, tone, extra] = p.toast; toast(title, tone, extra); } }, [p]);
  const docked = useWide() && !IOS;
  if (id === 'new') return <NewCard />;
  // 1.2 Card settings (decisions 1A 2A 3A, Dec 14, 2026): one page for everything you change on a card, in place of Edit card
  // and the Spend controls dialog. The old address #/cards/<id>/edit opens it too.
  if (id && (sub === 'settings' || sub === 'edit')) return <CardSettings id={id} preset={p} />;
  // 1.4 Card ready (Dec 11, 2026): on the web a centred Modal over the Cards list, where the new card already shows;
  // on the iPhone still its own screen with Add to Apple Wallet (iOS 2.1).
  if (id && sub === 'ready') return IOS ? <CardReady id={id} /> : <><CardList preset={p} /><CardReadyModal id={id} /></>;
  if (id && (sub || !docked)) return <CardDetail id={id} tab={sub === 'transactions' ? 'transactions' : 'overview'} preset={p} open={open} />;
  return (
    <>
      <CardList preset={p} selected={docked ? id : undefined} />
      {docked && <CardAside id={id} preset={p} open={open} />}
    </>
  );
}

const dockedNow = () => !IOS && window.matchMedia('(min-width: 1024px)').matches;
// The page of a card is #/cards/<id>/overview; #/cards/<id> is the docked panel from 1024 (and the page below it).
const cardPage = (id) => `#/cards/${id}/overview`;
// Card settings goes back where it was opened from: the panel or the card's page.
let settingsBack = null;
const openSettings = (id, from) => { settingsBack = { id, h: from }; go(`#/cards/${id}/settings`); };

// Opening another card swaps the panel; opening and closing it morph the two Panes (Expand/Morph, View Transitions API),
// as on Tasks: the update callback waits with timers, never requestAnimationFrame, until the list names the open card.
function navCard(h) {
  if (location.hash === h) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced || !('startViewTransition' in document)) { go(h); return; }
  const want = h.split('/')[2] || '';
  const shown = () => (document.querySelector('[data-open-card]')?.dataset.openCard ?? '') === want;
  const vt = document.startViewTransition(() => new Promise((resolve) => {
    go(h);
    const t0 = performance.now();
    const check = () => (shown() || performance.now() - t0 > 300 ? resolve() : setTimeout(check, 8));
    setTimeout(check, 0);
  }));
  vt.ready.catch(() => {});
}

const iconButton = (label, icon, props = {}) => <ButtonIcon size="s" isSquare={false} aria-label={label} {...props}><Icon name={icon} size={16} /></ButtonIcon>;

function exportCsv(cards) {
  const rows = [['Card', 'Type', 'Spent this month (USDC)', 'Status'], ...cards.map((c) => [c.name, `${c.type} ••${c.last4}`, c.spent.toFixed(2), c.status])];
  const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
  try {
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const a = document.createElement('a'); a.href = url; a.download = 'lighthouse-cards.csv'; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch { /* the download is blocked: the Toast still says what happened */ }
  toast(`${cards.length} ${cards.length === 1 ? 'card' : 'cards'} exported`, 'success', { description: 'lighthouse-cards.csv' });
}

// 1.0 Default · 1.0.b Card cancelled · 1.0.f Filtered: Suspended (cards-suspended)
function CardList({ preset = {}, selected: openId }) {
  const { state } = useStore();
  const [load, setLoad] = useState(preset.list || 'ready');
  // Tables B2: the table from 768, the list on a phone (SR-082).
  const wide = useMedia('(min-width: 768px)') && !IOS;
  // The columns follow the room the table has: Type only from 1024 (the third column of the other 2.0 tables); with the
  // card panel open under 1280 the list keeps Status, Card and Limit used (the panel shows what was spent).
  const full = useMedia('(min-width: 1024px)');
  const roomy = useMedia('(min-width: 1280px)');
  const slim = full && !roomy && !!openId;
  const [saved, setSaved] = useState('all');
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState('');
  const filters = useFilters(CARD_FIELDS, preset.status ? { status: [preset.status] } : undefined, preset.filtersOpen);
  const [sort, setSort] = useState(preset.sort || null);
  const listed = load === 'empty' ? [] : state.cards.filter((c) => c.listed !== false);
  const cards = sortItems(listed.filter((c) => (saved === 'all' || c.type === saved) && filters.test(c) && (!query.trim() || `${c.name} ${c.last4}`.toLowerCase().includes(query.trim().toLowerCase()))), CARD_SORTS, sort);
  const [approving, setApproving] = useState(!!preset.approve);

  const actions = (
    <>
      <PageActions
        tools={<>{iconButton('Search cards', 'search-s', { onPress: () => { setSearching(!searching); if (searching) setQuery(''); } })}<FilterButton filters={filters} /></>}
        more={[{ id: 'export', label: 'Export as CSV', icon: 'download', onPress: () => exportCsv(cards) }]}
        primary={{ id: 'new', label: 'New card', icon: 'plus', onPress: () => go('#/cards/new') }} />
    </>
  );
  const empty = filters.applied
    ? <NoMatches filters={filters} what="cards" size="s" />
    : <EmptyState size="s" headingLevel={2} icon="credit-card" title="No cards match" description="Try another name or card number." action={<Button size="s" variant="outlined" tone="secondary" onPress={() => setQuery('')}>Clear search</Button>} />;

  return (
    <>
      <Header inline navCentred title="Cards" actions={actions} />
      {/* Lighthouse 2.0, Dec 11, 2026 (user, 19:43): on the web no number and no row of big cards over the list. The
          list names every card with its thumbnail, and a card's picture shows where it opens: in the docked panel
          from 1024, on its page below. The iPhone keeps the number and the cards (iOS 2.0 Cards) until decided. */}
      {/* The saved views, and on a phone Sort under them in the same block (as Payments). */}
      {load === 'ready' && !IOS && (
        <div className="lh-section lh-stack">
          <div className="lh-views-row"><TableBar part="views" views={CARD_VIEWS} value={saved} onChange={setSaved} /></div>
          {!wide && listed.length > 0 && <div className="lh-sort-row"><SortButton sorts={CARD_SORTS} sort={sort} onSortChange={setSort} /></div>}
        </div>
      )}
      {load === 'ready' && IOS && (
        <>
          <div className="lh-section lh-hero">
            <Stat size="l" value={fmt(state.cards.filter((c) => c.listed === false).reduce((s, c) => s + c.balance, 0))}
              description={state.tasks.some((k) => k.action === 'activate' && k.status === 'To do') ? 'Spare card isn’t active yet' : undefined}>On your cards, USDC</Stat>
          </div>
          <ul className="lh-section lh-card-strip" aria-label="Your cards">
            {listed.slice(0, 3).map((c) => (
              <li key={c.id} className="lh-card-strip-item">
                <AriaLink href={`#/cards/${c.id}`} className={({ isFocusVisible }) => cx('lh-card-strip-link', 'motion-feedback-press', isFocusVisible && 'effect-focus-neutral')}>
                  <PaymentCard name={c.name} company={c.name} last4={c.last4} design={c.design} format={c.type} frozen={c.frozen} />
                </AriaLink>
              </li>
            ))}
          </ul>
        </>
      )}
      {IOS && state.approval && (
        <div className="lh-section">
          <Banner tone="info" title={`${state.approval.merchant} is waiting for your approval`} action={<Link onPress={() => setApproving(true)}>Review</Link>}>{`${fmt(state.approval.amount)} USDC on AWS billing ••0330, ${clock(state.approval.left || 252)} left`}</Banner>
        </div>
      )}
      {IOS && <ApprovalDialog isOpen={approving} onClose={() => setApproving(false)} expired={preset.expired} />}
      {searching && (
        <div className="lh-section lh-search-row">
          <SearchField aria-label="Search cards" value={query} onChange={setQuery} onEscape={() => setSearching(false)} autoFocus className="srn-field">
            <Group className={({ isFocusWithin }) => cx('srn-field-group', 'srn-size-l', isFocusWithin ? 'effect-focus-neutral' : 'effect-field-default')}>
              <span className="lh-muted" aria-hidden="true"><Icon name="search-s" size={16} /></span>
              <Input placeholder="Search by card or last 4 digits" className="srn-input text-body-large" />
            </Group>
          </SearchField>
        </div>
      )}
      {/* FilterBar (SR-189): "Status is Suspended" with Clear all and the result count, only while a filter applies. */}
      {filters.applied && load !== 'error' && <div className="lh-section"><FilterTags filters={filters} shown={cards.length} /></div>}
      {/* On a phone the list sorts from the Sort button over it (SR-287); from 768 the column headers sort. */}
      {IOS && load === 'ready' && listed.length > 0 && <div className="lh-section lh-sort-row"><SortButton sorts={CARD_SORTS} sort={sort} onSortChange={setSort} /></div>}
      <div className="lh-section" data-open-card={openId || ''}>
        {load === 'error'
          ? <EmptyState size="m" headingLevel={2} icon="cloud-off" title="We couldn’t load cards" description="Check your connection and try again." action={<Button size="s" variant="outlined" tone="secondary" onPress={() => setLoad('ready')}>Try again</Button>} />
          : load === 'empty'
          ? <EmptyState size="l" headingLevel={2} icon="credit-card" title="No cards yet" description="Add your first card to see it here." action={<Button size="s" variant="outlined" tone="secondary" onPress={() => go('#/cards/new')}>Add card</Button>} />
          : wide
            ? (
              <>
                {/* One line per card (Dec 11, 2026): Status, the thumbnail with the name and last 4 digits, Type, how much of
                    the limit is used (Meter inline: a short track and the percentage; warning from 75%, danger at 100%) and
                    what was spent this month. Account moved to the card itself. A card with no limit says so. */}
                <Table variant="lh2" label="Cards" className="lh-cards-table" sorts={CARD_SORTS} sort={sort} onSortChange={setSort}
                  columns={slim
                    ? [{ label: 'Status', width: '27%' }, { label: 'Card', strong: true, width: '43%' }, { id: 'Limit', label: 'Limit used' }]
                    : [{ label: 'Status', width: '16%' }, { label: 'Card', strong: true, width: full ? '32%' : '40%' }, ...(full ? [{ label: 'Type', muted: true, width: '13%' }] : []), { id: 'Limit', label: 'Limit used', width: '20%' }, { id: 'Spent', label: 'Spent this month', align: 'end', strong: true }]}
                  rows={cards.map((c) => {
                    const used = limitUsed(c);
                    return {
                      id: c.id,
                      Card: <span className="lh-card-name"><CardThumb design={c.design} frozen={c.frozen} /><span className="lh-card-name-text">{c.name}<span className="lh-secondary">{` ••${c.last4}`}</span></span></span>,
                      CardText: `${c.name} ••${c.last4}`,
                      Status: <Tone tone={statusTone[c.frozen ? 'Frozen' : c.status] || 'neutral'}>{c.frozen ? 'Frozen' : c.status}</Tone>,
                      StatusText: c.frozen ? 'Frozen' : c.status,
                      Type: c.type,
                      Limit: used == null
                        ? <span className="lh-secondary">No limit</span>
                        : <Meter inline label={`${c.name} limit used`} value={Math.min(100, used)} shown={`${Math.round(used)}%`} valueLabel={`${Math.round(used)}% of ${fmt(c.limit)} USDC`} tone={used >= 100 ? 'danger' : used >= 75 ? 'warning' : 'neutral'} />,
                      LimitText: used == null ? 'No limit' : `${Math.round(used)}% of ${fmt(c.limit)} USDC used`,
                      Spent: fmt(c.spent),
                    };
                  })}
                  currentKey={openId} onAction={(k) => (dockedNow() ? navCard(`#/cards/${k}`) : go(`#/cards/${k}`))} empty={empty} />
              </>
            )
            : cards.length
              ? (
                // Lighthouse 2.0 (Figma 2.0 Cards 390, “All cards”): Status first, the thumbnail, the name with the last 4 digits,
                // the type and how much of its limit is used (Dec 11, 2026, as Limit used in the table).
                <RowList id="cards-list" heading={IOS ? 'All cards' : undefined} label="Cards" onAction={(k) => go(`#/cards/${k}`)}
                  items={cards.map((c) => { const status = c.frozen ? 'Frozen' : c.status; return { id: c.id, status, tone: statusTone[status] || 'neutral', leading: <CardThumb design={c.design} frozen={c.frozen} />, title: `${c.name} ••${c.last4}`,
                    sub: `${c.type} · ${status === 'Not active' ? 'arrived, activate it' : limitUsed(c) == null ? 'No limit' : `${Math.round(limitUsed(c))}% of limit used`}` }; })} />
              )
              : empty}
      </div>
      {/* The bottom bar of the list keeps only Pagination; not on the iPhone (iOS 1.1). */}
      {!IOS && load === 'ready' && <div className="lh-section lh-table-bar"><TableBar part="pages" views={CARD_VIEWS} value={saved} onChange={setSaved} /></div>}
      <FiltersDialog filters={filters} />
    </>
  );
}

// 1.1 Default · 1.1.a Frozen · 1.1.b Report lost or stolen · 1.1.c Changes saved · 1.1.e Freeze card · 1.1.f Confirm it’s you ·
// 1.1.g Card details shown · 1.1.h Card details hidden · 1.1.i Unavailable · 1.1.j Card replaced · 1.5 Transactions ·
// 1.6 Spend controls. The card spends the account balance; limits only lower it (PRD 4.2).
export const CATEGORIES = [
  { id: 'travel', label: 'Travel', description: 'Flights, hotels, car hire' },
  { id: 'restaurants', label: 'Restaurants', description: 'Restaurants, cafés, food delivery' },
  { id: 'software', label: 'Software and online services', description: 'Subscriptions, cloud, apps' },
  { id: 'gambling', label: 'Gambling', description: 'Betting, casinos, lotteries' },
  { id: 'cash', label: 'Cash withdrawals', description: 'ATMs and cash back' },
];
const DEFAULT_CONTROLS = { perPayment: null, perDay: null, categories: { travel: true, restaurants: true, software: true, gambling: false, cash: false } };
const controlsOf = (c) => c.controls || DEFAULT_CONTROLS;
const categoriesText = (cats) => {
  const off = CATEGORIES.filter((k) => !cats[k.id]).map((k) => k.label);
  if (!off.length) return 'All allowed';
  return `All allowed except ${off.length === 1 ? off[0] : `${off.slice(0, -1).join(', ')} and ${off[off.length - 1]}`}`;
};
const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const REVEAL_SECONDS = 300;

// Step-up before showing the card details or saving spend controls (ADR-0002, IAM-3): Face ID on the iPhone (stepUp), a
// passkey Dialog on the web (1.1.f).
function useConfirm(initial = null) {
  const [pending, setPending] = useState(() => initial);
  const ask = (run) => { if (IOS) { stepUp().then((ok) => ok && run()); } else setPending(() => run); };
  const dialog = (
    <Modal isOpen={!!pending} onOpenChange={(o) => !o && setPending(null)}>
      <Dialog title="Confirm it’s you" subtitle="Use your passkey to continue. It keeps your card safe if someone else has your laptop."
        footer={(
          <ButtonGroup>
            <Button slot="close" size="m" variant="outlined" tone="secondary">Cancel</Button>
            <Button size="m" onPress={() => { const run = pending; setPending(null); setTimeout(run, 150); }}>Continue with passkey</Button>
          </ButtonGroup>
        )} />
    </Modal>
  );
  return [ask, dialog];
}

// What a card can do, with its dialogs: Show details (passkey first), Freeze (asks first), Copy billing address, Report lost or
// stolen. Card settings is its own page (openSettings). The card's page and the docked panel share it, so both ask the same way. page(id) is where the
// card shows after it is replaced.
function useCardActions(c, preset = {}, page = (x) => `#/cards/${x}`) {
  const { dispatch } = useStore();
  const id = c && c.id;
  // dialog: report · freeze · reveal (shown or ended)
  const [dialog, setDialog] = useState(preset.cancel ? 'report' : preset.dialog || null);
  const [left, setLeft] = useState(preset.reveal === 'ended' ? 0 : REVEAL_SECONDS);
  const [help, setHelp] = useState(false);
  const [confirm, confirmDialog] = useConfirm(preset.confirm ? () => { setLeft(REVEAL_SECONDS); setDialog('reveal'); } : null);
  const recording = !!preset.recording;
  useEffect(() => {
    if (dialog !== 'reveal' || left <= 0 || recording) return undefined;
    const t = setInterval(() => setLeft((x) => Math.max(0, x - 1)), 1000);
    return () => clearInterval(t);
  }, [dialog, left, recording]);
  const roomy = useMedia('(min-width: 768px)');
  if (!c) return { dialogs: null };
  const reveal = () => confirm(() => { setLeft(REVEAL_SECONDS); setHelp(false); setDialog('reveal'); });
  const freeze = () => { if (c.frozen) { dispatch({ type: 'toggle-freeze', id }); toast('Card unfrozen', 'success', { description: `${c.name} ••${c.last4}`, quiet: true }); } else setDialog('freeze'); };
  const copyAddress = () => { try { navigator.clipboard.writeText('21 Duxton Hill, #04-02, Singapore 089600'); } catch { /* */ } toast('Address copied', 'success'); };
  const freezeInstead = <Button size={IOS ? 'l' : roomy ? 'm' : 's'} variant="outlined" tone="secondary" onPress={() => { setDialog(null); if (!c.frozen) { dispatch({ type: 'toggle-freeze', id }); toast('Card frozen', 'success', { description: `${c.name} ••${c.last4}`, quiet: true }); } }}>Freeze instead</Button>;
  const dialogs = (
    <>
      {/* 1.1.b Report lost or stolen: irreversible, a replacement with a new number, subscriptions, disputes elsewhere */}
      {/* SR-060: a centred Dialog with its buttons side by side (comments #50 and #51, Dec 8, 2026); below 768 on the web Freeze instead sits under the text so the footer fits; on the iPhone it is the second Button of the sheet's footer (Figma iOS 2.1.g). */}
      <Modal width={roomy ? 'm' : 's'} isOpen={dialog === 'report'} onOpenChange={(o) => !o && setDialog(null)}>
        <Dialog title={`Report ••${c.last4} lost or stolen?`}
          subtitle={`We block this card for good and send a replacement with a new number. Subscriptions on ••${c.last4} will fail until you move them to the new card. To question a payment, use Report a problem in Transactions. Might you find the card? Freeze it instead.`}
          footer={(
            <ButtonGroup>
              <Button slot="close" size="m" variant="outlined" tone="secondary">Cancel</Button>
              {(roomy || IOS) && freezeInstead}
              <Button size="m" tone="danger" onPress={() => { setDialog(null); dispatch({ type: 'card-replace', id }); toast('Card blocked, replacement on its way', 'success', { description: `${c.name} ••7781`, quiet: true }); go(page(`${id}r`)); }}>Report and replace</Button>
            </ButtonGroup>
          )}>
          {!roomy && !IOS && <div>{freezeInstead}</div>}
        </Dialog>
      </Modal>
      {/* 1.1.e Freeze card: where it stops working, and what may still go through */}
      <Modal isOpen={dialog === 'freeze'} onOpenChange={(o) => !o && setDialog(null)}>
        <Dialog title={`Freeze ••${c.last4}?`}
          subtitle={`New card payments are declined everywhere: online, in shops, at ATMs and in Apple Pay. Subscriptions on this card will fail.${c.reserved ? ` A ${fmt(c.reserved.amount)} USDC payment already approved may still complete.` : ''} You can unfreeze it any time.`}
          footer={(
            <ButtonGroup>
              <Button slot="close" size="m" variant="outlined" tone="secondary">Cancel</Button>
              <Button size="m" onPress={() => { setDialog(null); dispatch({ type: 'toggle-freeze', id }); toast('Card frozen', 'success', { description: `${c.name} ••${c.last4}`, quiet: true }); }}>Freeze card</Button>
            </ButtonGroup>
          )} />
      </Modal>
      {/* 1.1.g Card details shown · 1.1.h hidden after 5 minutes; no copy (the partner frame); on iOS hidden while recording */}
      <Modal isOpen={dialog === 'reveal'} onOpenChange={(o) => !o && setDialog(null)}>
        <Dialog title={left > 0 ? 'Card details' : 'Card details hidden'} isDismissible data-actions-key={left > 0 ? 'card-details' : 'card-details-hidden'}
          footer={left > 0
            ? <div className="srn-button-row"><Button size="l" variant="ghost" tone="secondary" onPress={() => setHelp(true)}>Details didn’t appear</Button><Button slot="close" size="l">Close</Button></div>
            : <div className="srn-button-row"><Button slot="close" size="l" variant="outlined" tone="secondary">Close</Button><Button size="l" onPress={reveal}>Show again</Button></div>}>
          {left > 0 ? (
            <div className="lh-stack">
              {recording && <Banner tone="warning" title="Your screen is being recorded">Details stay hidden while you record or mirror the screen. Stop recording to see them.</Banner>}
              <div className="lh-no-copy" onCopy={(e) => e.preventDefault()}>
                <DescriptionList items={[['Card number', recording ? `•••• •••• •••• ${c.last4}` : `4532 7781 0934 ${c.last4}`], ['Expiry date', recording ? '••/••' : '10/27'], ['Security code', recording ? '•••' : '418']]} />
              </div>
              {!recording && <p className="text-body-medium lh-secondary" aria-live="off">{`Hides in ${clock(left)}. Copying is off, so type them in where you pay. Don’t share them in a message or a call.`}</p>}
              {help && <Banner tone="info" title="The details come from our card partner">Close and try again. If they still don’t show, contact support from Help.</Banner>}
            </div>
          ) : <p className="text-body-medium lh-secondary">We hid the details after 5 minutes to keep them safe. Show them again if you still need them.</p>}
        </Dialog>
      </Modal>
      {confirmDialog}
    </>
  );

  const settings = () => openSettings(id, location.hash);
  return { dialog, setDialog, reveal, freeze, copyAddress, settings, dialogs };
}

// What a card's page shows beyond its numbers (Dec 11, 2026, "the page is too empty"): where this month's spending went, the
// last six months, where the card works and what happened to it. The Main card (c3) has its own content; the others take
// the same shape from their own numbers (categories by the card's kind, months from the card's creation on).
const MONTHS6 = ['May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct'];
const C3_MONTHS = [640.1, 1102.45, 978.3, 1346.75, 1190.6, 1284.2];
const CATS = {
  Physical: [['Meals and coffee', 486.3, 24], ['Groceries', 318.4, 9], ['Transport', 214.7, 11], ['Office supplies', 172.8, 4], ['Other', 92.0, 3]],
  Virtual: [['Software', 0.42], ['Cloud and hosting', 0.28], ['Advertising', 0.18], ['Other', 0.12]],
};
function cardInsights(c) {
  const round = (v) => Math.round(v * 100) / 100;
  let cats;
  if (c.type === 'Physical') {
    const scale = c.spent / 1284.2;
    cats = CATS.Physical.map(([name, v, n]) => ({ name, amount: round(v * scale), count: Math.max(1, Math.round(n * scale)) }));
  } else {
    cats = CATS.Virtual.map(([name, share]) => ({ name, amount: round(c.spent * share), count: Math.max(1, Math.round((c.spent * share) / 60)) }));
  }
  if (cats.length) { const rest = round(c.spent - cats.slice(0, -1).reduce((a, x) => a + x.amount, 0)); cats[cats.length - 1].amount = rest; }
  cats = c.spent > 0 ? cats.filter((x) => x.amount > 0) : [];
  const from = Math.max(0, ['May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct'].indexOf((c.created || 'May').slice(0, 3)));
  const months = MONTHS6.map((label, i) => ({ label, value: i < from ? 0 : i === 5 ? c.spent : round(C3_MONTHS[i] * (c.spent / 1284.2)) }));
  const shown = months.filter((m, i) => i >= from && m.value > 0);
  const avg = shown.length ? round(shown.reduce((a, m) => a + m.value, 0) / shown.length) : 0;
  const max = Math.max(400, Math.ceil(Math.max(...months.map((m) => m.value)) / 400) * 400);
  const physical = c.type === 'Physical';
  const usage = [
    ['Online payments', 'On'],
    physical ? ['In shops and contactless', 'On'] : ['Apple Pay and Google Pay', 'On'],
    ['Apple Pay', c.id === 'c3' ? 'On, iPhone 16 Pro, added May 5, 2026' : 'Not added'],
    physical && ['ATM withdrawals', 'Off. Turn on Cash withdrawals in Settings'],
    ['Payments abroad', 'On, no foreign transaction fee'],
  ].filter(Boolean);
  const activity = c.id === 'c3' ? [
    ['Oct 2, 2026', 'Monthly limit raised to 2,000.00 USDC', 'by Dawid'],
    ['Sep 14, 2026', 'Frozen for 2 hours, then unfrozen', 'by Dawid, from the iPhone app'],
    ['Jun 18, 2026', 'Gambling and Cash withdrawals turned off', 'by Dawid'],
    ['May 5, 2026', 'Activated and added to Apple Pay', 'iPhone 16 Pro'],
    ['May 3, 2026', 'Ordered, sent to 21 Duxton Hill', 'Arrived May 5, 2026'],
  ] : [
    ...(c.frozen ? [[c.frozenAt || 'Today', 'Frozen', 'by Dawid']] : []),
    [c.created, physical ? 'Ordered and activated' : 'Created', `by Dawid, on ${c.account}`],
  ];
  return { cats, months, avg, max, from, usage, activity };
}

function CardDetail({ id, tab, preset, open }) {
  const { state, dispatch } = useStore();
  const wide = useWide();
  const c = state.cards.find((x) => x.id === id);
  // The card's page keeps its own route: #/cards/<id>/overview from 1024 on the web, #/cards/<id> below it and on iOS.
  const here = (x) => (dockedNow() ? cardPage(x) : `#/cards/${x}`);
  const { setDialog, reveal, freeze, copyAddress, settings, dialogs } = useCardActions(c, preset, here);
  // Every hook runs before the early returns below (a replaced card renders null for one pass, React #300).
  const roomy = useMedia('(min-width: 768px)');
  if (!c) {
    const replaced = state.cards.find((x) => x.id === `${id}r`);
    if (replaced) { go(here(replaced.id)); return null; }
    return <Missing what="card" back="#/cards" />;
  }
  const unavailable = c.status === 'Unavailable';
  const status = c.frozen ? 'Frozen' : c.status;
  const ctl = controlsOf(c);
  const available = Math.max(0, c.limit - c.spent);
  const addToWallet = () => { dispatch({ type: 'card-wallet', id }); toast('Added to Apple Wallet', 'success', { description: 'Prototype only: Apple’s own sheet adds the card in the app.' }); };
  const toggles = <TabNav name="card" label="Card sections" items={[{ id: 'overview', label: 'Overview' }, { id: 'transactions', label: 'Transactions' }]} value={tab} onChange={(v) => v !== tab && go(v === 'transactions' ? `#/cards/${id}/transactions` : here(id))} />;
  const more = [
    { id: 'details', label: 'Show details', onPress: reveal },
    { id: 'freeze', label: c.frozen ? 'Unfreeze card' : 'Freeze card', description: c.frozen ? 'Allows new payments again' : 'Stops new payments. You can undo it.', onPress: freeze },
    { id: 'copy', label: 'Copy billing address', onPress: copyAddress },
    { id: 'report', label: 'Report lost or stolen', danger: true, description: 'Blocks it for good and sends a new one', onPress: () => setDialog('report') },
  ];
  const header = (
    <Header inline togglesCentred title={c.name} caption={`••${c.last4}`} crumbs={[{ label: 'Cards', href: '#/cards' }, { label: c.name }]}
      toggles={toggles}
      actions={unavailable ? undefined : <PageActions more={more} primary={{ id: 'settings', label: 'Settings', icon: 'settings', onPress: settings }} />} />
  );
  const meter = <Meter label="Spent this month" value={Math.min(100, (c.spent / c.limit) * 100)} valueLabel={`${fmt(c.spent)} of ${fmt(c.limit)} USDC`} tone="neutral" />;

  if (tab === 'transactions') {
    const txs = state.cardTransactions;
    const openTx = (k) => open && open({ kind: 'detail', key: `ctx:${k}:${id}` });
    const groups = [...new Set(txs.map((t) => t.group))];
    return (
      <>
        {header}
        <TabPanelOf name="card"><div className="lh-section lh-stack lh-card-tx">
          {meter}
          {wide
            // Lighthouse 2.0 (Dec 11, 2026): the 2.0 table (Status first, the merchant with its icon, amounts without USDC)
            // and, on a phone, the 2.0 rows by day.
            ? <Table variant="lh2" label={`${c.name} transactions`} columns={[{ label: 'Merchant', strong: true, width: '29.5%' }, { label: 'Type', muted: true, width: '18%' }, { label: 'Date', muted: true, width: '16%' }, { label: 'Amount', align: 'end', strong: true }, { label: 'Status', width: '16%' }]}
                rows={txs.map((t) => ({ id: t.id, Merchant: <Named icon={t.amount > 0 ? 'arrow-down-left' : 'credit-card'}>{t.merchant}</Named>, MerchantText: t.merchant, Type: t.type, Date: t.date, Amount: signed(t.amount), Status: <Tone tone={txTone[t.status] || 'neutral'}>{t.status}</Tone> }))} onAction={openTx} />
            : groups.map((g) => (
              <RowList key={g} id={`tx-${g.replace(/\W+/g, '-')}`} heading={g} onAction={openTx}
                items={txs.filter((t) => t.group === g).map((t) => ({ id: t.id, status: t.status === 'Receipt missing' ? 'No receipt' : t.status, tone: txTone[t.status] || 'neutral', icon: t.amount > 0 ? 'arrow-down-left' : 'credit-card', title: t.merchant, sub: `${t.type} · ${t.time}`, value: signed(t.amount), positive: t.amount > 0 }))} />
            ))}
        </div></TabPanelOf>
        {dialogs}
      </>
    );
  }
  const details = [
    ['Status', status],
    ['Type', c.type],
    ['Account', c.account],
    IOS && ['Online payment checks', c.checks === 'sms' ? 'We text a code to +65 •••• 4417 when a shop asks. Type it in at checkout.' : 'Approve in this app with Face ID'],
    ['Created', c.replaces ? `${c.created}, replacing ••${c.replaces}` : c.created],
    IOS && c.inWallet && ['Apple Wallet', 'Added on this iPhone, Dec 2, 2026'],
  ].filter(Boolean);
  // Cards 1.1 (Figma 1166:34958, Dec 10, 2026): what the card can still spend, this month and in flight, as one KPI card;
  // the latest payments on the card (the one in flight first); Available to spend and Reserved left the Details list.
  const pending = c.reserved ? c.reserved.amount : 0;
  const kpis = (
    <div className="lh-card-kpis"><KpiStrip label="This card in numbers" items={[
      { label: 'Available to spend, USDC', value: fmt(available) },
      { label: 'Spent this month, USDC', value: fmt(c.spent) },
      { label: 'Pending, USDC', value: fmt(pending) },
    ]} /></div>
  );
  const day = (d) => (/^\d/.test(d) ? d.replace(/^\S+\s/, '') : d);
  const recent = [
    ...(c.reserved ? [{ id: 'reserved', Type: 'Card payment', Merchant: c.reserved.merchant, Date: 'Today', Amount: signed(-c.reserved.amount) }] : []),
    ...state.transactions.filter((t) => t.card === `••${c.last4}`).map((t) => ({ id: t.id, Type: t.type || 'Card payment', Merchant: t.name, Date: day(t.date), Amount: signed(t.amount) })),
  ].slice(0, 3);
  const recentCard = (
    <section className="lh-kpi-card lh-card-recent" aria-labelledby="card-recent">
      <h2 id="card-recent" className="text-subtitle-small lh-card-recent-title">Recent transactions on this card</h2>
      {recent.length
        // Lighthouse 2.0 (Figma 1.1 Card, “Recent”): rows, not a table with its own header.
        ? <RowList id="card-recent-rows" label="Recent transactions on this card" onAction={(k) => (k === 'reserved' ? go(`#/cards/${id}/transactions`) : open && open({ kind: 'detail', key: `tx:${k}` }))}
            items={recent.map((t) => ({ id: t.id, icon: t.Amount.startsWith('+') ? 'arrow-down-left' : 'credit-card', title: t.Merchant, sub: `${t.Type} · ${t.Date}`, value: t.Amount, positive: t.Amount.startsWith('+') }))} />
        : <p className="text-body-medium lh-secondary">No payments on this card yet.</p>}
      <div><Button size="s" variant="ghost" tone="secondary" onPress={() => go(`#/cards/${id}/transactions`)}>All transactions on this card</Button></div>
    </section>
  );
  const ins = cardInsights(c);
  const topCat = ins.cats.length ? Math.max(...ins.cats.map((x) => x.amount)) : 1;
  const categoriesCard = (
    <section className="lh-kpi-card lh-card-recent" aria-labelledby="card-cats">
      <div className="lh-card-block-head">
        <h2 id="card-cats" className="text-subtitle-small lh-card-recent-title">Where it went this month</h2>
        <p className="text-body-small lh-secondary">{`${fmt(c.spent)} USDC in ${ins.cats.reduce((a, x) => a + x.count, 0)} payments`}</p>
      </div>
      {ins.cats.length ? (
        <ul className="lh-card-cats">
          {ins.cats.map((x) => (
            <li key={x.name} className="lh-card-cat">
              <div className="lh-card-cat-row">
                <span className="text-body-medium">{x.name}</span>
                <span className="text-body-small lh-secondary">{`${x.count} ${x.count === 1 ? 'payment' : 'payments'}`}</span>
                <span className="text-body-medium num lh-card-cat-amount">{fmt(x.amount)}</span>
              </div>
              <span className="lh-card-cat-track" aria-hidden="true"><span className="lh-card-cat-fill" style={{ width: `${Math.max(2, (x.amount / topCat) * 100)}%` }} /></span>
            </li>
          ))}
        </ul>
      ) : <p className="text-body-medium lh-secondary">No payments on this card this month.</p>}
    </section>
  );
  const monthsCard = (
    <section className="lh-kpi-card lh-card-recent">
      <Chart id="card-months" label="Spent by month" value={`${fmt(ins.avg)} USDC`} description="Average a month since the card was made, May–Oct 2026">
        <BarPlot series={ins.months} max={ins.max} slots={6} format={(v, full) => (full ? `${fmt(v)} USDC` : v ? `${compactK(v)}` : '0')}
          ariaLabel={`Spent by month on this card, ${ins.months.map((m) => `${m.label} ${m.value ? fmt(m.value) : 'none'}`).join(', ')}`} />
      </Chart>
    </section>
  );
  const usageCard = (
    <section className="lh-kpi-card lh-card-recent" aria-labelledby="card-usage">
      <h2 id="card-usage" className="text-subtitle-small lh-card-recent-title">Where it works</h2>
      <DescriptionList columns items={ins.usage} />
    </section>
  );
  const activityCard = (
    <section className="lh-kpi-card lh-card-recent" aria-labelledby="card-activity">
      <h2 id="card-activity" className="text-subtitle-small lh-card-recent-title">Card activity</h2>
      <ol className="lh-card-activity">
        {ins.activity.map(([date, what, who]) => (
          <li key={date + what} className="lh-card-activity-item">
            <span className="lh-card-activity-dot" aria-hidden="true" />
            <div className="lh-card-activity-text">
              <span className="text-body-medium">{what}</span>
              <span className="text-body-small lh-secondary">{`${date} · ${who}`}</span>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
  const banners = (
    <>
      {unavailable && <Banner tone="neutral" title="This card is unavailable" action={<Link href="#/help">Contact support</Link>}>It can’t be used right now, and you can’t unfreeze it from here. Contact support to find out more.</Banner>}
      {c.replaces && <Banner tone="success" title={`This card replaces ••${c.replaces}`} action={<Link href={`#/cards/${id}/transactions`}>See transactions</Link>}>{`••${c.replaces} is blocked for good. Update the card where ••${c.replaces} was saved: Amazon Web Services and AWS Marketplace charge it every month. Blocking doesn’t bring back payments already made, so report any you don’t recognise from Transactions.`}</Banner>}
    </>
  );
  const cardBlock = (
    <>
      <PaymentCard name={c.name} last4={c.last4} design={c.design} format={c.type} frozen={c.frozen} status={status} />
      {c.frozen && <Banner tone="info" title={`Frozen ${c.frozenAt || 'today'} by Dawid`}>{`Card payments, online, in shops, at ATMs and in Apple Pay, are declined, and subscriptions on this card will fail.${c.reserved ? ` A ${fmt(c.reserved.amount)} USDC payment already approved may still complete.` : ''} Unfreeze to use it again.`}</Banner>}
      {!unavailable && (
        <div className="lh-split-actions">
          {c.frozen && <Button size="l" onPress={freeze}>Unfreeze</Button>}
          <Button size="l" variant="outlined" tone="secondary" onPress={reveal}>Show details</Button>
          {!c.frozen && <Button size="l" variant="outlined" tone="secondary" onPress={freeze}>Freeze</Button>}
        </div>
      )}
      {IOS && !unavailable && !c.inWallet && <Button size="l" className="lh-wide-button lh-wallet-button" onPress={addToWallet}>Add to Apple Wallet</Button>}
    </>
  );
  const controls = (
    <section className="lh-stack" aria-labelledby="card-controls">
      <div className="lh-row-between"><H2 id="card-controls">Spend controls</H2>{!unavailable && <Button size="s" variant="ghost" tone="secondary" onPress={settings}>Change</Button>}</div>
      <DescriptionList columns items={[
        ['Per payment', ctl.perPayment ? `${fmt(ctl.perPayment)} USDC` : 'No limit'],
        ['Per day', ctl.perDay ? `${fmt(ctl.perDay)} USDC` : 'No limit'],
        ['Per month', `${fmt(c.limit)} USDC, ${fmt(c.spent)} spent, resets ${c.id === 'c3' ? 'Sep 1, 2026' : 'Jan 1, 2027'}`],
        ['Merchant categories', categoriesText(ctl.categories)],
      ]} />
    </section>
  );
  const facts = (
    <>
      <section className="lh-stack" aria-labelledby="card-details"><H2 id="card-details">Details</H2>
        <DescriptionList columns items={details} />
      </section>
      <section className="lh-stack" aria-labelledby="card-billing">
        <div className="lh-row-between"><H2 id="card-billing">Billing address</H2><Button size="s" variant="ghost" tone="secondary" onPress={copyAddress}>Copy</Button></div>
        <DescriptionList columns items={[['Address', '21 Duxton Hill, #04-02, Singapore 089600']]} />
      </section>
      {!unavailable && <div className="lh-card-cancel"><Button size="l" variant="ghost" tone="danger" onPress={() => setDialog('report')}>Report lost or stolen</Button></div>}
    </>
  );
  // From 1024 two columns: the card, its buttons and Spend controls on the left; the numbers, the latest payments and the
  // facts on the right. Below 1024 one column in the order of Figma 768 and 390: card, buttons, numbers, payments,
  // Spend controls, Details, Billing address.
  return (
    <>
      {header}
      {/* Lighthouse 2.0 (Figma Gen Z page, section A, 2.1 Card 1290:31609): the card beside one big number, Available to
          spend, with Freeze and Show details under it; then one column: where the money went, the latest payments, Spend
          controls and the rest. */}
      <TabPanelOf name="card"><div className="lh-section lh-card-detail-2">
        {banners}
        <div className="lh-card-balance">
          <div className="lh-card-balance-card"><PaymentCard name={c.name} last4={c.last4} design={c.design} format={c.type} frozen={c.frozen} status={status} /></div>
          <div className="lh-hero">
            <Stat size="l" value={fmt(c.frozen ? 0 : available)} description={`${fmt(c.spent)} of ${fmt(c.limit)} spent in October`}>Available to spend, USDC</Stat>
            {!unavailable && (
              <div className="lh-hero-buttons">
                {c.frozen ? <Button size="l" onPress={freeze}>Unfreeze</Button> : <Button size="l" variant="outlined" tone="secondary" onPress={freeze}>Freeze</Button>}
                <Button size="l" variant="outlined" tone="secondary" onPress={reveal}>Show details</Button>
              </div>
            )}
          </div>
        </div>
        {c.frozen && <Banner tone="info" title={`Frozen ${c.frozenAt || 'today'} by Dawid`}>{`Card payments, online, in shops, at ATMs and in Apple Pay, are declined, and subscriptions on this card will fail.${c.reserved ? ` A ${fmt(c.reserved.amount)} USDC payment already approved may still complete.` : ''} Unfreeze to use it again.`}</Banner>}
        {categoriesCard}{recentCard}{controls}{monthsCard}{usageCard}{activityCard}{facts}
      </div></TabPanelOf>
      {dialogs}
    </>
  );
}

// Figma Cards 1.0.j Card selected: the docked panel. An aside in the second Pane, never a dialog: no ModalOverlay, focus is
// not trapped and Esc does not close it; its X and ⌘. (Ctrl+. on Windows and Linux) do. Another row swaps what it shows.
// Focus moves to its title when a card opens. Dec 14, 2026 (decisions 1A 2A 3A): Settings, Freeze, More (Show details, Copy
// billing address, Report lost or stolen); the meter says what it spent of its limit; only the facts the card doesn't show
// (Account, Per payment, Created); Recent with an All transactions link on its title line; Open card page in the footer.
function CardAside({ id, preset, open }) {
  const { state } = useStore();
  const [slot, setSlot] = useState(null);
  useEffect(() => { setSlot(document.getElementById('lh-aside')); }, []);
  const c = id && state.cards.find((x) => x.id === id);
  const { reveal, freeze, copyAddress, settings, setDialog, dialogs } = useCardActions(c || undefined, preset, (x) => `#/cards/${x}`);
  const head = useRef(null);
  useEffect(() => {
    if (!c) return undefined;
    const r = setTimeout(() => head.current?.focus({ preventScroll: true }), 60);
    const onKey = (e) => { if ((e.metaKey || e.ctrlKey) && e.key === '.') { e.preventDefault(); navCard('#/cards'); } };
    document.addEventListener('keydown', onKey);
    return () => { clearTimeout(r); document.removeEventListener('keydown', onKey); };
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (id && !c) {
    const replaced = state.cards.find((x) => x.id === `${id}r`);
    if (replaced) { go(`#/cards/${replaced.id}`); return null; }
  }
  if (!slot || !c) return null;
  const unavailable = c.status === 'Unavailable';
  const status = c.frozen ? 'Frozen' : c.status;
  const ctl = controlsOf(c);
  const more = (
    <MenuTrigger>
      <ButtonIcon size="m" isSquare={false} aria-label="More"><Icon name="more" size={20} /></ButtonIcon>
      <Popover placement="bottom end" className="srn-popover--menu">
        <Menu aria-label="Card actions" onAction={(k) => {
          if (k === 'details') reveal();
          else if (k === 'copy') copyAddress();
          else if (k === 'report') setDialog('report');
        }}>
          {!unavailable && <MenuItem id="details">Show details</MenuItem>}
          <MenuItem id="copy">Copy billing address</MenuItem>
          {!unavailable && <MenuItem id="report" className="is-danger" description="Blocks it for good and sends a new one">Report lost or stolen</MenuItem>}
        </Menu>
      </Popover>
    </MenuTrigger>
  );
  const day = (d) => (/^\d/.test(d) ? d.replace(/^\S+\s/, '') : d);
  const recent = [
    ...(c.reserved ? [{ id: 'reserved', status: 'Pending', type: 'Card payment', merchant: c.reserved.merchant, date: 'Today', amount: -c.reserved.amount }] : []),
    ...state.transactions.filter((t) => t.card === `••${c.last4}`).map((t) => ({ id: t.id, status: t.status, type: t.type || 'Card payment', merchant: t.name, date: day(t.date), amount: t.amount })),
  ].slice(0, 3);
  return createPortal(
    <aside key={c.id} className="lh-aside motion-expand-morph" aria-labelledby="card-aside-title">
      <div className="srn-dialog-head">
        <div className="srn-dialog-titles">
          <h2 id="card-aside-title" ref={head} tabIndex={-1} className="text-subtitle-small srn-dialog-title lh-flush">{c.name}</h2>
        </div>
        <ButtonIcon size="s" isSquare={false} aria-label="Close" onPress={() => navCard('#/cards')}><Icon name="close" size={20} /></ButtonIcon>
      </div>
      <div className="srn-dialog-body lh-card-aside">
        <PaymentCard name={c.name} last4={c.last4} design={c.design} format={c.type} frozen={c.frozen} status={status} />
        {unavailable && <Banner tone="neutral" title="This card is unavailable" action={<Link href="#/help">Contact support</Link>}>It can’t be used right now. Contact support to find out more.</Banner>}
        {c.replaces && <Banner tone="success" title={`This card replaces ••${c.replaces}`}>{`••${c.replaces} is blocked for good. Update the card where ••${c.replaces} was saved.`}</Banner>}
        {c.frozen && <Banner tone="info" title={`Frozen ${c.frozenAt || 'today'} by Dawid`}>Card payments are declined and subscriptions on this card will fail. Unfreeze to use it again.</Banner>}
        <div className="lh-card-aside-actions">
          {!unavailable && c.frozen && <Button size="l" onPress={freeze}>Unfreeze</Button>}
          {!unavailable && <Button size="l" variant="outlined" tone="secondary" onPress={settings}>Settings</Button>}
          {!unavailable && !c.frozen && <Button size="l" variant="outlined" tone="secondary" onPress={freeze}>Freeze</Button>}
          {more}
        </div>
        <Meter label="Spent this month" value={Math.min(100, (c.spent / c.limit) * 100)} valueLabel={`${fmt(c.spent)} of ${fmt(c.limit)}`} tone="neutral" />
        <DescriptionList items={[
          ['Account', c.account],
          ['Per payment', ctl.perPayment ? `${fmt(ctl.perPayment)} USDC` : 'No limit'],
          ['Created', c.created],
        ]} />
        <section className="lh-stack lh-stack--tight lh-card-aside-recent" aria-labelledby="card-aside-recent">
          <div className="lh-row-between lh-card-aside-recent-head">
            <h3 id="card-aside-recent" className="text-subtitle-small">Recent</h3>
            <Link size="m" tone="secondary" href={`#/cards/${c.id}/transactions`}>All transactions</Link>
          </div>
          {recent.length
            ? <RowList id="card-aside-rows" label={`Recent transactions on ${c.name}`} onAction={(k) => (k === 'reserved' ? go(`#/cards/${c.id}/transactions`) : open && open({ kind: 'detail', key: `tx:${k}` }))}
                items={recent.map((t) => ({ id: t.id, icon: t.amount > 0 ? 'arrow-down-left' : 'credit-card', title: t.merchant, sub: `${t.status ? `${t.status} · ` : ''}${t.type}`, value: signed(t.amount), positive: t.amount > 0 }))} />
            : <p className="text-body-medium lh-secondary">No payments on this card yet.</p>}
        </section>
        <Button size="l" variant="outlined" tone="secondary" className="lh-wide-button" onPress={() => go(cardPage(c.id))}>Open card page</Button>
      </div>
      {dialogs}
    </aside>,
    slot,
  );
}

// 1.2 Card settings (Dec 14, 2026, decisions 1A 2A 3A): one page for what you change on a card: its name and account, its
// limits (per month, per day, per payment) and where it works (merchant categories). It replaces Edit card and the Spend
// controls dialog, so the monthly limit has one field and one rule. Freeze is not a field here: it acts at once, asks first
// and can be undone (UX-55), from the card. Saving a change to a limit or a category asks for the passkey (Face ID on the
// iPhone, 1.2.a); a new name or account saves without it. Limits only lower what the card can spend (PRD 4.2). 1.1.c Toast.
function CardSettings({ id, preset = {} }) {
  const { state, dispatch } = useStore();
  const c = state.cards.find((x) => x.id === id);
  const start = (x) => ({ name: x.name, account: x.account, perMonth: x.limit, ...controlsOf(x), categories: { ...controlsOf(x).categories } });
  const [v, setV] = useState(() => c && start(c));
  const [err, setErr] = useState('');
  const back = settingsBack && settingsBack.id === id ? settingsBack.h : `#/cards/${id}`;
  const num = (x) => (Number.isFinite(x) && x > 0 ? x : null);
  const apply = (val) => {
    dispatch({ type: 'card-update', id, patch: { name: val.name.trim(), account: val.account } });
    dispatch({ type: 'card-controls', id, controls: { perPayment: num(val.perPayment), perDay: num(val.perDay), categories: val.categories }, perMonth: num(val.perMonth) || c.limit });
    toast('Changes saved', 'success', { description: `${val.name.trim()} ••${c.last4}`, quiet: true });
    go(back);
  };
  const [confirm, confirmDialog] = useConfirm(preset.confirm && c ? () => apply({ ...start(c), perDay: 500 }) : null);
  if (!c) return <Missing what="card" back="#/cards" />;
  const before = start(c);
  const limitsChanged = ['perMonth', 'perDay', 'perPayment'].some((k) => (num(v[k]) || null) !== (num(before[k]) || null))
    || CATEGORIES.some((k) => !!v.categories[k.id] !== !!before.categories[k.id]);
  const save = (e) => {
    e.preventDefault();
    if (!v.name.trim()) { setErr('Name the card.'); return; }
    const val = v;
    if (limitsChanged) confirm(() => apply(val)); else apply(val);
  };
  const set = (patch) => setV({ ...v, ...patch });
  return (
    <>
      <Header inline title="Card settings" crumbs={[{ label: 'Cards', href: '#/cards' }, { label: c.name, href: back }, { label: 'Settings' }]} />
      <Form onSubmit={save} className="lh-section lh-form lh-form--centred lh-card-settings">
        <div className="lh-stack">
          <TextField label="Card name" size="l" value={v.name} onChange={(x) => { set({ name: x }); setErr(''); }} isInvalid={!!err} errorMessage={err} />
          <Select label="Account" size="l" items={ACCOUNTS} selectedKey={v.account} onSelectionChange={(x) => set({ account: x })} />
        </div>
        <section className="lh-stack" aria-labelledby="settings-limits">
          <div className="lh-stack lh-stack--tight">
            <h2 id="settings-limits" className="text-subtitle-small lh-h2">Limits</h2>
            <p className="text-body-medium lh-secondary">Limits only lower what this card can spend; your account balance is always the most it can spend. They apply to new payments.</p>
          </div>
          <NumberField label="Per month, USDC" optional size="l" value={v.perMonth ?? NaN} placeholder="No limit" onChange={(x) => set({ perMonth: x })} formatOptions={{ minimumFractionDigits: 2 }} minValue={0}
            description={`${fmt(c.spent)} USDC spent this month, resets Nov 1, 2026`} />
          <NumberField label="Per day, USDC" optional size="l" value={v.perDay ?? NaN} placeholder="No limit" onChange={(x) => set({ perDay: x })} formatOptions={{ minimumFractionDigits: 2 }} minValue={0} />
          <NumberField label="Per payment, USDC" optional size="l" value={v.perPayment ?? NaN} placeholder="No limit" onChange={(x) => set({ perPayment: x })} formatOptions={{ minimumFractionDigits: 2 }} minValue={0} />
        </section>
        <section className="lh-stack" aria-labelledby="settings-where">
          <div className="lh-stack lh-stack--tight">
            <h2 id="settings-where" className="text-subtitle-small lh-h2">Where it works</h2>
            <p className="text-body-medium lh-secondary">The merchant picks its category with the card network, so a payment can land in one you don’t expect.</p>
          </div>
          {CATEGORIES.map((k) => (
            <Switch key={k.id} leading isSelected={!!v.categories[k.id]} description={k.description} onChange={(on) => set({ categories: { ...v.categories, [k.id]: on } })}>{k.label}</Switch>
          ))}
        </section>
        <Button type="submit" size="l" className="lh-wide-button">Save changes</Button>
      </Form>
      {confirmDialog}
    </>
  );
}

// 1.3 New card
// 1.3 New card (Figma 1.3 Default and 1.3.a, Dec 10–11, 2026): from 1024 the Pane splits exactly in half, the form on the
// left and the card on a grey half on the right, which follows every choice (nickname, format, design, limit) and stays in
// view while the form scrolls; a new design cross-fades on the card (Expand/Morph content, Duration/Feedback). Below 1024 the card sits above
// the form, as before.
function NewCard() {
  const { dispatch } = useStore();
  const split = useWide() && !IOS;
  const [v, setV] = useState({ holder: 'Dawid', name: 'Subscriptions', format: 'Virtual', design: 'aurora', period: 'Monthly', limit: 2000, receipts: false });
  const [err, setErr] = useState('');
  const create = (e) => {
    e.preventDefault();
    if (!v.name.trim()) { setErr('Name the card.'); return; }
    const limit = v.limit > 0 ? v.limit : 0;
    const last4 = String(1000 + Math.floor(Math.random() * 8999));
    const cid = `c${Date.now().toString(36)}`;
    dispatch({ type: 'card-create', card: { id: cid, name: v.name.trim(), last4, type: v.format, holder: v.holder, balance: limit, spent: 0, limit, period: v.period, receipts: v.receipts, status: 'Active', account: 'Card float ••6034', created: 'Today', design: v.design } });
    go(`#/cards/${cid}/ready`);
  };
  // The look of the card changes with a short cross-fade where the browser can (View Transitions), at once elsewhere.
  const restyle = (patch) => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !('startViewTransition' in document)) { setV((x) => ({ ...x, ...patch })); return; }
    const root = document.documentElement;
    root.classList.add('lh-vt-card');
    const vt = document.startViewTransition(() => flushSync(() => setV((x) => ({ ...x, ...patch }))));
    vt.ready.catch(() => {});
    vt.finished.finally(() => root.classList.remove('lh-vt-card'));
  };
  const card = <PaymentCard name={v.name || 'New card'} last4="4417" design={v.design} format={v.format} />;
  const fields = (
    <>
      <TextField label="Card nickname" size="l" value={v.name} onChange={(x) => { setV({ ...v, name: x }); setErr(''); }} isInvalid={!!err} errorMessage={err} />
      <div className="srn-field"><span className="text-label-medium">Format</span><SegmentedControl label="Format" items={['Virtual', 'Physical']} value={v.format} onChange={(x) => restyle({ format: x })} /></div>
      <SwatchPicker label="Design" designs={CARD_DESIGNS} value={v.design} onChange={(x) => restyle({ design: x })} />
      <Select label="Spend limit" optional size="l" items={LIMIT_TYPES} selectedKey={v.period} onSelectionChange={(x) => setV({ ...v, period: x })} description="A limit only lowers what the card can spend; the account balance is always the most it can spend." />
      <NumberField label="Limit, USDC" optional size="l" value={v.limit ?? NaN} placeholder="No limit" onChange={(x) => setV({ ...v, limit: x })} formatOptions={{ minimumFractionDigits: 2 }} minValue={0}
        description={v.period === 'Monthly' ? 'Resets on the 1st of each month' : undefined} />
      <Switch leading isSelected={v.receipts} onChange={(x) => setV({ ...v, receipts: x })} description="You get a prompt to attach a receipt after each payment above this amount.">Require a receipt above 75.00 USDC</Switch>
      <Button type="submit" size="l" className="lh-wide-button">Create card</Button>
    </>
  );
  const design = (CARD_DESIGNS.find((d) => d.id === v.design) || {}).name;
  const limit = v.limit > 0 ? limitText(v) : 'No limit';
  const header = <Header inline title="New card" crumbs={[{ label: 'Cards', href: '#/cards' }, { label: 'New card' }]} />;
  // From 1024 the Pane splits exactly in half: the header and the form on the white half, the card on the grey half
  // (Surface/Sunken) from the top of the Pane to its bottom, the card centred in the viewport while the form scrolls.
  if (split) {
    return (
      <div className="lh-new-card">
        <div className="lh-new-card-left">
          {header}
          <Form onSubmit={create} className="lh-section lh-form lh-new-card-form">{fields}</Form>
        </div>
        <section className="lh-new-card-preview" aria-label="Card preview">
          <div className="lh-new-card-stage">
            <div className="lh-new-card-art">{card}</div>
            <div className="lh-new-card-caption" aria-live="polite">
              <p className="text-body-large lh-flush">{v.name.trim() || 'New card'}</p>
              <p className="text-body-medium lh-secondary">{`${v.format} · ${design} · ${limit}`}</p>
            </div>
          </div>
        </section>
      </div>
    );
  }
  return (
    <>
      {header}
      <Form onSubmit={create} className="lh-section lh-form lh-form--centred">
        <div className="lh-card-visual">{card}</div>
        {fields}
      </Form>
    </>
  );
}

// 1.4 Card ready: one title, what the card spends from; on iOS Add to Apple Wallet (Apple's own button in the app).
function CardReady({ id }) {
  const { state, dispatch } = useStore();
  const c = state.cards.find((x) => x.id === id);
  if (!c) return <Missing what="card" back="#/cards" />;
  const limit = { Monthly: 'a month', 'Per transaction': 'per payment', Total: 'in total', 'Single use': 'for a single use' }[c.period || 'Monthly'];
  return (
    <>
      <Header inline title="Card ready" titleHiddenOnPhone />
      <div className="lh-section lh-form lh-form--centred lh-card-ready">
        <div className="lh-card-visual"><PaymentCard name={c.name} last4={c.last4} design={c.design} format={c.type} /></div>
        <div className="lh-stack lh-stack--tight"><h2 className="text-subtitle-medium lh-h2">{`${c.name} is active`}</h2><p className="text-body-medium lh-secondary">{c.limit > 0 ? `It spends from the account balance, up to ${fmt(c.limit)} USDC ${limit}.` : 'It spends from the account balance.'}</p></div>
        <div className="lh-stack lh-stack--tight">
          {IOS && !c.inWallet && <Button size="l" className="lh-wide-button lh-wallet-button" onPress={() => { dispatch({ type: 'card-wallet', id }); toast('Added to Apple Wallet', 'success', { description: 'Prototype only: Apple’s own sheet adds the card in the app.' }); }}>Add to Apple Wallet</Button>}
          <Button size="l" variant={IOS ? 'outlined' : 'solid'} tone={IOS ? 'secondary' : 'primary'} className="lh-wide-button" onPress={() => go(`#/cards/${id}`)}>Continue</Button>
          <Button size="l" variant="outlined" tone="secondary" className="lh-wide-button" onPress={() => go('#/cards/new')}>Create another card</Button>
        </div>
      </div>
    </>
  );
}

// 1.4 Card ready as a Modal (Figma 1.4 Default at 1440, 768 and 390, Dec 11, 2026): width s, centred at every width (SR-060),
// the title names the card, the card itself, what it spends from, then Create another card (outlined) and Continue
// (solid, last). Continue, Escape and a press outside open the new card (the docked panel from 1024).
function CardReadyModal({ id }) {
  const { state } = useStore();
  const c = state.cards.find((x) => x.id === id);
  const [open, setOpen] = useState(true);
  if (!c) return null;
  const limit = { Monthly: 'a month', 'Per transaction': 'per payment', Total: 'in total', 'Single use': 'for a single use' }[c.period || 'Monthly'];
  // Exit/Dialog plays (Duration/Exit/M) before the route changes.
  const leave = (h) => { setOpen(false); setTimeout(() => go(h), window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 200); };
  return (
    <Modal isOpen={open} onOpenChange={(o) => !o && leave(`#/cards/${id}`)}>
      <Dialog title={`${c.name} is active`}
        footer={<ButtonGroup><Button size="m" variant="outlined" tone="secondary" onPress={() => leave('#/cards/new')}>Create another card</Button><Button size="m" autoFocus onPress={() => leave(`#/cards/${id}`)}>Continue</Button></ButtonGroup>}>
        <div className="lh-card-ready-art"><PaymentCard name={c.name} last4={c.last4} design={c.design} format={c.type} /></div>
        <p className="text-body-medium lh-secondary">{c.limit > 0 ? `It spends from the account balance, up to ${fmt(c.limit)} USDC ${limit}.` : 'It spends from the account balance.'}</p>
      </Dialog>
    </Modal>
  );
}

// 3-D Secure in the app (iOS 2.1.t–2.1.v, UX-58/59): a shop asks to check it's the cardholder; the request waits on the
// Cards tab (a Banner, so it's reachable without the push), shows the merchant, the amount and the time left, and is
// approved with Face ID. After 5 minutes it expires and the payment fails.
export function ApprovalDialog({ isOpen, onClose, expired: startExpired }) {
  const { state, dispatch } = useStore();
  const a = state.approval;
  const [left, setLeft] = useState(startExpired ? 0 : (a && a.left) || 252);
  useEffect(() => {
    if (!isOpen || left <= 0) return undefined;
    const t = setInterval(() => setLeft((x) => Math.max(0, x - 1)), 1000);
    return () => clearInterval(t);
  }, [isOpen, left]);
  if (!a) return null;
  const card = state.cards.find((x) => x.id === a.card) || { name: 'AWS billing', last4: '0330' };
  const done = (title, tone) => { dispatch({ type: 'approval', approval: null }); onClose(); toast(title, tone, { description: `${a.merchant}, ${fmt(a.amount)} USDC` }); };
  const approve = () => stepUp().then((ok) => ok && done('Payment approved', 'success'));
  return (
    <Modal isOpen={isOpen} onOpenChange={(o) => !o && onClose()}>
      {left > 0 ? (
        <Dialog title="Approve this payment?" isDismissible data-actions-key="card-approval"
          footer={<div className="srn-button-row"><Button size="l" variant="outlined" tone="danger" onPress={() => done('Payment declined', 'neutral')}>Decline</Button><Button size="l" onPress={approve}>Approve with Face ID</Button></div>}>
          <div className="lh-stack">
            <p className="text-body-medium lh-secondary">{`${a.merchant} asked us to check it’s you. Approve only if you’re paying there right now.`}</p>
            <Stat value={`−${fmt(a.amount)}`}>Amount, USDC</Stat>
            <DescriptionList items={[['Merchant', a.merchant], ['Card', `${card.name} ••${card.last4}`], ['Time left', `${clock(left)} to approve`]]} />
            <p className="text-body-medium lh-secondary">Not you? Decline, then freeze the card.</p>
          </div>
        </Dialog>
      ) : (
        <Dialog title="This approval expired" isDismissible data-actions-key="card-approval-expired"
          footer={<div className="srn-button-row"><Button size="l" onPress={() => { dispatch({ type: 'approval', approval: null }); onClose(); }}>Close</Button></div>}>
          <p className="text-body-medium lh-secondary">{`${a.merchant} didn’t get an answer within 5 minutes, so the ${fmt(a.amount)} USDC payment didn’t go through and nothing was taken. To pay, start again at ${a.merchant}.`}</p>
        </Dialog>
      )}
    </Modal>
  );
}

export function Missing({ what, back }) {
  return <div className="lh-section"><EmptyState size="m" headingLevel={1} title={`This ${what} isn’t here anymore`} description="It may have been cancelled or deleted." action={<Button size="s" variant="outlined" tone="secondary" href={back}>Go back</Button>} /></div>;
}
