import React from 'react';
import { SCENARIO_NAMES } from './scenarioNames.js';
import { Link } from '../serenity/Button.jsx';
import { Jewel } from '../icons.jsx';

// The prototype map of one prototype: every screen and state, grouped by flow, each a link that opens it (?screen=<id>),
// and links to the other Lighthouse prototypes (PROTOTYPES), each its own app at its own address.
export const PROTOTYPES = [
  { id: 'app', name: 'Lighthouse web app', href: '/', note: 'The customer’s desktop app' },
  { id: 'compliance', name: 'Lighthouse Compliance', href: '/compliance/', note: 'Console for compliance analysts and officers' },
  { id: 'support', name: 'Lighthouse Support', href: '/support/', note: 'Console for support agents' },
  { id: 'ios', name: 'Lighthouse iOS app', href: '/ios/', note: 'The customer’s iPhone app' },
];

export const APP_GROUPS = [
  ['Sign up', (id) => id.startsWith('signup')],
  ['Sign in and recovery', (id) => id.startsWith('signin') || id.startsWith('recovery')],
  ['Identity verification', (id) => id.startsWith('verify')],
  ['Add money', (id) => id.startsWith('add-money')],
  ['Home and the app pages', (id) => !/^(signup|signin|recovery|verify|add-money|map|help)/.test(id)],
  ['Help', (id) => id.startsWith('help')],
];
// A screen's readable name (scenarioNames.js), or its id in words when it has none.
export const label = (id) => SCENARIO_NAMES[id] || id.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase());

export function PrototypeMap({ screens, current = 'app', title = 'Prototype map', intro, groups = APP_GROUPS }) {
  const ids = Object.keys(screens);
  return (
    <main id="main" tabIndex={-1} className="lh-map">
      <div className="lh-map-head">
        <Jewel size={36} />
        <h1 className="text-subtitle-large">{title}</h1>
        <p className="text-body-medium lh-secondary">{intro || <>The customer journey starts at <Link className="lh-inline-link" href="#/signup">Create account</Link>; returning customers <Link className="lh-inline-link" href="#/signin">sign in</Link> and land on <Link className="lh-inline-link" href="#/home">Home</Link>. Each link below opens one screen or state.</>}</p>
      </div>
      {groups.map(([name, test]) => (
        <section key={name} className="lh-map-group" aria-labelledby={`map-${name}`}>
          <h2 id={`map-${name}`} className="text-subtitle-small">{name}</h2>
          <ul className="lh-map-list">
            {ids.filter(test).map((id) => <li key={id}><Link href={`?screen=${id}`}>{label(id)}</Link></li>)}
          </ul>
        </section>
      ))}
      <section className="lh-map-group" aria-labelledby="map-other">
        <h2 id="map-other" className="text-subtitle-small">Other Lighthouse prototypes</h2>
        <ul className="lh-map-list">
          {PROTOTYPES.filter((p) => p.id !== current).map((p) => (
            <li key={p.id}>{p.href ? <Link href={p.href}>{p.name}</Link> : <span className="text-body-medium">{p.name}</span>}<span className="text-body-small lh-secondary"> · {p.note}</span></li>
          ))}
        </ul>
      </section>
    </main>
  );
}
