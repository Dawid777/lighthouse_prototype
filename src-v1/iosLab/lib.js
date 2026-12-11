// The drawing library of the Figma page 🧪 iOS Lab, as it ran there (see shim.js), with two additions for the web: a colour
// map for the Light and Dark counterparts of each iteration (TH.map, TH.gmap) and the tab bar kept apart for the phone.
// An async function of (figma, TH); returns the helpers, the data D and OUT (the screens by tab).
/* eslint-disable */
export default async function lib(figma, TH) {
const hex=function(h){h=h.replace('#','');return {r:parseInt(h.slice(0,2),16)/255,g:parseInt(h.slice(2,4),16)/255,b:parseInt(h.slice(4,6),16)/255};};
const MAP=TH.map||{},GMAP=TH.gmap||{};const mp=function(h,m){return m[String(h).toUpperCase()]||h;};
const S=function(h,o){h=mp(h,MAP);const p={type:'SOLID',color:hex(h)};if(o!=null&&o<1)p.opacity=o;return p;};
const G=function(a,b,ang){a=mp(a,GMAP);b=mp(b,GMAP);const t=ang==='v'?[[0,1,0],[-1,0,1]]:[[0.8,0.6,0],[-0.6,0.8,0.3]];return {type:'GRADIENT_LINEAR',gradientTransform:t,gradientStops:[{position:0,color:Object.assign(hex(a),{a:1})},{position:1,color:Object.assign(hex(b),{a:1})}]};};
const C=TH.c;
const F=TH.font, M=TH.mono||{family:'Geist Mono',r:'Regular',m:'Medium',s:'Medium'}, DSP=TH.disp||TH.font;
const toLoad=[];[F,M,DSP].forEach(function(f){['r','m','s','b'].forEach(function(k){if(f[k])toLoad.push(f.family+'|'+f[k]);});});
await Promise.all(Array.from(new Set(toLoad)).map(function(x){const p=x.split('|');return figma.loadFontAsync({family:p[0],style:p[1]});}));
const OUT={};
const BASE=TH.base||15, SM=TH.small||13;
function tx(s,o){o=o||{};const t=figma.createText();const f=o.font==='mono'?M:o.font==='disp'?DSP:(o.font||F);const sz=o.size||BASE;
 t.fontName={family:f.family,style:f[o.w||'r']||f.r};t.fontSize=sz;t.characters=String(s);t.fills=[S(o.color||C.text,o.op)];
 t.lineHeight={unit:'PIXELS',value:o.lh||Math.round(sz*(sz>=24?1.15:1.32))};
 const ls=o.ls!=null?o.ls:(f===M?0:(sz>=24?(TH.dispLs!=null?TH.dispLs:-2.5):sz>=15?-0.6:sz>=13?-0.2:0));t.letterSpacing={unit:'PERCENT',value:ls};
 if(o.upper)t.textCase='UPPER';if(o.align)t.textAlignHorizontal=o.align;if(o.strike)t.textDecoration='STRIKETHROUGH';if(o.name)t.name=o.name;return t;}
function al(dir,p){return figma.createAutoLayout(dir,Object.assign({fills:[]},p||{}));}
function add(p,n){p.appendChild(n);try{n.layoutSizingHorizontal='FILL';}catch(e){}return n;}
function put(p,n){p.appendChild(n);return n;}
function grow(n){try{n.layoutSizingHorizontal='FILL';}catch(e){}return n;}
const SH={
 none:[],
 xs:[{type:'DROP_SHADOW',color:{r:0.04,g:0.04,b:0.06,a:0.05},offset:{x:0,y:1},radius:2,spread:0,visible:true,blendMode:'NORMAL'}],
 card:[{type:'DROP_SHADOW',color:{r:0.04,g:0.04,b:0.06,a:0.04},offset:{x:0,y:1},radius:2,spread:0,visible:true,blendMode:'NORMAL'},{type:'DROP_SHADOW',color:{r:0.04,g:0.04,b:0.06,a:0.06},offset:{x:0,y:4},radius:12,spread:-4,visible:true,blendMode:'NORMAL'}],
 float:[{type:'DROP_SHADOW',color:{r:0.04,g:0.04,b:0.06,a:0.06},offset:{x:0,y:2},radius:4,spread:-1,visible:true,blendMode:'NORMAL'},{type:'DROP_SHADOW',color:{r:0.04,g:0.04,b:0.06,a:0.16},offset:{x:0,y:12},radius:32,spread:-8,visible:true,blendMode:'NORMAL'}],
 hi:[{type:'INNER_SHADOW',color:{r:1,g:1,b:1,a:0.18},offset:{x:0,y:1},radius:0,spread:0,visible:true,blendMode:'NORMAL'},{type:'DROP_SHADOW',color:{r:0,g:0,b:0,a:0.2},offset:{x:0,y:1},radius:2,spread:0,visible:true,blendMode:'NORMAL'}]
};
function sh(k){if(TH.shadow==='none'&&k!=='hi')return [];return SH[k]||[];}
function stroke(n,col,w,dash){n.strokes=[S(col||C.border)];n.strokeWeight=w||1;n.strokeAlign='INSIDE';if(dash)n.dashPattern=dash;return n;}
const ICON={home:"1080:8176",card:"1080:8180",send:"1080:8184",activity:"1080:8190",more:"1080:8195",search:"1080:8199",bell:"1080:8203",plus:"1080:8207","arrow-in":"1080:8211","arrow-out":"1080:8215",chevron:"1080:8218",bag:"1080:8223",food:"1080:8228",building:"1080:8241",file:"1080:8248",tasks:"1080:8252",sliders:"1080:8263",shield:"1080:8266",help:"1080:8271",logout:"1080:8276",move:"1080:8282",upload:"1080:8287",filter:"1080:8292",clock:"1080:8296",alert:"1080:8301",calendar:"1080:8307",pencil:"1080:8310",check:"1080:8314",gift:"1080:8320",bank:"1080:8328",wallet:"1080:8332",lock:"1080:8336",zap:"1080:8339",cloud:"1080:8342",x:"1080:8347",coffee:"1080:8353",snow:"1080:8361",eye:"1080:8365"};
const icomps={};
for(const k in ICON){icomps[k]=await figma.getNodeByIdAsync('icon:'+k);}
function icon(name,size,col){const i=icomps[name].createInstance();i.name='icon/'+name;if(size&&size!==20)i.resize(size,size);
 const vs=i.findAll(function(n){return 'strokes' in n&&n.strokes.length&&n.type!=='FRAME'&&n.type!=='INSTANCE';});vs.forEach(function(v){v.strokes=[S(col||C.text)];});return i;}
function svg(str,name){const n=figma.createNodeFromSvg(str);n.name=name||'svg';n.fills=[];return n;}
function statusIcon(kind,col,size){size=size||16;const c=col||C.text3;const k=C.surface;let b='';
 if(kind==='scheduled')b='<circle cx="8" cy="8" r="6.25" stroke="'+c+'" stroke-width="1.5" stroke-dasharray="2.4 2.2"/>';
 else if(kind==='todo')b='<circle cx="8" cy="8" r="6.25" stroke="'+c+'" stroke-width="1.5"/>';
 else if(kind==='pending')b='<circle cx="8" cy="8" r="6.25" stroke="'+c+'" stroke-width="1.5"/><path d="M8 4.2A3.8 3.8 0 0 1 11.8 8H8Z" fill="'+c+'"/>';
 else if(kind==='half')b='<circle cx="8" cy="8" r="6.25" stroke="'+c+'" stroke-width="1.5"/><path d="M8 4.2A3.8 3.8 0 0 1 8 11.8Z" fill="'+c+'"/>';
 else if(kind==='three')b='<circle cx="8" cy="8" r="6.25" stroke="'+c+'" stroke-width="1.5"/><path d="M8 4.2A3.8 3.8 0 1 1 4.2 8H8Z" fill="'+c+'"/>';
 else if(kind==='done')b='<circle cx="8" cy="8" r="7" fill="'+c+'"/><path d="M5.2 8.2l1.9 1.9 3.7-4.1" stroke="'+k+'" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>';
 else if(kind==='failed')b='<circle cx="8" cy="8" r="7" fill="'+c+'"/><path d="M5.9 5.9l4.2 4.2M10.1 5.9l-4.2 4.2" stroke="'+k+'" stroke-width="1.6" stroke-linecap="round"/>';
 else if(kind==='alert')b='<circle cx="8" cy="8" r="7" fill="'+c+'"/><path d="M8 4.6v4" stroke="'+k+'" stroke-width="1.7" stroke-linecap="round"/><circle cx="8" cy="11.2" r="1" fill="'+k+'"/>';
 else if(kind==='blocked')b='<circle cx="8" cy="8" r="6.25" stroke="'+c+'" stroke-width="1.5"/><path d="M3.6 12.4 12.4 3.6" stroke="'+c+'" stroke-width="1.5"/>';
 else if(kind==='xdash')b='<circle cx="8" cy="8" r="6.25" stroke="'+c+'" stroke-width="1.5" stroke-dasharray="2.4 2.2"/><path d="M6.2 6.2l3.6 3.6M9.8 6.2l-3.6 3.6" stroke="'+c+'" stroke-width="1.5" stroke-linecap="round"/>';
 else if(kind==='checkdash')b='<circle cx="8" cy="8" r="6.25" stroke="'+c+'" stroke-width="1.5" stroke-dasharray="2.4 2.2"/><path d="M5.6 8.1l1.7 1.7 3.2-3.4" stroke="'+c+'" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>';
 else if(kind==='dot')b='<circle cx="8" cy="8" r="3.5" fill="'+c+'"/>';
 const n=svg('<svg width="'+size+'" height="'+size+'" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">'+b+'</svg>','status/'+kind);return n;}
function ring(pct,size,col,track,w){w=w||3;const r=(size-w)/2,cx=size/2,a=Math.min(pct,0.999)*2*Math.PI;const x=cx+r*Math.sin(a),y=cx-r*Math.cos(a);const lg=pct>0.5?1:0;
 return svg('<svg width="'+size+'" height="'+size+'" viewBox="0 0 '+size+' '+size+'" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="'+cx+'" cy="'+cx+'" r="'+r+'" stroke="'+(track||C.sunken)+'" stroke-width="'+w+'"/><path d="M'+cx+' '+(cx-r)+' A'+r+' '+r+' 0 '+lg+' 1 '+x.toFixed(2)+' '+y.toFixed(2)+'" stroke="'+(col||C.accent)+'" stroke-width="'+w+'" stroke-linecap="round"/></svg>','ring');}
function bars(vals,colFn,o){o=o||{};const h=o.h||28,bw=o.w||6,gap=o.gap!=null?o.gap:3;const f=al('HORIZONTAL',{name:'Bars',itemSpacing:gap,counterAxisAlignItems:'MAX'});
 const mx=Math.max.apply(null,vals);vals.forEach(function(v,i){const r=figma.createRectangle();r.resize(bw,Math.max(2,Math.round(h*v/mx)));r.cornerRadius=o.r!=null?o.r:Math.min(2,bw/2);r.fills=[S(colFn(v,i))];f.appendChild(r);});return f;}
function track(parts,o){o=o||{};const f=al('HORIZONTAL',{name:'Meter',itemSpacing:o.gap!=null?o.gap:3});const h=o.h||8;
 parts.forEach(function(pt){const r=figma.createRectangle();r.resize(Math.max(2,pt[0]),h);r.cornerRadius=o.r!=null?o.r:h/2;r.fills=[S(pt[1])];r.name=pt[2]||'part';f.appendChild(r);if(pt[0]==='fill'){}});return f;}
function meter(pct,col,o){o=o||{};const f=al('HORIZONTAL',{name:'Meter',itemSpacing:0});const h=o.h||6;f.fills=[S(o.track||C.sunken)];f.cornerRadius=o.r!=null?o.r:h/2;f.clipsContent=true;
 f.resize(o.w||300,h);f.primaryAxisSizingMode='FIXED';f.counterAxisSizingMode='FIXED';const r=figma.createRectangle();r.resize(Math.max(2,(o.w||300)*pct),h);r.fills=[S(col||C.accent)];r.cornerRadius=o.r!=null?o.r:h/2;f.appendChild(r);return f;}
const TONE={neutral:[C.text,C.surface],accent:[C.accent,C.accentBg],pos:[C.pos,C.posBg],warn:[C.warn,C.warnBg],neg:[C.neg,C.negBg],mute:[C.text2,C.sunken]};
function pill(text,o){o=o||{};const tn=TONE[o.tone||'mute'];const fg=o.fg||tn[0],bg=o.bg||tn[1];
 const f=al('HORIZONTAL',{name:'Pill: '+text,itemSpacing:5,counterAxisAlignItems:'CENTER',paddingLeft:o.px!=null?o.px:(o.dot?7:8),paddingRight:o.px!=null?o.px:8,paddingTop:o.py!=null?o.py:2,paddingBottom:o.py!=null?o.py:2,cornerRadius:o.r!=null?o.r:99});
 f.fills=o.clear?[]:[S(bg)];if(o.border)stroke(f,o.border===true?C.border:o.border);
 if(o.dot){const d=figma.createEllipse();d.resize(6,6);d.fills=[S(fg)];d.name='Dot';f.appendChild(d);}
 if(o.status){f.appendChild(statusIcon(o.status,fg,12));}
 if(o.icon){f.appendChild(icon(o.icon,12,fg));}
 f.appendChild(tx(text,{size:o.size||12,w:o.w||'m',color:fg,font:o.mono?'mono':null,lh:16}));return f;}
function count(n,o){o=o||{};return pill(String(n),{fg:o.fg||C.text2,bg:o.bg||C.sunken,mono:true,size:11,r:o.r!=null?o.r:5,px:5,py:1,border:o.border!==false?C.border:null});}
function kbd(k){return count(k,{});}
function btn(label,o){o=o||{};const kind=o.kind||'primary';const h=o.h||40;
 const f=al('HORIZONTAL',{name:'Button: '+(label||o.icon),itemSpacing:6,counterAxisAlignItems:'CENTER',primaryAxisAlignItems:'CENTER',paddingLeft:label?(o.px||14):0,paddingRight:label?(o.px||16):0,cornerRadius:o.r!=null?o.r:(TH.btnR!=null?TH.btnR:12)});
 let fg;if(kind==='primary'){f.fills=[S(C.inv)];fg=C.invText;f.effects=TH.dark?[]:sh('hi');}
 else if(kind==='accent'){f.fills=[S(C.accent)];fg=TH.accentText||'#FFFFFF';f.effects=sh('hi');}
 else if(kind==='secondary'){f.fills=[S(C.surface)];stroke(f,C.borderStrong||C.border);fg=C.text;f.effects=sh('xs');}
 else if(kind==='tint'){f.fills=[S(C.sunken)];fg=C.text;}
 else {fg=C.text;}
 if(o.fg)fg=o.fg;
 if(o.icon)f.appendChild(icon(o.icon,o.is||(h<=32?16:18),fg));if(label)f.appendChild(tx(label,{size:h<=32?SM:(o.size||BASE),w:'m',color:fg}));
 f.resize(label?100:h,h);f.counterAxisSizingMode='FIXED';f.primaryAxisSizingMode=label?'AUTO':'FIXED';return f;}
function iconBtn(name,o){o=o||{};const st=o.style||TH.iconBtn||'outline';const s=o.size||36;
 const f=al('HORIZONTAL',{name:'IconButton: '+name,primaryAxisAlignItems:'CENTER',counterAxisAlignItems:'CENTER',cornerRadius:st==='square'?10:s/2});
 if(st==='outline'){f.fills=[S(C.surface)];stroke(f,C.border);f.effects=sh('xs');}else if(st==='filled'||st==='square'){f.fills=[S(C.sunken)];}
 f.appendChild(icon(name,o.is||18,o.fg||C.text));f.resize(s,s);f.primaryAxisSizingMode='FIXED';f.counterAxisSizingMode='FIXED';return f;}
function seg(labels,sel,o){o=o||{};const f=al('HORIZONTAL',{name:'Segmented',itemSpacing:2,paddingLeft:3,paddingRight:3,paddingTop:3,paddingBottom:3,cornerRadius:o.r||11});f.fills=[S(C.sunken)];
 if(o.under){f.fills=[];f.paddingLeft=f.paddingRight=f.paddingTop=f.paddingBottom=0;f.itemSpacing=18;}
 labels.forEach(function(l,i){const on=i===sel;const s=al('HORIZONTAL',{name:l,primaryAxisAlignItems:'CENTER',counterAxisAlignItems:'CENTER',paddingLeft:10,paddingRight:10,cornerRadius:(o.r||11)-2});
  if(o.under){s.paddingLeft=s.paddingRight=0;s.paddingBottom=8;s.paddingTop=4;if(on){s.strokes=[S(C.text)];s.strokeBottomWeight=2;s.strokeTopWeight=0;s.strokeLeftWeight=0;s.strokeRightWeight=0;s.strokeAlign='INSIDE';}}
  else if(on){s.fills=[S(TH.dark?C.borderStrong||C.border:C.surface)];s.effects=sh('xs');if(!TH.dark)stroke(s,C.border);}
  s.appendChild(tx(l,{size:SM,w:'m',color:on?C.text:C.text2}));f.appendChild(s);if(!o.under){s.resize(60,30);s.counterAxisSizingMode='FIXED';grow(s);}});return f;}
function tile(name,tone,o){o=o||{};const st=o.style||TH.tile||'outline';const s=o.size||36;const tn=TONE[tone||'neutral'];
 const f=al('HORIZONTAL',{name:'Tile: '+name,primaryAxisAlignItems:'CENTER',counterAxisAlignItems:'CENTER',cornerRadius:st==='circle'?s/2:Math.round(s*0.3)});
 let fg=tn[0];
 if(st==='outline'){if(tone&&tone!=='neutral'){f.fills=[S(tn[1])];}else{f.fills=[S(C.surface)];stroke(f,C.border);f.effects=sh('xs');}}
 else if(st==='tint'||st==='circle'){f.fills=[S(tone&&tone!=='neutral'?tn[1]:C.sunken)];if(!tone||tone==='neutral')fg=C.text;}
 else if(st==='mono'){f.fills=[S(C.sunken)];fg=tone&&tone!=='neutral'?tn[0]:C.text2;}
 else if(st==='plain'){f.fills=[];}
 f.appendChild(icon(name,o.is||(s<=28?16:20),o.fg||fg));f.resize(s,s);f.primaryAxisSizingMode='FIXED';f.counterAxisSizingMode='FIXED';return f;}
function thumb(cols,o){o=o||{};const w=o.w||32,h=o.h||21;const f=al('HORIZONTAL',{name:'Card thumb',primaryAxisAlignItems:'CENTER',counterAxisAlignItems:'CENTER'});
 const r=figma.createRectangle();r.resize(w,h);r.cornerRadius=o.r||4;r.fills=[G(cols[0],cols[1])];r.strokes=[{type:'SOLID',color:{r:0,g:0,b:0},opacity:0.08}];r.strokeWeight=1;r.strokeAlign='INSIDE';r.name='Card';f.appendChild(r);
 f.resize(o.box||36,o.box||36);f.primaryAxisSizingMode='FIXED';f.counterAxisSizingMode='FIXED';return f;}
function letter(ch,cols,o){o=o||{};const s=o.size||36;const f=al('HORIZONTAL',{name:'Avatar '+ch,primaryAxisAlignItems:'CENTER',counterAxisAlignItems:'CENTER',cornerRadius:o.r!=null?o.r:s/2});
 f.fills=[cols.length>1?G(cols[0],cols[1]):S(cols[0])];f.appendChild(tx(ch,{size:Math.round(s*0.42),w:'s',color:o.fg||'#FFFFFF'}));f.resize(s,s);f.primaryAxisSizingMode='FIXED';f.counterAxisSizingMode='FIXED';return f;}
function divider(p,inset,col){const d=al('HORIZONTAL',{name:'Divider',paddingLeft:inset||0});add(p,d);const r=figma.createRectangle();r.resize(10,1);r.fills=[S(col||C.border)];d.appendChild(r);grow(r);return d;}
function box(name,o){o=o||{};const st=o.style||TH.card||'card';const f=al(o.dir||'VERTICAL',{name:name,cornerRadius:o.r!=null?o.r:(TH.radius||16),clipsContent:true,itemSpacing:o.gap||0});
 if(o.pad!=null){f.paddingLeft=f.paddingRight=o.padX!=null?o.padX:o.pad;f.paddingTop=f.paddingBottom=o.pad;}
 if(st==='card'){f.fills=[S(C.surface)];stroke(f,C.border);f.effects=sh('card');}
 else if(st==='flat'){f.fills=[S(C.surface)];stroke(f,C.border);}
 else if(st==='inset'){f.fills=[S(C.sunken)];}
 else if(st==='none'){f.fills=[];f.cornerRadius=0;}
 else if(st==='float'){f.fills=[S(C.surface)];f.effects=sh('float');}
 return f;}
function lead(L){if(!L)return null;if(L.type==='icon')return tile(L.icon,L.tone,{style:L.style,size:L.size});if(L.type==='status')return statusIcon(L.kind,L.color,L.size||18);
 if(L.type==='thumb')return thumb(L.cols,L);if(L.type==='letter')return letter(L.ch,L.cols,L);if(L.type==='node')return L.node;return null;}
function row(p,o){const pad=o.pad!=null?o.pad:(TH.rowPad!=null?TH.rowPad:12);const px=o.px!=null?o.px:(TH.rowPx!=null?TH.rowPx:14);
 const r=al('HORIZONTAL',{name:'Row: '+o.t,itemSpacing:o.gap||12,counterAxisAlignItems:'CENTER',paddingLeft:px,paddingRight:px,paddingTop:pad,paddingBottom:pad});add(p,r);
 const ld=lead(o.lead);if(ld)r.appendChild(ld);
 const col=al('VERTICAL',{name:'Text',itemSpacing:o.tgap!=null?o.tgap:2});r.appendChild(col);grow(col);
 const t1=tx(o.t,{size:o.ts||BASE,w:o.tw||'m',color:o.tc||C.text,name:'Title'});col.appendChild(t1);grow(t1);t1.textTruncation='ENDING';t1.maxLines=1;
 if(o.s){const t2=tx(o.s,{size:o.ss||SM,color:o.sc||C.text2,w:o.sw||'r',name:'Subtitle'});col.appendChild(t2);grow(t2);}
 if(o.mid)r.appendChild(o.mid);
 if(o.v!=null||o.m!=null||o.tag){const tr=al('VERTICAL',{name:'Trailing',itemSpacing:o.tgap!=null?o.tgap:2,counterAxisAlignItems:'MAX'});r.appendChild(tr);
  if(o.v!=null)tr.appendChild(tx(o.v,{size:o.vs||BASE,w:o.vw||'m',color:o.vc||C.text,align:'RIGHT',font:(o.mono||TH.monoNums)?'mono':null,strike:o.strike,name:'Value'}));
  if(o.m!=null)tr.appendChild(tx(o.m,{size:o.ms||12,w:o.mw||'r',color:o.mc||C.text3,align:'RIGHT',name:'Meta'}));
  if(o.tag)tr.appendChild(o.tag);}
 if(o.trail)r.appendChild(o.trail);
 if(o.chev)r.appendChild(icon('chevron',16,C.text3));return r;}
function rows(p,list,o){o=o||{};list.forEach(function(it,i){row(p,Object.assign({},o.base||{},it));if(i<list.length-1&&o.div!==false)divider(p,o.inset!=null?o.inset:62,o.dc);});}
function ghead(p,title,o){o=o||{};const h=al('HORIZONTAL',{name:'Header: '+title,counterAxisAlignItems:'CENTER',itemSpacing:8,paddingLeft:o.px!=null?o.px:4,paddingRight:o.px!=null?o.px:4});add(p,h);
 const st=o.style||TH.group||'headline';
 const t=st==='label'?tx(title,{size:12,w:'m',color:C.text3,upper:!!TH.upperLabels,ls:TH.upperLabels?4:0}):st==='small'?tx(title,{size:SM,w:'m',color:C.text2}):tx(title,{size:17,w:'s',color:C.text});
 h.appendChild(t);if(o.count!=null)h.appendChild(count(o.count));
 const sp=al('HORIZONTAL',{name:'Spacer'});sp.counterAxisSizingMode='FIXED';sp.resize(1,1);h.appendChild(sp);grow(sp);
 if(o.action)h.appendChild(tx(o.action,{size:SM,w:'m',color:o.ac||C.text2}));if(o.trail)h.appendChild(o.trail);return h;}
function group(p,title,o){o=o||{};const g=al('VERTICAL',{name:title,itemSpacing:o.gap!=null?o.gap:(TH.groupGap||10)});add(p,g);if(title)ghead(g,title,o);const b=box(title+' list',o.box||{});add(g,b);return b;}
// ---- Screen chrome ----
let SB=null,HI=null;
async function chrome(){if(!SB){SB=await figma.importComponentByKeyAsync('statusbar');HI=await figma.importComponentByKeyAsync('homeindicator');}}
await chrome();
function screen(sec,name,x,y){const f=figma.createFrame();f.name=name;f.resize(390,844);f.fills=[S(C.bg)];if(TH.bgFill)f.fills=TH.bgFill;f.layoutMode='VERTICAL';f.primaryAxisSizingMode='AUTO';f.counterAxisSizingMode='FIXED';f.clipsContent=true;const tab=String(name).split(' · ').pop();OUT[tab]=f;f.tab=tab;
 const sb=SB.createInstance();f.appendChild(sb);grow(sb);try{sb.setProperties({colorScheme:TH.dark?'dark':'light'});}catch(e){}
 const body=al('VERTICAL',{name:'Content',itemSpacing:TH.gap||24,paddingLeft:TH.padX!=null?TH.padX:16,paddingRight:TH.padX!=null?TH.padX:16,paddingTop:6,paddingBottom:TH.tab==='bar'?100:132});add(f,body);return {f:f,body:body};}
const TABS=[['Home','home'],['Cards','card'],['Payments','send'],['Activity','activity'],['More','more']];
function tabbar(active){const st=TH.tab||'pill';let f;
 if(st==='bar'){f=al('HORIZONTAL',{name:'Tab bar',primaryAxisAlignItems:'SPACE_BETWEEN',paddingLeft:12,paddingRight:12,paddingTop:8,paddingBottom:34});f.fills=[S(TH.barBg||C.surface)];f.strokes=[S(C.border)];f.strokeTopWeight=1;f.strokeBottomWeight=0;f.strokeLeftWeight=0;f.strokeRightWeight=0;f.strokeAlign='INSIDE';
  TABS.forEach(function(t){const on=t[0]===active;const it=al('VERTICAL',{name:t[0],itemSpacing:3,counterAxisAlignItems:'CENTER'});it.tabTarget=t[0];it.appendChild(icon(t[1],22,on?(TH.tabOn||C.text):C.text3));it.appendChild(tx(t[0],{size:10.5,w:on?'s':'m',color:on?(TH.tabOn||C.text):C.text3,lh:13}));it.resize(64,40);it.primaryAxisSizingMode='AUTO';it.counterAxisSizingMode='FIXED';f.appendChild(it);});
  f.resize(390,100);f.primaryAxisSizingMode='FIXED';return f;}
 if(st==='dock'){f=al('HORIZONTAL',{name:'Tab bar',itemSpacing:4,paddingLeft:6,paddingRight:6,paddingTop:6,paddingBottom:6,cornerRadius:30,counterAxisAlignItems:'CENTER'});f.fills=[S(TH.dockBg||C.inv)];f.effects=sh('float');
  TABS.forEach(function(t){const on=t[0]===active;const it=al('HORIZONTAL',{name:t[0],itemSpacing:6,counterAxisAlignItems:'CENTER',primaryAxisAlignItems:'CENTER',paddingLeft:on?14:0,paddingRight:on?16:0,cornerRadius:24});it.tabTarget=t[0];
   it.fills=on?[S(TH.dockOn||C.surface)]:[];it.appendChild(icon(t[1],20,on?(TH.dockOnFg||C.text):(TH.dockOff||C.text3)));if(on)it.appendChild(tx(t[0],{size:SM,w:'s',color:TH.dockOnFg||C.text}));it.resize(on?100:48,48);it.counterAxisSizingMode='FIXED';it.primaryAxisSizingMode=on?'AUTO':'FIXED';f.appendChild(it);});return f;}
 if(st==='minimal'){f=al('HORIZONTAL',{name:'Tab bar',primaryAxisAlignItems:'SPACE_BETWEEN',paddingLeft:28,paddingRight:28,paddingTop:10,paddingBottom:34});f.fills=[S(TH.barBg||C.bg)];
  TABS.forEach(function(t){const on=t[0]===active;const it=al('VERTICAL',{name:t[0],itemSpacing:5,counterAxisAlignItems:'CENTER'});it.tabTarget=t[0];it.appendChild(icon(t[1],22,on?C.text:C.text3));const d=figma.createEllipse();d.resize(4,4);d.fills=on?[S(TH.tabOn||C.text)]:[];it.appendChild(d);f.appendChild(it);});
  f.resize(390,90);f.primaryAxisSizingMode='FIXED';return f;}
 f=al('HORIZONTAL',{name:'Tab bar',primaryAxisAlignItems:'SPACE_BETWEEN',counterAxisAlignItems:'CENTER',paddingLeft:7,paddingRight:7,cornerRadius:32});f.fills=[S(C.surface)];stroke(f,C.border);f.effects=sh('float');
 TABS.forEach(function(t){const on=t[0]===active;const it=al('VERTICAL',{name:t[0],itemSpacing:3,primaryAxisAlignItems:'CENTER',counterAxisAlignItems:'CENTER',cornerRadius:18});it.tabTarget=t[0];it.fills=on?[S(C.sunken)]:[];
  it.appendChild(icon(t[1],20,on?C.text:C.text3));it.appendChild(tx(t[0],{size:10.5,w:on?'s':'m',color:on?C.text:C.text3,lh:13}));it.resize(64,50);it.primaryAxisSizingMode='FIXED';it.counterAxisSizingMode='FIXED';f.appendChild(it);});
 f.resize(358,64);f.primaryAxisSizingMode='FIXED';f.counterAxisSizingMode='FIXED';return f;}
function finish(f,active){f.tabbar=tabbar(active);f.tabStyle=TH.tab||'pill';}
function topbar(p,title,icons,o){o=o||{};const h=al('HORIZONTAL',{name:'Top bar',counterAxisAlignItems:'CENTER',itemSpacing:8,paddingTop:4,paddingBottom:4});add(p,h);
 const t=tx(title,{size:o.size||TH.titleSize||28,w:TH.titleW||'s',font:TH.titleFont||'disp',color:C.text,name:'Title'});h.appendChild(t);const sp=al('HORIZONTAL',{name:'Spacer'});sp.counterAxisSizingMode='FIXED';sp.resize(1,1);h.appendChild(sp);grow(sp);
 (icons||[]).forEach(function(i){h.appendChild(typeof i==='string'?iconBtn(i):i);});return h;}
function search(p,ph,o){o=o||{};const f=al('HORIZONTAL',{name:'Search',itemSpacing:8,counterAxisAlignItems:'CENTER',paddingLeft:12,paddingRight:8,cornerRadius:o.r||12});
 f.fills=[S(o.bg||C.surface)];if(!o.noBorder)stroke(f,C.border);f.effects=o.flat?[]:sh('xs');f.appendChild(icon('search',16,C.text3));const t=tx(ph,{size:BASE,color:C.text3});f.appendChild(t);grow(t);
 if(o.kbd)f.appendChild(kbd(o.kbd));f.resize(358,o.h||40);f.counterAxisSizingMode='FIXED';add(p,f);return f;}
function hstack(p,o){const h=al('HORIZONTAL',Object.assign({name:'Row',itemSpacing:8,counterAxisAlignItems:'CENTER'},o||{}));add(p,h);return h;}
function vstack(p,o){const v=al('VERTICAL',Object.assign({name:'Stack',itemSpacing:4},o||{}));add(p,v);return v;}
function spacer(p){const s=al('HORIZONTAL',{name:'Spacer'});s.counterAxisSizingMode='FIXED';s.resize(1,1);p.appendChild(s);grow(s);return s;}
function money(s,o){o=o||{};const t=tx(s,{size:o.size||40,w:o.w||'s',font:o.font||'disp',color:o.color||C.text,name:'Amount',ls:o.ls});const i=s.lastIndexOf('.');
 if(i>0&&o.dec!==false){const end=s.indexOf(' ',i);const e=end<0?s.length:end;t.setRangeFills(i,e,[S(o.decColor||C.text3)]);if(o.decSize)t.setRangeFontSize(i,e,o.decSize);}
 const u=s.indexOf(' USDC');if(u>0){t.setRangeFontSize(u,s.length,o.unitSize||15);t.setRangeFills(u,s.length,[S(C.text3)]);t.setRangeFontName(u,s.length,{family:F.family,style:F.m});}return t;}
// ---- Data ----
const D={
 ws:'Firefly LLC',user:'Dawid',balance:'1,787,361.30',
 accounts:[{t:'Operating',n:'••4417',v:'345,730.65',pct:0.19,p:'19%'},{t:'Reserve',n:'••9021',v:'1,441,630.65',pct:0.81,p:'81%'}],
 tx:[{t:'Deli 77',s:'Card payment',d:'Today',v:'−63.53',icon:'food'},{t:'Firefly',s:'Deposit',d:'Yesterday',v:'+1,200.00',icon:'arrow-in',in:true},{t:'Office Stop Co.',s:'Card payment',d:'Oct 3, 2026',v:'−287.89',icon:'bag'}],
 cards:[{t:'Main card',k:'Physical',n:'••5555',v:'0.00',c:['#2F6B4F','#173A2B']},{t:'AWS billing',k:'Virtual',n:'••0330',v:'1,500.00',c:['#3A3A42','#121215']},{t:'Ads spend',k:'Virtual',n:'••3054',v:'1,500.00',c:['#8B7CF6','#4C2FD1']},{t:'Travel expenses',k:'Virtual',n:'••8628',v:null,c:['#3FB68B','#2B5876']},{t:'Spare card',k:'Physical',n:'••3745',v:'837.00',c:['#F6EBC8','#E4D3A1']},{t:'Grocery / meals',k:'Virtual',n:'••4928',v:'0.00',c:['#2F6B4F','#173A2B']},{t:'Vendor payments',k:'Virtual',n:'••6112',v:'2,987.00',c:['#3A3A42','#121215']}],
 pay:{total:'29,090.00',overdue:'13,110.00',overduePct:0.45,week:'15,980.00',weekNote:'2 bills, by Sep 5, 2026',oldest:'Oldest 21 days late'},
 bills:[
  {g:'Overdue',items:[{t:'Tax Bureau Inc',s:'21 days late',v:'11,600.00',icon:'building'},{t:'Nano Tech LLC',s:'13 days late',v:'1,290.00',icon:'building'},{t:'Debug LLC',s:'5 days late',v:'220.00',icon:'building'}]},
  {g:'Due soon',items:[{t:'Meridian Health Supplies',s:'Due tomorrow',v:'12,500.00',icon:'building'},{t:'Northwind Ltd',s:'Due in 3 days',v:'3,480.00',icon:'building'}]},
  {g:'To pay',items:[{t:'Orion Labs',s:'Due · Sep 8, 2026',v:'7,900.00',icon:'building'},{t:'AWS',s:'Due · Sep 10, 2026',v:'412.60',icon:'cloud'}]},
  {g:'Scheduled',items:[{t:'Singtel',s:'Auto-pay, Sep 12, 2026',v:'74.90',icon:'zap'},{t:'Office Stop Co.',s:'Auto-pay, Sep 15, 2026',v:'287.89',icon:'bag'},{t:'Acme Corp',s:'Auto-pay, Sep 30, 2026',v:'2,100.00',icon:'building'}]},
  {g:'Drafts',items:[{t:'Cold Brew Co.',s:'Draft, no invoice no.',v:'96.00',icon:'coffee'},{t:'Linear',s:'Draft, due Sep 22, 2026',v:'64.00',icon:'file'}]}],
 act:{month:'August 2026',in:'+4,206.80',out:'−3,845.12'},
 days:[
  {d:'Aug 27, 2026',items:[{t:'Deli 77',s:'Card payment',time:'12:41pm',v:'−63.53',icon:'food'},{t:'Payment from Firefly',s:'Deposit',time:'9:02am',v:'+1,200.00',icon:'arrow-in',in:true}]},
  {d:'Aug 26, 2026',items:[{t:'Office Stop Co.',s:'Card',time:'4:18pm',v:'−287.89',icon:'bag',st:'Pending'},{t:'Cashback, August',s:'Reward',time:'11:07am',v:'+6.81',icon:'gift',in:true,st:'Pending'}]},
  {d:'Aug 25, 2026',items:[{t:'Withdrawal to DBS ••4417',s:'Withdrawal',time:'7:55pm',v:'−500.00',icon:'bank',st:'Failed'},{t:"Lily's Eatery",s:'Card payment',time:'1:12pm',v:'−12.40',icon:'coffee'}]},
  {d:'Aug 24, 2026',items:[{t:'Payment from Northwind Ltd',s:'Deposit',time:'10:24am',v:'+3,150.00',icon:'arrow-in',in:true}]}],
 more:[{g:'Business',items:[{t:'Invoices',s:'3 overdue',icon:'file',tone:'neg',n:3},{t:'Tasks',s:'4 waiting',icon:'tasks',tone:'warn',n:4},{t:'Money movement',icon:'move'}]},{g:'Account',items:[{t:'Settings',s:'Preferences',icon:'sliders'},{t:'Privacy and data',icon:'shield'}]},{g:'Support',items:[{t:'Help',icon:'help'}]}]
};
async function section(){return {appendChild:function(){}};}
function fit(){}
return {S:S,G:G,C:C,tx:tx,al:al,add:add,put:put,grow:grow,sh:sh,stroke:stroke,icon:icon,svg:svg,statusIcon:statusIcon,ring:ring,bars:bars,track:track,meter:meter,pill:pill,count:count,kbd:kbd,btn:btn,iconBtn:iconBtn,seg:seg,tile:tile,thumb:thumb,letter:letter,divider:divider,box:box,row:row,rows:rows,ghead:ghead,group:group,screen:screen,finish:finish,topbar:topbar,search:search,hstack:hstack,vstack:vstack,spacer:spacer,money:money,D:D,section:section,fit:fit,TONE:TONE,OUT:OUT,TH:TH};

}
