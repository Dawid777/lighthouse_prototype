import React, { createContext, useContext, useEffect, useRef } from 'react';
import {
  Button as AriaButton, Link as AriaLink, ModalOverlay, Modal, Dialog, Heading,
  ToggleButtonGroup, ToggleButton, SearchField, Input,
} from 'react-aria-components';
import { cx } from '../serenity/Button.jsx';
import { Badge } from '../serenity/Content.jsx';
import { CardThumb } from '../serenity/Data.jsx';
import { Icon } from '../icons.jsx';
import { fmt } from '../format.js';

// The parts of the Lighthouse iOS app, version 2 (Dec 16, 2026): one small kit for a phone, on the Serenity tokens, text styles
// and motion patterns. Buttons, fields, badges, the payment card and the toasts are the Serenity components of src/serenity;
// what is here is the iPhone side: the screen with its bar, list rows, bottom sheets, full-screen flows and the keypad.

export const AppCtx = createContext(null);
export const useApp = () => useContext(AppCtx);

export const focusRing = ({ isFocusVisible }) => (isFocusVisible ? 'effect-focus-neutral' : '');
const cls = (...names) => (state) => cx(...names, focusRing(state));

/** A round icon button, 44 by 44 (SR-081). `label` is its accessible name. */
export function IconBtn({ icon, label, onPress, badge, tone, size = 20, className, ...props }) {
  return (
    <AriaButton {...props} aria-label={label} onPress={onPress} className={cls('m-iconbtn', 'motion-feedback-press', tone && `is-${tone}`, className)}>
      <Icon name={icon} size={size} />
      {(icon === 'plus' || icon === 'upload') && <span className="m-iconbtn-text text-label-medium">{label}</span>}
      {badge ? <span className="m-iconbtn-dot" aria-hidden="true" /> : null}
    </AriaButton>
  );
}

/** The leading circle of a row: a photo, a card thumbnail or an icon on a soft plate. */
export function Circle({ icon, photo, card, tone, size = 'm' }) {
  if (photo) return <img className={cx('m-circle', `m-circle--${size}`)} src={photo} alt="" />;
  return (
    <span className={cx('m-circle', `m-circle--${size}`, tone && `is-${tone}`)} aria-hidden="true">
      {card ? <CardThumb design={card.design} frozen={card.frozen} /> : <Icon name={icon} size={size === 'l' ? 24 : 20} />}
    </span>
  );
}

/** A list row: leading, title and one secondary line (ends in an ellipsis, SR-082), a value with a note under it. */
export function Row({ leading, title, sub, value, note, noteTone, valueTone, chevron, onPress, href, badge, isNew }) {
  const body = (
    <>
      {leading}
      <span className="m-row-text">
        <span className="m-row-title text-body-strong-medium">{title}{badge}</span>
        {sub && <span className="m-row-sub text-body-small">{sub}</span>}
      </span>
      {(value != null || note) && (
        <span className="m-row-end">
          {value != null && <span className={cx('m-row-value text-body-strong-medium num', valueTone && `is-${valueTone}`)}>{value}</span>}
          {note && <span className={cx('m-row-note text-body-small', noteTone && `is-${noteTone}`)}>{note}</span>}
        </span>
      )}
      {chevron && <span className="m-row-chevron" aria-hidden="true"><Icon name="chevron-right" size={20} /></span>}
    </>
  );
  const names = ['m-row', 'motion-feedback-press', isNew && 'is-new'];
  if (href) return <li className="m-row-item"><AriaLink href={href} className={cls(...names)}>{body}</AriaLink></li>;
  if (onPress) return <li className="m-row-item"><AriaButton onPress={onPress} className={cls(...names)}>{body}</AriaButton></li>;
  return <li className="m-row-item"><div className="m-row">{body}</div></li>;
}

/** A group of rows under a heading, with one optional link at the end of the heading. */
export function Group({ title, link, onLink, href, children, plain, id, className }) {
  return (
    <section className={cx('m-group', className)} aria-labelledby={title && id ? id : undefined} aria-label={title && !id ? title : undefined}>
      {title && (
        <div className="m-group-head">
          <h2 id={id} className="text-subtitle-xsmall">{title}</h2>
          {link && (href
            ? <AriaLink href={href} className={cls('m-link text-body-strong-medium')}>{link}</AriaLink>
            : <AriaButton onPress={onLink} className={cls('m-link text-body-strong-medium')}>{link}</AriaButton>)}
        </div>
      )}
      {plain ? children : <ul className="m-list">{children}</ul>}
    </section>
  );
}

/** A quick action: a round button with its name under it (Home, the card). */
export function Quick({ icon, label, onPress, primary, isDisabled }) {
  return (
    <AriaButton onPress={onPress} isDisabled={isDisabled} className={cls('m-quick', 'motion-feedback-press')}>
      <span className={cx('m-quick-plate', primary && 'is-primary')} aria-hidden="true"><Icon name={icon} size={24} /></span>
      <span className="text-label-small">{label}</span>
    </AriaButton>
  );
}

/** Filter chips: one choice at a time, scroll sideways when they do not fit. */
export function Chips({ label, items, value, onChange }) {
  return (
    <ToggleButtonGroup aria-label={label} selectionMode="single" disallowEmptySelection selectedKeys={[value]} onSelectionChange={(k) => onChange([...k][0])} className="m-chips">
      {items.map((it) => (
        <ToggleButton key={it.id} id={it.id} className={(s) => cx('m-chip text-label-medium motion-feedback-press', s.isSelected && 'is-selected', focusRing(s))}>
          {it.label}{it.count != null && <span className="m-chip-count num">{it.count}</span>}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}

/** A search field for a list. */
export function Search({ label, value, onChange, placeholder }) {
  return (
    <SearchField aria-label={label} value={value} onChange={onChange} className="m-search">
      <Icon name="search" size={20} />
      <Input placeholder={placeholder || label} className="text-body-large" />
      {value && <AriaButton aria-label="Clear search" className={cls('m-search-clear')}><Icon name="close" size={16} /></AriaButton>}
    </SearchField>
  );
}

/** Money: the whole part in the text style of its place, the cents smaller and quieter. */
export function Money({ value, sign, className }) {
  const [whole, cents] = fmt(value).split('.');
  const prefix = sign ? (value < 0 ? '−' : '+') : value < 0 ? '−' : '';
  return <span className={cx('m-money num', className)}>{prefix}{whole}<span className="m-money-cents">.{cents}</span></span>;
}

/** A status word, shown only when the status is not the usual one. */
const STATUS_TONE = { Pending: 'amber', Processing: 'amber', Failed: 'red', Declined: 'red', Overdue: 'red', 'Receipt missing': 'amber', Paid: 'green', Completed: 'green', Frozen: 'azure', Draft: 'neutral', Unpaid: 'azure' };
export const toneOf = (status) => STATUS_TONE[status] || 'neutral';
export function Status({ children, tone }) { return <Badge tone={tone || toneOf(children)} size="s">{children}</Badge>; }

/** Rows of a label and its value, for the details of a payment, a bill or an invoice. */
export function Facts({ items }) {
  return (
    <dl className="m-facts">
      {items.filter(Boolean).map(([term, value]) => (
        <div className="m-fact" key={term}><dt className="text-body-medium">{term}</dt><dd className="text-body-strong-medium num">{value}</dd></div>
      ))}
    </dl>
  );
}

/** The screen: the bar (Back, a small title, at most two actions), the large title and the content. */
export function Screen({ title, sub, back, actions, children, footer, largeTitle = true, lead, className }) {
  const app = useApp();
  return (
    <div className={cx('m-screen', largeTitle && 'is-large', className)}>
      <header className="m-bar">
        <div className="m-bar-side">{back !== undefined && back !== false && !(app.desktopTop && back === true) && <IconBtn icon="chevron-left" label="Back" onPress={typeof back === 'function' ? back : app.back} className="m-bar-back" />}{lead}</div>
        {!largeTitle && <h1 className="m-bar-title text-body-strong-medium">{title}</h1>}
        <div className="m-bar-side m-bar-actions">{actions}</div>
      </header>
      <div className="m-scroll" id="main" tabIndex={0} role="region" aria-label={typeof title === 'string' ? title : 'Content'}>
        {largeTitle && title && (
          <div className="m-title">
            <h1 className="text-subtitle-large">{title}</h1>
            {sub && <p className="text-body-medium m-secondary">{sub}</p>}
          </div>
        )}
        {children}
      </div>
      {footer && <div className="m-footer">{footer}</div>}
    </div>
  );
}

/** A bottom sheet (SR-089): a short task or the details of one thing. Dismissed by the X, the scrim or Escape. */
/** Options an entry turns on. swipe: a sheet can be pulled down by its top to close it (/ios-13/). */
export const kit = { swipe: false };

export function Sheet({ isOpen, onClose, title, children, footer, tall }) {
  // Pulling the top of the sheet down moves it with the finger; past a third of a hand's width, or with a flick, it closes.
  // It moves by `translate`, which adds to the transform of the enter and exit animations instead of fighting them.
  const pull = useRef(null);
  const down = (e) => { if (!kit.swipe || e.target.closest('button')) return; pull.current = { y: e.clientY, t: performance.now(), dy: 0, el: e.currentTarget.closest('.m-sheet') }; e.currentTarget.setPointerCapture?.(e.pointerId); pull.current.el.classList.remove('is-settling'); };
  const move = (e) => { const d = pull.current; if (!d) return; d.dy = Math.max(0, e.clientY - d.y); d.el.style.translate = `0 ${d.dy}px`; };
  const up = () => { const d = pull.current; pull.current = null; if (!d) return; const flick = d.dy / Math.max(1, performance.now() - d.t) > 0.6; if (d.dy > 96 || (flick && d.dy > 24)) onClose(); else { d.el.classList.add('is-settling'); d.el.style.translate = ''; } };
  return (
    <ModalOverlay isOpen={isOpen} onOpenChange={(o) => !o && onClose()} isDismissable className="m-scrim motion-enter-scrim motion-exit-fade">
      <Modal className={cx('m-sheet motion-enter-sheet motion-exit-sheet', tall && 'is-tall')}>
        <Dialog className="m-sheet-dialog">
          <div className="m-sheet-pull" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
            <span className="m-sheet-grabber" aria-hidden="true" />
            <div className="m-sheet-head">
              <Heading slot="title" className="text-body-strong-large">{title}</Heading>
              <IconBtn icon="close" label="Close" onPress={onClose} className="is-plate" />
            </div>
          </div>
          <div className="m-sheet-body" tabIndex={0}>{children}</div>
          {footer && <div className="m-sheet-foot">{footer}</div>}
        </Dialog>
      </Modal>
    </ModalOverlay>
  );
}

/** A full-screen flow: its steps share one bar (Close on the first step, Back after it) and one footer. */
export function Flow({ isOpen, onClose, onBack, title, children, footer, step, dir, ink }) {
  const app = useApp();
  return (
    <ModalOverlay isOpen={isOpen} onOpenChange={(o) => !o && onClose()} className="m-flow-overlay">
      <Modal className="m-flow motion-enter-sheet motion-exit-sheet" data-motion-size="l" data-theme={ink && app?.cash ? 'dark' : undefined}>
        <Dialog className="m-flow-dialog" aria-label={title}>
          <header className="m-bar">
            <div className="m-bar-side">{onBack ? <IconBtn icon="chevron-left" label="Back" onPress={onBack} /> : <IconBtn icon="close" label="Close" onPress={onClose} />}</div>
            <Heading slot="title" className="m-bar-title text-body-strong-medium">{title}</Heading>
            <div className="m-bar-side" />
          </header>
          <div key={step} tabIndex={0} className="m-flow-body motion-navigate-axis" data-motion-direction={dir === 'back' ? 'back' : undefined}>{children}</div>
          {footer && <div className="m-footer">{footer}</div>}
        </Dialog>
      </Modal>
    </ModalOverlay>
  );
}

/** The amount keypad of the money flows: digits, a decimal point and delete. The amount is text, at most two decimals. */
export function Keypad({ value, onChange }) {
  const press = (k) => {
    if (k === 'del') return onChange(value.slice(0, -1));
    if (k === '.') return value.includes('.') ? null : onChange((value || '0') + '.');
    const [w, d] = value.split('.');
    if (d !== undefined ? d.length >= 2 : w.replace(/^0+/, '').length >= 7) return null;
    return onChange(value === '0' ? k : value + k);
  };
  // On a computer the keys of the keyboard type the amount too.
  const latest = useRef(press); latest.current = press;
  useEffect(() => {
    const on = (e) => {
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key === 'Backspace' ? 'del' : e.key === ',' ? '.' : e.key;
      if (/^[0-9.]$/.test(k) || k === 'del') { e.preventDefault(); latest.current(k); }
    };
    document.addEventListener('keydown', on);
    return () => document.removeEventListener('keydown', on);
  }, []);
  return (
    <div className="m-keypad" role="group" aria-label="Amount keypad">
      {['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'del'].map((k) => (
        <AriaButton key={k} aria-label={k === 'del' ? 'Delete' : k === '.' ? 'Decimal point' : k} onPress={() => press(k)} className={cls('m-key text-subtitle-medium num motion-feedback-press')}>
          {k === 'del' ? <Icon name="chevron-left" size={24} /> : k}
        </AriaButton>
      ))}
    </div>
  );
}
export const amountOf = (text) => (text && text !== '.' ? parseFloat(text) : 0);
/** The amount as it is typed: 1,250.5 keeps what the person entered. */
export function Typed({ text, code = 'USDC', isInvalid }) {
  const [w, d] = (text || '0').split('.');
  const whole = Number(w || 0).toLocaleString('en-US');
  return (
    <p className={cx('m-typed num', isInvalid && 'is-invalid', (text || '').length > 7 && 'is-long')} aria-live="polite">
      <span className="text-display-small">{whole}{d !== undefined && `.${d}`}</span>
      <span className="text-body-large m-secondary">{code}</span>
    </p>
  );
}

/** A placeholder line while a screen loads (Loop/Shimmer). */
export function Skeleton({ rows = 4 }) {
  return (
    <div className="m-skeleton motion-loop-shimmer" role="status" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <div className="m-skeleton-row" key={i}><span data-motion-part="skeleton" className="m-skeleton-dot" /><span className="m-skeleton-lines"><span data-motion-part="skeleton" /><span data-motion-part="skeleton" /></span></div>
      ))}
    </div>
  );
}

/** One selectable option in a sheet or a step: a row with a check when it is the choice. */
export function Option({ leading, title, sub, isSelected, onPress }) {
  return (
    <li className="m-row-item">
      <AriaButton onPress={onPress} aria-pressed={isSelected} className={cls('m-row', 'motion-feedback-press', isSelected && 'is-selected')}>
        {leading}
        <span className="m-row-text"><span className="m-row-title text-body-strong-medium">{title}</span>{sub && <span className="m-row-sub m-row-sub--wrap text-body-small">{sub}</span>}</span>
        <span className={cx('m-radio', isSelected && 'is-on')} aria-hidden="true">{isSelected && <Icon name="check" size={16} />}</span>
      </AriaButton>
    </li>
  );
}

// The success mark of a result screen (Assets § Result animations, success), as in Send money on the web.
const RAYS = Array.from({ length: 8 }, (_, i) => {
  const a = (i * Math.PI) / 4 - Math.PI / 2;
  const p = (r) => `${(10 + r * Math.cos(a)).toFixed(3)} ${(10 + r * Math.sin(a)).toFixed(3)}`;
  return `M${p(9.25)}L${p(11)}`;
});
export function Result({ title, children, tone = 'success', icon }) {
  return (
    <div className="m-result lh-sent motion-feedback-result">
      {tone === 'success' ? (
        <svg className="lh-sent-mark" viewBox="0 0 20 20" aria-hidden="true">
          <g className="lh-sent-rays" strokeWidth="0.625">{RAYS.map((d) => <path key={d} pathLength="1" d={d} />)}</g>
          <g className="lh-sent-check" strokeWidth="0.833"><path className="lh-sent-ring" pathLength="1" d="M10 2.5A7.5 7.5 0 1 1 9.999 2.5" /><path className="lh-sent-tick" pathLength="1" d="M6.45833 10.175L8.93333 12.55L13.5417 7.7" /></g>
        </svg>
      ) : <span className={cx('m-result-icon', `is-${tone}`)} aria-hidden="true"><Icon name={icon || (tone === 'wait' ? 'refresh' : 'close-circle')} size={24} /></span>}
      <div data-motion-part="copy" className="m-result-copy">
        <h2 className="text-subtitle-medium">{title}</h2>
        {children}
      </div>
    </div>
  );
}

/** A note of the prototype itself: what is not real here. */
export function ProtoNote({ children }) { return <p className="m-proto text-body-small">Prototype: {children}</p>; }
