import React from 'react';
import { ProgressBar as AriaProgressBar, Meter as AriaMeter, Label } from 'react-aria-components';
import { cx, Link, Button, ButtonIcon } from './Button.jsx';
import { Badge } from './Content.jsx';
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

// Serenity Banner as a reminder (Dec 10, 2026): variant solid (stays dark in both themes: Surface/Contrast, Text/StaticWhite)
// or subtle (follows the theme: Surface/Default with Stroke/Subtle, Text/Primary, the description Text/Secondary; Home 1.0.b
// since Dec 10, 2026, decision 1B), orientation horizontal from md (icon, title and description, the Link, the close
// Button: Icon in one row) and vertical below it (the Link first, then the description; the title is not drawn and labels
// the section, Banner § Anatomy), action on (one Link with arrow-right), isDismissible on (Button: Icon xs ghost,
// aria-label "Dismiss"). A section labelled by its title; it never takes focus when it appears. Enter/Item when it comes,
// Exit/Item when it is dismissed (Banner § Motion).
export function ReminderBanner({ icon = 'notifications', title, children, link, onDismiss, vertical, variant = 'solid' }) {
  const [leaving, setLeaving] = React.useState(false);
  const id = React.useId();
  const dismiss = () => { setLeaving(true); setTimeout(onDismiss, 200); };
  return (
    <section aria-labelledby={id} className={cx('srn-banner-solid', variant === 'subtle' && 'is-subtle', vertical && 'is-vertical', leaving ? 'motion-exit-item' : 'motion-enter-item')}>
      <span className="srn-banner-solid-icon" aria-hidden="true"><Icon name={icon} size={20} /></span>
      <div className="srn-banner-solid-text">
        <h2 id={id} className={cx('text-label-medium srn-banner-solid-title', vertical && 'lh-visually-hidden')}>{title}</h2>
        {vertical && link && <Link {...link.props} className="srn-banner-solid-link"><span className="lh-widget-link">{link.label}<Icon name="arrow-right" size={16} /></span></Link>}
        {children && <p className="text-body-small srn-banner-solid-desc">{children}</p>}
      </div>
      {!vertical && link && <Link {...link.props} className="srn-banner-solid-link"><span className="lh-widget-link">{link.label}<Icon name="arrow-right" size={16} /></span></Link>}
      {onDismiss && <ButtonIcon size="xs" isSquare={false} aria-label="Dismiss" className="srn-banner-solid-close" onPress={dismiss}><Icon name="close" size={16} /></ButtonIcon>}
    </section>
  );
}

// Home reminder card (Figma 1.0.b, version J of Dec 11, 2026, after ElevenLabs): a local block on Serenity tokens, as Banner
// has no form with a Badge and a Button. The title with a Badge for the due date, the description under it, an outlined
// secondary Button (the header keeps the one solid primary, SR-023) and a ghost xs dismiss. From 768 one row; on a phone
// the title row wraps, the dismiss sits top right and the Button goes under the description.
export function ReminderCard({ title, badge, children, action, onDismiss, stacked }) {
  const [leaving, setLeaving] = React.useState(false);
  const id = React.useId();
  const dismiss = () => { setLeaving(true); setTimeout(onDismiss, 200); };
  const close = onDismiss && <ButtonIcon size="xs" isSquare={false} aria-label="Dismiss" className="lh-reminder-close" onPress={dismiss}><Icon name="close" size={16} /></ButtonIcon>;
  const button = action && <Button size="s" variant="outlined" tone="secondary" href={action.href} onPress={action.onPress} className="lh-reminder-action">{action.label}</Button>;
  return (
    <section aria-labelledby={id} className={cx('lh-reminder', stacked && 'is-stacked', leaving ? 'motion-exit-item' : 'motion-enter-item')}>
      <div className="lh-reminder-text">
        <div className="lh-reminder-title">
          <h2 id={id} className="text-label-medium">{title}</h2>
          {badge && <Badge size="s">{badge}</Badge>}
        </div>
        {children && <p className="text-body-small lh-reminder-desc">{children}</p>}
        {stacked && button}
      </div>
      {!stacked && button}
      {close}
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
export function Meter({ label, value, valueLabel, tone = 'success', inline, shown }) {
  // inline (Lighthouse table cell, Dec 11, 2026): Meter with label off, a short track and the value at its end on one line;
  // the label stays the accessible name. `shown` is the short value people read in the cell (64%), valueLabel the full one.
  if (inline) {
    return (
      <AriaMeter value={value} valueLabel={valueLabel} aria-label={label} className="srn-meter srn-meter--inline">
        {({ percentage }) => (
          <>
            <span className="srn-progress-track"><span className={cx('srn-meter-fill', `srn-meter-fill--${tone}`, 'motion-feedback-value')} style={{ width: `${percentage}%` }} /></span>
            <span className="srn-meter-value num" aria-hidden="true">{shown}</span>
          </>
        )}
      </AriaMeter>
    );
  }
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
