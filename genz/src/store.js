import { createContext } from 'react';
import { ACTIVITY, BILLS, TASKS, BALANCE } from './data.js';

// The prototype's state: what the person did while clicking through (sent money, paid bills, froze a card, finished a task).
export const Store = createContext(null);

export const initialState = { balance: BALANCE, activity: ACTIVITY, bills: BILLS, tasks: TASKS, review: [], frozen: {} };

export function reducer(state, a) {
  switch (a.type) {
    case 'send':
      return {
        ...state,
        balance: state.balance - a.amount,
        activity: [{ id: `send-${Date.now()}`, who: a.person.full, type: 'Sent', via: 'Operating', date: 'Today', amount: -a.amount, status: 'Pending', icon: 'send' }, ...state.activity],
      };
    case 'pay': {
      const bill = state.bills.find((b) => b.id === a.id);
      return {
        ...state,
        balance: state.balance - bill.amount,
        bills: state.bills.map((b) => (b.id === a.id ? { ...b, view: 'paid', status: 'Paid', due: 'Today' } : b)),
        activity: [{ id: `pay-${a.id}`, who: bill.vendor, type: 'Bill payment', via: 'Operating', date: 'Today', amount: -bill.amount, status: 'Pending', icon: 'file' }, ...state.activity],
      };
    }
    case 'freeze':
      return { ...state, frozen: { ...state.frozen, [a.id]: !state.frozen[a.id] } };
    case 'task': {
      const t = state.tasks.find((x) => x.id === a.id);
      return { ...state, tasks: state.tasks.filter((x) => x.id !== a.id), review: t && !t.done ? [{ id: t.id, title: t.title, meta: t.review, icon: t.icon }, ...state.review] : state.review };
    }
    default:
      return state;
  }
}
