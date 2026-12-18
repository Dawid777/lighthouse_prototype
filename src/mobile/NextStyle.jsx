import React, { useEffect, useState } from 'react';
import { Button as AriaButton } from 'react-aria-components';
import { cx } from '../serenity/Button.jsx';
import { fmt } from '../format.js';
import { focusRing } from './kit.jsx';
import { PEOPLE } from './Money.jsx';

// Three steps of "more character" for the new iOS app, each on top of the one before (Dec 17, 2026).
//   1  Still black and white: a display typeface for numbers and titles, the balance counts up, a sheen on the card,
//      a new bubble pops, Dark first with a true black.
//   2  Yours: emoji for people and accounts, an accent colour the owner picks, reactions and quick amounts in a chat.
//   3  A mood: an aurora behind the balance on Home, a little glass (Home cards, the tab bar, sheets), a soft gradient behind the result, glossy shapes in empty states, looser words.
// These leave Serenity on purpose (a typeface, colours and gradients that are not tokens), so they are explorations.

// Only the third step became a prototype, at its own address (/ios-9/). /ios-8/ stays as it was (level 0).
// /ios-13/ (Dec 18, 2026): the three-tab app taken one step further (see NextChat.jsx), with the mood of /ios-9/ on it.
// VITE_LEAN=1 builds it for a host that does not keep the address (a copy published as one page).
// /ios-14/ (Dec 18, 2026): the same three tabs drawn again with the Figma page "👷 Design: iOS app for Gen Z": Serenity type,
// photos for people and the buildings icon for businesses (never initials or emoji), the black main button, one search for
// everything. The aurora and the glass stay, in fixed colours, as the one thing that is not in Figma (Serenity has no token for it).
// /ios-15/ (Dec 18, 2026): the app designed again from zero after Kevin Dukkon's work (Duk.jsx, duk.css). It keeps the
// photos, icons and words of /ios-14/ and has no mood: no aurora, no glass, no display typeface.
export const duk = import.meta.env.VITE_DUK === '1' || /\/ios-15(\/|$)/.test(location.pathname);
export const fresh = duk || import.meta.env.VITE_FRESH === '1' || /\/ios-14(\/|$)/.test(location.pathname);
export const lean = fresh || import.meta.env.VITE_LEAN === '1' || /\/ios-13(\/|$)/.test(location.pathname);
export const level = duk ? 0 : lean || /\/ios-9(\/|$)/.test(location.pathname) ? 3 : 0;
/** Looser words at step 3, never on an error or a confirmation. */
export const say = (plain, loose) => (level >= 3 && !fresh ? loose : plain);

const EMOJI = { 'Kristin Watson': '🦊', 'Alan Rutledge': '🎸', 'Sam Park': '🌵', 'Mei Lin Tan': '🍜', 'Priya Nair': '🪩', operating: '💼', reserve: '🏝️' };
export const emojiOf = (key) => (level >= 2 && !fresh ? EMOJI[key] : undefined);
/** People added in this visit (NextChat.jsx keeps them here, so the avatar knows a person from a shop). */
export const newPeople = new Set();
/** In /ios-14/ a person is a photo. */
export const photoOf = (name) => (fresh ? PEOPLE.find((x) => x.full === name)?.photo : undefined);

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
  if (level < 2) return 'mono';
  if (fresh) { // the main button stays Serenity's; only the lights behind the balance take colour
    const root = document.documentElement; root.style.setProperty('--g-accent', '#6d4aff'); root.style.setProperty('--g-accent2', '#ff7ac6'); root.style.setProperty('--g-accent3', '#4f8bff');
    return 'mono';
  }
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
  if (level < 2 || fresh) return null;
  const pick = (id) => { try { localStorage.setItem('lh-accent', id); } catch { /* a private window keeps it for this visit */ } setAt(applyAccent(id)); };
  return (
    <div className="g-accents" role="group" aria-label="Your colour">
      {ACCENTS.map(([id, name, colour]) => <AriaButton key={id} aria-label={name} aria-pressed={at === id} onPress={() => pick(id)} className={(s) => cx('g-accent', at === id && 'is-on', focusRing(s))}><span style={colour ? { background: colour } : undefined} /></AriaButton>)}
    </div>
  );
}

/** Behind the balance on Home: three soft lights in the owner's colours that drift slowly (an aurora). Still with reduced motion. */
export function Aurora() {
  if (level < 3) return null;
  return <div className="g-aurora" aria-hidden="true"><span /><span /><span /></div>;
}

const REACTS = new Map();
/** Under a bubble at step 2: one reaction. */
export function Reaction({ id, out }) {
  const [open, setOpen] = useState(false);
  const [, bump] = useState(0);
  if (level < 2 || fresh) return null;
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
  if (level < 2 && !duk) return null;
  return <div className="n-amount-row" role="group" aria-label="Quick amounts">{['20', '50', '100'].map((v) => <AriaButton key={v} onPress={() => onPick(v)} className={(s) => cx('n-chip text-label-medium', focusRing(s))}>{v}</AriaButton>)}</div>;
}
