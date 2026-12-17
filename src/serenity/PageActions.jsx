import React from 'react';
import { MenuTrigger, FileTrigger } from 'react-aria-components';
import { Button, ButtonIcon } from './Button.jsx';
import { Popover, Menu, MenuItem } from './Overlays.jsx';
import { Icon } from '../icons.jsx';
import { useMedia } from '../hooks.js';
import { IOS } from '../platform.js';
import { HeaderCompact } from './headerFit.js';

// PageHeader actions (Dec 10, 2026, decision of 11:20pm: one order on every screen):
// [primary, solid] [secondary, outlined] [tool icons: Search, Filters, Share] [More ⋯ last].
// One primary and at most one secondary per screen; everything else sits in More. This departs from SR-200 and SR-276
// (Serenity puts the create action last on a list); SR-217 already puts More last on a record page.
// Below 768 and on iPhone the secondary moves to the top of More, the primary stays; so does it when the PageHeader has no
// room for it beside the view switch (HeaderCompact, decision 1A, Dec 14, 2026).
// An action is { id, label, onPress, icon?, description?, danger?, file? }; `file` makes it a FileTrigger (Upload bill).
// The icon shows only in More; the header buttons are text only, as in Figma.
export function PageActions({ tools, more = [], secondary, primary }) {
  const roomy = useMedia('(min-width: 768px)') && !IOS && !React.useContext(HeaderCompact);
  // Below 768 the primary action is a round solid Button: Icon (its label stays as the name), so the title and the actions
  // always fit one line (user, decision 2A, Dec 15, 2026; Customers had it since Dec 14). A docked panel keeps the label.
  const phone = !useMedia('(min-width: 768px)');
  const menu = [...(!roomy && secondary ? [secondary] : []), ...more].filter(Boolean);
  const size = roomy ? 'm' : 's';
  // iPhone (Dec 11, 2026): every header action is a Button: Icon in the Toolbar: Bar trailing capsule (ios.css lifts the
  // icon-only actions there), in the same order: the primary first, the tools, More last; the secondary sits in More.
  const iconOf = (a) => a.icon || { send: 'send', new: 'plus', upload: 'upload', move: 'switch-horizontal', edit: 'edit', remind: 'notifications' }[a.id] || 'plus';
  const button = (a, solid) => {
    if (IOS) {
      const i = <ButtonIcon size="m" isSquare={false} aria-label={a.label} onPress={a.file ? undefined : a.onPress}><Icon name={iconOf(a)} size={20} /></ButtonIcon>;
      return a.file ? <FileTrigger onSelect={a.onSelect}>{i}</FileTrigger> : i;
    }
    if (solid && phone) {
      const i = <ButtonIcon size="s" variant="solid" tone="primary" isSquare={false} aria-label={a.label} onPress={a.file ? undefined : a.onPress}><Icon name={iconOf(a)} size={16} /></ButtonIcon>;
      return a.file ? <FileTrigger onSelect={a.onSelect}>{i}</FileTrigger> : i;
    }
    const b = (
      <Button size={size} variant={solid ? undefined : 'outlined'} tone={solid ? undefined : 'secondary'}
        onPress={a.file ? undefined : a.onPress}>{a.label}</Button>
    );
    return a.file ? <FileTrigger onSelect={a.onSelect}>{b}</FileTrigger> : b;
  };
  const moreMenu = menu.length > 0 && (
    <MenuTrigger>
      <ButtonIcon size="s" isSquare={false} aria-label="More"><Icon name="more" size={16} /></ButtonIcon>
      <Popover placement="bottom end" className="srn-popover--menu">
        <Menu aria-label="More" onAction={(k) => menu.find((a) => a.id === k)?.onPress?.()}>
          {menu.map((a) => (
            <MenuItem key={a.id} id={a.id} description={a.description} className={a.danger ? 'is-danger' : undefined}
              leading={a.icon ? <Icon name={a.icon} size={16} /> : undefined}>{a.label}</MenuItem>
          ))}
        </Menu>
      </Popover>
    </MenuTrigger>
  );
  return (
    <>
      {primary && button(primary, true)}
      {roomy && secondary && <span data-secondary="" style={{ display: 'contents' }}>{button(secondary, false)}</span>}
      {tools}
      {moreMenu}
    </>
  );
}
