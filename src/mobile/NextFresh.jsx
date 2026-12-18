import React, { useEffect, useRef, useState } from 'react';
import { Button as AriaButton, Link as AriaLink } from 'react-aria-components';
import { Icon } from '../icons.jsx';
import { fmt, signed } from '../format.js';
import { useApp, IconBtn } from './kit.jsx';
import { PEOPLE } from './Money.jsx';
import { Avatar, Line, cls, txMark, billsDue } from './Next.jsx';
import { bizOf, linkTo, NEW_PEOPLE } from './NextChat.jsx';

// /ios-14/ (Dec 18, 2026): one search for everything, opened from Home. The habit it follows: people of this age look for a
// thing by typing its name, not by walking a menu (41 % of Gen Z start a search on a social platform, Influencer Marketing
// Hub 2026). One field finds a person, a business, a payment or something to do. Before typing it shows the people the
// owner pays most and three shortcuts, so the screen is useful with zero letters.
// Figma: page "👷 Design: iOS app for Gen Z", 1.2 Search.

/** Things the owner can do, findable by name. `words` are other names people type for the same thing. */
const shortcuts = (app) => {
  const late = billsDue(app.state).filter((b) => b.tone === 'red').length;
  const due = billsDue(app.state).length;
  const card = app.state.cards?.find((c) => c.id === 'c3') || app.state.cards?.[0];
  return [
    { id: 'add', icon: 'plus', title: 'Add money', sub: 'From your bank or a wallet', words: 'deposit top up fund', run: () => app.open('n-add') },
    { id: 'send', icon: 'arrow-up-right', title: 'Send money', sub: 'To a person or a business', words: 'pay transfer', run: () => app.open('c-who', { mode: 'send' }) },
    { id: 'request', icon: 'arrow-down-left', title: 'Request money', sub: 'From a person or a business', words: 'ask invoice get paid', run: () => app.open('c-who', { mode: 'request' }) },
    { id: 'bill', icon: 'file', title: 'Pay a bill', sub: late ? `${late} ${late === 1 ? 'is' : 'are'} late` : due ? `${due} to pay` : 'Nothing to pay', words: 'bills invoice', run: () => app.go('#/bills') },
    { id: 'move', icon: 'switch-horizontal', title: 'Move between accounts', sub: 'Operating and Reserve', words: 'transfer reserve operating', run: () => app.open('n-move') },
    { id: 'freeze', icon: 'lock', title: card ? `Freeze ${card.name || 'your card'}` : 'Freeze a card', sub: card?.last4 ? `Ends in ${card.last4}` : 'Stops payments until you unfreeze it', words: 'block lock card lost stolen', run: () => app.go('#/cards') },
    { id: 'activity', icon: 'receipt', title: 'See all activity', sub: 'Every payment, with filters', words: 'history transactions payments', run: () => app.go('#/activity') },
  ];
};
const FIRST = ['add', 'bill', 'freeze']; // shown before typing

export function CSearch() {
  const app = useApp();
  const { state } = app;
  const [q, setQ] = useState(app.preset.q || '');
  const field = useRef(null);
  useEffect(() => { const t = setTimeout(() => field.current?.focus({ preventScroll: true }), 60); return () => clearTimeout(t); }, []);
  const term = q.trim().toLowerCase();
  const has = (...texts) => texts.some((t) => String(t || '').toLowerCase().includes(term));
  const everyone = [...PEOPLE.map((p) => p.full), ...NEW_PEOPLE];
  const people = term ? everyone.filter((n) => has(n)) : everyone;
  const biz = term ? bizOf(state).filter((b) => has(b.name)).slice(0, 5) : [];
  const moved = term ? state.transactions.filter((t) => has(t.name, t.short, t.category, t.type, fmt(Math.abs(t.amount)))).slice(0, 5) : [];
  const all = shortcuts(app);
  const todo = term ? all.filter((s) => has(s.title, s.words)) : all.filter((s) => FIRST.includes(s.id));
  const found = people.length + biz.length + moved.length + todo.length;
  const todoList = (
    <ul className="n-list">{todo.map((s) => <Line key={s.id} lead={<Avatar icon={s.icon} />} title={s.title} sub={s.sub} onPress={s.run} />)}</ul>
  );
  return (
    <div className="m-screen n-page f-search">
      <div className="m-scroll" id="main" tabIndex={0} role="region" aria-label="Search">
        <header className="f-search-head">
          <IconBtn icon="chevron-left" label="Back" className="n-round" onPress={app.back} />
          <label className="n-search"><Icon name="search" size={20} /><input ref={field} type="search" enterKeyHint="search" autoComplete="off" autoCorrect="off" spellCheck={false} aria-label="Search people, payments and actions" placeholder="People, payments, actions" value={q} onChange={(e) => setQ(e.target.value)} />{q && <AriaButton aria-label="Clear" onPress={() => { setQ(''); field.current?.focus(); }} className={cls('f-clear')}><Icon name="close" size={16} /></AriaButton>}</label>
        </header>
        <p className="lh-visually-hidden" role="status">{term ? (found ? `${found} found` : 'Nothing found') : ''}</p>
        {!term ? (
          <>
            <section className="n-day" aria-label="People">
              <h2 className="text-body-small n-quiet">People</h2>
              <ul className="c-faces">{people.map((n) => <li key={n}><AriaLink href={linkTo(n)} aria-label={n} className={cls('c-face')}><Avatar name={n} size="l" /><span className="text-body-small">{n.split(' ')[0]}</span></AriaLink></li>)}</ul>
            </section>
            <section className="n-day" aria-label="Shortcuts"><h2 className="text-body-small n-quiet">Shortcuts</h2>{todoList}</section>
          </>
        ) : found ? (
          <>
            {people.length > 0 && <section className="n-day" aria-label="People"><h2 className="text-body-small n-quiet">People</h2><ul className="n-list">{people.map((n) => <Line key={n} lead={<Avatar name={n} />} title={n} sub="Lighthouse account" href={linkTo(n)} />)}</ul></section>}
            {biz.length > 0 && <section className="n-day" aria-label="Businesses"><h2 className="text-body-small n-quiet">Businesses</h2><ul className="n-list">{biz.map((b) => <Line key={b.name} lead={<Avatar name={b.name} square />} title={b.name} sub={[b.open.length && `${b.open.length} unpaid invoice${b.open.length > 1 ? 's' : ''}`, b.bills.length && `${b.bills.length} bill${b.bills.length > 1 ? 's' : ''} to pay`].filter(Boolean).join(' · ') || 'Nothing open'} href={linkTo(b.name)} />)}</ul></section>}
            {moved.length > 0 && <section className="n-day" aria-label="Payments"><h2 className="text-body-small n-quiet">Payments</h2><ul className="n-list">{moved.map((t) => <Line key={t.id} lead={txMark(t)} title={t.short || t.name} sub={`${t.type || t.category} · ${/^\d/.test(t.date) ? t.date.replace(/^\S+\s/, '') : 'Today'}`} value={signed(t.amount)} valueTone={t.amount > 0 ? 'in' : undefined} onPress={() => app.open('n-tx', { id: t.id })} />)}</ul></section>}
            {todo.length > 0 && <section className="n-day" aria-label="Actions"><h2 className="text-body-small n-quiet">Actions</h2>{todoList}</section>}
          </>
        ) : (
          <div className="n-empty"><Avatar icon="search" size="l" /><h2 className="text-body-strong-large">Nothing for “{q.trim()}”</h2><p className="text-body-medium n-quiet">Try a name, an amount or what you want to do.</p></div>
        )}
      </div>
    </div>
  );
}
