const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1500,height:1000},deviceScaleFactor:2});
await p.goto('file://'+process.cwd()+'/mockups.html');await p.waitForTimeout(400);
const names=['1-today','2-session-actions','3-week','4-new-goal','5-commitments','6-weekly-review'];
const w=await p.$$('.wrap');for(let i=0;i<w.length;i++)await w[i].screenshot({path:names[i]+'.png'});
await b.close();})();
