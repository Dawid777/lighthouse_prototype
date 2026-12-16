import React, { useState } from 'react';
import { Button as AriaButton, Link as AriaLink } from 'react-aria-components';
import { Button, cx } from '../serenity/Button.jsx';
import { EmptyState } from '../serenity/Content.jsx';
import { CardThumb } from '../serenity/Data.jsx';
import { toast } from '../serenity/Overlays.jsx';
import { Icon } from '../icons.jsx';
import { total } from '../data.js';
import { fmt } from '../format.js';
import { useApp, Sheet, Row, Money, Circle, IconBtn, Skeleton, focusRing } from './kit.jsx';
import { TxRow, invTotal } from './Money.jsx';

// The Revolut look of the iOS app (Dec 16, 2026), in the black, white and grey of Serenity: Home opens on a dark hero with
// a soft grey gradient, the balance in the middle, a small Accounts pill and four round glass actions; under it flat white
// cards on a grey canvas (the latest payments, then widgets). Glass with blur on the bars, one compact floating tab bar.
// The other screens are the iOS app 2.0 with revo.css; Pay (the dark keypad) is the middle tab.

function Widget({ href, label, value, note, noteTone, children }) {
  return (
    <AriaLink href={href} className={(s) => cx('r-widget motion-feedback-press', focusRing(s))}>
      <span className="r-widget-head"><span className="text-body-strong-medium">{label}</span><Icon name="chevron-right" size={16} /></span>
      {children}
      <Money value={value} className="r-widget-value" />
      <span className={cx('text-body-small', noteTone === 'red' ? 'm-danger' : 'm-secondary')}>{note}</span>
    </AriaLink>
  );
}

export function RevoHome() {
  const app = useApp();
  const { state, dispatch } = app;
  const load = app.preset.load;
  const empty = load === 'empty';
  const [accounts, setAccounts] = useState(false);
  const operating = state.accounts.find((a) => a.id === 'operating');
  const card = state.cards.find((c) => c.id === 'c3') || state.cards[0];
  const task = state.tasks.find((t) => t.status === 'To do');
  const todo = state.tasks.filter((t) => t.status === 'To do').length;
  const owed = state.invoices.filter((i) => i.status === 'unpaid' || i.status === 'overdue');
  const overdueInv = owed.filter((i) => i.status === 'overdue').length;
  const toPay = state.bills.filter((b) => (b.group === 'inbox' || b.group === 'approval') && b.status !== 'Draft');
  const lateBills = toPay.filter((b) => b.tone === 'red').length;
  const spend = state.spending;
  const action = (icon, label, run, off) => (
    <AriaButton key={label} isDisabled={off} onPress={run} className={(s) => cx('r-action motion-feedback-press', focusRing(s))}>
      <span className="r-action-plate" aria-hidden="true"><Icon name={icon} size={24} /></span><span className="text-label-small">{label}</span>
    </AriaButton>
  );
  return (
    <div className="m-screen r-home">
      <div className="r-statusbg" data-theme="dark" aria-hidden="true" />
      <div className="m-scroll" id="main" tabIndex={0} role="region" aria-label="Home">
        <section className="r-hero" data-theme="dark" aria-label="Balance">
          <div className="r-top">
            <AriaLink href="#/more" aria-label="Your account" className={(s) => cx('r-avatar motion-feedback-press', focusRing(s))}><img src="/assets/avatar.jpg" alt="" /></AriaLink>
            <AriaLink href="#/activity" className={(s) => cx('r-search text-body-medium motion-feedback-press', focusRing(s))}><Icon name="search" size={20} /><span>Search</span></AriaLink>
            <IconBtn icon="chart-line-up" label="Insights" className="r-glass" onPress={() => app.go('#/insights')} />
            <IconBtn icon="bell" label="Notifications, 3 new" badge className="r-glass" onPress={() => app.go('#/notifications')} />
          </div>
          <h1 className="r-hero-label text-body-medium">Total balance · USDC</h1>
          {load === 'loading' ? <span className="r-hero-value num">…</span> : <Money value={empty || load === 'error' ? 0 : total(state)} className="r-hero-value" />}
          <span className="text-body-small r-hero-sub">{empty ? 'Add money to start' : <><span className="num">{fmt(operating.available)}</span> ready to spend</>}</span>
          <AriaButton onPress={() => setAccounts(true)} className={(s) => cx('r-pill text-label-medium motion-feedback-press', focusRing(s))}>Accounts</AriaButton>
          <div className="r-actions">
            {action('plus', 'Add money', () => app.open('add'))}
            {action('send', 'Send', () => app.open('send'), empty)}
            {action('transfer', 'Move', () => app.open('move'), empty)}
            {action('more', 'More', () => app.open('actions'))}
          </div>
        </section>
        <div className="r-body">
          {load === 'error' ? (
            <div className="r-card"><EmptyState size="m" icon="cloud-off" title="We couldn’t load your money" description="Your money is safe. Check your connection and try again."
              action={<Button size="m" variant="outlined" tone="secondary" onPress={() => toast('Trying again')}>Try again</Button>} /></div>
          ) : load === 'loading' ? <div className="r-card r-card--pad"><Skeleton rows={5} /></div> : <>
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
            {empty ? (
              <div className="r-card"><EmptyState size="m" icon="inbox" title="No money yet" description="Add money from your bank or a wallet. It shows up here as soon as it arrives."
                action={<Button size="m" onPress={() => app.open('add')}>Add money</Button>} /></div>
            ) : (
              <section className="r-card" aria-label="Latest payments">
                <ul className="m-list">{state.transactions.slice(0, 3).map((t) => <TxRow key={t.id} t={t} withDay />)}</ul>
                <AriaLink href="#/activity" className={(s) => cx('r-card-foot text-body-strong-medium', focusRing(s))}>See all</AriaLink>
              </section>
            )}
            {!empty && (
              <div className="r-widgets">
                <Widget href="#/cards" label="Cards" value={card.balance} note={`${card.name} · left to spend`}>
                  <span className="r-widget-art"><CardThumb design={card.design} /><CardThumb design="graphite" /><CardThumb design="sand" /></span>
                </Widget>
                <Widget href="#/insights" label="Spent this month" value={state.month.moneyOut} note={state.month.label}>
                  <span className="r-widget-bars" aria-hidden="true">{spend.map((c) => <i key={c.name} style={{ height: `${Math.max(16, c.pct * 2)}%` }} />)}</span>
                </Widget>
                <Widget href="#/invoices" label="Owed to you" value={owed.reduce((s, i) => s + invTotal(i), 0)} note={overdueInv ? `${overdueInv} overdue` : `${owed.length} invoices`} noteTone={overdueInv ? 'red' : undefined} />
                <Widget href="#/bills" label="Bills to pay" value={toPay.reduce((s, b) => s + b.amount, 0)} note={lateBills ? `${lateBills} overdue` : `${toPay.length} bills`} noteTone={lateBills ? 'red' : undefined} />
              </div>
            )}
          </>}
        </div>
      </div>
      <Sheet isOpen={accounts} onClose={() => setAccounts(false)} title="Accounts">
        <ul className="m-list">
          {state.accounts.map((a) => <Row key={a.id} leading={<Circle icon={a.id === 'reserve' ? 'vault' : 'wallet'} />} title={a.name} sub={`USDC · ••${a.last4}`} value={fmt(empty ? 0 : a.balance)} chevron onPress={() => { setAccounts(false); app.go(`#/accounts/${a.id}`); }} />)}
        </ul>
      </Sheet>
    </div>
  );
}

export function RevoTabBar({ current }) {
  const tabs = [['home', 'Home', 'home'], ['cards', 'Cards', 'credit-card'], ['pay', 'Pay', 'send'], ['activity', 'Activity', 'receipt'], ['more', 'More', 'menu']];
  return (
    <div className="m-tabbar r-tabbar">
      <nav className="r-tabs effect-elevation-floating" aria-label="Main">
        {tabs.map(([id, label, icon]) => (
          <AriaLink key={id} href={`#/${id}`} aria-current={current === id ? 'page' : undefined} className={(s) => cx('r-tab text-caption-strong-xsmall motion-feedback-press', focusRing(s))}>
            <Icon name={icon} size={24} bold={current === id} /><span>{label}</span>
          </AriaLink>
        ))}
      </nav>
    </div>
  );
}
