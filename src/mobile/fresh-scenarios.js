// The screens and states of /ios-14/: the three-tab app drawn again with the Figma page "👷 Design: iOS app for Gen Z".
// Plain JS, so the QA scripts read it too. The screens of /ios-13/ and the search that finds everything.
import { LEAN_GROUPS } from './lean-scenarios.js';

const SEARCH = ['Home › Search', [
  { id: 'search', label: 'Search', route: 'search' },
  { id: 'search-name', label: 'Search: a name', route: 'search', preset: { q: 'me' } },
  { id: 'search-action', label: 'Search: something to do', route: 'search', preset: { q: 'freeze' } },
  { id: 'search-none', label: 'Search: nothing found', route: 'search', preset: { q: 'zzz' } },
]];
export const FRESH_GROUPS = [...LEAN_GROUPS.slice(0, 2), SEARCH, ...LEAN_GROUPS.slice(2)];
export const FRESH_SCREENS = Object.fromEntries(FRESH_GROUPS.flatMap(([, items]) => items.map((x) => [x.id, x])));
