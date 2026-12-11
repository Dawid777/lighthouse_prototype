import React from 'react';
import { Disclosure as AriaDisclosure, DisclosurePanel, Heading, Button as AriaButton } from 'react-aria-components';
import { cx } from './Button.jsx';
import { Icon } from '../icons.jsx';

// Serenity PageControl with its PageIndicators: the step dots of a full-focus flow (SR-150), centred in the top bar. The dots
// are not buttons here (the steps run in order), so the control is one image of the progress with a text name.
export function PageControl({ count, current }) {
  return (
    <div className="srn-page-control" role="img" aria-label={`Step ${current} of ${count}`}>
      {Array.from({ length: count }, (_, i) => (
        <span key={i} className={cx('srn-page-indicator', 'motion-feedback-indicator', i + 1 === current && 'is-current')} />
      ))}
    </div>
  );
}

// Serenity MediaFrame, media on: the Lighthouse brand image (30.6 in Figma, a lighthouse whose tower is a rolled banknote),
// Corner radius/Container/L, ratio 4:5 beside the form and 16:9 under it; 16:9 has its own landscape crop so the lantern stays in.
// The brand image is lit (Figma, Sign up, Brand image: animated lighthouse, "Lighthouse beams turning", 1134:8181): two beams
// turn without stopping, both sides grow and shrink together, the lantern flares when a beam faces the viewer and a warm wash on
// the wall follows; one turn per 8 s (2 × Duration/Loop/Glow), decorative, still under reduced motion. The image and the light
// sit on one stage that covers the frame like object-fit: cover, so the light stays on the lantern at every frame size.
const BRAND_SRC = { '4:5': '/brand-coin-banknote-lighthouse.jpg', '16:9': '/brand-coin-banknote-lighthouse-wide.jpg' };
export function MediaFrame({ src, ratio = '4:5', className }) {
  const brand = !src;
  src = src || BRAND_SRC[ratio] || BRAND_SRC['4:5'];
  const img = <img src={src} alt="" className="srn-media-img" />;
  return (
    <div className={cx('srn-media-frame', `srn-media-frame--${ratio.replace(':', '-')}`, className)}>
      {brand ? (
        <div className="lh-brand-stage">
          {img}
          <div className="lh-brand-light theme-light" aria-hidden="true">
            <span className="lh-brand-wash" />
            <span className="lh-brand-halo lh-brand-halo--end" />
            <span className="lh-brand-halo lh-brand-halo--start" />
            <span className="lh-brand-beam lh-brand-beam--end" />
            <span className="lh-brand-beam lh-brand-beam--start" />
            <span className="lh-brand-glow" />
          </div>
        </div>
      ) : img}
    </div>
  );
}

// Serenity CheckItem: a check icon and one line.
export function CheckItem({ children, size = 'm' }) {
  return (
    <li className={cx('srn-check-item', size === 'l' ? 'text-body-large' : 'text-body-medium')}>
      <span className="srn-check-icon" aria-hidden="true"><Icon name="check" size={16} /></span>
      <span>{children}</span>
    </li>
  );
}
export function CheckList({ children }) {
  return <ul className="srn-check-list">{children}</ul>;
}

// Serenity Disclosure over the React Aria Disclosure: the trigger row with the chevron (Feedback/Rotate) and the panel
// (Expand/Height).
export function Disclosure({ title, children, defaultExpanded }) {
  return (
    <AriaDisclosure className="srn-disclosure" defaultExpanded={defaultExpanded}>
      <Heading level={3} className="srn-disclosure-heading">
        <AriaButton slot="trigger" className={({ isFocusVisible }) => cx('srn-disclosure-trigger', 'text-body-strong-medium', 'motion-feedback-hover', isFocusVisible && 'effect-focus-neutral')}>
          <span className="srn-disclosure-title">{title}</span>
          <span className="srn-disclosure-chevron motion-feedback-rotate" aria-hidden="true"><Icon name="chevron-down" size={16} /></span>
        </AriaButton>
      </Heading>
      <DisclosurePanel className="srn-disclosure-panel motion-expand-height">
        <div className="text-body-medium srn-disclosure-body">{children}</div>
      </DisclosurePanel>
    </AriaDisclosure>
  );
}
