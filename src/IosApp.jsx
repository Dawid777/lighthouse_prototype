import React, { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { ButtonIcon, Link, cx } from './serenity/Button.jsx';
import { Toasts, toast } from './serenity/Overlays.jsx';
import { NotificationsTrigger } from './serenity/Navigation.jsx';
import { GlobalSearch } from './serenity/GlobalSearch.jsx';
import { EmptyState } from './serenity/Content.jsx';
import { Home, Placeholder } from './screens/Home.jsx';
import { SendDialog, AddMoneyDialog, ExpenseDialog } from './screens/Flows.jsx';
import { DetailPanel } from './screens/Detail.jsx';
import { SignUp } from './screens/SignUp.jsx';
import { Verify } from './screens/Verify.jsx';
import { PrototypeMap } from './screens/Map.jsx';
import { Cards } from './screens/Cards.jsx';
import { Transactions, TransferDialog } from './screens/Transactions.jsx';
import { Payments, MoneyMovement, MoveMoney } from './screens/Payments.jsx';
import { Invoices } from './screens/Invoices.jsx';
import { Contacts, ToCustomers } from './screens/Contacts.jsx';
import { Tasks, Settings } from './screens/Tasks.jsx';
import { Help, SignIn } from './screens/Help.jsx';
import { StatusBar, HomeIndicator, Toolbar, TabBar, BiometricPrompt, Alert, FaceIdSetup, WelcomeBack, More } from './screens/Ios.jsx';
import { StoreContext, initialState, reducer } from './data.js';
import { SCREENS as WEB_SCREENS } from './App.jsx';
import { setStepUp } from './platform.js';
import { Icon } from './icons.jsx';

// The iOS app prototype (Figma 👷 Design: iOS app, Dec 1, 2026): the customer app at iPhone width with the iPhone chrome:
// StatusBar, Toolbar: Bar, Tabs: Bar (Home, Cards, Payments, Activity, More) and HomeIndicator. The screens are the web app's
// screens at 390 (the Figma iOS frames are rebuilt from them, decision A); its Modals open as bottom Sheets (ios.css).
// Section 1 Main screens, 2 Flows, 3 Sign up and sign in (Face ID: a passkey on the iPhone, ADR-0002).

// The iOS-only screens and states; the rest of the map is the web app's (WEB_SCREENS), less what the iPhone does not have.
const APPROVAL = { merchant: 'Booking.com', amount: 318.4, card: 'c4', left: 252 };
const IOS_EXTRA = {
  welcome: { route: 'welcome' },
  'welcome-face-id': { route: 'welcome', bio: 'checking' },
  'welcome-face-id-done': { route: 'welcome', bio: 'done' },
  'welcome-face-id-failed': { route: 'welcome', bio: 'failed' },
  'verify-camera-access': { route: 'verify', step: 'id-ready', preset: { askCamera: true } },
  'face-id': { route: 'face-id' },
  'face-id-check': { route: 'face-id', bio: 'checking' },
  'face-id-on': { route: 'face-id', bio: 'done' },
  more: { route: 'more' },
  // Home 1.0.a–c (Dec 7, 2026): loading, a new account with nothing in it yet, couldn’t load.
  'home-loading': { route: 'home', preset: { load: 'loading' } },
  'home-empty': { route: 'home', preset: { load: 'empty' } },
  'home-error': { route: 'home', preset: { load: 'error' } },
  'transfer-face-id': { route: 'transactions', overlay: { kind: 'transfer', step: 'review' }, bio: 'checking' },
  // Cards on the iPhone (2.1.j–2.1.x): Face ID before the details, hidden while recording, 3-D Secure, Apple Wallet.
  'card-details-face-id': { route: 'cards', step: 'c4', bio: 'checking' },
  'card-details-recording': { route: 'cards', step: 'c4', preset: { dialog: 'reveal', recording: true } },
  'card-detail-sms': { route: 'cards', step: 'c4', seed: [{ type: 'card-update', id: 'c4', patch: { checks: 'sms' } }] },
  'card-wallet-added': { route: 'cards', step: 'c4', seed: [{ type: 'card-wallet', id: 'c4' }] },
  'cards-approval': { route: 'cards', seed: [{ type: 'approval', approval: APPROVAL }] },
  'card-approve': { route: 'cards', seed: [{ type: 'approval', approval: APPROVAL }], preset: { approve: true } },
  'card-approval-expired': { route: 'cards', seed: [{ type: 'approval', approval: APPROVAL }], preset: { approve: true, expired: true } },
};
const NOT_ON_IOS = ['drawer', 'search', 'card-details-confirm'];
export const IOS_SCREENS = { ...Object.fromEntries(Object.entries(WEB_SCREENS).filter(([id]) => !NOT_ON_IOS.includes(id))), ...IOS_EXTRA };

const FOCUS_ROUTES = { signup: 'Create account', 'face-id': 'Face ID', signin: 'Sign in', welcome: 'Welcome back', verify: 'Verify your identity', map: 'Prototype map' };
const SWITCH_SEGMENTS = ['transactions', 'spent'];
const TAB_ROOTS = { home: 'home', cards: 'cards', payments: 'payments', transactions: 'activity', more: 'more' };
const TITLES = { home: 'Home', cards: 'Cards', payments: 'Payments', transactions: 'Activity', more: 'More', invoices: 'Invoices', customers: 'Customers', tasks: 'Tasks', settings: 'Settings', help: 'Help', 'money-movement': 'Money movement', 'move-money': 'Move money' };
const hashParts = () => (location.hash.replace(/^#\/?/, '').split('?')[0] || 'signup').split('/');
const storage = {
  get: (k) => { try { return window.localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { window.localStorage.setItem(k, v); } catch { /* storage off: the choice lasts this visit */ } },
};
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms) => new Promise((r) => setTimeout(r, reduced() ? Math.min(ms, 200) : ms));

function applyTheme(theme) {
  const root = document.documentElement;
  const set = () => { if (theme === 'system') delete root.dataset.theme; else root.dataset.theme = theme; };
  if ('startViewTransition' in document && !reduced()) { const vt = document.startViewTransition(() => flushSync(set)); vt.ready.catch(() => {}); } else set();
}

export function IosApp({ initial, initialTheme }) {
  const preset = IOS_SCREENS[initial] || null;
  const [state, dispatch] = useReducer(reducer, initialState, (s) => (preset?.seed || []).reduce(reducer, s));
  const [parts, setParts] = useState(() => { if (preset) history.replaceState(null, '', `${location.pathname}${location.search}#/${preset.route}${preset.step ? `/${preset.step}` : ''}`); return hashParts(); });
  const [route, ...rest] = parts;
  const [overlay, setOverlay] = useState(preset?.overlay || null);
  const [last, setLast] = useState(() => (preset?.overlay ? { [preset.overlay.kind]: { ...preset.overlay, n: 0 } } : {}));
  const [theme, setTheme] = useState(initialTheme || storage.get('lh.theme') || 'system');
  // Face ID: null, 'checking' (the island), 'done' (recognised), 'shake' (not recognised), 'leaving' / 'leaving-done' (the
  // island leaves) or 'failed' (the Alert). A preset holds its state still.
  // The not-recognised preset plays the failure: the glyph shakes, the island leaves, then the Alert asks.
  const [bio, setBio] = useState(preset?.bio === 'failed' ? 'shake' : preset?.bio || null);
  const held = useRef(!!preset?.bio);
  useEffect(() => {
    if (preset?.bio !== 'failed') return undefined;
    const a = setTimeout(() => setBio('leaving'), 400); const b = setTimeout(() => setBio('failed'), 550);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const pending = useRef(null);
  const open = useCallback((o) => { setOverlay(o); setLast((l) => ({ ...l, [o.kind]: { ...o, n: (l[o.kind]?.n ?? 0) + 1 } })); }, []);
  const close = useCallback(() => setOverlay(null), []);
  const isOpen = (kind) => overlay?.kind === kind;

  useEffect(() => {
    const onHash = () => {
      const p = hashParts();
      setParts(p);
      setOverlay((o) => (FOCUS_ROUTES[p[0]] ? null : o));
      requestAnimationFrame(() => document.getElementById('main')?.focus({ preventScroll: true }));
      window.scrollTo(0, 0);
      document.getElementById('root')?.scrollTo?.(0, 0);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  useEffect(() => { document.title = `${FOCUS_ROUTES[route] || TITLES[route] || 'Not found'} · Lighthouse`; }, [route]);
  // Inside the desktop presentation (/ios/), tell the page what is showing, so it lists its actions: the path, the page's
  // heading, and the open sheet or alert (its data-actions-key, else its title). A sheet's steps change without a route,
  // so a MutationObserver reports every change.
  useEffect(() => {
    if (window.parent === window) return undefined;
    let last = ''; let frame = 0;
    const report = () => {
      frame = 0;
      const dialogs = [...document.querySelectorAll('[role=dialog],[role=alertdialog]')].filter((d) => d.getClientRects().length);
      const d = dialogs.at(-1);
      const page = document.querySelector('.ios-app');
      const heading = [...(page?.querySelectorAll('h1, h2') || [])].find((h) => !h.closest('[role=dialog],[role=alertdialog]'))?.textContent.trim() || '';
      const msg = { type: 'lh-screen', path: hashParts().join('/'), heading,
        dialog: d ? (d.dataset.actionsKey || d.querySelector('h1, h2, h3, [slot=title]')?.textContent.trim() || d.getAttribute('aria-label') || '') : '' };
      const key = JSON.stringify(msg);
      if (key !== last) { last = key; window.parent.postMessage(msg, location.origin); }
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(report); };
    const mo = new MutationObserver(schedule);
    mo.observe(document.body, { childList: true, subtree: true, characterData: true });
    window.addEventListener('hashchange', schedule); schedule();
    return () => { mo.disconnect(); window.removeEventListener('hashchange', schedule); cancelAnimationFrame(frame); };
  }, []);

  // Face ID runs: the island checks, then shows the tick (resolves true), or the Alert asks to try again or use the password
  // (Use password resolves false). failNext makes the next check fail, for the prototype's "not recognised" path.
  const faceId = useCallback(async ({ fail = false } = {}) => {
    held.current = false;
    setBio('checking');
    await wait(1100);
    if (fail) {
      // The glyph shakes (Feedback/Error), the island leaves (Exit/Pop), then the system Alert asks.
      setBio('shake'); await wait(400);
      setBio('leaving'); await wait(150);
      setBio('failed'); return new Promise((resolve) => { pending.current = resolve; });
    }
    setBio('done'); // Feedback/Icon: the check draws and pops
    await wait(900);
    setBio('leaving-done'); await wait(150); // Exit/Pop
    setBio(null);
    return true;
  }, []);
  useEffect(() => { setStepUp(() => faceId()); return () => setStepUp(null); }, [faceId]);
  const alertTry = async () => { const r = pending.current; pending.current = null; const ok = await faceId(); if (r) r(ok); else if (ok) afterSignIn(); };
  // Cancel closes the Alert and stays where the person was: a sign-in waits on Welcome back, a step-up is not done.
  const alertCancel = () => { const r = pending.current; pending.current = null; setBio(null); if (r) r(false); };
  const alertPassword = () => { const r = pending.current; pending.current = null; setBio(null); if (r) r(false); else location.hash = '#/signin'; };
  const afterSignIn = () => { toast('Signed in with Face ID', 'success'); location.hash = '#/home'; };

  const chooseTheme = (t) => { setTheme(t); storage.set('lh.theme', t); applyTheme(t); };
  const go = (r) => (s) => { location.hash = `#/${r}${s && s !== 'start' ? `/${s}` : ''}`; };
  const flowPreset = preset && preset.route === route ? preset.preset || {} : {};
  const pageProps = (r) => (preset && preset.route === r ? preset.preset : undefined);
  const bioView = <><BiometricPrompt state={bio} />
    <Alert isOpen={bio === 'failed'} orientation="vertical" title="Face ID didn’t recognise you" action="Try Face ID again" other="Use your password" cancel="Cancel"
      onAction={alertTry} onOther={alertPassword} onCancel={alertCancel}>Try again, or sign in with your password.</Alert></>;

  const tab = TAB_ROOTS[route] || 'more';
  // A bill opens as a sheet over the list (#/payments/<bill>), so the page stays the Payments tab.
  const onSheet = route === 'payments' && rest.length === 1;
  const pushed = !TAB_ROOTS[route] || (rest.length > 0 && !onSheet);
  // Page motion. A view switch inside a screen (a card's Overview and Transactions, Money in and Money spent) keeps the
  // page, so its SelectionIndicator slides (Feedback/Indicator). Another tab fades through (Navigate/Fade); deeper in the
  // same tab slides in from the end, back up from the start (Navigate/Axis).
  const path = parts.join('/');
  const viewKey = onSheet ? route : SWITCH_SEGMENTS.includes(parts.at(-1)) && parts.length > 1 ? parts.slice(0, -1).join('/') : path;
  const depth = pushed ? (TAB_ROOTS[route] ? 0 : 1) + rest.length : 0;
  // Full-screen flows (sign up, sign in, verification) are steps: forward, or back when the step is the one before.
  const focus = !!FOCUS_ROUTES[route];
  const prevNav = useRef(null);
  const visited = useRef([viewKey]);
  const nav = useRef({ key: viewKey, motion: null });
  if (nav.current.key !== viewKey) {
    const was = prevNav.current; const st = visited.current;
    const isBack = st.at(-2) === viewKey;
    if (isBack) st.pop(); else st.push(viewKey);
    let motion = null;
    if (was && (focus || was.focus)) motion = focus && was.focus ? (isBack ? 'back' : 'forward') : 'fade';
    else if (was) motion = was.tab !== tab ? 'fade' : depth > was.depth ? 'forward' : depth < was.depth ? 'back' : 'fade';
    nav.current = { key: viewKey, motion };
  }
  useEffect(() => { prevNav.current = { tab, depth, focus }; }, [viewKey, tab, depth, focus]);
  const pageMotion = nav.current.motion === 'fade' ? 'motion-navigate-fade' : nav.current.motion ? 'motion-navigate-axis' : undefined;

  // Sign up, Face ID, sign in, identity verification and the map: full screen, no Tabs: Bar.
  if (FOCUS_ROUTES[route]) {
    const signupBack = route === 'signup' && rest[0] && rest[0] !== 'start' ? () => history.back() : null;
    const back = signupBack || (route === 'signin' ? () => { location.hash = '#/welcome'; } : null);
    return (
      <StoreContext.Provider value={{ state, dispatch }}>
        <div className={`ios-app ios-app--focus ios-route-${route}`} data-theme={route === 'verify' && ['camera', 'face-scan'].includes(rest[0]) ? 'dark' : undefined}>
          <StatusBar />
          {back && <Toolbar onBack={back} />}
          <div key={viewKey} className={cx('ios-step', pageMotion)} data-motion-direction={nav.current.motion === 'back' ? 'back' : undefined}>
          {route === 'signup' && <SignUp step={rest[0] || 'start'} preset={flowPreset} go={go('signup')} />}
          {route === 'face-id' && <FaceIdSetup busy={!!bio} onTurnOn={async () => { if (await faceId()) { toast('Face ID is on', 'success'); location.hash = '#/verify'; } }} />}
          {route === 'welcome' && <WelcomeBack busy={!!bio} onFaceId={async () => { if (await faceId()) afterSignIn(); }} />}
          {route === 'signin' && <SignIn preset={flowPreset} />}
          {route === 'verify' && <Verify step={rest[0] || 'start'} preset={flowPreset} go={go('verify')} />}
          {route === 'map' && <PrototypeMap screens={IOS_SCREENS} current="ios" intro={<>The iOS app starts at <Link className="lh-inline-link" href="#/signup">Create account</Link>; returning customers sign in with Face ID at <Link className="lh-inline-link" href="#/welcome">Welcome back</Link>. Each link below opens one screen or state.</>} groups={IOS_GROUPS} />}
          </div>
          <HomeIndicator />
          {bioView}
          <Toasts />
        </div>
      </StoreContext.Provider>
    );
  }

  const back = () => { location.hash = rest.length ? `#/${[route, ...rest.slice(0, -1)].join('/')}` : '#/more'; };
  const notifications = <EmptyState size="s" icon="inbox" title="You're all caught up" description="New activity will show up here." />;
  const homeActions = route === 'home' && !pushed ? <>
    <ButtonIcon size="m" isSquare={false} aria-label="Search" onPress={() => open({ kind: 'search' })}><Icon name="search" size={20} /></ButtonIcon>
    <NotificationsTrigger>{notifications}</NotificationsTrigger>
  </> : null;
  const searchGroups = [
    { name: 'Go to', items: Object.entries(TITLES).map(([id, label]) => ({ id: `go-${id}`, label, run: () => { location.hash = `#/${id}`; } })) },
    { name: 'Actions', items: [
      { id: 'act-send', label: 'Send money', run: () => open({ kind: 'send' }) },
      { id: 'act-add', label: 'Add money', run: () => open({ kind: 'add-money' }) },
      { id: 'act-transfer', label: 'Transfer funds', run: () => open({ kind: 'transfer' }) },
      { id: 'act-card', label: 'New card', run: () => { location.hash = '#/cards/new'; } },
      { id: 'act-invoice', label: 'New invoice', run: () => { location.hash = '#/invoices/new'; } },
    ] },
  ];

  return (
    <StoreContext.Provider value={{ state, dispatch }}>
      <div className={`ios-app ios-route-${route}${pushed ? ' is-pushed' : ''}`}>
        <StatusBar />
        <Toolbar onBack={pushed ? back : null} trailing={homeActions} />
        <main id="main" tabIndex={-1} className="ios-main">
          <div key={viewKey} className={cx('lh-page', 'ios-page', pageMotion)} data-motion-direction={nav.current.motion === 'back' ? 'back' : undefined}>
            {route === 'home' ? <Home open={open} preset={pageProps('home')} />
              : route === 'cards' ? <Cards parts={rest} preset={pageProps('cards')} open={open} />
              : route === 'transactions' ? <Transactions parts={rest} open={open} preset={pageProps('transactions')} />
              : route === 'payments' ? <Payments parts={rest} preset={pageProps('payments')} />
              : route === 'money-movement' ? <MoneyMovement parts={rest} open={open} />
              : route === 'move-money' ? <MoveMoney open={open} />
              : route === 'invoices' ? <Invoices parts={rest} />
              : route === 'customers' ? <Contacts parts={rest} preset={pageProps('customers')} />
              : route === 'contacts' ? <ToCustomers parts={rest} />
              : route === 'tasks' ? <Tasks parts={rest} />
              : route === 'settings' ? <Settings parts={rest} theme={theme} onTheme={chooseTheme} />
              : route === 'help' ? <Help parts={rest} preset={pageProps('help') || {}} />
              : route === 'more' ? <More onLogout={() => { toast('Logged out'); location.hash = '#/welcome'; }} />
              : <Placeholder title={TITLES[route] || 'Not found'} />}
          </div>
        </main>
        <TabBar current={tab} />
        <HomeIndicator />
        <GlobalSearch isOpen={isOpen('search')} onOpenChange={(o) => !o && close()} groups={searchGroups} />
        {last.send && <SendDialog key={`send-${last.send.n}`} isOpen={isOpen('send')} onClose={close} from={last.send.from} initialStep={last.send.step} initialDraft={last.send.draft} />}
        {last['add-money'] && <AddMoneyDialog key={`add-${last['add-money'].n}`} isOpen={isOpen('add-money')} onClose={close} initialStep={last['add-money'].step} preset={last['add-money'].preset} />}
        {last.transfer && <TransferDialog key={`tr-${last.transfer.n}`} isOpen={isOpen('transfer')} onClose={close} initialStep={last.transfer.step} />}
        {last.expense && <ExpenseDialog key={`exp-${last.expense.n}`} isOpen={isOpen('expense')} onClose={close} />}
        {last.detail && <DetailPanel key={`detail-${last.detail.n}`} isOpen={isOpen('detail')} detail={last.detail.key} onClose={close} onAction={open} isCompact />}
        {bioView}
        <Toasts />
      </div>
    </StoreContext.Provider>
  );
}

export const IOS_GROUPS = [
  ['Sign up and Face ID', (id) => id.startsWith('signup') || id.startsWith('face-id')],
  ['Sign in with Face ID and recovery', (id) => /^(welcome|signin|recovery)/.test(id)],
  ['Identity verification', (id) => id.startsWith('verify')],
  ['Add money', (id) => id.startsWith('add-money')],
  ['Tabs, screens and sheets', (id) => !/^(signup|face-id|welcome|signin|recovery|verify|add-money|map|help)/.test(id)],
  ['Help', (id) => id.startsWith('help')],
];
