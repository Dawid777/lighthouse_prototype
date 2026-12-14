import React from 'react';

// Set by an inline PageHeader whose title, view switch and actions don't fit in one row with the secondary action: the
// secondary moves into More so the switch keeps its place in the title row (user, decision 1A, Dec 14, 2026).
export const HeaderCompact = React.createContext(false);
