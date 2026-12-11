// Data of the Gen Z prototype: Figma, page "🧪 Gen Z: after Cash App and Clubhouse (Dec 11, 2026)", section A (1285:8140).
// Amounts in USDC, dates in the Serenity format (chapter 02).

export const PEOPLE = [
  { id: 'kristin', name: 'Kristin', full: 'Kristin Watson', photo: '/assets/portrait-kristin.jpg' },
  { id: 'alan', name: 'Alan', full: 'Alan Rutledge', photo: '/assets/portrait-alice.jpg' },
  { id: 'sam', name: 'Sam', full: 'Sam Park', photo: '/assets/portrait-sampark.jpg' },
  { id: 'meilin', name: 'Mei Lin', full: 'Mei Lin Tan', photo: '/assets/portrait-meilin.jpg' },
  { id: 'priya', name: 'Priya', full: 'Priya Nair', photo: '/assets/portrait-landon.jpg' },
];

export const STATUS_TONE = {
  Pending: 'amber', Completed: 'green', Declined: 'red', Overdue: 'red', Due: 'amber', Scheduled: 'azure', Paid: 'green',
  Unpaid: 'amber', Draft: 'neutral', Active: 'green', 'Not active': 'neutral', Suspended: 'red', Frozen: 'azure', 'In review': 'azure',
};

export const BALANCE = 1787361.30;
export const OPERATING_AVAILABLE = 345712.40;

// Activity, newest first (Figma A 3.0 Activity).
export const ACTIVITY = [
  { id: 'deli', who: 'Deli 77', type: 'Card payment', via: 'Main card', date: 'Today', amount: -63.53, status: 'Pending', icon: 'credit-card' },
  { id: 'aws', who: 'Amazon Web Services', type: 'Card payment', via: 'AWS billing', date: 'Today', amount: -412.60, status: 'Pending', icon: 'credit-card' },
  { id: 'grab', who: 'Grab', type: 'Card payment', via: 'Main card', date: 'Aug 23, 2026', amount: -18.20, status: 'Completed', icon: 'credit-card' },
  { id: 'acme', who: 'Acme Corp', type: 'Money in', via: 'Operating', date: 'Aug 22, 2026', amount: 8616.81, status: 'Completed', icon: 'switch-horizontal' },
  { id: 'datadog', who: 'Datadog', type: 'Card payment', via: 'AWS billing', date: 'Aug 21, 2026', amount: -120.00, status: 'Declined', icon: 'credit-card' },
  { id: 'reserve', who: 'To Reserve', type: 'Transfer', via: 'Operating', date: 'Aug 20, 2026', amount: -5000.00, status: 'Completed', icon: 'switch-horizontal' },
];

export const CARDS = [
  { id: 'main', name: 'Main card', last4: '5555', design: 'forest', format: 'Physical', status: 'Active', available: 715.80, spent: 1284.20, limit: 2000.00, account: 'Operating ••4417' },
  { id: 'aws', name: 'AWS billing', last4: '0330', design: 'graphite', format: 'Virtual', status: 'Active', available: 500.00, spent: 1500.00, limit: 2000.00, account: 'Card float ••6034' },
  { id: 'ads', name: 'Ads spend', last4: '3054', design: 'aurora', format: 'Virtual', status: 'Active', available: 500.00, spent: 1500.00, limit: 2000.00, account: 'Card float ••6034' },
  { id: 'spare', name: 'Spare card', last4: '3745', design: 'sand', format: 'Physical', status: 'Not active', available: 0, spent: 0, limit: 2000.00, account: 'Operating ••4417', note: 'arrived, activate it' },
  { id: 'travel', name: 'Travel expenses', last4: '8628', design: 'photo', format: 'Virtual', status: 'Suspended', available: 0, spent: 0, limit: 1000.00, account: 'Card float ••6034' },
];
export const ON_CARDS = 2990.52;

// Where the Main card money went this month (Figma A 2.1 Card).
export const CARD_CATEGORIES = [
  { id: 'meals', name: 'Meals and coffee', count: 24, amount: 486.30, icon: 'shopping-bag' },
  { id: 'groceries', name: 'Groceries', count: 9, amount: 318.40, icon: 'store' },
  { id: 'transport', name: 'Transport', count: 11, amount: 214.70, icon: 'switch-horizontal' },
  { id: 'office', name: 'Office supplies', count: 4, amount: 172.80, icon: 'file' },
];

// To pay in total (Figma A 4.0: 29,090.00, more bills than the five shown on the first page).
export const TO_PAY = 29090.00;
export const BILLS = [
  { id: 'orion', vendor: 'Orion Labs', invoice: 'INV-1188', due: 'Sep 8, 2026', amount: 7900.00, status: 'Overdue', view: 'to-pay' },
  { id: 'aws', vendor: 'Amazon Web Services', invoice: 'INV-AWS-0826', due: 'Sep 10, 2026', amount: 412.60, status: 'Overdue', view: 'to-pay' },
  { id: 'northwind', vendor: 'Northwind Traders', invoice: 'NW-2291', due: 'Sep 11, 2026', amount: 2300.00, status: 'Overdue', view: 'to-pay' },
  { id: 'coldbrew', vendor: 'Cold Brew Co.', invoice: 'CB-0912', due: 'Sep 12, 2026', amount: 184.20, status: 'Due', view: 'to-pay' },
  { id: 'singtel', vendor: 'Singtel', invoice: 'SG-0826', due: 'Sep 12, 2026', amount: 65.00, status: 'Due', view: 'to-pay' },
  { id: 'notion', vendor: 'Notion', invoice: 'NT-0901', due: 'Oct 1, 2026', amount: 96.00, status: 'Scheduled', view: 'scheduled' },
  { id: 'acme-paid', vendor: 'Acme Corp', invoice: 'AC-0812', due: 'Aug 26, 2026', amount: 2100.00, status: 'Paid', view: 'paid' },
  { id: 'nw-paid', vendor: 'Northwind Traders', invoice: 'NW-2240', due: 'Aug 24, 2026', amount: 2300.00, status: 'Paid', view: 'paid' },
  { id: 'cb-paid', vendor: 'Cold Brew Co.', invoice: 'CB-0818', due: 'Aug 18, 2026', amount: 96.00, status: 'Paid', view: 'paid' },
];

export const INVOICES = [
  { id: 'inv-0042', customer: 'Globex Ltd', invoice: 'INV-0042', due: 'Aug 30, 2026', amount: 4200.00, status: 'Overdue' },
  { id: 'inv-0045', customer: 'Acme Corp', invoice: 'INV-0045', due: 'Sep 15, 2026', amount: 6000.00, status: 'Unpaid' },
  { id: 'inv-0046', customer: 'Initech', invoice: 'INV-0046', due: 'Sep 20, 2026', amount: 3750.00, status: 'Unpaid' },
  { id: 'inv-0047', customer: 'Umbrella Co.', invoice: 'INV-0047', due: 'Sep 30, 2026', amount: 4500.00, status: 'Unpaid' },
  { id: 'inv-0041', customer: 'Hooli', invoice: 'INV-0041', due: 'Aug 20, 2026', amount: 2100.00, status: 'Paid' },
];

export const TASKS = [
  { id: 'proof', title: 'Send a proof of address', meta: 'By Sep 12, 2026 · about 2 minutes', action: 'Upload', icon: 'file', review: 'We check it within 1 working day' },
  { id: 'verify', title: 'Verify your identity again', meta: 'About 3 minutes', action: 'Start', icon: 'user', review: 'We check it within 1 working day' },
  { id: 'activate', title: 'Activate Spare card', meta: 'Physical card ••3745 arrived', action: 'Activate', icon: 'credit-card', done: true },
  { id: 'grab', title: 'Answer 3 questions about Grab', meta: 'Payment dispute, 18.20 USDC', action: 'Answer', icon: 'credit-card', review: 'We reply by Sep 18, 2026' },
];
export const IN_REVIEW = [
  { id: 'deli', title: 'Dispute: Deli 77', meta: 'We reply by Sep 18, 2026', icon: 'credit-card' },
  { id: 'wallet', title: 'Your sending wallet', meta: 'Checked within 1 working day', icon: 'switch-horizontal' },
];

export const SETTINGS = [
  { id: 'account', title: 'Account', meta: 'Name, email, photo', icon: 'user' },
  { id: 'security', title: 'Security', meta: 'Passkey, second factor', icon: 'shield' },
  { id: 'notifications', title: 'Notifications', meta: 'Push and email', icon: 'bell' },
  { id: 'preferences', title: 'Preferences', meta: 'Theme, language', icon: 'settings' },
  { id: 'privacy', title: 'Privacy and data', meta: 'Download or delete your data', icon: 'lock' },
  { id: 'help', title: 'Help', meta: 'Questions and support', icon: 'info' },
];
