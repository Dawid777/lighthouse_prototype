import React from 'react';
import { MenuTrigger } from 'react-aria-components';
import { Button, ButtonIcon } from './Button.jsx';
import { Popover, Menu, MenuItem, toast } from './Overlays.jsx';
import { SegmentedControl, Pagination } from './Data.jsx';
import { Icon } from '../icons.jsx';
import { useMedia } from '../hooks.js';

// The views and paging of a table page. Lighthouse puts the saved views and Add view (a plus Button: Icon) in the
// PageHeader's Navigation, right of the title, from 1280 up, and in a row under the PageHeader below 1280 (part="views";
// Dec 9, 2026; the row under the PageHeader at every width of Dec 8 was a departure from SR-203 sent to Adam as a request) and
// keeps Pagination at the end of the page (part="pages"), Gap/16 above the bottom edge. With no part both sit in one bar,
// as in the Tables template B2. At 390 the views are one Menu button that shows the current view, and Pagination drops
// its "Page" word. Add view opens the filters in the product; in the prototype it shows a note.
export function TableBar({ label = 'Saved views', views, value, onChange, page = 1, pages = 1, showPages = true, part }) {
  const roomy = useMedia('(min-width: 768px)');
  const current = views.find((v) => v.id === value) || views[0];
  const addView = () => toast('Saving a view is not in the prototype');
  if (part === 'pages') return showPages ? <div className="srn-table-bar is-pages"><Pagination page={page} pages={pages} compact={!roomy} /></div> : null;
  const showP = part !== 'views' && showPages;
  if (!roomy) {
    return (
      <div className="srn-table-bar is-narrow">
        <MenuTrigger>
          <Button variant="ghost" tone="secondary" size="s" aria-label={`${label}: ${current.label}`} trailing={<Icon name="chevron-down" size={16} />}>{current.label}</Button>
          <Popover placement={part === 'views' ? 'bottom start' : 'top start'} className="srn-popover--menu">
            <Menu aria-label={label} selectionMode="single" selectedKeys={[current.id]} onSelectionChange={(k) => { const [v] = [...k]; if (v) onChange(v); }}>
              {views.map((v) => <MenuItem key={v.id} id={v.id}>{v.label}</MenuItem>)}
            </Menu>
          </Popover>
        </MenuTrigger>
        {showP && <Pagination page={page} pages={pages} compact />}
      </div>
    );
  }
  return (
    <div className="srn-table-bar">
      <div className="srn-table-bar-views">
        <SegmentedControl label={label} items={views} value={current.id} onChange={onChange} />
        <ButtonIcon variant="ghost" tone="secondary" size="s" isSquare={false} aria-label="Add view" onPress={addView}><Icon name="plus" size={16} /></ButtonIcon>
      </div>
      {showP && <Pagination page={page} pages={pages} />}
    </div>
  );
}
