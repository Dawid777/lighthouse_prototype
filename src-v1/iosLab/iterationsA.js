/* eslint-disable */
// The first pass and iterations 1–7 of the Figma page 🧪 iOS Lab: the same drawing code that built the Figma screens
// (each function draws the five tabs), run on shim.js. Changes from the Figma run are marked "web:".
export const X = [80, 550, 1020, 1490, 1960], Y = 150;
export const fw = (L, n, w) => { const f = L.al('HORIZONTAL', { name: 'Fixed' }); f.appendChild(n); f.resize(w, n.height); f.primaryAxisSizingMode = 'FIXED'; return f; };

// ================= FIRST PASS (section "1. Main screens · Kevin Dukkon style") =================
// web: the Figma screens were built from the Lab components; here the same layout is drawn with the library.
export async function i0(figma, L) {
  const { tx, add, grow, hstack, vstack, box, row, rows, group, screen, finish, topbar, pill, btn, iconBtn, seg, letter, money, spacer, icon, divider, thumb, tile, D, C, S, G } = L;
  const sec = null;
  // Home
  { const { f, body } = screen(sec, 'V0 · Home', X[0], Y);
    const tb = hstack(body, { paddingTop: 4, paddingBottom: 4 }); const ws = L.al('HORIZONTAL', { itemSpacing: 10, counterAxisAlignItems: 'CENTER' }); tb.appendChild(ws);
    ws.appendChild(letter('F', ['#7C7AF2', '#4B45D6'], { size: 36, r: 11 })); const wst = L.al('VERTICAL', {}); ws.appendChild(wst);
    wst.appendChild(tx(D.ws, { w: 's' })); wst.appendChild(tx('Business account', { size: 12, color: C.text2 })); spacer(tb); tb.appendChild(iconBtn('search')); tb.appendChild(iconBtn('bell'));
    const bal = vstack(body, { itemSpacing: 6, paddingTop: 12 }); const bl = L.al('HORIZONTAL', { itemSpacing: 6, counterAxisAlignItems: 'CENTER' }); bal.appendChild(bl);
    bl.appendChild(tx('Total balance', { size: 13, w: 'm', color: C.text2 })); bl.appendChild(icon('eye', 14, C.text3));
    bal.appendChild(money(D.balance, { size: 40 }));
    const br = L.al('HORIZONTAL', { itemSpacing: 8, counterAxisAlignItems: 'CENTER' }); bal.appendChild(br); br.appendChild(pill('USDC', { tone: 'mute' })); br.appendChild(tx('Operating and Reserve', { size: 13, color: C.text3 }));
    const ar = hstack(body, { itemSpacing: 8 }); [['Send', 'send', 'primary'], ['Add money', 'plus', 'secondary'], ['Move', 'move', 'secondary']].forEach((a) => { const x = btn(a[0], { icon: a[1], kind: a[2] }); ar.appendChild(x); grow(x); });
    const c1 = group(body, 'Accounts', { action: 'New account' });
    const alloc = L.al('VERTICAL', { name: 'Allocation', itemSpacing: 10, paddingLeft: 14, paddingRight: 14, paddingTop: 14, paddingBottom: 6 }); add(c1, alloc);
    const al1 = hstack(alloc, {}); al1.appendChild(tx('Allocation', { size: 13, w: 'm', color: C.text2 })); spacer(al1); al1.appendChild(tx('2 accounts', { size: 13, color: C.text3 }));
    const bar = hstack(alloc, { itemSpacing: 3 }); const r1 = figma.createRectangle(); r1.resize(62, 8); r1.cornerRadius = 4; r1.fills = [S(C.accent)]; bar.appendChild(r1);
    const r2 = figma.createRectangle(); r2.resize(100, 8); r2.cornerRadius = 4; r2.fills = [S(C.inv)]; bar.appendChild(r2); grow(r2);
    rows(c1, [{ t: 'Operating', s: '••4417 · 19% of total', v: '345,730.65', m: 'USDC', lead: { type: 'icon', icon: 'wallet', tone: 'accent' } }, { t: 'Reserve', s: '••9021 · 81% of total', v: '1,441,630.65', m: 'USDC', lead: { type: 'icon', icon: 'lock' } }]);
    const c2 = group(body, 'Transactions', { action: 'See all' });
    rows(c2, D.tx.map((x) => ({ t: x.t, s: x.s + ' · ' + x.d, v: x.v, vc: x.in ? C.pos : null, m: 'USDC', lead: { type: 'icon', icon: x.icon, tone: x.in ? 'pos' : null } })));
    finish(f, 'Home'); }
  // Cards
  { const { f, body } = screen(sec, 'V0 · Cards', X[1], Y); topbar(body, 'Cards', ['search', 'plus']);
    const hero = figma.createFrame(); hero.name = 'Card: Main card'; hero.resize(358, 212); hero.cornerRadius = 22; hero.fills = [G('#2F6B4F', '#10271D')]; hero.clipsContent = true; hero.effects = L.sh('card'); add(body, hero);
    const glow = figma.createEllipse(); glow.resize(260, 260); glow.x = 170; glow.y = -140; glow.fills = [{ type: 'SOLID', color: { r: 1, g: 1, b: 1 }, opacity: 0.12 }]; glow.effects = [{ type: 'LAYER_BLUR', radius: 60, visible: true }]; hero.appendChild(glow);
    const ring = figma.createEllipse(); ring.resize(220, 220); ring.x = 210; ring.y = 60; ring.fills = []; ring.strokes = [{ type: 'SOLID', color: { r: 1, g: 1, b: 1 }, opacity: 0.08 }]; ring.strokeWeight = 1; hero.appendChild(ring);
    const ht = tx('Main card', { w: 's', color: '#FFFFFF' }); hero.appendChild(ht); ht.x = 20; ht.y = 20;
    const hp = L.al('HORIZONTAL', { paddingLeft: 8, paddingRight: 8, paddingTop: 3, paddingBottom: 3, cornerRadius: 99, fills: [{ type: 'SOLID', color: { r: 1, g: 1, b: 1 }, opacity: 0.14 }] }); hero.appendChild(hp);
    hp.appendChild(tx('Physical', { size: 12, w: 'm', color: '#FFFFFF' })); hp.x = 358 - 20 - hp.width; hp.y = 20;
    const chip = figma.createRectangle(); chip.resize(34, 26); chip.cornerRadius = 6; chip.fills = [G('#E9D9A6', '#B99A52')]; hero.appendChild(chip); chip.x = 20; chip.y = 64;
    const hb = tx('0.00', { size: 28, w: 's', color: '#FFFFFF' }); hero.appendChild(hb); hb.x = 20; hb.y = 138;
    const hbl = tx('Available, USDC', { size: 12, color: '#FFFFFF', op: 0.7 }); hero.appendChild(hbl); hbl.x = 20; hbl.y = 176;
    const hn = tx('••5555', { w: 'm', color: '#FFFFFF', op: 0.8 }); hero.appendChild(hn); hn.x = 358 - 20 - hn.width - 6; hn.y = 174;
    const qa = hstack(body, { itemSpacing: 8 }); [['Freeze', 'snow'], ['Details', 'eye'], ['Limits', 'sliders']].forEach((a) => { const b = btn(a[0], { icon: a[1], kind: 'secondary' }); qa.appendChild(b); grow(b); });
    const g = L.al('VERTICAL', { name: 'All cards', itemSpacing: 10 }); add(body, g); L.ghead(g, 'All cards', {}); const sg = seg(['All 7', 'Physical 2', 'Virtual 5'], 0); add(g, sg);
    const c = box('Cards list', {}); add(g, c);
    rows(c, D.cards.map((x) => ({ t: x.t, s: x.k + ' ' + x.n, v: x.v || 'Suspended', vc: x.v ? null : C.warn, m: x.v ? 'USDC' : null, lead: { type: 'thumb', cols: x.c } })));
    finish(f, 'Cards'); }
  // Payments
  { const { f, body } = screen(sec, 'V0 · Payments', X[2], Y); topbar(body, 'Payments', ['search', 'filter']);
    const ar = hstack(body, { itemSpacing: 8 }); [['primary', 'Send money', 'send'], ['secondary', 'Upload bill', 'upload']].forEach((k) => { const b = btn(k[1], { kind: k[0], icon: k[2] }); ar.appendChild(b); grow(b); });
    add(body, seg(['Inbox', 'To pay', 'Scheduled', 'Paid'], 1));
    const sc = box('Summary', { pad: 16, gap: 14 }); add(body, sc);
    const h1 = hstack(sc, {}); h1.appendChild(tx('To pay', { size: 13, w: 'm', color: C.text2 })); spacer(h1); h1.appendChild(pill('3 overdue', { tone: 'neg', dot: true }));
    sc.appendChild(money(D.pay.total + ' USDC', { size: 28, dec: false }));
    const mt = hstack(sc, { itemSpacing: 3 }); const m1 = figma.createRectangle(); m1.resize(146, 8); m1.cornerRadius = 4; m1.fills = [S(C.neg)]; mt.appendChild(m1);
    const m2 = figma.createRectangle(); m2.resize(100, 8); m2.cornerRadius = 4; m2.fills = [S(C.sunken)]; mt.appendChild(m2); grow(m2);
    sc.appendChild(tx('13,110.00 of 29,090.00 USDC overdue', { size: 12, color: C.text2 }));
    divider(sc, 0);
    const st = hstack(sc, { itemSpacing: 12, counterAxisAlignItems: 'MIN' });
    [['Overdue', D.pay.overdue, D.pay.oldest, C.neg], ['Due this week', D.pay.week, D.pay.weekNote, C.text3]].forEach((k) => { const c = L.al('VERTICAL', { itemSpacing: 2 }); st.appendChild(c); grow(c); c.appendChild(tx(k[0], { size: 12, color: C.text2 })); c.appendChild(tx(k[1], { size: 17, w: 's' })); c.appendChild(tx(k[2], { size: 12, w: k[3] === C.neg ? 'm' : 'r', color: k[3] })); });
    const col = { Overdue: C.neg, 'Due soon': C.warn };
    const tone = { Scheduled: 'mute', Drafts: 'mute' };
    D.bills.forEach((gr) => { const b = group(body, gr.g + ' · ' + gr.items.length, {}); rows(b, gr.items.map((x) => ({ t: x.t, s: x.s, sc: col[gr.g], v: x.v, m: 'USDC', lead: { type: 'icon', icon: x.icon, tone: tone[gr.g] } }))); });
    finish(f, 'Payments'); }
  // Activity
  { const { f, body } = screen(sec, 'V0 · Activity', X[3], Y); topbar(body, 'Activity', ['search', 'filter']);
    const sc = box('Month summary', { pad: 16, gap: 14 }); add(body, sc);
    const h1 = hstack(sc, {}); h1.appendChild(tx(D.act.month, { w: 's' })); spacer(h1); const cal = L.al('HORIZONTAL', { itemSpacing: 4, counterAxisAlignItems: 'CENTER' }); h1.appendChild(cal); cal.appendChild(icon('calendar', 14, C.text2)); cal.appendChild(tx('This month', { size: 13, w: 'm', color: C.text2 }));
    const st = hstack(sc, { itemSpacing: 10 });
    [['Money in', D.act.in, 'arrow-in', 'pos', C.pos], ['Money out', D.act.out, 'arrow-out', 'mute', C.text]].forEach((k) => { const c = L.al('VERTICAL', { itemSpacing: 10, paddingLeft: 12, paddingRight: 12, paddingTop: 12, paddingBottom: 12, cornerRadius: 14, fills: [S(C.bg)] }); st.appendChild(c); grow(c);
      c.appendChild(tile(k[2], k[3], { size: 28 })); const t = L.al('VERTICAL', { itemSpacing: 1 }); c.appendChild(t); t.appendChild(tx(k[0] + ', USDC', { size: 12, color: C.text2 })); t.appendChild(tx(k[1], { size: 17, w: 's', color: k[4] })); });
    D.days.forEach((d) => { const g = L.al('VERTICAL', { name: d.d, itemSpacing: 8 }); add(body, g); const p = L.al('HORIZONTAL', { paddingLeft: 4 }); add(g, p); p.appendChild(tx(d.d, { size: 13, w: 'm', color: C.text3 }));
      const c = box(d.d + ' list', {}); add(g, c);
      rows(c, d.items.map((x) => ({ t: x.t, s: (x.st ? x.st + ' · ' : '') + x.s + ', ' + x.time, sc: x.st === 'Failed' ? C.neg : x.st ? C.warn : null, v: x.v, m: 'USDC', vc: x.st === 'Failed' ? C.text3 : x.in ? C.pos : null, strike: x.st === 'Failed', lead: { type: 'icon', icon: x.icon, tone: x.in ? 'pos' : x.st === 'Failed' ? 'neg' : x.icon === 'gift' ? 'accent' : null } }))); });
    finish(f, 'Activity'); }
  // More
  { const { f, body } = screen(sec, 'V0 · More', X[4], Y); topbar(body, 'More', ['bell']);
    const pc = box('Profile', { pad: 16, dir: 'HORIZONTAL', gap: 14 }); pc.counterAxisAlignItems = 'CENTER'; add(body, pc);
    pc.appendChild(letter('D', ['#F4C79B', '#E07A5F'], { size: 52 })); const t = L.al('VERTICAL', { itemSpacing: 4 }); pc.appendChild(t); grow(t);
    t.appendChild(tx(D.user, { size: 17, w: 's' })); const tr = L.al('HORIZONTAL', { itemSpacing: 6, counterAxisAlignItems: 'CENTER' }); t.appendChild(tr); tr.appendChild(tx(D.ws, { size: 13, color: C.text2 })); tr.appendChild(pill('Business', { tone: 'accent' }));
    pc.appendChild(icon('chevron', 16, C.text3));
    const tones = { Invoices: 'accent', Tasks: 'warn', 'Money movement': 'pos' };
    D.more.forEach((g) => { const gg = L.al('VERTICAL', { name: g.g, itemSpacing: 8 }); add(body, gg); const p = L.al('HORIZONTAL', { paddingLeft: 4 }); add(gg, p); p.appendChild(tx(g.g, { size: 13, w: 'm', color: C.text3 }));
      const c = box(g.g + ' list', {}); add(gg, c);
      rows(c, g.items.map((x) => ({ t: x.t, s: x.s, sc: x.tone === 'neg' ? C.neg : x.tone === 'warn' ? C.warn : null, lead: { type: 'icon', icon: x.icon, tone: tones[x.t] || 'mute', style: 'tint' }, chev: true }))); });
    const lo = btn('Log out', { kind: 'secondary', icon: 'logout', fg: C.neg }); add(body, lo);
    finish(f, 'More'); }
}

// ================= ITERATION 1 · DENSE LISTS =================
export async function i1(figma, L) {
 const {tx,add,put,grow,hstack,vstack,box,row,rows,group,screen,finish,topbar,search,pill,count,btn,iconBtn,seg,letter,money,spacer,icon,D,C}=L;
 const sec=null;
 const tl=(i,tone)=>({type:'icon',icon:i,tone:tone,size:28});
 {const {f,body}=screen(sec,'I1 · Home',X[0],Y);
  const h=hstack(body,{itemSpacing:10,paddingTop:6});h.appendChild(letter('F',['#111113'],{size:26,r:7}));h.appendChild(tx(D.ws,{w:'s',size:16}));h.appendChild(count(2));spacer(h);h.appendChild(iconBtn('bell'));
  search(body,'Search transactions, cards…',{kbd:'/'});
  const b=vstack(body,{itemSpacing:4,paddingLeft:4});b.appendChild(tx('Total balance',{size:12.5,color:C.text3}));b.appendChild(money(D.balance+' USDC',{size:34}));
  const qa=hstack(body,{itemSpacing:6});[['Send','send','primary'],['Add money','plus','secondary'],['Move','move','secondary']].forEach(a=>{const x=btn(a[0],{icon:a[1],kind:a[2],h:32});qa.appendChild(x);grow(x);});
  const a=group(body,'Accounts',{count:2,action:'New'});rows(a,D.accounts.map((x,i)=>({t:x.t,s:x.n,v:x.v,lead:tl(i?'lock':'wallet'),trail:count(x.p)})),{inset:52});
  const t=group(body,'Recent',{count:3,action:'See all'});rows(t,D.tx.map(x=>({t:x.t,s:x.s+' · '+x.d,v:x.v,vc:x.in?C.pos:null,lead:tl(x.icon,x.in?'pos':null)})),{inset:52});
  finish(f,'Home');}
 {const {f,body}=screen(sec,'I1 · Cards',X[1],Y);topbar(body,'Cards',['plus']);search(body,'Search cards…',{kbd:'/'});
  const r=group(body,'Recently used',{});rows(r,D.cards.slice(0,2).map(x=>({t:x.t,s:x.k,v:x.v+' USDC',lead:{type:'thumb',cols:x.c,box:28,w:26,h:17,r:3},trail:count(x.n.replace('••',''))})),{inset:52});
  const a=group(body,'All cards',{count:7});rows(a,D.cards.map(x=>({t:x.t,s:x.k,v:x.v?x.v:'Suspended',vc:x.v?null:C.warn,lead:{type:'thumb',cols:x.c,box:28,w:26,h:17,r:3},trail:count(x.n.replace('••',''))})),{inset:52});
  finish(f,'Cards');}
 {const {f,body}=screen(sec,'I1 · Payments',X[2],Y);topbar(body,'Payments',['upload','plus']);body.appendChild(seg(['Inbox','To pay','Scheduled','Paid'],1));grow(body.children[body.children.length-1]);
  const s=group(body,'Summary',{});rows(s,[{t:'To pay',v:D.pay.total,trail:count('USDC')},{t:'Overdue',s:D.pay.oldest,sc:C.neg,v:D.pay.overdue,vc:C.neg,trail:count(3)},{t:'Due this week',s:D.pay.weekNote,v:D.pay.week,trail:count(2)}],{inset:12});
  const col={Overdue:C.neg,'Due soon':C.warn};
  D.bills.forEach(g=>{const b=group(body,g.g,{count:g.items.length});rows(b,g.items.map(x=>({t:x.t,s:x.s,sc:col[g.g],v:x.v,lead:tl(x.icon)})),{inset:52});});
  const sb=btn('Send money',{icon:'send',h:44});add(body,sb);
  finish(f,'Payments');}
 {const {f,body}=screen(sec,'I1 · Activity',X[3],Y);topbar(body,'Activity',['filter']);search(body,'Search activity…',{kbd:'/'});
  const s=group(body,D.act.month,{});rows(s,[{t:'Money in',v:D.act.in,vc:C.pos,lead:tl('arrow-in','pos')},{t:'Money out',v:D.act.out,lead:tl('arrow-out')}],{inset:52});
  D.days.forEach(d=>{const b=group(body,d.d,{count:d.items.length});rows(b,d.items.map(x=>({t:x.t,s:x.s+' · '+x.time,v:x.v,vc:x.st==='Failed'?C.text3:(x.in?C.pos:null),strike:x.st==='Failed',m:x.st,mc:x.st==='Failed'?C.neg:C.warn,mw:'m',lead:tl(x.icon,x.in?'pos':x.st==='Failed'?'neg':null)})),{inset:52});});
  finish(f,'Activity');}
 {const {f,body}=screen(sec,'I1 · More',X[4],Y);topbar(body,'More',[]);
  const p=box('Profile',{});add(body,p);row(p,{t:D.user,s:D.ws,lead:{type:'letter',ch:'D',cols:['#E07A5F'],size:36},tag:pill('Business',{tone:'mute'}),chev:true});
  D.more.forEach(g=>{const b=group(body,g.g,{});rows(b,g.items.map(x=>({t:x.t,s:x.s,sc:x.tone==='neg'?C.neg:x.tone==='warn'?C.warn:null,lead:tl(x.icon),trail:x.n?count(x.n):null,chev:true})),{inset:52});});
  const lo=btn('Log out',{kind:'secondary',icon:'logout',fg:C.neg,h:40});add(body,lo);
  finish(f,'More');}
}

// ================= ITERATION 2 · STATUS BOARD =================
export async function i2(figma, L) {
 const {tx,add,put,grow,hstack,vstack,box,row,rows,group,ghead,screen,finish,topbar,pill,count,btn,iconBtn,seg,letter,money,spacer,icon,statusIcon,divider,D,C}=L;
 const sec=null;
 const st=(k,c)=>({type:'status',kind:k,color:c,size:18});
 const time=(s)=>({type:'node',node:fw(L,tx(s,{font:'mono',size:12,color:C.text2}),64)});
 const spill=(k,label,c)=>pill(label,{status:k,fg:c,clear:true,px:0,size:12});
 {const {f,body}=screen(sec,'I2 · Home',X[0],Y);topbar(body,'Home',['search','bell']);
  const b=box('Balance',{pad:16,gap:10});add(body,b);b.appendChild(tx('Total balance, USDC',{size:12.5,color:C.text2}));b.appendChild(money(D.balance,{size:34}));
  const pr=hstack(b,{itemSpacing:6});pr.appendChild(pill('Operating · 19%',{dot:true,fg:C.text2,bg:C.sunken}));pr.appendChild(pill('Reserve · 81%',{dot:true,fg:C.text2,bg:C.sunken}));
  const qa=hstack(body,{itemSpacing:8});[['Send','send','primary'],['Add money','plus','secondary'],['Move','move','secondary']].forEach(a=>{const x=btn(a[0],{icon:a[1],kind:a[2],h:38});qa.appendChild(x);grow(x);});
  const mk2=hstack(body,{itemSpacing:6,paddingLeft:4});const dt=figma.createEllipse();dt.resize(6,6);dt.fills=[L.S(C.neg)];mk2.appendChild(dt);mk2.appendChild(tx('Needs you',{size:12.5,w:'m',color:C.neg}));
  const n=group(body,'',{});body.children[body.children.length-1].itemSpacing=0;
  rows(n,[{t:'3 bills overdue',s:D.pay.oldest,v:D.pay.overdue,lead:st('alert',C.neg),chev:true},{t:'4 tasks waiting',s:'Approvals and reviews',lead:st('pending',C.warn),chev:true},{t:'2 bills due this week',s:D.pay.weekNote,v:D.pay.week,lead:st('scheduled',C.text3),chev:true}],{inset:44});
  const t=group(body,'Recent',{count:3,action:'See all'});rows(t,D.tx.map(x=>({t:x.t,s:x.s,v:x.v,vc:x.in?C.pos:null,lead:time(x.d==='Oct 3, 2026'?'Oct 3':x.d),trail:statusIcon('done',C.pos,16)})),{inset:14});
  finish(f,'Home');}
 {const {f,body}=screen(sec,'I2 · Cards',X[1],Y);topbar(body,'Cards',['search','plus']);const sg=seg(['All','Physical','Virtual'],0);add(body,sg);
  const act=D.cards.filter(x=>x.v);const a=group(body,'Active',{count:act.length});rows(a,act.map(x=>({t:x.t,s:x.k+' '+x.n,v:x.v,m:'USDC',lead:{type:'thumb',cols:x.c},trail:statusIcon('done',C.pos,16)})),{inset:62});
  const s=group(body,'Suspended',{count:1});rows(s,D.cards.filter(x=>!x.v).map(x=>({t:x.t,s:x.k+' '+x.n,tag:spill('blocked','Suspended',C.warn),lead:{type:'thumb',cols:x.c}})),{});
  finish(f,'Cards');}
 {const {f,body}=screen(sec,'I2 · Payments',X[2],Y);topbar(body,'Payments',['search','plus']);
  const sm=hstack(body,{itemSpacing:8});[['alert',C.neg,'Overdue',D.pay.overdue],['pending',C.warn,'This week',D.pay.week],['checkdash',C.text3,'Scheduled','2,462.79']].forEach(k=>{const c=box(k[2],{pad:12,gap:8});sm.appendChild(c);grow(c);const hh=hstack(c,{itemSpacing:6});hh.appendChild(statusIcon(k[0],k[1],14));hh.appendChild(tx(k[2],{size:12,color:C.text2}));c.appendChild(tx(k[3],{size:15,w:'s'}));});
  const def={Overdue:['alert',C.neg],'Due soon':['pending',C.warn],'To pay':['todo',C.text3],Scheduled:['checkdash',C.pos],Drafts:['scheduled',C.text3]};
  D.bills.forEach(g=>{const b=group(body,g.g,{count:g.items.length});rows(b,g.items.map(x=>({t:x.t,s:x.s,sc:g.g==='Overdue'?C.neg:g.g==='Due soon'?C.warn:null,v:x.v,m:'USDC',lead:st(def[g.g][0],def[g.g][1])})),{inset:46});});
  finish(f,'Payments');}
 {const {f,body}=screen(sec,'I2 · Activity',X[3],Y);topbar(body,'Activity',['search','filter']);
  const sm=hstack(body,{itemSpacing:8});[['Money in',D.act.in,C.pos],['Money out',D.act.out,C.text]].forEach(k=>{const c=box(k[0],{pad:12,gap:4});sm.appendChild(c);grow(c);c.appendChild(tx(k[0]+', USDC',{size:12,color:C.text2}));c.appendChild(tx(k[1],{size:17,w:'s',color:k[2]}));});
  const kind=x=>x.st==='Pending'?['pending',C.warn,'Pending']:x.st==='Failed'?['failed',C.neg,'Failed']:['done',C.pos,'Completed'];
  D.days.forEach(d=>{const b=group(body,d.d,{count:d.items.length,style:'small'});rows(b,d.items.map(x=>{const k=kind(x);return {t:x.t,s:x.s,v:x.v,vc:x.st==='Failed'?C.text3:x.in?C.pos:null,strike:x.st==='Failed',lead:time(x.time),tag:spill(k[0],k[2],k[1])};}),{inset:14});});
  finish(f,'Activity');}
 {const {f,body}=screen(sec,'I2 · More',X[4],Y);topbar(body,'More',['bell']);
  const p=box('Profile',{});add(body,p);row(p,{t:D.user,s:D.ws+' · Business',lead:{type:'letter',ch:'D',cols:['#F4C79B','#E07A5F'],size:40},chev:true});
  D.more.forEach(g=>{const b=group(body,g.g,{style:'small'});rows(b,g.items.map(x=>({t:x.t,lead:{type:'icon',icon:x.icon,size:32},tag:x.tone==='neg'?spill('alert',x.s,C.neg):x.tone==='warn'?spill('pending',x.s,C.warn):(x.s?tx(x.s,{size:12.5,color:C.text3}):null),chev:true})),{inset:58});});
  const lo=btn('Log out',{kind:'secondary',icon:'logout',fg:C.neg});add(body,lo);
  finish(f,'More');}
}

// ================= ITERATION 3 · DARK TRADING =================
export async function i3(figma, L) {
 const {tx,add,grow,hstack,vstack,box,row,rows,group,screen,finish,topbar,pill,count,btn,iconBtn,seg,letter,money,spacer,icon,statusIcon,divider,svg,D,C}=L;
 const sec=null;
 const tag=(t,tone)=>pill(t,{tone:tone,r:6,px:7,py:2,size:11.5});
 {const {f,body}=screen(sec,'I3 · Home',X[0],Y);
  const h=hstack(body,{itemSpacing:8,paddingTop:6});const ws=L.al('HORIZONTAL',{itemSpacing:8,counterAxisAlignItems:'CENTER',paddingLeft:6,paddingRight:10,paddingTop:5,paddingBottom:5,cornerRadius:10});ws.fills=[L.S(C.sunken)];ws.appendChild(letter('F',['#8B8BFA','#5B5BD6'],{size:22,r:6}));ws.appendChild(tx(D.ws,{size:14,w:'m'}));h.appendChild(ws);spacer(h);h.appendChild(iconBtn('search'));h.appendChild(iconBtn('bell'));
  const b=box('Balance',{pad:16,gap:12});add(body,b);b.appendChild(tx('Total balance',{size:12.5,color:C.text2}));b.appendChild(money(D.balance+' USDC',{size:34}));
  const pts=[40,42,41,45,44,47,46,52,50,55,54,58,57,63,61,66,70,68,74,78];const w=326,hh=64;const mx=Math.max(...pts),mn=Math.min(...pts);
  const d=pts.map((v,i)=>(i?'L':'M')+(i*w/(pts.length-1)).toFixed(1)+' '+(hh-4-(v-mn)/(mx-mn)*(hh-12)).toFixed(1)).join(' ');
  // web: the line takes the accent of the mode
  const sp=svg('<svg width="'+w+'" height="'+hh+'" viewBox="0 0 '+w+' '+hh+'" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="'+d+' L'+w+' '+hh+' L0 '+hh+'Z" fill="'+C.accent+'" fill-opacity="0.12"/><path d="'+d+'" stroke="'+C.accent+'" stroke-width="1.5"/></svg>','Sparkline');b.appendChild(sp);
  const tf=seg(['1D','1W','1M','1Y','All'],2,{r:9});b.appendChild(tf);grow(tf);
  const qa=hstack(body,{itemSpacing:8});[['Send','send','primary'],['Add money','plus','tint'],['Move','move','tint']].forEach(a=>{const x=btn(a[0],{icon:a[1],kind:a[2],h:40});qa.appendChild(x);grow(x);});
  const a=group(body,'Accounts',{action:'New account'});rows(a,D.accounts.map((x,i)=>({t:x.t,s:x.n,v:x.v,lead:{type:'icon',icon:i?'lock':'wallet',tone:i?null:'accent'},tag:tag(x.p,'mute')})),{inset:62});
  const t=group(body,'Transactions',{action:'See all'});rows(t,D.tx.map(x=>({t:x.t,s:x.d,v:x.v,vc:x.in?C.pos:null,lead:{type:'icon',icon:x.icon,tone:x.in?'pos':null},tag:tag(x.in?'In':'Card',x.in?'pos':'mute')})),{inset:62});
  finish(f,'Home');}
 {const {f,body}=screen(sec,'I3 · Cards',X[1],Y);topbar(body,'Cards',['search','plus']);const sg=seg(['All','Physical','Virtual'],0,{under:true});add(body,sg);
  const hdr=hstack(body,{paddingLeft:14,paddingRight:14});hdr.appendChild(tx('Card',{size:12,color:C.text3}));spacer(hdr);hdr.appendChild(tx('Available, USDC',{size:12,color:C.text3}));body.itemSpacing=14;
  const b=box('Cards list',{});add(body,b);rows(b,D.cards.map(x=>({t:x.t,s:x.n,v:x.v||'—',lead:{type:'thumb',cols:x.c},tag:x.v?tag(x.k,'mute'):tag('Suspended','warn')})),{inset:62});
  finish(f,'Cards');}
 {const {f,body}=screen(sec,'I3 · Payments',X[2],Y);topbar(body,'Payments',['search','plus']);const sg=seg(['Inbox','To pay','Scheduled','Paid'],1,{under:true});add(body,sg);
  const sm=box('Summary',{dir:'HORIZONTAL',pad:14});add(body,sm);[['To pay',D.pay.total,C.text],['Overdue',D.pay.overdue,C.neg],['This week',D.pay.week,C.text]].forEach((k,i)=>{const c=L.al('VERTICAL',{itemSpacing:4});sm.appendChild(c);grow(c);c.appendChild(tx(k[0],{size:12,color:C.text2}));c.appendChild(tx(k[1],{size:15,w:'m',font:'mono',color:k[2]}));});
  const tn={Overdue:['Overdue','neg'],'Due soon':['Due soon','warn'],'To pay':['Open','mute'],Scheduled:['Auto-pay','accent'],Drafts:['Draft','mute']};
  D.bills.forEach(g=>{const b=group(body,g.g,{count:g.items.length});rows(b,g.items.map(x=>({t:x.t,s:x.s,v:x.v,lead:{type:'icon',icon:x.icon},tag:tag(tn[g.g][0],tn[g.g][1])})),{inset:62});});
  const sb=btn('Send money',{icon:'send',h:44});add(body,sb);
  finish(f,'Payments');}
 {const {f,body}=screen(sec,'I3 · Activity',X[3],Y);topbar(body,'Activity',['search','filter']);
  const sm=box('Summary',{dir:'HORIZONTAL',pad:14});add(body,sm);[['Money in, USDC',D.act.in,C.pos],['Money out, USDC',D.act.out,C.text]].forEach(k=>{const c=L.al('VERTICAL',{itemSpacing:4});sm.appendChild(c);grow(c);c.appendChild(tx(k[0],{size:12,color:C.text2}));c.appendChild(tx(k[1],{size:17,w:'m',font:'mono',color:k[2]}));});
  const tt=x=>x.st==='Failed'?tag('Failed','neg'):x.st==='Pending'?tag('Pending','warn'):tag(x.s.startsWith('Deposit')?'Deposit':x.s.startsWith('Reward')?'Reward':x.s.startsWith('Withdrawal')?'Withdrawal':'Card',x.in?'pos':'mute');
  D.days.forEach(d=>{const b=group(body,d.d,{});rows(b,d.items.map(x=>({t:x.t,s:x.time,v:x.v,vc:x.st==='Failed'?C.text3:x.in?C.pos:null,strike:x.st==='Failed',lead:{type:'node',node:fw(L,tx(x.time.replace('am','').replace('pm',''),{font:'mono',size:12,color:C.text3}),40)},tag:tt(x)})),{inset:14});});
  finish(f,'Activity');}
 {const {f,body}=screen(sec,'I3 · More',X[4],Y);topbar(body,'More',['bell']);
  const p=box('Profile',{});add(body,p);row(p,{t:D.user,s:D.ws,lead:{type:'letter',ch:'D',cols:['#F4C79B','#E07A5F'],size:40},tag:tag('Business','accent'),chev:true});
  D.more.forEach(g=>{const b=group(body,g.g,{});rows(b,g.items.map(x=>({t:x.t,lead:{type:'icon',icon:x.icon,tone:x.tone||null,size:32},tag:x.tone?tag(x.s,x.tone):null,s:x.tone?null:x.s,chev:true})),{inset:58});});
  const lo=btn('Log out',{kind:'tint',icon:'logout',fg:C.neg});add(body,lo);
  finish(f,'More');}
}

// ================= ITERATION 4 · METRIC CARDS =================
export async function i4(figma, L) {
 const {tx,add,grow,hstack,vstack,box,row,rows,group,screen,finish,topbar,pill,count,btn,iconBtn,seg,letter,money,spacer,icon,bars,divider,D,C}=L;
 const sec=null;
 const series=[12,14,13,16,15,18,17,19,18,21,20,23,22,25,24,26,25,28,27,30,29,31];
 function metric(p,o){const c=box(o.label,{pad:14,gap:10});p.appendChild(c);grow(c);
  const h=hstack(c,{itemSpacing:6});h.appendChild(icon(o.icon,16,C.text2));h.appendChild(tx(o.label,{size:13,color:C.text2,w:'m'}));spacer(h);if(o.live)h.appendChild(pill('Live',{tone:'pos',border:'#CDEBD9',size:11.5}));
  if(o.q){const q=tx(o.q,{size:14.5,w:'m'});c.appendChild(q);grow(q);q.textAutoResize='HEIGHT';}
  const v=hstack(c,{itemSpacing:6,counterAxisAlignItems:'BASELINE'});v.appendChild(tx(o.value,{size:o.vs||26,w:'s'}));if(o.delta)v.appendChild(tx(o.delta,{size:12.5,w:'m',color:o.dc||C.pos}));
  if(o.bars){const b=bars(o.bars,(x,i)=>i===o.hi?C.warn:(o.bc||C.pos),{h:o.bh||30,w:o.bw||9,gap:3,r:2});c.appendChild(b);}
  if(o.note)c.appendChild(tx(o.note,{size:12,color:C.text3}));
  if(o.src){const fz=hstack(c,{itemSpacing:6,paddingTop:4});fz.appendChild(icon('clock',13,C.text3));fz.appendChild(tx(o.src,{size:12,color:C.text2}));}
  if(o.btn){const bb=btn(o.btn,{kind:'secondary',h:30,r:8,px:10});c.appendChild(bb);}
  return c;}
 {const {f,body}=screen(sec,'I4 · Home',X[0],Y);
  const h=hstack(body,{itemSpacing:10,paddingTop:6});h.appendChild(letter('F',['#30A46C','#1B7A4D'],{size:34,r:10}));const tt=L.al('VERTICAL',{});h.appendChild(tt);tt.appendChild(tx(D.ws,{w:'s'}));tt.appendChild(tx('Business account',{size:12,color:C.text2}));spacer(h);h.appendChild(iconBtn('bell'));
  metric(body,{icon:'wallet',label:'Total balance',live:true,q:'How much do you hold across accounts?',value:D.balance,delta:'USDC',dc:C.text3,bars:series,hi:14,src:'Updated live · Operating and Reserve',btn:'View accounts'});
  const r=hstack(body,{itemSpacing:12,counterAxisAlignItems:'MIN'});
  metric(r,{icon:'arrow-in',label:'Money in',value:'4,206.80',vs:20,bars:[3,5,2,6,4,7,5,8,6],bw:8,hi:-1,bh:24,note:'August, USDC'});
  metric(r,{icon:'arrow-out',label:'Money out',value:'3,845.12',vs:20,bars:[5,4,6,3,7,4,6,5,7],bw:8,hi:6,bc:'#C9C9CE',bh:24,note:'August, USDC'});
  const qa=hstack(body,{itemSpacing:8});[['Send','send','primary'],['Add money','plus','secondary'],['Move','move','secondary']].forEach(a=>{const x=btn(a[0],{icon:a[1],kind:a[2],h:40});qa.appendChild(x);grow(x);});
  const t=group(body,'Transactions',{action:'See all'});rows(t,D.tx.map(x=>({t:x.t,s:x.s+' · '+x.d,v:x.v,vc:x.in?C.pos:null,lead:{type:'icon',icon:x.icon,tone:x.in?'pos':null}})),{inset:62});
  finish(f,'Home');}
 {const {f,body}=screen(sec,'I4 · Cards',X[1],Y);topbar(body,'Cards',['search','plus']);
  metric(body,{icon:'card',label:'Available on cards',live:true,q:'How much can your team still spend?',value:'6,824.00',delta:'USDC',dc:C.text3,bars:[0,15,15,8,0,30].map(v=>v+2),hi:-1,bw:40,bh:34,src:'6 active cards · 1 suspended',btn:'Manage limits'});
  const b=group(body,'All cards',{count:7});rows(b,D.cards.map(x=>({t:x.t,s:x.k+' '+x.n,v:x.v||'Suspended',vc:x.v?null:C.warn,m:x.v?'USDC':null,lead:{type:'thumb',cols:x.c}})),{inset:62});
  finish(f,'Cards');}
 {const {f,body}=screen(sec,'I4 · Payments',X[2],Y);topbar(body,'Payments',['search','plus']);const sg=seg(['Inbox','To pay','Scheduled','Paid'],1);add(body,sg);
  metric(body,{icon:'file',label:'To pay',live:true,q:'What do you owe right now?',value:D.pay.total,delta:'USDC',dc:C.text3,bars:[11600,1290,220,12500,3480,7900,412.6].map(v=>Math.max(v,600)),hi:-1,bc:'#D4D4D8',bw:38,bh:36,src:'Red: overdue · Orange: due this week',btn:'Pay overdue bills'});
  const lastBox=body.children[body.children.length-1];const bb=lastBox.findOne(n=>n.name==='Bars');bb.children.forEach((r,i)=>{r.fills=[L.S(i<3?C.neg:i<5?C.warn:'#D4D4D8')];});
  const col={Overdue:C.neg,'Due soon':C.warn};
  D.bills.forEach(g=>{const b=group(body,g.g,{count:g.items.length});rows(b,g.items.map(x=>({t:x.t,s:x.s,sc:col[g.g],v:x.v,m:'USDC',lead:{type:'icon',icon:x.icon}})),{inset:62});});
  finish(f,'Payments');}
 {const {f,body}=screen(sec,'I4 · Activity',X[3],Y);topbar(body,'Activity',['search','filter']);
  const r=hstack(body,{itemSpacing:12,counterAxisAlignItems:'MIN'});
  metric(r,{icon:'arrow-in',label:'Money in',live:true,value:'+4,206.80',vs:20,bars:[1200,0,6.81,0,3150].map(v=>v+150),bw:20,hi:-1,bh:30,note:'August, USDC'});
  metric(r,{icon:'arrow-out',label:'Money out',value:'−3,845.12',vs:20,bars:[63.53,287.89,500,12.4].map(v=>v+30),bw:24,hi:2,bc:'#C9C9CE',bh:30,note:'August, USDC'});
  D.days.forEach(d=>{const b=group(body,d.d,{});rows(b,d.items.map(x=>({t:x.t,s:x.s+' · '+x.time,v:x.v,vc:x.st==='Failed'?C.text3:x.in?C.pos:null,strike:x.st==='Failed',m:x.st,mc:x.st==='Failed'?C.neg:C.warn,mw:'m',lead:{type:'icon',icon:x.icon,tone:x.in?'pos':x.st==='Failed'?'neg':null}})),{inset:62});});
  finish(f,'Activity');}
 {const {f,body}=screen(sec,'I4 · More',X[4],Y);topbar(body,'More',['bell']);
  const p=box('Profile',{});add(body,p);row(p,{t:D.user,s:D.ws+' · Business',lead:{type:'letter',ch:'D',cols:['#30A46C','#1B7A4D'],size:40},chev:true});
  const r=hstack(body,{itemSpacing:12,counterAxisAlignItems:'MIN'});
  metric(r,{icon:'file',label:'Invoices',value:'3',vs:22,note:'overdue',btn:'Open'});metric(r,{icon:'tasks',label:'Tasks',value:'4',vs:22,note:'waiting for you',btn:'Review'});
  D.more.slice(0).forEach(g=>{const b=group(body,g.g,{});rows(b,g.items.map(x=>({t:x.t,s:x.s,lead:{type:'icon',icon:x.icon,size:32},chev:true})),{inset:58});});
  const lo=btn('Log out',{kind:'secondary',icon:'logout',fg:C.neg});add(body,lo);
  finish(f,'More');}
}

// ================= ITERATION 5 · USAGE METERS =================
export async function i5(figma, L) {
 const {tx,add,grow,hstack,vstack,box,row,rows,group,screen,finish,topbar,pill,count,btn,iconBtn,seg,letter,money,spacer,icon,track,divider,tile,D,C}=L;
 const sec=null;
 const LB='#8DA4EF';
 function head(body,title,sub,right){const h=vstack(body,{itemSpacing:2,paddingTop:4});const r=hstack(h,{});r.appendChild(tx(title,{size:26,w:'s'}));spacer(r);if(right)r.appendChild(right);const s=tx(sub,{size:13,color:C.text2});h.appendChild(s);grow(s);s.textAutoResize='HEIGHT';}
 function plan(body,o){const c=box(o.name,{pad:14,gap:12});add(body,c);const h=hstack(c,{itemSpacing:10});h.appendChild(tile(o.icon,null,{size:32}));const t=L.al('VERTICAL',{});h.appendChild(t);t.appendChild(tx(o.title,{size:14,w:'m'}));t.appendChild(tx(o.sub,{size:12,color:C.text2}));spacer(h);if(o.btn)h.appendChild(btn(o.btn,{kind:'secondary',h:30,r:8,px:10}));
  const W=328-(o.parts.length-1)*3;const tot=o.parts.reduce((a,p)=>a+p[0],0);const tr=track(o.parts.map(p=>[Math.max(4,W*p[0]/tot),p[1],p[2]]),{h:10,r:3});c.appendChild(tr);
  const lg=hstack(c,{itemSpacing:12});o.parts.forEach(p=>{if(!p[2])return;const it=L.al('HORIZONTAL',{itemSpacing:5,counterAxisAlignItems:'CENTER'});const d=figma.createRectangle();d.resize(8,8);d.cornerRadius=2;d.fills=[L.S(p[1])];it.appendChild(d);it.appendChild(tx(p[2],{size:12,color:C.text2}));lg.appendChild(it);});
  if(o.right){spacer(lg);lg.appendChild(tx(o.right,{size:12,color:C.text3}));}return c;}
 function kpis(body,list,cols){const c=box('KPIs',{});add(body,c);for(let r=0;r<list.length;r+=cols){if(r)divider(c,0);const h=hstack(c,{itemSpacing:0});list.slice(r,r+cols).forEach((k,i)=>{if(i){const v=figma.createRectangle();v.resize(1,56);v.fills=[L.S(C.border)];h.appendChild(v);}const cell=L.al('VERTICAL',{itemSpacing:2,paddingLeft:14,paddingRight:14,paddingTop:12,paddingBottom:12});h.appendChild(cell);grow(cell);cell.appendChild(tx(k[0],{size:17,w:'s',color:k[2]||C.text}));cell.appendChild(tx(k[1],{size:12,color:C.text2}));});}return c;}
 function table(body,cols,list,o){o=o||{};const c=box('Table',{});add(body,c);const h=hstack(c,{paddingLeft:14,paddingRight:14,paddingTop:8,paddingBottom:8});h.fills=[L.S(C.sunken)];h.appendChild(tx(cols[0],{size:12,color:C.text2,w:'m'}));spacer(h);if(cols[2]){const m=tx(cols[1],{size:12,color:C.text2,w:'m'});const fx=L.al('HORIZONTAL',{});fx.appendChild(m);h.appendChild(fx);fx.resize(o.midW||84,16);fx.primaryAxisSizingMode='FIXED';}h.appendChild(tx(cols[2]||cols[1],{size:12,color:C.text2,w:'m'}));
  list.forEach((it,i)=>{divider(c,0);const r=row(c,Object.assign({pad:10},it));});return c;}
 const mid=(s,w,col)=>{const f=L.al('HORIZONTAL',{name:'Col'});f.appendChild(tx(s,{size:13,color:col||C.text2}));f.resize(w||84,18);f.primaryAxisSizingMode='FIXED';return f;};
 // web: the Day / Week control has a fixed width (fixed in Figma too)
 const daySeg=()=>{const s=seg(['Day','Week'],1,{r:9});s.resize(124,36);return s;};
 {const {f,body}=screen(sec,'I5 · Home',X[0],Y);head(body,'Home','Firefly LLC · balances across your accounts.',daySeg());
  plan(body,{name:'Balance',icon:'wallet',title:'Total balance',sub:D.balance+' USDC',btn:'Move',parts:[[19,C.accent,'Operating (345.7k)'],[81,LB,'Reserve (1.44M)']]});
  kpis(body,[['4,206.80','Money in, Aug',C.pos],['3,845.12','Money out, Aug'],['7','Cards'],['12','Open bills']],2);
  const qa=hstack(body,{itemSpacing:8});[['Send','send','primary'],['Add money','plus','secondary']].forEach(a=>{const x=btn(a[0],{icon:a[1],kind:a[2],h:38,r:9});qa.appendChild(x);grow(x);});
  table(body,['Transaction','Amount, USDC'],D.tx.map(x=>({t:x.t,s:x.s+' · '+x.d,v:x.v,vc:x.in?C.pos:null,ts:14})));
  finish(f,'Home');}
 {const {f,body}=screen(sec,'I5 · Cards',X[1],Y);head(body,'Cards','Spend available on each card, in USDC.',iconBtn('plus'));
  plan(body,{name:'Cards',icon:'card',title:'Available on cards',sub:'6,824.00 USDC · 6 active',btn:'Limits',parts:[[2987,C.accent,'Vendor'],[1500,LB,'AWS'],[1500,'#C5D1F8','Ads'],[837,'#E3E9FC','Spare']]});
  table(body,['Card','Type','Available'],D.cards.map(x=>({t:x.t,s:x.n,v:x.v||'Suspended',vc:x.v?null:C.warn,mid:mid(x.k),lead:{type:'thumb',cols:x.c,box:28,w:26,h:17,r:3}})));
  finish(f,'Cards');}
 {const {f,body}=screen(sec,'I5 · Payments',X[2],Y);head(body,'Payments','Bills to pay, scheduled and drafted, in USDC.',iconBtn('plus'));
  plan(body,{name:'To pay',icon:'file',title:'To pay',sub:D.pay.total+' USDC',btn:'Pay',parts:[[13110,C.neg,'Overdue'],[15980,C.accent,'This week']],right:'by Sep 5'});
  kpis(body,[['13,110.00','Overdue',C.neg],['15,980.00','Due this week'],['2,462.79','Scheduled'],['160.00','Drafts']],2);
  const sg=seg(['Inbox','To pay','Scheduled','Paid'],1,{r:9});add(body,sg);
  D.bills.forEach(g=>{const v=vstack(body,{itemSpacing:8});const h=hstack(v,{paddingLeft:2});h.appendChild(tx(g.g,{size:13,w:'m',color:g.g==='Overdue'?C.neg:C.text}));h.appendChild(count(g.items.length));
   table(v,['Vendor','Amount'],g.items.map(x=>({t:x.t,s:x.s,sc:g.g==='Overdue'?C.neg:g.g==='Due soon'?C.warn:null,v:x.v,ts:14})));});
  finish(f,'Payments');}
 {const {f,body}=screen(sec,'I5 · Activity',X[3],Y);head(body,'Activity','Everything that moved in August 2026.',iconBtn('filter'));
  plan(body,{name:'Flow',icon:'activity',title:'August 2026',sub:'In and out, USDC',parts:[[4206.8,C.pos,'In 4,206.80'],[3845.12,'#C9C9CF','Out 3,845.12']]});
  D.days.forEach(d=>{const v=vstack(body,{itemSpacing:8});v.appendChild(tx(d.d,{size:13,w:'m'}));
   table(v,['Item','Time','Amount'],d.items.map(x=>({t:x.t,s:x.st?x.st+' · '+x.s:x.s,sc:x.st==='Failed'?C.neg:x.st?C.warn:null,v:x.v,vc:x.st==='Failed'?C.text3:x.in?C.pos:null,strike:x.st==='Failed',mid:mid(x.time,64),ts:14})),{midW:64});});
  finish(f,'Activity');}
 {const {f,body}=screen(sec,'I5 · More',X[4],Y);head(body,'More','Your profile, business tools and settings.',null);
  const p=box('Profile',{pad:14,gap:12});add(body,p);const h=hstack(p,{itemSpacing:10});h.appendChild(letter('D',['#3E63DD'],{size:36,r:9}));const t=L.al('VERTICAL',{});h.appendChild(t);t.appendChild(tx(D.user,{size:14,w:'m'}));t.appendChild(tx(D.ws+' · Business',{size:12,color:C.text2}));spacer(h);h.appendChild(btn('Manage',{kind:'secondary',h:30,r:8,px:10}));
  const W=325;const tr=track([[W*3/7,C.neg],[W*4/7,C.warn]],{h:8,r:3});p.appendChild(tr);const lg=hstack(p,{itemSpacing:12});[['3 invoices overdue',C.neg],['4 tasks waiting',C.warn]].forEach(k=>{const it=L.al('HORIZONTAL',{itemSpacing:5,counterAxisAlignItems:'CENTER'});const d=figma.createRectangle();d.resize(8,8);d.cornerRadius=2;d.fills=[L.S(k[1])];it.appendChild(d);it.appendChild(tx(k[0],{size:12,color:C.text2}));lg.appendChild(it);});
  D.more.forEach(g=>{const b=group(body,g.g,{});rows(b,g.items.map(x=>({t:x.t,s:x.s,lead:{type:'icon',icon:x.icon,size:30},chev:true})),{inset:56});});
  const lo=btn('Log out',{kind:'secondary',icon:'logout',fg:C.neg,r:9});add(body,lo);
  finish(f,'More');}
}

// ================= ITERATION 6 · GUIDED CHECKLIST =================
export async function i6(figma, L) {
 const {tx,add,grow,hstack,vstack,box,row,rows,group,screen,finish,topbar,pill,count,btn,iconBtn,seg,letter,money,spacer,icon,ring,statusIcon,divider,thumb,D,C,G,S}=L;
 const sec=null;
 function collapsed(body,o){const c=box(o.t,{pad:14,dir:'HORIZONTAL',gap:12});c.counterAxisAlignItems='CENTER';add(body,c);c.appendChild(ring(o.pct,26,o.col||C.pos,C.sunken,3));const t=L.al('VERTICAL',{itemSpacing:1});c.appendChild(t);grow(t);t.appendChild(tx(o.t,{size:14.5,w:'m'}));t.appendChild(tx(o.s,{size:12.5,color:C.text2}));c.appendChild(icon('chevron',16,C.text3));return c;}
 function card(body,o){const c=box(o.t,{gap:0});add(body,c);const h=hstack(c,{paddingLeft:14,paddingRight:14,paddingTop:12,paddingBottom:12,itemSpacing:10});if(o.ring!=null)h.appendChild(ring(o.ring,18,o.rc||C.pos,C.sunken,2.5));h.appendChild(tx(o.t,{size:14.5,w:'s'}));spacer(h);if(o.meta)h.appendChild(tx(o.meta,{size:12.5,color:C.text2}));if(o.close)h.appendChild(icon('x',16,C.text3));
  divider(c,0);const b=vstack(c,{itemSpacing:8,paddingLeft:12,paddingRight:12,paddingTop:12,paddingBottom:12});return b;}
 function pillRow(p,o){const r=L.al('HORIZONTAL',{name:'Item: '+o.t,itemSpacing:10,counterAxisAlignItems:'CENTER',paddingLeft:12,paddingRight:12,paddingTop:10,paddingBottom:10,cornerRadius:10});r.fills=[S(C.sunken)];add(p,r);
  if(o.lead)r.appendChild(o.lead);const t=L.al('VERTICAL',{itemSpacing:1});r.appendChild(t);grow(t);t.appendChild(tx(o.t,{size:14,w:'m',color:o.done?C.text3:C.text,strike:o.done}));if(o.s)t.appendChild(tx(o.s,{size:12,color:o.sc||C.text2}));
  if(o.v)r.appendChild(tx(o.v,{size:14,w:'m',color:o.vc||C.text,strike:o.strike}));if(o.done)r.appendChild(statusIcon('done',C.pos,16));else if(o.chev!==false)r.appendChild(icon('chevron',14,C.text3));return r;}
 function spot(body,o){const c=box(o.t,{gap:0});add(body,c);const g=vstack(c,{itemSpacing:6,paddingTop:20,paddingBottom:14,paddingLeft:16,paddingRight:16,counterAxisAlignItems:'CENTER'});g.fills=[G('#FFFFFF','#FFF4E6','v')];
  g.appendChild(o.art);const t=tx(o.t,{size:15,w:'s',align:'CENTER'});g.appendChild(t);const s=tx(o.s,{size:12.5,color:C.text2,align:'CENTER'});g.appendChild(s);
  const b=btn(o.cta,{h:42});g.appendChild(b);grow(b);return c;}
 // web: the tile behind the icon uses the surface of the mode
 const art=(n)=>{const f=L.al('HORIZONTAL',{primaryAxisAlignItems:'CENTER',counterAxisAlignItems:'CENTER',cornerRadius:12});f.fills=[S(C.surface)];L.stroke(f,C.border);f.effects=L.sh('card');f.appendChild(icon(n,22,C.text));f.resize(44,44);f.primaryAxisSizingMode='FIXED';f.counterAxisSizingMode='FIXED';return f;};
 {const {f,body}=screen(sec,'I6 · Home',X[0],Y);const h=hstack(body,{itemSpacing:10,paddingTop:6});h.appendChild(letter('F',['#1C1917'],{size:32,r:9}));h.appendChild(tx(D.ws,{w:'s'}));spacer(h);h.appendChild(iconBtn('bell'));
  const b=vstack(body,{itemSpacing:4,paddingLeft:4});b.appendChild(tx('Total balance, USDC',{size:12.5,color:C.text2}));b.appendChild(money(D.balance,{size:36}));
  collapsed(body,{t:'Needs you',s:'0 of 3 done this week',pct:0.04,col:C.warn});
  const k=card(body,{t:'This week',ring:0.04,rc:C.warn,meta:'0/3',close:true});
  pillRow(k,{t:'Pay 3 overdue bills',s:'13,110.00 USDC · '+D.pay.oldest,sc:C.neg,lead:icon('alert',16,C.neg)});
  pillRow(k,{t:'Review 4 tasks',s:'Approvals waiting for you',lead:icon('tasks',16,C.text2)});
  pillRow(k,{t:'Follow up 3 overdue invoices',s:'Invoices',lead:icon('file',16,C.text2)});
  const cta=btn('Start with bills',{h:42});add(k,cta);
  const t=card(body,{t:'Recent',meta:'See all'});D.tx.forEach(x=>pillRow(t,{t:x.t,s:x.s+' · '+x.d,v:x.v,vc:x.in?C.pos:null,chev:false,lead:icon(x.icon,16,x.in?C.pos:C.text2)}));
  finish(f,'Home');}
 {const {f,body}=screen(sec,'I6 · Cards',X[1],Y);topbar(body,'Cards',['plus']);
  // web: the big card has room (fixed in Figma too)
  const big=thumb(D.cards[0].c,{w:120,h:76,r:10,box:90});big.resize(132,86);spot(body,{t:'Main card ••5555',s:'Physical · 0.00 USDC available',cta:'Show card details',art:big});
  collapsed(body,{t:'Travel expenses is suspended',s:'Virtual ••8628 · tap to review',pct:0.5,col:C.warn});
  const k=card(body,{t:'All cards',meta:'7'});D.cards.forEach(x=>pillRow(k,{t:x.t,s:x.k+' '+x.n,v:x.v?x.v:'Suspended',vc:x.v?null:C.warn,lead:thumb(x.c,{box:28,w:26,h:17,r:3}),chev:false}));
  finish(f,'Cards');}
 {const {f,body}=screen(sec,'I6 · Payments',X[2],Y);topbar(body,'Payments',['search','plus']);
  collapsed(body,{t:'To pay: '+D.pay.total+' USDC',s:'45% of it is overdue',pct:0.45,col:C.neg});
  spot(body,{t:'Clear what is overdue',s:'3 bills, 13,110.00 USDC. '+D.pay.oldest+'.',cta:'Pay 3 overdue bills',art:art('alert')});
  const ord={Overdue:C.neg,'Due soon':C.warn};
  D.bills.forEach(g=>{const k=card(body,{t:g.g,meta:String(g.items.length)});g.items.forEach(x=>pillRow(k,{t:x.t,s:x.s,sc:ord[g.g],v:x.v,lead:icon(x.icon,16,C.text2),chev:false}));});
  finish(f,'Payments');}
 {const {f,body}=screen(sec,'I6 · Activity',X[3],Y);topbar(body,'Activity',['search','filter']);
  const r=hstack(body,{itemSpacing:10});[['Money in',D.act.in,C.pos,0.52],['Money out',D.act.out,C.text,0.48]].forEach(k=>{const c=box(k[0],{pad:14,dir:'HORIZONTAL',gap:10});c.counterAxisAlignItems='CENTER';r.appendChild(c);grow(c);c.appendChild(ring(k[3],24,k[2]===C.pos?C.pos:'#A29E99',C.sunken,3));const t=L.al('VERTICAL',{});c.appendChild(t);t.appendChild(tx(k[1],{size:15,w:'s',color:k[2]}));t.appendChild(tx(k[0]+', Aug',{size:12,color:C.text2}));});
  D.days.forEach(d=>{const k=card(body,{t:d.d,meta:d.items.length+(d.items.length>1?' items':' item')});d.items.forEach(x=>pillRow(k,{t:x.t,s:(x.st?x.st+' · ':'')+x.s+' · '+x.time,sc:x.st==='Failed'?C.neg:x.st?C.warn:null,v:x.v,vc:x.st==='Failed'?C.text3:x.in?C.pos:null,strike:x.st==='Failed',lead:icon(x.icon,16,x.in?C.pos:C.text2),chev:false}));});
  finish(f,'Activity');}
 {const {f,body}=screen(sec,'I6 · More',X[4],Y);topbar(body,'More',['bell']);
  spot(body,{t:D.user,s:D.ws+' · Business account',cta:'Edit profile',art:letter('D',['#F4C79B','#E07A5F'],{size:48})});
  D.more.forEach(g=>{const k=card(body,{t:g.g});g.items.forEach(x=>pillRow(k,{t:x.t,s:x.s,sc:x.tone==='neg'?C.neg:x.tone==='warn'?C.warn:null,lead:icon(x.icon,16,C.text2)}));});
  const lo=btn('Log out',{kind:'secondary',icon:'logout',fg:C.neg,h:42});add(body,lo);
  finish(f,'More');}
}

// ================= ITERATION 7 · TILE GRID =================
export async function i7(figma, L) {
 const {tx,add,grow,hstack,vstack,box,row,rows,group,screen,finish,topbar,pill,count,btn,iconBtn,letter,spacer,icon,statusIcon,tile,thumb,D,C,S}=L;
 const sec=null;
 function chips(body,list,sel){const h=hstack(body,{itemSpacing:6});list.forEach((c,i)=>{const on=i===sel;const p=L.al('HORIZONTAL',{itemSpacing:5,counterAxisAlignItems:'CENTER',paddingLeft:9,paddingRight:9,paddingTop:5,paddingBottom:5,cornerRadius:8});p.fills=[S(on?C.accentBg:C.surface)];L.stroke(p,on?'#DCD5F7':C.border);if(c[1])p.appendChild(icon(c[1],13,on?C.accent:C.text2));p.appendChild(tx(c[0],{size:12.5,w:'m',color:on?C.accent:C.text2}));h.appendChild(p);});return h;}
 function chip(t,ic){const p=L.al('HORIZONTAL',{itemSpacing:4,counterAxisAlignItems:'CENTER',paddingLeft:6,paddingRight:7,paddingTop:3,paddingBottom:3,cornerRadius:6});L.stroke(p,C.border);if(ic)p.appendChild(icon(ic,11,C.text2));p.appendChild(tx(t,{size:11,w:'m',color:C.text2}));return p;}
 function banner(body,ic,t,s,cta){const b=L.al('HORIZONTAL',{itemSpacing:10,counterAxisAlignItems:'CENTER',paddingLeft:12,paddingRight:10,paddingTop:10,paddingBottom:10,cornerRadius:12});b.fills=[S(C.accentBg)];add(body,b);b.appendChild(tile(ic,'accent',{size:30,style:'tint'}));const t2=L.al('VERTICAL',{});b.appendChild(t2);grow(t2);t2.appendChild(tx(t,{size:12,color:C.accent,w:'m'}));t2.appendChild(tx(s,{size:13.5,w:'m'}));const bb=btn(cta,{kind:'accent',h:30,r:8,px:10});b.appendChild(bb);return b;}
 function grid(body){const g=L.al('HORIZONTAL',{name:'Grid',itemSpacing:10});g.layoutWrap='WRAP';g.counterAxisSpacing=10;add(body,g);return g;}
 function card(g,o){const c=box(o.t,{pad:12,gap:8});g.appendChild(c);c.resize(174,100);c.primaryAxisSizingMode='AUTO';c.counterAxisSizingMode='FIXED';
  const h=L.al('HORIZONTAL',{counterAxisAlignItems:'CENTER'});c.appendChild(h);grow(h);h.appendChild(o.art);spacer(h);if(o.badge)h.appendChild(o.badge);
  c.appendChild(tx(o.t,{size:14,w:'s'}));if(o.s){const d=tx(o.s,{size:12,color:C.text2});c.appendChild(d);grow(d);d.textAutoResize='HEIGHT';}
  if(o.v)c.appendChild(tx(o.v,{size:15,w:'s',color:o.vc||C.text}));if(o.chips){const ch=L.al('HORIZONTAL',{itemSpacing:4});ch.layoutWrap='WRAP';ch.counterAxisSpacing=4;c.appendChild(ch);grow(ch);o.chips.forEach(x=>ch.appendChild(chip(x[0],x[1])));}return c;}
 const ok=()=>statusIcon('done',C.pos,16);
 {const {f,body}=screen(sec,'I7 · Home',X[0],Y);const h=hstack(body,{itemSpacing:10,paddingTop:6});h.appendChild(letter('F',['#6E56CF','#4A35A8'],{size:32,r:9}));const tt=L.al('VERTICAL',{});h.appendChild(tt);tt.appendChild(tx(D.ws,{w:'s'}));tt.appendChild(tx('All accounts · '+D.balance+' USDC',{size:12,color:C.text2}));spacer(h);h.appendChild(iconBtn('bell'));
  banner(body,'alert','Needs you','3 bills are overdue','Pay now');
  const g1=vstack(body,{itemSpacing:10});g1.appendChild(tx('Accounts',{size:17,w:'s'}));const g=grid(g1);
  D.accounts.forEach((a,i)=>card(g,{t:a.t,s:a.n,v:a.v,art:tile(i?'lock':'wallet',i?null:'accent',{size:32}),badge:ok(),chips:[[a.p+' of total','activity'],['USDC',null]]}));
  const g2=vstack(body,{itemSpacing:10});g2.appendChild(tx('Do something',{size:17,w:'s'}));const q=grid(g2);
  [['Send','send','To a person or business'],['Add money','plus','Bank transfer or crypto'],['Move','move','Between your accounts'],['Upload bill','upload','We read the amount and date']].forEach(k=>card(q,{t:k[0],s:k[2],art:tile(k[1],null,{size:32})}));
  const t=group(body,'Transactions',{action:'See all',ac:C.accent});rows(t,D.tx.map(x=>({t:x.t,s:x.s+' · '+x.d,v:x.v,vc:x.in?C.pos:null,lead:{type:'icon',icon:x.icon,tone:x.in?'pos':null,size:32}})),{inset:58});
  finish(f,'Home');}
 {const {f,body}=screen(sec,'I7 · Cards',X[1],Y);topbar(body,'Cards',['search','plus']);chips(body,[['All 7','card'],['Physical 2',null],['Virtual 5',null]],0);
  const g=grid(body);D.cards.forEach(x=>card(g,{t:x.t,s:x.k+' '+x.n,v:x.v?x.v+' USDC':'Suspended',vc:x.v?null:C.warn,art:thumb(x.c,{box:32,w:32,h:21}),badge:x.v?ok():statusIcon('blocked',C.warn,16),chips:x.k==='Physical'?[['Physical','card'],['Apple Pay',null]]:[['Virtual','card'],['Online',null]]}));
  finish(f,'Cards');}
 {const {f,body}=screen(sec,'I7 · Payments',X[2],Y);topbar(body,'Payments',['search','plus']);
  banner(body,'file','To pay',D.pay.total+' USDC','Send');chips(body,[['Inbox',null],['To pay 7','file'],['Scheduled 3',null],['Paid',null]],1);
  const g1=vstack(body,{itemSpacing:10});const hh=hstack(g1,{});hh.appendChild(tx('Overdue',{size:17,w:'s',color:C.neg}));hh.appendChild(count(3));const g=grid(g1);
  D.bills[0].items.forEach(x=>card(g,{t:x.t,s:x.s,v:x.v+' USDC',art:tile(x.icon,'neg',{size:32}),badge:statusIcon('alert',C.neg,16),chips:[['Overdue','alert']]}));
  D.bills.slice(1).forEach(gr=>{const b=group(body,gr.g,{count:gr.items.length});rows(b,gr.items.map(x=>({t:x.t,s:x.s,sc:gr.g==='Due soon'?C.warn:null,v:x.v,m:'USDC',lead:{type:'icon',icon:x.icon,size:32}})),{inset:58});});
  finish(f,'Payments');}
 {const {f,body}=screen(sec,'I7 · Activity',X[3],Y);topbar(body,'Activity',['search','filter']);chips(body,[['All',null],['In','arrow-in'],['Out','arrow-out'],['Pending 2',null]],0);
  const g=grid(body);card(g,{t:'Money in',s:'August 2026',v:D.act.in,vc:C.pos,art:tile('arrow-in','pos',{size:32})});card(g,{t:'Money out',s:'August 2026',v:D.act.out,art:tile('arrow-out',null,{size:32})});
  D.days.forEach(d=>{const b=group(body,d.d,{style:'small'});rows(b,d.items.map(x=>({t:x.t,s:x.s+' · '+x.time,v:x.v,vc:x.st==='Failed'?C.text3:x.in?C.pos:null,strike:x.st==='Failed',tag:x.st?pill(x.st,{tone:x.st==='Failed'?'neg':'warn',r:6,size:11}):null,lead:{type:'icon',icon:x.icon,tone:x.in?'pos':null,size:32}})),{inset:58});});
  finish(f,'Activity');}
 {const {f,body}=screen(sec,'I7 · More',X[4],Y);topbar(body,'More',['search']);
  const p=box('Profile',{});add(body,p);row(p,{t:D.user,s:D.ws+' · Business',lead:{type:'letter',ch:'D',cols:['#F4C79B','#E07A5F'],size:40},chev:true});
  const all=[].concat(...D.more.map(g=>g.items.map(x=>Object.assign({g:g.g},x))));const g=grid(body);
  all.forEach(x=>card(g,{t:x.t,s:x.s||(x.g==='Account'?'Your data and access':x.g==='Support'?'Guides and chat':'Transfers and limits'),art:tile(x.icon,x.tone||null,{size:32}),badge:x.n?L.count(x.n,{fg:x.tone==='neg'?C.neg:C.warn}):null,chips:[[x.g,null]]}));
  const lo=btn('Log out',{kind:'secondary',icon:'logout',fg:C.neg});add(body,lo);
  finish(f,'More');}
}
