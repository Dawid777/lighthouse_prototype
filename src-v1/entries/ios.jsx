import React from 'react';
import { createRoot } from 'react-dom/client';
import '../styles/tokens.css';
import '../styles/motion.css';
import '../styles/base.css';
import '../styles/components.css';
import '../styles/app.css';
import '../styles/ios.css';
import '../styles/prototype-panel.css';
import { IosApp, IOS_SCREENS, IOS_GROUPS } from '../IosApp.jsx';
import { PrototypeHost, scenarioGroups, otherPrototypes, openScenario, FRAMED } from '../serenity/PrototypePanel.jsx';
import { label } from '../screens/Map.jsx';

// The entry of the iOS app prototype (/ios/). On a phone the app fills the screen. On a wider screen the PrototypeFrame
// (type app) draws an iPhone at 390 × 844, or an iPad at 768 and 1024, and runs the app inside it in an iframe of the same
// address, so the app's own layout applies at that width; ? opens the PrototypePanel with the width and the scenarios.
// ?theme=dark or light picks the mode; ?screen=<id> opens one screen or state (the map lists them); ?w= the width.
const params = new URLSearchParams(location.search);
const theme = params.get('theme');
if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme;
// Inside the frame the app scrolls in #root rather than the document, so every browser (Safari included) can hide the
// scrollbar and the screen keeps its width; on a real iPhone the document scrolls as usual.
if (FRAMED) document.documentElement.classList.add('is-framed');

const groups = [...scenarioGroups(Object.keys(IOS_SCREENS), IOS_GROUPS, label), otherPrototypes('ios')];
createRoot(document.getElementById('root')).render(
  <PrototypeHost type="app" title="Lighthouse iOS app" groups={groups} current={params.get('screen')} onScenario={(id) => openScenario('screen', id)}>
    <IosApp initial={params.get('screen')} initialTheme={theme} />
  </PrototypeHost>,
);
