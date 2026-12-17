import React, { useState } from 'react';
import { Button as AriaButton, Link as AriaLink } from 'react-aria-components';
import { Button, cx } from '../serenity/Button.jsx';
import { EmptyState } from '../serenity/Content.jsx';
import { CardThumb } from '../serenity/Data.jsx';
import { toast } from '../serenity/Overlays.jsx';
import { Icon } from '../icons.jsx';
import { total } from '../data.js';
import { fmt } from '../format.js';
import { useApp, Screen, Group, Money, Circle, IconBtn, Skeleton, Keypad, Typed, amountOf, focusRing } from './kit.jsx';
import { TxRow, invTotal } from './Money.jsx';

// The Cash App look of the iOS app (Dec 16, 2026), in the black, white and grey of Serenity: a grey canvas with white,
// raised tiles, one balance card with two wide buttons, a grid of tiles for everything money touches, and Pay as the
// middle tab: an amount on a dark keypad first, then Request or Pay. The other screens are the iOS app 2.0 with cash.css.

function Tile({ href, icon, thumb, label, value, note, noteTone, children }) {
  return (
    <AriaLink href={href} className={(s) => cx('c-tile motion-feedback-press', focusRing(s))}>
      <span className="c-tile-top">{thumb ? <span className="c-tile-thumb"><CardThumb design={thumb.design} frozen={thumb.frozen} /></span> : <Circle icon={icon} tone="sunken" />}<Icon name="chevron-right" size={20} /></span>
      <span className="text-body-medium m-secondary">{label}</span>
      {value != null ? <Money value={value} className="c-tile-value" /> : <span className="c-tile-value num">{children}</span>}
      {note && <span className={cx('text-body-small', noteTone === 'red' ? 'm-danger' : 'm-secondary')}>{note}</span>}
    </AriaLink>
  );
}

export function CashHome() {
  const app = useApp();
  const { state, dispatch } = app;
  const load = app.preset.load;
  const empty = load === 'empty';
  const operating = state.accounts.find((a) => a.id === 'operating');
  const reserve = state.accounts.find((a) => a.id === 'reserve');
  const card = state.cards.find((c) => c.id === 'c3') || state.cards[0];
  const task = state.tasks.find((t) => t.status === 'To do');
  const todo = state.tasks.filter((t) => t.status === 'To do').length;
  const owed = state.invoices.filter((i) => i.status === 'unpaid' || i.status === 'overdue');
  const overdueInv = owed.filter((i) => i.status === 'overdue').length;
  const toPay = state.bills.filter((b) => (b.group === 'inbox' || b.group === 'approval') && b.status !== 'Draft');
  const lateBills = toPay.filter((b) => b.tone === 'red').length;
  const lead = (
    <AriaLink href="#/more" aria-label="Your account" className={(s) => cx('c-me motion-feedback-press', focusRing(s))}>
      <img src="/assets/avatar.jpg" alt="" /><h1 className="text-body-strong-large">Morning, {state.settings.first}</h1>
    </AriaLink>
  );
  const bell = <IconBtn icon="bell" label="Notifications, 3 new" badge className="is-plate" onPress={() => app.go('#/notifications')} />;
  if (load === 'error') {
    return <Screen lead={lead} actions={bell}><EmptyState size="m" icon="cloud-off" title="We couldn’t load your money" description="Your money is safe. Check your connection and try again."
      action={<Button size="m" variant="outlined" tone="secondary" onPress={() => toast('Trying again')}>Try again</Button>} /></Screen>;
  }
  return (
    <Screen lead={lead} actions={bell}>
      <section className="c-balance" aria-label="Balance">
        <div className="c-balance-top">
          <span className="text-body-strong-medium">Balance · USDC</span>
          <IconBtn icon="more" label="More actions" className="is-plate" onPress={() => app.open('actions')} />
        </div>
        {load === 'loading' ? <Skeleton rows={1} /> : <>
          <Money value={empty ? 0 : total(state)} className="c-balance-value" />
          <span className="text-body-medium m-secondary">{empty ? 'Add money to start using your account.' : <><span className="num">{fmt(operating.available)}</span> ready to spend</>}</span>
        </>}
        <div className="c-balance-actions">
          <Button size="l" variant="solid" tone="primary" onPress={() => app.open('add')}>Add money</Button>
          <Button size="l" variant="outlined" tone="secondary" isDisabled={empty} onPress={() => app.open('send')}>Send</Button>
        </div>
      </section>
      {load === 'loading' ? <Skeleton rows={5} /> : <>
        {!empty && task && !state.dismissed?.[task.id] && (
          <section className="m-ask" aria-label="Needs you">
            <div className="m-ask-top">
              <Circle icon={task.icon} tone="amber" />
              <div className="m-ask-text"><h2 className="text-body-strong-medium">{task.title}</h2><p className="text-body-small m-secondary">{task.meta} · about 2 minutes</p></div>
              <IconBtn icon="close" label="Dismiss" size={16} className="is-plate" onPress={() => dispatch({ type: 'reminder-dismiss', id: task.id })} />
            </div>
            <div className="m-ask-actions">
              <Button size="m" onPress={() => app.open('task', { id: task.id })}>{task.action === 'upload' ? 'Upload document' : 'Open'}</Button>
              {todo > 1 && <AriaButton className={(s) => cx('m-link text-body-strong-medium', focusRing(s))} onPress={() => app.go('#/tasks')}>{todo - 1} more to do</AriaButton>}
            </div>
          </section>
        )}
        <div className="c-grid">
          <Tile href="#/accounts/operating" icon="wallet" label="Operating" value={empty ? 0 : operating.balance} note="Everyday money" />
          <Tile href="#/accounts/reserve" icon="vault" label="Reserve" value={empty ? 0 : reserve.balance} note="Set aside" />
          <Tile href="#/cards" thumb={card} label={card.name} value={card.balance} note="Left to spend" />
          <Tile href="#/invoices" icon="file" label="Owed to you" value={owed.reduce((s, i) => s + invTotal(i), 0)} note={overdueInv ? `${overdueInv} overdue` : `${owed.length} invoices`} noteTone={overdueInv ? 'red' : undefined} />
          <Tile href="#/bills" icon="receipt" label="Bills to pay" value={toPay.reduce((s, b) => s + b.amount, 0)} note={lateBills ? `${lateBills} overdue` : `${toPay.length} bills`} noteTone={lateBills ? 'red' : undefined} />
          <Tile href="#/insights" icon="chart-line-up" label={`In, ${state.month.label.split(' ')[0]}`} value={state.month.moneyIn} note={`${fmt(state.month.moneyOut)} out`} />
        </div>
        {empty ? (
          <EmptyState size="m" icon="inbox" title="No money yet" description="Add money from your bank or a wallet. It shows up here as soon as it arrives." />
        ) : <Group title="Latest" link="See all" href="#/activity">{state.transactions.slice(0, 4).map((t) => <TxRow key={t.id} t={t} withDay />)}</Group>}
      </>}
    </Screen>
  );
}

/** Pay, the middle tab: the amount first, on a dark keypad, then Request (an invoice) or Pay (who gets it). */
export function Pay() {
  const app = useApp();
  const available = app.state.accounts.find((a) => a.id === 'operating').available;
  const [text, setText] = useState(app.preset.amount || '');
  const [error, setError] = useState(app.preset.amount ? 'over' : null);
  const value = amountOf(text);
  const pay = () => { if (!value) return setError('empty'); if (value > available) return setError('over'); return app.open('send', { step: 'who', amount: text }); };
  const request = () => (value ? app.open('invoice-new', { draft: { customer: '', items: [['Payment request', 1, value]] } }) : setError('empty'));
  return (
    <div className="c-pay" data-theme="dark">
      <h1 className="c-pay-from text-body-strong-medium">Operating · <span className="num">{fmt(available)}</span> USDC</h1>
      <div className="c-pay-amount">
        <Typed text={text} isInvalid={!!error} />
        <p className={cx('text-body-medium', error ? 'm-error' : 'm-secondary')} role={error ? 'alert' : undefined}>
          {error === 'over' ? 'That’s more than you have ready to spend.' : error === 'empty' ? 'Enter an amount first.' : 'Type an amount, then choose.'}
        </p>
      </div>
      <Keypad value={text} onChange={(v) => { setText(v); setError(null); }} />
      <div className="c-pay-actions">
        <Button size="l" variant="outlined" tone="secondary" onPress={request}>Request</Button>
        <Button size="l" onPress={pay}>Pay</Button>
      </div>
    </div>
  );
}

export function CashTabBar({ current }) {
  const tab = (id, label, icon) => (
    <AriaLink key={id} href={`#/${id}`} aria-current={current === id ? 'page' : undefined} className={(s) => cx('c-tab text-caption-strong-xsmall motion-feedback-press', focusRing(s))}>
      <Icon name={icon} size={24} bold={current === id} /><span>{label}</span>
    </AriaLink>
  );
  return (
    <nav className="c-tabs m-tabbar" aria-label="Main">
      {tab('home', 'Home', 'home')}{tab('cards', 'Cards', 'credit-card')}
      <AriaLink href="#/pay" aria-label="Pay or request" aria-current={current === 'pay' ? 'page' : undefined} className={(s) => cx('c-tab-pay motion-feedback-press', focusRing(s))}><Icon name="send" size={24} /></AriaLink>
      {tab('activity', 'Activity', 'receipt')}{tab('more', 'More', 'menu')}
    </nav>
  );
}
