'use strict';
const fs=require('node:fs');
const {BOSSES}=require('../engine/registry.js');
const browserCheck=require('./browser.js');
const {read}=require('./replay.js');
const target=process.argv[2]||'all';
const runs=(target==='all'?Object.keys(BOSSES):[target]).map(id=>
  Object.hasOwn(BOSSES,id)?JSON.parse(fs.readFileSync('tests/fixtures/'+id+'.json')):read(id));
browserCheck(['source'],async page=>{
  for(const run of runs){
    const summary=await page.evaluate(async({run,at})=>{
      const tape=run.format?run:(()=>{
        const {boss,steps,inputs}=run;
        const log=new Timeline({record:true,build:NOVA_BUILD,simulation:NOVA_SIM});
        const d=new Duel(undefined,{boss,timeline:log});
        let next=0,x=0,y=0;
        for(let i=0;i<steps;i++){
          if(inputs[next]?.[0]===i){
            const [,dx,dy,k]=inputs[next++];x=dx;y=dy;if(k)d.act(k);
          }
          d.step(RULES.step,x,y);
        }
        return log.tape(d);
      })();
      const reader=new Replay(tape,NOVA_SIM,{inspect:true});
      const events=reader.log.events,boss=tape.initial.boss;
      const offsets=events.filter(e=>e.type==='impact').map(e=>{
        const cue=events.find(c=>c.type==='cue'&&c.attack===e.attack);
        if(!cue||cue.tick>e.tick)throw Error('Missing or late cue at '+e.tick);
        return [e.tick,Math.round((e.tick-cue.tick)*1000/120)];
      });
      const recovery=at??events.filter(e=>e.type==='station')[1]?.tick??
        events.find(e=>e.type==='phaseBreak')?.tick??Math.floor(tape.ticks/2);
      if(!Number.isInteger(recovery)||recovery<0||recovery>tape.ticks)throw Error('Invalid seek tick');
      async function render(start,seconds,music){
        const secondsToMix=Math.min(seconds,(tape.ticks-start)/120)+2;
        const ctx=new OfflineAudioContext(2,Math.ceil(24000*secondsToMix),24000);
        if(music)await BOSSES[boss].Track.prepare?.(ctx);
        const a=new Soundtrack({sound:true,music});
        let now=0;
        a.ctx=new Proxy(ctx,{get(o,key){
          if(key==='currentTime')return now;
          const v=o[key];return typeof v==='function'?v.bind(o):v;
        }});
        a.out=ctx.createGain();a.out.connect(ctx.destination);
        a.volume();a.restart(boss,tape.initial.phase);a.playing=true;
        const d=reader.seek(start,(name,e)=>a.effect(name,e));
        if(start){
          const old=a.out;
          a.resync(d);
          if(a.out===old||a.track.phase!==d.phase)throw Error('Stale mix');
          if(boss==='deadair'&&d.state==='fight'&&!d.held&&!a.track.stationBus)throw Error('No Live bus');
          if(a.track.interval&&!(a.track.next>=0&&a.track.next<=a.track.interval))throw Error('Beat drift');
        }else if(d.state==='intro')a.effect('intro',{boss,phase:d.phase});
        for(let i=0;i<seconds*120;i++){
          now=i/120;
          if(!reader.step())break;
          a.sync(d);
          if(i%5===0)a.schedule();
        }
        const buf=await ctx.startRendering();
        let peak=0,sum=0;
        for(let c=0;c<2;c++)for(const value of buf.getChannelData(c)){
          peak=Math.max(peak,Math.abs(value));sum+=value*value;
        }
        if(!Number.isFinite(peak)||peak>=1)throw Error(boss+' invalid peak '+peak);
        if(!run.format&&peak<.001)throw Error('Silent fixture');
        return {start,music,peak:+peak.toFixed(4),rms:+Math.sqrt(sum/(2*buf.length)).toFixed(4)};
      }
      return {boss,cueToImpactMs:offsets,mixes:[await render(0,150,true),await render(0,150,false),
        await render(recovery,8,true)]};
    },{run,at:process.argv[3]===undefined?null:Number(process.argv[3])});
    console.log(JSON.stringify(summary));
  }
}).catch(e=>{console.error(e);process.exitCode=1});
