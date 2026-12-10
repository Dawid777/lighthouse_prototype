import React from 'react';
import { createRoot } from 'react-dom/client';
import '../styles/tokens.css';
import '../styles/motion.css';
import '../styles/base.css';
import '../styles/components.css';
import '../styles/app.css';
import '../styles/home-lab.css';
import '../styles/ios-lab.css';
import '../styles/prototype-panel.css';
import { IosLab, ITERATIONS } from '../iosLab/IosLab.jsx';
import { PrototypeHost, otherPrototypes, openScenario, FRAMED } from '../serenity/PrototypePanel.jsx';

// The iOS lab (/ios-lab/): the iOS main tabs after Kevin Dukkon from the Figma page 🧪 iOS Lab (first pass and 15
// iterations), Light and Dark. ?v=0–15, ?tab=…, ?theme=dark or light open a state.
const theme = new URLSearchParams(location.search).get('theme');
if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme;
// The PrototypePanel (? opens it): the width and the iterations. The lab draws phone screens only, so from 768 the iPad
// shows the phone screen at 390.
const groups = [{ name: 'iOS lab', items: ITERATIONS.map((x) => ({ id: String(x.id), label: `${x.id} · ${x.name}` })) }, otherPrototypes('ios-lab')];
if (FRAMED) document.documentElement.classList.add('is-framed');
const params = new URLSearchParams(location.search);
createRoot(document.getElementById('root')).render(
  <PrototypeHost type="app" title="iOS lab" groups={groups} current={params.get('v') || '0'} onScenario={(id) => openScenario('v', id)}>
    <IosLab />
  </PrototypeHost>,
);
