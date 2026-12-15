import React, { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Dialog as AriaDialog } from 'react-aria-components';
import { cx } from './serenity/Button.jsx';
import { Menu, MenuSection, MenuItem, MenuSeparator, Sheet, Toasts, toast } from './serenity/Overlays.jsx';
import { Sidebar, TopBar, AccountTrigger, NotificationsTrigger, NAV } from './serenity/Navigation.jsx';
import { GlobalSearch } from './serenity/GlobalSearch.jsx';
import { EmptyState } from './serenity/Content.jsx';
import { Home, Placeholder } from './screens/Home.jsx';
import { HomeLab } from './screens/HomeLab.jsx';
import { SendDialog, AddMoneyDialog, ExpenseDialog } from './screens/Flows.jsx';
import { DetailPanel } from './screens/Detail.jsx';
import { SignUp } from './screens/SignUp.jsx';
import { Verify } from './screens/Verify.jsx';
import { PrototypeMap } from './screens/Map.jsx';
import { Cards } from './screens/Cards.jsx';
import { Transactions, TransferDialog } from './screens/Transactions.jsx';
import { Payments, MoneyMovement, MoveMoney } from './screens/Payments.jsx';
import { Invoices } from './screens/Invoices.jsx';
import { Contacts, ToCustomers } from './screens/Contacts.jsx';
import { Tasks, Settings } from './screens/Tasks.jsx';
import { Help, SignIn } from './screens/Help.jsx';
import { StoreContext, initialState, reducer } from './data.js';
import { fmt, signed } from './format.js';

// The screen map of the prototype: one entry per screen and state; its id is what ?screen=<id> opens (the QA uses every id).
// route: the page (and step, the hash #/<route>/<step>); overlay: what is open over it; seed: actions run first; expanded:
// the Sidebar open at 240 px (it starts as the rail); preset: the state a flow starts in. The journey: Sign up → Identity verification → Home → Add money.
export const SCREENS = {
  // Sign up: email or phone (Figma 8:2971)
  signup: { route: 'signup' },
  'signup-phone': { route: 'signup', preset: { contact: '612345' } },
  'signup-country': { route: 'signup', preset: { contact: '612345678', countryOpen: true } },
  'signup-email-taken': { route: 'signup', preset: { contact: 'dawid@firefly.com', step: 'start', errors: { contact: 'This email already has an account. Sign in below.' } } },
  'signup-password': { route: 'signup', step: 'password', preset: { contact: 'amara.okafor@example.com' } },
  'signup-password-weak': { route: 'signup', step: 'password', preset: { contact: 'amara.okafor@example.com', password: 'rainbow1' } },
  'signup-why': { route: 'signup', step: 'password', preset: { contact: 'amara.okafor@example.com', why: true } },
  'signup-creating': { route: 'signup', step: 'password', preset: { contact: 'amara.okafor@example.com', pending: true } },
  'signup-check-email': { route: 'signup', step: 'check-email', preset: { contact: 'amara.okafor@example.com' } },
  'signup-code': { route: 'signup', step: 'code' },
  'signup-code-wrong': { route: 'signup', step: 'code', preset: { code: '2173', step: 'code', errors: { code: 'This code is wrong. Check the SMS or send a new code.' } } },
  'signup-code-incomplete': { route: 'signup', step: 'code', preset: { code: '48', step: 'code', errors: { code: 'Enter all 4 digits.' } } },
  'signup-expired': { route: 'signup', step: 'expired', preset: { contact: 'amara.okafor@example.com' } },
  // Identity verification: ID and selfie (Figma 17:6445)
  verify: { route: 'verify' },
  'verify-document': { route: 'verify', step: 'document' },
  'verify-document-error': { route: 'verify', step: 'document', preset: { docError: 'Choose a document to continue.' } },
  'verify-id-ready': { route: 'verify', step: 'id-ready' },
  'verify-camera': { route: 'verify', step: 'camera' },
  'verify-unreadable': { route: 'verify', step: 'id-ready', preset: { unreadable: true } },
  'verify-selfie': { route: 'verify', step: 'selfie' },
  'verify-face-scan': { route: 'verify', step: 'face-scan' },
  'verify-checking': { route: 'verify', step: 'checking' },
  'verify-done': { route: 'verify', step: 'done' },
  'verify-failed': { route: 'verify', step: 'failed' },
  // Home and its flows
  home: { route: 'home' },
  'home-no-reminder': { route: 'home', preset: { noReminder: true } },
  'home-loading': { route: 'home', preset: { load: 'loading' } },
  'home-empty': { route: 'home', preset: { load: 'empty' } },
  'home-error': { route: 'home', preset: { load: 'error' } },
  'home-after-actions': { route: 'home', seed: [{ type: 'send', from: 'operating', to: 'Maya Chen', value: 420, note: 'Design review' }, { type: 'expense', merchant: 'Uber', value: 32.4, category: 'Travel', note: '' }] },
  'send-form': { route: 'home', overlay: { kind: 'send' } },
  'send-review': { route: 'transactions', step: 'send/alan', preset: { amount: 250, note: 'Design review' }, overlay: { kind: 'send', step: 'review', page: true, draft: { to: 'Alan Rutledge', amount: 250, from: 'operating', note: 'Design review' } } },
  'send-done': { route: 'transactions', step: 'send/alan', preset: { amount: 250, note: 'Design review' }, overlay: { kind: 'send', step: 'done', page: true, draft: { to: 'Alan Rutledge', amount: 250, from: 'operating', note: '' } } },
  // Add money (Figma 545:21868)
  'add-money': { route: 'home', overlay: { kind: 'add-money' } },
  'add-money-wallet': { route: 'home', overlay: { kind: 'add-money', step: 'wallet', preset: { method: 'wallet', address: '0x91C4e2A7b5D03f8C61aE97d02B54c3F1aD8e7B20', wallet: 'Coinbase' } } },
  'add-money-wallet-blocked': { route: 'home', overlay: { kind: 'add-money', step: 'wallet', preset: { method: 'wallet', address: '0x91C4e2A7b5D03f8C61aE97d02B54c3F1aD8edead', wallet: 'Coinbase', blocked: true } } },
  'add-money-network': { route: 'home', overlay: { kind: 'add-money', step: 'network', preset: { confirmed: true } } },
  'add-money-network-other': { route: 'home', overlay: { kind: 'add-money', step: 'network', preset: { network: 'other' } } },
  'add-money-address': { route: 'home', overlay: { kind: 'add-money', step: 'address' } },
  'add-money-address-error': { route: 'home', overlay: { kind: 'add-money', step: 'address', preset: { unavailable: true } } },
  'add-money-bank-terms': { route: 'home', overlay: { kind: 'add-money', step: 'terms', preset: { method: 'bank' } } },
  'add-money-bank': { route: 'home', overlay: { kind: 'add-money', step: 'bank', preset: { method: 'bank' } } },
  'add-money-bank-minimum': { route: 'home', overlay: { kind: 'add-money', step: 'bank', preset: { method: 'bank', amount: 50 } } },
  'add-money-bank-unavailable': { route: 'home', overlay: { kind: 'add-money', step: 'bank', preset: { method: 'bank', noRate: true } } },
  'add-money-bank-details': { route: 'home', overlay: { kind: 'add-money', step: 'details', preset: { method: 'bank' } } },
  'add-money-bank-details-reference': { route: 'home', overlay: { kind: 'add-money', step: 'details', preset: { method: 'bank', reference: true } } },
  'add-money-bank-waiting': { route: 'home', overlay: { kind: 'add-money', step: 'status', preset: { method: 'bank', stage: 'waiting' } } },
  'add-money-bank-converting': { route: 'home', overlay: { kind: 'add-money', step: 'status', preset: { method: 'bank', stage: 'converting' } } },
  'add-money-bank-added': { route: 'home', overlay: { kind: 'add-money', step: 'status', preset: { method: 'bank', stage: 'added' } } },
  'add-money-bank-expired': { route: 'home', overlay: { kind: 'add-money', step: 'expired', preset: { method: 'bank' } } },
  expense: { route: 'home', overlay: { kind: 'expense' } },
  'detail-transaction': { route: 'home', overlay: { kind: 'detail', key: 'tx:t1' } },
  'detail-card': { route: 'home', overlay: { kind: 'detail', key: 'card:c1' } },
  'detail-account': { route: 'home', overlay: { kind: 'detail', key: 'acc:operating' } },
  search: { route: 'home', overlay: { kind: 'search' } },
  drawer: { route: 'home', overlay: { kind: 'drawer' } },
  // App pages (Figma: Cards 25:7122, Transactions 47:9901, Payments 51:5678, Money movement 84:7471, Invoices 55:12505,
  // Tasks 63:5057, Settings 66:5057)
  // Cards (Figma 25:7122): every frame has its preset.
  cards: { route: 'cards' },
  'cards-search': { route: 'cards', preset: { query: 'aws' } },
  'cards-empty': { route: 'cards', preset: { list: 'empty' } },
  'cards-error': { route: 'cards', preset: { list: 'error' } },
  'cards-suspended': { route: 'cards', preset: { status: 'Suspended' } },
  // Filters and sorting, the same on every list (Dec 10, 2026): Dialog: Filters open, filtered, sorted.
  'cards-filters': { route: 'cards', preset: { filtersOpen: true } },
  'cards-sorted': { route: 'cards', preset: { sort: { column: 'Spent', direction: 'descending' } } },
  'cards-cancelled': { route: 'cards', seed: [{ type: 'card-cancel', id: 'c4' }], preset: { toast: ['Card cancelled', 'neutral', { icon: 'notifications', description: 'AWS billing ••0330', quiet: true }] } },
  // A card opens beside the list in a docked panel from 1024 (Figma Cards 1.0.j); its page is #/cards/<id>/overview.
  'card-selected': { route: 'cards', step: 'c3' },
  'card-selected-frozen': { route: 'cards', step: 'c4', seed: [{ type: 'toggle-freeze', id: 'c4' }] },
  'card-detail': { route: 'cards', step: 'c3/overview' },
  'card-frozen': { route: 'cards', step: 'c4/overview', seed: [{ type: 'toggle-freeze', id: 'c4' }] },
  'card-report': { route: 'cards', step: 'c4/overview', preset: { cancel: true } },
  'card-freeze': { route: 'cards', step: 'c4/overview', preset: { dialog: 'freeze' } },
  'card-details-confirm': { route: 'cards', step: 'c4/overview', preset: { confirm: true } },
  'card-details': { route: 'cards', step: 'c4/overview', preset: { dialog: 'reveal' } },
  'card-details-hidden': { route: 'cards', step: 'c4/overview', preset: { dialog: 'reveal', reveal: 'ended' } },
  'card-unavailable': { route: 'cards', step: 'c4/overview', seed: [{ type: 'card-update', id: 'c4', patch: { status: 'Unavailable' } }] },
  'card-replaced': { route: 'cards', step: 'c4r/overview', seed: [{ type: 'card-replace', id: 'c4' }] },
  'card-spend-controls': { route: 'cards', step: 'c4/settings' },
  'card-settings-confirm': { route: 'cards', step: 'c4/settings', preset: { confirm: true } },
  'card-spend-saved': { route: 'cards', step: 'c4/overview', seed: [{ type: 'card-controls', id: 'c4', controls: { perPayment: null, perDay: 500, categories: { travel: true, restaurants: true, software: true, gambling: false, cash: false } } }], preset: { toast: ['Changes saved', 'success', { description: 'AWS billing ••0330', quiet: true }] } },
  'card-saved': { route: 'cards', step: 'c4/overview', preset: { toast: ['Changes saved', 'success', { description: 'AWS billing ••0330', quiet: true }] } },
  'card-edit': { route: 'cards', step: 'c4/settings' },
  'card-new': { route: 'cards', step: 'new' },
  'card-ready': { route: 'cards', step: 'cnew/ready', seed: [{ type: 'card-create', card: { id: 'cnew', name: 'Subscriptions', last4: '4417', type: 'Virtual', kind: 'credit', holder: 'Dawid', balance: 2000, spent: 0, limit: 2000, period: 'Monthly', status: 'Active', account: 'Card float ••6034', created: 'Today', design: 'aurora' } }] },
  'card-transactions': { route: 'cards', step: 'c4/transactions' },
  'card-tx-pending': { route: 'cards', step: 'c4/transactions', overlay: { kind: 'detail', key: 'ctx:ct1:c4' } },
  'card-tx-declined': { route: 'cards', step: 'c4/transactions', seed: [{ type: 'card-category', id: 'c4', category: 'software', on: false }], overlay: { kind: 'detail', key: 'ctx:ct2:c4' } },
  'card-tx-paid': { route: 'cards', step: 'c4/transactions', overlay: { kind: 'detail', key: 'ctx:ct4:c4' } },
  'card-tx-report': { route: 'cards', step: 'c4/transactions', overlay: { kind: 'detail', key: 'ctx:ct4:c4:report' } },
  'card-tx-sent': { route: 'cards', step: 'c4/transactions', overlay: { kind: 'detail', key: 'ctx:ct4:c4:sent' } },
  transactions: { route: 'transactions' },
  'transactions-card-payments': { route: 'transactions', preset: { type: 'Card payment' } },
  'transactions-filters': { route: 'transactions', preset: { filtersOpen: true } },
  'transactions-sorted': { route: 'transactions', preset: { sort: { column: 'Amount', direction: 'descending' } } },
  'transactions-empty': { route: 'transactions', preset: { state: 'empty' } },
  'transactions-error': { route: 'transactions', preset: { state: 'error' } },
  'transactions-bank-pending': { route: 'transactions', preset: { bankPending: true } },
  'transaction-detail': { route: 'transactions', step: 't3' },
  'transaction-failed': { route: 'transactions', step: 't5' },
  'send-money': { route: 'transactions', step: 'send' },
  'send-money-person': { route: 'transactions', step: 'send/alan', preset: { amount: 250, note: 'Design review' } },
  'send-money-over': { route: 'transactions', step: 'send/alan', preset: { amount: 400000 } },
  'send-money-errors': { route: 'transactions', step: 'send', preset: { showErrors: true } },
  'send-money-new': { route: 'transactions', step: 'send', preset: { newOpen: true, query: 'North' } },
  transfer: { route: 'transactions', overlay: { kind: 'transfer' } },
  'transfer-review': { route: 'transactions', overlay: { kind: 'transfer', step: 'review' } },
  payments: { route: 'payments' },
  'payments-approval': { route: 'payments', preset: { view: 'approval' } },
  'payments-scheduled': { route: 'payments', preset: { view: 'scheduled' } },
  'payments-paid': { route: 'payments', preset: { view: 'paid' } },
  'payments-filters': { route: 'payments', preset: { filtersOpen: true } },
  'payments-filtered': { route: 'payments', preset: { filters: { status: ['Overdue'] } } },
  'payments-sorted': { route: 'payments', preset: { sort: { column: 'Amount', direction: 'descending' } } },
  'payment-bill': { route: 'payments', step: 'b1' },
  'payment-bill-due': { route: 'payments', step: 'b4' },
  'payment-bill-scheduled': { route: 'payments', step: 'b8' },
  'payment-bill-paid': { route: 'payments', step: 'b13' },
  'payments-caught-up': { route: 'payments', preset: { state: 'empty' } },
  'payments-error': { route: 'payments', preset: { state: 'error' } },
  'money-movement': { route: 'money-movement' },
  'money-spent': { route: 'money-movement', step: 'spent' },
  'move-money': { route: 'move-money' },
  invoices: { route: 'invoices' },
  // Invoices after Mercury (Figma 1431:28215, Dec 14, 2026): the list's states, the invoice beside the list from 1024 and the
  // full-focus editor (Details, Payment, Review, sent) with its states.
  'invoices-loading': { route: 'invoices', preset: { load: 'loading' } },
  'invoices-empty': { route: 'invoices', preset: { load: 'empty' } },
  'invoices-error': { route: 'invoices', preset: { load: 'error' } },
  'invoice-open': { route: 'invoices', step: 'INV-0013' },
  'invoice-open-overdue': { route: 'invoices', step: 'INV-0011' },
  'invoice-open-paid': { route: 'invoices', step: 'INV-0009' },
  'invoice-mark-paid': { route: 'invoices', step: 'INV-0013', preset: { dialog: 'paid' } },
  'invoice-cancel': { route: 'invoices', step: 'INV-0013', preset: { dialog: 'cancel' } },
  'invoice-new-payment': { route: 'invoices', step: 'new', preset: { step: 'payment' } },
  'invoice-new-review': { route: 'invoices', step: 'new', preset: { step: 'review' } },
  'invoice-new-page-preview': { route: 'invoices', step: 'new', preset: { step: 'review', view: 'page' } },
  'invoice-new-sent': { route: 'invoices', step: 'new', preset: { step: 'sent' } },
  'invoice-new-add-item': { route: 'invoices', step: 'new', preset: { itemOpen: true } },
  'invoice-new-errors': { route: 'invoices', step: 'new', preset: { blank: true, errors: true } },
  'invoice-new-failed': { route: 'invoices', step: 'new', preset: { step: 'review', failed: true } },
  'invoices-filters': { route: 'invoices', preset: { filtersOpen: true } },
  'invoices-filtered': { route: 'invoices', preset: { filters: { status: ['Overdue', 'Waiting'] } } },
  'invoices-sorted': { route: 'invoices', preset: { sort: { column: 'Due', direction: 'ascending' } } },
  'invoice-new': { route: 'invoices', step: 'new' },
  // The invoice's own page (#/invoices/<id>/page; below 1024 also #/invoices/<id>).
  'invoice-unpaid': { route: 'invoices', step: 'INV-0013/page' },
  'invoice-overdue': { route: 'invoices', step: 'INV-0011/page' },
  'invoice-paid': { route: 'invoices', step: 'INV-0009/page' },
  'invoice-draft': { route: 'invoices', step: 'DRAFT-0014/page' },
  'invoice-new-contact': { route: 'invoices', step: 'new/alan-rutledge' },
  // Customers (Figma 👷 Design: Customers): built as Contacts on Dec 11, 2026, renamed Customers on Dec 14, 2026; the contacts-*
  // ids stay as aliases so old links work.
  customers: { route: 'customers' },
  'customers-pay-you': { route: 'customers', step: 'pay-you' },
  'customers-you-pay': { route: 'customers', step: 'you-pay' },
  'customers-search': { route: 'customers', preset: { query: 'north' } },
  'customers-no-results': { route: 'customers', preset: { query: 'Vertex' } },
  'customers-customers': { route: 'customers', step: 'pay-you' },
  'customers-recipients': { route: 'customers', step: 'you-pay' },
  'customers-empty': { route: 'customers', preset: { empty: true } },
  'customer-new': { route: 'customers', preset: { newOpen: true } },
  customer: { route: 'customers', step: 'acme-corp/page' },
  'customer-open': { route: 'customers', step: 'acme-corp' },
  'customer-person': { route: 'customers', step: 'alan-rutledge/page' },
  'customer-northwind': { route: 'customers', step: 'northwind-ltd/page' },
  contacts: { route: 'customers' },
  'contacts-customers': { route: 'customers', step: 'customers' },
  'contacts-recipients': { route: 'customers', step: 'recipients' },
  'contacts-empty': { route: 'customers', preset: { empty: true } },
  'contact-new': { route: 'customers', preset: { newOpen: true } },
  contact: { route: 'customers', step: 'acme-corp' },
  'contact-person': { route: 'customers', step: 'alan-rutledge' },
  'contact-customer': { route: 'customers', step: 'northwind-ltd' },
  reminders: { route: 'invoices', step: 'reminders' },
  tasks: { route: 'tasks' },
  'task-request': { route: 'tasks', step: 'k1' },
  // The same tasks opening in a centred dialog (Figma 1.2.c) instead of the docked panel (1.2.b); the choice lasts the visit.
  'tasks-dialog': { route: 'tasks', preset: { panel: 'dialog' } },
  'task-request-dialog': { route: 'tasks', step: 'k1', preset: { panel: 'dialog' } },
  'task-verify': { route: 'tasks', step: 'k2' },
  'task-activate': { route: 'tasks', step: 'k3' },
  'task-dispute': { route: 'tasks', step: 'k4' },
  'task-review': { route: 'tasks', step: 'k5' },
  'task-deposit': { route: 'tasks', step: 'k7' },
  'task-tax': { route: 'tasks', step: 'k8' },
  'tasks-done': { route: 'tasks', seed: [{ type: 'tasks-clear' }] },
  'tasks-filters': { route: 'tasks', preset: { filtersOpen: true } },
  'tasks-filtered': { route: 'tasks', preset: { filters: { kinds: ['Payment disputes'], statuses: [] } } },
  'tasks-filtered-none': { route: 'tasks', preset: { filters: { kinds: ['Cards'], statuses: ['In review'] } } },
  'tasks-sorted': { route: 'tasks', preset: { sort: { column: 'date', direction: 'ascending' } } },
  settings: { route: 'settings' },
  'settings-account': { route: 'settings', step: 'account' },
  'settings-preferences': { route: 'settings', step: 'preferences' },
  'settings-privacy': { route: 'settings', step: 'privacy' },
  map: { route: 'map' },
  // Help (Figma 👷 Design: Help 1.0–1.4)
  help: { route: 'help' },
  'help-not-sent': { route: 'help', preset: { failed: true } },
  'help-contact': { route: 'help', step: 'contact' },
  'help-contact-waiting': { route: 'help', step: 'contact', preset: { contact: 'waiting' } },
  'help-contact-late': { route: 'help', step: 'contact', preset: { contact: 'late' } },
  'help-contact-resolved': { route: 'help', step: 'contact', preset: { contact: 'resolved' } },
  'help-contact-complaint': { route: 'help', step: 'contact', preset: { contact: 'complaint' } },
  'help-dispute': { route: 'help', step: 'dispute' },
  'help-data': { route: 'help', step: 'data' },
  'help-deposit': { route: 'help', step: 'deposit' },
  // Sign in and recovery (Figma 👷 Design: Sign up, section 2)
  signin: { route: 'signin' },
  'signin-contact': { route: 'signin', preset: { signin: 'contact' } },
  'signin-forgot': { route: 'signin', preset: { signin: 'forgot' } },
  'signin-sent': { route: 'signin', preset: { signin: 'ack' } },
  'signin-confirm': { route: 'signin', preset: { signin: 'confirm' } },
  'recovery-complete': { route: 'signin', preset: { signin: 'done' } },
  'recovery-not-confirmed': { route: 'signin', preset: { signin: 'failed' } },
  'recovery-expired': { route: 'signin', preset: { signin: 'expired' } },
};
const FOCUS_ROUTES = { signup: 'Create account', signin: 'Sign in', verify: 'Verify your identity', map: 'Prototype map' };

const ROUTES = { ...Object.fromEntries(NAV.map((n) => [n.id, n.label])), settings: 'Settings', help: 'Help', 'money-movement': 'Money movement', 'move-money': 'Move money' };
const hashParts = () => (location.hash.replace(/^#\/?/, '').split('?')[0] || 'signup').split('/');
const routeFromHash = () => hashParts()[0];
const stepFromHash = () => hashParts()[1];
const restFromHash = () => hashParts().slice(1);
const storage = {
  get: (k) => { try { return window.localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { window.localStorage.setItem(k, v); } catch { /* storage off: the choice lasts this visit */ } },
};

function useMediaQuery(q) {
  const [m, setM] = useState(() => window.matchMedia(q).matches);
  useEffect(() => { const mq = window.matchMedia(q); const on = () => setM(mq.matches); mq.addEventListener('change', on); return () => mq.removeEventListener('change', on); }, [q]);
  return m;
}

// Feedback/Theme: the theme switches inside a view transition (a cross-fade); at once under reduced motion.
function applyTheme(theme) {
  const root = document.documentElement;
  const set = () => { if (theme === 'system') delete root.dataset.theme; else root.dataset.theme = theme; };
  if ('startViewTransition' in document && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    root.classList.add('motion-feedback-theme');
    const vt = document.startViewTransition(() => flushSync(set));
    vt.ready.catch(() => {}); // skipped when a toast starts its own transition; the theme is set either way
    vt.finished.catch(() => {}).finally(() => root.classList.remove('motion-feedback-theme'));
  } else set();
}

export function App({ initial, initialTheme, lab = false }) {
  const preset = SCREENS[initial] || null;
  const [state, dispatch] = useReducer(reducer, initialState, (s) => (preset?.seed || []).reduce(reducer, s));
  // One store value per state (Dec 11, 2026): a new object on every render made every page using the store render again on
  // each hash change, so opening a row in a long list (Transactions, 58 rows) cost a long task in the middle of the docked
  // panel's slide.
  const store = useMemo(() => ({ state, dispatch }), [state]);
  // A preset writes its route and step into the hash once, so the flows read their step from one place.
  const [route, setRoute] = useState(() => { if (preset) history.replaceState(null, '', `${location.pathname}${location.search}#/${preset.route}${preset.step ? `/${preset.step}` : ''}`); return routeFromHash(); });
  const [step, setStep] = useState(stepFromHash);
  const [rest, setRest] = useState(restFromHash);
  const [overlay, setOverlay] = useState(preset?.overlay || null);
  // The web app starts with the Sidebar as the rail (Dec 10, 2026: Home with the rail is the default Home); the logo or ⌘B
  // opens it, and that choice is kept in the browser (lh.sidebar-v2: a choice kept under the old key belonged to the old
  // default). The Home lab (/home-lab/) keeps the Sidebar open, as its Figma frames draw it.
  const sidebarKey = lab ? 'lh.sidebar' : 'lh.sidebar-v2';
  const [expanded, setExpanded] = useState(() => (preset ? !!preset.expanded : lab ? storage.get(sidebarKey) !== 'rail' : storage.get(sidebarKey) !== 'rail'));
  const [theme, setTheme] = useState(initialTheme || storage.get('lh.theme') || 'light');
  const [scrolled, setScrolled] = useState(false);
  const isCompact = useMediaQuery('(max-width: 1023px)');
  // From 768 a task opens over or beside the board, so the board stays mounted (no page fade) while tasks open and close.
  const isNarrow = useMediaQuery('(max-width: 767px)');
  // A page whose content is a table or a board spans the Pane (SR-019; user, Dec 14, 2026: "do it as Serenity says"):
  // its columns stay as tight as their content and the spare width stays empty at the end of the rows (SR-207). Pages
  // people read or fill in (Home, Money movement, forms, a record's page) keep the 880 column of Lighthouse 2.0.
  const tablePage = route === 'tasks' || (route === 'cards' && rest.length <= 1 && rest[0] !== 'new')
    || (route === 'transactions' && rest.length <= 1 && rest[0] !== 'send') || (route === 'payments' && rest.length <= 1)
    || (route === 'invoices' && rest.length <= 1 && !['new', 'reminders'].includes(rest[0]))
    || (route === 'customers' && rest.length <= 1 && rest[0] !== 'new');
  const mainRef = useRef(null);

  // The last overlay of each kind stays mounted while it closes, so Exit/Dialog, Exit/Sheet and Exit/Scrim can play;
  // each opening gets a new key, so a dialog starts fresh.
  const [last, setLast] = useState(() => (preset?.overlay ? { [preset.overlay.kind]: { ...preset.overlay, n: 0 } } : {}));
  const open = useCallback((o) => { setOverlay(o); setLast((l) => ({ ...l, [o.kind]: { ...o, n: (l[o.kind]?.n ?? 0) + 1 } })); }, []);
  const close = useCallback(() => setOverlay(null), []);
  const isOpen = (kind) => overlay?.kind === kind;

  useEffect(() => {
    let prev = routeFromHash();
    let prevRest = restFromHash();
    const onHash = () => {
      const r = routeFromHash();
      const nextRest = restFromHash();
      // Opening and closing a task keeps the board where it was: no jump to the top, focus goes to the task (Tasks).
      // The same for a card in the docked panel from 1024 (Cards 1.0.j): the list stays, focus goes to the panel.
      const listOrPanel = (x) => x.length <= 1 && x[0] !== 'new';
      const invListOrPanel = (x) => x.length <= 1 && !['new', 'reminders', 'customers'].includes(x[0]);
      const inTasks = (r === 'tasks' && prev === 'tasks' && window.matchMedia('(min-width: 768px)').matches)
        || (r === 'cards' && prev === 'cards' && listOrPanel(nextRest) && listOrPanel(prevRest) && window.matchMedia('(min-width: 1024px)').matches)
        || (r === 'invoices' && prev === 'invoices' && invListOrPanel(nextRest) && invListOrPanel(prevRest) && window.matchMedia('(min-width: 1024px)').matches);
      prev = r;
      prevRest = nextRest;
      setRoute(r);
      setStep(stepFromHash());
      setRest(restFromHash());
      setOverlay((o) => (o?.kind === 'drawer' || FOCUS_ROUTES[r] ? null : o));
      if (inTasks) return;
      requestAnimationFrame(() => (mainRef.current || document.getElementById('main'))?.focus({ preventScroll: true }));
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  useEffect(() => { if (!lab) document.title = `${FOCUS_ROUTES[route] || ROUTES[route] || 'Not found'} · Lighthouse`; }, [route, lab]);
  // The Home lab (/home-lab/) holds only the dashboard: every other page opens in the web app at /.
  useEffect(() => { if (lab && route !== 'home') location.replace(`/${location.hash}`); }, [lab, route]);
  const goStep = useCallback((r) => (s) => { location.hash = `#/${r}${s && s !== 'start' ? `/${s}` : ''}`; }, []);
  const goSignup = useCallback((s) => goStep('signup')(s), [goStep]);
  const goVerify = useCallback((s) => goStep('verify')(s), [goStep]);
  useEffect(() => { if (!isCompact && overlay?.kind === 'drawer') close(); }, [isCompact, overlay, close]);
  useEffect(() => { const on = () => setScrolled(window.scrollY > 0); window.addEventListener('scroll', on, { passive: true }); return () => window.removeEventListener('scroll', on); }, []);

  const toggleSidebar = useCallback(() => setExpanded((e) => { storage.set(sidebarKey, e ? 'rail' : 'expanded'); return !e; }), [sidebarKey]);
  const chooseTheme = (t) => { setTheme(t); storage.set('lh.theme', t); applyTheme(t); };

  // ⌘K / Ctrl+K and / open search; ⌘B / Ctrl+B toggles the Sidebar (Sidebar § Interaction).
  useEffect(() => {
    const onKey = (e) => {
      const mod = e.metaKey || e.ctrlKey;
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable;
      if (mod && e.key.toLowerCase() === 'k') { e.preventDefault(); setOverlay((o) => (o?.kind === 'search' ? null : { kind: 'search' })); }
      else if (e.key === '/' && !typing && !overlay) { e.preventDefault(); setOverlay({ kind: 'search' }); }
      else if (mod && e.key.toLowerCase() === 'b' && !isCompact) { e.preventDefault(); toggleSidebar(); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [overlay, isCompact, toggleSidebar]);

  const searchGroups = [
    { name: 'Go to', items: NAV.map((n) => ({ id: `go-${n.id}`, label: n.label, run: () => { location.hash = `#/${n.id}`; } })) },
    { name: 'Actions', items: [
      { id: 'act-send', label: 'Send money', run: () => { location.hash = '#/transactions/send'; } },
      { id: 'act-add', label: 'Add money', run: () => open({ kind: 'add-money' }) },
      { id: 'act-expense', label: 'Submit an expense', run: () => open({ kind: 'expense' }) },
      { id: 'act-transfer', label: 'Move money', run: () => open({ kind: 'transfer' }) },
      { id: 'act-card', label: 'New card', run: () => { location.hash = '#/cards/new'; } },
      { id: 'act-invoice', label: 'New invoice', run: () => { location.hash = '#/invoices/new'; } },
      { id: 'go-mm', label: 'Money movement', run: () => { location.hash = '#/money-movement'; } },
      { id: 'go-move', label: 'Move money', run: () => { location.hash = '#/move-money'; } },
      { id: 'go-customers', label: 'Customers', run: () => { location.hash = '#/customers'; } },
      { id: 'go-settings', label: 'Settings', run: () => { location.hash = '#/settings'; } },
      { id: 'go-help', label: 'Get help', run: () => { location.hash = '#/help'; } },
      { id: 'go-preferences', label: 'Preferences', run: () => { location.hash = '#/settings/preferences'; } },
      { id: 'go-privacy', label: 'Privacy and data', run: () => { location.hash = '#/settings/privacy'; } },
    ] },
    { name: 'Transactions', items: state.transactions.map((t) => ({ id: `tx-${t.id}`, label: t.name, meta: signed(t.amount), run: () => open({ kind: 'detail', key: `tx:${t.id}` }) })) },
    { name: 'Cards', items: state.cards.map((c) => ({ id: `card-${c.id}`, label: `${c.name} ••${c.last4}`, meta: fmt(c.balance), run: () => open({ kind: 'detail', key: `card:${c.id}` }) })) },
    { name: 'Accounts', items: state.accounts.map((a) => ({ id: `acc-${a.id}`, label: a.name, meta: fmt(a.balance), run: () => open({ kind: 'detail', key: `acc:${a.id}` }) })) },
  ];

  // The Account Menu (Figma Settings 1.0.e Account menu): the company and role as the section title, Settings, Preferences,
  // Privacy and data, Help and Log out. The prototype adds the Prototype map and the theme (Auto, Light, Dark, as in Settings).
  const accountMenu = (
    <Menu aria-label="Account" onAction={(k) => {
      if (k === 'settings') location.hash = '#/settings';
      else if (k === 'preferences') location.hash = '#/settings/preferences';
      else if (k === 'privacy') location.hash = '#/settings/privacy';
      else if (k === 'help') location.hash = '#/help';
      else if (k === 'logout') { toast('Logged out'); location.hash = '#/signup'; }
    }}>
      <MenuSection title={<span className="text-caption-strong-small">Firefly LLC</span>}>
        <MenuItem id="settings">Settings</MenuItem>
        <MenuItem id="preferences">Preferences</MenuItem>
        <MenuItem id="privacy">Privacy and data</MenuItem>
        <MenuItem id="help">Help</MenuItem>
        <MenuItem id="map" href="#/map">Prototype map</MenuItem>
      </MenuSection>
      <MenuSeparator />
      <MenuSection title={<span className="text-caption-strong-small">Theme</span>} selectionMode="single" selectedKeys={[theme]} onSelectionChange={(keys) => { const [k] = [...keys]; if (k) chooseTheme(k); }}>
        <MenuItem id="system">Auto</MenuItem>
        <MenuItem id="light">Light</MenuItem>
        <MenuItem id="dark">Dark</MenuItem>
      </MenuSection>
      <MenuSeparator />
      <MenuItem id="logout">Log out</MenuItem>
    </Menu>
  );
  const notifications = <EmptyState size="s" icon="inbox" title="You're all caught up" description="New activity will show up here." />;

  const sidebarProps = { route, onSearch: () => open({ kind: 'search' }), isSearchOpen: overlay?.kind === 'search', currentHref: route === 'help' ? '#/none' : route === 'transactions' && rest[0] === 'send' ? '#/payments' : undefined };

  // Full-focus routes (SR-150): Sign up, Sign in, Identity verification and the prototype map draw no Sidebar and no TopBar.
  // The invoice editor (Invoices after Mercury, Dec 14, 2026) is full focus too: no Sidebar, no TopBar (SR-150 kind of flow).
  if (route === 'invoices' && rest[0] === 'new') {
    return (
      <StoreContext.Provider value={store}>
        <a className="lh-skip text-body-medium" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }}>Skip to content</a>
        <main id="main" tabIndex={-1} className="lh-focus-main"><Invoices parts={rest} preset={preset && preset.route === 'invoices' ? preset.preset : undefined} /></main>
        <Toasts />
      </StoreContext.Provider>
    );
  }
  if (FOCUS_ROUTES[route]) {
    const flowPreset = preset && preset.route === route ? preset.preset || {} : {};
    return (
      <StoreContext.Provider value={store}>
        <a className="lh-skip text-body-medium" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }}>Skip to content</a>
        {route === 'signup' && <SignUp step={step || 'start'} preset={flowPreset} go={goSignup} />}
        {route === 'verify' && <Verify step={step || 'start'} preset={flowPreset} go={goVerify} account={<AccountTrigger placement="bottom end">{accountMenu}</AccountTrigger>} />}
        {route === 'map' && <PrototypeMap screens={SCREENS} />}
        {route === 'signin' && <SignIn preset={flowPreset} />}
        <Toasts />
      </StoreContext.Provider>
    );
  }

  return (
    <StoreContext.Provider value={store}>
      <a className="lh-skip text-body-medium" href="#main" onClick={(e) => { e.preventDefault(); mainRef.current?.focus(); }}>Skip to content</a>
      <div className={`lh-app${expanded ? '' : ' is-rail'}`}>
        {!isCompact && (
          <nav className="lh-sidebar motion-expand-width" aria-label="Main navigation" data-expanded={expanded || undefined}>
            <Sidebar {...sidebarProps} isExpanded={expanded} size="m" onToggle={toggleSidebar}
              accountMenu={<AccountTrigger placement="top start">{accountMenu}</AccountTrigger>} />
          </nav>
        )}
        {isCompact && (
          <TopBar onMenu={() => open({ kind: 'drawer' })} onSearch={() => open({ kind: 'search' })} isMenuOpen={overlay?.kind === 'drawer'} isScrolled={scrolled}
            notifications={<NotificationsTrigger>{notifications}</NotificationsTrigger>}
            account={<AccountTrigger placement="bottom end">{accountMenu}</AccountTrigger>} />
        )}
        <main id="main" ref={mainRef} tabIndex={-1} className="lh-main">
          <div className="lh-pane">
            {/* The page keeps its key while an item opens beside it or over it (Cards, Tasks; Dec 11, 2026 also Transactions and
                Payments), so the list is not mounted again with the page fade: only the docked panel slides in. */}
            <div key={(route === 'tasks' && !isNarrow) || (route === 'cards' && !isCompact && rest.length <= 1 && rest[0] !== 'new') || (route === 'transactions' && rest[0] !== 'send') || route === 'payments' || (route === 'invoices' && !isCompact && rest.length <= 1 && !['new', 'reminders', 'customers'].includes(rest[0])) || (route === 'customers' && !isCompact && rest[1] !== 'page') ? route : `${route}/${rest.join('/')}`} className={cx('lh-page', 'motion-navigate-fade', tablePage && 'lh-page--table')}>
              {route === 'home' ? (lab ? <HomeLab open={open} /> : <Home open={open} preset={preset && preset.route === 'home' ? preset.preset : undefined} />)
                : route === 'cards' ? <Cards parts={rest} preset={preset && preset.route === 'cards' ? preset.preset : undefined} open={open} />
                : route === 'transactions' ? <Transactions parts={rest} open={open} preset={preset && preset.route === 'transactions' ? preset.preset : undefined} />
                : route === 'payments' ? <Payments parts={rest} preset={preset && preset.route === 'payments' ? preset.preset : undefined} />
                : route === 'money-movement' ? <MoneyMovement parts={rest} open={open} />
                : route === 'move-money' ? <MoveMoney open={open} />
                : route === 'invoices' ? <Invoices parts={rest} preset={preset && preset.route === 'invoices' ? preset.preset : undefined} />
                : route === 'customers' ? <Contacts parts={rest} preset={preset && preset.route === 'customers' ? preset.preset : undefined} />
                : route === 'contacts' ? <ToCustomers parts={rest} />
                : route === 'tasks' ? <Tasks parts={rest} preset={preset && preset.route === 'tasks' ? preset.preset : undefined} />
                : route === 'settings' ? <Settings parts={rest} theme={theme} onTheme={chooseTheme} />
                : route === 'help' ? <Help parts={rest} preset={preset && preset.route === 'help' ? preset.preset || {} : {}} />
                : <Placeholder title={ROUTES[route] || 'Not found'} />}
            </div>
          </div>
          {/* The second Pane of the shell: an aside a page puts beside itself (Tasks, docked panel, Figma 1.2.b). */}
          <div id="lh-aside" className="lh-aside-slot" />
        </main>
      </div>

      {/* Phone drawer (Sidebar recipe): a Sheet from the start edge over the Scrim, holding the Sidebar at size l, expanded. */}
      <Sheet position="start" size="l" isOpen={isOpen('drawer')} onOpenChange={(o) => !o && close()} className="srn-sheet--drawer">
        <AriaDialog aria-label="Main navigation" className="lh-drawer">
          <Sidebar {...sidebarProps} isExpanded size="l" inDrawer onClose={close} onNavigate={close}
            onSearch={() => open({ kind: 'search' })} />
        </AriaDialog>
      </Sheet>

      <GlobalSearch isOpen={isOpen('search')} onOpenChange={(o) => !o && close()} groups={searchGroups} />
      {last.send && <SendDialog key={`send-${last.send.n}`} isOpen={isOpen('send')} onClose={close} from={last.send.from} initialStep={last.send.step} initialDraft={last.send.draft}
        onBack={last.send.page ? close : undefined} onDone={last.send.page ? () => { close(); location.hash = '#/home'; } : undefined} />}
      {last['add-money'] && <AddMoneyDialog key={`add-${last['add-money'].n}`} isOpen={isOpen('add-money')} onClose={close} initialStep={last['add-money'].step} preset={last['add-money'].preset} />}
      {last.transfer && <TransferDialog key={`tr-${last.transfer.n}`} isOpen={isOpen('transfer')} onClose={close} initialStep={last.transfer.step} />}
      {last.expense && <ExpenseDialog key={`exp-${last.expense.n}`} isOpen={isOpen('expense')} onClose={close} />}
      {last.detail && <DetailPanel key={`detail-${last.detail.n}`} isOpen={isOpen('detail')} detail={last.detail.key} onClose={close} onAction={open} isCompact={isCompact} />}
      <Toasts />
    </StoreContext.Provider>
  );
}
