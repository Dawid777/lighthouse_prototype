import React, { useEffect, useReducer, useRef, useState } from 'react';
import { Dialog as AriaDialog } from 'react-aria-components';
import { Sidebar, TopBar, AccountTrigger, NotificationsTrigger } from './serenity/Navigation.jsx';
import { Menu, MenuSection, MenuItem, Sheet, Toasts, toast } from './serenity/Overlays.jsx';
import { EmptyState } from './serenity/Content.jsx';
import { useWide } from './hooks.js';
import { Store, initialState, reducer } from './store.js';
import { Home, Cards, Card, Activity, Payments, Invoices, Tasks, Settings, Send } from './screens.jsx';

// Lighthouse Gen Z prototype: Figma section "A Serenity 2.0: simpler and Gen Z" (page 🧪 Gen Z, node 1285:8140), after
// Alan's note of Dec 11, 2026 (benchmark Cash App and Clubhouse; Status at the far left). A standalone app: its own routes,
// its own data, no links to the other Lighthouse prototypes. Desktop from 1024 (Sidebar), TopBar and the drawer below it.
const NAV = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'cards', label: 'Cards', icon: 'credit-card' },
  { id: 'activity', label: 'Transactions', icon: 'switch-horizontal' },
  { id: 'payments', label: 'Payments', icon: 'send' },
  { id: 'invoices', label: 'Invoices', icon: 'file' },
  { id: 'tasks', label: 'Tasks', icon: 'check-circle' },
];
const TITLES = { home: 'Home', cards: 'Cards', activity: 'Activity', payments: 'Payments', invoices: 'Invoices', tasks: 'Tasks', settings: 'Settings', send: 'Send money' };

const parse = () => (window.location.hash.replace(/^#\/?/, '') || 'home').split('/');

export function App() {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [parts, setParts] = useState(parse);
  const [drawer, setDrawer] = useState(false);
  const [expanded, setExpanded] = useState(true);
  const [dark, setDark] = useState(document.documentElement.dataset.theme === 'dark');
  const wide = useWide();
  const mainRef = useRef(null);
  const [route, arg] = parts;

  useEffect(() => {
    const on = () => { setParts(parse()); setDrawer(false); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  useEffect(() => { document.title = `${TITLES[route] || 'Lighthouse'} · Lighthouse Gen Z`; }, [route]);
  useEffect(() => { if (wide) setDrawer(false); }, [wide]);
  useEffect(() => {
    const onKey = (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'b') { e.preventDefault(); setExpanded((x) => !x); } };
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey);
  }, []);

  const theme = (d) => { setDark(d); document.documentElement.dataset.theme = d ? 'dark' : 'light'; try { window.localStorage.setItem('gz.theme', d ? 'dark' : 'light'); } catch { /* storage unavailable */ } };
  const search = () => toast('Search isn’t in this prototype', 'neutral', { icon: 'info' });
  const accountMenu = (
    <Menu aria-label="Account" onAction={(k) => { if (k === 'settings') window.location.hash = '#/settings'; else if (k === 'theme') theme(!dark); else toast('Log out isn’t in this prototype', 'neutral', { icon: 'info' }); }}>
      <MenuSection title="Firefly LLC">
        <MenuItem id="settings">Settings</MenuItem>
        <MenuItem id="theme">{dark ? 'Light mode' : 'Dark mode'}</MenuItem>
        <MenuItem id="logout">Log out</MenuItem>
      </MenuSection>
    </Menu>
  );
  const sidebarProps = { route: route === 'send' ? 'payments' : route, nav: NAV, onSearch: search, currentHref: route === 'settings' ? '#/none' : undefined };
  const page = route === 'cards' && arg ? <Card id={arg} />
    : route === 'cards' ? <Cards />
    : route === 'activity' ? <Activity />
    : route === 'payments' ? <Payments />
    : route === 'invoices' ? <Invoices />
    : route === 'tasks' ? <Tasks />
    : route === 'settings' ? <Settings />
    : route === 'send' ? <Send to={arg} />
    : <Home />;

  return (
    <Store.Provider value={{ state, dispatch, dark, setTheme: theme }}>
      <a className="lh-skip text-body-medium" href="#main" onClick={(e) => { e.preventDefault(); mainRef.current?.focus(); }}>Skip to content</a>
      <div className={`lh-app gz-app${expanded ? '' : ' is-rail'}`}>
        {wide && (
          <nav className="lh-sidebar motion-expand-width" aria-label="Main navigation" data-expanded={expanded || undefined}>
            <Sidebar {...sidebarProps} isExpanded={expanded} size="m" onToggle={() => setExpanded((x) => !x)}
              accountMenu={<AccountTrigger placement="top start">{accountMenu}</AccountTrigger>} />
          </nav>
        )}
        {!wide && (
          <TopBar onMenu={() => setDrawer(true)} onSearch={search} isMenuOpen={drawer}
            notifications={<NotificationsTrigger><EmptyState size="s" icon="inbox" title="You're all caught up" description="New activity will show up here." /></NotificationsTrigger>}
            account={<AccountTrigger placement="bottom end">{accountMenu}</AccountTrigger>} />
        )}
        <main id="main" ref={mainRef} tabIndex={-1} className="lh-main">
          <div className="lh-pane">
            <div key={parts.join('/')} className="lh-page gz-page-wrap motion-navigate-fade">{page}</div>
          </div>
        </main>
      </div>
      <Sheet position="start" size="l" isOpen={drawer} onOpenChange={setDrawer} className="srn-sheet--drawer">
        <AriaDialog aria-label="Main navigation" className="lh-drawer">
          <Sidebar {...sidebarProps} isExpanded size="l" inDrawer onClose={() => setDrawer(false)} onNavigate={() => setDrawer(false)} />
        </AriaDialog>
      </Sheet>
      <Toasts />
    </Store.Provider>
  );
}

export const SCREENS = [
  { id: 'home', label: '1.0 Home' }, { id: 'cards', label: '2.0 Cards' }, { id: 'cards/main', label: '2.1 Card' },
  { id: 'activity', label: '3.0 Activity' }, { id: 'payments', label: '4.0 Payments' }, { id: 'invoices', label: '5.0 Invoices' },
  { id: 'tasks', label: '6.0 Tasks' }, { id: 'settings', label: '7.0 Settings' }, { id: 'send', label: '8.0 Send money' },
];
