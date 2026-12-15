import React from 'react';
import {
  Table as AriaTable, TableHeader, Column, TableBody, Row, Cell, ToggleButtonGroup as AriaToggleButtonGroup, ToggleButton as AriaToggleButton,
  Tabs as AriaTabs, TabList, Tab, TabPanel, Switch as AriaSwitch, Breadcrumbs as AriaBreadcrumbs, Breadcrumb, Link as AriaLink,
  RadioGroup as AriaRadioGroup, Radio, Label, Text, FieldError, DropZone as AriaDropZone, FileTrigger, Button as AriaButton,
  ComboBox as AriaComboBox, Input, Popover, ListBox, ListBoxItem, Group, ColorSwatchPicker as AriaColorSwatchPicker,
  ColorSwatchPickerItem, ColorSwatch, Heading, SelectionIndicator, MenuTrigger,
} from 'react-aria-components';
import { Menu, MenuItem, Popover as MenuPopover } from './Overlays.jsx';
import { cx, Button } from './Button.jsx';
import { Badge } from './Content.jsx';
import { Icon, VisaMark } from '../icons.jsx';
import { Checkbox } from './Fields.jsx';
import { HeaderCompact } from './headerFit.js';

// Badge tones of the Figma file (green, red, amber, azure, yellow, neutral) on their subtle fills.
export function Tone({ tone = 'neutral', children }) { return <Badge tone={tone}>{children}</Badge>; }

// Serenity Table over the React Aria Table: Columns, Rows that open (onAction) and Cells; a cell value may be a node
// (a Badge). Rows take arrow keys and Enter; the first data column is the row header. selectionMode="multiple" adds the
// quiet Checkbox column of the Figma TableHeader and rows (select all in the header); a press on the row still opens it.
// currentKey marks the row whose record is open beside the table (a docked panel): Fill/Selected/Default and data-current.
// Status goes first in every table (Alan, Dec 11, 2026: "Status column goes to far left"), after the selection checkbox;
// the identifying column (the first other one) stays the row header. Departs from SR-205 (Status after it).
// variant="lh2" (Lighthouse 2.0, Figma 2.0 tables, Dec 11, 2026): the full column width, header on Surface/Sunken in Body/Small
// Text/Secondary, rows of 48 with Gap/12 padding, strong columns in Label/Strong/Medium, muted columns in Body/Medium
// Text/Secondary, column widths from column.width (a share of the table).
export function Table({ label, columns: given, rows, onAction, selectionMode, selectedKeys, onSelectionChange, className, empty, currentKey, sorts, sort, onSortChange, variant }) {
  const lh2 = variant === 'lh2';
  const isStatus = (c) => c.label === 'Status' || c.id === 'Status';
  const columns = [...given.filter(isStatus), ...given.filter((c) => !isStatus(c))];
  const rowHeader = columns.find((c) => !isStatus(c)) || columns[0];
  const select = selectionMode === 'multiple';
  const sortable = (c) => !!(sorts && onSortChange && sorts.some((s) => s.id === (c.id || c.label)));
  return (
    <div className={cx('srn-table-wrap', className)}>
      {/* A press on a sortable header opens its column Menu and never sorts directly (Serenity Column): the Table ignores
          React Aria's own header press, and only the Menu sets the order. */}
      <AriaTable aria-label={label} onRowAction={onAction} selectionMode={selectionMode} selectionBehavior="toggle" selectedKeys={selectedKeys} onSelectionChange={onSelectionChange} className={cx('srn-table', lh2 && 'srn-table--lh2')}
        sortDescriptor={sort || undefined} onSortChange={sorts ? () => {} : undefined}>
        <TableHeader className="srn-table-head">
          {select && <Column id="__select" className="srn-table-col srn-table-col--select"><Checkbox slot="selection" className="srn-checkbox--quiet" /></Column>}
          {columns.map((c, i) => (
            sortable(c)
              ? (
                <Column key={c.id || c.label} id={c.id || c.label} isRowHeader={c === rowHeader} allowsSorting style={c.width ? { width: c.width } : undefined} className={cx('srn-table-col', 'is-sortable', lh2 && 'text-body-small', c.align === 'end' && 'is-end', sort && sort.column === (c.id || c.label) && 'is-sorted')}>
                  {() => <ColumnMenu label={c.label} id={c.id || c.label} align={c.align} direction={sort && sort.column === (c.id || c.label) ? sort.direction : undefined} onSortChange={onSortChange} compact={lh2} />}
                </Column>
              )
              : <Column key={c.id || c.label} id={c.id || c.label} isRowHeader={c === rowHeader} style={c.width ? { width: c.width } : undefined} className={cx('srn-table-col', lh2 ? 'text-body-small' : 'text-caption-medium', c.align === 'end' && 'is-end')}>{c.label}</Column>
          ))}
        </TableHeader>
        <TableBody items={rows} className="srn-table-body" renderEmptyState={empty ? () => empty : undefined}>
          {(r) => (
            <Row id={r.id} data-current={currentKey != null && r.id === currentKey ? 'true' : undefined} className={({ isFocusVisible, isHovered, isSelected }) => cx('srn-table-row', onAction && 'is-action', isHovered && 'is-hovered', isSelected && 'is-selected', currentKey != null && r.id === currentKey && 'is-current', isFocusVisible && 'effect-focus-inset-neutral')}>
              {select && <Cell className="srn-table-cell srn-table-cell--select"><Checkbox slot="selection" className="srn-checkbox--quiet" /></Cell>}
              {columns.map((c) => (
                <Cell key={c.id || c.label} textValue={typeof r[c.id || c.label] === 'string' ? undefined : r[`${c.id || c.label}Text`]} className={cx('srn-table-cell', lh2 ? (c.strong ? 'text-label-strong-medium' : 'text-body-medium') : 'text-body-medium', c.align === 'end' && 'is-end num', !lh2 && c.strong && 'text-body-strong-medium', lh2 && c.muted && 'lh-secondary')}>{r[c.id || c.label]}</Cell>
              ))}
            </Row>
          )}
        </TableBody>
      </AriaTable>
    </div>
  );
}

// The header of a sortable column (Serenity Column, Dec 10, 2026): the title in Caption/Medium, Caption/Strong/Medium and
// Text/Alpha/Strong with its arrow only while the column is sorted; a press, Enter or Space opens the column Menu, where
// Sort ascending or Sort descending sets the order and the current one carries the check.
function ColumnMenu({ label, id, align, direction, onSortChange, compact }) {
  return (
    <MenuTrigger>
      <AriaButton aria-label={direction ? `${label}, sorted ${direction}` : `${label}, sort options`}
        className={({ isFocusVisible, isHovered }) => cx('srn-table-sort', compact ? (direction ? 'text-body-strong-small' : 'text-body-small') : direction ? 'text-caption-strong-medium' : 'text-caption-medium', align === 'end' && 'is-end', 'motion-feedback-hover', isHovered && 'is-hovered', isFocusVisible && 'effect-focus-neutral')}>
        <span>{label}</span>
        {direction && <Icon name={direction === 'ascending' ? 'arrow-up' : 'arrow-down'} size={compact ? 12 : 16} bold />}
      </AriaButton>
      <MenuPopover placement={align === 'end' ? 'bottom end' : 'bottom start'} className="srn-popover--menu">
        <Menu aria-label={`${label} column`} selectionMode="single" selectedKeys={direction ? [direction] : []} onAction={(k) => onSortChange({ column: id, direction: String(k) })}>
          <MenuItem id="ascending" leading={<Icon name="arrow-up" size={16} />}>Sort ascending</MenuItem>
          <MenuItem id="descending" leading={<Icon name="arrow-down" size={16} />}>Sort descending</MenuItem>
        </Menu>
      </MenuPopover>
    </MenuTrigger>
  );
}

// Serenity Pagination (pageSize off): Previous, "Page [n] of N", Next, at the trailing edge under a Table.
export function Pagination({ page = 1, pages = 1, onChange, compact }) {
  return (
    <nav className="srn-pagination text-body-medium" aria-label="Pagination">
      <AriaButton aria-label="Previous page" isDisabled={page <= 1} onPress={() => onChange && onChange(page - 1)} className={({ isFocusVisible }) => cx('srn-button-icon', 'srn-button-icon--ghost-secondary', 'srn-size-xs', 'motion-feedback-press', isFocusVisible && 'effect-focus-neutral')}><Icon name="chevron-left" size={16} /></AriaButton>
      <span className="srn-pagination-page">{compact ? <span className="lh-visually-hidden">Page </span> : 'Page '}<span className="srn-pagination-current num" aria-current="page">{page}</span> of {pages}</span>
      <AriaButton aria-label="Next page" isDisabled={page >= pages} onPress={() => onChange && onChange(page + 1)} className={({ isFocusVisible }) => cx('srn-button-icon', 'srn-button-icon--ghost-secondary', 'srn-size-xs', 'motion-feedback-press', isFocusVisible && 'effect-focus-neutral')}><Icon name="chevron-right" size={16} /></AriaButton>
    </nav>
  );
}

// Serenity SegmentedControl (size xs, rounded): the view switcher of a list (Inbox · Needs approval · Scheduled · Paid) and
// a short choice in a form (Credit · Debit). A Surface/Sunken track with Gap/2 padding; equal segments; the selected one sits
// on the raised plate (React Aria SelectionIndicator), which slides to the new segment (Feedback/Indicator). One tab stop,
// arrow keys between segments, role="radiogroup" for its single selection. Replaces ToggleButtonGroup (retired Nov 26, 2026).
export function SegmentedControl({ label, items, value, onChange, size = 'xs', className }) {
  return (
    <AriaToggleButtonGroup aria-label={label} selectionMode="single" disallowEmptySelection selectedKeys={[value]} onSelectionChange={(k) => { const [v] = [...k]; if (v) onChange(v); }} className={cx('srn-segmented', 'motion-feedback-indicator', className)}>
      {items.map((it) => {
        const id = typeof it === 'string' ? it : it.id; const text = typeof it === 'string' ? it : it.label;
        return (
          <AriaToggleButton key={id} id={id} className={({ isSelected, isFocusVisible }) => cx('srn-segment', `srn-size-${size}`, 'text-label-small', isSelected && 'is-selected', isFocusVisible && 'effect-focus-neutral')}>
            <SelectionIndicator className="srn-segment-plate effect-elevation-raised" data-motion-part="indicator" />
            <span className="srn-segment-label" data-motion-part="item">{text}</span>
          </AriaToggleButton>
        );
      })}
    </AriaToggleButtonGroup>
  );
}

// Serenity Tabs over the React Aria Tabs: the sections of one record (Overview · Transactions). TabNav is the TabList where
// the page puts it (in the PageHeader on Cards; React Aria Tabs cannot hold the Breadcrumbs, so the panel lives outside
// it); TabPanelOf is the panel of the selected tab, named by it (aria-labelledby); React Aria's own panel stays hidden. The
// underline is the SelectionIndicator and slides to the new tab (Feedback/Indicator).
export function TabNav({ name, label, items, value, onChange }) {
  return (
    <AriaTabs selectedKey={value} onSelectionChange={onChange} className="srn-tabs">
      <TabList aria-label={label} data-tabs={name} className="srn-tablist motion-feedback-indicator">
        {items.map((t) => (
          <Tab key={t.id} id={t.id} className={({ isSelected, isFocusVisible }) => cx('srn-tab', 'text-label-medium', isSelected && 'is-selected', isFocusVisible && 'effect-focus-inset-neutral')}>
            <span data-motion-part="item">{t.label}</span>
            <SelectionIndicator className="srn-tab-indicator" data-motion-part="indicator" />
          </Tab>
        ))}
      </TabList>
      {items.map((t) => <TabPanel key={t.id} id={t.id} className="srn-tabpanel--proxy" />)}
    </AriaTabs>
  );
}
export function TabPanelOf({ name, children, className }) {
  const ref = React.useRef(null);
  React.useLayoutEffect(() => {
    const tab = document.querySelector(`[data-tabs="${name}"] [role="tab"][aria-selected="true"]`);
    if (tab && ref.current) ref.current.setAttribute('aria-labelledby', tab.id);
  });
  return <div ref={ref} role="tabpanel" tabIndex={-1} className={cx('srn-tabpanel--bare', className)}>{children}</div>;
}
// Tabs with their panels in one place (the consoles' queues): the same content under every tab.
export function Tabs({ label, items, value, onChange, children }) {
  return (
    <AriaTabs selectedKey={value} onSelectionChange={onChange} className="srn-tabs">
      <TabList aria-label={label} className="srn-tablist motion-feedback-indicator">
        {items.map((t) => (
          <Tab key={t.id} id={t.id} className={({ isSelected, isFocusVisible }) => cx('srn-tab', 'text-label-medium', isSelected && 'is-selected', isFocusVisible && 'effect-focus-inset-neutral')}>
            <span data-motion-part="item">{t.label}</span>
            <SelectionIndicator className="srn-tab-indicator" data-motion-part="indicator" />
          </Tab>
        ))}
      </TabList>
      {items.map((t) => <TabPanel key={t.id} id={t.id} className="srn-tabpanel">{children}</TabPanel>)}
    </AriaTabs>
  );
}

// Serenity Switch (size l): the track and handle, the label and an optional description.
// leading (the Cards forms, Figma Switch size l): the track first, then the label (Body/Large) and the description.
export function Switch({ children, description, leading, ...props }) {
  return (
    <AriaSwitch {...props} className={({ isFocusVisible }) => cx('srn-switch', leading && 'srn-switch--leading', isFocusVisible && 'is-focus-visible')}>
      {({ isSelected, isFocusVisible }) => (
        <>
          <span className="srn-switch-text">
            <span className={leading ? 'text-body-large' : 'text-body-strong-medium'}>{children}</span>
            {description && <span className={cx(leading ? 'text-body-medium' : 'text-body-small', 'lh-secondary')}>{description}</span>}
          </span>
          <span className={cx('srn-switch-track', 'motion-feedback-toggle', isSelected && 'is-on')} data-focus-ring={isFocusVisible || undefined}><span className="srn-switch-handle" /></span>
        </>
      )}
    </AriaSwitch>
  );
}

// Serenity Breadcrumbs: the way up from a detail page.
export function Breadcrumbs({ items }) {
  return (
    <AriaBreadcrumbs className="srn-breadcrumbs">
      {items.map((b, i) => (
        <Breadcrumb key={b.label} className="srn-breadcrumb text-body-medium">
          {i < items.length - 1 ? <AriaLink href={b.href} className={({ isFocusVisible }) => cx('srn-breadcrumb-link', isFocusVisible && 'effect-focus-neutral')}>{b.label}</AriaLink> : <span aria-current="page">{b.label}</span>}
          {i < items.length - 1 && <span className="srn-breadcrumb-sep" aria-hidden="true"><Icon name="chevron-right" size={16} /></span>}
        </Breadcrumb>
      ))}
    </AriaBreadcrumbs>
  );
}

// Serenity PageHeader with its parts: Breadcrumbs, the title (Subtitle/Medium) with a caption and Badges, a SegmentedControl
// and the page actions at the trailing edge. inline (the Cards frames): Badges sit above the title; from 1024 the
// SegmentedControl or Tabs (toggles, the Navigation slot) sits right after the title, Gap/24, at the start of the title
// row (user, decision 1B, Dec 15, 2026; a departure from the centred Serenity Navigation slot); when it doesn't fit it
// takes its own row under the title, at the start, at every width and on the iPhone too (user, decision 1A, 1:51pm Dec 15,
// 2026: the views always right under the title). Below 1024 the title and the actions share one line: the actions never wrap,
// a long title wraps inside its own column (decision 2A).
// "A tablet width uses desktop while it fits, then mobile" (PageHeader breakpoint): from 1024 the bar measures the natural
// widths of the title, the switch and the actions and keeps them in one row while they fit (is-nav-inline). When they
// don't, the secondary action moves into More first (HeaderCompact; user, decision 1A, Dec 14, 2026); only when even that
// doesn't fit does the switch take its own row under the title.
function useNavInline(barRef, hasNav) {
  const [fit, setFit] = React.useState({ inline: false, compact: false });
  const secW = React.useRef(0);
  React.useLayoutEffect(() => {
    const bar = barRef.current;
    if (!bar || !hasNav) return undefined;
    const mq = window.matchMedia('(min-width: 1024px)');
    const natural = (el) => {
      if (!el) return 0;
      const kids = [...el.children].filter((k) => k.getClientRects().length);
      if (!kids.length) return el.scrollWidth;
      const cs = getComputedStyle(el);
      return kids[kids.length - 1].getBoundingClientRect().right - kids[0].getBoundingClientRect().left + parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
    };
    const check = () => {
      const t = bar.querySelector(':scope > .srn-page-title');
      const g = bar.querySelector(':scope > .srn-page-toggles');
      const a = bar.querySelector(':scope > .srn-page-actions');
      let tw = 0;
      if (t) { const r = document.createRange(); r.selectNodeContents(t); tw = r.getBoundingClientRect().width; }
      const gw = natural(g && g.querySelector('.srn-segmented, .srn-tablist'));
      const aw = a ? a.scrollWidth : 0;
      const gap = parseFloat(getComputedStyle(bar).columnGap) || 16;
      const room = bar.clientWidth;
      const sec = a && a.querySelector('[data-secondary] > *');
      if (sec) secW.current = sec.getBoundingClientRect().width + (parseFloat(getComputedStyle(a).columnGap) || 0);
      const fullAw = sec ? aw : aw + secW.current;
      const compactAw = sec ? aw - secW.current : aw;
      const fits = (w) => Math.ceil(tw + gw + w + gap * 2) <= room;
      if (!mq.matches) setFit((f) => (f.inline || f.compact ? { inline: false, compact: false } : f));
      else if (fits(fullAw)) setFit((f) => (f.inline && !f.compact ? f : { inline: true, compact: false }));
      else if (secW.current && fits(compactAw)) setFit((f) => (f.inline && f.compact ? f : { inline: true, compact: true }));
      else setFit((f) => (!f.inline && !f.compact ? f : { inline: false, compact: false }));
    };
    check();
    const ro = new ResizeObserver(check);
    ro.observe(bar);
    mq.addEventListener('change', check);
    return () => { ro.disconnect(); mq.removeEventListener('change', check); };
  }, [barRef, hasNav]);
  return hasNav ? fit : { inline: false, compact: false };
}

export function Header({ title, caption, crumbs, badges, toggles, actions, description, inline, titleHiddenOnPhone }) {
  const barRef = React.useRef(null);
  const { inline: navInline, compact } = useNavInline(barRef, !!(inline && toggles));
  if (inline) {
    return (
      <header className={cx('srn-page-header', 'srn-page-header--rich', 'srn-page-header--inline')}>
        {crumbs && <Breadcrumbs items={crumbs} />}
        {badges && <div className="srn-page-badges">{badges}</div>}
        <div ref={barRef} className={cx('srn-page-bar', toggles && 'has-nav', navInline && 'is-nav-inline')}>
          <h1 className={cx('text-subtitle-large', 'srn-page-title', titleHiddenOnPhone && 'is-hidden-phone')}>{title}{caption && <span className="srn-page-caption num"> {caption}</span>}</h1>
          {toggles && <div className="srn-page-toggles">{toggles}</div>}
          {actions && <div className="srn-page-actions"><HeaderCompact.Provider value={compact}>{actions}</HeaderCompact.Provider></div>}
        </div>
        {description && <p className="text-body-medium lh-secondary">{description}</p>}
      </header>
    );
  }
  return (
    <header className="srn-page-header srn-page-header--rich">
      {crumbs && <Breadcrumbs items={crumbs} />}
      <div className="srn-page-header-row">
        <div className="srn-page-header-titles">
          <h1 className="text-subtitle-large srn-page-title">{title}{caption && <span className="text-body-medium lh-secondary srn-page-caption"> {caption}</span>}</h1>
          {badges && <div className="srn-page-badges">{badges}</div>}
        </div>
        {actions && <div className="srn-page-actions">{actions}</div>}
      </div>
      {description && <p className="text-body-medium lh-secondary">{description}</p>}
      {toggles}
    </header>
  );
}

// Serenity RadioGroup: the label, the Radios and an optional description.
export function RadioGroup({ label, description, options, errorMessage, ...props }) {
  return (
    <AriaRadioGroup {...props} className="srn-field srn-radio-group">
      <Label className="text-label-medium srn-field-label">{label}</Label>
      {description && <Text slot="description" className="text-body-small lh-secondary">{description}</Text>}
      <div className="srn-radios">
        {options.map((o) => (
          <Radio key={o.id || o} value={o.id || o} className={({ isFocusVisible }) => cx('srn-radio', 'text-body-medium', isFocusVisible && 'is-focus-visible')}>
            {({ isSelected, isFocusVisible }) => (<><span className={cx('srn-radio-dot', isSelected && 'is-selected')} data-focus-ring={isFocusVisible || undefined} aria-hidden="true" /><span>{o.label || o}</span></>)}
          </Radio>
        ))}
      </div>
      <FieldError className="srn-field-error text-body-small">{errorMessage}</FieldError>
    </AriaRadioGroup>
  );
}

// Serenity DropZone with a FileTrigger: drop a file or press the button to choose one. Library recipe (Dec 10, 2026):
// Surface/Default, Stroke/Control dashed, Corner radius/Control/XL, padding Gap/24, gap Gap/16, centred; the upload icon at
// Icon/Size/L in Icon/Secondary, the label in Label/Strong/Medium over the description in Body/Medium, Text/Secondary;
// isDropTarget: Fill/Selected/Default with a solid Stroke/Selected/Default.
export function DropZone({ label, description, button = 'Choose a file', onFile, file }) {
  return (
    <AriaDropZone onDrop={async (e) => { const f = e.items.find((i) => i.kind === 'file'); if (f) onFile(f.name); }}
      className={({ isDropTarget, isFocusVisible }) => cx('srn-dropzone', isDropTarget && 'is-target', isFocusVisible && 'effect-focus-neutral')}>
      <span className="srn-dropzone-icon" aria-hidden="true"><Icon name={file ? 'file' : 'upload'} size={24} /></span>
      <span className="srn-dropzone-content">
        <Text slot="label" className="text-label-strong-medium">{file || label}</Text>
        <span className="text-body-medium lh-secondary">{file ? 'Added' : description}</span>
      </span>
      <FileTrigger onSelect={(files) => { const f = files && files[0]; if (f) onFile(f.name); }}>
        <Button size="s" variant="outlined" tone="secondary">{file ? 'Replace' : button}</Button>
      </FileTrigger>
    </AriaDropZone>
  );
}

// Serenity Card: Dashboard: a titled region with an optional caption ("Updated 5 min ago", the source) and actions.
export function Card({ title, caption, actions, children, className }) {
  const id = React.useId();
  return (
    <section className={cx('srn-card', className)} aria-labelledby={id}>
      <div className="srn-card-head">
        <div className="srn-card-titles"><h2 id={id} className="text-subtitle-small srn-card-title">{title}</h2>{caption && <p className="text-body-small lh-secondary srn-card-caption">{caption}</p>}</div>
        {actions}
      </div>
      {children && <div className="srn-card-body">{children}</div>}
    </section>
  );
}

// Serenity ListBox-style rows used inside Cards: the label, the description, the value and a Badge.
export function Item({ label, description, value, badge, onPress }) {
  const body = (
    <>
      <span className="srn-item-text"><span className="text-body-large">{label}</span>{description && <span className="text-body-medium lh-secondary">{description}</span>}</span>
      {value && <span className="text-body-large num srn-item-value">{value}</span>}
      {badge}
      {onPress && <span className="srn-item-chevron" aria-hidden="true"><Icon name="chevron-right" size={16} /></span>}
    </>
  );
  return onPress
    ? <AriaButton onPress={onPress} className={({ isFocusVisible, isHovered }) => cx('srn-item', 'is-action', isHovered && 'is-hovered', isFocusVisible && 'effect-focus-inset-neutral')}>{body}</AriaButton>
    : <div className="srn-item">{body}</div>;
}

// Serenity ComboBox: the field with a list of matches under it.
export function ComboBox({ label, items, placeholder, errorMessage, description, ...props }) {
  return (
    <AriaComboBox {...props} className="srn-field">
      <Label className="text-label-medium srn-field-label">{label}</Label>
      <Group className={({ isFocusWithin, isInvalid }) => cx('srn-field-group', 'srn-size-l', isFocusWithin ? (isInvalid ? 'effect-focus-danger' : 'effect-focus-neutral') : (isInvalid ? 'effect-field-invalid' : 'effect-field-default'))}>
        <Input placeholder={placeholder} className="srn-input text-body-large" />
        <AriaButton className="srn-combobox-button" aria-label="Show suggestions"><Icon name="chevron-down" size={16} /></AriaButton>
      </Group>
      {description && <Text slot="description" className="text-body-small srn-field-desc">{description}</Text>}
      <FieldError className="srn-field-error text-body-small">{errorMessage}</FieldError>
      <Popover offset={4} className="srn-popover srn-popover--list effect-elevation-overlay motion-enter-pop motion-exit-pop">
        <ListBox className="srn-listbox" renderEmptyState={() => <p className="srn-listbox-empty text-body-medium">No matches.</p>}>
          {items.map((it) => (
            <ListBoxItem key={it.id} id={it.id} textValue={it.label} className={({ isFocused, isSelected }) => cx('srn-listbox-item', 'text-body-medium', isFocused && 'is-focused', isSelected && 'is-selected')}>
              {it.leading}<span className="srn-listbox-text"><span>{it.label}</span>{it.description && <span className="lh-secondary text-body-small">{it.description}</span>}</span>
            </ListBoxItem>
          ))}
        </ListBox>
      </Popover>
    </AriaComboBox>
  );
}

// The PaymentCard designs as CSS (from the Figma PaymentCard variants: the fills, top fill first).
const SHEEN = 'linear-gradient(140deg, rgba(255,255,255,.18) 0%, rgba(255,255,255,0) 36%, rgba(0,0,0,.25) 72%)';
export const DESIGN_BG = {
  graphite: 'radial-gradient(56% 36% at -6% 89%, rgba(255,255,255,.10), rgba(255,255,255,0)), linear-gradient(140deg, rgba(255,255,255,.14) 0%, rgba(255,255,255,0) 40%, rgba(0,0,0,.35) 72%), rgb(26,26,26)',
  sand: 'radial-gradient(56% 36% at -6% 89%, rgba(255,255,255,.45), rgba(255,255,255,0)), linear-gradient(140deg, rgba(255,255,255,.60) 0%, rgba(255,255,255,0) 40%, rgba(140,89,0,.14) 72%), rgb(254,243,199)',
  aurora: `${SHEEN}, radial-gradient(45% 55% at 20% 104%, rgba(37,99,235,.85), rgba(37,99,235,0)), radial-gradient(50% 60% at 85% 100%, rgba(249,115,22,.90), rgba(249,115,22,0)), radial-gradient(50% 65% at 95% 16%, rgba(236,72,153,.95), rgba(236,72,153,0)), radial-gradient(55% 70% at 10% 10%, rgb(124,58,237), rgba(124,58,237,0)), rgb(43,16,101)`,
  photo: 'linear-gradient(90deg, rgba(0,0,0,.30) 0%, rgba(0,0,0,0) 60%), linear-gradient(180deg, rgba(0,0,0,.45) 0%, rgba(0,0,0,.25) 50%, rgba(0,0,0,.60) 100%), url(/card-photo.jpg) center / cover',
  forest: `${SHEEN}, radial-gradient(60% 79% at 90% 19%, rgba(31,122,85,.90), rgba(31,122,85,0)), rgb(15,61,46)`,
  frozen: 'radial-gradient(56% 36% at -6% 89%, rgba(255,255,255,.45), rgba(255,255,255,0)), linear-gradient(140deg, rgba(255,255,255,.60) 0%, rgba(255,255,255,0) 40%, rgba(51,56,66,.08) 72%), rgb(229,229,229)',
};
// PaymentCard: Thumbnail (Figma, local, Dec 8, 2026): the card design at Size/32 × Size/20 next to the card name in a
// Table cell or a list row, so people find a card by its colour. Decorative: the name next to it is the accessible text.
// Frozen Graphite and Sand turn silver, as the PaymentCard does.
export function CardThumb({ design = 'graphite', frozen }) {
  const d = frozen && (design === 'graphite' || design === 'sand') ? 'frozen' : design;
  return <span className="lh-card-thumb" aria-hidden="true" style={{ background: DESIGN_BG[d] }} />;
}

const SWATCH_HEX = { graphite: '#1a1a1a', sand: '#fef3c7', aurora: '#2b1065', photo: '#2f8f9d', forest: '#0f3d2e' };

// Serenity ColorSwatchPicker: the card designs, each swatch drawn with its design; the design's name is the description.
export function SwatchPicker({ label, designs, value, onChange }) {
  const current = designs.find((d) => d.id === value);
  const byHex = Object.fromEntries(designs.map((d) => [SWATCH_HEX[d.id], d.id]));
  return (
    <div className="srn-field">
      <span className="text-label-medium srn-field-label" id="swatch-label">{label}</span>
      <AriaColorSwatchPicker aria-labelledby="swatch-label" aria-describedby="swatch-desc" value={SWATCH_HEX[value]} onChange={(c) => onChange(byHex[c.toString('hex').toLowerCase()] || value)} className="srn-swatches">
        {designs.map((d) => (
          <ColorSwatchPickerItem key={d.id} color={SWATCH_HEX[d.id]} className={({ isSelected, isFocusVisible }) => cx('srn-swatch-item', isSelected && 'is-selected', isFocusVisible && 'effect-focus-neutral')}>
            <ColorSwatch colorName={d.name} className="srn-swatch" style={({ defaultStyle }) => ({ ...defaultStyle, background: DESIGN_BG[d.id] })} />
          </ColorSwatchPickerItem>
        ))}
      </AriaColorSwatchPicker>
      {current && <span id="swatch-desc" className="text-body-medium lh-secondary">{current.name}</span>}
    </div>
  );
}

// PaymentCard (Figma component in the Lighthouse file): design graphite · sand · aurora · photo · forest, isFrozen. Frozen
// turns Graphite and Sand silver; every frozen card carries the Frozen Badge. The company, the type Badge, the number,
// the expiry and the Visa mark; 400 × 252 at most, Corner radius 16.
// status (optional, Cards 1.1 from Dec 10, 2026): the card's status Badge in the top corner of the card instead of the
// page header (Figma PaymentCard, property status; Frozen keeps its own azure Badge there).
const CARD_STATUS_TONE = { Active: 'green', Suspended: 'red', Unavailable: 'neutral' };
export function PaymentCard({ name, last4, design = 'graphite', company = 'Firefly LLC', format = 'Virtual', expiry = '10/27', frozen, shown, status }) {
  const silver = frozen && (design === 'graphite' || design === 'sand');
  const light = silver || design === 'sand';
  const state = frozen ? null : status;
  return (
    <div className={cx('lh-payment-card', light && 'is-light', silver && 'is-silver')} style={{ background: DESIGN_BG[silver ? 'frozen' : design] }} role="img" aria-label={`${name}, ${format.toLowerCase()} card ending ${last4}${frozen ? ', frozen' : state ? `, ${state.toLowerCase()}` : ''}`}>
      <div className="lh-payment-card-top">
        <span className="lh-payment-card-owner"><span className="text-body-strong-medium">{company}</span><span className="lh-payment-card-type text-caption-strong-small">{format}</span></span>
        {frozen && <Badge tone="azure" size="s">Frozen</Badge>}
        {state && <Badge tone={CARD_STATUS_TONE[state] || 'neutral'} size="s">{state}</Badge>}
      </div>
      <span className="lh-payment-card-number num">{shown ? `4242  4242  4242  ${last4}` : `••••  ••••  ••••  ${last4}`}</span>
      <div className="lh-payment-card-bottom"><span className="text-caption-small lh-payment-card-expiry">Valid thru {expiry}</span><VisaMark /></div>
    </div>
  );
}

// Serenity Alert (inline, in a Card or above content): tone icon, the title, the description and an action.
export function Alert({ tone = 'warning', title, children, action }) {
  const icon = { danger: 'close-circle', warning: 'alert-triangle', info: 'info', neutral: 'info', success: 'check-circle' }[tone];
  return (
    <div className={cx('srn-banner', `srn-banner--${tone}`, 'srn-alert')} role={tone === 'danger' ? 'alert' : undefined}>
      <span className="srn-banner-icon" aria-hidden="true"><Icon name={icon} size={20} /></span>
      <div className="srn-banner-text"><p className="text-body-strong-medium srn-banner-title">{title}</p>{children && <p className="text-body-medium srn-banner-desc">{children}</p>}</div>
      {action && <div className="srn-alert-action">{action}</div>}
    </div>
  );
}

export const H2 = ({ children, id }) => <Heading level={2} id={id} className="text-subtitle-small lh-h2">{children}</Heading>;
