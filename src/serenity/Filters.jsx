import React, { useEffect, useState } from 'react';
import { CheckboxGroup, MenuTrigger } from 'react-aria-components';
import { Checkbox } from './Fields.jsx';
import { Disclosure } from './Layout.jsx';
import { FilterBar } from './FilterBar.jsx';
import { Button, ButtonGroup, ButtonIcon, cx } from './Button.jsx';
import { Dialog, Modal, Sheet, Popover, Menu, MenuItem, toast } from './Overlays.jsx';
import { EmptyState } from './Content.jsx';
import { Icon } from '../icons.jsx';
import { useMedia } from '../hooks.js';

// One way to filter and sort every list (Dec 10, 2026; Serenity Filters SR-189 to SR-198 and SR-331, Column, SR-192, SR-287):
// Cards, Transactions, Payments, Invoices, Customers and Tasks use these pieces and nothing else.
//   Filters: the filters Button: Icon in the PageHeader (with the count, "Filters, N applied") opens Dialog: Filters (Modal m
//   from 768, a bottom Sheet on a phone: one Disclosure with a CheckboxGroup per field; Cancel, Save once a filter is chosen,
//   Apply). What applies shows as a FilterBar of Tag: Filter "Field is Value" with Clear all (Toast with Undo) and the result
//   count; nothing left is the EmptyState "No <things> match these filters" with Clear filters.
//   Sorting: from 768 a sortable column header opens its column Menu (Sort ascending, Sort descending), never sorting on a
//   press; only the sorted column shows its arrow and a strong title (Table in Data.jsx). On a phone, and on the Tasks board,
//   the Sort button (ghost, the sort icon, named by the current order, a chevron) opens a Menu of the orders. Sorting lives
//   there and never in the filters dialog (SR-192). Tasks (Dec 15, 2026): the same Menu opens from a sort Button: Icon beside
//   the filters icon in the PageHeader (isIcon), so nothing stands between the title and the board; departs from SR-287.

// fields: [{ id, label, options: [string], get: (item) => value }]
const none = (fields) => Object.fromEntries(fields.map((f) => [f.id, []]));
const join = (a) => (a.length > 2 ? `${a.slice(0, 2).join(', ')} +${a.length - 2}` : a.join(', '));

export function useFilters(fields, initial, initiallyOpen = false) {
  const [value, setValue] = useState(() => ({ ...none(fields), ...(initial || {}) }));
  const [isOpen, setOpen] = useState(!!initiallyOpen);
  const on = fields.filter((f) => (value[f.id] || []).length);
  const restore = (before) => setValue(before);
  return {
    fields, value, setValue, isOpen, setOpen,
    count: on.length,
    applied: on.length > 0,
    tags: on.map((f) => ({ id: f.id, field: f.label, operator: 'is', value: join(value[f.id]) })),
    test: (item) => on.every((f) => value[f.id].includes(f.get(item))),
    remove: (id) => setValue((v) => ({ ...v, [id]: [] })),
    clear: () => setValue(none(fields)),
    clearAll: () => { const before = value; setValue(none(fields)); toast('Filters cleared', 'neutral', { action: { label: 'Undo', onPress: () => restore(before) } }); },
  };
}

// The filters Button: Icon (ghost, round, s) with the number of fields that filter on its corner.
export function FilterButton({ filters }) {
  const { count, setOpen } = filters;
  return (
    <ButtonIcon size="s" isSquare={false} aria-label={count ? `Filters, ${count} applied` : 'Filters'} onPress={() => setOpen(true)} className="lh-filter-trigger">
      <Icon name="filter" size={16} />{count > 0 && <span className="lh-filter-count text-caption-strong-small" aria-hidden="true">{count}</span>}
    </ButtonIcon>
  );
}

// The FilterBar with the result count; nothing while no filter applies.
export function FilterTags({ filters, shown, noun = ['result', 'results'] }) {
  if (!filters.applied) return null;
  return <FilterBar size="l" filters={filters.tags} onRemove={filters.remove} onClearAll={filters.clearAll} count={`${shown} ${shown === 1 ? noun[0] : noun[1]}`} />;
}

// What a list shows when the filters leave nothing (SR-198).
export function NoMatches({ filters, what, size = 'm' }) {
  return <EmptyState size={size} headingLevel={2} icon="filter" title={`No ${what} match these filters`} description="Remove a filter or clear them all."
    action={<Button size="s" variant="outlined" tone="secondary" onPress={filters.clear}>Clear filters</Button>} />;
}

// Dialog: Filters. Nothing changes before Apply; Escape and Cancel never apply. No close X and no Clear all (SR-193).
export function FiltersDialog({ filters }) {
  const { fields, value, setValue, isOpen, setOpen } = filters;
  const [draft, setDraft] = useState(value);
  useEffect(() => { if (isOpen) setDraft(value); }, [isOpen, value]);
  const chosen = fields.some((f) => (draft[f.id] || []).length);
  const phone = !useMedia('(min-width: 768px)');
  const size = phone ? 'l' : 'm';
  const close = () => setOpen(false);
  const dialog = (
    <Dialog title="Filters"
      footer={<ButtonGroup className={phone ? 'lh-filters-foot--phone' : undefined}>
        <Button slot="close" variant="outlined" tone="secondary" size={size}>Cancel</Button>
        {chosen && <Button variant="outlined" tone="secondary" size={size} onPress={() => toast('Saving filters as a view is not in the prototype')}>Save</Button>}
        <Button size={size} onPress={() => { setValue(draft); close(); }}>Apply</Button>
      </ButtonGroup>}>
      <div className="lh-filters">
        {fields.map((f) => (
          <Disclosure key={f.id} title={f.label} defaultExpanded>
            <CheckboxGroup aria-label={f.label} value={draft[f.id] || []} onChange={(k) => setDraft({ ...draft, [f.id]: k })} className="lh-check-group">
              {f.options.map((o) => <Checkbox key={o} value={o}>{o}</Checkbox>)}
            </CheckboxGroup>
          </Disclosure>
        ))}
      </div>
    </Dialog>
  );
  return phone
    ? <Sheet position="bottom" isOpen={isOpen} onOpenChange={(o) => !o && close()}>{dialog}</Sheet>
    : <Modal width="m" isOpen={isOpen} onOpenChange={(o) => !o && close()}>{dialog}</Modal>;
}

// Sorting. sorts: [{ id, label, kind: 'text' | 'number' | 'date', get }] with ids matching the Table columns; sort is the
// React Aria SortDescriptor { column, direction } or null (the list's own order).
const WORDS = { text: ['A to Z', 'Z to A'], number: ['low to high', 'high to low'], date: ['oldest first', 'newest first'] };
export const orderName = (s, sort) => `${s.label}: ${WORDS[s.kind || 'text'][sort.direction === 'ascending' ? 0 : 1]}`;
export const dateKey = (v) => { const m = String(v || '').match(/([A-Z][a-z]{2} \d{1,2}, \d{4})/); return m ? Date.parse(m[1]) : NaN; };
const keyOf = (s, item) => { const v = s.get(item); return s.kind === 'date' ? dateKey(v) : v; };

export function sortItems(items, sorts, sort) {
  const s = sort && sorts.find((x) => x.id === sort.column);
  if (!s) return items;
  const dir = sort.direction === 'descending' ? -1 : 1;
  return items.map((it, n) => [it, n, keyOf(s, it)]).sort((a, b) => {
    const [x, y] = [a[2], b[2]];
    const blank = (v) => v == null || v === '' || Number.isNaN(v);
    if (blank(x) !== blank(y)) return blank(x) ? 1 : -1; // what has no value goes last either way
    const c = typeof x === 'string' ? x.localeCompare(y) : x - y;
    return c ? c * dir : a[1] - b[1];
  }).map(([it]) => it);
}

// The Sort button (SR-287): ghost, the sort icon leading and a chevron trailing, named by the current order; its Menu lists
// every order with a check on the current one. "Sort" while the list keeps its own order.
// isIcon: the same Menu from a Button: Icon for the PageHeader (ghost, round, s, like FilterButton); the current order is in
// its accessible name, and a dot on its corner says that one applies.
export function SortButton({ sorts, sort, onSortChange, size = 's', label = 'Sort', isIcon = false }) {
  const options = sorts.flatMap((s) => ['ascending', 'descending'].map((direction) => ({ id: `${s.id}|${direction}`, label: orderName(s, { direction }) })));
  const current = sort && options.find((o) => o.id === `${sort.column}|${sort.direction}`);
  const name = current ? `Sorted by ${current.label}` : label;
  return (
    <MenuTrigger>
      {isIcon
        ? <ButtonIcon size={size} isSquare={false} aria-label={name} className="lh-sort-trigger"><Icon name="sort" size={16} />{current && <span className="lh-sort-dot" aria-hidden="true" />}</ButtonIcon>
        : <Button size={size} variant="ghost" tone="secondary" aria-label={name} className="lh-sort-button"
          leading={<Icon name="sort" size={16} />} trailing={<Icon name="chevron-down" size={16} />}>{current ? current.label : label}</Button>}
      <Popover placement={isIcon ? 'bottom end' : 'bottom start'} className="srn-popover--menu">
        <Menu aria-label="Sort by" selectionMode="single" selectedKeys={current ? [current.id] : []}
          onAction={(k) => { const [column, direction] = String(k).split('|'); onSortChange({ column, direction }); }}>
          {options.map((o) => <MenuItem key={o.id} id={o.id}>{o.label}</MenuItem>)}
        </Menu>
      </Popover>
    </MenuTrigger>
  );
}

// useSort: the order of one list, kept while the page is open.
export function useSort(initial = null) {
  const [sort, setSort] = useState(initial);
  return [sort, setSort];
}

