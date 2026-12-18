// The screens and states of /ios-13/: the three-tab app (Home, Payments, Cards) taken one step further. Plain JS, so the QA
// scripts read it too. The same screens as /ios-12/ without the ones this take drops: the People / Businesses switch,
// More in Activity, Expenses, and Home with the month.
import { THREE_GROUPS } from './three-scenarios.js';

const DROPPED = ['home-month', 'pay-business', 'activity-more', 'expenses', 'expenses-empty', 'expense-new'];
export const LEAN_GROUPS = THREE_GROUPS.map(([name, items]) => [name, items.filter((x) => !DROPPED.includes(x.id))]);
export const LEAN_SCREENS = Object.fromEntries(LEAN_GROUPS.flatMap(([, items]) => items.map((x) => [x.id, x])));
