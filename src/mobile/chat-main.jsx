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
import '@fontsource/anton';
import '@fontsource/permanent-marker';
import '@fontsource-variable/pixelify-sans';
import './cashapp.css';
import './ugly.css';
import { level, skin, applyAccent } from './NextStyle.jsx';
import { App } from './App.jsx';
import { CHAT_GROUPS, CHAT_SCREENS } from './chat-scenarios.js';
import { SKIN_GROUPS, SKIN_SCREENS } from './skin-scenarios.js';
import { PrototypeHost, otherPrototypes, openScenario, FRAMED } from '../serenity/PrototypePanel.jsx';

// The entry of the second take of the new iOS app (/ios-8/): Next.jsx with NextChat.jsx (Activity and Payments tabs, threads).
// The same entry runs /ios-9/, the same app with a mood (NextStyle.jsx): a display typeface, the owner's colour, a gradient.
// As /ios-2/: On a phone the app fills the screen. On a wider screen the
// PrototypeFrame (type app) draws an iPhone at 390, or an iPad from 768, and runs the app inside it; ? opens the
// PrototypePanel with the width and the scenarios. ?screen=<id> opens one screen or state, ?theme=dark or light the mode,
// ?bare=1 the app alone.
const SKINS = { cash: { id: 'ios-10', title: 'Lighthouse iOS, after Cash App', theme: 'light' }, ugly: { id: 'ios-11', title: 'Lighthouse iOS, after Ugly Cash', theme: 'light' } };
const SKIN = SKINS[skin];
const params = new URLSearchParams(location.search);
const theme = params.get('theme') || (skin ? SKIN.theme : level >= 1 ? 'dark' : null); // the steps of character are Dark first; a skin starts in the mode its product is known by
if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme;
// In the frame (and alone on a desktop, ?bare) the app draws the status bar and the home indicator of the iPhone itself.
if (FRAMED || params.has('bare')) document.documentElement.classList.add('m-chrome');
document.documentElement.classList.add('n-next');
if (skin) document.documentElement.classList.add(`k-${skin}`); else for (let i = 1; i <= level; i += 1) document.documentElement.classList.add(`g-${i}`);
applyAccent();

const GROUPS = skin ? SKIN_GROUPS[skin] : CHAT_GROUPS;
const SCREENS = skin ? SKIN_SCREENS[skin] : CHAT_SCREENS;
const groups = [...GROUPS.map(([name, items]) => ({ name, items: items.map(({ id, label }) => ({ id, label })) })), otherPrototypes(skin ? SKIN.id : level ? 'ios-9' : 'ios-8')];
createRoot(document.getElementById('root')).render(
  <PrototypeHost type="app" title={skin ? SKIN.title : level ? 'Lighthouse iOS, new app with a mood' : 'Lighthouse iOS, new app with chat payments'} groups={groups} current={params.get('screen')} onScenario={(id) => openScenario('screen', id)}>
    <App look="chat" scenario={SCREENS[params.get('screen')]} initialTheme={theme} />
  </PrototypeHost>,
);
