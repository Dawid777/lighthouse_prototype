// The screens and states of /ios-15/: the iOS app designed from zero after Kevin Dukkon's work. Plain JS, so the QA scripts
// read it too. Four tabs (Overview, Activity, Payments, Cards); the sheets and deeper screens are those of /ios-14/.
import { FRESH_GROUPS } from './fresh-scenarios.js';

const DROPPED = ['card-more', 'activity-week']; // the More sheet of a card is now the Controls card; "Last 7 days" lives in Filters
const NAMES = { Home: 'Overview', 'Home › Search': 'Overview › Search', 'Home › Activity': 'Activity' };
export const DUK_GROUPS = FRESH_GROUPS.map(([name, items]) => [NAMES[name] || name, items.filter((x) => !DROPPED.includes(x.id))]);
export const DUK_SCREENS = Object.fromEntries(DUK_GROUPS.flatMap(([, items]) => items.map((x) => [x.id, x])));
