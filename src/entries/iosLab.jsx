import React from 'react';
import { createRoot } from 'react-dom/client';
import '../styles/tokens.css';
import '../styles/motion.css';
import '../styles/base.css';
import '../styles/components.css';
import '../styles/app.css';
import '../styles/home-lab.css';
import '../styles/ios-lab.css';
import { IosLab } from '../iosLab/IosLab.jsx';

// The iOS lab (/ios-lab/): the iOS main tabs after Kevin Dukkon from the Figma page 🧪 iOS Lab (first pass and 15
// iterations), Light and Dark. ?v=0–15, ?tab=…, ?theme=dark or light open a state.
const theme = new URLSearchParams(location.search).get('theme');
if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme;
createRoot(document.getElementById('root')).render(<IosLab />);
