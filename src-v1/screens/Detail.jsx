import React, { useEffect, useState } from 'react';
import { Dialog as AriaDialog, Heading, Text } from 'react-aria-components';
import { Button, ButtonGroup, ButtonIcon } from '../serenity/Button.jsx';
import { Sheet, Modal, toast } from '../serenity/Overlays.jsx';
import { Badge, DescriptionList, Value } from '../serenity/Content.jsx';
import { NumberField, TextArea } from '../serenity/Fields.jsx';
import { RadioGroup } from '../serenity/Data.jsx';
import { CATEGORIES } from './Cards.jsx';
import { Icon } from '../icons.jsx';
import { useStore, total } from '../data.js';
import { IOS } from '../platform.js';
import { fmt, signed, pct } from '../format.js';

// The detail of a row on Home: a Sheet from the end edge on desktop (Dialog in the Sheet, isDismissible), a centred Modal
// below 1024 (SR-276: a web app never uses a bottom Sheet). The record's amount, its properties (DescriptionList, striped)
// and its actions.
export function DetailPanel({ detail, isOpen, onClose, onAction, isCompact }) {
  const { state, dispatch } = useStore();
  // A card payment can turn into a dispute in the same panel: report (1.5.d) → sent (1.5.e).
  const [step, setStep] = useState(() => (detail && detail.split(':')[3]) || 'detail');
  const [dispute, setDispute] = useState({ reason: 'wrong-amount', amount: null, details: '' });
  useEffect(() => { setStep((detail && detail.split(':')[3]) || 'detail'); setDispute({ reason: 'wrong-amount', amount: null, details: '' }); }, [detail]);
  if (!detail) return null;
  const [kind, id] = detail.split(':');
  let title, sub, amount, rows = [], actions, body;

  if (kind === 'tx') {
    const tx = state.transactions.find((t) => t.id === id); if (!tx) return null;
    title = tx.name; sub = tx.sub; amount = signed(tx.amount);
    rows = [['Status', <Badge key="b">{tx.status}</Badge>], ['Date', tx.date], ['Method', tx.method], ['Category', tx.category], ['Account', 'Operating']];
    actions = (close) => <><Button variant="outlined" tone="secondary" size="l" onPress={() => toast('Receipt downloads in the product.')}>Receipt</Button><Button size="l" href="#/transactions" onPress={close}>Open in Transactions</Button></>;
  } else if (kind === 'card') {
    const c = state.cards.find((x) => x.id === id); if (!c) return null;
    title = c.name; sub = `${c.type} card · ••${c.last4}`; amount = fmt(c.balance);
    rows = [['Status', <Badge key="b">{c.frozen ? 'Frozen' : 'Active'}</Badge>], ['Number', `•••• •••• •••• ${c.last4}`], ['Spent this month', `${fmt(c.spent)} USDC`]];
    actions = () => <><Button variant="outlined" tone="secondary" size="l" onPress={() => { dispatch({ type: 'toggle-freeze', id: c.id }); toast(`${c.name} ${c.frozen ? 'unfrozen' : 'frozen'}`); }}>{c.frozen ? 'Unfreeze card' : 'Freeze card'}</Button><Button size="l" href="#/cards">Open in Cards</Button></>;
  } else if (kind === 'ctx') {
    // A card transaction (Cards 1.5): the row of the card's Transactions view. The key is ctx:<transaction>:<card>.
    // Pending can't be disputed yet; a decline says why and what to do (1.5.b); a cleared payment can be reported (1.5.c–e).
    const t = state.cardTransactions.find((x) => x.id === id); const c = state.cards.find((x) => x.id === detail.split(':')[2]);
    if (!t) return null;
    const tone = { Paid: 'green', Declined: 'red', 'Receipt missing': 'amber', Pending: 'neutral' }[t.status];
    const cat = t.category && CATEGORIES.find((k) => k.id === t.category);
    const allowed = cat && c && c.controls && c.controls.categories[cat.id];
    const cleared = t.amount < 0 && (t.status === 'Paid' || t.status === 'Receipt missing');
    const cardRows = [c && ['Card', `${c.name} ••${c.last4}`]];
    title = t.merchant; amount = signed(t.amount);
    if (step === 'report') {
      title = 'Report a problem'; amount = null; sub = `${t.merchant}, ${signed(t.amount)} USDC, ${t.date}. You have 179 days left of 180 to report this payment.`;
      const max = Math.abs(t.amount);
      const value = dispute.amount ?? max;
      const over = value > max;
      body = (
        <div className="lh-stack">
          <RadioGroup label="What happened?" value={dispute.reason} onChange={(x) => setDispute({ ...dispute, reason: x })}
            options={[{ id: 'not-me', label: 'I didn’t make this payment' }, { id: 'wrong-amount', label: 'I was charged the wrong amount' }, { id: 'not-received', label: 'I didn’t get what I paid for' }, { id: 'cancelled', label: 'I cancelled, but was still charged' }, { id: 'twice', label: 'I was charged more than once' }]} />
          <NumberField label="Amount you’re questioning, USDC" size="l" value={value} onChange={(x) => setDispute({ ...dispute, amount: x })} formatOptions={{ minimumFractionDigits: 2 }} minValue={0}
            description={`Up to ${signed(max).replace('+', '')}, the amount that cleared`} isInvalid={over || !(value > 0)} errorMessage={over ? `Enter ${signed(max).replace('+', '')} or less.` : !(value > 0) ? 'Enter an amount above 0.00.' : undefined} />
          <TextArea label="Tell us more" optional value={dispute.details} onChange={(x) => setDispute({ ...dispute, details: x })} placeholder="What you expected, and what happened instead" rows={3} />
        </div>
      );
      actions = (close) => <><Button variant="outlined" tone="secondary" size="l" onPress={() => setStep('detail')}>Cancel</Button><Button size="l" onPress={() => value > 0 && !over && setStep('sent')}>Continue</Button></>;
    } else if (step === 'sent') {
      const reason = { 'not-me': 'I didn’t make this payment', 'wrong-amount': 'I was charged the wrong amount', 'not-received': 'I didn’t get what I paid for', cancelled: 'I cancelled, but was still charged', twice: 'I was charged more than once' }[dispute.reason];
      title = 'Report sent for signing'; amount = null;
      sub = 'We emailed you a link to sign the report; it works for 1 hour. Once you sign, we send it to the card network and tell you when it decides. That can take weeks, so we can’t give a date.';
      rows = [['Payment', `${t.merchant}, ${signed(t.amount)} USDC`], ['What happened', reason], ['Amount questioned', `${signed(dispute.amount ?? Math.abs(t.amount)).replace('+', '')} USDC`], ['Status', 'Waiting for your signature']];
      actions = (close) => <Button size="l" onPress={close}>Close</Button>;
    } else if (t.status === 'Declined') {
      sub = `Declined ${t.type.toLowerCase()}, ${t.date}`;
      rows = [['Status', 'Declined, nothing was taken'], cat && ['Why', allowed ? `${cat.label} was switched off for this card at ${t.time}` : `${cat.label} is switched off for this card`],
        cat && ['What you can do', allowed ? `It’s allowed now. Try the payment again at ${t.merchant}.` : `Allow the category, then try the payment again at ${t.merchant}`], ...cardRows];
      actions = (close) => (cat && !allowed
        ? <><Button variant="outlined" tone="secondary" size="l" onPress={close}>Close</Button><Button size="l" onPress={() => { dispatch({ type: 'card-category', id: c.id, category: cat.id, on: true }); toast(`${cat.label} allowed`, 'success', { description: 'It applies to new payments.' }); close(); }}>Allow this category</Button></>
        : <Button variant="outlined" tone="secondary" size="l" onPress={close}>Close</Button>);
    } else {
      sub = `${t.status === 'Pending' ? 'Pending ' : ''}${t.status === 'Pending' ? t.type.toLowerCase() : t.type}, ${t.date}`;
      rows = [['Status', t.status === 'Pending' ? 'Pending, not yet complete. You can report a problem once it completes.' : <Badge key="b" tone={tone}>{t.status}</Badge>], ['Date', t.date], ['Type', t.type], ...cardRows];
      // On the iPhone Close is the sheet's primary (Figma iOS 2.1.q); the web keeps it outlined (Figma 1.5.c).
      const closeStyle = IOS ? {} : { variant: 'outlined', tone: 'secondary' };
      actions = (close) => (cleared
        ? <><Button variant="ghost" tone="secondary" size="l" onPress={() => setStep('report')}>Report a problem</Button><Button size="l" {...closeStyle} onPress={close}>Close</Button></>
        : <Button size="l" {...closeStyle} onPress={close}>Close</Button>);
    }
  } else if (kind === 'acc') {
    const a = state.accounts.find((x) => x.id === id); if (!a) return null;
    title = `${a.name} account`; sub = `${pct(a.balance, total(state))} of total`; amount = fmt(a.balance);
    rows = a.id === 'operating'
      ? [['Available', `${fmt(a.available)} USDC`], ['In flight', `${fmt(a.inFlight)} USDC`]]
      : [['Available', `${fmt(a.balance)} USDC`]];
    rows.push(['Currency', 'USDC'], ['Total across accounts', `${fmt(total(state))} USDC`]);
    actions = () => <><Button variant="outlined" tone="secondary" size="l" onPress={() => onAction({ kind: 'add-money' })}>Add money</Button><Button size="l" onPress={() => onAction({ kind: 'send', from: a.id })}>Send</Button></>;
  } else if (kind === 'exp') {
    const ex = state.expenses.find((x) => x.id === id); if (!ex) return null;
    title = ex.merchant; sub = ex.category; amount = fmt(ex.amount);
    rows = [['Status', <Badge key="b">In review</Badge>], ['Submitted', ex.submitted || 'Just now'], ['Paid back to', 'Dawid'], ex.note && ['Note', ex.note]];
    actions = (close) => <Button variant="outlined" tone="secondary" size="l" onPress={close}>Close</Button>;
  } else if (kind === 'rec') {
    const r = state.recipients.find((x) => x.id === id); if (!r) return null;
    title = r.name; sub = `Paid ${r.when}`;
    rows = [['Last payment', `${fmt(r.amount)} USDC`], ['Payments', String(r.count || 1)]];
    actions = () => <Button size="l" onPress={() => onAction({ kind: 'send' })}>Pay again</Button>;
  }

  const content = (
    <AriaDialog className="srn-dialog srn-dialog--panel" aria-labelledby="detail-title" data-actions-key={kind === 'ctx' && step !== 'detail' ? `detail-ctx-${step}` : `detail-${kind}`}>
      {({ close }) => (
        <>
          <div className="srn-dialog-head">
            <div className="srn-dialog-titles">
              <Heading slot="title" id="detail-title" className={IOS ? 'text-label-strong-medium srn-dialog-title' : 'text-subtitle-small srn-dialog-title'}>{title}</Heading>
              {!IOS && <Text className="text-body-medium srn-dialog-subtitle">{sub}</Text>}
            </div>
            <ButtonIcon slot="close" size="s" isSquare={false} aria-label="Close"><Icon name="close" size={20} /></ButtonIcon>
          </div>
          <div className="srn-dialog-body">
            {IOS && sub && <Text className="text-body-medium srn-dialog-subtitle">{sub}</Text>}
            {amount && <p className="text-web-display-small num"><Value>{amount}</Value> <span className="text-subtitle-small lh-amount-code">USDC</span></p>}
            {body || <DescriptionList items={rows.filter(Boolean)} />}
          </div>
          <div className="srn-dialog-foot"><ButtonGroup>{actions(close)}</ButtonGroup></div>
        </>
      )}
    </AriaDialog>
  );

  const onOpenChange = (o) => { if (!o) onClose(); };
  return isCompact
    ? <Modal isOpen={isOpen} onOpenChange={onOpenChange}>{content}</Modal>
    : <Sheet position="end" isOpen={isOpen} onOpenChange={onOpenChange}>{content}</Sheet>;
}
