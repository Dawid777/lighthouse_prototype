// The screens and states of the new iOS app (/ios-7/): where each opens, the sheet or flow over it (overlay: [kind, props])
// and the preset of the screen. Plain JS, so the QA scripts read it too.
export const NEXT_GROUPS = [
  ['Start', [{ id: 'lock', label: 'Sign in', route: 'lock' }]],
  ['Home', [
    { id: 'home', label: 'Home', route: 'home' }, { id: 'home-empty', label: 'Home: no money yet', route: 'home', preset: { load: 'empty' } }, { id: 'home-loading', label: 'Home: loading', route: 'home', preset: { load: 'loading' } },
    { id: 'tx', label: 'A payment', route: 'home', overlay: ['n-tx', { id: 't1' }] }, { id: 'needs', label: 'Needs you', route: 'home', overlay: ['n-needs', {}] }, { id: 'task', label: 'A task', route: 'home', overlay: ['n-task', { id: 'k1' }] },
    { id: 'profile', label: 'Profile', route: 'home', overlay: ['n-profile', {}] },
  ]],
  ['Move money', [
    { id: 'send', label: 'Send: who', route: 'home', overlay: ['n-pay', { mode: 'send' }] }, { id: 'send-amount', label: 'Send: how much', route: 'home', overlay: ['n-pay', { mode: 'send', to: 'Kristin Watson', amount: '250' }] },
    { id: 'send-over', label: 'Send: more than you have', route: 'home', overlay: ['n-pay', { mode: 'send', to: 'Kristin Watson', amount: '25000' }] },
    { id: 'request', label: 'Request: who', route: 'home', overlay: ['n-pay', { mode: 'request' }] }, { id: 'request-amount', label: 'Request: how much', route: 'home', overlay: ['n-pay', { mode: 'request', to: 'Northwind Ltd', amount: '1200' }] },
    { id: 'add', label: 'Add money', route: 'home', overlay: ['n-add', {}] }, { id: 'add-bank', label: 'Add money: from your bank', route: 'home', overlay: ['n-add', { step: 'bank' }] }, { id: 'move', label: 'Move between accounts', route: 'home', overlay: ['n-move', {}] },
  ]],
  ['Cards', [{ id: 'cards', label: 'Cards', route: 'cards' }]],
  ['Get paid', [
    { id: 'clients', label: 'Clients', route: 'clients' }, { id: 'invoices', label: 'Invoices', route: 'clients', preset: { view: 'invoices' } },
    { id: 'client', label: 'A client', route: 'clients', overlay: ['n-client', { name: 'Northwind Ltd' }] }, { id: 'invoice', label: 'An invoice', route: 'clients', overlay: ['n-invoice', { id: 'INV-0013' }] },
  ]],
  ['Bills', [{ id: 'bills', label: 'Bills', route: 'bills' }, { id: 'bill', label: 'A bill', route: 'bills', overlay: ['n-bill', { id: 'b1' }] }]],
];
export const NEXT_SCREENS = Object.fromEntries(NEXT_GROUPS.flatMap(([, items]) => items.map((x) => [x.id, x])));
