import React from 'react';
import { createRoot } from 'react-dom/client';
import '../styles/tokens.css';
import '../styles/motion.css';
import '../styles/base.css';
import '../styles/components.css';
import '../styles/app.css';
import '../styles/prototype-panel.css';
import { ConsoleApp, PRODUCTS, consoleGroups } from '../ConsoleApp.jsx';
import { PrototypeHost, scenarioGroups, otherPrototypes, openScenario } from '../serenity/PrototypePanel.jsx';
import { label } from '../screens/Map.jsx';

// The entry of one internal console prototype; the page says which (data-console on <html>): /compliance/ or /support/.
// ?theme=dark or light picks the mode; ?screen=<id> opens one screen or state (the console's prototype map lists them).
const params = new URLSearchParams(location.search);
const theme = params.get('theme');
if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme;
const which = document.documentElement.dataset.console;
const P = PRODUCTS[which];
const groups = [...scenarioGroups(Object.keys(P.screens), consoleGroups(P), label), otherPrototypes(which)];
createRoot(document.getElementById('root')).render(
  <PrototypeHost type="web" title={P.product} groups={groups} current={params.get('screen')} onScenario={(id) => openScenario('screen', id)}>
    <ConsoleApp which={which} initial={params.get('screen')} initialTheme={theme} />
  </PrototypeHost>,
);
