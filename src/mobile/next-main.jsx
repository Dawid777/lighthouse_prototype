import React from 'react';
import { createRoot } from 'react-dom/client';
import '../styles/tokens.css';
import '../styles/motion.css';
import '../styles/base.css';
import '../styles/components.css';
import '../styles/app.css';
import '../styles/prototype-panel.css';
import './mobile.css';
import './next.css';
import { App } from './App.jsx';
import { NEXT_GROUPS, NEXT_SCREENS } from './next-scenarios.js';
import { PrototypeHost, otherPrototypes, openScenario, FRAMED } from '../serenity/PrototypePanel.jsx';

// The entry of the new iOS app (/ios-7/): designed again from nothing (Next.jsx, next.css) on the data of the prototype.
// As /ios-2/: On a phone the app fills the screen. On a wider screen the
// PrototypeFrame (type app) draws an iPhone at 390, or an iPad from 768, and runs the app inside it; ? opens the
// PrototypePanel with the width and the scenarios. ?screen=<id> opens one screen or state, ?theme=dark or light the mode,
// ?bare=1 the app alone.
const params = new URLSearchParams(location.search);
const theme = params.get('theme');
if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme;
// In the frame (and alone on a desktop, ?bare) the app draws the status bar and the home indicator of the iPhone itself.
if (FRAMED || params.has('bare')) document.documentElement.classList.add('m-chrome');
document.documentElement.classList.add('n-next');

const groups = [...NEXT_GROUPS.map(([name, items]) => ({ name, items: items.map(({ id, label }) => ({ id, label })) })), otherPrototypes('ios-7')];
createRoot(document.getElementById('root')).render(
  <PrototypeHost type="app" title="Lighthouse iOS, new app" groups={groups} current={params.get('screen')} onScenario={(id) => openScenario('screen', id)}>
    <App look="next" scenario={NEXT_SCREENS[params.get('screen')]} initialTheme={theme} />
  </PrototypeHost>,
);
