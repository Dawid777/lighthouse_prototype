import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Autocomplete, useFilter, SearchField, Input, Group, ListBox, ListBoxItem, ListBoxSection, Header, Dialog as AriaDialog,
} from 'react-aria-components';
import { useMove, mergeProps, useFocusRing, useHover } from 'react-aria';
import { cx, ButtonIcon } from './Button.jsx';
import { Tooltip } from './Overlays.jsx';
import { SegmentedControl } from './Data.jsx';
import { Icon } from '../icons.jsx';
import { DeviceKeyboard, useFrameKeyboard } from './DeviceKeyboard.jsx';

// Serenity PrototypePanel and PrototypeFrame (Serenity 2.0, page Prototype: component sets PrototypePanel and
// PrototypeFrame, examples in section 14628:4507). For prototypes only, never part of a product.
//
// PrototypePanel: the width of the prototype and the list of its scenarios, in one floating panel: Surface/Floating,
// Corner radius/Container/L, Elevation/Overlay, Stroke/Elevated, Size/320 wide; fixed Gap/16 from the top and the right,
// no scrim, Z-index/Toast. It opens only from the keyboard: ? (on the page, outside a field) opens and closes it,
// Control+Shift+? works also while typing, Escape closes it, and ? in its own empty search closes it. A phone gets no panel.
// React Aria: a Dialog without aria-modal (named "Prototype controls") holding Autocomplete with a SearchField over a ListBox
// of ListBoxSections. The account and the states of a screen are scenarios, never controls.
//
// PrototypeFrame: the frame around the prototype from 390 to 1024 wide, centred on the Stage (Surface/Sunken, nothing else
// on it), Gap/16 from the window edges, scaled down to fit and never up. A web app sits in a phone browser below 768 and in a
// plain window from 768; a mobile app sits in an iPhone below 768 and in an iPad from 768. The prototype runs in an iframe of
// the same address; inside it the page renders only the prototype and hands ? back to this page. The Grabber on each side
// (useMove, a slider named Width) drags the width from 390 to 1024 with stops at 390, 768 and 1024; a click moves to the next
// stop; Left and Right by 10, Home and End. It shows while the pointer is at the edge, during a drag and with keyboard focus.

export const FRAMED = (() => { try { return window.self !== window.top; } catch { return true; } })();
const isPhone = () => window.matchMedia('(max-width: 599px)').matches;
const STOPS = [390, 768, 1024];
const MIN = 390; const MAX = 1024;
const KEY_OPEN = 'lh.prototype.open';
const isTyping = (t) => t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable);
// ? on any layout: the key itself, or Shift with the / key.
const isQuestion = (e) => e.key === '?' || (e.shiftKey && e.code === 'Slash');

// Inside the frame: the prototype alone; ? and Control+Shift+? go to the page that holds the panel.
function useForwardKeys() {
  useEffect(() => {
    const on = (e) => {
      if (!isQuestion(e) || e.altKey || e.metaKey) return;
      if (!(e.ctrlKey && e.shiftKey) && (e.ctrlKey || isTyping(e.target))) return;
      e.preventDefault();
      window.parent.postMessage({ type: 'lh-prototype-toggle' }, location.origin);
    };
    document.addEventListener('keydown', on);
    return () => document.removeEventListener('keydown', on);
  }, []);
}

const readWidth = (type) => {
  const w = new URLSearchParams(location.search).get('w');
  if (w === 'full' && type === 'web') return 'full';
  const n = parseInt(w, 10);
  if (n >= MIN && n <= MAX) return n;
  return type === 'web' ? 'full' : 390;
};
const writeWidth = (w) => {
  const p = new URLSearchParams(location.search);
  if (w === 'full') p.delete('w'); else p.set('w', String(w));
  const q = p.toString();
  history.replaceState(history.state, '', `${location.pathname}${q ? `?${q}` : ''}${location.hash}`);
};

/**
 * The prototype with its PrototypePanel. Wrap the root of every prototype entry.
 * type: 'web' (390, 768, 1024, Full; starts at Full) or 'app' (390, 768, 1024; starts at 390).
 * groups: [{ name, items: [{ id, label, href?, external? }] }]; current: the id of the scenario showing.
 * onScenario(id): open that scenario (an item with href opens its address in a new tab instead).
 */
export function PrototypeHost({ type = 'web', title = 'Prototype', groups, current, onScenario, children }) {
  if (FRAMED) return <Framed>{children}</Framed>;
  // A phone gets no panel; ?bare shows the prototype alone (the QA script and old links use it).
  if (isPhone() || new URLSearchParams(location.search).has('bare')) return children;
  return <Host type={type} title={title} groups={groups} current={current} onScenario={onScenario}>{children}</Host>;
}

function Framed({ children }) { useForwardKeys(); return children; }

function Host({ type, title, groups, current, onScenario, children }) {
  const [width, setWidthState] = useState(() => readWidth(type));
  const [open, setOpen] = useState(() => { try { return sessionStorage.getItem(KEY_OPEN) === '1'; } catch { return false; } });
  const returnTo = useRef(null);
  const setWidth = useCallback((w) => { setWidthState(w); writeWidth(w); }, []);
  const toggle = useCallback((next) => {
    setOpen((was) => {
      const now = typeof next === 'boolean' ? next : !was;
      if (now && !was) returnTo.current = document.activeElement;
      try { sessionStorage.setItem(KEY_OPEN, now ? '1' : '0'); } catch { /* storage unavailable */ }
      return now;
    });
  }, []);
  // Focus goes back where it was when the panel closes.
  const wasOpen = useRef(open);
  useEffect(() => {
    if (wasOpen.current && !open) { const el = returnTo.current; if (el && el.isConnected && el !== document.body) el.focus(); returnTo.current = null; }
    wasOpen.current = open;
  }, [open]);

  useEffect(() => {
    const onKey = (e) => {
      // Escape anywhere in the panel closes it (the SearchField would otherwise keep it for clearing its text).
      if (e.key === 'Escape' && e.target instanceof Element && e.target.closest('.pp-panel')) { e.preventDefault(); toggle(false); return; }
      if (!isQuestion(e) || e.altKey || e.metaKey) return;
      // Autocomplete hands every key of its search on to the ListBox too: inside the panel only the search field counts,
      // and a plain ? there is the search's own (it closes the panel only when the search is empty).
      const inPanel = e.target instanceof Element && e.target.closest('.pp-panel');
      if (inPanel && (e.target.tagName !== 'INPUT' || !(e.ctrlKey && e.shiftKey))) return;
      const anywhere = e.ctrlKey && e.shiftKey;
      if (!anywhere && (e.ctrlKey || isTyping(e.target))) return;
      e.preventDefault(); toggle();
    };
    const onMessage = (e) => { if (e.origin === location.origin && e.data?.type === 'lh-prototype-toggle') toggle(); };
    // Capture: React Aria's fields stop some keys from bubbling.
    document.addEventListener('keydown', onKey, true);
    window.addEventListener('message', onMessage);
    return () => { document.removeEventListener('keydown', onKey, true); window.removeEventListener('message', onMessage); };
  }, [toggle]);

  // The Stage takes the whole window: the page behind it does not scroll.
  const staged = width !== 'full';
  useLayoutEffect(() => {
    document.documentElement.classList.toggle('is-prototype-staged', staged);
    return () => document.documentElement.classList.remove('is-prototype-staged');
  }, [staged]);

  return (
    <>
      {staged ? <PrototypeFrame type={type} width={width} onWidth={setWidth} /> : children}
      {open && (
        <PrototypePanel title={title} type={type} width={width} onWidth={setWidth} groups={groups} current={current}
          onScenario={(id) => { const item = groups.flatMap((g) => g.items).find((i) => i.id === id); if (!item) return;
            if (item.href) window.open(item.href, '_blank', 'noopener'); else onScenario(id); }}
          onClose={() => toggle(false)} />
      )}
    </>
  );
}

export function PrototypePanel({ title = 'Prototype', type = 'web', width, onWidth, groups, current, onScenario, onClose, navigation = true, search = true }) {
  const { contains } = useFilter({ sensitivity: 'base' });
  const [query, setQuery] = useState('');
  const widths = [...STOPS.map((w) => ({ id: String(w), label: String(w) })), ...(type === 'web' ? [{ id: 'full', label: 'Full' }] : [])];
  // The list scrolls in a region of its own, reachable by Tab so the keyboard can scroll it too (WCAG 2.1.1).
  const list = (
    <div className="pp-scroll" tabIndex={0} role="region" aria-label="Scenarios list">
    <ListBox aria-label="Scenarios" className="srn-listbox pp-list" selectionMode="none"
      onAction={(key) => onScenario(String(key))}
      renderEmptyState={() => <p className="srn-listbox-empty text-body-medium">No scenarios match. Try another search.</p>}>
      {groups.map((g) => (
        <ListBoxSection key={g.name} id={g.name} className="srn-listbox-section">
          <Header className="srn-listbox-header text-caption-small">{g.name}</Header>
          {g.items.map((it) => (
            <ListBoxItem key={it.id} id={it.id} textValue={`${it.label} ${g.name}`}
              aria-current={it.id === current ? 'page' : undefined}
              className={({ isFocused }) => cx('srn-listbox-item', 'pp-item', 'motion-feedback-hover', isFocused && 'is-focused', it.id === current && 'is-current')}>
              <span className="text-body-medium pp-item-label">{it.label}</span>
              {it.id === current && <span className="pp-item-end" aria-hidden="true"><Icon name="check" size={16} /></span>}
              {it.href && <span className="pp-item-end" aria-hidden="true"><Icon name="external-link" size={16} /></span>}
              {it.href && <span className="lh-visually-hidden"> (opens in a new tab)</span>}
            </ListBoxItem>
          ))}
        </ListBoxSection>
      ))}
    </ListBox>
    </div>
  );
  return (
    <AriaDialog aria-label="Prototype controls" className="pp-panel effect-elevation-overlay motion-enter-fade"
      onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } }}>
      <div className="pp-head">
        <h2 className="text-label-strong-small pp-title">{title}</h2>
        <Tooltip content={<>Close <span className="srn-tooltip-kbd">?</span></>} placement="start">
          <ButtonIcon size="xs" aria-label="Close" aria-keyshortcuts="?" onPress={onClose}><Icon name="close" size={16} /></ButtonIcon>
        </Tooltip>
      </div>
      <div className="pp-width">
        <SegmentedControl label="Width" size="s" className="pp-segmented" items={widths} value={String(width)}
          onChange={(v) => onWidth(v === 'full' ? 'full' : Number(v))} />
      </div>
      {navigation && (search ? (
        <Autocomplete filter={contains} inputValue={query} onInputChange={setQuery}>
          <div className="pp-search">
            <SearchField aria-label="Search scenarios" autoFocus className="pp-searchfield"
              onKeyDown={(e) => { if (isQuestion(e) && !query && !e.ctrlKey) { e.preventDefault(); onClose(); } }}>
              <Group className={({ isFocusVisible }) => cx('pp-search-group', isFocusVisible && 'effect-focus-neutral')}>
                <Input placeholder="Search scenarios" className="srn-input text-body-medium" />
              </Group>
            </SearchField>
          </div>
          {list}
        </Autocomplete>
      ) : list)}
    </AriaDialog>
  );
}

const SIZE = { mobile: [844], tablet: [1024], desktopXS: [768] };
const breakpointOf = (w) => (w >= 1024 ? 'desktopXS' : w >= 768 ? 'tablet' : 'mobile');

export function PrototypeFrame({ type, width, onWidth }) {
  const bp = breakpointOf(width);
  const height = SIZE[bp][0];
  const device = type === 'app' || bp === 'mobile'; // a device edge (Size/10) around the screen
  const edge = device ? 10 : 0;
  const outerW = width + 2 * edge; const outerH = height + 2 * edge;
  const [view, setView] = useState({ w: window.innerWidth, h: window.innerHeight });
  useEffect(() => { const on = () => setView({ w: window.innerWidth, h: window.innerHeight }); window.addEventListener('resize', on); return () => window.removeEventListener('resize', on); }, []);
  // Gap/16 from the window, room for the Grabbers (Gap/8 + Size/4 on each side); scaled down to fit, never up. The scale is
  // taken from the widest frame of this breakpoint height, so dragging changes the width without the frame jumping in size.
  const scale = Math.min(1, (view.w - 2 * (16 + 8 + 4 + 12)) / (MAX + 2 * edge), (view.h - 32) / outerH);
  const [src] = useState(() => { const p = new URLSearchParams(location.search); p.delete('w'); const q = p.toString(); return `${location.pathname}${q ? `?${q}` : ''}${location.hash}`; });
  const [drag, setDrag] = useState(null); // 'start' | 'end' while dragging
  // On a phone (the web at 390, the iPhone app): the keyboard comes up when a field in the page takes focus; the browser bar
  // goes down on the web, the app's own Tabs: Bar and HomeIndicator go under the keyboard on the iPhone.
  const phoneWeb = type === 'web' && bp === 'mobile';
  const phone = phoneWeb || (type === 'app' && bp === 'mobile');
  const iframeRef = useRef(null);
  const kb = useFrameKeyboard(iframeRef, phone);
  return (
    <div className="pp-stage">
      <div className="pp-holder" style={{ width: outerW * scale, height: outerH * scale }}>
        <div className={cx('pp-frame', `pp-frame--${type}`, `pp-frame--${bp}`, device && 'is-device', 'effect-elevation-overlay', drag && 'is-dragging')}
          style={{ width: outerW, height: outerH, transform: `scale(${scale})` }}>
          <div className={cx('pp-crop', phone && 'pp-crop--phone')}>
            {phoneWeb && <WebStatusBar />}
            <iframe ref={iframeRef} className="pp-iframe" title="Prototype" src={src} />
            {phone && kb && <DeviceKeyboard layout={kb.layout} dark={kb.dark} iframeRef={iframeRef} />}
            {phoneWeb && !kb && <BrowserBar />}
            {(phoneWeb || kb) && <span className={cx('pp-home-indicator', kb?.dark && 'is-on-dark')} aria-hidden="true" />}
          </div>
        </div>
        <Grabber side="start" width={width} scale={scale} onWidth={onWidth} dragging={drag === 'start'} onDrag={(on) => setDrag(on ? 'start' : null)} />
        <Grabber side="end" width={width} scale={scale} onWidth={onWidth} dragging={drag === 'end'} onDrag={(on) => setDrag(on ? 'end' : null)} />
      </div>
    </div>
  );
}

const nextStop = (w) => STOPS.find((s) => s > w) ?? STOPS[0];
const clamp = (w) => Math.max(MIN, Math.min(MAX, Math.round(w)));
const snap = (w) => { const s = STOPS.find((x) => Math.abs(x - w) <= 12); return s ?? w; };

function Grabber({ side, width, scale, onWidth, dragging, onDrag }) {
  const raw = useRef(width);
  const moved = useRef(false);
  const dir = side === 'start' ? -1 : 1;
  // The frame stays centred, so one edge moved by d changes the width by 2d (in frame pixels, so divided by the scale).
  const { moveProps } = useMove({
    onMoveStart(e) { if (e.pointerType === 'keyboard') return; raw.current = width; moved.current = false; onDrag(true); },
    onMove(e) {
      if (e.pointerType === 'keyboard') return;
      raw.current += (dir * 2 * e.deltaX) / scale;
      if (Math.abs(raw.current - width) > 2) moved.current = true;
      onWidth(snap(clamp(raw.current)));
    },
    onMoveEnd(e) { if (e.pointerType !== 'keyboard') onDrag(false); },
  });
  const { focusProps, isFocusVisible } = useFocusRing();
  const { hoverProps, isHovered } = useHover({});
  const onKeyDown = (e) => {
    const step = { ArrowLeft: -10, ArrowDown: -10, ArrowRight: 10, ArrowUp: 10 }[e.key];
    if (step) { e.preventDefault(); onWidth(clamp(width + step)); return; }
    if (e.key === 'Home') { e.preventDefault(); onWidth(MIN); return; }
    if (e.key === 'End') { e.preventDefault(); onWidth(MAX); return; }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onWidth(nextStop(width)); }
  };
  const shown = isHovered || dragging || isFocusVisible;
  return (
    <div {...mergeProps(moveProps, focusProps, hoverProps)} onKeyDown={onKeyDown}
      onClick={() => { if (!moved.current) onWidth(nextStop(width)); moved.current = false; }}
      role="slider" tabIndex={0} aria-label="Width" aria-orientation="horizontal"
      aria-valuemin={MIN} aria-valuemax={MAX} aria-valuenow={width} aria-valuetext={`${width} pixels`}
      className={cx('pp-grabber', `pp-grabber--${side}`, shown && 'is-shown', isFocusVisible && 'is-focus-visible')}>
      <span className="pp-grabber-bar" aria-hidden="true" />
      {dragging && <span className={cx('srn-tooltip', 'text-caption-small', 'effect-elevation-overlay-borderless', 'pp-grabber-tip', 'num')} aria-hidden="true">{width}</span>}
    </div>
  );
}

function WebStatusBar() {
  return (
    <div className="pp-status" aria-hidden="true">
      <span className="pp-status-time">9:41</span>
      <span className="pp-island" />
      <span className="pp-status-icons">
        <svg width="18" height="12" viewBox="0 0 18 12"><rect x="0" y="8" width="3" height="4" rx="1" /><rect x="5" y="5.5" width="3" height="6.5" rx="1" /><rect x="10" y="3" width="3" height="9" rx="1" /><rect x="15" y="0" width="3" height="12" rx="1" /></svg>
        <svg width="16" height="12" viewBox="0 0 16 12"><path d="M8 2.6c2.2 0 4.2.8 5.7 2.2l1.2-1.2A9.7 9.7 0 0 0 8 .9 9.7 9.7 0 0 0 1.1 3.6l1.2 1.2A8.1 8.1 0 0 1 8 2.6Zm0 3.3c1.3 0 2.5.5 3.4 1.3l1.2-1.2A6.6 6.6 0 0 0 8 4.2 6.6 6.6 0 0 0 3.4 6l1.2 1.2C5.5 6.4 6.7 5.9 8 5.9Zm0 3.2c.5 0 .9.2 1.2.5L8 10.8 6.8 9.6c.3-.3.7-.5 1.2-.5Z" /></svg>
        <svg width="27" height="13" viewBox="0 0 27 13"><rect x=".5" y=".5" width="23" height="12" rx="3.5" fill="none" stroke="currentColor" strokeOpacity=".4" /><rect x="2" y="2" width="20" height="9" rx="2" /><path d="M25 4.5v4c.8-.3 1.3-1.1 1.3-2s-.5-1.7-1.3-2Z" fillOpacity=".4" /></svg>
      </span>
    </div>
  );
}

// The phone browser's bar: decorative (the prototype's own navigation is inside it), under the page as Safari keeps it, so a
// page's own bottom bar (Send money's Review) sits above it and is never covered.
function BrowserBar() {
  return (
    <div className="pp-browserbar" aria-hidden="true">
      <span className="pp-browser-button"><Icon name="chevron-left" size={16} /></span>
      <span className="pp-browser-address text-body-medium"><Icon name="file" size={16} /><span>lighthouse.example</span><Icon name="refresh" size={16} /></span>
      <span className="pp-browser-button"><Icon name="copy" size={16} /></span>
    </div>
  );
}

// Scenario groups from a screen map (id → preset) and the [name, test] groups of its prototype map.
export function scenarioGroups(ids, groups, label) {
  return groups.map(([name, test]) => ({ name, items: ids.filter(test).map((id) => ({ id, label: label(id) })) })).filter((g) => g.items.length);
}

// Every Lighthouse prototype, for the panel's last section, Other prototypes; each opens in a new tab.
export const ALL_PROTOTYPES = [
  { id: 'app', label: 'Web app (2.0)', href: '/' },
  { id: 'v1', label: 'Web app 1.0', href: '/v1/' },
  { id: 'compliance', label: 'Compliance console', href: '/compliance/' },
  { id: 'support', label: 'Support console', href: '/support/' },
  { id: 'ios', label: 'iOS app', href: '/ios/' },
  { id: 'ios-2', label: 'iOS app 2.0', href: '/ios-2/' },
  { id: 'ios-3', label: 'iOS app, Cash look', href: '/ios-3/' },
  { id: 'ios-4', label: 'iOS app, Revolut look', href: '/ios-4/' },
  { id: 'ios-5', label: 'iOS app, Revolut colours', href: '/ios-5/' },
  { id: 'ios-6', label: 'iOS app, Wise look', href: '/ios-6/' },
  { id: 'ios-7', label: 'iOS, new app', href: '/ios-7/' },
  { id: 'ios-8', label: 'iOS, new app with chat payments', href: '/ios-8/' },
  { id: 'ios-9', label: 'iOS, new app with a mood', href: '/ios-9/' },
  { id: 'ios-12', label: 'iOS, new app with three tabs', href: '/ios-12/' },
  { id: 'ios-13', label: 'iOS, three tabs, simpler', href: '/ios-13/' },
  { id: 'ios-14', label: 'iOS for Gen Z', href: '/ios-14/' },
  { id: 'ios-15', label: 'iOS after Kevin Dukkon', href: '/ios-15/' },
  { id: 'desktop', label: 'Desktop app (after iOS 2.0)', href: '/desktop/' },
  { id: 'home-lab', label: 'Home lab', href: '/home-lab/' },
  { id: 'ios-lab', label: 'iOS lab', href: '/ios-lab/' },
];
export const otherPrototypes = (current) => ({
  name: 'Other prototypes',
  items: ALL_PROTOTYPES.filter((p) => p.id !== current).map((p) => ({ id: `proto-${p.id}`, label: p.label, href: p.href })),
});

// Opens a scenario: the same page with ?<param>=<id>, keeping the width and the mode.
export function openScenario(param, id, { hash = '' } = {}) {
  const p = new URLSearchParams(location.search);
  p.set(param, id);
  location.assign(`${location.pathname}?${p}${hash}`);
}
