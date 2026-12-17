// The screens and states of the new iOS app with three tabs (/ios-10/): Home, Payments, Cards. Plain JS, so the QA scripts read it too.
// Grouped by the tab a screen belongs to, in the order a person meets them.
import { NEXT_SCREENS } from './next-scenarios.js';
import { CHAT_SCREENS } from './chat-scenarios.js';

const from = (...ids) => ids.map((id) => CHAT_SCREENS[id] || NEXT_SCREENS[id]);
const at = (id, route) => ({ ...NEXT_SCREENS[id], route });
export const THREE_GROUPS = [
  ['Start', from('start', 'signup', 'signup-code', 'signup-faceid', 'verify', 'verify-document', 'verify-camera', 'verify-selfie', 'verify-done', 'lock', 'signin')],
  ['Home', [
    ...from('home', 'home-calm'),
    { id: 'home-month', label: 'Home: the month instead of the latest three', route: 'home', preset: { now: 'none', recent: false } },
    ...from('home-empty', 'home-loading', 'home-error', 'who-send', 'who-request', 'add', 'add-bank', 'add-bank-amount', 'add-bank-min', 'add-bank-details', 'add-bank-expired', 'add-bank-waiting', 'add-bank-converting', 'add-bank-added', 'move', 'needs', 'task', 'profile', 'details', 'security', 'notify', 'help'),
  ]],
  ['Home › Activity', [
    ...from('activity', 'activity-in', 'activity-week', 'activity-filters', 'activity-empty', 'tx'),
    { id: 'activity-more', label: 'Activity: more', route: 'activity', preset: { more: true } },
    at('month', 'activity'),
    ...from('expenses', 'expenses-empty', 'expense-new'),
  ]],
  ['Payments', from('pay', 'pay-business', 'new', 'chat', 'chat-send', 'chat-request', 'chat-empty', 'biz', 'biz-pay', 'biz-new')],
  ['Payments › Get paid and Bills', from('clients', 'invoices', 'invoice', 'invoice-new', 'invoice-new-lines', 'bills', 'bill')],
  ['Cards', from('cards', 'card-more', 'card-details', 'card-frozen', 'card-limit', 'card-new', 'card-new-limit')],
];
export const THREE_SCREENS = Object.fromEntries(THREE_GROUPS.flatMap(([, items]) => items.map((x) => [x.id, x])));
