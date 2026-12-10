import React from 'react';
import { MenuTrigger, FileTrigger } from 'react-aria-components';
import { Button, ButtonIcon } from './Button.jsx';
import { Popover, Menu, MenuItem } from './Overlays.jsx';
import { Icon } from '../icons.jsx';
import { useMedia } from '../hooks.js';
import { IOS } from '../platform.js';

// PageHeader actions (Dec 10, 2026, Figma 1440): [tool icons] [More ⋯] [secondary, outlined] [primary, solid, last].
// One primary and at most one secondary per screen; everything else sits in More.
// Below 768 and on iPhone the secondary moves to the top of More, the primary stays (768/390 get their own pass next).
// A record's detail page (`detail`, Dec 10, 2026, decision 1A, SR-217) takes the order of the Serenity detail page instead:
// [primary, solid] [secondary, outlined] [tool icons, e.g. Share] [More ⋯ last]; below 768 the secondary still moves into More.
// An action is { id, label, onPress, icon?, description?, danger?, file? }; `file` makes it a FileTrigger (Upload bill).
// The icon shows only in More; the header buttons are text only, as in Figma.
export function PageActions({ tools, more = [], secondary, primary, detail = false }) {
  const roomy = useMedia('(min-width: 768px)') && !IOS;
  const menu = [...(!roomy && secondary ? [secondary] : []), ...more].filter(Boolean);
  const size = roomy ? 'm' : 's';
  const button = (a, solid) => {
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
  if (detail) {
    return (
      <>
        {primary && button(primary, true)}
        {roomy && secondary && button(secondary, false)}
        {tools}
        {moreMenu}
      </>
    );
  }
  return (
    <>
      {tools}
      {moreMenu}
      {roomy && secondary && button(secondary, false)}
      {primary && button(primary, true)}
    </>
  );
}
