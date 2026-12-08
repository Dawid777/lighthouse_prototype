// Every iOS screen with an open bottom sheet: the header (close X, title centre), the footer Buttons and the gaps.
// Usage after a build: CHROME=/path/to/chrome node qa/sheet-audit.mjs
import { chromium } from 'playwright';
import { readFileSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';
const ORIGIN='http://lighthouse.local';const TYPES={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.jpg':'image/jpeg','.png':'image/png'};
const between=(src,a,b)=>{const f=src.indexOf(a);return src.slice(f,src.indexOf(b,f));};
const keys=(b)=>[...b.matchAll(/^\s+'?([a-z0-9-]+)'?: \{/gm)].map(m=>m[1]);
const web=between(readFileSync('src/App.jsx','utf8'),'export const SCREENS = {','\n};');
const ios=readFileSync('src/IosApp.jsx','utf8');
const not=[...between(ios,'const NOT_ON_IOS = [',']').matchAll(/'([a-z0-9-]+)'/g)].map(m=>m[1]);
const ids=[...keys(web).filter(i=>!not.includes(i)),...keys(between(ios,'const IOS_EXTRA = {','\n};'))];
const b=await chromium.launch({executablePath:process.env.CHROME});
const ctx=await b.newContext({viewport:{width:390,height:844}});
await ctx.route(`${ORIGIN}/**`,r=>{const p=new URL(r.request().url()).pathname;const f=join('dist',p.endsWith('/')?p+'index.html':p);if(!existsSync(f))return r.fulfill({status:404});return r.fulfill({status:200,contentType:TYPES[extname(f)]||'application/octet-stream',body:readFileSync(f)})});
await ctx.route('https://rsms.me/**',r=>r.fulfill({status:200,contentType:'text/css',body:''}));
const page=await ctx.newPage();
const rows=[];
for(const s of ids){
 await page.goto(`${ORIGIN}/ios/?screen=${s}&bare=1`);await page.waitForTimeout(700);
 const r=await page.evaluate(()=>{const m=document.querySelector('.srn-modal');if(!m||m.closest('.ios-alert-overlay'))return null;
  const R=e=>e.getBoundingClientRect();const mr=R(m);
  const head=m.querySelector('.srn-dialog-head');const title=m.querySelector('.srn-dialog-title, [slot="title"], h2');
  let tc=null;if(title){const rg=document.createRange();rg.selectNodeContents(title);const t=rg.getBoundingClientRect();tc=Math.round(t.x+t.width/2-(mr.x+mr.width/2));}
  const close=m.querySelector('[slot="close"], .srn-dialog-head .srn-button-icon');
  const all=[...m.querySelectorAll('.srn-button')].filter(e=>e.offsetParent&&R(e).width>200);
  const foot=m.querySelector('.srn-dialog-foot');
  const fb=foot?[...foot.querySelectorAll('.srn-button')].filter(e=>e.offsetParent):[];
  const last=fb.length?fb.reduce((a,e)=>R(e).bottom>R(a).bottom?e:a):null;
  const gaps=[];const sorted=[...fb].sort((a,b)=>R(a).y-R(b).y);for(let i=1;i<sorted.length;i++)gaps.push(Math.round(R(sorted[i]).y-R(sorted[i-1]).bottom));
  return {titleOff:tc,closeTop:close?Math.round(R(close).y-mr.y):null,closeLeft:close?Math.round(R(close).x-mr.x):null,
   footBtns:fb.map(e=>Math.round(R(e).height)+(e.className.includes('primary')?'P':'')+(R(e).width<300?'n':'')),firstPrimary:sorted[0]?/solid-primary|danger/.test(sorted[0].className):null,gaps,
   bottom:last?Math.round(mr.bottom-R(last).bottom):null,
   bodyWide:all.filter(e=>!foot||!foot.contains(e)).map(e=>Math.round(R(e).height)+':'+e.textContent.trim().slice(0,20)),
   headless:!head};});
 if(r) rows.push({s,...r});
}
await b.close();
const bad=rows.filter(r=>Math.abs(r.titleOff??0)>2||r.footBtns.some(h=>parseInt(h)!==48)||r.gaps.some(g=>g!==12)||(r.bottom!==null&&r.bottom!==24)||r.bodyWide.length||r.firstPrimary===false||r.closeTop!==16&&r.closeTop!==null||r.headless);
console.log('sheets',rows.length,'flagged',bad.length);
for(const r of bad) console.log(JSON.stringify(r));
