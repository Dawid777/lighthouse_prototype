import React from 'react';
import { ProgressBar as AriaProgressBar, Meter as AriaMeter, Label } from 'react-aria-components';
import { cx, Link, ButtonIcon } from './Button.jsx';
import { Icon } from '../icons.jsx';

// Serenity Banner (variant subtle, orientation horizontal): the tone icon, the title and an optional description, on the tone's
// subtle fill with the tone's On colour. Not focusable and never moves focus (Banner § Accessibility); role="alert" only for
// danger, which reports a failure the person has to act on.
const TONE_ICON = { neutral: 'info', info: 'info', success: 'check-circle', warning: 'alert-triangle', danger: 'close-circle' };
export function Banner({ tone = 'neutral', title, children, action, className }) {
  return (
    <div className={cx('srn-banner', `srn-banner--${tone}`, 'motion-enter-fade', className)} role={tone === 'danger' ? 'alert' : undefined}>
      <span className="srn-banner-icon" aria-hidden="true"><Icon name={TONE_ICON[tone]} size={20} /></span>
      <div className="srn-banner-text">
        <p className="text-body-strong-medium srn-banner-title">{title}</p>
        {children && <p className="text-body-medium srn-banner-desc">{children}</p>}
        {action && <div className="srn-banner-action">{action}</div>}
      </div>
    </div>
  );
}

// Serenity Banner as a reminder (Dec 10, 2026): variant solid (stays dark in both themes: Surface/Contrast, Text/StaticWhite),
// orientation horizontal from md (icon, title and description, the Link, the close Button: Icon in one row) and vertical
// below it (the title, the description, then the Link under them; Figma Home 1.0.b 390, Dec 10, 2026), action on (one Link with arrow-right, staticColor=white), isDismissible on
// (Button: Icon xs ghost, staticColor=white, aria-label "Dismiss"). A section labelled by its title; it never takes focus
// when it appears. Enter/Item when it comes, Exit/Item when it is dismissed (Banner § Motion).
export function ReminderBanner({ icon = 'notifications', title, children, link, onDismiss, vertical }) {
  const [leaving, setLeaving] = React.useState(false);
  const id = React.useId();
  const dismiss = () => { setLeaving(true); setTimeout(onDismiss, 200); };
  return (
    <section aria-labelledby={id} className={cx('srn-banner-solid', vertical && 'is-vertical', leaving ? 'motion-exit-item' : 'motion-enter-item')}>
      <span className="srn-banner-solid-icon" aria-hidden="true"><Icon name={icon} size={20} /></span>
      <div className="srn-banner-solid-text">
        <h2 id={id} className="text-label-medium srn-banner-solid-title">{title}</h2>
        {children && <p className="text-body-small srn-banner-solid-desc">{children}</p>}
        {vertical && link && <Link {...link.props} className="srn-banner-solid-link is-below"><span className="lh-widget-link">{link.label}<Icon name="arrow-right" size={16} /></span></Link>}
      </div>
      {!vertical && link && <Link {...link.props} className="srn-banner-solid-link"><span className="lh-widget-link">{link.label}<Icon name="arrow-right" size={16} /></span></Link>}
      {onDismiss && <ButtonIcon size="xs" isSquare={false} aria-label="Dismiss" className="srn-banner-solid-close" onPress={dismiss}><Icon name="close" size={16} /></ButtonIcon>}
    </section>
  );
}

// Serenity ProgressBar over the React Aria ProgressBar: the label (names the action, SR-248) over the track; isIndeterminate
// runs Loop/Slide along the track.
export function ProgressBar({ label, value, isIndeterminate = false }) {
  return (
    <AriaProgressBar value={value} isIndeterminate={isIndeterminate} className="srn-progress">
      {({ percentage }) => (
        <>
          <Label className="text-label-medium srn-progress-label">{label}</Label>
          <span className="srn-progress-track">
            <span className={cx('srn-progress-fill', isIndeterminate && 'motion-loop-slide')} style={isIndeterminate ? undefined : { width: `${percentage}%` }} />
          </span>
        </>
      )}
    </AriaProgressBar>
  );
}

// Serenity Meter (password strength): the label and the value label on one row, the track under them; the fill takes the
// status colour of the value (danger, warning, success) and says it in words too.
export function Meter({ label, value, valueLabel, tone = 'success' }) {
  return (
    <AriaMeter value={value} valueLabel={valueLabel} className="srn-meter">
      {({ percentage, valueText }) => (
        <>
          <span className="srn-meter-row">
            <Label className="text-label-medium">{label}</Label>
            <span className="text-body-medium srn-meter-value">{valueText}</span>
          </span>
          <span className="srn-progress-track"><span className={cx('srn-meter-fill', `srn-meter-fill--${tone}`, 'motion-feedback-value')} style={{ width: `${percentage}%` }} /></span>
        </>
      )}
    </AriaMeter>
  );
}
