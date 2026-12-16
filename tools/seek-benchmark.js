'use strict';
const browserCheck=require('./browser.js');
browserCheck(['source'],async page=>{
  const session=await page.context().newCDPSession(page);
  for(const rate of [1,4]){
    await session.send('Emulation.setCPUThrottlingRate',{rate});
    console.log('Chrome CPU slowdown',rate,await page.evaluate(()=>{
      const now=()=>performance.now();
      function simulate(record){
        const timeline=record?new Timeline({record,build:NOVA_BUILD,simulation:NOVA_SIM}):null;
        const d=new Duel(undefined,{timeline,boss:'deadair',infiniteHealth:true});
        while(d.tick<72000)d.step(1/120);
        return d;
      }
      simulate(false);
      const a=now();simulate(false);
      const b=now(),d=simulate(true),c=now();
      const tape=d.timeline.tape(d);
      const start=now(),r=new Replay(tape,NOVA_SIM,{inspect:true}),ready=now();
      const times=[];
      for(let i=0;i<120;i++){
        const t=now();
        r.seek((i*6271)%72000);
        times.push(now()-t);
      }
      times.sort((a,b)=>a-b);
      return {baseMs:b-a,recordMs:c-b,indexMs:ready-start,medianMs:times[60],p95Ms:times[114],
        snapshots:r.log.snapshots.length,serializedCacheBytes:JSON.stringify(r.log.snapshots).length,
        fileBytes:JSON.stringify(tape).length};
    }));
  }
}).catch(e=>{console.error(e);process.exitCode=1});
