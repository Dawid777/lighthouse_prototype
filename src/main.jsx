import React from 'react';
import { createRoot } from 'react-dom/client';
import './styles/tokens.css'; // generated from the Serenity token JSON; never edited by hand
import './styles/motion.css'; // one class per Serenity motion pattern; never edited by hand
import './styles/base.css';
import './styles/components.css';
import './styles/app.css';
import './styles/prototype-panel.css';
import { App, SCREENS } from './App.jsx';
import { PrototypeHost, scenarioGroups, otherPrototypes, openScenario } from './serenity/PrototypePanel.jsx';
import { APP_GROUPS, label } from './screens/Map.jsx';

// ?theme=dark or light shows that mode (otherwise the system's, or the one picked in the Account menu);
// ?screen=<id> opens one screen or state of src/App.jsx (the QA script uses both).
const params = new URLSearchParams(location.search);
// ?screen=home-rail (Home with the rail, before it became the default) still opens Home.
if (params.get('screen') === 'home-rail') { params.set('screen', 'home'); history.replaceState(null, '', `${location.pathname}?${params}${location.hash}`); }
let theme = params.get('theme');
if (!theme) { try { theme = window.localStorage.getItem('lh.theme'); } catch { theme = null; } }
// Lighthouse 2.0 opens light unless the person chose otherwise (?theme= or the Account menu).
if (!theme) theme = 'light';
if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme;
// The PrototypePanel (? opens it): the width of the prototype and its scenarios, the screens and states of SCREENS.
const groups = [...scenarioGroups(Object.keys(SCREENS), APP_GROUPS, label), otherPrototypes('app')];
createRoot(document.getElementById('root')).render(
  <PrototypeHost type="web" title="Lighthouse web app" groups={groups} current={params.get('screen')} onScenario={(id) => openScenario('screen', id)}>
    <App initial={params.get('screen')} initialTheme={params.get('theme')} />
  </PrototypeHost>,
);
