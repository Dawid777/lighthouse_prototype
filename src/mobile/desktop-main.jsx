import React from 'react';
import { createRoot } from 'react-dom/client';
import '../styles/tokens.css';
import '../styles/motion.css';
import '../styles/base.css';
import '../styles/components.css';
import '../styles/app.css';
import '../styles/prototype-panel.css';
import './mobile.css';
import './desktop.css';
import { App } from './App.jsx';
import { GROUPS, SCREENS } from './scenarios.js';
import { PrototypeHost, otherPrototypes, openScenario } from '../serenity/PrototypePanel.jsx';

// The entry of the desktop app prototype (/desktop/): the iOS app 2.0 as a web app for a computer. From 1024 it has a
// Sidebar, columns and side panels; below 1024 it is the phone app in a browser. ? opens the PrototypePanel (type web: Full,
// 1024, 768, 390). ?screen=<id> opens one screen or state, ?theme=dark or light the mode, ?bare=1 the app alone.
const params = new URLSearchParams(location.search);
const theme = params.get('theme');
if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme;
document.documentElement.classList.add('d-desktop');

const groups = [...GROUPS.map(([name, items]) => ({ name, items: items.map(({ id, label }) => ({ id, label })) })), otherPrototypes('desktop')];
createRoot(document.getElementById('root')).render(
  <PrototypeHost type="web" title="Lighthouse desktop app" groups={groups} current={params.get('screen')} onScenario={(id) => openScenario('screen', id)}>
    <App desktop scenario={SCREENS[params.get('screen')]} initialTheme={theme} />
  </PrototypeHost>,
);
