// Prototype data for the app pages, taken from the Figma screens (Cards 25:7122, Transactions 47:9901, Payments 51:5678,
// Money movement 84:7472, Invoices 55:12505, Tasks 63:5057, Settings 66:5057). Kept in memory; a reload resets it.

// The PaymentCard designs (Figma PaymentCard, property design): the ColorSwatchPicker of New card shows them in this order.
export const CARD_DESIGNS = [
  { id: 'graphite', name: 'Graphite' }, { id: 'sand', name: 'Sand' }, { id: 'aurora', name: 'Aurora' },
  { id: 'photo', name: 'Photo' }, { id: 'forest', name: 'Forest' },
];

// The Cards page list (Figma Cards 1.0) is the cards with listed !== false; Ops card and Subscriptions belong to Home 1.0.a. Every card is Dawid's: Stage 1 is one person (decision 1B, Dec 8, 2026)
// and are reached from there only.
export const cards = [
  { id: 'c1', name: 'Ops card', last4: '6034', type: 'Virtual', kind: 'credit', holder: 'Dawid', balance: 2350.4, spent: 1284.2, limit: 3000, status: 'Active', account: 'Operating ••4417', created: 'Mar 2, 2026', design: 'graphite', listed: false },
  { id: 'c2', name: 'Subscriptions', last4: '4417', type: 'Virtual', kind: 'credit', holder: 'Dawid', balance: 640.12, spent: 287.89, limit: 2000, status: 'Active', account: 'Operating ••4417', created: 'Apr 18, 2026', design: 'aurora', listed: false },
  { id: 'c3', name: 'Main card', last4: '5555', type: 'Physical', kind: 'debit', holder: 'Dawid', balance: 715.8, spent: 1284.2, limit: 2000, status: 'Active', account: 'Operating ••4417', created: 'May 3, 2026', design: 'forest', reserved: { amount: 63.53, merchant: 'Deli 77' } },
  { id: 'c4', name: 'AWS billing', last4: '0330', type: 'Virtual', kind: 'credit', holder: 'Dawid', balance: 500, spent: 1500, limit: 2000, status: 'Active', account: 'Card float ••6034', created: 'Jun 12, 2026', design: 'graphite', reserved: { amount: 412.6, merchant: 'Amazon Web Services' }, checks: 'app', controls: { perPayment: null, perDay: null, categories: { travel: true, restaurants: true, software: true, gambling: false, cash: false } } },
  { id: 'c5', name: 'Ads spend', last4: '3054', type: 'Virtual', kind: 'credit', holder: 'Dawid', balance: 500, spent: 1500, limit: 2000, status: 'Active', account: 'Card float ••6034', created: 'Jun 12, 2026', design: 'aurora' },
  { id: 'c6', name: 'Travel expenses', last4: '8628', type: 'Virtual', kind: 'credit', holder: 'Dawid', balance: 0, spent: 0, limit: 1000, status: 'Suspended', account: 'Card float ••6034', created: 'Jul 1, 2026', design: 'photo' },
  { id: 'c7', name: 'Spare card', last4: '3745', type: 'Physical', kind: 'debit', holder: 'Dawid', balance: 1163, spent: 837, limit: 2000, status: 'Active', account: 'Operating ••4417', created: 'Aug 9, 2026', design: 'sand' },
  { id: 'c8', name: 'Grocery / meals', last4: '4928', type: 'Virtual', kind: 'debit', holder: 'Dawid', balance: 500, spent: 0, limit: 500, status: 'Active', account: 'Operating ••4417', created: 'Aug 9, 2026', design: 'forest' },
  { id: 'c9', name: 'Vendor payments', last4: '6112', type: 'Virtual', kind: 'credit', holder: 'Dawid', balance: 2013, spent: 2987, limit: 5000, status: 'Active', account: 'Card float ••6034', created: 'Sep 1, 2026', design: 'graphite' },
];

// Card transactions (Figma Cards 1.5): group is the date heading of the phone list.
export const cardTransactions = [
  { id: 'ct1', merchant: 'Amazon Web Services', type: 'Card payment', date: 'Today, 9:14am', time: '9:14am', group: 'Today', amount: -412.6, status: 'Pending' },
  { id: 'ct2', merchant: 'Datadog', type: 'Card payment', date: 'Today, 8:02am', time: '8:02am', group: 'Today', amount: -49, status: 'Declined', category: 'software' },
  { id: 'ct3', merchant: 'Amazon Web Services', type: 'Card payment', date: 'Yesterday, 6:40pm', time: '6:40pm', group: 'Yesterday', amount: -887.4, status: 'Receipt missing' },
  { id: 'ct4', merchant: 'AWS Marketplace', type: 'Card payment', date: 'Yesterday, 11:05am', time: '11:05am', group: 'Yesterday', amount: -250, status: 'Paid' },
  { id: 'ct5', merchant: 'Amazon Web Services', type: 'Refund', date: 'Yesterday, 10:22am', time: '10:22am', group: 'Yesterday', amount: 50, status: 'Paid' },
  { id: 'ct6', merchant: 'Amazon Web Services', type: 'Card payment', date: 'Sep 30, 2026', time: 'Sep 30, 2026', group: 'Sep 2026', amount: -1342.18, status: 'Paid' },
  { id: 'ct7', merchant: 'Amazon Web Services', type: 'Card payment', date: 'Sep 15, 2026', time: 'Sep 15, 2026', group: 'Sep 2026', amount: -1120, status: 'Paid' },
  { id: 'ct8', merchant: 'AWS Marketplace', type: 'Card payment', date: 'Sep 3, 2026', time: 'Sep 3, 2026', group: 'Sep 2026', amount: -1500, status: 'Paid' },
];

// The transactions page list; the first three are the Home rows (t1–t3).
export const transactions = [
  { id: 't1', name: 'Deli 77', sub: 'Card payment, today', type: 'Card payment', card: '••4928', amount: -63.53, method: 'Ops card ••6034', category: 'Meals', date: '12:41pm Aug 27, 2026', status: 'Completed', account: 'Operating ••4417', ref: 'TXN-4R8K2PLA' },
  { id: 't2', name: 'Payment from Firefly', short: 'Firefly', sub: 'Deposit, yesterday', type: 'Deposit', amount: 1200, method: 'Bank deposit', category: 'Income', date: '9:02am Aug 27, 2026', status: 'Completed', account: 'Operating ••4417', ref: 'TXN-7DPW1QXE' },
  { id: 't3', name: 'Office Stop Co.', sub: 'Card payment, Oct 3, 2026', type: 'Card payment', card: '••1147', amount: -287.89, method: "Jane's card ••1147", category: 'Office supplies', date: '4:18pm Aug 26, 2026', status: 'Pending', account: 'Operating ••4417', ref: 'TXN-9MQ2H5DK', needsReceipt: true },
  { id: 't4', name: 'Cashback, August', sub: 'Reward', type: 'Reward', amount: 6.81, method: 'Lighthouse rewards', category: 'Income', date: '11:07am Aug 26, 2026', status: 'Pending', account: 'Operating ••4417', ref: 'TXN-2CB8AUGR' },
  { id: 't5', name: 'Withdrawal to DBS ••4417', sub: 'Withdrawal', type: 'Withdrawal', amount: -500, method: 'Bank withdrawal', category: 'Transfer', date: '7:55pm Aug 25, 2026', status: 'Failed', account: 'Operating ••4417', ref: 'TXN-5WD0FAIL' },
  { id: 't6', name: "Lily's Eatery", sub: 'Card payment', type: 'Card payment', card: '••4928', amount: -12.4, method: 'Ops card ••6034', category: 'Meals', date: '1:12pm Aug 25, 2026', status: 'Completed', account: 'Operating ••4417', ref: 'TXN-1LE77QWE' },
  { id: 't7', name: 'Payment from Northwind Ltd', sub: 'Deposit', type: 'Deposit', amount: 3150, method: 'Bank deposit', category: 'Income', date: '10:24am Aug 24, 2026', status: 'Completed', account: 'Operating ••4417', ref: 'TXN-3NW3150Z' },
  { id: 't8', name: 'Grab', sub: 'Card payment', type: 'Card payment', card: '••5555', amount: -18.2, method: 'Main card ••5555', category: 'Travel', date: '8:41pm Aug 23, 2026', status: 'Completed', account: 'Operating ••4417', ref: 'TXN-8GRB18QZ' },
  { id: 't9', name: 'AWS', sub: 'Card payment', type: 'Card payment', card: '••0330', amount: -412.6, method: 'AWS billing ••0330', category: 'Software & SaaS', date: '6:03am Aug 23, 2026', status: 'Completed', account: 'Card float ••6034', ref: 'TXN-6AWS412P' },
  { id: 't10', name: 'Figma', sub: 'Card payment', type: 'Card payment', card: '••9081', amount: -45, method: 'Design card ••9081', category: 'Software & SaaS', date: '2:29pm Aug 22, 2026', status: 'Pending', account: 'Card float ••6034', ref: 'TXN-0FIG45YY' },
  // More of August (Dec 10, 2026): a long list to scroll, from Aug 21 back to Aug 1, 2026.
  { id: 't11', name: 'Notion', sub: 'Card payment', type: 'Card payment', card: '••4417', method: 'Subscriptions ••4417', amount: -16, category: 'Software & SaaS', date: '7:50pm Aug 21, 2026', status: 'Completed', account: 'Operating ••4417', ref: 'TXN-HQD3DQCJ' },
  { id: 't12', name: 'Starbucks', sub: 'Card payment', type: 'Card payment', card: '••5555', method: 'Main card ••5555', amount: -6.8, category: 'Meals', date: '1:46pm Aug 21, 2026', status: 'Completed', account: 'Operating ••4417', ref: 'TXN-K3DEGZDP' },
  { id: 't13', name: 'Uber', sub: 'Card payment', type: 'Card payment', card: '••5555', method: 'Main card ••5555', amount: -14.3, category: 'Travel', date: '8:12am Aug 21, 2026', status: 'Completed', account: 'Operating ••4417', ref: 'TXN-F54ERF5D' },
  { id: 't14', name: 'Payment from Meridian Health', sub: 'Deposit', type: 'Deposit', method: 'Bank deposit', amount: 1975, category: 'Income', date: '12:18pm Aug 20, 2026', status: 'Completed', account: 'Operating ••4417', ref: 'TXN-4KHVMGNZ' },
  { id: 't15', name: 'Kopi & Co.', sub: 'Card payment', type: 'Card payment', card: '••5555', method: 'Main card ••5555', amount: -4.2, category: 'Meals', date: '9:41am Aug 20, 2026', status: 'Completed', account: 'Operating ••4417', ref: 'TXN-EDP95W77' },
  { id: 't16', name: 'Google Workspace', sub: 'Card payment', type: 'Card payment', card: '••4417', method: 'Subscriptions ••4417', amount: -14.4, category: 'Software & SaaS', date: '4:27pm Aug 19, 2026', status: 'Completed', account: 'Operating ••4417', ref: 'TXN-UEH4LXK9' },
  { id: 't17', name: 'Slack', sub: 'Card payment', type: 'Card payment', card: '••4417', method: 'Subscriptions ••4417', amount: -8.75, category: 'Software & SaaS', date: '1:46pm Aug 19, 2026', status: 'Completed', account: 'Operating ••4417', ref: 'TXN-VRMRFV9X' },
  { id: 't18', name: 'Adobe', sub: 'Card payment', type: 'Card payment', card: '••4417', method: 'Subscriptions ••4417', amount: -59.99, category: 'Software & SaaS', date: '9:08pm Aug 18, 2026', status: 'Completed', account: 'Operating ••4417', ref: 'TXN-YB7YLH9D' },
  { id: 't19', name: 'Transfer to Reserve', sub: 'Internal transfer', type: 'Internal transfer', method: 'Internal transfer', amount: -2000, category: 'Transfer', date: '3:02pm Aug 18, 2026', status: 'Completed', account: 'Operating ••4417', ref: 'TXN-CEWXY97E' },
  { id: 't20', name: 'Grab', sub: 'Card payment', type: 'Card payment', card: '••5555', method: 'Main card ••5555', amount: -11.6, category: 'Travel', date: '9:41am Aug 18, 2026', status: 'Completed', account: 'Operating ••4417', ref: 'TXN-T8EDV6U2' },
  { id: 't21', name: 'Payment from Acme Corp', sub: 'Deposit', type: 'Deposit', method: 'Bank deposit', amount: 1450, category: 'Income', date: '4:27pm Aug 17, 2026', status: 'Completed', account: 'Operating ••4417', ref: 'TXN-3TJ5T4Y2' },
  { id: 't22', name: 'FairPrice', sub: 'Card payment', type: 'Card payment', card: '••5555', method: 'Main card ••5555', amount: -38.15, category: 'Groceries', date: '11:30am Aug 17, 2026', status: 'Completed', account: 'Operating ••4417', ref: 'TXN-UJR339FL' },
  { id: 't23', name: 'Popular Bookstore', sub: 'Card payment', type: 'Card payment', card: '••5555', method: 'Main card ••5555', amount: -42.9, category: 'Office supplies', date: '7:50pm Aug 16, 2026', status: 'Completed', account: 'Operating ••4417', ref: 'TXN-MSUAK4ZW' },
  { id: 't24', name: 'Zoom', sub: 'Card payment', type: 'Card payment', card: '••4417', method: 'Subscriptions ••4417', amount: -15.99, category: 'Software & SaaS', date: '11:30am Aug 16, 2026', status: 'Completed', account: 'Operating ••4417', ref: 'TXN-KFMKQQA9' },
  { id: 't25', name: 'Ya Kun Kaya Toast', sub: 'Card payment', type: 'Card payment', card: '••5555', method: 'Main card ••5555', amount: -5.6, category: 'Meals', date: '9:08pm Aug 15, 2026', status: 'Completed', account: 'Operating ••4417', ref: 'TXN-3DNEP6LH' },
  { id: 't26', name: 'GitHub', sub: 'Card payment', type: 'Card payment', card: '••4417', method: 'Subscriptions ••4417', amount: -4, category: 'Software & SaaS', date: '1:46pm Aug 15, 2026', status: 'Completed', account: 'Operating ••4417', ref: 'TXN-DGAKGZBE' },
  { id: 't27', name: 'Singapore Airlines', sub: 'Card payment', type: 'Card payment', card: '••5555', method: 'Main card ••5555', amount: -684.2, category: 'Travel', date: '10:05am Aug 15, 2026', status: 'Completed', account: 'Operating ••4417', ref: 'TXN-D73333G8' },
  { id: 't28', name: 'Vercel', sub: 'Card payment', type: 'Card payment', card: '••4417', method: 'Subscriptions ••4417', amount: -20, category: 'Software & SaaS', date: '4:27pm Aug 14, 2026', status: 'Completed', account: 'Operating ••4417', ref: 'TXN-788VFKGX' },
  { id: 't29', name: 'Withdrawal to DBS ••4417', sub: 'Withdrawal', type: 'Withdrawal', method: 'Bank withdrawal', amount: -1500, category: 'Transfer', date: '11:30am Aug 14, 2026', status: 'Completed', account: 'Operating ••4417', ref: 'TXN-2KSYZ8HH' },
  { id: 't30', name: 'Toast Box', sub: 'Card payment', type: 'Card payment', card: '••5555', method: 'Main card ••5555', amount: -7.3, category: 'Meals', date: '9:08pm Aug 13, 2026', status: 'Completed', account: 'Operating ••4417', ref: 'TXN-FSZLYQXQ' },
  { id: 't31', name: 'Booking.com', sub: 'Card payment', type: 'Card payment', card: '••5555', method: 'Main card ••5555', amount: -312.4, category: 'Travel', date: '12:18pm Aug 13, 2026', status: 'Completed', account: 'Operating ••4417', ref: 'TXN-8LBPZKBV' },
  { id: 't32', name: 'Shopee', sub: 'Card payment', type: 'Card payment', card: '••5555', method: 'Main card ••5555', amount: -26.9, category: 'Office supplies', date: '7:50pm Aug 12, 2026', status: 'Completed', account: 'Operating ••4417', ref: 'TXN-NR3QN9YB' },
  { id: 't33', name: 'Apple', sub: 'Card payment', type: 'Card payment', card: '••5555', method: 'Main card ••5555', amount: -1299, category: 'Equipment', date: '9:41am Aug 12, 2026', status: 'Completed', account: 'Operating ••4417', ref: 'TXN-QGQ8NXP8' },
  { id: 't34', name: 'Payment from Orion Labs', sub: 'Deposit', type: 'Deposit', method: 'Bank deposit', amount: 2400, category: 'Income', date: '8:12am Aug 12, 2026', status: 'Completed', account: 'Operating ••4417', ref: 'TXN-T8SNY6YZ' },
  { id: 't35', name: 'Spotify', sub: 'Card payment', type: 'Card payment', card: '••4417', method: 'Subscriptions ••4417', amount: -11.98, category: 'Software & SaaS', date: '7:50pm Aug 11, 2026', status: 'Completed', account: 'Operating ••4417', ref: 'TXN-A8YFH2N8' },
  { id: 't36', name: 'Cold Storage', sub: 'Card payment', type: 'Card payment', card: '••5555', method: 'Main card ••5555', amount: -22.45, category: 'Groceries', date: '10:05am Aug 11, 2026', status: 'Completed', account: 'Operating ••4417', ref: 'TXN-5XF373FL' },
  { id: 't37', name: 'Canva', sub: 'Card payment', type: 'Card payment', card: '••4417', method: 'Subscriptions ••4417', amount: -17.99, category: 'Software & SaaS', date: '6:15pm Aug 10, 2026', status: 'Completed', account: 'Operating ••4417', ref: 'TXN-JBAGJ5NP' },
  { id: 't38', name: 'Lazada', sub: 'Card payment', type: 'Card payment', card: '••5555', method: 'Main card ••5555', amount: -64.3, category: 'Office supplies', date: '10:05am Aug 10, 2026', status: 'Completed', account: 'Operating ••4417', ref: 'TXN-JBK7K8YK' },
  { id: 't39', name: 'Gojek', sub: 'Card payment', type: 'Card payment', card: '••5555', method: 'Main card ••5555', amount: -9.8, category: 'Travel', date: '7:50pm Aug 9, 2026', status: 'Completed', account: 'Operating ••4417', ref: 'TXN-AKMK8HDW' },
  { id: 't40', name: 'Cashback, July', sub: 'Reward', type: 'Reward', method: 'Lighthouse rewards', amount: 9.42, category: 'Income', date: '8:12am Aug 9, 2026', status: 'Completed', account: 'Operating ••4417', ref: 'TXN-SPURWS4J' },
  { id: 't41', name: 'Linear', sub: 'Card payment', type: 'Card payment', card: '••4417', method: 'Subscriptions ••4417', amount: -8, category: 'Software & SaaS', date: '8:12am Aug 9, 2026', status: 'Completed', account: 'Operating ••4417', ref: 'TXN-Y74JKB6M' },
  { id: 't42', name: 'Kopi & Co.', sub: 'Card payment', type: 'Card payment', card: '••5555', method: 'Main card ••5555', amount: -4.2, category: 'Meals', date: '9:08pm Aug 8, 2026', status: 'Completed', account: 'Operating ••4417', ref: 'TXN-8GDRNTCG' },
  { id: 't43', name: 'Dropbox', sub: 'Card payment', type: 'Card payment', card: '••4417', method: 'Subscriptions ••4417', amount: -15, category: 'Software & SaaS', date: '6:15pm Aug 8, 2026', status: 'Completed', account: 'Operating ••4417', ref: 'TXN-6BE6WNT6' },
  { id: 't44', name: 'Payment from Alex Smith', sub: 'Deposit', type: 'Deposit', method: 'Bank deposit', amount: 850, category: 'Income', date: '6:15pm Aug 7, 2026', status: 'Completed', account: 'Operating ••4417', ref: 'TXN-8RSN6J4H' },
  { id: 't45', name: 'Singtel', sub: 'Card payment', type: 'Card payment', card: '••4417', method: 'Subscriptions ••4417', amount: -74.9, category: 'Utilities', date: '3:02pm Aug 7, 2026', status: 'Completed', account: 'Operating ••4417', ref: 'TXN-6WER5EPV' },
  { id: 't46', name: 'Typeform', sub: 'Card payment', type: 'Card payment', card: '••4417', method: 'Subscriptions ••4417', amount: -29, category: 'Software & SaaS', date: '3:02pm Aug 6, 2026', status: 'Completed', account: 'Operating ••4417', ref: 'TXN-9LQL53X4' },
  { id: 't47', name: 'Deli 77', sub: 'Card payment', type: 'Card payment', card: '••5555', method: 'Main card ••5555', amount: -14.9, category: 'Meals', date: '11:30am Aug 6, 2026', status: 'Completed', account: 'Operating ••4417', ref: 'TXN-YWFZBX76' },
  { id: 't48', name: 'Uber', sub: 'Card payment', type: 'Card payment', card: '••5555', method: 'Main card ••5555', amount: -22.1, category: 'Travel', date: '9:41am Aug 6, 2026', status: 'Completed', account: 'Operating ••4417', ref: 'TXN-KZKSJ7QG' },
  { id: 't49', name: 'Muji', sub: 'Card payment', type: 'Card payment', card: '••5555', method: 'Main card ••5555', amount: -48.6, category: 'Office supplies', date: '12:18pm Aug 5, 2026', status: 'Completed', account: 'Operating ••4417', ref: 'TXN-TCMTJ5S3' },
  { id: 't50', name: 'Transfer to Reserve', sub: 'Internal transfer', type: 'Internal transfer', method: 'Internal transfer', amount: -5000, category: 'Transfer', date: '8:12am Aug 5, 2026', status: 'Completed', account: 'Operating ••4417', ref: 'TXN-2XUEHQGF' },
  { id: 't51', name: 'Grab', sub: 'Card payment', type: 'Card payment', card: '••5555', method: 'Main card ••5555', amount: -16.4, category: 'Travel', date: '12:18pm Aug 4, 2026', status: 'Completed', account: 'Operating ••4417', ref: 'TXN-BFSFQESH' },
  { id: 't52', name: 'Figma', sub: 'Card payment', type: 'Card payment', card: '••4417', method: 'Subscriptions ••4417', amount: -45, category: 'Software & SaaS', date: '10:05am Aug 4, 2026', status: 'Completed', account: 'Operating ••4417', ref: 'TXN-9WFTDM5E' },
  { id: 't53', name: '1Password', sub: 'Card payment', type: 'Card payment', card: '••4417', method: 'Subscriptions ••4417', amount: -7.99, category: 'Software & SaaS', date: '4:27pm Aug 3, 2026', status: 'Completed', account: 'Operating ••4417', ref: 'TXN-AX4TJCRH' },
  { id: 't54', name: 'Lily\'s Eatery', sub: 'Card payment', type: 'Card payment', card: '••5555', method: 'Main card ••5555', amount: -13.2, category: 'Meals', date: '4:27pm Aug 3, 2026', status: 'Completed', account: 'Operating ••4417', ref: 'TXN-MTYBSCAB' },
  { id: 't55', name: 'Payment from Northwind Ltd', sub: 'Deposit', type: 'Deposit', method: 'Bank deposit', amount: 4150, category: 'Income', date: '10:05am Aug 3, 2026', status: 'Completed', account: 'Operating ••4417', ref: 'TXN-SDMNVVPU' },
  { id: 't56', name: 'Datadog', sub: 'Card payment', type: 'Card payment', card: '••4417', method: 'Subscriptions ••4417', amount: -31, category: 'Software & SaaS', date: '6:15pm Aug 2, 2026', status: 'Failed', account: 'Operating ••4417', ref: 'TXN-N8R6G593' },
  { id: 't57', name: 'Uniqlo', sub: 'Card payment', type: 'Card payment', card: '••5555', method: 'Main card ••5555', amount: -89.7, category: 'Other', date: '6:15pm Aug 2, 2026', status: 'Completed', account: 'Operating ••4417', ref: 'TXN-VPQXNJ3Y' },
  { id: 't58', name: 'ChatGPT', sub: 'Card payment', type: 'Card payment', card: '••4417', method: 'Subscriptions ••4417', amount: -20, category: 'Software & SaaS', date: '8:12am Aug 1, 2026', status: 'Completed', account: 'Operating ••4417', ref: 'TXN-JAES5LDF' },
];

export const bills = [
  { id: 'b1', vendor: 'Tax Bureau Inc', invoice: 'INV-883346', due: 'Aug 12, 2026', amount: 11600, status: '21 days late', tone: 'red', group: 'inbox' },
  { id: 'b2', vendor: 'Nano Tech LLC', invoice: 'INV-001', due: 'Aug 20, 2026', amount: 1290, status: '13 days late', tone: 'red', group: 'inbox' },
  { id: 'b18', vendor: 'Brightline Printing', invoice: 'INV-5520', due: 'Aug 25, 2026', amount: 950, status: '8 days late', tone: 'red', group: 'inbox' },
  { id: 'b3', vendor: 'Debug LLC', invoice: 'INV-902', due: 'Aug 28, 2026', amount: 220, status: '5 days late', tone: 'red', group: 'inbox' },
  { id: 'b4', vendor: 'Meridian Health Supplies', invoice: 'INV-4471', due: 'Sep 3, 2026', amount: 12500, status: 'Due tomorrow', tone: 'amber', group: 'inbox' },
  { id: 'b19', vendor: 'Harbor Coworking', invoice: 'INV-HC-0902', due: 'Sep 4, 2026', amount: 1200, status: 'Due in 2 days', tone: 'neutral', group: 'inbox' },
  { id: 'b5', vendor: 'Northwind Ltd', invoice: 'INV-2210', due: 'Sep 5, 2026', amount: 3480, status: 'Due in 3 days', tone: 'neutral', group: 'inbox' },
  { id: 'b20', vendor: 'Kopi & Co. Catering', invoice: 'INV-KC-077', due: 'Sep 6, 2026', amount: 340, status: 'Due in 4 days', tone: 'neutral', group: 'inbox' },
  { id: 'b6', vendor: 'Orion Labs', invoice: 'INV-1188', due: 'Sep 8, 2026', amount: 7900, status: 'Due', tone: 'azure', group: 'approval' },
  { id: 'b7', vendor: 'AWS', invoice: 'INV-AWS-0826', due: 'Sep 10, 2026', amount: 412.6, status: 'Due', tone: 'azure', group: 'approval' },
  { id: 'b21', vendor: 'Pixel Foundry', invoice: 'INV-PF-311', due: 'Sep 14, 2026', amount: 2750, status: 'Due', tone: 'azure', group: 'approval' },
  { id: 'b22', vendor: 'Datadog', invoice: 'INV-DD-0926', due: 'Sep 16, 2026', amount: 31, status: 'Due', tone: 'azure', group: 'approval' },
  { id: 'b23', vendor: 'Lex & Partners', invoice: 'INV-LP-208', due: 'Sep 19, 2026', amount: 4200, status: 'Due', tone: 'azure', group: 'approval' },
  { id: 'b24', vendor: 'Northwind Ltd', invoice: 'INV-2231', due: 'Sep 25, 2026', amount: 1640, status: 'Due', tone: 'azure', group: 'approval' },
  { id: 'b8', vendor: 'Singtel', invoice: 'INV-SG-8841', due: 'Sep 12, 2026', amount: 74.9, status: 'Auto-pay', tone: 'neutral', group: 'scheduled' },
  { id: 'b9', vendor: 'Office Stop Co.', invoice: 'INV-7734', due: 'Sep 15, 2026', amount: 287.89, status: 'Auto-pay', tone: 'neutral', group: 'scheduled' },
  { id: 'b25', vendor: 'Google Workspace', invoice: 'INV-GW-0926', due: 'Sep 26, 2026', amount: 14.4, status: 'Auto-pay', tone: 'neutral', group: 'scheduled' },
  { id: 'b26', vendor: 'Adobe', invoice: 'INV-AD-0927', due: 'Sep 27, 2026', amount: 59.99, status: 'Auto-pay', tone: 'neutral', group: 'scheduled' },
  { id: 'b10', vendor: 'Acme Corp', invoice: 'INV-9002', due: 'Sep 30, 2026', amount: 2100, status: 'Auto-pay', tone: 'neutral', group: 'scheduled' },
  { id: 'b27', vendor: 'Notion', invoice: 'INV-NT-1001', due: 'Oct 1, 2026', amount: 16, status: 'Auto-pay', tone: 'neutral', group: 'scheduled' },
  { id: 'b11', vendor: 'Cold Brew Co.', invoice: 'No invoice number', due: 'Sep 18, 2026', amount: 96, status: 'Draft', tone: 'neutral', group: 'inbox' },
  { id: 'b12', vendor: 'Linear', invoice: 'INV-LN-441', due: 'Sep 22, 2026', amount: 64, status: 'Draft', tone: 'neutral', group: 'inbox' },
  { id: 'b13', vendor: 'Acme Corp', invoice: 'INV-8971', due: 'Aug 30, 2026', amount: 2100, status: 'Paid', tone: 'green', group: 'paid' },
  { id: 'b14', vendor: 'Northwind Traders', invoice: 'INV-7710', due: 'Aug 28, 2026', amount: 2300, status: 'Paid', tone: 'green', group: 'paid' },
  { id: 'b15', vendor: 'Cold Brew Co.', invoice: 'INV-CB-112', due: 'Aug 18, 2026', amount: 96, status: 'Paid', tone: 'green', group: 'paid' },
  { id: 'b16', vendor: 'Office Stop Co.', invoice: 'INV-7702', due: 'Aug 15, 2026', amount: 287.89, status: 'Paid', tone: 'green', group: 'paid' },
  { id: 'b17', vendor: 'Singtel', invoice: 'INV-SG-8790', due: 'Aug 12, 2026', amount: 74.9, status: 'Paid', tone: 'green', group: 'paid' },
  { id: 'b28', vendor: 'Pixel Foundry', invoice: 'INV-PF-298', due: 'Aug 10, 2026', amount: 2750, status: 'Paid', tone: 'green', group: 'paid' },
  { id: 'b29', vendor: 'Lex & Partners', invoice: 'INV-LP-197', due: 'Aug 8, 2026', amount: 3900, status: 'Paid', tone: 'green', group: 'paid' },
  { id: 'b30', vendor: 'Harbor Coworking', invoice: 'INV-HC-0802', due: 'Aug 4, 2026', amount: 1200, status: 'Paid', tone: 'green', group: 'paid' },
];

export const customers = [
  { id: 'cu1', name: 'Northwind Ltd', email: 'billing@northwind.com', place: 'London, UK' },
  { id: 'cu2', name: 'Meridian Health', email: 'ap@meridian.health', place: 'Singapore' },
  { id: 'cu3', name: 'Alex Smith', email: 'alex@smithstudio.com', place: 'Lisbon, Portugal', company: 'Smith Studio' },
  { id: 'cu4', name: 'Acme Corp', email: 'finance@acme.co', place: 'New York, US' },
  { id: 'cu5', name: 'Orion Labs', email: 'ops@orionlabs.io', place: 'Berlin, Germany' },
];

// Invoice status: draft, unpaid (sent, viewed), overdue, paid, cancelled. Items are [description, quantity, unit price].
export const invoices = [
  { id: 'INV-0013', customer: 'Alex Smith', due: 'Nov 7, 2026', dueNote: 'due in 30 days', status: 'unpaid', viewed: true, items: [['Brand identity', 1, 2400], ['Website design', 1, 3200]], issued: 'Oct 8, 2026', reminders: true,
    activity: [['Viewed by Alex', '9:12am today'], ['Sent', '5:40pm Oct 8, 2026'], ['Created', '5:32pm Oct 8, 2026']] },
  { id: 'INV-0012', customer: 'Meridian Health', due: 'Oct 20, 2026', dueNote: 'due in 12 days', status: 'unpaid', items: [['Quarterly retainer', 1, 8450]], issued: 'Sep 20, 2026', reminders: true,
    activity: [['Sent', '10:02am Sep 20, 2026'], ['Created', '9:48am Sep 20, 2026']] },
  { id: 'INV-0011', customer: 'Northwind Ltd', due: 'Sep 30, 2026', dueNote: '8 days late', status: 'overdue', items: [['Strategy workshop', 1, 3200]], issued: 'Sep 1, 2026', reminders: true,
    activity: [['Due date passed', 'Sep 30, 2026'], ['Reminder sent', 'Sep 27, 2026'], ['Viewed', 'Sep 25, 2026']] },
  { id: 'INV-0010', customer: 'Acme Corp', due: 'Oct 15, 2026', dueNote: 'due in 7 days', status: 'unpaid', viewed: true, listViewed: true, items: [['Design sprint', 1, 1200]], issued: 'Sep 15, 2026', reminders: true,
    activity: [['Viewed', 'Sep 18, 2026'], ['Sent', 'Sep 15, 2026']] },
  { id: 'DRAFT-0014', customer: 'Alex Smith', due: 'Nov 22, 2026', status: 'draft', items: [['Brand identity', 1, 2400], ['Website design', 1, 3200]], issued: '—', reminders: true,
    activity: [['Saved automatically', '2 hours ago']] },
  { id: 'INV-0009', customer: 'Orion Labs', due: 'Oct 2, 2026', status: 'paid', paidOn: 'Oct 2, 2026', items: [['Illustrations', 1, 2400]], issued: 'Sep 2, 2026', reminders: true,
    activity: [['Paid', 'Oct 2, 2026'], ['Sent', 'Sep 2, 2026']] },
  { id: 'INV-0008', customer: 'Northwind Ltd', due: 'Sep 28, 2026', status: 'paid', paidOn: 'Sep 28, 2026', items: [['Website maintenance', 1, 4150]], issued: 'Aug 28, 2026', reminders: true,
    activity: [['Paid', 'Sep 28, 2026'], ['Sent', 'Aug 28, 2026']] },
  // More invoices (Dec 10, 2026), so the list and its summary have something to show.
  { id: 'INV-0007', customer: 'Meridian Health', due: 'Sep 15, 2026', status: 'paid', paidOn: 'Sep 14, 2026', items: [['Clinic signage', 1, 5200]], issued: 'Aug 15, 2026', reminders: true,
    activity: [['Paid', 'Sep 14, 2026'], ['Sent', 'Aug 15, 2026']] },
  { id: 'INV-0006', customer: 'Acme Corp', due: 'Sep 25, 2026', dueNote: '13 days late', status: 'overdue', items: [['Pitch deck design', 1, 1800]], issued: 'Aug 26, 2026', reminders: true,
    activity: [['Due date passed', 'Sep 25, 2026'], ['Reminder sent', 'Sep 22, 2026'], ['Sent', 'Aug 26, 2026']] },
  { id: 'INV-0005', customer: 'Orion Labs', due: 'Aug 30, 2026', status: 'paid', paidOn: 'Aug 29, 2026', items: [['Product illustrations', 1, 3600]], issued: 'Jul 30, 2026', reminders: true,
    activity: [['Paid', 'Aug 29, 2026'], ['Sent', 'Jul 30, 2026']] },
  { id: 'INV-0003', customer: 'Alex Smith', due: 'Aug 20, 2026', status: 'paid', paidOn: 'Aug 18, 2026', items: [['Logo refresh', 1, 950]], issued: 'Jul 21, 2026', reminders: true,
    activity: [['Paid', 'Aug 18, 2026'], ['Sent', 'Jul 21, 2026']] },
  { id: 'INV-0004', customer: 'Northwind Ltd', due: 'Aug 2, 2026', status: 'paid', paidOn: 'Aug 2, 2026', archived: true, items: [['Brand workshop', 1, 3200]], issued: 'Jul 3, 2026', reminders: true,
    activity: [['Paid', 'Aug 2, 2026'], ['Sent', 'Jul 3, 2026']] },
];

export const tasks = [
  // Stage 1 is one person (specification for the designer, section 2; decision 1B, Dec 8, 2026): only what Lighthouse asks the
  // account owner to do (sections 5.1 and 5.4), no approvals between people. icon: the Entity on the TaskCard; meta: the footer.
  { id: 'k1', title: 'Send a proof of address', type: 'Account check', status: 'To do', tone: 'azure', icon: 'file', meta: 'Due Sep 12, 2026', warn: true, action: 'upload' },
  { id: 'k2', title: 'Verify your identity again', type: 'Yearly check', status: 'To do', tone: 'azure', icon: 'face-id', meta: 'Due Sep 30, 2026', action: 'verify' },
  { id: 'k3', title: 'Activate Spare card', type: 'Physical card ••3745', status: 'To do', tone: 'azure', icon: 'credit-card', meta: 'Delivered Sep 4, 2026', action: 'activate' },
  { id: 'k4', title: 'Grab', type: 'Payment dispute: 3 questions', amount: 18.2, status: 'To do', tone: 'azure', icon: 'receipt', meta: 'Opened Sep 3, 2026', action: 'answer' },
  { id: 'k7', title: 'Add details to a deposit', type: 'Deposit check', amount: 25000, status: 'To do', tone: 'azure', icon: 'bank', meta: 'Due Sep 15, 2026', action: 'deposit' },
  { id: 'k8', title: 'Confirm your tax residency', type: 'Yearly check', status: 'To do', tone: 'azure', icon: 'file', meta: 'Due Oct 1, 2026', action: 'tax' },
  { id: 'k5', title: 'Deli 77', type: 'Payment dispute', amount: 63.53, status: 'In review', tone: 'neutral', icon: 'receipt', meta: 'We reply by Sep 26, 2026' },
  { id: 'k6', title: 'Your sending wallet', type: 'Wallet check', status: 'In review', tone: 'neutral', icon: 'wallet', meta: 'We reply by Sep 8, 2026' },
  { id: 'k9', title: 'Uber', type: 'Payment dispute', amount: 24.6, status: 'In review', tone: 'neutral', icon: 'receipt', meta: 'We reply by Sep 24, 2026' },
  { id: 'k10', title: 'New phone number', type: 'Account change', status: 'In review', tone: 'neutral', icon: 'face-id', meta: 'We reply by Sep 9, 2026' },
];

export const completedTasks = [
  { id: 'd0', title: 'Netflix', result: 'Dispute: refunded', amount: 15.99, date: 'Aug 30, 2026', status: 'Done', tone: 'green', icon: 'receipt' },
  { id: 'd1', title: 'Main card activated', result: 'Physical card ••5555', date: 'Aug 28, 2026', status: 'Done', tone: 'green', icon: 'credit-card' },
  { id: 'd2', title: 'DBS ••4417 added', result: 'Bank account', date: 'Aug 22, 2026', status: 'Done', tone: 'green', icon: 'bank' },
  { id: 'd3', title: 'Identity verified', result: 'Account check', date: 'Aug 20, 2026', status: 'Done', tone: 'green', icon: 'face-id' },
  { id: 'd4', title: 'Phone number confirmed', result: 'Account check', date: 'Aug 19, 2026', status: 'Done', tone: 'green', icon: 'file' },
];

export const moneyMovement = {
  in: { total: 14067.2, avg: 11400, items: [['Northwind Ltd', 'Customer payment', 3150], ['Meridian Health', 'Customer payment', 1975], ['Acme Corp', 'Customer payment', 1450], ['Stripe payout', 'Payout', 8450]],
    max: 15000, series: [{ label: 'Sep', value: 12375 }, { label: 'Oct', value: 14067.2 }] },
  spent: { total: 89003.37, avg: 82600, items: [['DBS ••4417, August', 'Withdrawal', -78900], ['DBS ••4417', 'Withdrawal', -3000], ['AWS', 'Card payment', -412.6], ['Apple', 'Card payment', -1299]],
    max: 100000, series: [{ label: 'Sep', value: 76196.63 }, { label: 'Oct', value: 89003.37 }] },
};
