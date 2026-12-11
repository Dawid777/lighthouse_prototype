import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { FRAMED } from '../serenity/PrototypePanel.jsx';
import { Button as AriaButton, MenuTrigger } from 'react-aria-components';
import { ButtonIcon, cx } from '../serenity/Button.jsx';
import { Menu, MenuSection, MenuItem, Popover } from '../serenity/Overlays.jsx';
import { Icon } from '../icons.jsx';
import { makeFigma } from './shim.js';
import lib from './lib.js';
import { ICONS } from './icons.js';
import { themeFor } from './themes.js';
import { renderNode } from './render.jsx';
import { i0, i1, i2, i3, i4, i5, i6, i7 } from './iterationsA.js';
import { i8, i9, i10, i11, i12, i13, i14, i15 } from './iterationsB.js';

// iOS lab (/ios-lab/): the Lighthouse iOS main tabs in the style of Kevin Dukkon from the Figma page 🧪 iOS Lab, the first
// pass and 15 iterations, in an iPhone. The tab bar in the phone switches tabs; ← → or [ ] switch iterations; the mode button
// (or D) switches Light and Dark. ?v=0–15, ?tab=home|cards|payments|activity|more and ?theme=light|dark open a state.

export const ITERATIONS = [
  { id: 0, name: 'First pass', from: 'Lab components', node: '1083:8283', build: i0, desc: 'The first pass: light grey canvas, white cards with a hairline border and soft shadows, icon tiles, status pills and a floating tab bar.' },
  { id: 1, name: 'Dense lists', from: 'Account search', node: '1090:9099', build: i1, desc: 'Compact 14px rows, mono count pills for numbers, a search field with a "/" key on lists, small grey labels instead of headings, flat iOS tab bar.' },
  { id: 2, name: 'Status board', from: 'Workflow status board', node: '1090:10151', build: i2, desc: 'Every item carries a status icon (done, pending pie, dashed scheduled, failed), a mono time column on the left, groups with a count pill, a red marker for what is late.' },
  { id: 3, name: 'Dark trading', from: 'Order activity', node: '1091:10624', build: i3, desc: 'Near-black surfaces, mono numbers, small tinted tags for direction and status (In, Card, Overdue), underline tabs, a dark dock instead of a tab bar.' },
  { id: 4, name: 'Metric cards', from: 'Data-viz cards', node: '1091:11676', build: i4, desc: 'Each number lives in its own card with an icon label, a Live pill, a plain-language question, a bar strip with one highlighted bar, a source line and a small outlined button.' },
  { id: 5, name: 'Usage meters', from: 'Credit usage', node: '1091:14090', build: i5, desc: 'A title with a one-line explanation, a plan-style card with a split meter and a legend, a KPI strip split by hairlines, and lists shown as small tables with a grey column header.' },
  { id: 6, name: 'Guided checklist', from: 'Guided onboarding', node: '1091:15019', build: i6, desc: 'A collapsed card with a progress ring and "x of y", an expanded card whose items sit in soft grey pills, a warm gradient spotlight with a centred icon, and one black full-width button per card.' },
  { id: 7, name: 'Tile grid', from: 'App center', node: '1091:17658', build: i7, desc: 'Filter chips with icons and counts, a violet banner with one action, and 2-column tiles with an icon, a check badge, a short description and small outlined chips.' },
  { id: 8, name: 'Spreadsheet', from: 'Reports spreadsheet', node: '1091:18790', build: i8, desc: 'Edge-to-edge sheets with a row-number column, grey column headers, hairline cell borders, mono numbers aligned right, and group rows that span the sheet.' },
  { id: 9, name: 'Threshold', from: 'Threshold control', node: '1091:21077', build: i9, desc: 'Black canvas, one yellow accent, a blue histogram with a selected window, tree lists with checkboxes and counts, and a floating control bar (Live, selection, slider, action).' },
  { id: 10, name: 'Sidebar lists', from: 'Sidebar, Profound', node: '1091:22097', build: i10, desc: 'The whole app reads like a sidebar: workspace switcher, pill tabs, small grey section labels, 16px line icons with no tiles, a soft grey active row, and indented children on a thin rail.' },
  { id: 11, name: 'Technical', from: 'Component sizing', node: '1091:24399', build: i11, desc: 'Every block is annotated with a black mono tag and a violet value tag, rows look like input fields (grey, 40px, icon, value and a mono hint), and actions are small white "Edit" buttons.' },
  { id: 12, name: 'Runbook', from: 'Issue runbook', node: '1091:25345', build: i12, desc: 'Numbered steps and dated events hang on one vertical line. Each node shows state (number, check, alert, dot), and each step can carry one inline action.' },
  { id: 13, name: 'Editorial', from: 'kevdu.co typeface switch', node: '1091:27055', build: i13, desc: 'A serif display face (Instrument Serif) for titles and big numbers, warm paper, no cards or shadows, hairlines only, and summaries written as one plain sentence.' },
  { id: 14, name: 'Search first', from: 'Account search, Speech to text', node: '1091:27780', build: i14, desc: 'Every tab opens with a search field you can also talk to. Results sit in a floating panel with "Recently used", count pills, typed matches in bold, an empty state and a "Listening" pill.' },
  { id: 15, name: 'Soft colour', from: 'Profound data-viz', node: '1092:12818', build: i15, desc: 'A warm canvas, one categorical colour per kind of money (coral out, teal in, amber waiting, indigo reserve), a donut for the account split, a month heatmap, a card carousel.' },
];
const TABS = ['Home', 'Cards', 'Payments', 'Activity', 'More'];
const FIGMA = (node) => `https://www.figma.com/design/0JO43NyxJSrKsjHbzEF675/?node-id=${node.replace(':', '-')}`;
const hexOf = (p) => (p?.type === 'SOLID' ? `rgb(${Math.round(p.color.r * 255)},${Math.round(p.color.g * 255)},${Math.round(p.color.b * 255)})` : null);

// Each iteration is drawn once per mode and kept.
const cache = new Map();
function build(id, mode) {
  const key = `${id}:${mode}`;
  if (!cache.has(key)) {
    cache.set(key, (async () => {
      const figma = makeFigma(Object.keys(ICONS));
      const it = ITERATIONS[id];
      const TH = themeFor(id, mode);
      const L = await lib(figma, TH);
      await it.build(figma, L);
      return { screens: L.OUT, dark: !!TH.dark };
    })());
  }
  return cache.get(key);
}

function params() {
  const p = new URLSearchParams(location.search);
  const v = Math.max(0, Math.min(15, parseInt(p.get('v') ?? '0', 10) || 0));
  const t = TABS.find((x) => x.toLowerCase() === (p.get('tab') || '').toLowerCase()) || 'Home';
  let theme = p.get('theme');
  if (theme !== 'dark' && theme !== 'light') { try { theme = localStorage.getItem('lh.iosLab.theme'); } catch { theme = null; } }
  return { v, t, theme: theme === 'dark' ? 'dark' : 'light' };
}

function Phone({ data, tab, onTab, bare }) {
  const scroller = useRef(null);
  useLayoutEffect(() => { if (scroller.current) scroller.current.scrollTop = 0; }, [data, tab]);
  if (!data) return <div className="il-phone-screen il-loading" />;
  const f = data.screens[tab];
  const bg = hexOf(f.fills?.[0]) || '#fff';
  const ctx = { tab, onTab, bg };
  const tb = f.tabbar;
  const full = f.tabStyle === 'bar' || f.tabStyle === 'minimal';
  return (
    <div className={cx('il-phone-screen', data.dark && 'is-dark')} style={{ background: bg }}>
      <div className="il-scroll" ref={scroller} tabIndex={0} role="region" aria-label={`${tab} screen`}>{renderNode(f, null, ctx, 'screen')}</div>
      <nav className={cx('il-tabbar', full ? 'is-full' : 'is-float')} aria-label="Tabs">{renderNode(tb, null, ctx, 'tabs')}</nav>
      <div className="il-home-indicator" style={{ background: data.dark ? '#FFFFFF' : '#000000' }} aria-hidden="true" />
    </div>
  );
}

function Switcher({ v, onChange, theme, onTheme }) {
  const it = ITERATIONS[v];
  const go = (n) => onChange((n + ITERATIONS.length) % ITERATIONS.length);
  return (
    <div className="hl-switcher effect-elevation-floating" role="toolbar" aria-label="iOS iterations">
      <ButtonIcon size="s" isSquare={false} aria-label="Previous iteration" aria-keyshortcuts="ArrowLeft [" onPress={() => go(v - 1)}><Icon name="chevron-left" size={16} /></ButtonIcon>
      <MenuTrigger>
        <AriaButton className={({ isFocusVisible }) => cx('hl-switcher-btn', 'text-label-medium', isFocusVisible && 'effect-focus-neutral')}>
          <span className="hl-switcher-letter text-caption-strong-small">{v}</span>
          <span className="hl-switcher-name">{it.name}</span>
          <span className="hl-switcher-count text-caption-small">{v + 1} of {ITERATIONS.length}</span><span className="lh-visually-hidden">, choose another iteration</span>
          <Icon name="chevron-down" size={16} />
        </AriaButton>
        <Popover placement="top" className="srn-popover--menu">
          <Menu aria-label="iOS iterations" selectionMode="single" selectedKeys={[String(v)]}
            onAction={(k) => { if (k === 'figma') window.open(FIGMA(it.node), '_blank', 'noopener'); else if (k === 'home-lab') location.href = '/home-lab/'; else onChange(Number(k)); }}>
            <MenuSection title={<span className="text-caption-strong-small">iOS Lab</span>}>
              {ITERATIONS.map((x) => <MenuItem key={x.id} id={String(x.id)} textValue={`${x.id} ${x.name}`}>{`${x.id} · ${x.name}`}</MenuItem>)}
            </MenuSection>
            <MenuSection title={<span className="text-caption-strong-small">More</span>}>
              <MenuItem id="figma">{`Open ${v} in Figma`}</MenuItem>
              <MenuItem id="home-lab">Home lab (web)</MenuItem>
            </MenuSection>
          </Menu>
        </Popover>
      </MenuTrigger>
      <ButtonIcon size="s" isSquare={false} aria-label="Next iteration" aria-keyshortcuts="ArrowRight ]" onPress={() => go(v + 1)}><Icon name="chevron-right" size={16} /></ButtonIcon>
      <AriaButton aria-label={`Mode: ${theme === 'dark' ? 'Dark' : 'Light'}. Switch`} aria-keyshortcuts="D" onPress={onTheme}
        className={({ isFocusVisible }) => cx('hl-switcher-btn', 'il-mode', 'text-label-medium', isFocusVisible && 'effect-focus-neutral')}>
        <span className={cx('il-mode-dot', theme === 'dark' && 'is-dark')} aria-hidden="true" />{theme === 'dark' ? 'Dark' : 'Light'}
      </AriaButton>
    </div>
  );
}

export function IosLab() {
  const init = useState(params)[0];
  const [v, setV] = useState(init.v);
  const [tab, setTab] = useState(init.t);
  const [theme, setTheme] = useState(init.theme);
  const [data, setData] = useState(null);
  // Bare: on a phone, or inside the PrototypeFrame (the frame draws the device).
  const bare = useState(() => FRAMED || window.matchMedia('(max-width: 599px)').matches)[0];
  // The phone is scaled to fit: on a wide screen to the window height, on a phone to its width.
  useEffect(() => {
    const fit = () => {
      const s = bare ? (FRAMED ? Math.min(1, window.innerWidth / 390) : window.innerWidth / 390) : Math.min(1, (window.innerHeight - 120) / 868);
      document.documentElement.style.setProperty('--il-scale', String(Math.max(0.5, s)));
    };
    fit(); window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [bare]);

  useEffect(() => {
    let live = true;
    build(v, theme).then((d) => { if (live) setData(d); });
    // Draw the neighbours ahead, so ← → feel instant.
    const t = setTimeout(() => { build((v + 1) % 16, theme); build((v + 15) % 16, theme); }, 300);
    return () => { live = false; clearTimeout(t); };
  }, [v, theme]);

  useEffect(() => {
    const p = new URLSearchParams(location.search); p.set('v', String(v)); p.set('tab', tab.toLowerCase()); p.set('theme', theme);
    history.replaceState(null, '', `${location.pathname}?${p}`);
    document.title = `${v} ${ITERATIONS[v].name} · ${tab} · iOS lab · Lighthouse`;
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('lh.iosLab.theme', theme); } catch { /* private mode */ }
  }, [v, tab, theme]);

  const change = useCallback((n) => setV(n), []);
  const toggle = useCallback(() => setTheme((t) => (t === 'dark' ? 'light' : 'dark')), []);
  useEffect(() => {
    const onKey = (e) => {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable;
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
      if (document.querySelector('.react-aria-Popover, [role="menu"]')) return;
      const step = e.key === ']' || e.key === 'ArrowRight' ? 1 : e.key === '[' || e.key === 'ArrowLeft' ? -1 : 0;
      if (step) { e.preventDefault(); setV((x) => (x + step + 16) % 16); return; }
      if (e.key === 'd' || e.key === 'D') { e.preventDefault(); toggle(); return; }
      const n = parseInt(e.key, 10); if (n >= 1 && n <= 5) { e.preventDefault(); setTab(TABS[n - 1]); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [toggle]);

  const it = ITERATIONS[v];
  return (
    <div className={cx('il-page', bare && 'is-bare')}>
      {!bare && (
        <aside className="il-note">
          <p className="il-kicker text-caption-strong-medium">iOS lab · Lighthouse</p>
          <h1 className="text-title-small">{`${v} · ${it.name}`}</h1>
          <p className="il-from text-body-small">{v === 0 ? 'First pass' : `Iteration ${v}`}, after Kevin Dukkon: {it.from}</p>
          <p className="text-body-medium">{it.desc}</p>
          <ul className="il-keys text-body-small">
            <li><kbd>←</kbd> <kbd>→</kbd> or <kbd>[</kbd> <kbd>]</kbd> another iteration</li>
            <li><kbd>1</kbd>–<kbd>5</kbd> or the tab bar: another tab</li>
            <li><kbd>D</kbd> Light or Dark</li>
          </ul>
          <a className="il-link text-label-medium" href={FIGMA(it.node)} target="_blank" rel="noopener">Open in Figma</a>
        </aside>
      )}
      <div className={cx('il-device', bare && 'is-bare')}>
        <Phone data={data} tab={tab} onTab={setTab} bare={bare} />
      </div>
      <Switcher v={v} onChange={change} theme={theme} onTheme={toggle} />
    </div>
  );
}
