import React, { useEffect, useState } from 'react';
import { cx } from './Button.jsx';

// The iPhone keyboard of the phone frame (the web at 390 and the iPhone app) (Serenity VirtualKeyboard, a copy of Apple's iOS 27 kit: operating-system chrome, never
// product UI). It comes up when a field in the prototype takes focus, the way the phone does: content=numberPad (with the
// decimal point) for a number field, letters for text, numbers after 123. The keys type into the focused field; return
// closes it, as Done. The frame shrinks the page above it, so the focused field and the page's bottom bar stay in view
// (VirtualKeyboard § Do: do not cover the focused field or the primary action).

const LETTERS = [['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'], ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'], ['z', 'x', 'c', 'v', 'b', 'n', 'm']];
const NUMBERS = [['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'], ['-', '/', ':', ';', '(', ')', '$', '&', '@', '"'], ['.', ',', '?', '!', '’']];
const PAD = [['1', ''], ['2', 'ABC'], ['3', 'DEF'], ['4', 'GHI'], ['5', 'JKL'], ['6', 'MNO'], ['7', 'PQRS'], ['8', 'TUV'], ['9', 'WXYZ']];

const isEditable = (el) => {
  if (!el || el.disabled || el.readOnly) return false;
  if (el.isContentEditable) return true;
  if (el.tagName === 'TEXTAREA') return true;
  if (el.tagName !== 'INPUT') return false;
  return ['text', 'search', 'email', 'url', 'tel', 'number', 'password', ''].includes((el.getAttribute('type') || '').toLowerCase());
};
const layoutOf = (el) => {
  const mode = (el.getAttribute('inputmode') || '').toLowerCase();
  const type = (el.getAttribute('type') || '').toLowerCase();
  return ['decimal', 'numeric', 'tel'].includes(mode) || ['number', 'tel'].includes(type) ? 'pad' : 'letters';
};
const isDark = (doc) => {
  const t = doc.documentElement.dataset.theme;
  return t === 'dark' || (t !== 'light' && doc.defaultView?.matchMedia('(prefers-color-scheme: dark)').matches);
};

// Follows focus inside the iframe (same origin): { layout, dark } while an editable field has focus, otherwise null.
export function useFrameKeyboard(iframeRef, enabled) {
  const [kb, setKb] = useState(null);
  useEffect(() => {
    if (!enabled) { setKb(null); return undefined; }
    const frame = iframeRef.current;
    let doc = null;
    const onIn = (e) => { if (isEditable(e.target)) setKb({ layout: layoutOf(e.target), dark: isDark(doc) }); };
    const onOut = () => setTimeout(() => { if (!doc || !isEditable(doc.activeElement) || !doc.hasFocus()) setKb(null); }, 0);
    const attach = () => {
      if (doc) { doc.removeEventListener('focusin', onIn); doc.removeEventListener('focusout', onOut); }
      try { doc = frame.contentDocument; } catch { doc = null; }
      if (!doc) return;
      doc.addEventListener('focusin', onIn);
      doc.addEventListener('focusout', onOut);
      if (isEditable(doc.activeElement) && doc.hasFocus()) onIn({ target: doc.activeElement });
    };
    attach();
    frame.addEventListener('load', attach);
    return () => { frame.removeEventListener('load', attach); if (doc) { doc.removeEventListener('focusin', onIn); doc.removeEventListener('focusout', onOut); } };
  }, [iframeRef, enabled]);
  // The page knows the keyboard is up (html[data-keyboard="open"]): the iPhone app hides its Tabs: Bar and HomeIndicator,
  // which the keyboard covers on a phone. Then keep the focused field in view once the page above it has shrunk.
  useEffect(() => {
    try { const root = iframeRef.current?.contentDocument?.documentElement; if (root) { if (kb) root.dataset.keyboard = 'open'; else delete root.dataset.keyboard; } } catch { /* cross-origin */ }
    if (!kb) return;
    const id = requestAnimationFrame(() => { try { iframeRef.current.contentDocument.activeElement?.scrollIntoView({ block: 'nearest' }); } catch { /* cross-origin */ } });
    return () => cancelAnimationFrame(id);
  }, [kb, iframeRef]);
  return kb;
}

const Glyph = {
  shift: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4 3.5 13H8v6h8v-6h4.5L12 4Z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /></svg>,
  shiftOn: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4 3.5 13H8v6h8v-6h4.5L12 4Z" fill="currentColor" /></svg>,
  delete: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5H20a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H8.5L2.5 12l6-7Z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /><path d="m11 9 6 6m0-6-6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>,
  emoji: <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.6" /><circle cx="9" cy="10" r="1.2" fill="currentColor" /><circle cx="15" cy="10" r="1.2" fill="currentColor" /><path d="M8 14.5c1 1.5 2.4 2.2 4 2.2s3-.7 4-2.2" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>,
  mic: <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>,
};

export function DeviceKeyboard({ layout, dark, iframeRef }) {
  const [shift, setShift] = useState(false);
  const [mode, setMode] = useState('letters'); // letters | numbers, for the letters layout
  useEffect(() => { setMode('letters'); setShift(false); }, [layout]);
  const doc = () => { try { return iframeRef.current.contentDocument; } catch { return null; } };
  const keep = (e) => e.preventDefault(); // never take focus from the field in the page
  const type = (ch) => { const d = doc(); if (!d) return; d.execCommand('insertText', false, ch); if (shift) setShift(false); };
  const del = () => { const d = doc(); if (d) d.execCommand('delete'); };
  const done = () => { const d = doc(); d?.activeElement?.blur(); };
  const Key = ({ k, label, className, onPress, children, wide }) => (
    <button type="button" tabIndex={-1} className={cx('pp-key', className, wide && 'pp-key--wide')} onPointerDown={keep} onMouseDown={keep}
      onClick={onPress || (() => type(k))} aria-label={label || k}>{children ?? k}</button>
  );
  const rows = mode === 'numbers' ? NUMBERS : LETTERS.map((r) => r.map((c) => (shift ? c.toUpperCase() : c)));
  return (
    <div className={cx('pp-keyboard', layout === 'pad' ? 'pp-keyboard--pad' : 'pp-keyboard--letters', dark && 'is-dark')} aria-hidden="true">
      {layout === 'pad' ? (
        <div className="pp-pad">
          {PAD.map(([n, l]) => <Key key={n} k={n} className="pp-key--pad"><span className="pp-pad-n">{n}</span>{l && <span className="pp-pad-l">{l}</span>}</Key>)}
          <Key k="." className="pp-key--pad pp-key--flat" />
          <Key k="0" className="pp-key--pad"><span className="pp-pad-n">0</span></Key>
          <Key label="delete" className="pp-key--pad pp-key--flat" onPress={del}>{Glyph.delete}</Key>
        </div>
      ) : (
        <>
          <div className="pp-suggest"><span>I</span><span>The</span><span>I’m</span></div>
          <div className="pp-row">{rows[0].map((c) => <Key key={c} k={c} />)}</div>
          <div className="pp-row pp-row--inset">{rows[1].map((c) => <Key key={c} k={c} />)}</div>
          <div className="pp-row">
            {mode === 'letters'
              ? <Key label="shift" className="pp-key--fn" onPress={() => setShift((s) => !s)}>{shift ? Glyph.shiftOn : Glyph.shift}</Key>
              : <Key label="symbols" className="pp-key--fn" onPress={() => {}}>#+=</Key>}
            <span className="pp-row-mid">{rows[2].map((c) => <Key key={c} k={c} />)}</span>
            <Key label="delete" className="pp-key--fn" onPress={del}>{Glyph.delete}</Key>
          </div>
          <div className="pp-row">
            <Key label={mode === 'letters' ? 'numbers' : 'letters'} className="pp-key--fn pp-key--mode" onPress={() => setMode((m) => (m === 'letters' ? 'numbers' : 'letters'))}>{mode === 'letters' ? '123' : 'ABC'}</Key>
            <Key k=" " label="space" className="pp-key--space">space</Key>
            <Key label="return" className="pp-key--fn pp-key--mode" onPress={done}>return</Key>
          </div>
          <div className="pp-kb-extra"><span>{Glyph.emoji}</span><span>{Glyph.mic}</span></div>
        </>
      )}
    </div>
  );
}
