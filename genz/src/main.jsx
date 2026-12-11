import React from 'react';
import { createRoot } from 'react-dom/client';
import './styles/tokens.css'; // Serenity tokens, copied from the plugin starter; never edited by hand
import './styles/motion.css'; // one class per Serenity motion pattern; never edited by hand
import './styles/base.css';
import './styles/components.css';
import './styles/app.css';
import './styles/prototype-panel.css';
import './styles/genz.css';
import { App, SCREENS } from './App.jsx';
import { PrototypeHost, openScenario } from './serenity/PrototypePanel.jsx';

// ?theme=dark or light picks the mode (light by default); ?screen=<route> opens a screen (the PrototypePanel scenarios use it).
const params = new URLSearchParams(location.search);
// Light is the default (Figma section A is light), whatever the system uses; ?theme= or the last choice wins.
let theme = params.get('theme');
if (theme !== 'light' && theme !== 'dark') { try { theme = window.localStorage.getItem('gz.theme'); } catch { theme = null; } }
document.documentElement.dataset.theme = theme === 'dark' ? 'dark' : 'light';
const screen = params.get('screen');
if (screen && !location.hash) history.replaceState(null, '', `${location.pathname}${location.search}#/${screen}`);
if (!location.hash) history.replaceState(null, '', `${location.pathname}${location.search}#/home`);

// The PrototypePanel (? opens it): the width of the prototype (390, 768, 1024, Full) and its screens. No other prototypes.
const groups = [{ name: 'Screens', items: SCREENS }];
createRoot(document.getElementById('root')).render(
  <PrototypeHost type="web" title="Lighthouse Gen Z" groups={groups} current={screen || location.hash.replace(/^#\//, '')} onScenario={(id) => openScenario('screen', id)}>
    <App />
  </PrototypeHost>,
);
