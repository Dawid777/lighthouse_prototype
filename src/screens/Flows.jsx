import React, { useEffect, useRef, useState } from 'react';
import { Form } from 'react-aria-components';
import { Button, ButtonGroup, ButtonIcon, Link } from '../serenity/Button.jsx';
import { TextField, NumberField, TextArea, Select, SelectBoxGroup, Checkbox } from '../serenity/Fields.jsx';
import { Banner } from '../serenity/Status.jsx';
import { Disclosure } from '../serenity/Layout.jsx';
import { Dialog, Modal, toast } from '../serenity/Overlays.jsx';
import { DescriptionList, Stat } from '../serenity/Content.jsx';
import { Icon } from '../icons.jsx';
import { GridList, GridListItem } from '../serenity/GridList.jsx';
import { useStore, availableOf } from '../data.js';
import { IOS, stepUp } from '../platform.js';
import { fmt } from '../format.js';

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function BigAmount({ value }) {
  return <p className="text-web-display-small num lh-amount">{value} <span className="text-subtitle-small lh-amount-code">USDC</span></p>;
}

// The success result mark (Assets § Result animations, success): the library check-circle drawn as one thin line in
// Icon/Green/Strong, no plate or fill. The circle draws from the top, clockwise; the check draws in as it closes, the mark
// settles by 4% as the check lands and 8 short rays leave it (good news). The rays draw outside the box, so nothing moves.
const CHECK_PATH = 'M6.45833 10.175L8.93333 12.55L13.5417 7.7';
const RING_PATH = 'M10 2.5A7.5 7.5 0 1 1 9.999 2.5';
const RAYS = Array.from({ length: 8 }, (_, i) => {
  const a = (i * Math.PI) / 4 - Math.PI / 2;
  const p = (r) => `${(10 + r * Math.cos(a)).toFixed(3)} ${(10 + r * Math.sin(a)).toFixed(3)}`;
  return `M${p(9.25)}L${p(11)}`;
});
function SentMark() {
  return (
    <svg className="lh-sent-mark" viewBox="0 0 20 20" aria-hidden="true">
      <g className="lh-sent-rays" strokeWidth="0.625">{RAYS.map((d) => <path key={d} pathLength="1" d={d} />)}</g>
      <g className="lh-sent-check" strokeWidth="0.833">
        <path className="lh-sent-ring" pathLength="1" d={RING_PATH} />
        <path className="lh-sent-tick" pathLength="1" d={CHECK_PATH} />
      </g>
    </svg>
  );
}

// Send money: form → review → sent, in one Modal (width s). The steps change with Navigate/Axis (back plays it backwards);
// a failed submit plays Feedback/Error once on the field and moves focus to it; the sent step is Feedback/Result.
export function SendDialog({ isOpen, onClose, from: fromId = 'operating', initialStep = 'form', initialDraft }) {
  const { state, dispatch } = useStore();
  const [step, setStep] = useState(initialStep);
  const [dir, setDir] = useState('forward');
  const [draft, setDraft] = useState(initialDraft || { to: '', amount: NaN, from: fromId, note: '' });
  const [errors, setErrors] = useState({});
  const [play, setPlay] = useState(0);
  const [pending, setPending] = useState(false);
  const toRef = useRef(null);
  const amountRef = useRef(null);
  const focusRef = useRef(null);
  useEffect(() => { if (play) focusRef.current?.current?.focus(); }, [play]);
  const from = state.accounts.find((a) => a.id === draft.from);
  const go = (s, d = 'forward') => { setDir(d); setStep(s); };

  const submit = (e) => {
    e.preventDefault();
    const errs = {};
    if (!draft.to.trim()) errs.to = 'Add who you are paying.';
    if (!(draft.amount > 0)) errs.amount = 'Enter an amount above 0.';
    else if (draft.amount > availableOf(from)) errs.amount = `That is more than the ${fmt(availableOf(from))} USDC available.`;
    setErrors(errs);
    if (errs.to || errs.amount) { focusRef.current = errs.to ? toRef : amountRef; setPlay((n) => n + 1); return; }
    go('review');
  };
  const confirm = async () => {
    if (!(await stepUp())) return;
    setPending(true);
    setTimeout(() => {
      const value = Math.round(draft.amount * 100) / 100;
      dispatch({ type: 'send', from: draft.from, to: draft.to.trim(), value, note: draft.note.trim() });
      setPending(false);
      go('done');
    }, reduced() ? 0 : 700);
  };

  let body;
  if (step === 'form') {
    body = (
      <Form onSubmit={submit} validationBehavior="aria" validationErrors={errors}>
        <Dialog title="Send money" subtitle="USDC, arrives in about a minute"
          footer={<ButtonGroup><Button slot="close" variant="outlined" tone="secondary" size="m">Cancel</Button><Button type="submit" size="m">Review</Button></ButtonGroup>}>
          <TextField key={`to-${play}`} name="to" label="To" placeholder="Name, email or wallet address" autoFocus inputRef={toRef}
            value={draft.to} onChange={(v) => setDraft({ ...draft, to: v })} isInvalid={!!errors.to} errorMessage={errors.to} playError={!!errors.to && play > 0} autoComplete="off" />
          <NumberField key={`amount-${play}`} name="amount" label="Amount" placeholder="0.00" suffix="USDC" inputRef={amountRef}
            formatOptions={{ minimumFractionDigits: 2, maximumFractionDigits: 2 }} minValue={0}
            value={draft.amount} onChange={(v) => setDraft({ ...draft, amount: v })} isInvalid={!!errors.amount} errorMessage={errors.amount} playError={!!errors.amount && play > 0} />
          <SelectBoxGroup label="From" value={draft.from} onChange={(v) => setDraft({ ...draft, from: v })}
            options={state.accounts.map((a) => ({ id: a.id, label: a.name, description: `${fmt(availableOf(a))} available` }))} />
          <TextField name="note" label="Note" optional placeholder="What is it for?" value={draft.note} onChange={(v) => setDraft({ ...draft, note: v })} />
        </Dialog>
      </Form>
    );
  } else if (step === 'review') {
    body = (
      <Dialog title="Review payment"
        footer={<ButtonGroup><Button variant="outlined" tone="secondary" size="m" onPress={() => go('form', 'back')} isDisabled={pending}>Back</Button><Button size="m" autoFocus onPress={confirm} isPending={pending} pendingLabel="Sending" leading={IOS ? <Icon name="face-id" size={16} /> : null}>{`Send ${fmt(draft.amount)}`}</Button></ButtonGroup>}>
        <div><p className="text-body-small lh-muted">You send</p><BigAmount value={fmt(draft.amount)} /></div>
        <DescriptionList items={[['To', draft.to], ['From', `${from.name} account`], ['Fee', '0.00 USDC'], ['Arrives', 'In about a minute'], draft.note && ['Note', draft.note]]} />
      </Dialog>
    );
  } else {
    // Payment sent (Feedback/Result with the success result of Assets § Result animations): a check-circle draws on in
    // Icon/Green/Strong, settles by 4% with 8 short rays and rests by 1.2 s; the amount and the person come in at the copy
    // marker, then what was sent, and Done once the mark rests. No Toast: this screen is the result.
    body = (
      <Dialog title="Payment sent" className="motion-feedback-result lh-sent" footer={<ButtonGroup><Button slot="close" size="m" autoFocus>Done</Button></ButtonGroup>}>
        <div className="lh-sent-hero">
          <SentMark />
          <div className="lh-sent-copy" data-motion-part="copy">
            <BigAmount value={fmt(draft.amount)} />
            <p className="text-body-large lh-secondary">On its way to <strong className="text-body-strong-large">{draft.to}</strong>. It arrives in about a minute.</p>
          </div>
        </div>
        <div className="lh-sent-receipt" data-motion-part="copy">
          <DescriptionList items={[['To', draft.to], ['From', `${from.name} account`], ['Fee', '0.00 USDC'], draft.note && ['Note', draft.note]].filter(Boolean)} />
        </div>
      </Dialog>
    );
  }
  return (
    <Modal width="m" isOpen={isOpen} onOpenChange={(o) => !o && onClose()} isDismissable={step !== 'review' || !pending}>
      <div key={step} className="motion-navigate-axis lh-step" data-motion-direction={dir === 'back' ? 'back' : undefined}>{body}</div>
    </Modal>
  );
}

// Add money (Figma page "👷 Design: Add money", 545:21868): how (1.0) → your sending wallet (1.1, 1.1.a) → network
// (1.2, 1.2.a) → your address (1.3, 1.3.a copied, 1.3.b unavailable), in one Modal. Base and Solana both stay until UXQ-17.
// Section 2, bank transfer: partner terms once (2.0) → amount and quote (2.1, 2.1.a below the minimum, 2.1.b no live rate)
// → transfer details (2.2 account in your name, 2.2.a with a reference, UXQ-16) → status (2.3 waiting, 2.3.a converting,
// 2.3.b added) and expired details (2.4). [Partner name] and [Partner bank] stay placeholders until the provider is chosen;
// limits (UXQ-14) and the rate hold (UXQ-15) are open, so the numbers are examples. The steps change with Navigate/Axis.
const NETWORKS = {
  base: { label: 'Base', description: 'Called Base in most wallets and exchanges', address: '0x7a3F9cE14B2d0e58A1c63F70d9B452aE81C06f3D' },
  solana: { label: 'Solana', description: 'Called Solana or SOL', address: 'F3kq9Vx7Rt2bWm8Lp4Cz6Hn1Jd5Ys9Qa2Ue7Tg3Kw8B' },
  other: { label: 'Another network', description: 'Ethereum, Polygon, Arbitrum and others' },
};
const WALLETS = ['Coinbase', 'Binance', 'Kraken', 'MetaMask', 'Phantom', 'Another wallet or exchange'];
const CURRENCIES = {
  AED: { label: 'AED · UAE dirham', other: 'You can also send USD. Its bank charges are higher.', fee: 15, rate: 3.679, market: 3.6725, min: 100, headroom: 36725 },
  USD: { label: 'USD · US dollar', other: 'Your bank usually charges more for USD than for AED.', fee: 4, rate: 1.0018, market: 1, min: 30, headroom: 10000 },
};
const HEADROOM_UNTIL = 'Jan 1, 2027';
const quoteOf = (amount, c) => { const get = (amount - c.fee) / c.rate; return { get: Math.floor(get * 100) / 100, diff: Math.round((amount - c.fee - get * c.market) * 100) / 100 }; };
const rate4 = (n) => n.toLocaleString('en-US', { minimumFractionDigits: 4, maximumFractionDigits: 4 });
const BANK_DETAILS = {
  named: [['Account name', 'Firefly LLC'], ['IBAN', 'AE07 0331 2345 6789 0123 456'], ['Bank and SWIFT code', '[Partner bank] · PTNRAEADXXX']],
  reference: [['Account name', '[Partner name] client account'], ['IBAN', 'AE46 0260 0010 1234 5678 901'], ['Bank and SWIFT code', '[Partner bank] · PTNRAEADXXX']],
};
const REFERENCE = 'LH-7Q4K92';
const DETAILS_UNTIL = '11:59pm Dec 8, 2026';
let termsAccepted = false; // the partner terms are accepted once (UX-16); a reload starts over
const looksLikeAddress = (v) => /^0x[0-9a-fA-F]{40}$/.test(v.trim()) || /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(v.trim());

export function AddMoneyDialog({ isOpen, onClose, initialStep = 'method', preset = {} }) {
  const { state, dispatch } = useStore();
  const [step, setStep] = useState(initialStep);
  const [dir, setDir] = useState('forward');
  const [method, setMethod] = useState(preset.method ?? null);
  const [wallet, setWallet] = useState({ address: preset.address ?? '', name: preset.wallet ?? null });
  const [blocked, setBlocked] = useState(!!preset.blocked);
  const [network, setNetwork] = useState(preset.network ?? 'base');
  const [confirmed, setConfirmed] = useState(preset.confirmed ?? false);
  const [unavailable, setUnavailable] = useState(!!preset.unavailable);
  const [currency, setCurrency] = useState(preset.currency ?? 'AED');
  const [amount, setAmount] = useState(preset.amount ?? 10000);
  const [noRate, setNoRate] = useState(!!preset.noRate);
  const [stage, setStage] = useState(preset.stage ?? 'waiting');
  const [errors, setErrors] = useState({});
  const [play, setPlay] = useState(0);
  const [pending, setPending] = useState(false);
  const addrRef = useRef(null);
  useEffect(() => { if (play) addrRef.current?.focus(); }, [play]);
  const go = (s, d = 'forward') => { setDir(d); setErrors({}); setStep(s); };
  const bank = () => go(termsAccepted ? 'bank' : 'terms');
  const cur = CURRENCIES[currency];
  const amountError = !(amount > 0) ? 'Enter how much you send.'
    : amount < cur.min ? `Send at least ${fmt(cur.min)} ${currency}.`
    : amount > cur.headroom ? `You can add up to ${fmt(cur.headroom)} ${currency} until ${HEADROOM_UNTIL}.` : null;
  const quote = amountError ? null : quoteOf(amount, cur);
  const copyValue = (label, value, description) => { const done = () => toast(`${label} copied`, 'neutral', { icon: 'check', description }); try { navigator.clipboard.writeText(value).then(done, done); } catch { done(); } };
  const net = NETWORKS[network];
  const available = state.accounts.find((a) => a.id === 'operating').available;
  const copy = () => { const done = () => toast(`${net.label} address copied`, 'success'); try { navigator.clipboard.writeText(net.address).then(done, done); } catch { done(); } };
  const secondary = (label, onPress, extra = {}) => <Button variant="outlined" tone="secondary" size="m" onPress={onPress} {...extra}>{label}</Button>;

  let body;
  if (step === 'method') {
    const submit = (e) => { e.preventDefault(); if (!method) { setErrors({ method: 'Choose how to add money.' }); return; } if (method === 'bank') bank(); else go('wallet'); };
    body = (
      <Form onSubmit={submit} validationBehavior="aria">
        <Dialog title="Add money" subtitle={`Available now: ${fmt(available)} USDC`}
          footer={<ButtonGroup><Button slot="close" variant="outlined" tone="secondary" size="m">Cancel</Button><Button type="submit" size="m">Continue</Button></ButtonGroup>}>
          <SelectBoxGroup aria-label="How to add money" orientation="vertical" value={method} onChange={(v) => { setMethod(v); setErrors({}); }}
            isInvalid={!!errors.method} errorMessage={errors.method}
            options={[
              { id: 'bank', label: 'Bank transfer', description: '1–2 business days · Fee shown before you confirm', icon: 'bank' },
              { id: 'wallet', label: 'USDC from a wallet', description: 'Within an hour · No Lighthouse fee', icon: 'wallet' },
            ]} />
        </Dialog>
      </Form>
    );
  } else if (step === 'wallet') {
    const submit = (e) => {
      e.preventDefault();
      const errs = {};
      if (!wallet.address.trim()) errs.address = 'Enter the wallet address.';
      else if (!looksLikeAddress(wallet.address)) errs.address = 'Check the address: it starts with 0x, or it is a Solana address.';
      if (!wallet.name) errs.name = 'Choose your wallet or exchange.';
      setErrors(errs);
      if (errs.address || errs.name) { setPlay((n) => n + 1); return; }
      setPending(true);
      setTimeout(() => { setPending(false); if (/dead/i.test(wallet.address)) setBlocked(true); else go('network'); }, reduced() ? 0 : 700);
    };
    body = (
      <Form onSubmit={submit} validationBehavior="aria">
        <Dialog title="Your sending wallet" isDismissible subtitle={blocked ? undefined : 'Tell us where the USDC will come from. We check the wallet before we show your address.'}
          footer={blocked
            ? <ButtonGroup>{secondary('Use another wallet', () => { setBlocked(false); setWallet({ address: '', name: wallet.name }); setPlay((n) => n + 1); })}<Button size="m" onPress={bank}>Use a bank transfer</Button></ButtonGroup>
            : <ButtonGroup>{secondary('Back', () => go('method', 'back'), { isDisabled: pending })}<Button type="submit" size="m" isPending={pending} pendingLabel="Checking the wallet">Continue</Button></ButtonGroup>}>
          <TextField key={`a-${play}`} label="Wallet address" placeholder="0x… or a Solana address" autoFocus inputRef={addrRef} autoComplete="off" inputClassName="text-code-medium"
            value={wallet.address} onChange={(v) => { setWallet({ ...wallet, address: v }); setBlocked(false); setErrors({}); }} isReadOnly={pending}
            isInvalid={!!errors.address} errorMessage={errors.address} playError={!!errors.address && play > 0} />
          <Select label="Wallet or exchange" items={WALLETS} selectedKey={wallet.name} onSelectionChange={(k) => { setWallet({ ...wallet, name: k }); setErrors({}); }}
            isInvalid={!!errors.name} errorMessage={errors.name} />
          {blocked && <Banner tone="neutral" title="This wallet can’t be used to add money">Try another wallet, or add money by bank transfer.</Banner>}
        </Dialog>
      </Form>
    );
  } else if (step === 'network') {
    const other = network === 'other';
    const submit = (e) => { e.preventDefault(); if (other) { bank(); return; } if (!confirmed) { setErrors({ confirm: 'Confirm the network to continue.' }); return; } go('address'); };
    body = (
      <Form onSubmit={submit} validationBehavior="aria">
        <Dialog title="Which network will your wallet send on?" isDismissible subtitle="Pick the network your wallet or exchange shows when you send USDC."
          footer={<ButtonGroup>{secondary('Back', () => go('wallet', 'back'))}<Button type="submit" size="m">{other ? 'Use a bank transfer' : 'Show address'}</Button></ButtonGroup>}>
          <SelectBoxGroup aria-label="Network" orientation="vertical" value={network} onChange={(v) => { setNetwork(v); setConfirmed(false); setErrors({}); }}
            options={Object.entries(NETWORKS).map(([id, n]) => ({ id, label: n.label, description: n.description }))} />
          {other
            ? <Banner tone="neutral" title="Lighthouse can’t receive USDC on other networks">Switch your wallet to Base or Solana, or add money by bank transfer.</Banner>
            : (
              <>
                <Disclosure title="Where do I find the network in my wallet?">
                  In your wallet or exchange, choose Send or Withdraw, pick USDC, then look for Network. Choose the same one here.
                </Disclosure>
                <div className="srn-field">
                  <Checkbox isSelected={confirmed} onChange={(v) => { setConfirmed(v); setErrors({}); }} isInvalid={!!errors.confirm}>{`My wallet will send USDC on ${net.label}`}</Checkbox>
                  {errors.confirm && <p className="srn-field-error text-body-small" role="alert">{errors.confirm}</p>}
                </div>
              </>
            )}
        </Dialog>
      </Form>
    );
  } else if (step === 'terms') {
    body = (
      <Dialog title="Before your first bank transfer" subtitle="Here’s how money from your bank reaches your Lighthouse account."
        footer={<ButtonGroup>{secondary('Not now', () => go('method', 'back'))}<Button size="m" autoFocus onPress={() => { termsAccepted = true; go('bank'); }}>Accept and continue</Button></ButtonGroup>}>
        <DescriptionList items={[['1. Your bank', 'You send AED from an account in your own name.'], ['2. Exchange partner', '[Partner name] converts it to USDC.'], ['3. Your account', 'The USDC arrives in your Lighthouse account.']]} />
        <p className="text-body-medium lh-muted">Lighthouse doesn’t hold your money on the way. [Partner name] does the conversion under its own terms. You don’t need an account with them.</p>
        {/* The partner's terms as a document row (Figma 2.0 and iOS 2.0.e, variant A of Dec 3, 2026), then the consent line. */}
        <GridList id="partner-terms" label="Partner terms" onAction={() => toast('The partner terms open here once the partner is chosen')}>
          <GridListItem id="terms" description="Version 1.0">[Partner name] terms</GridListItem>
        </GridList>
        <p className="text-body-medium lh-muted">By accepting, you agree to [Partner name] terms. You do this once.</p>
      </Dialog>
    );
  } else if (step === 'bank') {
    const submit = (e) => {
      e.preventDefault();
      if (amountError) { setErrors({ amount: amountError }); setPlay((n) => n + 1); return; }
      setPending(true);
      setTimeout(() => { setPending(false); go('details'); }, reduced() ? 0 : 700);
    };
    body = noRate ? (
      <Dialog title="Bank transfer"
        footer={<ButtonGroup>{secondary('Add from a wallet', () => { setMethod('wallet'); go('wallet'); })}<Button size="m" onPress={() => setNoRate(false)}>Try again</Button></ButtonGroup>}>
        <Banner tone="warning" title="Bank transfer isn’t available right now">We can’t get a live rate, so we can’t show you a price. Try again later, or add USDC from a wallet.</Banner>
      </Dialog>
    ) : (
      <Form onSubmit={submit} validationBehavior="aria">
        <Dialog title="Bank transfer"
          footer={<ButtonGroup>{secondary('Back', () => go('method', 'back'), { isDisabled: pending })}<Button type="submit" size="m" isPending={pending} pendingLabel="Getting your details">Get transfer details</Button></ButtonGroup>}>
          <Select label="Send from" items={Object.entries(CURRENCIES).map(([id, c]) => ({ id, label: c.label }))} selectedKey={currency}
            onSelectionChange={(k) => { setCurrency(k); setErrors({}); }} description={cur.other} />
          <NumberField key={`amt-${play}`} label="You send" placeholder="0.00" suffix={currency} inputRef={addrRef} autoFocus
            formatOptions={{ minimumFractionDigits: 2, maximumFractionDigits: 2 }} minValue={0} isReadOnly={pending}
            value={amount} onChange={(v) => { setAmount(v); setErrors({}); }}
            description={`Minimum ${fmt(cur.min)} ${currency}. You can add ${fmt(cur.headroom)} ${currency} more until ${HEADROOM_UNTIL}.`}
            isInvalid={!!errors.amount} errorMessage={errors.amount} playError={!!errors.amount && play > 0} />
          {quote && !errors.amount && (
            <>
              <Stat value={fmt(quote.get)} description="Arrives in 1–2 business days">You get, USDC</Stat>
              <DescriptionList items={[
                ['Leaves your bank', `${fmt(amount)} ${currency}`],
                ['Exchange fee', `${fmt(cur.fee)} ${currency}`],
                ['Your bank’s charges', 'Set by your bank, outside Lighthouse'],
                ['Our rate', `1 USDC = ${rate4(cur.rate)} ${currency}`],
                ['Market rate', `1 USDC = ${rate4(cur.market)} ${currency}`],
                ['Rate difference', `${fmt(quote.diff)} ${currency}`],
              ]} />
              <p className="text-body-medium lh-muted">It takes longer after your bank’s cut-off time, on weekends and public holidays, and the first time you send from a new bank account.</p>
            </>
          )}
        </Dialog>
      </Form>
    );
  } else if (step === 'details') {
    const withRef = !!preset.reference;
    const q = quoteOf(amount, cur);
    const copyField = (label, value, description, onCopy) => (
      <TextField key={label} label={label} value={value} isReadOnly description={description}
        trailing={<ButtonIcon size="xs" aria-label={`Copy ${label.toLowerCase()}`} onPress={onCopy || (() => copyValue(label, value))}><Icon name="copy" size={16} /></ButtonIcon>} />
    );
    body = (
      <Dialog title="Your transfer details" subtitle={`Send exactly ${fmt(amount)} ${currency} from your bank. Copy each detail into your banking app.`}
        footer={<ButtonGroup>{secondary('Cancel transfer', () => { onClose(); toast('Bank transfer cancelled'); })}<Button size="m" onPress={() => { dispatch({ type: 'bank-pending' }); onClose(); }}>Done</Button></ButtonGroup>}>
        <Banner tone="warning" title="Send from an account in your own name">A transfer from someone else’s account is sent back to it. That takes up to 5 business days.</Banner>
        {withRef && copyField('Reference', REFERENCE, 'Add it to your transfer exactly as shown. Without it, we can’t match the money to you.', () => copyValue('Reference', REFERENCE, REFERENCE))}
        {BANK_DETAILS[withRef ? 'reference' : 'named'].map(([label, value]) => copyField(label, value))}
        {copyField('Amount', `${fmt(amount)} ${currency}`, undefined, () => copyValue('Amount', fmt(amount)))}
        <DescriptionList items={[['You get', `${fmt(q.get)} USDC, in 1–2 business days`], ['Use these details by', DETAILS_UNTIL]]} />
      </Dialog>
    );
  } else if (step === 'status') {
    const q = quoteOf(amount, cur);
    const from = `From ${fmt(amount)} ${currency}`;
    body = stage === 'added' ? (
      <Dialog title="Money added" footer={<ButtonGroup><Button slot="close" size="m" autoFocus>Done</Button></ButtonGroup>}>
        <Stat value={fmt(q.get)} description={from}>Added, USDC</Stat>
        <DescriptionList items={[['Sent from your bank', `${fmt(amount)} ${currency}`], ['Exchange fee', `${fmt(cur.fee)} ${currency}`], ['Our rate', `1 USDC = ${rate4(cur.rate)} ${currency}`], ['Added', '9:20am Dec 2, 2026']]} />
      </Dialog>
    ) : stage === 'converting' ? (
      <Dialog title="Converting to USDC" footer={<ButtonGroup><Button slot="close" size="m" autoFocus>Done</Button></ButtonGroup>}>
        <Stat value={fmt(q.get)} description={from}>Expected, USDC</Stat>
        <DescriptionList items={[['Status', 'Received from your bank, converting to USDC'], ['Received', '9:12am Dec 2, 2026'], ['Usually takes', 'A few minutes']]} />
        <p className="text-body-medium lh-muted">Nothing for you to do. We’ll let you know when it’s in your balance.</p>
      </Dialog>
    ) : (
      <Dialog title="Waiting for your bank transfer"
        footer={<ButtonGroup>{secondary('See transfer details', () => go('details'))}<Button slot="close" size="m" autoFocus>Done</Button></ButtonGroup>}>
        <Stat value={fmt(q.get)} description={from}>Expected, USDC</Stat>
        <DescriptionList items={[['Status', 'Waiting for the money to leave your bank'], ['Started', '2:05pm Dec 1, 2026'], ['Usually takes', '1–2 business days'], ['What you can do', 'Check that your bank sent it. If it’s still waiting after Dec 3, contact us.']]} />
        <p className="text-body-medium lh-muted">This money isn’t in your balance yet. We add it when the USDC arrives.</p>
      </Dialog>
    );
  } else if (step === 'expired') {
    body = (
      <Dialog title="These transfer details have expired"
        footer={<ButtonGroup><Button slot="close" variant="outlined" tone="secondary" size="m">Close</Button><Button size="m" autoFocus onPress={() => go('bank')}>Start a new transfer</Button></ButtonGroup>}>
        <p className="text-body-medium">{`You didn’t send the transfer by ${DETAILS_UNTIL}, so we closed it. No money left your account.`}</p>
        <p className="text-body-medium lh-muted">Start a new transfer to get a new price and new details.</p>
      </Dialog>
    );
  } else {
    body = unavailable ? (
      <Dialog title={`Your ${net.label} address`}
        footer={<ButtonGroup><Button slot="close" variant="outlined" tone="secondary" size="m">Close</Button><Button size="m" onPress={() => setUnavailable(false)}>Try again</Button></ButtonGroup>}>
        <Banner tone="danger" title="We can’t show your address right now">Try again in a few minutes, or add money by bank transfer.</Banner>
      </Dialog>
    ) : (
      <Dialog title={`Your ${net.label} address`} subtitle="Copy the whole address and paste it into your wallet."
        footer={<ButtonGroup>{secondary('Change network', () => go('network', 'back'))}<Button slot="close" size="m">Done</Button></ButtonGroup>}>
        <TextArea label={`${net.label} deposit address`} value={net.address} isReadOnly rows={2} inputClassName="text-code-medium lh-break" />
        <div><Button variant="outlined" tone="secondary" size="m" onPress={copy} leading={<Icon name="copy" size={20} />}>Copy address</Button></div>
        <DescriptionList items={[['Network', net.label], ['Token', 'USDC only'], ['Minimum', '5.00 USDC'], ['Arrives', 'Within an hour of sending']]} />
        <Banner tone="warning" title={`Send only USDC on ${net.label}`}>USDC sent on another network, or any other token, usually can’t be recovered.</Banner>
      </Dialog>
    );
  }
  return (
    <Modal width="m" isOpen={isOpen} onOpenChange={(o) => !o && onClose()} isDismissable={!pending}>
      <div key={step} className="motion-navigate-axis lh-step" data-motion-direction={dir === 'back' ? 'back' : undefined}>{body}</div>
    </Modal>
  );
}

// Submit an expense: merchant, amount, category (Select), note (TextArea).
export function ExpenseDialog({ isOpen, onClose }) {
  const { dispatch } = useStore();
  const [v, setV] = useState({ merchant: '', amount: NaN, category: 'Travel', note: '' });
  const [errors, setErrors] = useState({});
  const [play, setPlay] = useState(0);
  const mRef = useRef(null); const aRef = useRef(null); const focusRef = useRef(null);
  useEffect(() => { if (play) focusRef.current?.current?.focus(); }, [play]);
  const submit = (e) => {
    e.preventDefault();
    const errs = {};
    if (!v.merchant.trim()) errs.merchant = 'Add the merchant.';
    if (!(v.amount > 0)) errs.amount = 'Enter an amount above 0.';
    setErrors(errs);
    if (errs.merchant || errs.amount) { focusRef.current = errs.merchant ? mRef : aRef; setPlay((n) => n + 1); return; }
    dispatch({ type: 'expense', merchant: v.merchant.trim(), value: Math.round(v.amount * 100) / 100, category: v.category, note: v.note.trim() });
    onClose();
    toast('Expense sent for review', 'success');
  };
  return (
    <Modal width="m" isOpen={isOpen} onOpenChange={(o) => !o && onClose()}>
      <Form onSubmit={submit} validationBehavior="aria">
        <Dialog title="Submit an expense" subtitle="Get paid back for something you bought for Firefly"
          footer={<ButtonGroup><Button slot="close" variant="outlined" tone="secondary" size="m">Cancel</Button><Button type="submit" size="m">Send for review</Button></ButtonGroup>}>
          <TextField key={`m-${play}`} label="Merchant" placeholder="For example, Uber" autoFocus inputRef={mRef} value={v.merchant} onChange={(x) => setV({ ...v, merchant: x })}
            isInvalid={!!errors.merchant} errorMessage={errors.merchant} playError={!!errors.merchant && play > 0} />
          <NumberField key={`a-${play}`} label="Amount" placeholder="0.00" suffix="USDC" inputRef={aRef} value={v.amount} onChange={(x) => setV({ ...v, amount: x })}
            formatOptions={{ minimumFractionDigits: 2, maximumFractionDigits: 2 }} minValue={0} isInvalid={!!errors.amount} errorMessage={errors.amount} playError={!!errors.amount && play > 0} />
          <Select label="Category" items={['Travel', 'Meals', 'Software & SaaS', 'Office supplies', 'Other']} selectedKey={v.category} onSelectionChange={(k) => setV({ ...v, category: k })} />
          <TextArea label="Note" optional value={v.note} onChange={(x) => setV({ ...v, note: x })} />
        </Dialog>
      </Form>
    </Modal>
  );
}
