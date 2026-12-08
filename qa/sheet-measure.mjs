import { chromium } from 'playwright';
import { readFileSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';
const ORIGIN='http://lighthouse.local';const TYPES={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.jpg':'image/jpeg','.png':'image/png'};
const [,, app, screens, out]=process.argv;
const b=await chromium.launch({executablePath:process.env.CHROME});
const ctx=await b.newContext({viewport:{width:390,height:844}});
await ctx.route(`${ORIGIN}/**`,r=>{const p=new URL(r.request().url()).pathname;const f=join('dist',p.endsWith('/')?p+'index.html':p);if(!existsSync(f))return r.fulfill({status:404});return r.fulfill({status:200,contentType:TYPES[extname(f)]||'application/octet-stream',body:readFileSync(f)})});
await ctx.route('https://rsms.me/**',r=>r.fulfill({status:200,contentType:'text/css',body:''}));
const page=await ctx.newPage();
for(const s of screens.split(',')){
 await page.goto(`${ORIGIN}/${app?app+'/':''}?screen=${s}&bare=1&theme=dark`);await page.waitForTimeout(1200);
 const r=await page.evaluate(()=>{const m=document.querySelector('.srn-modal');if(!m)return 'no modal';const rect=e=>{const b=e.getBoundingClientRect();return [Math.round(b.x),Math.round(b.y),Math.round(b.width),Math.round(b.height)]};
  const q=(s)=>m.querySelector(s);return {modal:rect(m),head:q('.srn-dialog-head')&&rect(q('.srn-dialog-head')),close:q('.srn-dialog-head .srn-button-icon')&&rect(q('.srn-dialog-head .srn-button-icon')),title:q('.srn-dialog-titles')&&rect(q('.srn-dialog-titles')),foot:q('.srn-dialog-foot')&&rect(q('.srn-dialog-foot')),btns:[...m.querySelectorAll('.srn-dialog-foot .srn-button')].map(rect),gap:q('.srn-dialog-foot .srn-button-group')&&getComputedStyle(q('.srn-dialog-foot .srn-button-group')).gap};});
 console.log(s,JSON.stringify(r));
 if(out) await page.screenshot({path:`${out}/${s}.png`});
}
await b.close();
