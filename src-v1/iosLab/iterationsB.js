/* eslint-disable */
// Iterations 8–15 of the Figma page 🧪 iOS Lab, the same drawing code as in Figma (see iterationsA.js). "web:" marks changes.
import { X, Y, fw } from './iterationsA.js';

// ================= ITERATION 8 · SPREADSHEET =================
export async function i8(figma, L) {
 const {tx,add,grow,hstack,vstack,box,screen,finish,topbar,pill,count,btn,iconBtn,seg,letter,spacer,icon,D,C,S}=L;
 const sec=null;
 function cell(txt,w,o){o=o||{};const c=L.al('HORIZONTAL',{name:'Cell',counterAxisAlignItems:'CENTER',paddingLeft:8,paddingRight:8,primaryAxisAlignItems:o.num?'MAX':'MIN'});c.fills=o.bg?[S(o.bg)]:[];
  c.strokes=[S(C.border)];c.strokeAlign='INSIDE';c.strokeTopWeight=0;c.strokeLeftWeight=0;c.strokeRightWeight=o.last?0:1;c.strokeBottomWeight=1;
  const t=tx(txt,{size:o.size||13,font:o.num||o.mono?'mono':null,color:o.color||C.text,w:o.w||'r',strike:o.strike});c.appendChild(t);if(w==='fill'||w>40){t.textTruncation='ENDING';t.maxLines=1;}
  if(w==='fill'){c.resize(80,o.h||36);c.counterAxisSizingMode='FIXED';c.primaryAxisSizingMode='FIXED';return [c,true];}
  c.resize(w,o.h||36);c.primaryAxisSizingMode='FIXED';c.counterAxisSizingMode='FIXED';return [c,false];}
 function sheet(body,cols,data){const s=L.al('VERTICAL',{name:'Sheet'});add(body,s);s.strokes=[S(C.border)];s.strokeTopWeight=1;s.strokeBottomWeight=0;s.strokeLeftWeight=0;s.strokeRightWeight=0;s.strokeAlign='INSIDE';
  const all=[{hdr:true,cells:cols.map(c=>c.h)}].concat(data);let n=0;
  all.forEach(r=>{const h=L.al('HORIZONTAL',{name:r.hdr?'Header':r.group?'Group':'Row'});add(s,h);
   if(r.group){const [c]=cell(r.group,390,{bg:C.sunken,w:'m',size:12.5,last:true,h:30,color:r.gc||C.text});h.appendChild(c);grow(c);return;}
   const idx=r.hdr?'':String(++n);const [ic]=cell(idx,30,{bg:C.sunken,color:C.text3,size:11,mono:true,h:r.hdr?30:36});h.appendChild(ic);
   cols.forEach((c,i)=>{const last=i===cols.length-1;const v=r.cells[i];const [ce,fill]=cell(v,c.w,{num:c.num&&!r.hdr,bg:r.hdr?C.sunken:null,size:r.hdr?11.5:13,color:r.hdr?C.text2:(r.colors&&r.colors[i])||C.text,w:r.hdr?'m':(i===0?'m':'r'),last:last,h:r.hdr?30:36,strike:r.strike&&c.num});h.appendChild(ce);if(fill)grow(ce);});});return s;}
 function headPad(body,title,icons,sub){const v=vstack(body,{itemSpacing:2,paddingLeft:16,paddingRight:16});topbar(v,title,icons);if(sub)v.appendChild(tx(sub,{size:12.5,color:C.text2}));return v;}
 function tabs(body,list,sel){const v=vstack(body,{paddingLeft:16,paddingRight:16});const s=seg(list,sel,{under:true});v.appendChild(s);}
 {const {f,body}=screen(sec,'I8 · Home',X[0],Y);headPad(body,D.ws,['search','bell'],'Overview · updated just now');tabs(body,['Overview','Accounts','Transactions'],0);
  sheet(body,[{h:'Metric',w:'fill'},{h:'USDC',w:130,num:true},{h:'%',w:46,num:true}],[{cells:['Total balance',D.balance,'100']},{cells:['Operating ••4417','345,730.65','19']},{cells:['Reserve ••9021','1,441,630.65','81']},{cells:['Money in, Aug','4,206.80','—'],colors:[null,C.pos]},{cells:['Money out, Aug','3,845.12','—']}]);
  const qa=hstack(body,{itemSpacing:8,paddingLeft:16,paddingRight:16});[['Send','send','primary'],['Add money','plus','secondary'],['Move','move','secondary']].forEach(a=>{const x=btn(a[0],{icon:a[1],kind:a[2],h:36});qa.appendChild(x);grow(x);});
  sheet(body,[{h:'Date',w:84},{h:'Merchant',w:'fill'},{h:'Amount',w:96,num:true}],[{group:'Transactions · 3'}].concat(D.tx.map(x=>({cells:[x.d.replace(', 2026',''),x.t,x.v],colors:[C.text2,null,x.in?C.pos:null]}))));
  finish(f,'Home');}
 {const {f,body}=screen(sec,'I8 · Cards',X[1],Y);headPad(body,'Cards',['search','plus'],'7 cards · 6,824.00 USDC available');tabs(body,['All','Physical','Virtual'],0);
  sheet(body,[{h:'Card',w:'fill'},{h:'Type',w:68},{h:'Last 4',w:58,num:true},{h:'Available',w:84,num:true}],D.cards.map(x=>({cells:[x.t,x.k,x.n.replace('••',''),x.v||'Susp.'],colors:[null,C.text2,C.text2,x.v?null:C.warn]})));
  finish(f,'Cards');}
 {const {f,body}=screen(sec,'I8 · Payments',X[2],Y);headPad(body,'Payments',['upload','plus'],'To pay '+D.pay.total+' USDC · overdue '+D.pay.overdue);tabs(body,['Inbox','To pay','Scheduled','Paid'],1);
  const data=[];const gc={Overdue:C.neg,'Due soon':C.warn};D.bills.forEach(g=>{data.push({group:g.g+' · '+g.items.length,gc:gc[g.g]});g.items.forEach(x=>data.push({cells:[x.t,x.s.replace('Due · ','').replace('Auto-pay, ','Auto ').replace('Draft, ','').replace(', 2026',''),x.v],colors:[null,gc[g.g]||C.text2,null]}));});
  sheet(body,[{h:'Vendor',w:'fill'},{h:'Due',w:104},{h:'Amount',w:92,num:true}],data);
  const sb=L.al('VERTICAL',{paddingLeft:16,paddingRight:16});add(body,sb);const b=btn('Send money',{icon:'send',h:42});sb.appendChild(b);grow(b);
  finish(f,'Payments');}
 {const {f,body}=screen(sec,'I8 · Activity',X[3],Y);headPad(body,'Activity',['search','filter'],'August 2026 · in '+D.act.in+' · out '+D.act.out);tabs(body,['All','In','Out','Pending'],0);
  const data=[];D.days.forEach(d=>{data.push({group:d.d});d.items.forEach(x=>data.push({cells:[x.time,x.t,x.st||'Done',x.v],colors:[C.text2,null,x.st==='Failed'?C.neg:x.st?C.warn:C.text3,x.st==='Failed'?C.text3:x.in?C.pos:null],strike:x.st==='Failed'}));});
  // web: the time and amount columns are wider (fixed in Figma too)
  sheet(body,[{h:'Time',w:74},{h:'Item',w:'fill'},{h:'Status',w:62},{h:'Amount',w:104,num:true}],data);
  finish(f,'Activity');}
 {const {f,body}=screen(sec,'I8 · More',X[4],Y);headPad(body,'More',[],D.user+' · '+D.ws+' · Business');
  const data=[];D.more.forEach(g=>{data.push({group:g.g});g.items.forEach(x=>data.push({cells:[x.t,x.s||'—','›'],colors:[null,x.tone==='neg'?C.neg:x.tone==='warn'?C.warn:C.text2,C.text3]}));});
  sheet(body,[{h:'Item',w:'fill'},{h:'Status',w:110},{h:'',w:36}],data);
  const sb=L.al('VERTICAL',{paddingLeft:16,paddingRight:16});add(body,sb);const b=btn('Log out',{kind:'secondary',icon:'logout',fg:C.neg,h:40});sb.appendChild(b);grow(b);
  finish(f,'More');}
}

// ================= ITERATION 9 · THRESHOLD =================
export async function i9(figma, L) {
 const {tx,add,grow,hstack,vstack,box,row,rows,screen,finish,topbar,pill,count,btn,iconBtn,letter,spacer,icon,svg,bars,D,C,S}=L;
 const sec=null;
 const BL='#3B82F6';
 function cb(on){return svg(on?'<svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg"><rect width="16" height="16" rx="4" fill="#F5D90A"/><path d="M4.5 8.2l2.3 2.3 4.7-5" stroke="#0A0A0A" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>':'<svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x=".5" y=".5" width="15" height="15" rx="3.5" stroke="'+C.borderStrong+'"/></svg>','Checkbox');}
 function hist(body,vals,sel,o){o=o||{};const c=box('Histogram',{pad:14,gap:10});add(body,c);if(o.title){const h=hstack(c,{});h.appendChild(tx(o.title,{size:12.5,color:C.text2}));spacer(h);if(o.right)h.appendChild(tx(o.right,{size:12,font:'mono',color:C.text3}));}
  const W=328,n=vals.length,gap=2,bw=Math.floor((W-(n-1)*gap)/n);const wrap=L.al('HORIZONTAL',{name:'Plot'});c.appendChild(wrap);
  const b=bars(vals,(v,i)=>i>=sel[0]&&i<=sel[1]?BL:'#2A2A2A',{h:o.h||56,w:bw,gap:gap,r:1});wrap.appendChild(b);
  const win=figma.createRectangle();wrap.appendChild(win);win.layoutPositioning='ABSOLUTE';win.x=sel[0]*(bw+gap)-3;win.y=-4;win.resize((sel[1]-sel[0]+1)*(bw+gap)+4,(o.h||56)+8);win.cornerRadius=6;win.fills=[{type:'SOLID',color:{r:0.23,g:0.51,b:0.96},opacity:0.08}];win.strokes=[S(BL)];win.strokeWeight=1.5;
  const hd=figma.createRectangle();wrap.appendChild(hd);hd.layoutPositioning='ABSOLUTE';hd.resize(4,18);hd.cornerRadius=2;hd.fills=[S('#F5D90A')];hd.x=win.x-1;hd.y=(o.h||56)/2-9;
  if(o.axis){const a=hstack(c,{});o.axis.forEach((t,i)=>{if(i)spacer(a);a.appendChild(tx(t,{size:11,font:'mono',color:C.text3}));});}return c;}
 function control(body,o){const c=L.al('HORIZONTAL',{name:'Control bar',itemSpacing:10,counterAxisAlignItems:'CENTER',paddingLeft:10,paddingRight:10,paddingTop:8,paddingBottom:8,cornerRadius:14});c.fills=[S('#141414')];L.stroke(c,C.border);add(body,c);
  // web: the slider well takes the background of the mode
  c.appendChild(pill('Live',{dot:true,tone:'pos',size:11.5}));const s=L.al('HORIZONTAL',{itemSpacing:8,counterAxisAlignItems:'CENTER',paddingLeft:10,paddingRight:10,paddingTop:6,paddingBottom:6,cornerRadius:9});s.fills=[S(C.bg)];c.appendChild(s);grow(s);
  s.appendChild(tx(o.label,{size:12,color:C.text}));const tr=L.meter(o.pct,'#F5D90A',{w:o.w||70,h:4,track:'#333333'});s.appendChild(tr);s.appendChild(tx(Math.round(o.pct*100)+'%',{size:12,font:'mono',color:C.text2}));
  if(o.cta)c.appendChild(btn(o.cta,{kind:'accent',h:30,r:8,px:10}));return c;}
 function tree(body,title,n,items,o){o=o||{};const c=box(title,{});add(body,c);const h=hstack(c,{itemSpacing:8,paddingLeft:12,paddingRight:12,paddingTop:10,paddingBottom:10});const ch=icon('chevron',14,C.text3);ch.rotation=-90;h.appendChild(ch);h.appendChild(cb(o.on));h.appendChild(tx(title,{size:14,w:'m',color:o.tc||C.text}));spacer(h);h.appendChild(tx(String(n),{size:12,font:'mono',color:C.text3}));
  const k=L.al('VERTICAL',{name:'Children',paddingLeft:22});add(c,k);const inner=L.al('VERTICAL',{name:'Rail'});add(k,inner);inner.strokes=[S(C.border)];inner.strokeLeftWeight=1;inner.strokeTopWeight=0;inner.strokeRightWeight=0;inner.strokeBottomWeight=0;inner.strokeAlign='INSIDE';
  items.forEach(it=>row(inner,Object.assign({px:10,pad:9,gap:10,ts:13.5,lead:{type:'node',node:cb(it.on)}},it)));return c;}
 {const {f,body}=screen(sec,'I9 · Home',X[0],Y);const h=hstack(body,{itemSpacing:10,paddingTop:6});h.appendChild(letter('F',['#F5D90A'],{size:30,r:8,fg:'#0A0A0A'}));h.appendChild(tx(D.ws,{w:'s'}));spacer(h);h.appendChild(iconBtn('search'));h.appendChild(iconBtn('bell'));
  const v=vstack(body,{itemSpacing:4,paddingLeft:2});v.appendChild(tx('Total balance, USDC',{size:12.5,color:C.text2}));v.appendChild(L.money(D.balance,{size:34,decColor:C.text3}));
  hist(body,[30,34,33,36,35,38,37,40,42,41,44,46,45,48,52,50,55,58,57,60,63,62,66,70,68,72,75,74,78,80],[18,29],{title:'Balance, last 30 days',right:'1.79M',axis:['Aug 1','Aug 15','Aug 30']});
  const qa=hstack(body,{itemSpacing:8});[['Send','send','accent'],['Add money','plus','tint'],['Move','move','tint']].forEach(a=>{const x=btn(a[0],{icon:a[1],kind:a[2],h:38});qa.appendChild(x);grow(x);});
  tree(body,'Accounts',2,D.accounts.map((a,i)=>({t:a.t+' '+a.n,v:a.v,m:a.p,on:i===0})),{on:true});
  tree(body,'Transactions',3,D.tx.map(x=>({t:x.t,s:x.d,v:x.v,vc:x.in?C.pos:null})),{});
  control(body,{label:'Operating share',pct:0.19});
  finish(f,'Home');}
 {const {f,body}=screen(sec,'I9 · Cards',X[1],Y);topbar(body,'Cards',['search','plus']);
  const ph=D.cards.filter(x=>x.k==='Physical'),vi=D.cards.filter(x=>x.k==='Virtual');
  tree(body,'Physical',ph.length,ph.map((x,i)=>({t:x.t,s:x.n,v:x.v,on:i===0})),{on:false});
  tree(body,'Virtual',vi.length,vi.map(x=>({t:x.t,s:x.n,v:x.v||'Suspended',vc:x.v?null:C.warn})),{});
  control(body,{label:'Spend used',pct:0.42,cta:'Freeze 1'});
  finish(f,'Cards');}
 {const {f,body}=screen(sec,'I9 · Payments',X[2],Y);topbar(body,'Payments',['search','plus']);
  const v=vstack(body,{itemSpacing:4,paddingLeft:2});v.appendChild(tx('To pay, USDC',{size:12.5,color:C.text2}));v.appendChild(L.money(D.pay.total,{size:30}));
  hist(body,[11600,1290,220,12500,3480,7900,412.6,74.9,287.89,2100,96,64].map(x=>Math.max(x,400)),[0,2],{title:'Bills by due date',right:'selected 3',axis:['Overdue','Sep 5','Sep 30'],h:50});
  const tc={Overdue:C.neg,'Due soon':C.warn};D.bills.forEach((g,gi)=>tree(body,g.g,g.items.length,g.items.map(x=>({t:x.t,s:x.s,sc:tc[g.g],v:x.v,on:gi===0})),{on:gi===0,tc:tc[g.g]}));
  control(body,{label:'Selected',pct:0.45,cta:'Pay 13,110.00'});
  finish(f,'Payments');}
 {const {f,body}=screen(sec,'I9 · Activity',X[3],Y);topbar(body,'Activity',['search','filter']);
  hist(body,[1263.53,1200,294.7,6.81,512.4,500,3150].map(v=>v+120),[3,6],{title:'Flows, Aug 24 to 27',right:'in '+D.act.in,axis:['Aug 24','Aug 27'],h:50});
  D.days.forEach(d=>tree(body,d.d,d.items.length,d.items.map(x=>({t:x.t,s:(x.st?x.st+' · ':'')+x.time,sc:x.st==='Failed'?C.neg:x.st?C.warn:null,v:x.v,vc:x.st==='Failed'?C.text3:x.in?C.pos:null,strike:x.st==='Failed'})),{}));
  control(body,{label:'Money in vs out',pct:0.52});
  finish(f,'Activity');}
 {const {f,body}=screen(sec,'I9 · More',X[4],Y);topbar(body,'More',['bell']);
  const p=box('Profile',{});add(body,p);row(p,{t:D.user,s:D.ws+' · Business',lead:{type:'letter',ch:'D',cols:['#F5D90A'],size:38,fg:'#0A0A0A'},chev:true});
  D.more.forEach(g=>tree(body,g.g,g.items.length,g.items.map(x=>({t:x.t,s:x.s,sc:x.tone==='neg'?C.neg:x.tone==='warn'?C.warn:null,chev:true,lead:{type:'node',node:icon(x.icon,16,C.text2)}})),{}));
  const lo=btn('Log out',{kind:'tint',icon:'logout',fg:C.neg});add(body,lo);
  finish(f,'More');}
}

// ================= ITERATION 10 · SIDEBAR LISTS =================
export async function i10(figma, L) {
 const {tx,add,grow,hstack,vstack,box,row,screen,finish,topbar,pill,count,btn,iconBtn,seg,letter,spacer,icon,D,C,S}=L;
 const sec=null;
 function navrow(p,o){const r=L.al('HORIZONTAL',{name:'Nav: '+o.t,itemSpacing:10,counterAxisAlignItems:'CENTER',paddingLeft:10,paddingRight:10,paddingTop:9,paddingBottom:9,cornerRadius:9});add(p,r);if(o.active)r.fills=[S(C.sunken)];
  if(o.icon)r.appendChild(icon(o.icon,17,o.ic||C.text2));else if(o.node)r.appendChild(o.node);const t=tx(o.t,{size:14.5,w:o.active?'m':'r',color:o.tc||C.text});r.appendChild(t);grow(t);t.textTruncation='ENDING';t.maxLines=1;
  if(o.s)r.appendChild(tx(o.s,{size:12.5,color:o.sc||C.text3}));if(o.v)r.appendChild(tx(o.v,{size:14,font:'mono',color:o.vc||C.text2,strike:o.strike}));if(o.n!=null)r.appendChild(count(o.n));if(o.chev)r.appendChild(icon('chevron',14,C.text3));return r;}
 function label(p,t,o){o=o||{};const h=hstack(p,{paddingLeft:10,paddingRight:10,paddingTop:6});h.appendChild(tx(t,{size:12,w:'m',color:C.text3}));if(o.chev){const c=icon('chevron',12,C.text3);c.rotation=-90;h.appendChild(c);}spacer(h);if(o.right)h.appendChild(o.right);return h;}
 function sect(p){const v=vstack(p,{itemSpacing:1});return v;}
 function rail(p){const k=L.al('VERTICAL',{name:'Children',paddingLeft:18});add(p,k);const inner=L.al('VERTICAL',{name:'Rail',itemSpacing:1,paddingLeft:6});add(k,inner);inner.strokes=[S(C.border)];inner.strokeLeftWeight=1;inner.strokeTopWeight=0;inner.strokeRightWeight=0;inner.strokeBottomWeight=0;inner.strokeAlign='INSIDE';return inner;}
 function switcher(p,right){const h=hstack(p,{itemSpacing:8,paddingTop:6});const ws=L.al('HORIZONTAL',{itemSpacing:8,counterAxisAlignItems:'CENTER'});ws.appendChild(letter('F',['#1A1A1C'],{size:24,r:6}));ws.appendChild(tx(D.ws,{size:15,w:'s'}));const ud=L.svg('<svg width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M3.5 4.5 6 2l2.5 2.5M3.5 7.5 6 10l2.5-2.5" stroke="'+C.text3+'" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>','Updown');ws.appendChild(ud);h.appendChild(ws);spacer(h);(right||[]).forEach(r=>h.appendChild(iconBtn(r)));}
 function ptabs(p,list,sel){const s=seg(list,sel,{r:10});add(p,s);}
 {const {f,body}=screen(sec,'I10 · Home',X[0],Y);switcher(body,['search','bell']);ptabs(body,['Overview','Analytics'],0);
  const v=vstack(body,{itemSpacing:2,paddingLeft:10});v.appendChild(tx('Total balance',{size:12.5,color:C.text3}));v.appendChild(L.money(D.balance+' USDC',{size:30}));
  const s1=sect(body);label(s1,'Quick actions');navrow(s1,{t:'Send',icon:'send',active:true});navrow(s1,{t:'Add money',icon:'plus'});navrow(s1,{t:'Move between accounts',icon:'move'});
  const s2=sect(body);label(s2,'Accounts',{chev:true,right:count(2)});const r2=rail(s2);D.accounts.forEach(a=>navrow(r2,{t:a.t,s:a.n,v:a.v}));
  const s3=sect(body);label(s3,'Recent',{chev:true,right:tx('See all',{size:12.5,color:C.text2})});const r3=rail(s3);D.tx.forEach(x=>navrow(r3,{t:x.t,s:x.d,v:x.v,vc:x.in?C.pos:null}));
  finish(f,'Home');}
 {const {f,body}=screen(sec,'I10 · Cards',X[1],Y);switcher(body,['search','plus']);ptabs(body,['Cards','Limits'],0);
  const ph=D.cards.filter(x=>x.k==='Physical'),vi=D.cards.filter(x=>x.k==='Virtual');
  [['Physical',ph],['Virtual',vi]].forEach(([n,list])=>{const s=sect(body);label(s,n,{chev:true,right:count(list.length)});const r=rail(s);list.forEach((x,i)=>navrow(r,{t:x.t,node:L.thumb(x.c,{box:20,w:20,h:13,r:2}),v:x.v||'Suspended',vc:x.v?null:C.warn,active:x.t==='Main card'}));});
  const s=sect(body);label(s,'Manage');navrow(s,{t:'Freeze a card',icon:'snow'});navrow(s,{t:'Spend limits',icon:'sliders'});navrow(s,{t:'Order a card',icon:'plus'});
  finish(f,'Cards');}
 {const {f,body}=screen(sec,'I10 · Payments',X[2],Y);switcher(body,['search','plus']);ptabs(body,['Inbox','To pay','Scheduled','Paid'],1);
  const v=vstack(body,{itemSpacing:2,paddingLeft:10});v.appendChild(tx('To pay',{size:12.5,color:C.text3}));v.appendChild(L.money(D.pay.total+' USDC',{size:28}));v.appendChild(tx('Overdue '+D.pay.overdue+' · '+D.pay.oldest,{size:12.5,color:C.neg}));
  D.bills.forEach(g=>{const s=sect(body);label(s,g.g,{chev:true,right:count(g.items.length)});const r=rail(s);g.items.forEach((x,i)=>navrow(r,{t:x.t,v:x.v,active:g.g==='Overdue'&&i===0}));});
  finish(f,'Payments');}
 {const {f,body}=screen(sec,'I10 · Activity',X[3],Y);switcher(body,['search','filter']);ptabs(body,['All','In','Out'],0);
  const s0=sect(body);label(s0,'August 2026');navrow(s0,{t:'Money in',icon:'arrow-in',ic:C.pos,v:D.act.in,vc:C.pos});navrow(s0,{t:'Money out',icon:'arrow-out',v:D.act.out});
  D.days.forEach(d=>{const s=sect(body);label(s,d.d,{chev:true,right:count(d.items.length)});const r=rail(s);d.items.forEach(x=>navrow(r,{t:x.t,s:x.st||x.time,sc:x.st==='Failed'?C.neg:x.st?C.warn:null,v:x.v,vc:x.st==='Failed'?C.text3:x.in?C.pos:null,strike:x.st==='Failed'}));});
  finish(f,'Activity');}
 {const {f,body}=screen(sec,'I10 · More',X[4],Y);switcher(body,['bell']);
  const p=hstack(body,{itemSpacing:10,paddingLeft:10,paddingRight:10,paddingTop:10,paddingBottom:10,cornerRadius:12});p.fills=[S(C.surface)];L.stroke(p,C.border);p.effects=L.sh('xs');p.appendChild(letter('D',['#F4C79B','#E07A5F'],{size:34}));const t=L.al('VERTICAL',{});p.appendChild(t);grow(t);t.appendChild(tx(D.user,{w:'m'}));t.appendChild(tx('Business · '+D.ws,{size:12.5,color:C.text2}));p.appendChild(icon('chevron',14,C.text3));
  D.more.forEach(g=>{const s=sect(body);label(s,g.g);g.items.forEach((x,i)=>navrow(s,{t:x.t,icon:x.icon,n:x.n,active:g.g==='Business'&&i===0}));});
  const s=sect(body);navrow(s,{t:'Log out',icon:'logout',ic:C.neg,tc:C.neg});
  finish(f,'More');}
}

// ================= ITERATION 11 · TECHNICAL =================
export async function i11(figma, L) {
 const {tx,add,grow,hstack,vstack,box,screen,finish,topbar,pill,btn,iconBtn,letter,spacer,icon,thumb,D,C,S}=L;
 const sec=null;
 function note(p,k,v,vc){const h=hstack(p,{itemSpacing:6});const a=L.al('HORIZONTAL',{paddingLeft:6,paddingRight:6,paddingTop:2,paddingBottom:2,cornerRadius:4});a.fills=[S('#111113')];a.appendChild(tx(k,{font:'mono',size:11,color:'#FFFFFF'}));h.appendChild(a);
  if(v!=null){const b=L.al('HORIZONTAL',{paddingLeft:6,paddingRight:6,paddingTop:2,paddingBottom:2,cornerRadius:4});b.fills=[S(vc?vc[1]:C.accentBg)];b.appendChild(tx(String(v),{font:'mono',size:11,color:vc?vc[0]:C.accent}));h.appendChild(b);}return h;}
 function field(p,o){const r=L.al('HORIZONTAL',{name:'Field: '+o.t,itemSpacing:9,counterAxisAlignItems:'CENTER',paddingLeft:11,paddingRight:6,cornerRadius:9});r.fills=[S(o.white?C.surface:C.sunken)];if(o.white)L.stroke(r,C.border);add(p,r);r.resize(358,o.h||42);r.counterAxisSizingMode='FIXED';grow(r);
  if(o.lead)r.appendChild(o.lead);else if(o.icon)r.appendChild(icon(o.icon,16,o.ic||C.text2));
  const t=L.al('VERTICAL',{});r.appendChild(t);grow(t);const t1=tx(o.t,{size:14,color:o.tc||C.text,strike:o.st});t.appendChild(t1);grow(t1);t1.textTruncation='ENDING';t1.maxLines=1;if(o.s){const t2=tx(o.s,{size:11.5,color:o.sc||C.text3});t.appendChild(t2);grow(t2);t2.textTruncation='ENDING';t2.maxLines=1;}
  if(o.v)r.appendChild(tx(o.v,{font:'mono',size:13,color:o.vc||C.text,strike:o.strike}));if(o.hint)r.appendChild(tx(o.hint,{font:'mono',size:11,color:C.text3}));
  // web: the Edit button takes the surface of the mode
  if(o.edit){const e=L.al('HORIZONTAL',{itemSpacing:4,counterAxisAlignItems:'CENTER',paddingLeft:8,paddingRight:8,paddingTop:5,paddingBottom:5,cornerRadius:7});e.fills=[S(C.surface)];L.stroke(e,C.border);e.effects=L.sh('xs');e.appendChild(tx(o.edit,{size:12,w:'m'}));e.appendChild(icon(o.ei||'pencil',12,C.text));r.appendChild(e);}
  else r.appendChild(L.al('HORIZONTAL',{paddingLeft:2}));return r;}
 function blk(body,k,v,vc){const g=vstack(body,{itemSpacing:8});note(g,k,v,vc);return g;}
 const NEG=[C.neg,C.negBg],WARN=[C.warn,C.warnBg],POS=[C.pos,C.posBg];
 {const {f,body}=screen(sec,'I11 · Home',X[0],Y);const h=hstack(body,{itemSpacing:8,paddingTop:6});h.appendChild(letter('F',['#111113'],{size:28,r:7}));h.appendChild(tx(D.ws,{w:'s',size:15}));spacer(h);h.appendChild(iconBtn('search'));h.appendChild(iconBtn('bell'));
  const b=blk(body,'balance','usdc');b.appendChild(L.money(D.balance,{size:34}));
  const a=blk(body,'actions',3);const qa=hstack(a,{itemSpacing:6});[['Send','send'],['Add money','plus'],['Move','move']].forEach((k,i)=>{const x=btn(k[0],{icon:k[1],kind:i?'secondary':'primary',h:36,r:8});qa.appendChild(x);grow(x);});
  const ac=blk(body,'accounts',2);D.accounts.forEach((x,i)=>field(ac,{t:x.t+' '+x.n,icon:i?'lock':'wallet',v:x.v,hint:x.p}));
  const r=blk(body,'recent',3);D.tx.forEach(x=>field(r,{t:x.t,s:x.s+' · '+x.d,icon:x.icon,ic:x.in?C.pos:C.text2,v:x.v,vc:x.in?C.pos:null,h:48}));
  finish(f,'Home');}
 {const {f,body}=screen(sec,'I11 · Cards',X[1],Y);topbar(body,'Cards',['search','plus']);
  L.search(body,'Search cards',{kbd:'⌘K',bg:C.sunken,noBorder:true,flat:true,r:9});
  const ph=D.cards.filter(x=>x.k==='Physical'),vi=D.cards.filter(x=>x.k==='Virtual');
  [['physical',ph],['virtual',vi]].forEach(([k,list])=>{const g=blk(body,k,list.length);list.forEach(x=>field(g,{t:x.t,lead:thumb(x.c,{box:22,w:22,h:14,r:2}),v:x.v||'—',hint:x.n.replace('••',''),edit:x.v?null:'Review',ei:'alert',tc:x.v?null:C.warn}));});
  const m=blk(body,'manage',null);const qa=hstack(m,{itemSpacing:6});[['Freeze','snow'],['Limits','sliders'],['Details','eye']].forEach(k=>{const x=btn(k[0],{icon:k[1],kind:'secondary',h:34,r:8});qa.appendChild(x);grow(x);});
  finish(f,'Cards');}
 {const {f,body}=screen(sec,'I11 · Payments',X[2],Y);topbar(body,'Payments',['upload','plus']);
  const t=blk(body,'to_pay','usdc');t.appendChild(L.money(D.pay.total,{size:30}));
  const ov=hstack(t,{itemSpacing:6});ov.appendChild(pill('overdue '+D.pay.overdue,{mono:true,tone:'neg',r:4,size:11}));ov.appendChild(pill('week '+D.pay.week,{mono:true,tone:'mute',r:4,size:11}));
  const tone={Overdue:NEG,'Due soon':WARN};
  D.bills.forEach(g=>{const b=blk(body,g.g.toLowerCase().replace(' ','_'),g.items.length,tone[g.g]);g.items.forEach((x,i)=>field(b,{t:x.t,s:x.s,sc:tone[g.g]?tone[g.g][0]:null,icon:x.icon,v:x.v,h:48,edit:g.g==='Overdue'?'Pay':g.g==='Drafts'?'Edit':null,ei:g.g==='Overdue'?'send':'pencil'}));});
  finish(f,'Payments');}
 {const {f,body}=screen(sec,'I11 · Activity',X[3],Y);topbar(body,'Activity',['search','filter']);
  const s=blk(body,'aug_2026',null);const h=hstack(s,{itemSpacing:6});h.appendChild(pill('in '+D.act.in,{mono:true,tone:'pos',r:4,size:11.5}));h.appendChild(pill('out '+D.act.out,{mono:true,tone:'mute',r:4,size:11.5}));
  D.days.forEach(d=>{const b=blk(body,d.d.replace(', 2026','').toLowerCase().replace(' ','_'),d.items.length);d.items.forEach(x=>field(b,{t:x.t,s:(x.st?x.st+' · ':'')+x.s,sc:x.st==='Failed'?C.neg:x.st?C.warn:null,icon:x.icon,ic:x.in?C.pos:x.st==='Failed'?C.neg:C.text2,v:x.v,vc:x.st==='Failed'?C.text3:x.in?C.pos:null,strike:x.st==='Failed',hint:x.time.replace('am','a').replace('pm','p'),h:48}));});
  finish(f,'Activity');}
 {const {f,body}=screen(sec,'I11 · More',X[4],Y);topbar(body,'More',['bell']);
  const p=blk(body,'profile','business');field(p,{t:D.user,s:D.ws,lead:letter('D',['#8B5CF6'],{size:28,r:7}),h:52,white:true,edit:'Edit'});
  D.more.forEach(g=>{const b=blk(body,g.g.toLowerCase(),g.items.length);g.items.forEach(x=>field(b,{t:x.t,icon:x.icon,hint:x.s?x.s.toLowerCase().replace(' ','_'):null,edit:null}));});
  const lo=btn('Log out',{kind:'secondary',icon:'logout',fg:C.neg,r:8});add(body,lo);
  finish(f,'More');}
}

// ================= ITERATION 12 · RUNBOOK =================
export async function i12(figma, L) {
 const {tx,add,grow,hstack,vstack,box,screen,finish,topbar,pill,count,btn,iconBtn,letter,spacer,icon,statusIcon,thumb,D,C,S}=L;
 const sec=null;
 function node(kind,o){o=o||{};if(kind==='num'){const n=L.al('HORIZONTAL',{primaryAxisAlignItems:'CENTER',counterAxisAlignItems:'CENTER',cornerRadius:12});n.fills=[S(C.surface)];L.stroke(n,o.c||C.borderStrong,1.5);n.appendChild(tx(String(o.n),{size:11.5,w:'s',color:o.c||C.text2}));n.resize(24,24);n.primaryAxisSizingMode='FIXED';n.counterAxisSizingMode='FIXED';return n;}
  if(kind==='dot'){const w=L.al('HORIZONTAL',{primaryAxisAlignItems:'CENTER',counterAxisAlignItems:'CENTER'});const d=figma.createEllipse();d.resize(9,9);d.fills=[S(o.c||C.text3)];d.strokes=[S(C.surface)];d.strokeWeight=3;d.strokeAlign='OUTSIDE';w.appendChild(d);w.resize(24,24);w.primaryAxisSizingMode='FIXED';w.counterAxisSizingMode='FIXED';return w;}
  const w=L.al('HORIZONTAL',{primaryAxisAlignItems:'CENTER',counterAxisAlignItems:'CENTER'});w.fills=[S(C.surface)];w.appendChild(statusIcon(kind,o.c,20));w.resize(24,24);w.primaryAxisSizingMode='FIXED';w.counterAxisSizingMode='FIXED';return w;}
 function timeline(p){const v=L.al('VERTICAL',{name:'Timeline'});add(p,v);return v;}
 // web: the line fills the rail (as fixed in Figma)
 function step(tl,n,last,fill){const r=L.al('HORIZONTAL',{name:'Step',itemSpacing:12});add(tl,r);r.counterAxisAlignItems='MIN';
  const left=L.al('VERTICAL',{name:'Rail',counterAxisAlignItems:'CENTER'});r.appendChild(left);left.layoutSizingVertical='FILL';left.appendChild(n);
  if(!last){const ln=figma.createRectangle();ln.resize(1.5,10);ln.fills=[S(C.border)];left.appendChild(ln);ln.layoutSizingVertical='FILL';}
  const c=L.al('VERTICAL',{name:'Body',itemSpacing:6,paddingBottom:last?0:18,paddingTop:2});r.appendChild(c);grow(c);fill(c);return r;}
 function stepCard(c,o){c.appendChild(tx(o.t,{size:15,w:'s',color:o.tc||C.text}));if(o.s){const s=tx(o.s,{size:13,color:o.sc||C.text2});c.appendChild(s);grow(s);s.textAutoResize='HEIGHT';}
  if(o.items){const b=box('Items',{});add(c,b);o.items.forEach((x,i)=>{if(i)L.divider(b,12);L.row(b,Object.assign({pad:9,px:12,ts:14},x));});}
  if(o.cta){const h=hstack(c,{itemSpacing:6,paddingTop:2});o.cta.forEach((k,i)=>h.appendChild(btn(k[0],{kind:i?'secondary':'primary',h:32,icon:k[1],r:9})));}}
 {const {f,body}=screen(sec,'I12 · Home',X[0],Y);const h=hstack(body,{itemSpacing:10,paddingTop:6});h.appendChild(letter('F',['#171717'],{size:32,r:9}));const tt=L.al('VERTICAL',{});h.appendChild(tt);tt.appendChild(tx(D.ws,{w:'s'}));tt.appendChild(tx('Total '+D.balance+' USDC',{size:12,color:C.text2}));spacer(h);h.appendChild(iconBtn('bell'));
  const qa=hstack(body,{itemSpacing:8});[['Send','send','primary'],['Add money','plus','secondary'],['Move','move','secondary']].forEach(a=>{const x=btn(a[0],{icon:a[1],kind:a[2],h:38});qa.appendChild(x);grow(x);});
  const hh=hstack(body,{});hh.appendChild(tx('This week',{size:17,w:'s'}));hh.appendChild(count('0/3'));spacer(hh);
  const tl=timeline(body);
  step(tl,node('alert',{c:C.neg}),false,c=>stepCard(c,{t:'Pay 3 overdue bills',s:'13,110.00 USDC. '+D.pay.oldest+'.',sc:C.neg,cta:[['Pay now','send'],['View',null]]}));
  step(tl,node('num',{n:2}),false,c=>stepCard(c,{t:'Review 4 tasks',s:'Approvals and reviews waiting for you.',cta:[['Review',null]]}));
  step(tl,node('num',{n:3}),true,c=>stepCard(c,{t:'Follow up 3 overdue invoices',s:'Send a reminder to each customer.'}));
  const hh2=hstack(body,{});hh2.appendChild(tx('Recent',{size:17,w:'s'}));spacer(hh2);hh2.appendChild(tx('See all',{size:13,w:'m',color:C.text2}));
  const t2=timeline(body);D.tx.forEach((x,i)=>step(t2,node('dot',{c:x.in?C.pos:C.text3}),i===D.tx.length-1,c=>{const r=hstack(c,{});const a=L.al('VERTICAL',{});r.appendChild(a);grow(a);a.appendChild(tx(x.t,{size:14.5,w:'m'}));a.appendChild(tx(x.s+' · '+x.d,{size:12.5,color:C.text2}));r.appendChild(tx(x.v,{size:14.5,w:'m',color:x.in?C.pos:C.text}));}));
  finish(f,'Home');}
 {const {f,body}=screen(sec,'I12 · Cards',X[1],Y);topbar(body,'Cards',['search','plus']);
  const tl=timeline(body);const ph=D.cards.filter(x=>x.k==='Physical'),vi=D.cards.filter(x=>x.k==='Virtual');
  step(tl,node('done',{c:C.pos}),false,c=>stepCard(c,{t:'Physical · 2 active',items:ph.map(x=>({t:x.t,s:x.n,v:x.v,m:'USDC',lead:{type:'thumb',cols:x.c,box:28,w:26,h:17,r:3}}))}));
  step(tl,node('pending',{c:C.warn}),false,c=>stepCard(c,{t:'Virtual · 1 needs review',s:'Travel expenses ••8628 is suspended.',sc:C.warn,items:vi.map(x=>({t:x.t,s:x.n,v:x.v||'Suspended',vc:x.v?null:C.warn,m:x.v?'USDC':null,lead:{type:'thumb',cols:x.c,box:28,w:26,h:17,r:3}})),cta:[['Review card',null]]}));
  step(tl,node('num',{n:3}),true,c=>stepCard(c,{t:'Add a card',s:'Virtual cards are ready right away.',cta:[['New card','plus']]}));
  finish(f,'Cards');}
 {const {f,body}=screen(sec,'I12 · Payments',X[2],Y);topbar(body,'Payments',['search','plus']);
  const v=vstack(body,{itemSpacing:2});v.appendChild(tx('To pay, USDC',{size:12.5,color:C.text2}));v.appendChild(L.money(D.pay.total,{size:30}));
  const tl=timeline(body);const all=[['alert',C.neg,'Overdue',D.bills[0].items,C.neg],['pending',C.warn,'Due by Sep 5',D.bills[1].items,C.warn],['num',null,'Sep 8 to Sep 10',D.bills[2].items],['checkdash',C.pos,'Auto-pay, Sep 12 to 30',D.bills[3].items],['scheduled',C.text3,'Drafts',D.bills[4].items]];
  all.forEach((k,i)=>step(tl,k[0]==='num'?node('num',{n:3}):node(k[0],{c:k[1]}),i===all.length-1,c=>stepCard(c,{t:k[2],tc:k[4],items:k[3].map(x=>({t:x.t,s:x.s,v:x.v,sc:k[4]})),cta:i===0?[['Pay 3 bills','send']]:null})));
  finish(f,'Payments');}
 {const {f,body}=screen(sec,'I12 · Activity',X[3],Y);topbar(body,'Activity',['search','filter']);
  const h=hstack(body,{itemSpacing:8});h.appendChild(pill('In '+D.act.in,{tone:'pos'}));h.appendChild(pill('Out '+D.act.out,{tone:'mute'}));
  const tl=timeline(body);const ev=[];D.days.forEach(d=>d.items.forEach(x=>ev.push(Object.assign({d:d.d},x))));
  ev.forEach((x,i)=>step(tl,x.st==='Failed'?node('failed',{c:C.neg}):x.st?node('pending',{c:C.warn}):node('dot',{c:x.in?C.pos:C.text3}),i===ev.length-1,c=>{const r=hstack(c,{});const a=L.al('VERTICAL',{});r.appendChild(a);grow(a);a.appendChild(tx(x.d.replace(', 2026','')+' · '+x.time,{size:11.5,color:C.text3}));a.appendChild(tx(x.t,{size:14.5,w:'m'}));a.appendChild(tx((x.st?x.st+' · ':'')+x.s,{size:12.5,color:x.st==='Failed'?C.neg:x.st?C.warn:C.text2}));r.appendChild(tx(x.v,{size:14.5,w:'m',color:x.st==='Failed'?C.text3:x.in?C.pos:C.text,strike:x.st==='Failed'}));}));
  finish(f,'Activity');}
 {const {f,body}=screen(sec,'I12 · More',X[4],Y);topbar(body,'More',['bell']);
  const p=box('Profile',{});add(body,p);L.row(p,{t:D.user,s:D.ws+' · Business',lead:{type:'letter',ch:'D',cols:['#F4C79B','#E07A5F'],size:40},chev:true});
  const tl=timeline(body);D.more.forEach((g,i)=>step(tl,node('num',{n:i+1}),i===D.more.length-1,c=>stepCard(c,{t:g.g,items:g.items.map(x=>({t:x.t,s:x.s,sc:x.tone==='neg'?C.neg:x.tone==='warn'?C.warn:null,lead:{type:'icon',icon:x.icon,size:30},chev:true}))})));
  const lo=btn('Log out',{kind:'secondary',icon:'logout',fg:C.neg});add(body,lo);
  finish(f,'More');}
}

// ================= ITERATION 13 · EDITORIAL =================
export async function i13(figma, L) {
 const {tx,add,grow,hstack,vstack,box,row,rows,screen,finish,topbar,pill,btn,iconBtn,letter,spacer,icon,thumb,divider,D,C,S}=L;
 const sec=null;
 const h2=(p,t,r)=>{const h=hstack(p,{counterAxisAlignItems:'BASELINE'});h.appendChild(tx(t,{font:'disp',size:24,color:C.text}));spacer(h);if(r)h.appendChild(tx(r,{size:13,color:C.text2}));return h;};
 const list=(p,items)=>{const v=vstack(p,{itemSpacing:0});divider(v,0);items.forEach(it=>{row(v,Object.assign({lead:null},it));divider(v,0);});return v;};
 const sentence=(p,parts)=>{const t=tx(parts.map(x=>x[0]).join(''),{font:'disp',size:30,color:C.text,lh:34});let i=0;parts.forEach(x=>{if(x[1])t.setRangeFills(i,i+x[0].length,[S(x[1])]);i+=x[0].length;});add(p,t);t.textAutoResize='HEIGHT';return t;};
 const links=(p,ls)=>{const h=hstack(p,{itemSpacing:8});ls.forEach((l,i)=>{const b=btn(l[0],{kind:i?'secondary':'primary',icon:l[1],h:36,px:14});h.appendChild(b);});return h;};
 {const {f,body}=screen(sec,'I13 · Home',X[0],Y);const h=hstack(body,{paddingTop:6});h.appendChild(tx(D.ws,{size:13,w:'m',color:C.text2}));spacer(h);h.appendChild(iconBtn('bell'));
  const gm=tx('Good morning, Dawid.',{font:'disp',size:40,lh:42});add(body,gm);gm.textAutoResize='HEIGHT';
  const b=vstack(body,{itemSpacing:2});b.appendChild(tx('Total balance, USDC',{size:12.5,color:C.text2}));b.appendChild(L.money(D.balance,{size:52,font:'disp',ls:-1,decColor:C.text3}));
  const two=hstack(body,{itemSpacing:0,counterAxisAlignItems:'MIN'});D.accounts.forEach((a,i)=>{const c=L.al('VERTICAL',{itemSpacing:2,paddingLeft:i?16:0,paddingRight:i?0:16});two.appendChild(c);grow(c);if(i){c.strokes=[S(C.border)];c.strokeLeftWeight=1;c.strokeTopWeight=0;c.strokeRightWeight=0;c.strokeBottomWeight=0;}
   c.appendChild(tx(a.t+' '+a.n,{size:12.5,color:C.text2}));c.appendChild(tx(a.v,{font:'disp',size:24}));c.appendChild(tx(a.p+' of total',{size:12,color:C.text3}));});
  links(body,[['Send','send'],['Add money','plus'],['Move','move']]);
  const g=vstack(body,{itemSpacing:10});h2(g,'Transactions','See all');list(g,D.tx.map(x=>({t:x.t,s:x.s+', '+x.d.toLowerCase().replace('oct','Oct'),v:x.v,vc:x.in?C.pos:null})));
  finish(f,'Home');}
 {const {f,body}=screen(sec,'I13 · Cards',X[1],Y);topbar(body,'Cards',['plus']);
  sentence(body,[['Seven cards, ',null],['6,824.00',null],[' USDC left to spend. ',null],['One is suspended.',C.warn]]);
  const hero=thumb(D.cards[0].c,{w:350,h:200,r:14,box:350});hero.resize(350,200);add(body,hero);
  const g=vstack(body,{itemSpacing:10});h2(g,'All cards','7');list(g,D.cards.map(x=>({t:x.t,s:x.k+', '+x.n,v:x.v||'Suspended',vc:x.v?null:C.warn,lead:{type:'thumb',cols:x.c,box:28,w:26,h:17,r:3}})));
  finish(f,'Cards');}
 {const {f,body}=screen(sec,'I13 · Payments',X[2],Y);topbar(body,'Payments',['plus']);
  sentence(body,[['You have ',null],['29,090.00',null],[' USDC to pay. ',null],['13,110.00 of it is overdue.',C.neg]]);
  links(body,[['Pay overdue','send'],['Upload bill','upload']]);
  const col={Overdue:C.neg,'Due soon':C.warn};D.bills.forEach(gr=>{const g=vstack(body,{itemSpacing:10});h2(g,gr.g,String(gr.items.length));list(g,gr.items.map(x=>({t:x.t,s:x.s,sc:col[gr.g],v:x.v})));});
  finish(f,'Payments');}
 {const {f,body}=screen(sec,'I13 · Activity',X[3],Y);topbar(body,'Activity',['search']);
  sentence(body,[['In August, ',null],['4,206.80',C.pos],[' came in and ',null],['3,845.12',null],[' went out.',null]]);
  D.days.forEach(d=>{const g=vstack(body,{itemSpacing:10});h2(g,d.d.replace(', 2026',''),d.items.length+(d.items.length>1?' items':' item'));list(g,d.items.map(x=>({t:x.t,s:(x.st?x.st+', ':'')+x.s.toLowerCase()+', '+x.time,sc:x.st==='Failed'?C.neg:x.st?C.warn:null,v:x.v,vc:x.st==='Failed'?C.text3:x.in?C.pos:null,strike:x.st==='Failed'})));});
  finish(f,'Activity');}
 {const {f,body}=screen(sec,'I13 · More',X[4],Y);topbar(body,'Dawid',['bell']);
  body.appendChild(tx('Firefly LLC, business account.',{size:14.5,color:C.text2}));
  D.more.forEach(gr=>{const g=vstack(body,{itemSpacing:10});h2(g,gr.g,null);list(g,gr.items.map(x=>({t:x.t,s:x.s,sc:x.tone==='neg'?C.neg:x.tone==='warn'?C.warn:null,chev:true})));});
  const lo=btn('Log out',{kind:'secondary',fg:C.neg,h:40});add(body,lo);
  finish(f,'More');}
}

// ================= ITERATION 14 · SEARCH FIRST =================
export async function i14(figma, L) {
 const {tx,add,grow,hstack,vstack,box,row,rows,screen,finish,topbar,pill,count,btn,iconBtn,letter,spacer,icon,divider,thumb,svg,D,C,S}=L;
 const sec=null;
 function panel(body,o){const p=box('Search panel',{});add(body,p);const s=L.al('HORIZONTAL',{itemSpacing:8,counterAxisAlignItems:'CENTER',paddingLeft:12,paddingRight:8,paddingTop:10,paddingBottom:10});add(p,s);
  s.appendChild(icon('search',16,C.text3));const t=tx(o.q||o.ph,{size:14.5,color:o.q?C.text:C.text3});s.appendChild(t);grow(t);
  if(o.q){const x=L.al('HORIZONTAL',{primaryAxisAlignItems:'CENTER',counterAxisAlignItems:'CENTER',cornerRadius:9});x.fills=[S(C.sunken)];x.appendChild(icon('x',12,C.text2));x.resize(18,18);x.primaryAxisSizingMode='FIXED';x.counterAxisSizingMode='FIXED';s.appendChild(x);}
  else s.appendChild(L.kbd('/'));const mic=svg('<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="'+C.text2+'" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M19 10v1a7 7 0 0 1-14 0v-1"/><path d="M12 18v4"/></svg>','Mic');s.appendChild(mic);
  divider(p,0);return p;}
 function sub(p,t,right){const h=hstack(p,{paddingLeft:12,paddingRight:12,paddingTop:8,paddingBottom:2});h.appendChild(tx(t,{size:12,w:'m',color:C.text3}));spacer(h);if(right)h.appendChild(right);}
 function res(p,o){const r=row(p,Object.assign({pad:8,px:12,ts:14},o));if(o.hl){const t=r.findOne(n=>n.name==='Title');const i=o.t.toLowerCase().indexOf(o.hl.toLowerCase());if(i>=0){t.setRangeFontName(i,i+o.hl.length,{family:'Inter',style:'Semi Bold'});t.setRangeFills(0,o.t.length,[S(C.text2)]);t.setRangeFills(i,i+o.hl.length,[S(C.text)]);}}return r;}
 function foot(p,t){divider(p,0);const h=hstack(p,{paddingLeft:12,paddingRight:12,paddingTop:10,paddingBottom:10});h.appendChild(tx(t,{size:13,color:C.text2}));spacer(h);h.appendChild(icon('arrow-out',14,C.text3));}
 const cnt=n=>count(n);
 const tl=(i,tone)=>({type:'icon',icon:i,tone:tone,size:26,style:'mono'});
 {const {f,body}=screen(sec,'I14 · Home',X[0],Y);const h=hstack(body,{itemSpacing:10,paddingTop:6});h.appendChild(letter('F',['#141414'],{size:28,r:8}));const tt=L.al('VERTICAL',{});h.appendChild(tt);tt.appendChild(tx(D.ws,{w:'s'}));tt.appendChild(tx(D.balance+' USDC',{size:12,color:C.text2,font:'mono'}));spacer(h);h.appendChild(iconBtn('bell'));
  const p=panel(body,{ph:'Search or ask anything…'});sub(p,'Suggested');const ch=hstack(p,{itemSpacing:6,paddingLeft:12,paddingRight:12,paddingTop:4,paddingBottom:8});ch.layoutWrap='WRAP';ch.counterAxisSpacing=6;
  ['Pay overdue bills','Move to Reserve','Card spend in August'].forEach(s=>ch.appendChild(pill(s,{tone:'mute',border:true,size:12})));
  sub(p,'Recently used');D.accounts.forEach((a,i)=>res(p,{t:a.t,lead:tl(i?'lock':'wallet'),trail:cnt(a.n.replace('••','')),tag:null}));res(p,{t:'Deli 77',lead:tl('food'),trail:cnt('63.53')});res(p,{t:'Office Stop Co.',lead:tl('bag'),trail:cnt('287.89')});
  foot(p,'View all activity');
  const qa=hstack(body,{itemSpacing:8});[['Send','send','primary'],['Add money','plus','secondary'],['Move','move','secondary']].forEach(a=>{const x=btn(a[0],{icon:a[1],kind:a[2],h:38});qa.appendChild(x);grow(x);});
  finish(f,'Home');}
 {const {f,body}=screen(sec,'I14 · Cards',X[1],Y);topbar(body,'Cards',['plus']);
  const p=panel(body,{q:'spe'});sub(p,'2 results');res(p,{t:'Ads spend',hl:'spe',s:'Virtual ••3054',lead:{type:'thumb',cols:D.cards[2].c,box:26,w:24,h:16,r:3},trail:cnt('1,500.00')});res(p,{t:'Spare card',hl:'Spa',s:'Physical ••3745',lead:{type:'thumb',cols:D.cards[4].c,box:26,w:24,h:16,r:3},trail:cnt('837.00')});foot(p,'View all cards');
  const b=box('All cards',{style:'flat'});add(body,b);sub(b,'All cards',cnt(7));D.cards.forEach(x=>res(b,{t:x.t,s:x.k+' '+x.n,v:x.v||'Suspended',vc:x.v?null:C.warn,lead:{type:'thumb',cols:x.c,box:26,w:24,h:16,r:3}}));
  finish(f,'Cards');}
 {const {f,body}=screen(sec,'I14 · Payments',X[2],Y);topbar(body,'Payments',['plus']);
  const lp=box('Voice',{pad:16,gap:12});add(body,lp);lp.counterAxisAlignItems='CENTER';
  const wv=L.bars([4,8,12,18,10,22,14,26,16,20,12,24,10,16,8,12,6,10,4],()=>C.accent,{h:28,w:3,gap:3,r:1.5});lp.appendChild(wv);
  const q=tx('“Pay everything that is overdue”',{size:16,w:'m',align:'CENTER'});lp.appendChild(q);
  const lpill=pill('Listening',{dot:true,tone:'accent',size:12});lp.appendChild(lpill);
  const r=box('Result',{style:'flat'});add(lp,r);res(r,{t:'3 overdue bills',s:'Tax Bureau Inc, Nano Tech LLC, Debug LLC',v:'13,110.00',m:'USDC',lead:tl('alert','neg')});
  const cta=btn('Review and pay',{h:40});add(lp,cta);
  const b=box('To pay',{style:'flat'});add(body,b);D.bills.forEach((g,gi)=>{sub(b,g.g,cnt(g.items.length));g.items.forEach(x=>res(b,{t:x.t,s:x.s,sc:g.g==='Overdue'?C.neg:g.g==='Due soon'?C.warn:null,v:x.v,lead:tl(x.icon)}));});
  finish(f,'Payments');}
 {const {f,body}=screen(sec,'I14 · Activity',X[3],Y);topbar(body,'Activity',['filter']);
  const p=panel(body,{q:'Starbucks'});const e=vstack(p,{itemSpacing:4,paddingTop:18,paddingBottom:18,counterAxisAlignItems:'CENTER'});e.appendChild(L.tile('search',null,{size:28,style:'mono'}));e.appendChild(tx('Nothing turned up',{size:14,w:'s',align:'CENTER'}));e.appendChild(tx("Let's try different keywords.",{size:12.5,color:C.text2,align:'CENTER'}));foot(p,'View all activity');
  const s=hstack(body,{itemSpacing:8});s.appendChild(pill('In '+D.act.in,{tone:'pos',mono:true}));s.appendChild(pill('Out '+D.act.out,{tone:'mute',mono:true}));
  const b=box('Activity',{style:'flat'});add(body,b);D.days.forEach(d=>{sub(b,d.d,cnt(d.items.length));d.items.forEach(x=>res(b,{t:x.t,s:(x.st?x.st+' · ':'')+x.time,sc:x.st==='Failed'?C.neg:x.st?C.warn:null,v:x.v,vc:x.st==='Failed'?C.text3:x.in?C.pos:null,strike:x.st==='Failed',lead:tl(x.icon,x.in?'pos':null)}));});
  finish(f,'Activity');}
 {const {f,body}=screen(sec,'I14 · More',X[4],Y);topbar(body,'More',['bell']);
  const p=panel(body,{ph:'Search settings…'});sub(p,'Account');res(p,{t:D.user,s:D.ws+' · Business',lead:{type:'letter',ch:'D',cols:['#F4C79B','#E07A5F'],size:28},chev:true});
  D.more.forEach(g=>{sub(p,g.g);g.items.forEach(x=>res(p,{t:x.t,lead:tl(x.icon),trail:x.n?cnt(x.n):null,chev:true}));});
  const lo=btn('Log out',{kind:'secondary',icon:'logout',fg:C.neg});add(body,lo);
  finish(f,'More');}
}

// ================= ITERATION 15 · SOFT COLOUR =================
export async function i15(figma, L) {
 const {tx,add,put,grow,hstack,vstack,box,row,rows,group,screen,finish,topbar,pill,count,btn,iconBtn,letter,spacer,icon,ring,thumb,divider,D,C,S,G}=L;
 const sec=null;
 const P={coral:'#FF6B4A',amber:'#F2A33A',teal:'#2FA37A',indigo:'#6A7CFF',pink:'#E36BB7',sky:'#3BB0E8',grey:'#CFC7BB'};
 const ctile=(ic,col,bg)=>{const f=L.al('HORIZONTAL',{primaryAxisAlignItems:'CENTER',counterAxisAlignItems:'CENTER',cornerRadius:19});f.fills=[S(bg)];f.appendChild(icon(ic,18,col));f.resize(38,38);f.primaryAxisSizingMode='FIXED';f.counterAxisSizingMode='FIXED';return f;};
 const tint={coral:'#FFE9E3',amber:'#FDF0DC',teal:'#E1F4EC',indigo:'#ECEEFF',pink:'#FBE8F3',sky:'#E2F3FC',grey:'#F1EDE6'};
 const kindCol=x=>x.st==='Failed'?'coral':x.st?'amber':x.in?'teal':'coral';
 function heat(p){const c=box('August heatmap',{pad:16,gap:12});add(p,c);const h=hstack(c,{});h.appendChild(tx('August at a glance',{size:15,w:'s'}));spacer(h);
  const lg=L.al('HORIZONTAL',{itemSpacing:10});h.appendChild(lg);[['In',P.teal],['Out',P.coral],['Pending',P.amber]].forEach(k=>{const it=L.al('HORIZONTAL',{itemSpacing:4,counterAxisAlignItems:'CENTER'});const d=figma.createEllipse();d.resize(7,7);d.fills=[S(k[1])];it.appendChild(d);it.appendChild(tx(k[0],{size:12,color:C.text2}));lg.appendChild(it);});
  const days={24:[P.teal,1],25:[P.coral,0.75],26:[P.amber,0.55],27:[P.teal,0.7]};const g=L.al('HORIZONTAL',{name:'Grid',itemSpacing:6});g.layoutWrap='WRAP';g.counterAxisSpacing=6;add(c,g);
  ['M','T','W','T','F','S','S'].forEach(d=>{const w=L.al('HORIZONTAL',{primaryAxisAlignItems:'CENTER'});w.appendChild(tx(d,{size:11,color:C.text3}));g.appendChild(w);w.resize(41,14);w.primaryAxisSizingMode='FIXED';});
  for(let i=0;i<5;i++){const e=figma.createRectangle();e.resize(41,30);e.fills=[];g.appendChild(e);}
  for(let d=1;d<=31;d++){const k=days[d];const f=L.al('HORIZONTAL',{primaryAxisAlignItems:'CENTER',counterAxisAlignItems:'CENTER',cornerRadius:9});f.fills=[k?{type:'SOLID',color:L.S(k[0]).color,opacity:k[1]}:S(C.sunken)];f.appendChild(tx(String(d),{size:10.5,w:'m',color:k?'#FFFFFF':C.text3}));g.appendChild(f);f.resize(41,30);f.primaryAxisSizingMode='FIXED';f.counterAxisSizingMode='FIXED';}
  return c;}
 {const {f,body}=screen(sec,'I15 · Home',X[0],Y);const h=hstack(body,{itemSpacing:10,paddingTop:6});h.appendChild(letter('F',[P.coral,'#FF9A6B'],{size:36}));const tt=L.al('VERTICAL',{});h.appendChild(tt);tt.appendChild(tx('Hi, Dawid',{size:16,w:'s'}));tt.appendChild(tx(D.ws,{size:12.5,color:C.text2}));spacer(h);h.appendChild(iconBtn('bell'));
  const hero=L.al('VERTICAL',{name:'Balance',itemSpacing:14,paddingLeft:18,paddingRight:18,paddingTop:18,paddingBottom:18,cornerRadius:24});hero.fills=[G('#FFE3D9','#FFF2DF')];add(body,hero);
  const r=hstack(hero,{itemSpacing:14});const v=L.al('VERTICAL',{itemSpacing:2});r.appendChild(v);grow(v);v.appendChild(tx('Total balance, USDC',{size:13,color:C.text2}));v.appendChild(L.money(D.balance,{size:32,decColor:'#B8A89A'}));r.appendChild(ring(0.19,64,P.coral,P.indigo,10));
  const lg=hstack(hero,{itemSpacing:14});D.accounts.forEach((a,i)=>{const it=L.al('HORIZONTAL',{itemSpacing:6,counterAxisAlignItems:'CENTER'});const d=figma.createEllipse();d.resize(8,8);d.fills=[S(i?P.indigo:P.coral)];it.appendChild(d);it.appendChild(tx(a.t+' '+a.p,{size:13,w:'m'}));lg.appendChild(it);});
  const qa=hstack(body,{itemSpacing:8});[['Send','send','primary'],['Add money','plus','secondary'],['Move','move','secondary']].forEach(a=>{const x=btn(a[0],{icon:a[1],kind:a[2],h:42});qa.appendChild(x);grow(x);});
  heat(body);
  const t=group(body,'Transactions',{action:'See all'});rows(t,D.tx.map(x=>({t:x.t,s:x.s+' · '+x.d,v:x.v,vc:x.in?P.teal:null,lead:{type:'node',node:ctile(x.icon,x.in?P.teal:P.coral,x.in?tint.teal:tint.coral)}})),{inset:66});
  finish(f,'Home');}
 {const {f,body}=screen(sec,'I15 · Cards',X[1],Y);topbar(body,'Cards',['search','plus']);
  // web: the carousel scrolls sideways
  const car=L.al('HORIZONTAL',{name:'Carousel',itemSpacing:12});add(body,car);car.scrollX=true;
  D.cards.slice(0,3).forEach(x=>{const c=figma.createFrame();c.name='Card: '+x.t;c.resize(230,144);c.cornerRadius=20;c.fills=[G(x.c[0],x.c[1])];c.effects=L.sh('card');car.appendChild(c);
   const t=tx(x.t,{size:15,w:'s',color:'#FFFFFF'});c.appendChild(t);t.x=16;t.y=14;const n=tx(x.k+' '+x.n,{size:12,color:'#FFFFFF',op:0.75});c.appendChild(n);n.x=16;n.y=34;
   const v=tx(x.v+' USDC',{size:20,w:'s',color:'#FFFFFF'});c.appendChild(v);v.x=16;v.y=104;});
  const dots=hstack(body,{itemSpacing:6,primaryAxisAlignItems:'CENTER'});[1,0,0,0,0,0,0].forEach(o=>{const d=figma.createEllipse();d.resize(o?18:6,6);d.cornerRadius=3;d.fills=[S(o?C.text:C.borderStrong)];dots.appendChild(d);});
  const sumr=hstack(body,{itemSpacing:10});[['Available','6,824.00','teal'],['Active','6 of 7','indigo'],['Suspended','1','amber']].forEach(k=>{const c=L.al('VERTICAL',{itemSpacing:2,paddingLeft:12,paddingRight:12,paddingTop:10,paddingBottom:10,cornerRadius:16});c.fills=[S(tint[k[2]])];sumr.appendChild(c);grow(c);c.appendChild(tx(k[1],{size:16,w:'s'}));c.appendChild(tx(k[0],{size:12,color:C.text2}));});
  const b=group(body,'All cards',{count:7});rows(b,D.cards.map(x=>({t:x.t,s:x.k+' '+x.n,v:x.v||'Suspended',vc:x.v?null:P.amber,lead:{type:'thumb',cols:x.c,box:38,w:34,h:22,r:5}})),{inset:66});
  finish(f,'Cards');}
 {const {f,body}=screen(sec,'I15 · Payments',X[2],Y);topbar(body,'Payments',['search','plus']);
  const gc={Overdue:'coral','Due soon':'amber','To pay':'indigo',Scheduled:'teal',Drafts:'grey'};const tot={Overdue:13110,'Due soon':15980,'To pay':8312.6,Scheduled:2462.79,Drafts:160};const sum=40025.39;
  const c=box('Overview',{pad:18,gap:14});add(body,c);c.appendChild(tx('To pay, USDC',{size:13,color:C.text2}));c.appendChild(L.money(D.pay.total,{size:32}));
  const W=322-4*3;const tr=L.track(Object.keys(tot).map(k=>[Math.max(6,W*tot[k]/sum),P[gc[k]],k]),{h:14,r:5});c.appendChild(tr);
  const lg=L.al('HORIZONTAL',{itemSpacing:12});lg.layoutWrap='WRAP';lg.counterAxisSpacing=8;add(c,lg);Object.keys(tot).forEach(k=>{const it=L.al('HORIZONTAL',{itemSpacing:5,counterAxisAlignItems:'CENTER'});const d=figma.createEllipse();d.resize(8,8);d.fills=[S(P[gc[k]])];it.appendChild(d);it.appendChild(tx(k,{size:12.5,color:C.text2}));lg.appendChild(it);});
  const pb=btn('Pay overdue bills',{kind:'accent',icon:'send',h:44});add(body,pb);
  D.bills.forEach(g=>{const gg=vstack(body,{itemSpacing:10});const hh=hstack(gg,{itemSpacing:8,paddingLeft:4});const d=figma.createEllipse();d.resize(10,10);d.fills=[S(P[gc[g.g]])];hh.appendChild(d);hh.appendChild(tx(g.g,{size:17,w:'s'}));hh.appendChild(count(g.items.length));
   const b=box(g.g,{});add(gg,b);rows(b,g.items.map(x=>({t:x.t,s:x.s,sc:g.g==='Overdue'?P.coral:g.g==='Due soon'?P.amber:null,v:x.v,lead:{type:'node',node:ctile(x.icon,P[gc[g.g]]==='#CFC7BB'?C.text2:P[gc[g.g]],tint[gc[g.g]])}})),{inset:66});});
  finish(f,'Payments');}
 {const {f,body}=screen(sec,'I15 · Activity',X[3],Y);topbar(body,'Activity',['search','filter']);
  const r=hstack(body,{itemSpacing:10});[['Money in',D.act.in,'teal'],['Money out',D.act.out,'coral']].forEach(k=>{const c=L.al('VERTICAL',{itemSpacing:2,paddingLeft:14,paddingRight:14,paddingTop:12,paddingBottom:12,cornerRadius:18});c.fills=[S(tint[k[2]])];r.appendChild(c);grow(c);c.appendChild(tx(k[0]+', Aug',{size:12.5,color:C.text2}));c.appendChild(tx(k[1],{size:19,w:'s',color:k[2]==='teal'?P.teal:C.text}));});
  heat(body);
  D.days.forEach(d=>{const b=group(body,d.d,{});rows(b,d.items.map(x=>{const k=kindCol(x);return {t:x.t,s:(x.st?x.st+' · ':'')+x.s+' · '+x.time,sc:x.st==='Failed'?P.coral:x.st?P.amber:null,v:x.v,vc:x.st==='Failed'?C.text3:x.in?P.teal:null,strike:x.st==='Failed',lead:{type:'node',node:ctile(x.icon,P[k],tint[k])}};}),{inset:66});});
  finish(f,'Activity');}
 {const {f,body}=screen(sec,'I15 · More',X[4],Y);topbar(body,'More',['bell']);
  const p=L.al('HORIZONTAL',{name:'Profile',itemSpacing:12,counterAxisAlignItems:'CENTER',paddingLeft:16,paddingRight:16,paddingTop:14,paddingBottom:14,cornerRadius:22});p.fills=[G('#ECEEFF','#FBE8F3')];add(body,p);p.appendChild(letter('D',[P.indigo,P.pink],{size:48}));const t=L.al('VERTICAL',{});p.appendChild(t);grow(t);t.appendChild(tx(D.user,{size:17,w:'s'}));t.appendChild(tx(D.ws+' · Business',{size:13,color:C.text2}));p.appendChild(icon('chevron',16,C.text3));
  const cols=['coral','amber','teal','indigo','sky','pink'];const all=[].concat(...D.more.map(g=>g.items));const g=L.al('HORIZONTAL',{name:'Grid',itemSpacing:10});g.layoutWrap='WRAP';g.counterAxisSpacing=10;add(body,g);
  all.forEach((x,i)=>{const c=L.al('VERTICAL',{itemSpacing:10,paddingLeft:14,paddingRight:14,paddingTop:14,paddingBottom:14,cornerRadius:20});c.fills=[S(tint[cols[i]])];g.appendChild(c);c.resize(174,110);c.counterAxisSizingMode='FIXED';c.primaryAxisSizingMode='AUTO';
   const top=L.al('HORIZONTAL',{counterAxisAlignItems:'CENTER'});c.appendChild(top);grow(top);const ic=L.al('HORIZONTAL',{primaryAxisAlignItems:'CENTER',counterAxisAlignItems:'CENTER',cornerRadius:12});ic.fills=[S(C.surface)];ic.appendChild(icon(x.icon,18,P[cols[i]]));ic.resize(34,34);ic.primaryAxisSizingMode='FIXED';ic.counterAxisSizingMode='FIXED';top.appendChild(ic);spacer(top);if(x.n)top.appendChild(pill(String(x.n),{fg:'#FFFFFF',bg:P[cols[i]],size:11.5}));
   c.appendChild(tx(x.t,{size:15,w:'s'}));if(x.s)c.appendChild(tx(x.s,{size:12.5,color:C.text2}));});
  const lo=btn('Log out',{kind:'secondary',icon:'logout',fg:C.neg,h:44});add(body,lo);
  finish(f,'More');}
}
