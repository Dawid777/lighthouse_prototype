import React, { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { Button as AriaButton, Link as AriaLink } from 'react-aria-components';
import { Button, cx } from '../serenity/Button.jsx';
import { Toasts } from '../serenity/Overlays.jsx';
import { Icon, Jewel } from '../icons.jsx';
import { StoreContext, initialState, reducer } from '../data.js';
import { AppCtx, Sheet, focusRing } from './kit.jsx';
import { Home, Activity, TxSheet, Account, SendFlow, AddFlow, MoveFlow, ActionsSheet, Notifications, Insights } from './Money.jsx';
import { Cards, AllCards, CardSettings, CardDetailsSheet, CardFreezeSheet, CardReportSheet, CardTxSheet, CardApproveSheet, NewCardFlow } from './Cards.jsx';
import { Bills, BillSheet, Invoices, Invoice, NewInvoiceFlow, Customers, Customer, NewCustomerSheet, Tasks, TaskSheet, Expenses, ExpenseSheet } from './Business.jsx';
import { CashHome, Pay, CashTabBar } from './Cash.jsx';
import { RevoHome, RevoTabBar } from './Revo.jsx';
import { CHome, CActivity, CPay, CPaper, CThread, CBiz, CHAT_TABS, CHAT_OVERLAYS, THREE_TABS, THREE_TAB_OF, three, lean } from './NextChat.jsx';
import { CSearch } from './NextFresh.jsx';
import { DHome, DActivity, DPay, DCards, DUK_TABS, DUK_TAB_OF } from './Duk.jsx';
import { duk } from './NextStyle.jsx';
import { BANK_OVERLAYS } from './NextBank.jsx';
import { NStart, NSignUp, NSignIn, NVerify, NExpenses, MORE_OVERLAYS } from './NextMore.jsx';
import { NHome, NCards, NClients, NBills, NLock, NTabBar, NEXT_OVERLAYS } from './Next.jsx';
import { WiseHome, Recipients, PaymentsHub, WiseProfile, WiseTabBar, WISE_TAB } from './Wise.jsx';
import { More, Settings, Help, HelpMessageSheet, Start, SignUp, SignIn, Lock, Verify, NotFound } from './Account.jsx';

// The Lighthouse iOS app, version 2 (Dec 16, 2026): a phone-first app of its own, on the data and the rules of the web app
// (Lighthouse 2.0, Stage 1: one account owner). Four tabs (Home, Cards, Activity, More) and one plus for every money action
// (Serenity Tabs: Bar, device iphone, action on). Short tasks open as bottom sheets, money flows as full-screen steps that
// start with the amount; Face ID stands before money leaves and before card details show (ADR-0002).

const OVERLAYS = {
  actions: ActionsSheet, send: SendFlow, add: AddFlow, move: MoveFlow, tx: TxSheet, bill: BillSheet, 'invoice-new': NewInvoiceFlow,
  'customer-new': NewCustomerSheet, task: TaskSheet, expense: ExpenseSheet, 'help-message': HelpMessageSheet, 'card-details': CardDetailsSheet,
  'card-freeze': CardFreezeSheet, 'card-report': CardReportSheet, cardtx: CardTxSheet, 'card-approve': CardApproveSheet, 'card-new': NewCardFlow,
};
const TABS = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'cards', label: 'Cards', icon: 'credit-card' },
  { id: 'activity', label: 'Activity', icon: 'receipt' },
  { id: 'more', label: 'More', icon: 'menu' },
];
const TAB_OF = { home: 'home', accounts: 'home', notifications: 'home', cards: 'cards', activity: 'activity' };
const AUTH = ['start', 'signup', 'signin', 'lock', 'verify'];
const TITLES = { search: 'Search', paper: 'Paperwork', clients: 'Get paid', recipients: 'Recipients', payments: 'Payments', pay: 'Pay', home: 'Home', cards: 'Cards', activity: 'Activity', more: 'More', accounts: 'Account', notifications: 'Notifications', insights: 'Insights', bills: 'Bills', invoices: 'Invoices', customers: 'Customers', tasks: 'Tasks', expenses: 'Expenses', settings: 'Settings', help: 'Help', start: 'Welcome', signup: 'Create account', signin: 'Sign in', lock: 'Welcome back', verify: 'Verify your identity' };
const hashParts = () => (location.hash.replace(/^#\/?/, '').split('?')[0] || 'lock').split('/');
const storage = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* the choice lasts this visit */ } } };
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms) => new Promise((r) => { setTimeout(r, reduced() ? Math.min(ms, 200) : ms); });

function StatusBar({ light }) {
  return (
    <div className={cx('m-status', light && 'is-light')} aria-hidden="true">
      <span className="m-status-time num">9:41</span>
      <span className="m-island" />
      <span className="m-status-icons">
        <svg width="18" height="12" viewBox="0 0 18 12"><rect x="0" y="8" width="3" height="4" rx="1" /><rect x="5" y="5.5" width="3" height="6.5" rx="1" /><rect x="10" y="3" width="3" height="9" rx="1" /><rect x="15" y="0" width="3" height="12" rx="1" /></svg>
        <svg width="27" height="13" viewBox="0 0 27 13"><rect x=".5" y=".5" width="23" height="12" rx="3.5" fill="none" stroke="currentColor" strokeOpacity=".4" /><rect x="2" y="2" width="20" height="9" rx="2" /><path d="M25 4.5v4c.8-.3 1.3-1.1 1.3-2s-.5-1.7-1.3-2Z" fillOpacity=".4" /></svg>
      </span>
    </div>
  );
}

function TabBar({ current, onAdd }) {
  return (
    <div className="m-tabbar">
      <nav className="m-tabs effect-elevation-floating" aria-label="Main">
        {TABS.map((t) => (
          <AriaLink key={t.id} href={`#/${t.id}`} aria-current={current === t.id ? 'page' : undefined} className={(s) => cx('m-tab text-caption-strong-xsmall motion-feedback-press', focusRing(s))}>
            <Icon name={t.icon} size={24} bold={current === t.id} /><span>{t.label}</span>
          </AriaLink>
        ))}
      </nav>
      <AriaButton aria-label="Send, add, move or request money" onPress={onAdd} className={(s) => cx('m-tab-add effect-elevation-floating motion-feedback-press', focusRing(s))}><Icon name="plus" size={24} /></AriaButton>
    </div>
  );
}

const NAV = [
  [['home', 'Home', 'home'], ['cards', 'Cards', 'credit-card'], ['activity', 'Activity', 'receipt']],
  [['invoices', 'Invoices', 'file'], ['bills', 'Bills', 'inbox'], ['customers', 'Customers', 'users'], ['expenses', 'Expenses', 'tag']],
  [['insights', 'Insights', 'chart-line-up'], ['tasks', 'Tasks', 'check-circle']],
];
/** The computer's navigation: every section one click away, and the plus of the phone as the New button. */
function Sidebar({ current, onNew, name, todo }) {
  const item = ([id, label, icon]) => (
    <li key={id}>
      <AriaLink href={`#/${id}`} aria-current={current === id ? 'page' : undefined} className={(s) => cx('d-nav-item text-body-strong-medium motion-feedback-press', focusRing(s))}>
        <Icon name={icon} size={20} /><span>{label}</span>{id === 'tasks' && todo > 0 && <span className="d-nav-count text-caption-strong-small num">{todo}</span>}
      </AriaLink>
    </li>
  );
  return (
    <aside className="d-side">
      <a className="d-brand text-body-strong-large" href="#/home"><Jewel /><span>Lighthouse</span></a>
      <Button size="m" onPress={onNew} leading={<Icon name="plus" size={20} />}>New</Button>
      <nav aria-label="Main" className="d-nav">{NAV.map((group, n) => <ul key={n}>{group.map(item)}</ul>)}</nav>
      <ul className="d-nav-foot">
        {item(['help', 'Help', 'info'])}
        {item(['settings', 'Settings', 'settings'])}
        <li><AriaLink href="#/settings/account" className={(s) => cx('d-nav-item d-me text-body-strong-medium', focusRing(s))}><img src="/assets/avatar.jpg" alt="" /><span>{name}</span></AriaLink></li>
      </ul>
    </aside>
  );
}

export function App({ scenario, initialTheme, desktop = false, look }) {
  const revo = look === 'revo';
  const chat = look === 'chat'; // the second take of the new app (NextChat.jsx): Activity and Payments tabs, paying in threads
  const next = look === 'next' || chat; // the app designed again (Next.jsx): its own screens, sheets and tab bar
  const wise = look === 'wise'; // its own Home, tabs (Home, Cards, Recipients, Payments) and profile
  const cash = look === 'cash' || revo; // both looks have Pay and the dark amount steps
  const [state, dispatch] = useReducer(reducer, initialState, (s) => (scenario?.seed || []).reduce(reducer, s));
  const [parts, setParts] = useState(() => { if (scenario) history.replaceState(null, '', `${location.pathname}${location.search}#/${scenario.route}`); return hashParts(); });
  const [ov, setOv] = useState(() => (scenario?.overlay ? { kind: scenario.overlay[0], props: scenario.overlay[1] || {}, n: 0, open: true } : { n: 0, open: false }));
  const [theme, setThemeState] = useState(initialTheme || storage.get('lh.theme') || 'system');
  const [bio, setBio] = useState(null);
  const pending = useRef(null);
  const path = parts.join('/');
  const [route, a, b] = parts;

  const go = useCallback((hash) => { location.hash = hash; }, []);
  const open = useCallback((kind, props = {}) => setOv((o) => ({ kind, props, n: o.n + 1, open: true })), []);
  const close = useCallback(() => setOv((o) => ({ ...o, open: false })), []);

  // Where the person has been, so Back returns there; a screen opened by its address goes up to its parent.
  const visited = useRef([path]);
  const motion = useRef(null);
  const goingUp = useRef(false);
  useEffect(() => {
    const onHash = () => {
      const next = hashParts(); const key = next.join('/'); const st = visited.current;
      if (st.at(-1) === key) return;
      if (goingUp.current) { goingUp.current = false; visited.current = [key]; motion.current = 'back'; setParts(next); setOv((o) => ({ ...o, open: false })); return; }
      const isBack = st.at(-2) === key;
      // With three tabs (/ios-12/) only Home, Payments and Cards are tabs: Activity, Get paid and Bills are screens one step in, with Back.
      const tabJump = (three ? (duk ? DUK_TABS : THREE_TABS).some(([id]) => id === key) : key === 'pay' || key === 'paper' || key === 'clients' || key === 'recipients' || key === 'payments' || !!TABS.find((t) => t.id === key)) || AUTH.includes(next[0]) !== AUTH.includes(st.at(-1).split('/')[0]);
      if (isBack) st.pop(); else if (tabJump && next.length === 1) visited.current = [key]; else st.push(key);
      motion.current = tabJump && !isBack ? 'fade' : isBack ? 'back' : 'forward';
      setParts(next); setOv((o) => ({ ...o, open: false }));
      requestAnimationFrame(() => document.getElementById('main')?.focus({ preventScroll: true }));
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  const back = useCallback(() => {
    if (visited.current.length > 1) return history.back();
    const p = hashParts();
    goingUp.current = true;
    return go(chat && (p[0] === 'chat' || p[0] === 'biz') ? '#/pay' : chat && three && ['clients', 'bills', 'expenses'].includes(p[0]) ? (p[0] === 'expenses' ? '#/activity' : '#/pay') : chat && ['clients', 'bills', 'expenses'].includes(p[0]) ? '#/paper' : p.length > 1 ? `#/${p.slice(0, -1).join('/')}` : AUTH.includes(p[0]) ? '#/start' : next ? '#/home' : wise ? (['bills', 'invoices', 'customers', 'expenses'].includes(p[0]) ? '#/payments' : ['settings', 'help', 'tasks'].includes(p[0]) ? '#/more' : '#/home') : TAB_OF[p[0]] === 'home' ? '#/home' : '#/more');
  }, [go, wise, next, chat]);
  useEffect(() => { document.title = `${TITLES[route] || 'Lighthouse'} · ${desktop ? 'Lighthouse' : 'Lighthouse iOS'}`; }, [route, desktop]);

  const setTheme = useCallback((t) => {
    setThemeState(t); storage.set('lh.theme', t);
    if (t === 'system') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = t;
  }, []);

  // Face ID (BiometricPrompt): the island checks, then shows the tick; a miss asks to try again.
  const faceId = useCallback(async ({ fail = false } = {}) => {
    setBio('checking'); await wait(1000);
    if (fail) { setBio('failed'); return new Promise((resolve) => { pending.current = resolve; }); }
    setBio('done'); await wait(700); setBio(null);
    return true;
  }, []);
  const retry = async () => { const r = pending.current; pending.current = null; const ok = await faceId(); r?.(ok); };
  const giveUp = () => { const r = pending.current; pending.current = null; setBio(null); r?.(false); };

  const preset = scenario && path === scenario.route ? scenario.preset || {} : {};
  const id = desktop ? { cap: 'Passkey', a: 'a passkey', your: 'your passkey' } : { cap: 'Face ID', a: 'Face ID', your: 'Face ID' };
  const desktopTop = desktop && parts.length === 1 && !AUTH.includes(route);
  const app = useMemo(() => ({ state, dispatch, go, back, open, close, faceId, theme, setTheme, preset, desktop, desktopTop, id, cash, wise, chat }), [cash, wise, chat, state, go, back, open, close, faceId, theme, setTheme, preset, desktop, desktopTop]);

  const screen = (() => {
    if (chat && route === 'search') return <CSearch />;
    if (chat && duk && ['home', 'activity', 'pay', 'paper', 'cards'].includes(route)) return route === 'home' ? <DHome /> : route === 'activity' ? <DActivity /> : route === 'cards' ? <DCards /> : <DPay />;
    if (chat && ['home', 'activity', 'pay', 'paper', 'chat', 'biz'].includes(route)) return route === 'home' ? <CHome /> : route === 'activity' ? <CActivity /> : route === 'pay' ? <CPay /> : route === 'paper' ? (three ? <CPay /> : <CPaper />) : route === 'chat' ? <CThread name={a} action={b} /> : <CBiz name={a} action={b} />;
    if (next) return route === 'start' ? <NStart /> : route === 'signup' ? <NSignUp step={a} /> : route === 'signin' ? <NSignIn /> : route === 'verify' ? <NVerify step={a} /> : route === 'expenses' ? <NExpenses /> : route === 'lock' ? <NLock /> : route === 'cards' ? <NCards /> : route === 'clients' ? <NClients /> : route === 'bills' ? <NBills /> : <NHome />;
    switch (route) {
      case 'home': return wise ? <WiseHome /> : revo ? <RevoHome /> : cash ? <CashHome /> : <Home />;
      case 'pay': return cash ? <Pay /> : <NotFound />;
      case 'cards': return a === 'all' ? <AllCards /> : b === 'settings' ? <CardSettings id={a} /> : <Cards key={a || 'tab'} id={a} />;
      case 'activity': return <Activity />;
      case 'more': return wise ? <WiseProfile /> : <More />;
      case 'recipients': return wise ? <Recipients /> : <NotFound />;
      case 'payments': return wise ? <PaymentsHub /> : <NotFound />;
      case 'accounts': return <Account id={a} />;
      case 'notifications': return <Notifications />;
      case 'insights': return <Insights />;
      case 'bills': return <Bills />;
      case 'invoices': return a ? <Invoice id={a} /> : <Invoices />;
      case 'customers': return a ? <Customer id={a} /> : <Customers />;
      case 'tasks': return <Tasks />;
      case 'expenses': return <Expenses />;
      case 'settings': return <Settings page={a} />;
      case 'help': return <Help />;
      case 'start': return <Start />;
      case 'signup': return <SignUp step={a} />;
      case 'signin': return <SignIn step={a} />;
      case 'lock': return <Lock />;
      case 'verify': return <Verify step={a} />;
      default: return <NotFound />;
    }
  })();
  const auth = AUTH.includes(route);
  const noTabs = auth || (chat && (route === 'chat' || route === 'biz' || route === 'search')) || (route === 'cards' && b === 'settings') || (route === 'settings' && a === 'account');
  const camera = route === 'verify' && (a === 'camera' || a === 'selfie');
  const Overlay = ov.kind ? (chat && CHAT_OVERLAYS[ov.kind]) || (next && (NEXT_OVERLAYS[ov.kind] || MORE_OVERLAYS[ov.kind] || BANK_OVERLAYS[ov.kind])) || OVERLAYS[ov.kind] : null;
  const m = motion.current;

  return (
    <StoreContext.Provider value={{ state, dispatch }}>
      <AppCtx.Provider value={app}>
        <div className={cx('m-app', auth && 'is-auth')} data-theme={revo && ['lock', 'start'].includes(route) ? 'dark' : undefined}>
          {!desktop && <StatusBar light={camera || (cash && route === 'pay') || (revo && ['home', 'lock', 'start'].includes(route))} />}
          {desktop && !auth && <Sidebar current={TAB_OF[route] === 'home' ? 'home' : route} onNew={() => open('actions')} name={`${state.settings.first} ${state.settings.last}`} todo={state.tasks.filter((t) => t.status === 'To do').length} />}
          <div className="m-stage">
            <div key={path} className={cx('m-screen-wrap', m === 'fade' ? 'motion-navigate-fade' : m ? 'motion-navigate-axis' : undefined)} data-motion-direction={m === 'back' ? 'back' : undefined}>{screen}</div>
          </div>
          {!noTabs && (chat && three ? <NTabBar tabs={duk ? DUK_TABS : THREE_TABS} current={(duk ? DUK_TAB_OF : THREE_TAB_OF)[route]} toTop={lean} /> : chat ? <NTabBar tabs={CHAT_TABS} current={['clients', 'bills', 'expenses'].includes(route) ? 'paper' : route} /> : next ? <NTabBar current={route} onSend={() => open('n-pay', { mode: 'send' })} /> : wise ? <WiseTabBar current={WISE_TAB[route]} /> : revo ? <RevoTabBar current={route === 'pay' ? 'pay' : TAB_OF[route] || 'more'} /> : cash ? <CashTabBar current={route === 'pay' ? 'pay' : TAB_OF[route] || 'more'} /> : <TabBar current={TAB_OF[route] || 'more'} onAdd={() => open('actions')} />)}
          {!desktop && <div className="m-home-indicator" aria-hidden="true"><span /></div>}
          {Overlay && <Overlay key={`${ov.kind}-${ov.n}`} isOpen={ov.open} onClose={close} {...ov.props} />}
          {(bio === 'checking' || bio === 'done') && (
            <div className={cx('m-faceid motion-enter-pop', bio === 'done' && 'is-done')} role="status">
              <Icon name={bio === 'done' ? 'check-circle' : 'face-id'} size={24} /><span className="text-body-strong-medium">{bio === 'done' ? 'Done' : id.cap}</span>
            </div>
          )}
          <Sheet isOpen={bio === 'failed'} onClose={giveUp} title={desktop ? 'We couldn’t confirm it’s you' : 'Face ID didn’t recognise you'}
            footer={<><Button size="l" onPress={retry}>{desktop ? 'Try again' : 'Try Face ID again'}</Button><Button size="l" variant="outlined" tone="secondary" onPress={() => { giveUp(); if (AUTH.includes(hashParts()[0])) go('#/signin'); }}>Use a code from your email</Button></>}>
            <p className="text-body-large">{desktop ? 'Use your fingerprint or the PIN of this computer and try again.' : 'Look straight at your iPhone and try again.'}</p>
          </Sheet>
          <div className="m-toasts"><Toasts /></div>
        </div>
      </AppCtx.Provider>
    </StoreContext.Provider>
  );
}
