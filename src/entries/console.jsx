import React from 'react';
import { createRoot } from 'react-dom/client';
import '../styles/tokens.css';
import '../styles/motion.css';
import '../styles/base.css';
import '../styles/components.css';
import '../styles/app.css';
import { ConsoleApp } from '../ConsoleApp.jsx';

// The entry of one internal console prototype; the page says which (data-console on <html>): /compliance/ or /support/.
// ?theme=dark or light picks the mode; ?screen=<id> opens one screen or state (the console's prototype map lists them).
const params = new URLSearchParams(location.search);
const theme = params.get('theme');
if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme;
createRoot(document.getElementById('root')).render(<ConsoleApp which={document.documentElement.dataset.console} initial={params.get('screen')} initialTheme={theme} />);
