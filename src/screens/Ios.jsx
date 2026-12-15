import React from 'react';
import { ModalOverlay, Modal as AriaModal, Dialog as AriaDialog, Heading } from 'react-aria-components';
import { useFocusRing } from 'react-aria';
import { Button, ButtonIcon, cx } from '../serenity/Button.jsx';
import { Icon, Jewel } from '../icons.jsx';
import { useStore } from '../data.js';

// The iPhone chrome of the iOS prototype (Figma 👷 Design: iOS app), drawn from the Serenity 2 iOS components: StatusBar,
// Toolbar: Bar, Tabs: Bar, HomeIndicator, BiometricPrompt and Alert. The operating system draws the status bar, the home
// indicator, the Face ID island and the alert on a real iPhone; the prototype draws them so the screens read as the app.

// StatusBar (iphone, horizontal): 9:41, the Dynamic Island and the signal, Wi-Fi and battery glyphs. Decorative.
export function StatusBar() {
  return (
    <div className="ios-status" aria-hidden="true">
      <span className="ios-status-time">9:41</span>
      <span className="ios-island" />
      <span className="ios-status-icons">
        <svg width="18" height="12" viewBox="0 0 18 12"><rect x="0" y="8" width="3" height="4" rx="1" /><rect x="5" y="5.5" width="3" height="6.5" rx="1" /><rect x="10" y="3" width="3" height="9" rx="1" /><rect x="15" y="0" width="3" height="12" rx="1" /></svg>
        <svg width="16" height="12" viewBox="0 0 16 12"><path d="M8 2.6c2.2 0 4.2.8 5.7 2.2l1.2-1.2A9.7 9.7 0 0 0 8 .9 9.7 9.7 0 0 0 1.1 3.6l1.2 1.2A8.1 8.1 0 0 1 8 2.6Zm0 3.3c1.3 0 2.5.5 3.4 1.3l1.2-1.2A6.6 6.6 0 0 0 8 4.2 6.6 6.6 0 0 0 3.4 6l1.2 1.2C5.5 6.4 6.7 5.9 8 5.9Zm0 3.2c.5 0 .9.2 1.2.5L8 10.8 6.8 9.6c.3-.3.7-.5 1.2-.5Z" /></svg>
        <svg width="27" height="13" viewBox="0 0 27 13"><rect x=".5" y=".5" width="23" height="12" rx="3.5" fill="none" stroke="currentColor" strokeOpacity=".4" /><rect x="2" y="2" width="20" height="9" rx="2" /><path d="M25 4.5v4c.8-.3 1.3-1.1 1.3-2s-.5-1.7-1.3-2Z" fillOpacity=".4" /></svg>
      </span>
    </div>
  );
}

// A plain link (hash route) that draws Focus/Neutral as the effect-focus-neutral class while keyboard focus is visible.
function FocusLink({ className, ...props }) {
  const { isFocusVisible, focusProps } = useFocusRing();
  return <a {...props} {...focusProps} className={cx(className, isFocusVisible && 'effect-focus-neutral')} />;
}

// HomeIndicator: the bar at the bottom edge. Decorative.
export function HomeIndicator() {
  return <div className="ios-home-indicator" aria-hidden="true"><span /></div>;
}

// Toolbar: Bar (placement top, size s): a glass capsule with Back at the leading edge on a pushed screen, the screen's actions
// in a glass capsule at the trailing edge. The page's own icon actions are lifted into the trailing capsule by CSS (ios.css).
export function Toolbar({ onBack, trailing }) {
  return (
    <div className="ios-toolbar">
      <div className="ios-toolbar-leading">
        {onBack && (
          <span className="ios-capsule effect-elevation-floating">
            <ButtonIcon size="m" isSquare={false} variant="ghost" aria-label="Back" onPress={onBack}><Icon name="chevron-left" size={20} /></ButtonIcon>
          </span>
        )}
      </div>
      <div className="ios-toolbar-trailing">{trailing && <span className="ios-capsule effect-elevation-floating">{trailing}</span>}</div>
    </div>
  );
}

// Tabs: Bar (iphone): Home, Cards, Payments, Activity and More in one glass capsule; the current tab sits on the flat
// Fill/Secondary/Default pill with the filled glyph weight (bold stroke here).
export const TABS = [
  { id: 'home', label: 'Home', icon: 'home', href: '#/home' },
  { id: 'cards', label: 'Cards', icon: 'credit-card', href: '#/cards' },
  { id: 'payments', label: 'Payments', icon: 'send', href: '#/payments' },
  { id: 'activity', label: 'Activity', icon: 'switch-horizontal', href: '#/transactions' },
  { id: 'more', label: 'More', icon: 'more', href: '#/more' },
];
export function TabBar({ current }) {
  return (
    <nav className="ios-tabbar" aria-label="Tabs">
      {/* The pill is one SelectionIndicator that slides to the current tab (Feedback/Indicator). */}
      <ul className="ios-tabbar-capsule effect-elevation-floating motion-feedback-indicator" style={{ '--ios-tab-index': Math.max(0, TABS.findIndex((t) => t.id === current)) }}>
        <li className="ios-tab-indicator" data-motion-part="indicator" aria-hidden="true" />
        {TABS.map((t) => (
          <li key={t.id}>
            <FocusLink href={t.href} className={cx('ios-tab', 'motion-feedback-press', t.id === current && 'is-current')} data-motion-part="item" aria-current={t.id === current ? 'page' : undefined}>
              <Icon name={t.icon} size={22} bold={t.id === current} />
              <span className="ios-tab-label text-caption-strong-xsmall">{t.label}</span>
            </FocusLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

// BiometricPrompt: the Face ID check the operating system draws in the Dynamic Island; the glyph face-id while checking,
// check-circle when the face is recognised. No text on screen (iOS 27); screen readers hear the state.
// Motion (Serenity BiometricPrompt § Motion): the island enters with Enter/Pop and leaves with Exit/Pop; isComplete=on
// swaps the glyph with Feedback/Icon and draws check-circle (check-circle-draw, Duration/Enter/M, Easing/Enter); a failed
// check shakes the glyph (iOS, Feedback/Error) before the island leaves and the Alert asks. The authenticating loop is the
// system's own animation, so the glyph stays still while checking.
const CHECK = 'M6.45833 10.175L8.93333 12.55L13.5417 7.7M17.5 10C17.5 14.1417 14.1417 17.5 10 17.5C5.85833 17.5 2.5 14.1417 2.5 10C2.5 5.85833 5.85833 2.5 10 2.5C14.1417 2.5 17.5 5.85833 17.5 10Z';
export function BiometricPrompt({ state }) {
  if (!state || state === 'failed') return null;
  const done = state === 'done' || state === 'leaving-done';
  const leaving = state.startsWith('leaving');
  const shaking = state === 'shake';
  return (
    <div className="ios-biometric" role="status" aria-live="polite">
      <span className={cx('ios-biometric-island', 'motion-enter-pop', 'motion-exit-pop', leaving && 'is-exiting')}>
        <span className="ios-biometric-shake motion-feedback-error" data-motion-play={shaking || undefined}>
        <span className={cx('ios-biometric-glyph', 'motion-feedback-icon', done && 'is-on')} data-motion-play={done || undefined}>
          <span data-motion-part="off"><Icon name="face-id" size={72} /></span>
          <span data-motion-part="on">
            {done && (
              <svg width={72} height={72} viewBox="0 0 20 20" fill="none" aria-hidden="true" focusable="false" className="ios-check-draw">
                <path d={CHECK} pathLength="1" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </span>
        </span>
        </span>
      </span>
      <span className="lh-visually-hidden">{done ? 'Face ID recognised' : shaking ? 'Face ID didn’t recognise you' : 'Checking Face ID'}</span>
    </div>
  );
}

// Alert: the operating system's alert, a short question, a message and two capsule buttons side by side over the Scrim;
// orientation vertical stacks three buttons, the action first and Cancel last (Serenity Alert § orientation).
export function Alert({ isOpen, title, children, cancel, action, onCancel, onAction, other, onOther, orientation = 'horizontal' }) {
  const vertical = orientation === 'vertical';
  return (
    <ModalOverlay isOpen={isOpen} isDismissable={false} className={cx('srn-modal-overlay', 'ios-alert-overlay', 'motion-enter-scrim', 'motion-exit-scrim')}>
      <AriaModal className={cx('ios-alert', 'effect-elevation-floating', 'motion-enter-pop', 'motion-exit-pop')}>
        <AriaDialog role="alertdialog" className="ios-alert-dialog">
          <div className="ios-alert-content">
            <Heading slot="title" className="text-subtitle-small">{title}</Heading>
            <p className="text-body-medium lh-secondary">{children}</p>
          </div>
          {vertical ? (
            <div className="ios-alert-actions ios-alert-actions--vertical">
              <Button size="l" autoFocus onPress={onAction}>{action}</Button>
              {other && <Button size="l" variant="solid" tone="secondary" onPress={onOther}>{other}</Button>}
              <Button size="l" variant="solid" tone="secondary" onPress={onCancel}>{cancel}</Button>
            </div>
          ) : (
            <div className="ios-alert-actions">
              <Button size="l" variant="solid" tone="secondary" onPress={onCancel}>{cancel}</Button>
              <Button size="l" autoFocus onPress={onAction}>{action}</Button>
            </div>
          )}
        </AriaDialog>
      </AriaModal>
    </ModalOverlay>
  );
}

// A full-screen step of the iOS sign-up and sign-in (Figma iOS 3.0.d, 3.2): the logo, the title, a line and the actions.
function Screen({ title, description, children }) {
  return (
    <main id="main" tabIndex={-1} className="ios-screen">
      <div className="ios-screen-column motion-navigate-fade">
        <span className="ios-screen-jewel" aria-hidden="true"><Jewel size={32} /></span>
        <div className="ios-screen-heading">
          <h1 className="text-subtitle-large">{title}</h1>
          {description && <p className="text-body-medium lh-secondary">{description}</p>}
        </div>
        <div className="ios-screen-actions">{children}</div>
      </div>
    </main>
  );
}

// 3.0.d Turn on Face ID: offered once the code is confirmed. Face ID unlocks a passkey kept on this iPhone (ADR-0002); Not now
// goes on to identity verification, and Settings can turn it on later.
export function FaceIdSetup({ onTurnOn, busy }) {
  return (
    <Screen title="Sign in with Face ID" description="Next time, just look at your iPhone. Face ID unlocks a passkey that stays on this iPhone. Your face never leaves it.">
      <Button size="l" onPress={onTurnOn} isDisabled={busy} leading={<Icon name="face-id" size={20} />}>Turn on Face ID</Button>
      <Button size="l" variant="ghost" tone="secondary" href="#/verify">Not now</Button>
    </Screen>
  );
}

// 3.2 Welcome back: a returning customer signs in with Face ID; the password is the second way on the same screen
// (BiometricPrompt § Gestures), and another account starts again at Sign in.
export function WelcomeBack({ onFaceId, busy }) {
  return (
    <Screen title="Welcome back" description="m••••@proton.me">
      <Button size="l" onPress={onFaceId} isDisabled={busy} leading={<Icon name="face-id" size={20} />}>Sign in with Face ID</Button>
      <Button size="l" variant="ghost" tone="secondary" href="#/signin">Use your password</Button>
      <Button size="l" variant="ghost" tone="secondary" href="#/signup">Use another account</Button>
    </Screen>
  );
}

// 1.4 More: the person and company, then Business, Account and Support, and Log out (outlined). The prototype adds the map.
const MORE = [
  ['Business', [['Invoices', '#/invoices', 'overdue'], ['Customers', '#/customers'], ['Tasks', '#/tasks', 'todo'], ['Money movement', '#/money-movement']]],
  ['Account', [['Settings', '#/settings'], ['Preferences', '#/settings/preferences'], ['Privacy and data', '#/settings/privacy']]],
  ['Support', [['Help', '#/help']]],
  ['Prototype', [['Prototype map', '#/map']]],
];
export function More({ onLogout }) {
  // The same numbers as the pages themselves: overdue invoices and the To do column of Tasks.
  const { state } = useStore();
  const count = { overdue: [state.invoices.filter((i) => i.status === 'overdue').length, 'overdue'], todo: [state.tasks.filter((t) => t.status === 'To do').length, 'to do'] };
  return (
    <div className="ios-more">
      <h1 className="text-subtitle-large srn-page-title ios-more-title">More</h1>
      <FocusLink href="#/settings" className="ios-row motion-feedback-hover">
        <span className="ios-row-text"><span className="text-body-large">Dawid</span><span className="text-body-medium lh-secondary">Firefly LLC</span></span>
        <Icon name="chevron-right" size={20} />
      </FocusLink>
      {MORE.map(([group, rows]) => (
        <section key={group} className="ios-more-group" aria-labelledby={`more-${group}`}>
          <h2 id={`more-${group}`} className="text-body-medium lh-secondary ios-more-group-title">{group}</h2>
          <ul className="ios-more-list">
            {rows.map(([label, href, meta]) => (
              <li key={label}>
                <FocusLink href={href} className="ios-row motion-feedback-hover">
                  <span className="text-body-large">{label}</span>
                  <span className="ios-row-trailing">{count[meta]?.[0] > 0 && <span className="text-body-medium lh-secondary num">{count[meta].join(' ')}</span>}<Icon name="chevron-right" size={20} /></span>
                </FocusLink>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <Button size="l" variant="outlined" tone="secondary" onPress={onLogout} className="ios-more-logout">Log out</Button>
    </div>
  );
}
