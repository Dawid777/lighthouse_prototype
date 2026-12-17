import React from 'react';
import { createRoot } from 'react-dom/client';
import '../styles/tokens.css';
import '../styles/motion.css';
import '../styles/base.css';
import '../styles/components.css';
import '../styles/app.css';
import '../styles/prototype-panel.css';
import './mobile.css';
import './wise.css';
import { App } from './App.jsx';
import { GROUPS, SCREENS } from './scenarios.js';
import { PrototypeHost, otherPrototypes, openScenario, FRAMED } from '../serenity/PrototypePanel.jsx';

// The entry of the iOS app in the Wise look (/ios-6/): the iOS app 2.0 with wise.css, its own Home, tabs and profile.
// As /ios-2/: On a phone the app fills the screen. On a wider screen the
// PrototypeFrame (type app) draws an iPhone at 390, or an iPad from 768, and runs the app inside it; ? opens the
// PrototypePanel with the width and the scenarios. ?screen=<id> opens one screen or state, ?theme=dark or light the mode,
// ?bare=1 the app alone.
const params = new URLSearchParams(location.search);
const theme = params.get('theme');
if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme;
// In the frame (and alone on a desktop, ?bare) the app draws the status bar and the home indicator of the iPhone itself.
if (FRAMED || params.has('bare')) document.documentElement.classList.add('m-chrome');
document.documentElement.classList.add('w-wise');

const PAY = [{ id: 'recipients', label: 'Recipients', route: 'recipients' }, { id: 'payments', label: 'Payments', route: 'payments' }];
const ALL = { ...SCREENS, ...Object.fromEntries(PAY.map((s) => [s.id, s])) };
const groups = [...GROUPS.map(([name, items]) => ({ name, items: [...items, ...(name === 'Home' ? PAY : [])].map(({ id, label }) => ({ id, label })) })), otherPrototypes('ios-6')];
createRoot(document.getElementById('root')).render(
  <PrototypeHost type="app" title="Lighthouse iOS app, Wise look" groups={groups} current={params.get('screen')} onScenario={(id) => openScenario('screen', id)}>
    <App look="wise" scenario={ALL[params.get('screen')]} initialTheme={theme} />
  </PrototypeHost>,
);
