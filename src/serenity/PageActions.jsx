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
// An action is { id, label, onPress, icon?, description?, danger?, file? }; `file` makes it a FileTrigger (Upload bill).
export function PageActions({ tools, more = [], secondary, primary }) {
  const roomy = useMedia('(min-width: 768px)') && !IOS;
  const menu = [...(!roomy && secondary ? [secondary] : []), ...more].filter(Boolean);
  const size = roomy ? 'm' : 's';
  const button = (a, solid) => {
    const b = (
      <Button size={size} variant={solid ? undefined : 'outlined'} tone={solid ? undefined : 'secondary'}
        leading={a.icon && !roomy ? <Icon name={a.icon} size={16} /> : undefined}
        onPress={a.file ? undefined : a.onPress}>{a.label}</Button>
    );
    return a.file ? <FileTrigger onSelect={a.onSelect}>{b}</FileTrigger> : b;
  };
  return (
    <>
      {tools}
      {menu.length > 0 && (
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
      )}
      {roomy && secondary && button(secondary, false)}
      {primary && button(primary, true)}
    </>
  );
}
