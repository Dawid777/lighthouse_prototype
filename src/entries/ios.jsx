import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../styles/tokens.css';
import '../styles/motion.css';
import '../styles/base.css';
import '../styles/components.css';
import '../styles/app.css';
import '../styles/ios.css';
import { IosApp } from '../IosApp.jsx';
import { Jewel } from '../icons.jsx';
import { Link } from '../serenity/Button.jsx';

// The entry of the iOS app prototype (/ios/). On a phone, or inside the device frame (?bare), the app fills the screen. On a
// wider screen the page draws an iPhone and runs the app inside it at 390 × 844, so the app's own layout (the web screens at
// phone width) applies. ?theme=dark or light picks the mode; ?screen=<id> opens one screen or state (the map lists them).
const params = new URLSearchParams(location.search);
const theme = params.get('theme');
if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme;
const framed = window.self !== window.top;
const bare = framed || params.has('bare') || window.matchMedia('(max-width: 599px)').matches;

function DevicePage() {
  const inner = new URLSearchParams(location.search); inner.set('bare', '1');
  const src = `${location.pathname}?${inner}${location.hash}`;
  const [zoom, setZoom] = useState(1);
  useEffect(() => { const fit = () => setZoom(Math.min(1, (window.innerHeight - 48) / 868)); fit(); window.addEventListener('resize', fit); return () => window.removeEventListener('resize', fit); }, []);
  return (
    <main className="ios-device-page">
      <div className="ios-device-note">
        <span aria-hidden="true"><Jewel size={36} /></span>
        <h1 className="text-subtitle-large">Lighthouse iOS app</h1>
        <p className="text-body-medium lh-secondary">Clickable prototype of the customer app on iPhone, from the Figma page 👷 Design: iOS app. Open this address on an iPhone to use it full screen.</p>
        <ul className="ios-device-links text-body-medium">
          <li><Link href={`${location.pathname}?bare=1#/map`} target="ios-app">Prototype map</Link></li>
          <li><Link href="/">Lighthouse web app</Link></li>
        </ul>
      </div>
      <div className="ios-device" style={{ zoom }}>
        <iframe name="ios-app" title="Lighthouse iOS app" src={src} />
      </div>
    </main>
  );
}

createRoot(document.getElementById('root')).render(bare ? <IosApp initial={params.get('screen')} initialTheme={theme} /> : <DevicePage />);
