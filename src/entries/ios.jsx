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
import { Switch } from '../serenity/Data.jsx';
import { actionsFor } from '../screenActions.js';

// The entry of the iOS app prototype (/ios/). On a phone, or inside the device frame (?bare), the app fills the screen. On a
// wider screen the page draws an iPhone and runs the app inside it at 390 × 844, so the app's own layout (the web screens at
// phone width) applies. ?theme=dark or light picks the mode; ?screen=<id> opens one screen or state (the map lists them).
const params = new URLSearchParams(location.search);
const theme = params.get('theme');
if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme;
const framed = window.self !== window.top;
const bare = framed || params.has('bare') || window.matchMedia('(max-width: 599px)').matches;
// Inside the device frame the app scrolls in #root rather than the document, so every browser (Safari included) can hide
// the scrollbar and the screen keeps its 390 width; on a real iPhone the document scrolls as usual.
if (framed) document.documentElement.classList.add('is-framed');

// The actions of the screen showing in the iPhone, from screenActions.js. The app inside posts its route and open sheet.
function ScreenActions({ screen }) {
  const list = screen && actionsFor(screen);
  if (!list) return null;
  return (
    <aside className="ios-device-actions" aria-labelledby="screen-actions-title" aria-live="polite">
      <div>
        <h2 className="text-subtitle-small" id="screen-actions-title">On this screen</h2>
        <p className="text-body-small lh-secondary">{list.title}</p>
      </div>
      <ol className="ios-actions-list">
        {list.actions.map(([name, what]) => (
          <li key={name}>
            <span className="text-body-strong-medium">{name}</span>
            <span className="text-body-small lh-secondary">{what}</span>
          </li>
        ))}
      </ol>
    </aside>
  );
}

function DevicePage() {
  const inner = new URLSearchParams(location.search); inner.set('bare', '1');
  const src = `${location.pathname}?${inner}${location.hash}`;
  const [zoom, setZoom] = useState(1);
  const [screen, setScreen] = useState(null);
  // The "On this screen" list can be switched off; the choice stays for every screen and the next visit (this browser).
  const [showActions, setShowActions] = useState(() => { try { return localStorage.getItem('lh-ios-actions') !== 'off'; } catch { return true; } });
  const toggleActions = (on) => { setShowActions(on); try { localStorage.setItem('lh-ios-actions', on ? 'on' : 'off'); } catch { /* storage unavailable */ } };
  useEffect(() => { const fit = () => setZoom(Math.min(1, (window.innerHeight - 48) / 868)); fit(); window.addEventListener('resize', fit); return () => window.removeEventListener('resize', fit); }, []);
  useEffect(() => {
    const on = (e) => { if (e.origin === location.origin && e.data?.type === 'lh-screen') setScreen(e.data); };
    window.addEventListener('message', on); return () => window.removeEventListener('message', on);
  }, []);
  return (
    <main className="ios-device-page">
      {/* Wide: three columns, the note, the iPhone, the screen's actions. Narrower: the actions go under the note. */}
      <div className="ios-device-side">
        <div className="ios-device-note">
          <span aria-hidden="true"><Jewel size={36} /></span>
          <h1 className="text-subtitle-large">Lighthouse iOS app</h1>
          <p className="text-body-medium lh-secondary">Clickable prototype of the customer app on iPhone, from the Figma page Design: iOS app. Open this address on an iPhone to use it full screen.</p>
          <ul className="ios-device-links text-body-medium">
            <li><Link href={`${location.pathname}?bare=1#/map`} target="ios-app">Prototype map</Link></li>
            <li><Link href="/">Lighthouse web app</Link></li>
          </ul>
          <Switch leading isSelected={showActions} onChange={toggleActions} description="What you can do on the screen in the iPhone">Show screen actions</Switch>
        </div>
        {showActions && <ScreenActions screen={screen} />}
      </div>
      {/* Scaled with a transform, not CSS zoom: Safari zooms the frame but not the page inside the iframe, which left the
          app smaller than the screen opening. The holder takes the scaled size so the layout around it stays right. */}
      <div className="ios-device-holder" style={{ width: 414 * zoom, height: 868 * zoom }}>
        <div className="ios-device" style={{ transform: `scale(${zoom})` }}>
          <iframe name="ios-app" title="Lighthouse iOS app" src={src} />
        </div>
      </div>
    </main>
  );
}

createRoot(document.getElementById('root')).render(bare ? <IosApp initial={params.get('screen')} initialTheme={theme} /> : <DevicePage />);
