import React from 'react';
import { Button as AriaButton } from 'react-aria-components';
import { cx } from './Button.jsx';
import { Icon } from '../icons.jsx';

// Serenity StepList and Step (get_component "StepList", "Step"; beta): the step bar of a task of three to seven stages. React
// Aria has no Steps component, so this is the WAI pattern the component page names: a nav with an aria-label around an ol;
// aria-current="step" on the current step; a completed step is a link back to it (Tab moves between those links, no arrow keys).
// Marker: Size/24 circle with the number, the check on Fill/Inverse/Default when complete; the connector is a Separator, Stroke/Strong
// after a completed step. Label: Label/Medium, Label/Strong/Medium on the current step.
export function StepList({ label, steps, current, onStep }) {
  const at = steps.findIndex((s) => s.id === current);
  return (
    <nav aria-label={label} className="srn-steplist">
      <ol className="srn-steplist-list">
        {steps.map((s, i) => {
          const complete = i < at;
          const isCurrent = i === at;
          const marker = (
            <span className={cx('srn-step-marker', 'text-label-small', complete && 'is-complete', isCurrent && 'is-current')} aria-hidden="true">
              {complete ? <Icon name="check" size={16} /> : i + 1}
            </span>
          );
          const text = <span className={cx(isCurrent ? 'text-label-strong-medium' : 'text-label-medium', 'srn-step-label')}>{s.label}</span>;
          return (
            <li key={s.id} className={cx('srn-step', complete && 'is-complete', isCurrent && 'is-current')} aria-current={isCurrent ? 'step' : undefined}>
              <span className="srn-step-head">
                {complete && onStep
                  ? <AriaButton className={({ isFocusVisible }) => cx('srn-step-link', 'is-link', 'motion-feedback-hover', isFocusVisible && 'effect-focus-neutral')} onPress={() => onStep(s.id)}>{marker}{text}<span className="lh-visually-hidden">, done</span></AriaButton>
                  : <span className="srn-step-link">{marker}{text}</span>}
              </span>
              {i < steps.length - 1 && <span className={cx('srn-step-connector', complete && 'is-complete')} aria-hidden="true" />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
