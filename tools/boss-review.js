'use strict';
const browserCheck=require('./browser.js');
const {report}=require('./replay.js');
const {t,target,tell,start,end}=report(process.argv.slice(2));
const focus=target??start;
const ticks=new Set([Math.max(0,(tell?.tick??focus)-1),tell?.tick,start,focus-12,focus-1,focus,end]);
browserCheck(['source'],async(page,mode,dir)=>{
  await page.evaluate(async tape=>{
    developerMode(true);
    await document.fonts.ready;
    await Promise.all(Object.values(art).filter(a=>a instanceof Image).map(a=>a.decode()));
    await openReview(tape);
    $('inspect').click();
    $('hitboxes').click();
  },t);
  for(const n of ticks){
    if(n===undefined||n<0)continue;
    await page.evaluate(tick=>seekReview(tick),n);
    await page.screenshot({path:dir+'/'+t.initial.boss+'-'+String(n).padStart(6,'0')+'.png'});
  }
}).catch(e=>{console.error(e);process.exitCode=1});
