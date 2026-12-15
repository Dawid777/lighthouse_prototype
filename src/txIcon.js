// The icon of a transaction, one rule for Home and Transactions on the web and the iPhone, by the
// "Use for" line of each Serenity 2 icon (SR-109, Dec 15, 2026):
//   between your own accounts, either way: transfer      a card payment: credit-card      a bill: file
//   money in (a deposit, a reward, a refund): arrow-down-left      money out (sent, withdrawn): arrow-up-right
// The transfer comes first, because Reserve → Operating has a plus amount too. A payment sent in the prototype has no type,
// so anything that isn't a card payment or a bill is money out, never a card. A card's own list (Cards.jsx) holds only card
// payments and refunds, with the same two icons.
export const txIcon = (t) => {
  const type = t.type || '';
  if (/internal transfer/i.test(type)) return 'transfer';
  if (t.amount > 0) return 'arrow-down-left';
  if (/card payment/i.test(type)) return 'credit-card';
  return /bill|invoice/i.test(type) ? 'file' : 'arrow-up-right';
};
