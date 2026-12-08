// SR-285 check: for each screen and width, the left offset of every text under the PageHeader from the title (offsets between -24 and 24 other than 0).
// Usage after a build: CHROME=/path/to/chrome node qa/edge.mjs home,cards [1440,768,390]
import { chromium } from 'playwright';
import { readFileSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';
const ORIGIN='http://lighthouse.local';
const TYPES={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.jpg':'image/jpeg','.png':'image/png','.woff2':'font/woff2'};
const screens=process.argv[2].split(',');
const widths=(process.argv[3]||'1440,768,390').split(',').map(Number);
const b=await chromium.launch({executablePath:process.env.CHROME});
for(const w of widths){
 const ctx=await b.newContext({viewport:{width:w,height:900}});
 await ctx.route(`${ORIGIN}/**`,r=>{const p=new URL(r.request().url()).pathname;const f=join('dist',p.endsWith('/')?p+'index.html':p);if(!existsSync(f))return r.fulfill({status:404});return r.fulfill({status:200,contentType:TYPES[extname(f)]||'application/octet-stream',body:readFileSync(f)})});
 await ctx.route('https://rsms.me/**',r=>r.fulfill({status:200,contentType:'text/css',body:''}));
 const page=await ctx.newPage();
 for(const s of screens){
  await page.goto(`${ORIGIN}/?screen=${s}`);await page.waitForTimeout(700);
  const res=await page.evaluate(()=>{
   const h=[...document.querySelectorAll('h1')].find(e=>e.offsetParent);if(!h) return null;
   const range=document.createRange();range.selectNodeContents(h);const tx=Math.round(range.getBoundingClientRect().x);
   const hdr=h.closest('header')||h.parentElement;
   const main=h.closest('main')||document.body;
   const out={};
   const walker=document.createTreeWalker(main,NodeFilter.SHOW_TEXT);
   let n;while(n=walker.nextNode()){
     if(!n.textContent.trim())continue; const el=n.parentElement; if(!el.offsetParent)continue; if(hdr.contains(el))continue;
     if(el.closest('[role=dialog],nav,aside,.srn-sidebar'))continue;
     const r=document.createRange();r.selectNodeContents(n);const rc=r.getBoundingClientRect(); if(!rc.width)continue;
     const d=Math.round(rc.x)-tx; if(d>=-24&&d<=24&&d!==0){ const k=d; (out[k]=out[k]||[]).length<3&&out[k].push(n.textContent.trim().slice(0,24)); }
   }
   return {tx,out};
  });
  console.log(w,s,JSON.stringify(res));
 }
 await ctx.close();
}
await b.close();
