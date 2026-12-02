// What a person can do on each screen of the iOS prototype, listed beside the iPhone on the desktop presentation (/ios/).
// Keyed by the route the app shows (the hash without #/); an open sheet can have its own list as `<route>+<sheet kind>`,
// otherwise the screen's list stays. Order: top to bottom, as the screen reads. One entry: [action, what happens].
export const SCREEN_ACTIONS = {
  home: {
    title: 'Home',
    actions: [
      ['Search', 'Opens search: go to any section, or start Send money, Add money, Transfer funds, New card or New invoice.'],
      ['Notifications', 'Shows what’s new. Nothing is waiting yet.'],
      ['Send', 'Sends USDC in three steps: the payment, the review, then Payment sent.'],
      ['Add money', 'Adds USDC from a wallet (wallet, network, your address) or by bank transfer.'],
      ['Balance chart', 'Touch a point to see the balance on that day.'],
      ['Money movement', 'Opens money in and out, month by month.'],
      ['Spending by category', 'Touch a part of the chart to see what was spent on it.'],
      ['Transactions', 'Tap one to see its details. All transactions opens Activity.'],
      ['Cards', 'Tap a card to freeze or unfreeze it. All cards opens Cards.'],
      ['Accounts', 'Tap an account to add money to it or send from it.'],
      ['Submit an expense', 'Asks to be paid back for something bought for Firefly. It then shows under Expenses.'],
      ['Tab bar', 'Moves between Home, Cards, Payments, Activity and More.'],
    ],
  },
};

export const actionsFor = (route, sheet) => SCREEN_ACTIONS[sheet ? `${route}+${sheet}` : route] || SCREEN_ACTIONS[route] || null;
