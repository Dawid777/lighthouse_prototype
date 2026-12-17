import React, { useEffect, useState } from 'react';
import { Button as AriaButton } from 'react-aria-components';
import { cx } from '../serenity/Button.jsx';
import { fmt } from '../format.js';
import { focusRing } from './kit.jsx';

// Three steps of "more character" for the new iOS app, each on top of the one before (Dec 17, 2026).
//   1  Still black and white: a display typeface for numbers and titles, the balance counts up, a sheen on the card,
//      a new bubble pops, Dark first with a true black.
//   2  Yours: emoji for people and accounts, an accent colour the owner picks, reactions and quick amounts in a chat.
//   3  A mood: an aurora behind the balance on Home, a little glass (Home cards, the tab bar, sheets), a soft gradient behind the result, glossy shapes in empty states, looser words.
// These leave Serenity on purpose (a typeface, colours and gradients that are not tokens), so they are explorations.

// Only the third step became a prototype, at its own address (/ios-9/). /ios-8/ stays as it was (level 0).
// Two more takes of that app, each after another product (Dec 17, 2026): /ios-10/ after Cash App, /ios-11/ after Ugly Cash.
// They keep what step 3 added in behaviour (emoji, reactions, quick amounts, the balance counting up, looser words) and
// bring their own look and their own navigation (Skin.jsx, cashapp.css, ugly.css).
export const skin = /\/ios-10(\/|$)/.test(location.pathname) ? 'cash' : /\/ios-11(\/|$)/.test(location.pathname) ? 'ugly' : null;
export const level = skin || /\/ios-9(\/|$)/.test(location.pathname) ? 3 : 0;
/** A section that was a tab in /ios-8/ and is a page with Back in a skin with fewer tabs. */
export const folded = (id) => (skin === 'cash' ? ['cards', 'pay', 'paper'] : skin === 'ugly' ? ['cards', 'pay', 'paper'] : []).includes(id);
/** Looser words at step 3, never on an error or a confirmation. */
export const say = (plain, loose) => (level >= 3 ? loose : plain);

const EMOJI = { 'Kristin Watson': '🦊', 'Alan Rutledge': '🎸', 'Sam Park': '🌵', 'Mei Lin Tan': '🍜', 'Priya Nair': '🪩', operating: '💼', reserve: '🏝️' };
export const emojiOf = (key) => (level >= 2 ? EMOJI[key] : undefined);

/** The balance counts up to its value when the screen opens. Still at once with reduced motion. */
export function CountUp({ value, className }) {
  const still = level < 1 || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [shown, setShown] = useState(still ? value : 0);
  useEffect(() => {
    if (still) { setShown(value); return undefined; }
    const from = shown; const t0 = performance.now(); let raf;
    const tick = (t) => { const k = Math.min(1, (t - t0) / 700); const e = 1 - (1 - k) ** 3; setShown(from + (value - from) * e); if (k < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  const [whole, cents] = fmt(shown).split('.');
  return <span className={cx('m-money num', className)} aria-label={fmt(value)}>{whole}<span className="m-money-cents">.{cents}</span></span>;
}

const ACCENTS = [['mono', 'Black and white'], ['violet', 'Violet', '#6d4aff', '#ffffff', '#ff7ac6', '#4f8bff'], ['lime', 'Lime', '#b8f400', '#1a1a1a', '#3ddc97', '#3dc8dc'], ['coral', 'Coral', '#ff6a55', '#1a1a1a', '#ffb347', '#ff5fa2'], ['blue', 'Blue', '#2f6bff', '#ffffff', '#35d0ff', '#7a5cff']];
const read = () => { try { return localStorage.getItem('lh-accent'); } catch { return null; } };
export function applyAccent(id = read() || 'violet') {
  if (level < 2 || skin) return 'mono'; // a skin has its own colour
  const [, , colour, on, second, third] = ACCENTS.find(([x]) => x === id) || ACCENTS[1];
  const root = document.documentElement;
  const tokens = ['--color-fill-inverse-default', '--color-fill-inverse-hover', '--color-fill-inverse-pressed'];
  if (!colour) { [...tokens, '--color-text-oninverse-default', '--color-icon-oninverse-default', '--g-accent', '--g-accent2', '--g-accent3'].forEach((t) => root.style.removeProperty(t)); return id; }
  tokens.forEach((t) => root.style.setProperty(t, colour));
  root.style.setProperty('--color-text-oninverse-default', on); root.style.setProperty('--color-icon-oninverse-default', on);
  root.style.setProperty('--g-accent', colour); root.style.setProperty('--g-accent2', second); root.style.setProperty('--g-accent3', third);
  return id;
}

/** In the profile at step 2: the owner's colour for the main button, sent bubbles and the chosen tab. */
export function AccentPicker() {
  const [at, setAt] = useState(read() || 'violet');
  if (level < 2 || skin) return null;
  const pick = (id) => { try { localStorage.setItem('lh-accent', id); } catch { /* a private window keeps it for this visit */ } setAt(applyAccent(id)); };
  return (
    <div className="g-accents" role="group" aria-label="Your colour">
      {ACCENTS.map(([id, name, colour]) => <AriaButton key={id} aria-label={name} aria-pressed={at === id} onPress={() => pick(id)} className={(s) => cx('g-accent', at === id && 'is-on', focusRing(s))}><span style={colour ? { background: colour } : undefined} /></AriaButton>)}
    </div>
  );
}

/** Behind the balance on Home: three soft lights in the owner's colours that drift slowly (an aurora). Still with reduced motion. */
export function Aurora() {
  if (level < 3 || skin) return null;
  return <div className="g-aurora" aria-hidden="true"><span /><span /><span /></div>;
}

const REACTS = new Map();
/** Under a bubble at step 2: one reaction. */
export function Reaction({ id, out }) {
  const [open, setOpen] = useState(false);
  const [, bump] = useState(0);
  if (level < 2) return null;
  const mine = REACTS.get(id);
  const set = (e) => { if (e) REACTS.set(id, e); else REACTS.delete(id); setOpen(false); bump((n) => n + 1); };
  return (
    <div className={cx('g-react', out && 'is-out')}>
      {open ? ['❤️', '🙏', '😂', '🔥'].map((e) => <AriaButton key={e} aria-label={`React ${e}`} onPress={() => set(e)} className={(s) => cx('g-react-btn', focusRing(s))}>{e}</AriaButton>)
        : <AriaButton aria-label={mine ? `Your reaction ${mine}. Remove` : 'React'} onPress={() => (mine ? set(null) : setOpen(true))} className={(s) => cx('g-react-btn', mine && 'is-set', focusRing(s))}>{mine || <span aria-hidden="true">＋</span>}</AriaButton>}
    </div>
  );
}

/** Above the keypad at step 2: the amounts people send most. */
export function QuickAmounts({ onPick }) {
  if (level < 2) return null;
  return <div className="n-amount-row" role="group" aria-label="Quick amounts">{['20', '50', '100'].map((v) => <AriaButton key={v} onPress={() => onPick(v)} className={(s) => cx('n-chip text-label-medium', focusRing(s))}>{v}</AriaButton>)}</div>;
}

/** Behind the first screens of the Ugly Cash take: stickers thrown on a sky, as on a skate deck. Decoration only. */
export function Decor() {
  if (skin !== 'ugly') return null;
  return (
    <div className="u-decor" aria-hidden="true">
      <span className="u-sticker is-pink u-d1">1% cashback</span><span className="u-sticker is-yellow u-d2">look! no fees</span><span className="u-sticker is-blue u-d3">usdc</span>
      <span className="u-sticker is-orange u-d4">send it</span><span className="u-sticker is-black u-d5">get paid</span><span className="u-sticker is-pink u-d6">spend it</span>
    </div>
  );
}
