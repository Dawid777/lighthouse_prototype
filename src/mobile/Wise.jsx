import React, { useState } from 'react';
import { Button as AriaButton, Link as AriaLink } from 'react-aria-components';
import { Button, cx } from '../serenity/Button.jsx';
import { EmptyState } from '../serenity/Content.jsx';
import { toast } from '../serenity/Overlays.jsx';
import { Icon } from '../icons.jsx';
import { total } from '../data.js';
import { fmt } from '../format.js';
import { useApp, Screen, Group, Row, Money, Circle, IconBtn, Search, Skeleton, focusRing } from './kit.jsx';
import { TxRow, PEOPLE, invTotal } from './Money.jsx';

// The Wise look of the iOS app (Dec 17, 2026), after the Wise iOS screens on Mobbin. The content is laid out again for a
// phone, with one job per screen:
// - Home: the balance, three actions (Send, Add money, Request), the accounts as tiles, one task and the latest payments.
//   Nothing else. Insights sits behind a small button by the balance, the profile behind the photo.
// - Cards: the card and what to do with it.
// - Recipients: the people you pay. Tap one to send.
// - Payments: bills, invoices, customers and expenses, moving money and account details, as plain rows.
// - Your account (the photo on Home): inbox, tasks, help and the settings, in one list.
// The other screens are the iOS app 2.0 with wise.css.

const ME = '/assets/avatar.jpg';

export function WiseHome() {
  const app = useApp();
  const { state, dispatch } = app;
  const load = app.preset.load;
  const empty = load === 'empty';
  const task = state.tasks.find((t) => t.status === 'To do');
  const todo = state.tasks.filter((t) => t.status === 'To do').length;
  return (
    <div className="m-screen w-home">
      <div className="m-scroll" id="main" tabIndex={0} role="region" aria-label="Home">
        <div className="w-top">
          <AriaLink href="#/more" aria-label="Your account" className={(s) => cx('w-avatar motion-feedback-press', focusRing(s))}><img src={ME} alt="" /></AriaLink>
          <IconBtn icon="bell" label="Inbox, 3 new" badge className="is-plate" onPress={() => app.go('#/notifications')} />
        </div>
        <div className="w-balance">
          <h1 className="text-body-medium m-secondary">Total balance · USDC</h1>
          <div className="w-balance-row">
            {load === 'loading' ? <span className="w-balance-value num">…</span> : <Money value={empty || load === 'error' ? 0 : total(state)} className="w-balance-value" />}
            <IconBtn icon="chart-line-up" label="Insights" size={16} className="is-plate" onPress={() => app.go('#/insights')} />
          </div>
        </div>
        <div className="w-pills">
          <Button size="m" variant="solid" tone="primary" isDisabled={empty} onPress={() => app.open('send')}>Send</Button>
          <Button size="m" variant="outlined" tone="secondary" onPress={() => app.open('add')}>Add money</Button>
          <Button size="m" variant="outlined" tone="secondary" onPress={() => app.open('invoice-new')}>Request</Button>
        </div>
        {load === 'error' ? (
          <EmptyState size="m" icon="cloud-off" title="We couldn’t load your money" description="Your money is safe. Check your connection and try again."
            action={<Button size="m" variant="outlined" tone="secondary" onPress={() => toast('Trying again')}>Try again</Button>} />
        ) : load === 'loading' ? <Skeleton rows={5} /> : <>
          <div className="w-accounts" role="group" aria-label="Your accounts">
            {state.accounts.map((a) => (
              <AriaLink key={a.id} href={`#/accounts/${a.id}`} className={(s) => cx('w-tile motion-feedback-press', focusRing(s))}>
                <span className="w-tile-top"><Circle icon={a.id === 'reserve' ? 'vault' : 'wallet'} /><span className="text-body-strong-large">{a.name}</span></span>
                <span className="w-tile-end"><span className="text-body-small m-secondary">USDC · ••{a.last4}</span><Money value={empty ? 0 : a.balance} className="w-tile-value" /></span>
              </AriaLink>
            ))}
          </div>
          {!empty && task && !state.dismissed?.[task.id] && (
            <Group title="Tasks" link={todo > 1 ? `All ${todo}` : undefined} href="#/tasks" plain>
              <section className="m-ask" aria-label="Needs you">
                <div className="m-ask-top">
                  <Circle icon={task.icon} />
                  <div className="m-ask-text"><h3 className="text-body-strong-medium">{task.title}</h3><p className="text-body-small m-secondary">{task.meta} · about 2 minutes</p></div>
                  <IconBtn icon="close" label="Dismiss" size={16} className="is-plate" onPress={() => dispatch({ type: 'reminder-dismiss', id: task.id })} />
                </div>
                <div className="m-ask-actions"><Button size="m" onPress={() => app.open('task', { id: task.id })}>{task.action === 'upload' ? 'Upload document' : 'Review'}</Button></div>
              </section>
            </Group>
          )}
          {empty ? (
            <EmptyState size="m" icon="inbox" title="No money yet" description="Add money from your bank or a wallet. It shows up here as soon as it arrives."
              action={<Button size="m" onPress={() => app.open('add')}>Add money</Button>} />
          ) : (
            <Group title="Transactions" link="See all" href="#/activity">
              {state.transactions.slice(0, 4).map((t) => <TxRow key={t.id} t={t} withDay />)}
            </Group>
          )}
        </>}
      </div>
    </div>
  );
}

export function Recipients() {
  const app = useApp();
  const [q, setQ] = useState('');
  const people = PEOPLE.filter((p) => !q || p.full.toLowerCase().includes(q.toLowerCase()));
  return (
    <Screen title="Recipients" actions={<IconBtn icon="plus" label="Send to someone new" onPress={() => app.open('send')} />}>
      <Search label="Search recipients" value={q} onChange={setQ} placeholder="Name" />
      {people.length ? (
        <Group title={q ? 'Results' : 'Recent'}>
          {people.map((p) => <Row key={p.id} leading={<Circle photo={p.photo} />} title={p.full} sub="Lighthouse account" chevron onPress={() => app.open('send', { to: p })} />)}
        </Group>
      ) : <EmptyState size="m" icon="search" title="No one by that name" description="Check the spelling, or send to someone new." action={<Button size="m" variant="outlined" tone="secondary" onPress={() => app.open('send')}>Send to someone new</Button>} />}
    </Screen>
  );
}

export function PaymentsHub() {
  const app = useApp();
  const { state } = app;
  const owed = state.invoices.filter((i) => i.status === 'unpaid' || i.status === 'overdue');
  const overdueInv = owed.filter((i) => i.status === 'overdue').length;
  const toPay = state.bills.filter((b) => (b.group === 'inbox' || b.group === 'approval') && b.status !== 'Draft');
  const lateBills = toPay.filter((b) => b.tone === 'red').length;
  return (
    <Screen title="Payments">
      <Group title="Pay and get paid">
        <Row leading={<Circle icon="receipt" />} title="Bills" sub={toPay.length ? `${toPay.length} to pay · ${fmt(toPay.reduce((s, b) => s + b.amount, 0))}` : 'Nothing to pay'} note={lateBills ? `${lateBills} overdue` : undefined} noteTone="red" chevron href="#/bills" />
        <Row leading={<Circle icon="file" />} title="Invoices" sub={owed.length ? `${owed.length} unpaid · ${fmt(owed.reduce((s, i) => s + invTotal(i), 0))}` : 'All paid'} note={overdueInv ? `${overdueInv} overdue` : undefined} noteTone="red" chevron href="#/invoices" />
        <Row leading={<Circle icon="users" />} title="Customers" sub="Who you invoice" chevron href="#/customers" />
        <Row leading={<Circle icon="tag" />} title="Expenses" sub="Receipts and categories" chevron href="#/expenses" />
      </Group>
      <Group title="Move your money">
        <Row leading={<Circle icon="transfer" />} title="Between your accounts" sub="Operating and Reserve" chevron onPress={() => app.open('move')} />
        <Row leading={<Circle icon="arrow-down-left" />} title="Request money" sub="An invoice with a payment link" chevron onPress={() => app.open('invoice-new')} />
      </Group>
      <Group title="Account details">
        {state.accounts.map((a) => <Row key={a.id} leading={<Circle icon={a.id === 'reserve' ? 'vault' : 'wallet'} />} title={a.name} sub={`USDC · ••${a.last4}`} chevron href={`#/accounts/${a.id}`} />)}
      </Group>
    </Screen>
  );
}

export function WiseProfile() {
  const app = useApp();
  const { state } = app;
  const todo = state.tasks.filter((t) => t.status === 'To do').length;
  return (
    <Screen title="Your account" largeTitle={false} back>
      <div className="w-profile">
        <Circle photo={ME} size="xl" />
        <h2 className="w-profile-name">{state.settings.first} {state.settings.last}</h2>
        <span className="text-body-medium m-secondary">Firefly LLC</span>
      </div>
      <Group title="Your account">
        <Row leading={<Circle icon="bell" />} title="Inbox" note="3 new" chevron href="#/notifications" />
        <Row leading={<Circle icon="check-circle" />} title="Tasks" note={todo ? `${todo} to do` : undefined} noteTone="amber" chevron href="#/tasks" />
        <Row leading={<Circle icon="chart-line-up" />} title="Insights" chevron href="#/insights" />
        <Row leading={<Circle icon="info" />} title="Help" chevron href="#/help" />
      </Group>
      <Group title="Settings">
        <Row leading={<Circle icon="user" />} title="Your details" sub="Name, email and address" chevron href="#/settings/account" />
        <Row leading={<Circle icon="shield" />} title="Security" sub="Face ID and devices" chevron href="#/settings/security" />
        <Row leading={<Circle icon="bell" />} title="Notifications" sub="What we tell you about" chevron href="#/settings/notifications" />
        <Row leading={<Circle icon="settings" />} title="Appearance" sub="Light, dark or as your phone" chevron href="#/settings/appearance" />
        <Row leading={<Circle icon="lock" />} title="Privacy and data" chevron href="#/settings/privacy" />
      </Group>
      <Button size="l" variant="outlined" tone="secondary" onPress={() => { toast('Logged out'); app.go('#/lock'); }}>Log out</Button>
    </Screen>
  );
}

export const WISE_TAB = { home: 'home', accounts: 'home', notifications: 'home', insights: 'home', activity: 'home', cards: 'cards', recipients: 'recipients', payments: 'payments', bills: 'payments', invoices: 'payments', customers: 'payments', expenses: 'payments' };

export function WiseTabBar({ current }) {
  const tabs = [['home', 'Home', 'home'], ['cards', 'Cards', 'credit-card'], ['recipients', 'Recipients', 'users'], ['payments', 'Payments', 'transfer']];
  return (
    <div className="m-tabbar w-tabbar">
      <nav className="w-tabs" aria-label="Main">
        {tabs.map(([id, label, icon]) => (
          <AriaLink key={id} href={`#/${id}`} aria-current={current === id ? 'page' : undefined} className={(s) => cx('w-tab text-caption-strong-xsmall motion-feedback-press', focusRing(s))}>
            <Icon name={icon} size={24} bold={current === id} /><span>{label}</span>
          </AriaLink>
        ))}
      </nav>
    </div>
  );
}
