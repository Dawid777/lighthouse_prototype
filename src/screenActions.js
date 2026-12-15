// What a person can do on each screen of the iOS prototype, listed beside the iPhone on the desktop presentation (/ios/).
// The app in the frame reports what is showing (IosApp.jsx): the path (the hash without #/), the page's heading, and the open
// sheet or alert, by its data-actions-key or its title. One list per screen, sheet or alert, top to bottom as it reads.
// A list: { path | dialog, heading?, title, actions: [[action, what happens], …] }. In a path, * stands for one segment
// (an id); the first list that fits wins, so specific paths come before general ones. "Prototype only" marks an action
// the prototype answers with a note instead of the real step.

const TABS = ['Tab bar', 'Moves between Home, Cards, Payments, Activity and More.'];
const BACK = ['Back', 'Goes back to the screen before.'];
const TERMS = ['Terms and privacy', 'Prototype only: a note says the terms open in a new tab.'];

const LISTS = [
  // ——— Sheets and alerts (looked up first, by the title of what is open)
  { dialog: 'Country code', title: 'Country code sheet', actions: [
    ['Search countries', 'Narrows the list as you type.'],
    ['A country', 'Picks its dialling code and closes the sheet.'],
  ] },
  { dialog: 'Why four random words?', title: 'Why four random words? sheet', actions: [
    ['Close', 'Goes back to the password.'],
  ] },
  { dialog: /Would Like to Access the Camera/, title: 'Camera access alert', actions: [
    ['Allow', 'Opens the camera to photograph the ID.'],
    ['Don’t Allow', 'Closes the alert. The ID can still be uploaded as a file.'],
  ] },
  { dialog: 'Face ID didn’t recognise you', title: 'Face ID alert', actions: [
    ['Try Face ID again', 'Runs Face ID again. This time it recognises you.'],
    ['Use your password', 'Opens Sign in with your email and password.'],
    ['Cancel', 'Closes the alert and stays on this screen.'],
  ] },
  { dialog: 'Search', title: 'Search', actions: [
    ['Search Lighthouse', 'Narrows the results as you type.'],
    ['Go to', 'Opens a section: Home, Cards, Payments, Activity, Invoices, Tasks, Settings, Help and more.'],
    ['Actions', 'Starts Send money, Add money, Transfer funds, New card or New invoice.'],
  ] },
  { dialog: 'Notifications', title: 'Notifications', actions: [
    ['Nothing to do', 'You’re all caught up. New activity shows up here.'],
  ] },
  { dialog: 'Send money', title: 'Send money sheet', actions: [
    ['To', 'Who gets the money. Required.'],
    ['Amount', 'How much USDC to send. It can’t be more than the account has available.'],
    ['From', 'Operating or Reserve, with what each has available.'],
    ['Note', 'Optional, for the recipient.'],
    ['Review', 'Checks the fields, then shows the payment to confirm.'],
    ['Close', 'Closes the sheet without sending.'],
  ] },
  { dialog: 'Review payment', title: 'Review payment sheet', actions: [
    ['Back', 'Goes back to change the payment.'],
    ['Send', 'Sends the payment. A step-up with Face ID comes first.'],
  ] },
  { dialog: 'Payment sent', title: 'Payment sent sheet', actions: [
    ['Done', 'Closes the sheet. The payment shows at the top of Home and Activity.'],
  ] },
  { dialog: 'Add money', title: 'Add money sheet', actions: [
    ['Bank transfer', 'From your bank in AED or USD. Takes 1–2 business days.'],
    ['USDC from a wallet', 'From a crypto wallet or exchange. Within an hour, no Lighthouse fee.'],
    ['Continue', 'Goes to the next step of the way you chose.'],
  ] },
  { dialog: 'Your sending wallet', title: 'Your sending wallet sheet', actions: [
    ['Wallet or exchange', 'Where the USDC comes from: Coinbase, Binance, Kraken and others.'],
    ['Wallet address', 'An address with “dead” in it is refused, to show a blocked wallet.'],
    ['Continue', 'Checks the wallet, then asks for the network.'],
    ['Use another wallet or Use a bank transfer', 'Shown when the wallet can’t be used.'],
  ] },
  { dialog: 'Which network will your wallet send on?', title: 'Network sheet', actions: [
    ['Base or Solana', 'The networks Lighthouse receives USDC on.'],
    ['Another network', 'Explains it can’t be received and offers a bank transfer.'],
    ['Where do I find the network in my wallet?', 'Opens a short how-to.'],
    ['My wallet will send USDC on …', 'Confirms the network. Required before the address shows.'],
    ['Show address', 'Shows your deposit address.'],
  ] },
  { dialog: /^Your (Base|Solana) address$/, title: 'Deposit address sheet', actions: [
    ['Copy address', 'Copies the whole address to paste into your wallet.'],
    ['Change network', 'Goes back to pick the other network.'],
    ['Try again', 'Shown when the address can’t load.'],
    ['Done', 'Closes the sheet.'],
  ] },
  { dialog: 'Before your first bank transfer', title: 'Bank transfer terms sheet', actions: [
    ['[Partner name] terms', 'The row opens the partner’s terms, version 1.0.'],
    ['Accept and continue', 'Accepts once. Next time the sheet starts at the amount.'],
    ['Not now', 'Closes the sheet.'],
  ] },
  { dialog: 'Bank transfer', title: 'Bank transfer sheet', actions: [
    ['Currency', 'AED or USD.'],
    ['You send', 'The amount. The price in USDC, our rate and the fee update as you type. Below the minimum shows an error.'],
    ['Get transfer details', 'Shows where to send the money.'],
    ['Add from a wallet or Try again', 'Shown when there’s no live rate.'],
    ['Back', 'Goes back to the ways to add money.'],
  ] },
  { dialog: 'Your transfer details', title: 'Transfer details sheet', actions: [
    ['Copy', 'Copies each detail: account name, IBAN, bank and SWIFT code, amount, and the reference when there is one.'],
    ['Cancel transfer', 'Drops these details.'],
    ['Done', 'Closes the sheet. The transfer waits in Activity until the money arrives.'],
  ] },
  { dialog: 'Waiting for your bank transfer', title: 'Transfer status sheet', actions: [
    ['See transfer details', 'Shows the details to send the money to again.'],
    ['Done', 'Closes the sheet.'],
  ] },
  { dialog: 'Converting to USDC', title: 'Transfer status sheet', actions: [
    ['Done', 'Closes the sheet. The money arrived and is being converted.'],
  ] },
  { dialog: 'Money added', title: 'Transfer status sheet', actions: [
    ['Done', 'Closes the sheet. The USDC is in the Operating account.'],
  ] },
  { dialog: 'These transfer details have expired', title: 'Expired transfer sheet', actions: [
    ['Start a new transfer', 'Starts again at the amount, with a new price.'],
  ] },
  { dialog: 'Submit an expense', title: 'Submit an expense sheet', actions: [
    ['Merchant and Amount', 'What was bought and what it cost. Required.'],
    ['Category', 'Travel, Meals, Software & SaaS, Office supplies or Other.'],
    ['Note', 'Optional.'],
    ['Send for review', 'Sends it for review. It shows under Expenses on Home.'],
  ] },
  { dialog: 'detail-tx', title: 'Transaction sheet', actions: [
    ['Receipt', 'Prototype only: a note says the receipt downloads.'],
    ['Open in Transactions', 'Opens Activity.'],
    ['Close', 'Closes the sheet.'],
  ] },
  { dialog: 'detail-card', title: 'Card sheet', actions: [
    ['Freeze card or Unfreeze card', 'Blocks or allows new payments on the card at once.'],
    ['Open in Cards', 'Opens the Cards tab.'],
    ['Close', 'Closes the sheet.'],
  ] },
  { dialog: 'detail-acc', title: 'Account sheet', actions: [
    ['Add money', 'Opens Add money.'],
    ['Send', 'Opens Send money from this account.'],
    ['Close', 'Closes the sheet.'],
  ] },
  { dialog: 'detail-exp', title: 'Expense sheet', actions: [
    ['Close', 'Closes the sheet. The expense stays in review.'],
  ] },
  { dialog: 'detail-rec', title: 'Recipient sheet', actions: [
    ['Pay again', 'Opens Send money.'],
    ['Close', 'Closes the sheet.'],
  ] },
  { dialog: /lost or stolen\?$/, title: 'Report lost or stolen sheet', actions: [
    ['Report and replace', 'Blocks the card for good and opens its replacement with a new number.'],
    ['Freeze instead', 'Freezes the card; you can unfreeze it if you find it.'],
    ['Close', 'Keeps the card as it is.'],
  ] },
  { dialog: /^Freeze ••\d+\?$/, title: 'Freeze card sheet', actions: [
    ['Freeze card', 'Declines new payments everywhere; a payment already approved may still complete.'],
    ['Close', 'Keeps the card working.'],
  ] },
  { dialog: 'card-details', title: 'Card details sheet', actions: [
    ['Card number, expiry and security code', 'Shown for 5 minutes, then hidden. They can’t be copied.'],
    ['Details didn’t appear', 'Says what to try if the partner’s details don’t load.'],
    ['Close', 'Hides the details.'],
  ] },
  { dialog: 'card-details-hidden', title: 'Card details hidden sheet', actions: [
    ['Show again', 'Asks for Face ID, then shows the details for 5 more minutes.'],
    ['Close', 'Closes the sheet.'],
  ] },
  { dialog: 'card-approval', title: 'Approve payment sheet', actions: [
    ['Approve with Face ID', 'Approves the online payment after Face ID.'],
    ['Decline', 'Declines it; nothing is taken.'],
    ['Time left', 'After 5 minutes the request expires and the payment fails.'],
  ] },
  { dialog: 'card-approval-expired', title: 'Approval expired sheet', actions: [
    ['Close', 'Closes the sheet. To pay, start again at the shop.'],
  ] },
  { dialog: 'detail-ctx', title: 'Card payment sheet', actions: [
    ['Report a problem', 'On a payment that cleared: opens the dispute questions.'],
    ['Allow this category', 'On a decline caused by a switched-off category: allows it for new payments.'],
    ['Close', 'Closes the sheet.'],
  ] },
  { dialog: 'detail-ctx-report', title: 'Report a problem sheet', actions: [
    ['What happened?', 'Pick the reason. Required.'],
    ['Amount you’re questioning', 'Up to the amount that cleared.'],
    ['Tell us more', 'Optional.'],
    ['Continue', 'Sends the report for your signature.'],
  ] },
  { dialog: 'detail-ctx-sent', title: 'Report sent sheet', actions: [
    ['Close', 'Closes the sheet. The signing link in your email works for 1 hour.'],
  ] },
  { dialog: 'Confirm it’s you', title: 'Passkey dialog', actions: [
    ['Continue with passkey', 'Confirms it’s you, then shows the card details or saves the change.'],
    ['Cancel', 'Goes back.'],
  ] },
  { dialog: 'Transfer funds', title: 'Transfer funds sheet', actions: [
    ['Amount', 'How much USDC to move. Required.'],
    ['From and To', 'Operating or Reserve. They can’t be the same account.'],
    ['Reference', 'Optional.'],
    ['Set up auto transfer', 'Repeats the transfer every week or month.'],
    ['Continue', 'Shows the transfer to confirm.'],
  ] },
  { dialog: 'Review transfer', title: 'Review transfer sheet', actions: [
    ['Back', 'Goes back to change the transfer.'],
    ['Transfer', 'Asks for Face ID, then moves the money.'],
  ] },
  { dialog: 'Your transfer is done', title: 'Transfer done sheet', actions: [
    ['Done', 'Closes the sheet. Both balances are updated.'],
  ] },
  { dialog: /^(Add|Edit) item$/, title: 'Invoice item sheet', actions: [
    ['Description, quantity and price', 'The line on the invoice.'],
    ['Save', 'Adds or updates the line. The total updates.'],
    ['Remove', 'Removes the line, when editing.'],
  ] },
  { dialog: 'Payment link', title: 'Payment link sheet', actions: [
    ['Copy link', 'Copies the link the customer pays with.'],
    ['Save QR', 'Prototype only: a note says the QR is saved.'],
  ] },
  { dialog: 'Send a reminder?', title: 'Send a reminder sheet', actions: [
    ['Send reminder', 'Emails the customer the payment link.'],
    ['Cancel', 'Goes back to the invoice.'],
  ] },
  { dialog: 'Mark as paid', title: 'Mark as paid sheet', actions: [
    ['Date, method and reference', 'How the customer paid outside Lighthouse.'],
    ['Mark as paid', 'Marks the invoice paid. The payment link stops working.'],
  ] },
  { dialog: /^Cancel (INV|DRAFT)-/, title: 'Cancel invoice sheet', actions: [
    ['Cancel invoice', 'Cancels it for good. The payment link stops working.'],
    ['Keep invoice', 'Goes back without changing it.'],
  ] },
  { dialog: 'New customer', title: 'New customer sheet', actions: [
    ['Company or Person', 'Picks what the name field asks for.'],
    ['Name and email', 'Required.'],
    ['How to pay them', 'Optional: a bank account, USDC wallet or Lighthouse account.'],
    ['Save customer', 'Adds them to Customers.'],
    ['Cancel', 'Closes the sheet.'],
  ] },
  { dialog: 'Reminder email', title: 'Reminder email sheet', actions: [
    ['Send me a test', 'Prototype only: a note says the test email is sent.'],
    ['Close', 'Goes back to Reminders.'],
  ] },

  // ——— Sign up, Face ID and identity verification
  { path: 'signup', title: 'Create account', actions: [
    ['Email or mobile', 'Type an email, or digits to switch to a mobile number. An address at firefly.com already has an account.'],
    ['Country code', 'Shown for a mobile number. Opens the list of countries.'],
    ['Continue', 'Email: goes to the password. Mobile: sends a code.'],
    ['Continue with Apple or Google', 'Creates the account in one step and goes on to Face ID.'],
    TERMS,
    ['Sign in', 'Opens Sign in, for an existing account.'],
  ] },
  { path: 'signup/password', title: 'Create account: password', actions: [
    BACK,
    ['Password', 'Four random words are suggested. A weak password shows a hint.'],
    ['Suggest new words', 'Swaps in four new words.'],
    ['Why four random words?', 'Opens a short explanation.'],
    ['Continue', 'Creates the account and sends a link to the email.'],
    TERMS,
  ] },
  { path: 'signup/check-email', title: 'Check your email', actions: [
    BACK,
    ['Open the link from the email', 'Stands in for the email link: goes on to the code.'],
    ['Send a new link', 'Sends the link again.'],
    ['Change it', 'Goes back to change the email.'],
    ['Open it after 24 hours', 'Shows the expired link.'],
    TERMS,
  ] },
  { path: 'signup/code', title: 'Create account: code', actions: [
    BACK,
    ['Verification code', 'Six digits. The code is 2137; any other shows an error.'],
    ['Create account', 'Creates the account and goes on to Face ID.'],
    TERMS,
  ] },
  { path: 'signup/expired', title: 'This link has expired', actions: [
    BACK,
    ['Send a new link', 'Sends a fresh link and goes back to Check your email.'],
    ['Sign in', 'Opens Sign in.'],
    TERMS,
  ] },
  { path: 'face-id', title: 'Sign in with Face ID', actions: [
    ['Turn on Face ID', 'Runs Face ID, then goes on to identity verification.'],
    ['Not now', 'Skips Face ID and goes on to identity verification.'],
  ] },
  { path: 'verify', title: 'Verify your identity', actions: [
    BACK,
    ['Start verification', 'Goes on to choose a document.'],
  ] },
  { path: 'verify/document', title: 'Choose your document', actions: [
    BACK,
    ['Issuing country', 'The country that issued the document.'],
    ['Document', 'ID card, residence permit, passport or driving licence. Required.'],
    ['Continue', 'Goes on to get the document ready.'],
    ['Use your national ID number instead', 'Prototype only: a note says this check opens.'],
  ] },
  { path: 'verify/id-ready', title: 'Get your ID card ready', actions: [
    BACK,
    ['Take photo', 'Asks for the camera the first time, then opens it.'],
    ['Upload a file instead', 'Adds the photo from a file and goes on to the selfie.'],
  ] },
  { path: 'verify/camera', title: 'Camera', actions: [
    BACK,
    ['Take photo', 'Takes the photo and goes on to the selfie.'],
  ] },
  { path: 'verify/selfie', title: 'Take a quick selfie', actions: [
    BACK,
    ['Start face scan', 'Opens the face scan.'],
  ] },
  { path: 'verify/face-scan', title: 'Face scan', actions: [
    ['Wait', 'The scan finishes by itself, then the documents are checked.'],
    BACK,
  ] },
  { path: 'verify/checking', title: 'Checking your documents', actions: [
    ['Go to Home', 'Opens Home while the check runs. A notification says when it’s done.'],
  ] },
  { path: 'verify/done', title: 'You’re verified', actions: [
    ['Go to Home', 'Opens Home.'],
  ] },
  { path: 'verify/failed', title: 'We couldn’t verify you', actions: [
    ['Try again', 'Goes back to the selfie.'],
    ['Contact support', 'Prototype only: a note says the support chat opens.'],
  ] },

  // ——— Sign in and recovery
  { path: 'welcome', title: 'Welcome back', actions: [
    ['Sign in with Face ID', 'Runs Face ID and opens Home.'],
    ['Use your password', 'Opens Sign in with email and password.'],
    ['Use another account', 'Opens Create account.'],
  ] },
  { path: 'signin', heading: 'Sign in', title: 'Sign in', actions: [
    BACK,
    ['Email and Password', 'Any password works in the prototype.'],
    ['Sign in', 'Opens Home.'],
    ['Forgot your password?', 'Opens account recovery.'],
    ['Contact support', 'Opens the form to contact support.'],
    TERMS,
  ] },
  { path: 'signin', heading: 'Contact support', title: 'Contact support', actions: [
    BACK,
    ['What happened', 'Forgot the password, lost the phone or second factor, or someone else may have access.'],
    ['Reset password', 'Shown for a forgotten password. Prototype only: a note says the link is sent.'],
    ['Email and Anything that helps', 'How support reaches you.'],
    ['Send to support', 'Sends the request.'],
    TERMS,
  ] },
  { path: 'signin', heading: 'Thanks, we’ve got it', title: 'Request sent', actions: [
    ['Back to sign in', 'Opens Sign in.'],
    TERMS,
  ] },
  { path: 'signin', heading: 'Confirm it’s you', title: 'Confirm it’s you', actions: [
    ['Start verification', 'Checks your identity to get back in.'],
    TERMS,
  ] },
  { path: 'signin', heading: 'You’re back in', title: 'You’re back in', actions: [
    ['Set up second factor', 'Prototype only: a note says the setup opens.'],
    TERMS,
  ] },
  { path: 'signin', heading: 'We couldn’t confirm it’s you', title: 'Not confirmed', actions: [
    ['Contact support again', 'Opens the form to contact support.'],
    TERMS,
  ] },
  { path: 'signin', heading: 'This link has expired', title: 'Expired link', actions: [
    ['Contact support', 'Opens the form to contact support again.'],
    TERMS,
  ] },

  // ——— Home
  { path: 'home', heading: 'Home', title: 'Home', actions: [
    ['Search', 'Opens search: go to any section, or start Send money, Add money, Transfer funds, New card or New invoice.'],
    ['Notifications', 'Shows what’s new. Nothing is waiting yet.'],
    ['Send', 'Sends USDC in three steps: the payment, the review, then Payment sent.'],
    ['Add money', 'Adds USDC from a wallet (wallet, network, your address) or by bank transfer.'],
    ['Move', 'Opens Move money, between Operating and Reserve.'],
    ['An account', 'Swipe the accounts sideways. Tap Operating or Reserve to add money to it or send from it.'],
    ['New account', 'Prototype only: a note says opening an account isn’t in the prototype.'],
    ['Transactions', 'Tap one to see its details. All transactions opens Activity.'],
    ['Add money (no transactions yet)', 'On a new account: adds the first money.'],
    ['Try again (couldn’t load)', 'Loads Home again.'],
    TABS,
  ] },

  // ——— Cards
  { path: 'cards/new', title: 'New card', actions: [
    BACK,
    ['Card nickname', 'Required.'],
    ['Virtual or Physical', 'The kind of card. It spends the account balance; there’s no credit.'],
    ['Spend limit', 'Optional: per transaction, monthly, total or single use, and the amount.'],
    ['Require a receipt above 75.00 USDC', 'You get a prompt to add a receipt.'],
    ['Create card', 'Creates the card and shows it ready.'],
    TABS,
  ] },
  { path: 'cards/*/ready', title: 'Card ready', actions: [
    BACK,
    ['Add to Apple Wallet', 'Prototype only: Apple’s own sheet adds the card in the app.'],
    ['Continue', 'Opens the new card.'],
    ['Create another card', 'Opens New card again.'],
    TABS,
  ] },
  { path: 'cards/*/settings', title: 'Card settings', actions: [
    BACK,
    ['Card name', 'Required.'],
    ['Account', 'Card float, Operating or Reserve.'],
    ['Per month, Per day, Per payment', 'Optional limits. They only lower what the card can spend.'],
    ['Where it works', 'Switch a merchant category on or off, for example Gambling or Cash withdrawals.'],
    ['Save changes', 'A new limit or category asks for Face ID first; then it goes back to the card.'],
    TABS,
  ] },
  { path: 'cards/*/transactions', title: 'Card: Transactions', actions: [
    BACK,
    ['Overview', 'Shows the card’s details.'],
    ['Settings', 'Opens Card settings: name, account, limits and where it works.'],
    ['A transaction', 'Opens its details. A decline says why; a cleared payment can be reported.'],
    TABS,
  ] },
  { path: 'cards/*', title: 'Card', actions: [
    BACK,
    ['Overview and Transactions', 'Switch between the card’s details and its payments.'],
    ['Settings', 'Opens Card settings: name, account, limits and where it works.'],
    ['Show details', 'Asks for Face ID, then shows the number, expiry and security code for 5 minutes.'],
    ['Freeze or Unfreeze', 'Freeze asks to confirm and says where the card stops working.'],
    ['Add to Apple Wallet', 'Prototype only: Apple’s own sheet adds the card in the app.'],
    ['Spend controls: Change', 'Opens Card settings.'],
    ['Copy', 'Copies the billing address.'],
    ['Report lost or stolen', 'Blocks the card for good and sends a replacement.'],
    TABS,
  ] },
  { path: 'cards', title: 'Cards', actions: [
    ['Review', 'When a shop asks to check it’s you, the banner opens the approval with the time left.'],
    ['Manage or Subscriptions', 'Switches between all cards and the cards that pay subscriptions.'],
    ['Search cards', 'Finds a card by name or last 4 digits.'],
    ['Filters', 'Shows cards of one status: Active, Frozen or Suspended.'],
    ['Sort', 'Orders the cards by name or by what they spent this month.'],
    ['More', 'Export as CSV downloads the cards shown.'],
    ['New card', 'Opens New card.'],
    ['A card', 'Opens the card.'],
    ['Add card or Try again', 'Shown when there are no cards, or when they can’t load.'],
    TABS,
  ] },

  // ——— Activity (transactions)
  { path: 'transactions/send', title: 'Send money', actions: [
    BACK,
    ['Choose a bill', 'Reads a bill you drop or choose and fills in the payment.'],
    ['Search name or email', 'Finds a recipient.'],
    ['Create recipient', 'Opens Send money for a new recipient.'],
    ['Invite recipient', 'Prototype only: a note says the invite is sent.'],
    ['A recipient', 'Opens Send money to them.'],
    TABS,
  ] },
  { path: 'transactions/*', title: 'Transaction', actions: [
    BACK,
    ['Receipt', 'Drop a file or Choose a file to add the receipt.'],
    TABS,
  ] },
  { path: 'transactions', title: 'Activity', actions: [
    ['Filter', 'Shows one type, for example card payments. Remove the filter or Clear all to see everything.'],
    ['Sort', 'Orders the list by merchant, date or amount.'],
    ['Pending bank transfer', 'When one is waiting, it’s at the top. Tap it for its status.'],
    ['A transaction', 'Opens its details and receipt.'],
    ['Add money or Try again', 'Shown when there are no transactions, or when they can’t load.'],
    TABS,
  ] },

  // ——— Payments, money movement
  { path: 'payments', title: 'Payments', actions: [
    ['Inbox, To pay, Scheduled, Paid', 'Switches the list of bills.'],
    ['Filters and Sort', 'Narrow the bills by status or amount, or order them by vendor, due date or amount.'],
    ['Recipients', 'Prototype only: a note says recipients open.'],
    ['More', 'Copies the email address that forwards bills to the Inbox.'],
    ['Send money', 'Opens Send money.'],
    ['Upload bill', 'Adds a bill file to the Inbox.'],
    ['A bill', 'Prototype only: a note says the bill details open.'],
    ['Try again', 'Shown when payments can’t load.'],
    TABS,
  ] },
  { path: ['money-movement', 'money-movement/*'], title: 'Money movement', actions: [
    BACK,
    ['Money in or Money spent', 'Switches the chart and the list.'],
    ['Previous month and Next month', 'Moves between the months with data.'],
    ['A bar', 'Touch it to see that month’s total.'],
    ['A transaction', 'Opens Activity.'],
    TABS,
  ] },
  { path: 'move-money', title: 'Move money', actions: [
    BACK,
    ['Transfer', 'Opens Transfer funds between Operating and Reserve.'],
    ['Deposit', 'Opens Add money.'],
    ['Request', 'Opens New invoice, to ask someone to pay you.'],
    ['Payments', 'Each line opens Payments.'],
    ['A request', 'Opens the invoice.'],
    TABS,
  ] },

  // ——— Invoices
  { path: 'invoices/new', title: 'New invoice', actions: [
    BACK,
    ['Bill to', 'Pick a customer or add a new one.'],
    ['Due date', 'When the invoice is due.'],
    ['Items', 'Tap one to edit it. Add item opens a sheet for a new line.'],
    ['Pay into', 'Operating or Reserve.'],
    ['Send invoice', 'Sends it to the customer and opens it.'],
    ['Preview', 'Shows the invoice as the customer sees it.'],
    TABS,
  ] },
  { path: 'customers/pay-you', title: 'Customers: Pay you view', actions: [
    ['New customer', 'Opens a sheet to add one.'],
    ['Search', 'The search icon turns into a field in the header; the list narrows as you type.'],
    ['Views', 'All, Pay you and You pay.'],
    ['A customer', 'Opens what they owe, how you pay them and their activity.'],
    TABS,
  ] },
  { path: 'customers/you-pay', title: 'Customers: You pay view', actions: [
    ['New customer', 'Opens a sheet to add one.'],
    ['Search', 'The search icon turns into a field in the header; the list narrows as you type.'],
    ['Views', 'All, Pay you and You pay.'],
    ['A customer', 'Opens what you owe them, how you pay them and their activity.'],
    TABS,
  ] },
  { path: 'customers/*', title: 'Customer', actions: [
    BACK,
    ['Send money', 'Opens Send money with them picked.'],
    ['New invoice', 'Opens New invoice billed to them.'],
    ['More', 'Edit, Copy email, Delete contact.'],
    ['An invoice or bill', 'Opens it.'],
    TABS,
  ] },
  { path: 'customers', title: 'Customers', actions: [
    ['New customer', 'Opens a sheet to add one.'],
    ['Search', 'The search icon turns into a field in the header; the list narrows as you type, X clears it.'],
    ['Recent', 'Opens a customer you deal with often.'],
    ['Views', 'All, Pay you and You pay.'],
    ['A customer', 'Opens it.'],
    TABS,
  ] },
  { path: 'invoices/reminders', title: 'Reminders', actions: [
    BACK,
    ['Automatic reminders', 'Turns reminders on or off for every unpaid invoice.'],
    ['When to remind', '3 days before, on the due date, 3 days after, and every 7 days until paid.'],
    ['Preview email', 'Shows the reminder email.'],
    TABS,
  ] },
  { path: 'invoices/*', heading: 'Draft', title: 'Draft invoice', actions: [
    BACK,
    ['Continue editing', 'Opens the draft in New invoice.'],
    ['Delete', 'Deletes the draft and goes back to Drafts.'],
    TABS,
  ] },
  { path: 'invoices/*', title: 'Invoice', actions: [
    BACK,
    ['Share', 'Opens the payment link to copy or save as a QR.'],
    ['Remind or Send reminder', 'On an unpaid or overdue invoice: asks, then emails the customer.'],
    ['PDF', 'Downloads the invoice.'],
    ['More', 'Mark as paid, Duplicate or Cancel invoice.'],
    TABS,
  ] },
  { path: 'invoices', title: 'Invoices', actions: [
    BACK,
    ['All, Unpaid, Paid, Drafts', 'Switches the list.'],
    ['Filters and Sort', 'Narrow the invoices by status or customer, or order them by customer, number, due date or amount.'],
    ['Customers', 'Opens Customers.'],
    ['New invoice', 'Opens New invoice.'],
    ['An invoice', 'Opens it.'],
    TABS,
  ] },

  // ——— Tasks, Settings, Help, More, map
  { path: 'tasks/*', title: 'Task', actions: [
    BACK,
    ['Send document, Verify again, Activate card or Answer questions', 'Does the task. What you send moves to In review with the date we reply by; an activated card moves to Done.'],
    TABS,
  ] },
  { path: 'tasks', title: 'Tasks', actions: [
    BACK,
    ['Filters and Sort', 'Narrow the board by kind or status, or order the cards by date or amount.'],
    ['A task card', 'Opens what we need from you and its one action.'],
    TABS,
  ] },
  { path: 'settings/preferences', title: 'Preferences', actions: [
    BACK,
    ['Auto, Light, Dark', 'Changes the theme at once.'],
    ['Language and Time zone', 'Saved when changed.'],
    ['Newsletter', 'Turns the email digest on or off.'],
    TABS,
  ] },
  { path: 'settings/privacy', title: 'Privacy and data', actions: [
    BACK,
    ['Analytics and Marketing cookies', 'Turn them on or off. Essential cookies are always on.'],
    ['Export your data', 'Prototype only: a note says a link comes within 24 hours.'],
    ['Deactivate account…', 'Asks to confirm. Turned off in the prototype.'],
    TABS,
  ] },
  { path: 'settings', title: 'Account', actions: [
    BACK,
    ['Change photo', 'Prototype only: a note says the photo picker opens.'],
    ['Email: Change', 'Prototype only: a note says the email change opens.'],
    ['Name, role, country, city, phone, links', 'Edit your details. The cities follow the country.'],
    ['Save changes', 'Checks the fields and saves.'],
    ['Password and Two-factor authentication', 'Prototype only: a note says each opens.'],
    TABS,
  ] },
  { path: 'help/contact', title: 'Your conversation', actions: [
    BACK,
    ['Add to your message, Your reply or Reopen', 'Write more while you wait, answer support, or reopen a resolved conversation.'],
    ['Send', 'Adds your message to the conversation.'],
    ['Withdrawal to bank', 'Prototype only: a note says the withdrawal opens.'],
    TABS,
  ] },
  { path: 'help/dispute', title: 'Sign your dispute', actions: [
    BACK,
    ['Something’s wrong', 'Tells support the dispute needs changes.'],
    ['Sign and send', 'Signs the dispute support prepared and sends it.'],
    TABS,
  ] },
  { path: ['help/data', 'help/deposit'], title: 'Help request', actions: [
    BACK,
    ['Read', 'What support knows and what happens next. Nothing to do here yet.'],
    TABS,
  ] },
  { path: 'help', title: 'Get help', actions: [
    BACK,
    ['Withdrawal to bank', 'Attached so you don’t have to describe it. Prototype only: a note says it opens.'],
    ['What’s happening?', 'Describe the problem. Required.'],
    ['Send message', 'Starts a conversation with support.'],
    ['Help articles', 'Prototype only: a note says the article opens.'],
    ['Your conversations', 'Prototype only: a note says the conversation opens.'],
    TABS,
  ] },
  { path: 'more', title: 'More', actions: [
    ['Dawid', 'Opens your account settings.'],
    ['Invoices, Tasks, Money movement', 'Opens each one.'],
    ['Settings, Preferences, Privacy and data', 'Opens each page of settings.'],
    ['Help', 'Opens Get help.'],
    ['Prototype map', 'Lists every screen and state of the prototype.'],
    ['Log out', 'Signs out and opens Welcome back.'],
    TABS,
  ] },
  { path: 'map', title: 'Prototype map', actions: [
    ['A screen or state', 'Opens it in the iPhone.'],
  ] },
];

const segments = (pattern, path) => {
  const a = pattern.split('/'); const b = path.split('/');
  return a.length === b.length && a.every((x, i) => x === '*' || x === b[i]);
};
const fits = (want, got) => (want instanceof RegExp ? want.test(got || '') : want === got);

// The list for what the app reports: the open sheet or alert first, then the screen (by path, then heading).
export function actionsFor({ path = '', heading = '', dialog = '' }) {
  if (dialog) { const d = LISTS.find((l) => l.dialog && fits(l.dialog, dialog)); if (d) return d; }
  const pages = LISTS.filter((l) => l.path && [].concat(l.path).some((p) => segments(p, path)));
  return pages.find((l) => l.heading && fits(l.heading, heading)) || pages.find((l) => !l.heading) || null;
}
