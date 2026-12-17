// Prototype data and state for Home (values from Figma 1.0.a Home). State lives in memory: a reload resets it.
import { createContext, useContext } from 'react';
import * as seed from './seed.js';

export const initialState = {
  accounts: [
    { id: 'operating', name: 'Operating', last4: '4417', balance: 345730.65, available: 11446.45, inFlight: 1284.2 },
    { id: 'reserve', name: 'Reserve', last4: '9021', balance: 1441630.65 },
  ],
  transactions: seed.transactions,
  cards: seed.cards,
  cardTransactions: seed.cardTransactions,
  bills: seed.bills,
  customers: seed.customers,
  // Customers added from Customers › New customer (Contacts until Dec 14, 2026); the rest of the tab is built from customers, bills and recipients.
  contacts: [],
  invoices: seed.invoices,
  tasks: seed.tasks,
  completedTasks: seed.completedTasks,
  settings: { first: 'Dawid', last: 'Nowak', email: 'dawid@firefly.co', title: 'CEO', phone: '+56 4524 6553 45', country: null, city: null, language: 'English', timeZone: null, newsletter: true, analytics: true, marketing: false },
  month: { label: 'October 2026', moneyIn: 14067.2, moneyOut: 89003.37 },
  balanceSeries: [
    // ends at the Operating balance (345,730.65), as the Figma line since Dec 1, 2026; +4.5% over the 30 days
    { label: 'Oct 6', value: 330730.65 }, { label: 'Oct 11', value: 337730.65 }, { label: 'Oct 16', value: 334730.65 },
    { label: 'Oct 21', value: 342730.65 }, { label: 'Oct 26', value: 339730.65 }, { label: 'Oct 31', value: 345730.65 },
  ],
  spending: [
    { name: 'Withdrawals', pct: 46, color: 'var(--color-chart-categorical-1-default)' },
    { name: 'Other', pct: 23, color: 'var(--color-chart-categorical-2-default)' },
    { name: 'Contractors', pct: 17, color: 'var(--color-chart-categorical-3-default)' },
    { name: 'Software & SaaS', pct: 14, color: 'var(--color-chart-categorical-4-default)' },
  ],
  spendingTotal: 89000,
  expenses: [
    { id: 'e1', merchant: 'Grab', amount: 24.6, category: 'Travel', submitted: 'Today, 9:12am' },
    { id: 'e2', merchant: 'Kopi & Co.', amount: 18.4, category: 'Meals', submitted: 'Yesterday, 1:05pm' },
    { id: 'e3', merchant: 'Popular Bookstore', amount: 42.9, category: 'Office supplies', submitted: 'Oct 28, 2026' },
  ],
  recipients: [
    { id: 'r1', name: 'Acme Corp', amount: 2100, when: 'Aug 26, 2026', count: 4 },
    { id: 'r2', name: 'Northwind Traders', amount: 2300, when: 'Aug 24, 2026', count: 2 },
    { id: 'r3', name: 'Cold Brew Co.', amount: 96, when: 'Aug 18, 2026', count: 6 },
  ],
};

let nextId = 100;
const id = (p) => `${p}${nextId++}`;
const round2 = (n) => Math.round(n * 100) / 100;

export function reducer(state, action) {
  switch (action.type) {
    // a bank transfer whose details were issued: shown in Transactions (Activity on iOS) until the money is added (UX-21)
    case 'bank-pending':
      return { ...state, bankPending: true };
    case 'send': {
      const { from, to, value, note } = action;
      const accounts = state.accounts.map((a) => a.id !== from ? a : { ...a, balance: round2(a.balance - value), ...(a.id === 'operating' ? { available: round2(a.available - value) } : {}) });
      const acc = state.accounts.find((a) => a.id === from);
      return {
        ...state,
        accounts,
        month: { ...state.month, moneyOut: round2(state.month.moneyOut + value) },
        transactions: [{ id: id('t'), name: to, sub: 'Transfer, just now', amount: -value, method: `${acc.name} account`, category: note || 'Transfer', date: 'Just now', status: 'Processing', isNew: true }, ...state.transactions],
        recipients: (() => {
          const prev = state.recipients.find((r) => r.name === to);
          return [{ id: prev ? prev.id : id('r'), name: to, amount: value, when: 'just now', count: (prev?.count || 0) + 1, isNew: true }, ...state.recipients.filter((r) => r.name !== to)];
        })(),
      };
    }
    case 'deposit': {
      const { value } = action;
      return {
        ...state,
        accounts: state.accounts.map((a) => a.id !== 'operating' ? a : { ...a, balance: round2(a.balance + value), available: round2(a.available + value) }),
        month: { ...state.month, moneyIn: round2(state.month.moneyIn + value) },
        transactions: [{ id: id('t'), name: action.name || 'USDC deposit', sub: 'Deposit, just now', amount: value, method: action.method || 'Ethereum (ERC-20)', category: 'Deposit', date: 'Just now', status: 'Processing', isNew: true }, ...state.transactions],
      };
    }
    case 'expense':
      return { ...state, expenses: [{ id: id('e'), merchant: action.merchant, amount: action.value, category: action.category, note: action.note, submitted: 'Just now', isNew: true }, ...state.expenses] };
    case 'toggle-freeze':
      return { ...state, cards: state.cards.map((c) => c.id === action.id ? { ...c, frozen: !c.frozen, status: c.frozen ? 'Active' : 'Frozen', frozenAt: c.frozen ? null : 'today at 2:32pm' } : c) };
    case 'card-cancel':
      return { ...state, cards: state.cards.filter((c) => c.id !== action.id) };
    case 'card-create':
      return { ...state, cards: [{ ...action.card, id: action.card.id || id('c'), isNew: true }, ...state.cards] };
    case 'card-controls':
      return { ...state, cards: state.cards.map((c) => c.id === action.id ? { ...c, controls: action.controls, limit: action.perMonth ?? c.limit } : c) };
    case 'card-category':
      return { ...state, cards: state.cards.map((c) => c.id === action.id ? { ...c, controls: { ...c.controls, categories: { ...c.controls.categories, [action.category]: action.on } } } : c) };
    case 'card-replace': {
      // Report lost or stolen: the card is blocked for good and a replacement with a new number takes its place (PRD 4.2).
      const old = state.cards.find((c) => c.id === action.id);
      const next = { ...old, id: `${old.id}r`, last4: '7781', frozen: false, status: 'Active', created: 'Dec 2, 2026', replaces: old.last4, reserved: null, isNew: true };
      return { ...state, cards: state.cards.map((c) => (c.id === action.id ? next : c)) };
    }
    case 'card-wallet':
      return { ...state, cards: state.cards.map((c) => c.id === action.id ? { ...c, inWallet: true } : c) };
    case 'approval':
      return { ...state, approval: action.approval };
    case 'card-update':
      return { ...state, cards: state.cards.map((c) => c.id === action.id ? { ...c, ...action.patch } : c) };
    case 'tx-receipt':
      return { ...state, transactions: state.transactions.map((t) => t.id === action.id ? { ...t, receipt: action.file } : t) };
    case 'transfer': {
      const { from, to, value, note } = action;
      const accounts = state.accounts.map((a) => {
        if (a.id === from) return { ...a, balance: round2(a.balance - value), ...(a.id === 'operating' ? { available: round2(a.available - value) } : {}) };
        if (a.id === to) return { ...a, balance: round2(a.balance + value), ...(a.id === 'operating' ? { available: round2(a.available + value) } : {}) };
        return a;
      });
      const name = (x) => state.accounts.find((a) => a.id === x).name;
      return { ...state, accounts, transactions: [{ id: id('t'), name: `${name(from)} → ${name(to)}`, sub: 'Internal transfer, just now', type: 'Internal transfer', amount: from === 'operating' ? -value : value, method: 'Internal transfer', category: note || 'Transfer', date: 'Just now', status: 'Completed', account: `${name(from)} account`, ref: 'TXN-NEW', isNew: true }, ...state.transactions] };
    }
    case 'invoice-save':
      return { ...state, invoices: state.invoices.some((i) => i.id === action.invoice.id) ? state.invoices.map((i) => i.id === action.invoice.id ? action.invoice : i) : [action.invoice, ...state.invoices] };
    case 'invoice-update':
      return { ...state, invoices: state.invoices.map((i) => i.id === action.id ? { ...i, ...action.patch, activity: action.log ? [action.log, ...i.activity] : i.activity } : i) };
    case 'invoice-delete':
      return { ...state, invoices: state.invoices.filter((i) => i.id !== action.id) };
    case 'contact-create':
      return { ...state, contacts: [...(state.contacts || []), action.contact] };
    case 'customer-create':
      return { ...state, customers: [...state.customers, { ...action.customer, id: id('cu') }] };
    case 'task-resolve': {
      const t = state.tasks.find((x) => x.id === action.id);
      return { ...state, tasks: state.tasks.filter((x) => x.id !== action.id), completedTasks: [{ id: id('d'), task: t, at: state.tasks.indexOf(t), title: t.title, result: action.result, date: 'Today', amount: t.amount, status: action.status, tone: action.tone }, ...state.completedTasks] };
    }
    case 'task-move':
      // Stage 1 tasks: what the owner sent goes to In review with the date we reply by (Figma Tasks 1.0.b Document sent).
      return { ...state, tasks: state.tasks.map((x) => (x.id === action.id ? { ...x, status: 'In review', tone: 'neutral', meta: action.meta, warn: false, action: undefined, title: action.title || x.title } : x)) };
    case 'task-undo': {
      // Undo in the Toast (Figma Tasks 1.0.b Approved, 1.0.e Declined): the task goes back to its place in the open list.
      const d = state.completedTasks.find((x) => x.task && x.task.id === action.id);
      if (!d) return state;
      const tasks = [...state.tasks]; tasks.splice(Math.min(d.at, tasks.length), 0, d.task);
      return { ...state, tasks, completedTasks: state.completedTasks.filter((x) => x !== d) };
    }
    case 'tasks-clear':
      return { ...state, tasks: [] };
    // Payments (Dec 10, 2026): pay a bill now or put it on auto-pay from its panel.
    case 'bill-pay':
      return { ...state, bills: state.bills.map((b) => b.id === action.id ? { ...b, group: 'paid', status: 'Paid', tone: 'green', paidOn: 'Sep 2, 2026' } : b) };
    case 'bill-schedule':
      return { ...state, bills: state.bills.map((b) => b.id === action.id ? { ...b, group: 'scheduled', status: 'Auto-pay', tone: 'neutral' } : b) };
    // The reminder Banner on Home: dismissed for this message, it does not come back (Banner § Interaction).
    case 'reminder-dismiss':
      return { ...state, dismissed: { ...(state.dismissed || {}), [action.id]: true } };
    case 'settings':
      return { ...state, settings: { ...state.settings, ...action.patch } };
    default:
      return state;
  }
}

export const total = (s) => s.accounts.reduce((sum, a) => sum + a.balance, 0);
export const availableOf = (a) => a.id === 'operating' ? a.available : a.balance;

export const StoreContext = createContext(null);
export const useStore = () => useContext(StoreContext);
