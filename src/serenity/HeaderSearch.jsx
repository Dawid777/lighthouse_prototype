import React, { useState } from 'react';
import { SearchField, Input, Group } from 'react-aria-components';
import { ButtonIcon, cx } from './Button.jsx';
import { Icon } from '../icons.jsx';
import { useMedia } from '../hooks.js';
import { IOS } from '../platform.js';

// Search on a table page, as Serenity 2.0 Tables 1.4 (SR-200, SR-212): a search Button: Icon in the PageHeader that turns
// into a SearchField in the same place (size s, Size/320) and filters the list as you type; X clears it, Escape on an
// empty field closes it. Below 768 the header keeps the icon and the field opens full width under the views (Tables 390).
// Returns the header tool, the row for small screens and the query.
export function useHeaderSearch({ label, placeholder, open: open0 = false, query: q0 = '' }) {
  const roomy = useMedia('(min-width: 768px)') && !IOS;
  const [open, setOpen] = useState(open0 || !!q0);
  const [q, setQ] = useState(q0);
  const close = () => { setOpen(false); setQ(''); };
  const field = (
    <SearchField aria-label={label} value={q} onChange={setQ} autoFocus={!q0}
      onEscape={() => { if (!q) setOpen(false); }}
      onBlur={() => { if (!q) setOpen(false); }}
      className={cx('srn-field', 'lh-header-search', !roomy && 'lh-header-search--row')}>
      <Group className={({ isFocusWithin }) => cx('srn-field-group', 'srn-size-s', isFocusWithin ? 'effect-focus-neutral' : 'effect-field-default')}>
        <span className="lh-muted" aria-hidden="true"><Icon name="search-s" size={16} /></span>
        <Input placeholder={placeholder} className="srn-input text-body-medium" />
        {q && <ButtonIcon size="xs" isSquare={false} aria-label="Clear search" onPress={close}><Icon name="close" size={16} /></ButtonIcon>}
      </Group>
    </SearchField>
  );
  const icon = <ButtonIcon size="s" isSquare={false} aria-label={label} onPress={() => setOpen(true)}><Icon name="search-s" size={16} /></ButtonIcon>;
  return {
    q, setQ, open, clear: close,
    tool: open && roomy ? field : (open ? null : icon),
    row: open && !roomy ? <div className="lh-section">{field}</div> : null,
    rowBare: open && !roomy ? field : null,
  };
}
