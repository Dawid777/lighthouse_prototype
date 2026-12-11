import React, { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Dialog as AriaDialog } from 'react-aria-components';
import { Menu, MenuSection, MenuItem, MenuSeparator, Sheet, Toasts, toast, Modal, Dialog } from './serenity/Overlays.jsx';
import { Sidebar, TopBar, AccountTrigger } from './serenity/Navigation.jsx';
import { GlobalSearch } from './serenity/GlobalSearch.jsx';
import { Button, ButtonGroup } from './serenity/Button.jsx';
import { Console, consoleShell } from './screens/Console.jsx';
import { PrototypeMap } from './screens/Map.jsx';
import { AuthLayout, Title } from './screens/SignUp.jsx';
import { StoreContext, initialState } from './data.js';

// One internal console as its own prototype (Figma 👷 Design: Compliance console and Support console): /compliance/ and
// /support/. Section 2 of each page, Sign in and session, is here: staff sign in with the company SSO and a passkey
// (ADR-0001), the console opens only on the Lighthouse network (ADR-0008), the session ends after 15 minutes without
// activity with a warning a minute before (SES-4, UX-110), and drafts stay saved on their case.
// The groups of a console's screens, for its prototype map and the PrototypePanel.
export const consoleGroups = (P) => [['Sign in and session', (id) => /^(signin|signed|idle)/.test(id)], [P.product, (id) => !/^(signin|signed|idle)/.test(id)]];
export const PRODUCTS = {
  compliance: {
    product: 'Lighthouse Compliance',
    space: 'Compliance', // the Sidebar shows the space, not the product name (SR-040; review decision 3A, Dec 2, 2026)
    operator: ['Andrew Hale', 'Compliance officer'],
    draft: { 'SCR-2291': 'SCR-2291', 'EDD-0331': 'EDD-0331' },
    draftText: (id) => [`Your draft notes on ${id} stay saved on the case.`, `Your draft notes on ${id} are saved.`],
    screens: {
      signin: { signin: 'default' },
      'signin-waiting': { signin: 'waiting' },
      'signin-no-access': { signin: 'no-access' },
      'signin-unavailable': { signin: 'unavailable' },
      'signed-out': { signin: 'signed-out', last: 'SCR-2291' },
      'idle-warning': { step: 'SCR-2291', idle: true },
      queue: { step: '' },
      'my-cases': { step: 'mine' },
      screening: { step: 'SCR-2291' },
      'screening-activity': { step: 'SCR-2291', preset: { tab: 'Activity' } },
      'screening-false-positive': { step: 'SCR-2291', preset: { outcome: 'False positive' } },
      'screening-justify': { step: 'SCR-2291', preset: { justify: true } },
      customer: { step: 'customer' },
      edd: { step: 'EDD-0331' },
      'edd-activity': { step: 'EDD-0331', preset: { tab: 'Activity' } },
      'edd-confirm': { step: 'EDD-0331', preset: { confirm: true } },
      'edd-passkey-waiting': { step: 'EDD-0331', preset: { confirm: true, stepup: 'waiting' } },
      'edd-passkey-not-confirmed': { step: 'EDD-0331', preset: { confirm: true, stepup: 'failed' } },
      'edd-partial': { step: 'EDD-0331', preset: { applied: true } },
      approval: { step: 'approval' },
      breach: { step: 'BRE-0042' },
      'breach-activity': { step: 'BRE-0042', preset: { tab: 'Activity' } },
      reporting: { step: 'STR-0019' },
    },
  },
  support: {
    product: 'Lighthouse Support',
    space: 'Support',
    operator: ['Priya Nair', 'Support agent'],
    draft: { 'CT-10482': 'CT-10482', 'CT-10490': 'CT-10490' },
    draftText: (id) => [`Your draft reply on ${id} stays saved on the contact.`, `Your draft reply on ${id} is saved.`],
    screens: {
      signin: { signin: 'default' },
      'signin-waiting': { signin: 'waiting' },
      'signin-no-access': { signin: 'no-access' },
      'signin-unavailable': { signin: 'unavailable' },
      'signed-out': { signin: 'signed-out', last: 'CT-10482' },
      'idle-warning': { step: 'CT-10482', idle: true },
      queue: { step: '' },
      'queue-empty': { step: '', preset: { queue: 'empty' } },
      'queue-error': { step: '', preset: { queue: 'error' } },
      contact: { step: 'CT-10482' },
      'contact-activity': { step: 'CT-10482', preset: { tab: 'Activity' } },
      escalate: { step: 'CT-10482', preset: { dialog: 'escalate' } },
      resolve: { step: 'CT-10482', preset: { dialog: 'resolve' } },
      'data-request': { step: 'CT-10482', preset: { dialog: 'data' } },
      'contact-unconfirmed': { step: 'CT-10490' },
      customer: { step: 'customer' },
      dispute: { step: 'customer', preset: { dispute: 'start' } },
      'dispute-not-available': { step: 'customer', preset: { dispute: 'na' } },
      'money-case': { step: 'MC-0213' },
      'money-case-activity': { step: 'MC-0213', preset: { tab: 'Activity' } },
      'correction-request': { step: 'MC-0213', preset: { correction: true } },
      correction: { step: 'correction' },
      'correction-passkey-waiting': { step: 'correction', preset: { stepup: 'waiting' } },
      'correction-passkey-not-confirmed': { step: 'correction', preset: { stepup: 'failed' } },
    },
  },
};
const IDLE_MS = 14 * 60 * 1000; // the warning comes a minute before the 15-minute idle limit
const WARN_MS = 60 * 1000;

const hashParts = () => location.hash.replace(/^#\/?/, '').split('?')[0].split('/').filter(Boolean);
const session = {
  get: (k) => { try { return window.sessionStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { if (v == null) window.sessionStorage.removeItem(k); else window.sessionStorage.setItem(k, v); } catch { /* storage off */ } },
};
function useMediaQuery(q) {
  const [m, setM] = useState(() => window.matchMedia(q).matches);
  useEffect(() => { const mq = window.matchMedia(q); const on = () => setM(mq.matches); mq.addEventListener('change', on); return () => mq.removeEventListener('change', on); }, [q]);
  return m;
}
function applyTheme(theme) {
  const root = document.documentElement;
  const set = () => { if (theme === 'system') delete root.dataset.theme; else root.dataset.theme = theme; };
  if ('startViewTransition' in document && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const vt = document.startViewTransition(() => flushSync(set)); vt.ready.catch(() => {}); vt.finished.catch(() => {});
  } else set();
}

// Figma 2.0 Sign in (2.0.a waiting, 2.0.b no access, 2.0.c unavailable) and 2.1.a Signed out after inactivity, in the same
// split layout as every way into Lighthouse, with the console's name beside the jewel.
function StaffSignIn({ product, state, draftNote, onContinue, onReset }) {
  const p = (t) => <p className="text-body-medium">{t}</p>;
  const help = <div className="lh-signin-links"><Button size="l" variant="ghost" tone="secondary" onPress={() => toast('The IT service desk handles sign-in, passkeys and VPN access')}>Contact IT</Button></div>;
  const h = (t) => <Title>{t}</Title>;
  let body;
  if (state === 'no-access') body = (<>{h(`No access to ${product}`)}{p(`You’re signed in as andrew.hale@lighthouse.co, but this account has no role in ${product}. Your manager can request one for you.`)}<Button size="l" onPress={onReset}>Use another account</Button>{help}</>);
  else if (state === 'unavailable') body = (<>{h('Sign-in is unavailable')}{p('Our sign-in service isn’t responding, so the console can’t check who you are. Try again in a few minutes. If a statutory deadline is at risk, call the security on-call for emergency access.')}<Button size="l" onPress={onContinue}>Try again</Button>{help}</>);
  else body = (<>{h('Sign in')}{p(state === 'signed-out' ? `You were signed out after 15 minutes without activity. ${draftNote}Sign in to continue where you left off.` : 'Use your Lighthouse work account. You’ll confirm it’s you with your passkey. The console opens only on the Lighthouse network.')}
    <Button size="l" isPending={state === 'waiting'} pendingLabel="Waiting for sign-in" onPress={onContinue}>Continue with SSO</Button>{help}</>);
  return (
    <AuthLayout mediaBelow brand={product} homeHref="#/">
      <div key={state} className="lh-signin-body">{body}</div>
    </AuthLayout>
  );
}

export function ConsoleApp({ which, initial, initialTheme }) {
  const P = PRODUCTS[which];
  const preset = P.screens[initial] || null;
  const KEY = `lh.${which}.session`;
  // Where the person is: signed in (the console), or one of the sign-in states. A preset decides; otherwise the session.
  const [auth, setAuth] = useState(() => (preset ? (preset.signin ? preset.signin : 'in') : (session.get(KEY) === 'in' ? 'in' : 'default')));
  const [last, setLast] = useState(preset?.last || null);
  const [parts, setParts] = useState(() => {
    if (preset && !preset.signin) history.replaceState(null, '', `${location.pathname}${location.search}#/${preset.step}`);
    return hashParts();
  });
  const [warn, setWarn] = useState(!!preset?.idle);
  const warnRef = useRef(warn); warnRef.current = warn;
  const [overlay, setOverlay] = useState(null);
  // The Sidebar is expanded from 1280 and collapsed to the rail below it, as the 1024 frames draw it (SR-039); the toggle
  // still opens it, until the window crosses the breakpoint again.
  const isNarrowDesktop = useMediaQuery('(max-width: 1279px)');
  const [expanded, setExpanded] = useState(() => !window.matchMedia('(max-width: 1279px)').matches);
  useEffect(() => { setExpanded(!isNarrowDesktop); }, [isNarrowDesktop]);
  const [theme, setTheme] = useState(initialTheme || 'system');
  const [scrolled, setScrolled] = useState(false);
  const isCompact = useMediaQuery('(max-width: 1023px)');
  const mainRef = useRef(null);
  const isMap = parts[0] === 'map';

  useEffect(() => {
    const onHash = () => { setParts(hashParts()); setOverlay(null); requestAnimationFrame(() => (mainRef.current || document.getElementById('main'))?.focus({ preventScroll: true })); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  useEffect(() => { const on = () => setScrolled(window.scrollY > 0); window.addEventListener('scroll', on, { passive: true }); return () => window.removeEventListener('scroll', on); }, []);
  useEffect(() => { session.set(KEY, auth === 'in' ? 'in' : null); }, [auth, KEY]);

  const shell = consoleShell([which, ...parts]);
  const page = shell.nav.find((i) => i.href === shell.currentHref)?.label || 'Queue';
  useEffect(() => { document.title = `${isMap ? 'Prototype map' : auth === 'in' ? page : 'Sign in'} · ${P.product}`; }, [auth, page, isMap, P.product]);

  const signIn = useCallback(() => {
    setAuth('waiting');
    setTimeout(() => { setAuth('in'); setWarn(false); if (!location.hash || location.hash === '#/') setParts([]); }, 1200);
  }, []);
  const signOut = useCallback((why) => {
    setWarn(false); setOverlay(null);
    const cur = hashParts()[0];
    setLast(P.draft[cur] || null);
    setAuth(why === 'idle' ? 'signed-out' : 'default');
    if (why !== 'idle') toast('Signed out');
  }, [P]);

  // SES-4: 15 minutes without activity end the session; the warning comes a minute before. Any input resets the clock.
  useEffect(() => {
    if (auth !== 'in' || isMap) return undefined;
    let idle; let end;
    const arm = () => {
      clearTimeout(idle); clearTimeout(end);
      idle = setTimeout(() => { setWarn(true); end = setTimeout(() => signOut('idle'), WARN_MS); }, IDLE_MS);
    };
    const onAct = () => { if (!warnRef.current) arm(); };
    if (!warn) arm(); else end = setTimeout(() => signOut('idle'), WARN_MS);
    ['pointerdown', 'keydown', 'wheel'].forEach((e) => window.addEventListener(e, onAct, { passive: true }));
    return () => { clearTimeout(idle); clearTimeout(end); ['pointerdown', 'keydown', 'wheel'].forEach((e) => window.removeEventListener(e, onAct)); };
  }, [auth, warn, isMap, signOut]);

  const chooseTheme = (t) => { setTheme(t); applyTheme(t); };
  useEffect(() => {
    const onKey = (e) => {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === 'k' && auth === 'in') { e.preventDefault(); setOverlay((o) => (o === 'search' ? null : 'search')); }
      else if (mod && e.key.toLowerCase() === 'b' && !isCompact) { e.preventDefault(); setExpanded((x) => !x); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [auth, isCompact]);

  const store = { state: initialState, dispatch: () => {} };
  if (isMap) {
    const groups = consoleGroups(P);
    return (
      <StoreContext.Provider value={store}>
        <PrototypeMap screens={P.screens} current={which} title={`${P.product}: prototype map`} groups={groups}
          intro={<>An internal console for Lighthouse staff, separate from the customer’s app. People start at sign-in with the company SSO and a passkey. Each link below opens one screen or state.</>} />
        <Toasts />
      </StoreContext.Provider>
    );
  }
  if (auth !== 'in') {
    const draftNote = last ? `${P.draftText(last)[1]} ` : '';
    return (
      <StoreContext.Provider value={store}>
        <StaffSignIn product={P.product} state={auth} draftNote={draftNote} onContinue={signIn} onReset={() => setAuth('default')} />
        <Toasts />
      </StoreContext.Provider>
    );
  }

  const [name, role] = P.operator;
  // The operator's own identity is on every surface (UX-110): the account names them and their role.
  const accountMenu = (
    <Menu aria-label="Account" onAction={(k) => { if (k === 'signout') signOut(); else if (k === 'map') location.hash = '#/map'; }}>
      <MenuSection title={<span className="text-caption-strong-small">{`${name} · ${role}`}</span>}>
        <MenuItem id="map" href="#/map">Prototype map</MenuItem>
      </MenuSection>
      <MenuSeparator />
      <MenuSection title={<span className="text-caption-strong-small">Theme</span>} selectionMode="single" selectedKeys={[theme]} onSelectionChange={(keys) => { const [k] = [...keys]; if (k) chooseTheme(k); }}>
        <MenuItem id="light">Light</MenuItem>
        <MenuItem id="dark">Dark</MenuItem>
        <MenuItem id="system">System</MenuItem>
      </MenuSection>
      <MenuSeparator />
      <MenuItem id="signout">Sign out</MenuItem>
    </Menu>
  );
  const sidebarProps = { route: '', nav: shell.nav, brand: P.space, homeHref: '#/', currentHref: shell.currentHref, onSearch: () => setOverlay('search'), isSearchOpen: overlay === 'search' };
  const searchGroups = [{ name: 'Go to', items: shell.nav.map((n) => ({ id: n.id, label: n.label, run: () => { location.hash = n.href; } })) }];
  const cur = parts[0];
  const draft = P.draft[cur] ? P.draftText(P.draft[cur])[0] : (which === 'compliance' ? 'Draft rationale and case notes stay saved on their cases.' : 'Draft replies and notes stay saved on their contacts.');
  const casePreset = preset && !preset.signin && (preset.step || '') === parts.join('/') ? preset.preset || {} : {};

  return (
    <StoreContext.Provider value={store}>
      <a className="lh-skip text-body-medium" href="#main" onClick={(e) => { e.preventDefault(); mainRef.current?.focus(); }}>Skip to content</a>
      <div className={`lh-app lh-console${expanded ? '' : ' is-rail'}`}>
        {!isCompact && (
          <nav className="lh-sidebar motion-expand-width" aria-label="Main navigation" data-expanded={expanded || undefined}>
            <Sidebar {...sidebarProps} isExpanded={expanded} size="m" onToggle={() => setExpanded((x) => !x)}
              accountMenu={<AccountTrigger placement="top start" label={`Account: ${name}`}>{accountMenu}</AccountTrigger>} />
          </nav>
        )}
        {isCompact && (
          <TopBar brand={P.space} homeHref="#/" onMenu={() => setOverlay('drawer')} onSearch={() => setOverlay('search')} isMenuOpen={overlay === 'drawer'} isScrolled={scrolled}
            account={<AccountTrigger placement="bottom end" label={`Account: ${name}`}>{accountMenu}</AccountTrigger>} />
        )}
        <main id="main" ref={mainRef} tabIndex={-1} className="lh-main">
          <div className="lh-pane">
            <div key={parts.join('/')} className="lh-page motion-navigate-fade">
              <Console parts={[which, ...parts]} preset={casePreset} />
            </div>
          </div>
        </main>
      </div>
      <Sheet position="start" size="l" isOpen={overlay === 'drawer'} onOpenChange={(o) => !o && setOverlay(null)} className="srn-sheet--drawer">
        <AriaDialog aria-label="Main navigation" className="lh-drawer">
          <Sidebar {...sidebarProps} isExpanded size="l" inDrawer onClose={() => setOverlay(null)} onNavigate={() => setOverlay(null)} />
        </AriaDialog>
      </Sheet>
      <GlobalSearch isOpen={overlay === 'search'} onOpenChange={(o) => !o && setOverlay(null)} groups={searchGroups} />
      {/* Figma 2.1 Idle timeout warning */}
      <Modal isOpen={warn} onOpenChange={(o) => { if (!o) setWarn(false); }} width="m">
        <Dialog title="Session ending soon" subtitle={`You’ll be signed out in 1m, after 15m without activity. ${draft}`}
          footer={<ButtonGroup><Button variant="outlined" tone="secondary" size="m" onPress={() => signOut()}>Sign out</Button><Button size="m" onPress={() => setWarn(false)}>Stay signed in</Button></ButtonGroup>} />
      </Modal>
      <Toasts />
    </StoreContext.Provider>
  );
}
