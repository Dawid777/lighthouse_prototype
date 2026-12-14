import React from 'react';
import {
  TextField as AriaTextField, NumberField as AriaNumberField, Select as AriaSelect, RadioGroup, Radio, Checkbox as AriaCheckbox,
  Label, Input, TextArea as AriaTextArea, Group, Text, FieldError, Button as AriaButton, SelectValue, Popover, ListBox, ListBoxItem,
  DatePicker as AriaDatePicker, I18nProvider, DateInput, DateSegment, Dialog as AriaDialog, Calendar as AriaCalendar, CalendarGrid, CalendarCell, Heading,
  CalendarGridHeader, CalendarHeaderCell, CalendarGridBody, CalendarStateContext,
} from 'react-aria-components';
import { cx } from './Button.jsx';
import { Icon } from '../icons.jsx';
import { useMedia } from '../hooks.js';
import { IOS } from '../platform.js';
import { Sheet, Dialog as SheetDialog } from './Overlays.jsx';

// Shared parts of every field (Label, Description, FieldError): Serenity Label is Label/Medium, Description and FieldError Body/Small.
function FieldLabel({ children, optional }) {
  return (
    <Label className="text-label-medium srn-field-label">
      {children}{optional && <span className="srn-field-optional"> (optional)</span>}
    </Label>
  );
}
function FieldFoot({ description, errorMessage }) {
  return (
    <>
      {description && <Text slot="description" className="srn-field-description text-body-small">{description}</Text>}
      <FieldError className="srn-field-error text-body-small">{errorMessage}</FieldError>
    </>
  );
}
// The InputGroup box: Surface/Default, Stroke/Control, Field/Default effect, the focus ring while focus is inside.
const groupClass = (size) => ({ isFocusWithin, isInvalid }) => cx(
  'srn-field-group', `srn-size-${size}`,
  isFocusWithin ? (isInvalid ? 'effect-focus-danger' : 'effect-focus-neutral') : (isInvalid ? 'effect-field-invalid' : 'effect-field-default'),
);

// Serenity TextField over the React Aria TextField (get_component "TextField"): label, description, size, isInvalid with the
// FieldError, a Suffix after the value. Feedback/Error plays once on a failed submit (playError).
export function TextField({ label, optional, description, size = 's', errorMessage, suffix, prefix, trailing, inputRef, playError, placeholder, className, inputClassName, ...props }) {
  return (
    <AriaTextField {...props} className={cx('srn-field', 'motion-feedback-error', className)} data-motion-play={playError || undefined}>
      <FieldLabel optional={optional}>{label}</FieldLabel>
      <Group className={groupClass(size)}>
        {prefix}
        <Input ref={inputRef} placeholder={placeholder} className={cx('srn-input', 'text-body-large', inputClassName)} />
        {suffix && <span className="srn-field-suffix text-body-medium">{suffix}</span>}
        {trailing}
      </Group>
      <FieldFoot description={description} errorMessage={errorMessage} />
    </AriaTextField>
  );
}

// Serenity NumberField over the React Aria NumberField, steppers off, with a text Suffix (the currency code).
export function NumberField({ label, optional, description, size = 's', errorMessage, suffix, inputRef, playError, placeholder, className, ...props }) {
  return (
    <AriaNumberField {...props} className={cx('srn-field', 'motion-feedback-error', className)} data-motion-play={playError || undefined}>
      <FieldLabel optional={optional}>{label}</FieldLabel>
      <Group className={groupClass(size)}>
        <Input ref={inputRef} placeholder={placeholder} className="srn-input text-body-large num" />
        {suffix && <span className="srn-field-suffix text-body-medium">{suffix}</span>}
      </Group>
      <FieldFoot description={description} errorMessage={errorMessage} />
    </AriaNumberField>
  );
}

// Serenity TextArea over the React Aria TextField with a TextArea.
export function TextArea({ label, optional, description, errorMessage, placeholder, className, rows = 2, inputClassName, ...props }) {
  return (
    <AriaTextField {...props} className={cx('srn-field', className)}>
      <FieldLabel optional={optional}>{label}</FieldLabel>
      <Group className={({ isFocusWithin }) => cx('srn-field-group', 'srn-field-group--area', isFocusWithin ? 'effect-focus-neutral' : 'effect-field-default')}>
        <AriaTextArea placeholder={placeholder} rows={rows} className={cx('srn-input', 'srn-textarea', 'text-body-large', inputClassName)} />
      </Group>
      <FieldFoot description={description} errorMessage={errorMessage} />
    </AriaTextField>
  );
}

// Serenity Select over the React Aria Select: the trigger is the field box with the chevron (Feedback/Rotate); the list is
// a ListBox in a Popover with Enter/Pop.
export function Select({ label, optional, items, size = 's', className, placeholder = 'Select one', errorMessage, description, ...props }) {
  return (
    <AriaSelect {...props} placeholder={placeholder} className={cx('srn-field', className)}>
      <FieldLabel optional={optional}>{label}</FieldLabel>
      <AriaButton className={({ isFocusVisible }) => cx('srn-field-group', 'srn-select-trigger', `srn-size-${size}`, 'motion-feedback-hover', isFocusVisible ? (props.isInvalid ? 'effect-focus-danger' : 'effect-focus-neutral') : (props.isInvalid ? 'effect-field-invalid' : 'effect-field-default'))}>
        <SelectValue className="srn-input text-body-large" />
        <span className="srn-select-chevron motion-feedback-rotate" aria-hidden="true"><Icon name="chevron-right" size={16} /></span>
      </AriaButton>
      <Popover offset={4} className="srn-popover srn-popover--list effect-elevation-overlay motion-enter-pop motion-exit-pop">
        <ListBox className="srn-listbox">
          {items.map((raw) => { const it = typeof raw === 'string' ? { id: raw, label: raw } : raw; return (
            <ListBoxItem key={it.id} id={it.id} textValue={it.label} className={({ isFocused, isSelected }) => cx('srn-listbox-item', 'text-body-medium', isFocused && 'is-focused', isSelected && 'is-selected')}>
              {it.label}
            </ListBoxItem>
          ); })}
        </ListBox>
      </Popover>
      <FieldFoot description={description} errorMessage={errorMessage} />
    </AriaSelect>
  );
}

// Serenity SelectBoxGroup (single, horizontal) over the React Aria RadioGroup: each SelectBox is a Radio drawn as a card
// with a label and a description; the selected box has the 2 px Stroke/Inverse/Default border (Feedback/Select).
export function SelectBoxGroup({ label, options, orientation = 'horizontal', errorMessage, className, ...props }) {
  return (
    <RadioGroup {...props} orientation={orientation} className={cx('srn-field', className)}>
      {label && <FieldLabel>{label}</FieldLabel>}
      <div className={cx('srn-selectbox-group', orientation === 'vertical' && 'srn-selectbox-group--vertical')}>
        {options.map((o) => (
          <Radio key={o.id} value={o.id} className={({ isFocusVisible }) => cx('srn-selectbox', orientation === 'vertical' && 'srn-selectbox--row', 'motion-feedback-select', 'motion-feedback-press', isFocusVisible && 'effect-focus-neutral')}>
            {o.icon && <span className="srn-selectbox-icon" aria-hidden="true"><Icon name={o.icon} size={24} /></span>}
            <span className="srn-selectbox-text">
              <span className={orientation === 'vertical' ? 'text-body-strong-medium' : 'text-label-strong-small'}>{o.label}</span>
              {o.description && <span className="text-body-small srn-selectbox-desc num">{o.description}</span>}
            </span>
            {orientation === 'vertical' && <span className="srn-radio-mark" aria-hidden="true" />}
          </Radio>
        ))}
      </div>
      <FieldError className="srn-field-error text-body-small">{errorMessage}</FieldError>
    </RadioGroup>
  );
}

// Serenity Checkbox over the React Aria Checkbox: the box (Stroke/Control, Fill/Inverse when selected) and its label.
export function Checkbox({ children, className, ...props }) {
  return (
    <AriaCheckbox {...props} className={({ isFocusVisible }) => cx('srn-checkbox', 'text-body-medium', isFocusVisible && 'is-focus-visible', className)}>
      {({ isSelected, isFocusVisible }) => (
        <>
          <span className={cx('srn-checkbox-box', 'motion-feedback-toggle', isSelected && 'is-selected')} data-focus-ring={isFocusVisible || undefined} aria-hidden="true">{isSelected && <Icon name="check" size={16} />}</span>
          <span>{children}</span>
        </>
      )}
    </AriaCheckbox>
  );
}

// Serenity OTPField: four OTPCells over one real input (autocomplete one-time-code, numeric), so typing, paste and the SMS
// autofill all work; the cell after the last digit shows the focus while the field has focus.
export function OTPField({ label, description, errorMessage, value, onChange, length = 4, isInvalid, inputRef, playError, autoFocus }) {
  const [focused, setFocused] = React.useState(false);
  return (
    <AriaTextField value={value} onChange={(v) => onChange(v.replace(/\D/g, '').slice(0, length))} isInvalid={isInvalid} autoFocus={autoFocus}
      className={cx('srn-field', 'srn-otp', 'motion-feedback-error')} data-motion-play={playError || undefined}>
      <FieldLabel>{label}</FieldLabel>
      <div className="srn-otp-cells">
        {Array.from({ length }, (_, i) => {
          const isActive = focused && (i === Math.min(value.length, length - 1));
          return <span key={i} aria-hidden="true" data-focus-ring={isActive || undefined} className={cx('srn-otp-cell', 'text-body-large', 'num', isInvalid ? (isActive ? 'effect-focus-danger' : 'effect-field-invalid') : (isActive ? 'effect-focus-neutral' : 'effect-field-default'))}>{value[i] || ''}</span>;
        })}
        <Input ref={inputRef} inputMode="numeric" autoComplete="one-time-code" maxLength={length} className="srn-otp-input"
          onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} />
      </div>
      <FieldFoot description={description} errorMessage={errorMessage} />
    </AriaTextField>
  );
}

// Serenity Calendar (beta; library Token recipe): Previous and Next (Button: Icon ghost secondary s) around the month
// (Body/Strong/Large), the weekday letters in Caption/Medium Text/Tertiary, one CalendarCell per day at Component
// height/Field/S, Gap/2 between rows. Today has a dot, the selected day the black circle (Fill/Inverse/Default), days out
// of bounds Text/Disabled. months=2 shows two months side by side, Gap/24 apart, Previous over the first and Next over the
// second. today: the prototype's own today (its data lives in Oct 2026), so the dot marks that day, not the real one.
function MonthTitle({ offset }) {
  const state = React.useContext(CalendarStateContext);
  const d = state.visibleRange.start.add({ months: offset });
  return <span className="text-body-strong-large srn-calendar-title">{new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(d.toDate('UTC'))}</span>;
}
const navClass = ({ isFocusVisible, isHovered, isDisabled }) => cx('srn-calendar-nav', isHovered && 'is-hovered', isDisabled && 'is-disabled', isFocusVisible && 'effect-focus-neutral');
export function Calendar({ months = 1, today, ...props }) {
  return (
    <AriaCalendar {...props} visibleDuration={{ months }} className={cx('srn-calendar', today && 'has-own-today')}>
      <header className="srn-calendar-head">
        <AriaButton slot="previous" aria-label="Previous month" className={navClass}><Icon name="chevron-left" size={16} /></AriaButton>
        <Heading className="lh-visually-hidden" />
        <div className="srn-calendar-titles">{Array.from({ length: months }, (_, i) => <MonthTitle key={i} offset={i} />)}</div>
        <AriaButton slot="next" aria-label="Next month" className={navClass}><Icon name="chevron-right" size={16} /></AriaButton>
      </header>
      <div className="srn-calendar-months">
        {Array.from({ length: months }, (_, i) => (
          <CalendarGrid key={i} offset={{ months: i }} weekdayStyle="narrow" className="srn-calendar-grid">
            <CalendarGridHeader>{(day) => <CalendarHeaderCell className="text-caption-medium srn-calendar-weekday">{day}</CalendarHeaderCell>}</CalendarGridHeader>
            <CalendarGridBody>
              {(date) => (
                <CalendarCell date={date} data-day-today={today ? (date.compare(today) === 0 || undefined) : undefined}
                  className={({ isSelected, isFocusVisible, isHovered, isPressed, isDisabled, isUnavailable, isOutsideMonth }) => cx('srn-calendar-cell', 'text-body-medium', 'motion-feedback-hover',
                    isSelected && 'is-selected', isHovered && 'is-hovered', isPressed && 'is-pressed', isDisabled && 'is-disabled', isUnavailable && 'is-unavailable', isOutsideMonth && 'is-outside', isFocusVisible && 'effect-focus-neutral')} />
              )}
            </CalendarGridBody>
          </CalendarGrid>
        ))}
      </div>
    </AriaCalendar>
  );
}

// Serenity DatePicker (beta; get_component "DatePicker"): the date as segments in the InputGroup (typed), the calendar
// Button: Icon at the end (aria-label "Calendar"), and the Calendar in a Popover under the field. The segment order follows
// the locale (en-GB in Lighthouse: day, month, year, Monday first), as the Figma field draws it. SR-175: two months from
// 768, one at 390; a press on a day picks it and closes the calendar, no Apply. SR-174: every date field is a DatePicker.
// On the iPhone (a native app, SR-175) the calendar opens in a bottom Sheet titled with the field's label, X at the leading
// edge as every iOS sheet; a press on a day picks it and closes the sheet.
export function DatePicker({ label, optional, description, errorMessage, size = 'l', className, today, ...props }) {
  const two = useMedia('(min-width: 768px)');
  const [open, setOpen] = React.useState(false);
  return (
    <I18nProvider locale="en-GB">
      <AriaDatePicker {...props} {...(IOS ? { isOpen: open, onOpenChange: setOpen } : {})} className={cx('srn-field', 'srn-datepicker', className)}>
        <FieldLabel optional={optional}>{label}</FieldLabel>
        <Group className={groupClass(size)}>
          <DateInput className="srn-input srn-date-input text-body-large num">
            {(seg) => <DateSegment segment={seg} className={({ isPlaceholder, isFocused }) => cx('srn-date-segment', isPlaceholder && 'is-placeholder', isFocused && 'is-focused', seg.type === 'literal' && 'is-literal')} />}
          </DateInput>
          <AriaButton aria-label="Calendar" className={({ isFocusVisible, isHovered }) => cx('srn-date-button', isHovered && 'is-hovered', isFocusVisible && 'effect-focus-neutral')}><Icon name="calendar" size={16} /></AriaButton>
        </Group>
        <FieldFoot description={description} errorMessage={errorMessage} />
        {IOS ? (
          <Sheet position="bottom" isOpen={open} onOpenChange={setOpen} className="srn-sheet--calendar">
            <SheetDialog title={label} className="srn-calendar-sheet"><Calendar months={1} today={today} /></SheetDialog>
          </Sheet>
        ) : (
          <Popover offset={4} placement="bottom start" className="srn-popover srn-popover--calendar effect-elevation-overlay motion-enter-slide motion-exit-slide">
            <AriaDialog className="srn-calendar-dialog" aria-label={label}>
              <Calendar months={two ? 2 : 1} today={today} />
            </AriaDialog>
          </Popover>
        )}
      </AriaDatePicker>
    </I18nProvider>
  );
}
