'use strict';
const assert=require('node:assert/strict');
const browserCheck=require('./browser.js');
const targets=process.argv.slice(2);
browserCheck(targets.length?targets:['source','offline'],async(page,mode,dir)=>{
  await page.evaluate(async()=>{
    developerMode(true);
    await Promise.all(Object.values(art).filter(a=>a instanceof Image).map(a=>a.decode()));
  });
  for(const boss of ['oni','vesper','redline','deadair']){
    const result=await page.evaluate(boss=>{
      begin({boss,mode:'standard'},true);
      const cache=view.hit.image;
      begin({boss,mode:'standard'},true);
      if(boss==='oni'){
        duel.event({type:'rhythm',args:[[0,1,3,4,7]]});
        duel.rhythm.time=1;
      }
      const c=view.c,draw=c.drawImage;
      let copies=0,filtered=0;
      c.drawImage=function(image,...args){
        if(image===cache)copies++;
        if(this.filter!=='none')filtered++;
        return draw.call(this,image,...args);
      };
      try{
        view.paint(duel);
        const idle=copies;
        duel.b.flash=.11;
        view.paint(duel);
        return {idle,copies,filtered,reused:cache===view.hit.image};
      }finally{c.drawImage=draw}
    },boss);
    // Both moving gauntlets and the torso must use the same prepared image.
    assert.deepEqual(result,{idle:0,copies:boss==='oni'?3:1,filtered:0,reused:true},boss);
    await page.screenshot({path:dir+'/'+mode+'-'+boss+'-flash.png'});
  }
  console.log(mode,'all four combat flashes and retry reuse OK');
},{viewport:{width:1912,height:948}}).catch(e=>{console.error(e);process.exitCode=1});
