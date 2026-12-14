import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ButtonIcon } from './Button.jsx';
import { Icon } from '../icons.jsx';

const go = (h) => { location.hash = h; };

// The docked panel of the web shell (Sheet § Docked panel), shared by Transactions and Payments (Dec 11, 2026) so they open
// as Cards and Tasks do: from 1024 the item slides in beside the list in the second Pane (#lh-aside), never a dialog: no
// ModalOverlay, focus is not trapped and Esc does not close it; its X and ⌘. (Ctrl+. on Windows and Linux) do. Another row
// swaps what it shows. Focus moves to its title when an item opens. The list marks the open row (Table currentKey).
export function DockedAside({ id, title, titleId, onClose, footer, tools, children }) {
  const [slot, setSlot] = useState(null);
  useEffect(() => { setSlot(document.getElementById('lh-aside')); }, []);
  const head = useRef(null);
  useEffect(() => {
    if (!id) return undefined;
    const r = setTimeout(() => head.current?.focus({ preventScroll: true }), 60);
    const onKey = (e) => { if ((e.metaKey || e.ctrlKey) && e.key === '.') { e.preventDefault(); onClose(); } };
    document.addEventListener('keydown', onKey);
    return () => { clearTimeout(r); document.removeEventListener('keydown', onKey); };
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!slot || !id) return null;
  return createPortal(
    <aside key={id} className="lh-aside motion-expand-morph" aria-labelledby={titleId}>
      <div className="srn-dialog-head">
        <div className="srn-dialog-titles">
          <h2 id={titleId} ref={head} tabIndex={-1} className="text-subtitle-small srn-dialog-title lh-flush">{title}</h2>
        </div>
        {/* tools: icon actions before Close (Invoices, Dec 14, 2026, after Mercury: previous, next, full page, More). */}
        {tools ? <div className="lh-aside-tools">{tools}<ButtonIcon size="s" isSquare={false} aria-label="Close" onPress={onClose}><Icon name="close" size={20} /></ButtonIcon></div>
          : <ButtonIcon size="s" isSquare={false} aria-label="Close" onPress={onClose}><Icon name="close" size={20} /></ButtonIcon>}
      </div>
      <div className="srn-dialog-body">{children}</div>
      {footer && <div className="srn-dialog-foot">{footer}</div>}
    </aside>,
    slot,
  );
}

// Opening and closing the panel morph the two Panes (Expand/Morph, View Transitions API), as on Cards and Tasks. The
// transition waits until the list marks the new row open (data-open-item), at most 300 ms. Reduced motion: no transition.
export function navAside(h) {
  if (location.hash === h) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced || !('startViewTransition' in document)) { go(h); return; }
  const want = h.split('/')[2] || '';
  const shown = () => (document.querySelector('[data-open-item]')?.dataset.openItem ?? '') === want;
  const vt = document.startViewTransition(() => new Promise((resolve) => {
    go(h);
    const t0 = performance.now();
    const check = () => (shown() || performance.now() - t0 > 300 ? resolve() : setTimeout(check, 8));
    setTimeout(check, 0);
  }));
  vt.ready.catch(() => {});
}

// The list beside the docked panel, wrapped so opening another row does not render the list again (Transactions has 58
// rows: rendering them on every hash change cost two long tasks and the first frames of the slide). The wrapper marks the
// open row for navAside (data-open-item) and paints it Fill/Selected/Default, as Table currentKey does, with one rule.
export function OpenRow({ id, children }) {
  return (
    <div className="lh-open-row" data-open-item={id || ''}>
      {id && <style>{`.lh-open-row .srn-table-row[data-key="${String(id).replace(/[^\w-]/g, '')}"] { background: var(--color-fill-selected-default); }`}</style>}
      {children}
    </div>
  );
}
