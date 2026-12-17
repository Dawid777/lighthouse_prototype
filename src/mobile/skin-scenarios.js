// The screens and states of the two takes after other products (/ios-10/ Cash App, /ios-11/ Ugly Cash). Plain JS, so the
// QA scripts read it too. Most are the scenarios of /ios-8/ in the groups of each app's own navigation.
import { NEXT_SCREENS } from './next-scenarios.js';
import { CHAT_SCREENS } from './chat-scenarios.js';

const from = (...ids) => ids.map((id) => CHAT_SCREENS[id] || NEXT_SCREENS[id]);
const START = ['Start', from('start', 'signup', 'signup-code', 'signup-faceid', 'verify', 'verify-document', 'verify-camera', 'verify-selfie', 'verify-done', 'lock', 'signin')];
const PEOPLE = ['People and businesses', [{ ...CHAT_SCREENS.pay, label: 'People' }, ...from('pay-business', 'new', 'chat', 'chat-send', 'chat-request', 'chat-empty', 'biz', 'biz-pay', 'biz-new')]];
const CARDS = from('cards', 'card-more', 'card-details', 'card-frozen', 'card-limit', 'card-new', 'card-new-limit');
const PAPER = from('clients', 'invoices', 'invoice', 'invoice-new', 'invoice-new-lines', 'bills', 'bill', 'expenses', 'expenses-empty', 'expense-new');
const ACTIVITY = ['Activity', from('activity', 'activity-in', 'activity-week', 'activity-filters', 'activity-empty', 'tx')];
const MONEY = from('add', 'add-bank', 'add-bank-amount', 'add-bank-min', 'add-bank-details', 'add-bank-expired', 'add-bank-waiting', 'add-bank-converting', 'add-bank-added', 'move', 'needs', 'task', 'profile', 'month', 'details', 'security', 'notify', 'help');
const home = (id, label, preset) => ({ id, label, route: 'home', ...(preset && { preset }) });

export const SKIN_GROUPS = {
  cash: [
    START,
    ['Money', [home('home', 'Money'), home('home-calm', 'Money: an ordinary day, nothing waits', { now: 'none' }), home('home-empty', 'Money: no money yet', { load: 'empty' }), home('home-loading', 'Money: loading', { load: 'loading' }), home('home-error', 'Money: couldn’t load', { load: 'error' }), ...MONEY]],
    ['Pay', [
      { id: 'keypad', label: 'Pay: the amount first', route: 'keypad' }, { id: 'keypad-amount', label: 'Pay: an amount typed', route: 'keypad', preset: { amount: '25' } },
      { id: 'keypad-over', label: 'Pay: more than you have', route: 'keypad', preset: { amount: '20000' } },
      { id: 'keypad-to', label: 'Pay: who and what for', route: 'keypad', preset: { amount: '25' }, overlay: ['k-to', { mode: 'send', amount: '25' }] },
      { id: 'keypad-to-chosen', label: 'Pay: someone chosen', route: 'keypad', preset: { amount: '25' }, overlay: ['k-to', { mode: 'send', amount: '25', to: 'Kristin Watson' }] },
      { id: 'keypad-request', label: 'Request: who and what for', route: 'keypad', preset: { amount: '60' }, overlay: ['k-to', { mode: 'request', amount: '60' }] },
    ]],
    ACTIVITY,
    PEOPLE,
    ['Card', CARDS],
    ['Paperwork', PAPER],
  ],
  ugly: [
    START,
    ['Wallet', [home('home', 'Wallet'), home('home-calm', 'Wallet: an ordinary day, nothing waits', { now: 'none' }), home('home-empty', 'Wallet: no money yet', { load: 'empty' }), home('home-loading', 'Wallet: loading', { load: 'loading' }), home('home-error', 'Wallet: couldn’t load', { load: 'error' }), ...MONEY, ...CARDS]],
    ['Apps', [{ id: 'apps', label: 'Apps', route: 'apps' }, { id: 'apps-held', label: 'Apps: how your money is held', route: 'apps', preset: { held: true } }, ...PAPER, ...PEOPLE[1]]],
    ['Send', [
      { id: 'keypad', label: 'Send: the amount first', route: 'keypad' }, { id: 'keypad-amount', label: 'Send: an amount typed', route: 'keypad', preset: { amount: '25' } },
      { id: 'keypad-over', label: 'Send: more than you have', route: 'keypad', preset: { amount: '20000' } },
      { id: 'keypad-to', label: 'Send: who and what for', route: 'keypad', preset: { amount: '25' }, overlay: ['k-to', { mode: 'send', amount: '25' }] },
      { id: 'keypad-to-chosen', label: 'Send: someone chosen', route: 'keypad', preset: { amount: '25' }, overlay: ['k-to', { mode: 'send', amount: '25', to: 'Kristin Watson' }] },
      { id: 'keypad-request', label: 'Request: who and what for', route: 'keypad', preset: { amount: '60' }, overlay: ['k-to', { mode: 'request', amount: '60' }] },
    ]],
    ['Cashback', [{ id: 'rewards', label: 'Cashback', route: 'rewards' }]],
    ACTIVITY,
  ],
};
export const SKIN_SCREENS = Object.fromEntries(Object.entries(SKIN_GROUPS).map(([k, groups]) => [k, Object.fromEntries(groups.flatMap(([, items]) => items.map((x) => [x.id, x])))]));
