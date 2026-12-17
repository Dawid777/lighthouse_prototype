// The screens and states of the second take of the new iOS app (/ios-8/). Plain JS, so the QA scripts read it too.
import { NEXT_SCREENS } from './next-scenarios.js';

const from = (...ids) => ids.map((id) => NEXT_SCREENS[id]);
const K = 'chat/Kristin%20Watson';
export const CHAT_GROUPS = [
  ['Start', from('start', 'signup', 'signup-code', 'signup-faceid', 'verify', 'verify-document', 'verify-camera', 'verify-selfie', 'verify-done', 'lock', 'signin')],
  ['Home', [
    ...from('home', 'home-empty', 'home-loading', 'home-error'),
    { id: 'home-task', label: 'Home: a task', route: 'home', preset: { now: 'task' } }, { id: 'home-bill', label: 'Home: a late bill', route: 'home', preset: { now: 'bill' } }, { id: 'home-late', label: 'Home: a late invoice', route: 'home', preset: { now: 'late' } }, { id: 'home-month', label: 'Home: nothing waits, the month', route: 'home', preset: { now: 'month' } },
    { id: 'home-tiles', label: 'Home: with Owed to you and To pay (earlier)', route: 'home', preset: { tiles: true } },
    { id: 'who-send', label: 'Send: who', route: 'home', overlay: ['c-who', { mode: 'send' }] }, { id: 'who-request', label: 'Request: who', route: 'home', overlay: ['c-who', { mode: 'request' }] },
    ...from('add', 'add-bank', 'add-bank-amount', 'add-bank-min', 'add-bank-details', 'add-bank-expired', 'add-bank-waiting', 'add-bank-converting', 'add-bank-added', 'move', 'needs', 'task', 'profile', 'month', 'details', 'security', 'notify', 'help'),
  ]],
  ['Activity', [
    { id: 'activity', label: 'Activity', route: 'activity' }, { id: 'activity-in', label: 'Activity: money in', route: 'activity', preset: { kind: 'in' } }, { id: 'activity-week', label: 'Activity: last 7 days', route: 'activity', preset: { when: 'week' } },
    { id: 'activity-filters', label: 'Activity: filters', route: 'activity', preset: { filters: true } }, { id: 'activity-empty', label: 'Activity: nothing yet', route: 'activity', preset: { load: 'empty' } },
    { id: 'tx', label: 'A payment', route: 'activity', overlay: ['n-tx', { id: 't1' }] },
  ]],
  ['Payments', [
    { id: 'pay', label: 'People', route: 'pay' }, { id: 'pay-business', label: 'Businesses', route: 'pay', preset: { view: 'business' } }, { id: 'new', label: 'Someone new', route: 'pay', overlay: ['c-new', { kind: 'business' }] },
    { id: 'chat', label: 'A person: the chat', route: K }, { id: 'chat-send', label: 'A person: send', route: `${K}/send` }, { id: 'chat-request', label: 'A person: request', route: `${K}/request` }, { id: 'chat-empty', label: 'A person: nothing yet', route: 'chat/Priya%20Nair' },
    { id: 'biz', label: 'A business: the ledger', route: 'biz/Northwind%20Ltd' }, { id: 'biz-pay', label: 'A business: pay a bill', route: 'biz/Nano%20Tech%20LLC/pay' }, { id: 'biz-new', label: 'A business: nothing yet', route: 'biz/Globex' },
  ]],
  ['Cards', from('cards', 'card-more', 'card-details', 'card-frozen', 'card-limit', 'card-new', 'card-new-limit')],
  ['Get paid, bills, expenses', from('clients', 'invoices', 'invoice', 'invoice-new', 'invoice-new-lines', 'bills', 'bill', 'expenses', 'expenses-empty', 'expense-new')],
];
export const CHAT_SCREENS = Object.fromEntries(CHAT_GROUPS.flatMap(([, items]) => items.map((x) => [x.id, x])));
