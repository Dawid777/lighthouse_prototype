import React, { useState } from 'react';
import { Button as AriaButton } from 'react-aria-components';
import { Button, cx } from '../serenity/Button.jsx';
import { toast } from '../serenity/Overlays.jsx';
import { Icon } from '../icons.jsx';
import { fmt } from '../format.js';
import { useApp, Flow, Keypad, Typed, amountOf, IconBtn, Result, ProtoNote } from './kit.jsx';
import { Avatar, More, Facts, cls } from './Next.jsx';

// Adding money by a bank transfer, start to end (Dec 17, 2026): how much → the details to send it to → following it
// until it is in the account. The partner bank is not chosen yet, so the prototype uses a made-up one, Altura Bank, with
// an example account in the owner's own name. The numbers follow the bank transfer design in Figma (Add money, section 2):
// a fee of 15.00 AED, our rate 3.6790, the market rate 3.6725, at least 100.00 AED.

const PARTNER = 'Altura Bank';
const FEE = 15;
const RATE = 3.679;
const MARKET = 3.6725;
const MIN = 100;
const UNTIL = 'Dec 24, 2026';
const quote = (aed) => Math.max(0, Math.round(((aed - FEE) / RATE) * 100) / 100);

/** The transfer that is on its way, for this visit: { aed, usdc, stage: 'wait' | 'convert' }. */
export const bank = { pending: null };

/** On Home while a transfer is on its way: one line that opens where it is. */
export function BankPill() {
  const app = useApp();
  if (!bank.pending) return null;
  return (
    <AriaButton onPress={() => app.open('n-bank')} className={cls('n-notice')}>
      <Avatar icon="bank" />
      <span className="n-line-text"><span className="text-body-strong-medium">Bank transfer on its way</span><span className="text-body-small n-quiet"><span className="num">{fmt(bank.pending.aed)}</span> AED · {bank.pending.stage === 'wait' ? `waiting for ${PARTNER}` : 'changing to USDC'}</span></span>
      <Icon name="chevron-right" size={16} className="n-line-chevron" />
    </AriaButton>
  );
}

function Track({ steps, at }) {
  return (
    <ol className="n-track">
      {steps.map(([title, sub], i) => (
        <li key={title} className={i < at ? 'is-done' : i === at ? 'is-now' : undefined} aria-current={i === at ? 'step' : undefined}>
          <span className="n-track-dot" aria-hidden="true">{i < at && <Icon name="check" size={16} />}</span>
          <span className="n-line-text"><span className="text-body-strong-medium">{title}</span>{sub && <span className="text-body-small n-quiet">{sub}</span>}</span>
        </li>
      ))}
    </ol>
  );
}

export function BankFlow({ isOpen, onClose, step: step0, amount, stage: stage0 }) {
  const app = useApp();
  const [step, setStep] = useState(step0 || (bank.pending ? 'status' : 'amount'));
  const [dir, setDir] = useState('forward');
  const [text, setText] = useState(amount || (bank.pending ? String(bank.pending.aed) : ''));
  const [stage, setStage] = useState(stage0 || bank.pending?.stage || 'wait');
  const move = (s, d = 'forward') => { setDir(d); setStep(s); };
  const aed = amountOf(text);
  const usdc = quote(aed);
  const low = aed > 0 && aed < MIN;
  const expired = stage === 'expired';
  const copy = (what) => toast(`${what} copied`, 'success');
  const field = (k, v) => <div key={k}><dt className="text-body-medium">{k}</dt><dd className="text-body-strong-medium num">{v}<IconBtn icon="copy" label={`Copy ${k.toLowerCase()}`} size={16} className="n-round" onPress={() => copy(k)} /></dd></div>;
  const sent = () => { bank.pending = { aed, usdc, stage: 'wait' }; setStage('wait'); move('status'); };
  const next = () => {
    if (stage === 'wait') { bank.pending = { aed, usdc, stage: 'convert' }; setStage('convert'); return; }
    bank.pending = null;
    app.dispatch({ type: 'deposit', value: usdc, name: `Bank transfer, ${PARTNER}`, method: `${fmt(aed)} AED` });
    move('done');
  };
  const forget = () => { bank.pending = null; toast('Transfer removed'); onClose(); };
  const footer = {
    amount: <><Button size="l" isDisabled={!aed || low} onPress={() => move('details')}>Continue</Button><p className="text-body-small n-quiet n-center">By continuing you accept the terms of {PARTNER}, who handles the transfer.</p></>,
    details: expired ? <Button size="l" onPress={() => { setStage('wait'); toast('New details are ready', 'success'); }}>Get new details</Button>
      : <><Button size="l" onPress={sent}>I’ve sent it</Button><Button size="l" variant="outlined" tone="secondary" onPress={() => copy('All details')}>Copy all details</Button></>,
    status: <><Button size="l" onPress={onClose}>Done</Button><Button size="l" variant="outlined" tone="secondary" onPress={forget}>I didn’t send it</Button></>,
    done: <Button size="l" onPress={onClose}>Done</Button>,
  }[step];
  return (
    <Flow isOpen={isOpen} onClose={onClose} onBack={step === 'details' && !step0 ? () => move('amount', 'back') : null} title={step === 'done' ? 'Added' : step === 'status' ? 'Your bank transfer' : 'Add from your bank'} step={step} dir={dir} footer={footer}>
      {step === 'amount' && (
        <div className="n-amount">
          <span className="n-chip text-label-medium">You send · AED, UAE dirham</span>
          <Typed text={text} code="AED" isInvalid={low} />
          <p className={cx('text-body-medium', low ? 'n-danger' : aed ? undefined : 'n-quiet')} role={low ? 'alert' : undefined}>{low ? `The least is ${fmt(MIN)} AED` : aed ? <>You get <strong className="num">{fmt(usdc)} USDC</strong></> : 'In 1 to 2 working days it is USDC in Operating'}</p>
          <div className="n-amount-wide"><More label="Rate and fee"><Facts items={[['Fee', `${fmt(FEE)} AED`], ['Our rate', `1 USDC = ${RATE.toFixed(4)} AED`], ['Market rate', `1 USDC = ${MARKET.toFixed(4)} AED`], ['Arrives', '1 to 2 working days']]} /></More></div>
          <Keypad value={text} onChange={setText} />
        </div>
      )}
      {step === 'details' && (
        <>
          <h2 className="n-h2">Send <span className="num">{fmt(aed)}</span> AED from your bank app</h2>
          {expired ? <p className="text-body-medium n-danger" role="alert">These details stopped working on {UNTIL}. Don’t send money to them.</p>
            : <p className="text-body-medium n-quiet">To this account. The name on your bank account must be yours.</p>}
          <dl className={cx('n-facts', expired && 'is-off')}>{[['Name', 'Dawid Nowak'], ['IBAN', 'AE07 0331 2345 6789 0123 456'], ['Bank', PARTNER], ['BIC', 'ALTUAEAD'], ['Amount', `${fmt(aed)} AED`]].map(([k, v]) => field(k, v))}</dl>
          {!expired && <More label={`You get ${fmt(usdc)} USDC`}><Facts items={[['Fee', `${fmt(FEE)} AED`], ['Our rate', `1 USDC = ${RATE.toFixed(4)} AED`], ['Details work until', UNTIL]]} /></More>}
          <ProtoNote>{PARTNER} and this account are made-up examples. The real partner bank is not chosen yet.</ProtoNote>
        </>
      )}
      {step === 'status' && (
        <>
          <div className="n-hero"><Avatar icon="bank" size="l" /><span className="n-hero-value num">{fmt(aed)} <span className="n-hero-unit">AED</span></span><span className="text-body-medium n-quiet">becomes <span className="num">{fmt(usdc)}</span> USDC</span></div>
          <Track at={stage === 'wait' ? 1 : 2} steps={[['You sent it', 'Today'], [`${PARTNER} gets it`, stage === 'wait' ? 'Usually 1 working day. We tell you when it lands.' : 'Landed'], ['We change it to USDC', stage === 'convert' ? 'A few minutes' : `At 1 USDC = ${RATE.toFixed(4)} AED`], ['In your Operating account', undefined]]} />
          <ProtoNote>the bank is not real, so move the transfer forward yourself.</ProtoNote>
          <Button size="m" variant="outlined" tone="secondary" onPress={next}>Prototype: next step</Button>
        </>
      )}
      {step === 'done' && <Result title={`${fmt(usdc)} USDC added`}><p className="text-body-large">From your {fmt(aed)} AED. It’s in Operating.</p></Result>}
    </Flow>
  );
}

export const BANK_OVERLAYS = { 'n-bank': BankFlow };
