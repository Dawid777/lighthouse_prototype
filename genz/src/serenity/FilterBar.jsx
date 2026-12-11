import React from 'react';
import { TagGroup, TagList, Tag } from 'react-aria-components';
import { Button, ButtonIcon, cx } from './Button.jsx';
import { Icon } from '../icons.jsx';

// Serenity FilterBar (beta) over the React Aria TagGroup: one Tag: Filter per applied filter ("Type is Card payments": the
// field and operator in Text/Alpha, the value in Text/OnTertiary), each with its remove Button: Icon named "Remove <field>
// <operator> <value>"; Clear all as a ghost Button at the trailing edge; the result count in a polite live region. Shown only
// while a filter applies, between the page's toolbar and the list. size l on touch, m on desktop tables. Add filter and
// Save filters are off here (action=off, buttonGroup=off): the filter button in the page header sets the filter.
export function FilterBar({ filters, onRemove, onClearAll, count, size = 'l' }) {
  if (!filters.length) return null;
  return (
    <div className={cx('srn-filterbar', `srn-filterbar--${size}`)}>
      <TagGroup aria-label="Active filters" onRemove={(keys) => [...keys].forEach(onRemove)} className="srn-filterbar-group">
        <TagList items={filters} className="srn-filterbar-list">
          {(f) => (
            <Tag id={f.id} textValue={`${f.field} ${f.operator} ${f.value}`}
              className={({ isFocusVisible, isHovered }) => cx('srn-tag-filter', `text-label-${size === 'l' ? 'medium' : 'small'}`, 'motion-feedback-hover', 'motion-exit-dissolve', isHovered && 'is-hovered', isFocusVisible && 'effect-focus-neutral')}>
              <span className="srn-tag-filter-field">{f.field}</span>
              <span className="srn-tag-filter-field">{f.operator}</span>
              <span className="srn-tag-filter-value">{f.value}</span>
              <ButtonIcon slot="remove" size="xs" isSquare={false} aria-label={`Remove ${f.field} ${f.operator} ${f.value}`}><Icon name="close" size={16} /></ButtonIcon>
            </Tag>
          )}
        </TagList>
      </TagGroup>
      <Button size={size === 'l' ? 's' : 'xs'} variant="ghost" tone="secondary" className="srn-filterbar-clear" onPress={onClearAll}>Clear all</Button>
      {count != null && <span className="text-body-small lh-secondary srn-filterbar-count" aria-live="polite">{count}</span>}
    </div>
  );
}
