import React from 'react';
import { Button as AriaButton } from 'react-aria-components';
import { Badge } from './Content.jsx';
import { Icon } from '../icons.jsx';
import { cx } from './Button.jsx';

// Lighthouse 2.0 list rows (Figma 2.0 lists at 390: Activity, Payments, Invoices, Cards; Dec 11, 2026): Status first, an icon
// (or a leading visual such as the card thumbnail), the name with one line under it, the amount without USDC (the big number
// above the list says USDC). The same rows as Home's Activity. With heading, the rows sit under an H2 (a day on Activity).
export function RowList({ label, heading, id, items, onAction }) {
  const headingId = heading ? `${id}-h` : undefined;
  const list = (
    <ul className="lh-rows" aria-label={heading ? undefined : label} aria-labelledby={headingId}>
      {items.map((it) => (
        <li key={it.id} className="lh-row-item">
          <AriaButton onPress={() => onAction && onAction(it.id)} className={({ isFocusVisible, isHovered }) => cx('lh-row', 'motion-feedback-hover', isHovered && 'is-hovered', isFocusVisible && 'effect-focus-inset-neutral')}>
            {it.status && <span className="lh-status-cell"><Badge tone={it.tone || 'neutral'}>{it.status}</Badge></span>}
            {it.leading || (it.icon && <span className="lh-entity" aria-hidden="true"><Icon name={it.icon} size={20} /></span>)}
            <span className="lh-row-text"><span className="text-body-large">{it.title}</span>{it.sub && <span className="text-body-small lh-muted">{it.sub}</span>}</span>
            {it.value != null && <span className="lh-row-trailing"><span className={cx('text-body-strong-medium', 'num', it.positive && 'lh-in')}>{it.value}</span></span>}
          </AriaButton>
        </li>
      ))}
    </ul>
  );
  if (!heading) return list;
  return <section className="lh-stack lh-row-group" aria-labelledby={headingId}><h2 id={headingId} className="text-subtitle-small">{heading}</h2>{list}</section>;
}

// A table's name cell in 2.0: the icon, then the name (Figma 2.0 tables: Who, Vendor).
export function Named({ icon, children }) {
  return <span className="lh-named"><span className="lh-entity" aria-hidden="true"><Icon name={icon} size={20} /></span><span>{children}</span></span>;
}
