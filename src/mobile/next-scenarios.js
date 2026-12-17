// The screens and states of the new iOS app (/ios-7/): where each opens, the sheet or flow over it (overlay: [kind, props])
// and the preset of the screen. Plain JS, so the QA scripts read it too.
export const NEXT_GROUPS = [
  ['Start', [
    { id: 'start', label: 'First open', route: 'start' }, { id: 'signup', label: 'Sign up: email', route: 'signup/email' }, { id: 'signup-code', label: 'Sign up: the code', route: 'signup/code' }, { id: 'signup-faceid', label: 'Sign up: Face ID', route: 'signup/faceid' },
    { id: 'verify', label: 'Identity: what you need', route: 'verify' }, { id: 'verify-document', label: 'Identity: which document', route: 'verify/document' }, { id: 'verify-camera', label: 'Identity: photo of the ID', route: 'verify/camera' }, { id: 'verify-selfie', label: 'Identity: selfie', route: 'verify/selfie' }, { id: 'verify-done', label: 'Identity: verified', route: 'verify/done' },
    { id: 'lock', label: 'Sign in', route: 'lock' }, { id: 'signin', label: 'Sign in: a code from the email', route: 'signin' },
  ]],
  ['Home', [
    { id: 'home', label: 'Home', route: 'home' }, { id: 'home-empty', label: 'Home: no money yet', route: 'home', preset: { load: 'empty' } }, { id: 'home-loading', label: 'Home: loading', route: 'home', preset: { load: 'loading' } }, { id: 'home-error', label: 'Home: couldn’t load', route: 'home', preset: { load: 'error' } },
    { id: 'tx', label: 'A payment', route: 'home', overlay: ['n-tx', { id: 't1' }] }, { id: 'needs', label: 'Needs you', route: 'home', overlay: ['n-needs', {}] }, { id: 'task', label: 'A task', route: 'home', overlay: ['n-task', { id: 'k1' }] },
    { id: 'profile', label: 'Profile', route: 'home', overlay: ['n-profile', {}] }, { id: 'month', label: 'This month', route: 'home', overlay: ['n-month', {}] },
    { id: 'details', label: 'Your details', route: 'home', overlay: ['n-details', {}] }, { id: 'security', label: 'Security', route: 'home', overlay: ['n-security', {}] }, { id: 'notify', label: 'Notifications', route: 'home', overlay: ['n-notify', {}] }, { id: 'help', label: 'Help', route: 'home', overlay: ['n-help', {}] },
  ]],
  ['Move money', [
    { id: 'send', label: 'Send: who', route: 'home', overlay: ['n-pay', { mode: 'send' }] }, { id: 'send-amount', label: 'Send: how much', route: 'home', overlay: ['n-pay', { mode: 'send', to: 'Kristin Watson', amount: '250' }] },
    { id: 'send-over', label: 'Send: more than you have', route: 'home', overlay: ['n-pay', { mode: 'send', to: 'Kristin Watson', amount: '25000' }] },
    { id: 'request', label: 'Request: who', route: 'home', overlay: ['n-pay', { mode: 'request' }] }, { id: 'request-amount', label: 'Request: how much', route: 'home', overlay: ['n-pay', { mode: 'request', to: 'Northwind Ltd', amount: '1200' }] },
    { id: 'add', label: 'Add money', route: 'home', overlay: ['n-add', {}] }, { id: 'add-bank', label: 'Bank transfer: how much', route: 'home', overlay: ['n-bank', {}] }, { id: 'add-bank-amount', label: 'Bank transfer: what you get', route: 'home', overlay: ['n-bank', { amount: '10000' }] }, { id: 'add-bank-min', label: 'Bank transfer: too little', route: 'home', overlay: ['n-bank', { amount: '50' }] },
    { id: 'add-bank-details', label: 'Bank transfer: the details', route: 'home', overlay: ['n-bank', { step: 'details', amount: '10000' }] }, { id: 'add-bank-expired', label: 'Bank transfer: details expired', route: 'home', overlay: ['n-bank', { step: 'details', amount: '10000', stage: 'expired' }] },
    { id: 'add-bank-waiting', label: 'Bank transfer: waiting for the bank', route: 'home', overlay: ['n-bank', { step: 'status', amount: '10000', stage: 'wait' }] }, { id: 'add-bank-converting', label: 'Bank transfer: changing to USDC', route: 'home', overlay: ['n-bank', { step: 'status', amount: '10000', stage: 'convert' }] }, { id: 'add-bank-added', label: 'Bank transfer: added', route: 'home', overlay: ['n-bank', { step: 'done', amount: '10000' }] }, { id: 'move', label: 'Move between accounts', route: 'home', overlay: ['n-move', {}] },
  ]],
  ['Cards', [
    { id: 'cards', label: 'Cards', route: 'cards' }, { id: 'card-more', label: 'Card: more', route: 'cards', preset: { sheet: 'more' } }, { id: 'card-details', label: 'Card: details', route: 'cards', preset: { sheet: 'details' } },
    { id: 'card-frozen', label: 'Card: frozen', route: 'cards', seed: [{ type: 'toggle-freeze', id: 'c3' }] }, { id: 'card-limit', label: 'Card: monthly limit', route: 'cards', overlay: ['n-card-limit', { id: 'c3' }] },
    { id: 'card-new', label: 'New card: look and name', route: 'cards', overlay: ['n-card-new', {}] }, { id: 'card-new-limit', label: 'New card: limit', route: 'cards', overlay: ['n-card-new', { step: 'limit' }] },
  ]],
  ['Get paid', [
    { id: 'clients', label: 'Clients', route: 'clients' }, { id: 'invoices', label: 'Invoices', route: 'clients', preset: { view: 'invoices' } },
    { id: 'client', label: 'A client', route: 'clients', overlay: ['n-client', { name: 'Northwind Ltd' }] }, { id: 'invoice', label: 'An invoice', route: 'clients', overlay: ['n-invoice', { id: 'INV-0013' }] },
    { id: 'invoice-new', label: 'New invoice: who', route: 'clients', overlay: ['n-invoice-new', {}] }, { id: 'invoice-new-lines', label: 'New invoice: lines', route: 'clients', overlay: ['n-invoice-new', { to: 'Northwind Ltd' }] },
  ]],
  ['Expenses', [{ id: 'expenses', label: 'Expenses', route: 'expenses' }, { id: 'expenses-empty', label: 'Expenses: none yet', route: 'expenses', preset: { load: 'empty' } }, { id: 'expense-new', label: 'Add an expense', route: 'expenses', overlay: ['n-expense-new', {}] }]],
  ['Bills', [{ id: 'bills', label: 'Bills', route: 'bills' }, { id: 'bill', label: 'A bill', route: 'bills', overlay: ['n-bill', { id: 'b1' }] }]],
];
export const NEXT_SCREENS = Object.fromEntries(NEXT_GROUPS.flatMap(([, items]) => items.map((x) => [x.id, x])));
