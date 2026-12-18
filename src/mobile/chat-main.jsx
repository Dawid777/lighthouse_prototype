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
import '@fontsource-variable/bricolage-grotesque';
import './style.css';
import './duk.css';
import { level, applyAccent, lean, fresh, duk } from './NextStyle.jsx';
import { kit } from './kit.jsx';
import { App } from './App.jsx';
import { three } from './NextChat.jsx';
import { CHAT_GROUPS, CHAT_SCREENS } from './chat-scenarios.js';
import { THREE_GROUPS, THREE_SCREENS } from './three-scenarios.js';
import { LEAN_GROUPS, LEAN_SCREENS } from './lean-scenarios.js';
import { FRESH_GROUPS, FRESH_SCREENS } from './fresh-scenarios.js';
import { DUK_GROUPS, DUK_SCREENS } from './duk-scenarios.js';
import { PrototypeHost, otherPrototypes, openScenario, FRAMED } from '../serenity/PrototypePanel.jsx';

// The entry of the second take of the new iOS app (/ios-8/): Next.jsx with NextChat.jsx (Activity and Payments tabs, threads).
// The same entry runs /ios-9/, the same app with a mood (NextStyle.jsx): a display typeface, the owner's colour, a gradient.
// And /ios-12/, the app of /ios-8/ with three tabs (Home, Payments, Cards): its own list of scenarios (three-scenarios.js).
// And /ios-13/, the three tabs one step further with the mood of /ios-9/ (lean-scenarios.js); its sheets can be pulled down.
// And /ios-14/, the same three tabs drawn again with the Figma page for Gen Z (fresh-scenarios.js): Serenity type, photos, one search.
// And /ios-15/, the app designed from zero after Kevin Dukkon's work (Duk.jsx, duk.css, duk-scenarios.js): four tabs, cards as small tools.
// As /ios-2/: On a phone the app fills the screen. On a wider screen the
// PrototypeFrame (type app) draws an iPhone at 390, or an iPad from 768, and runs the app inside it; ? opens the
// PrototypePanel with the width and the scenarios. ?screen=<id> opens one screen or state, ?theme=dark or light the mode,
// ?bare=1 the app alone.
const params = new URLSearchParams(location.search);
const theme = params.get('theme') || (level >= 1 && !fresh ? 'dark' : null); // the steps of character are Dark first; /ios-14/ follows the phone
if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme;
// In the frame (and alone on a desktop, ?bare) the app draws the status bar and the home indicator of the iPhone itself.
if (FRAMED || params.has('bare')) document.documentElement.classList.add('m-chrome');
document.documentElement.classList.add('n-next');
for (let i = 1; i <= level; i += 1) document.documentElement.classList.add(`g-${i}`);
if (fresh) document.documentElement.classList.add('g-plain');
if (duk) document.documentElement.classList.add('d-duk');
applyAccent();
kit.swipe = lean;

const groups = [...(duk ? DUK_GROUPS : fresh ? FRESH_GROUPS : lean ? LEAN_GROUPS : three ? THREE_GROUPS : CHAT_GROUPS).map(([name, items]) => ({ name, items: items.map(({ id, label }) => ({ id, label })) })), otherPrototypes(duk ? 'ios-15' : fresh ? 'ios-14' : lean ? 'ios-13' : three ? 'ios-12' : level ? 'ios-9' : 'ios-8')];
createRoot(document.getElementById('root')).render(
  <PrototypeHost type="app" title={duk ? 'Lighthouse iOS after Kevin Dukkon' : fresh ? 'Lighthouse iOS for Gen Z' : lean ? 'Lighthouse iOS, three tabs, simpler' : three ? 'Lighthouse iOS, new app with three tabs' : level ? 'Lighthouse iOS, new app with a mood' : 'Lighthouse iOS, new app with chat payments'} groups={groups} current={params.get('screen')} onScenario={(id) => openScenario('screen', id)}>
    <App look="chat" scenario={(duk ? DUK_SCREENS : fresh ? FRESH_SCREENS : lean ? LEAN_SCREENS : three ? THREE_SCREENS : CHAT_SCREENS)[params.get('screen')]} initialTheme={theme} />
  </PrototypeHost>,
);
