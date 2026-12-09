import React from 'react';
import { createRoot } from 'react-dom/client';
import '../styles/tokens.css';
import '../styles/motion.css';
import '../styles/base.css';
import '../styles/components.css';
import '../styles/app.css';
import '../styles/home-lab.css';
import { App } from '../App.jsx';

// The Home lab (/home-lab/): the web app's shell with the Home dashboard variants after Kevin Dukkon (Figma page
// Design: Home), switched with the bar at the bottom; ?v=<letter> opens one, ?theme=dark or light picks the mode.
const params = new URLSearchParams(location.search);
let theme = params.get('theme');
if (!theme) { try { theme = window.localStorage.getItem('lh.theme'); } catch { theme = null; } }
if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme;
if (!location.hash) history.replaceState(null, '', `${location.pathname}${location.search}#/home`);
createRoot(document.getElementById('root')).render(<App lab initialTheme={params.get('theme')} />);
