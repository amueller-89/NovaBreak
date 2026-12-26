'use strict';
// Eighth notes at 90 BPM. Use whole ticks for the score and lane changes.
const RAIL_TICKS=40;
const RAIL_COUNT=RAIL_TICKS/120;
const OPENING_TRACKS=[1,2];
const CROSSING_COUNTS=6;
const RAILS=[330,460,590];
const LANE=RAILS[1]-RAILS[0];
const TAPS='JJ-'.repeat(6);
// The two impacts start with the same skid. At the second, the coupling gives way.
const RAIL_SKID=[[.18,'railGrind'],[.82,'railStrain']];
const RAIL_TITLE=2.15;
const RAIL_CUES={
  entrance:[[.52,'railBeacon'],[1.14,'railRush'],[1.77,'railBrake'],[RAIL_TITLE,'railTitle'],[3.56,'railPull']],
  change:[...RAIL_SKID,[1.9,'railLanding'],[2.27,'railGrip']],
  wreck:[...RAIL_SKID,[1.31,'railSnap'],[1.65,'railCrash'],[2.04,'railRupture']]
};
const RAIL_BREAKUP=2.4;

class RailStage{
  constructor(phase){
    this.rail=true;
    this.phase=phase;
    this.tick=0;
    this.pos=0;
    this.bar=-1;
    this.combo=0;
    this.safe=2;
    this.crossings=0;
  }
  advance(d){
    this.express(d);
    this.tick++;
  }
  prompt(d){
    if(this.bar<0)return null;
    if(this.break)return d.special?.kind||'parry';
    const r=d.rhythm;
    return r?.slots?.[r.index]?.key==='K'?'redirect':r?'parry':null;
  }
  unsafe(p){
    return RAILS.some((y,i)=>i!==this.safe&&Math.abs(p.y-y)<=LANE/2+p.core);
  }
  // The Tell spans the track. Only the moving car can hit the Core.
  carriage(i){
    if(!this.hot||i===this.safe)return null;
    const dir=i<this.safe?this.dir:-this.dir;
    const w=344,h=104;
    const x=640+dir*(this.passage-.5)*(1280+w+96);
    return {x,y:RAILS[i],dir,w,h};
  }
  contact(p){
    return RAILS.some((_,i)=>{
      const car=this.carriage(i);
      if(!car)return false;
      const dx=Math.max(0,Math.abs(p.x-car.x)-car.w/2);
      const dy=Math.max(0,Math.abs(p.y-car.y)-car.h/2);
      return dx*dx+dy*dy<=p.core*p.core;
    });
  }
  roll(p){
    const y=Math.sign(p.vy);
    return {x:p.x,y:p.y,dx:y?0:Math.sign(p.vx||p.face)*LANE,dy:y*LANE,left:.2,duration:.2};
  }
  railCues(d,scene,t,dt){
    for(const [at,name] of RAIL_CUES[scene]){
      if(t-dt<at-1e-8&&t>=at-1e-8)d.emit(name,{});
    }
  }
  origin(b,s){
    if(s.kind!=='redirect')return b;
    return {x:b.x+this.dir*(this.hot?76:119),y:b.y+3};
  }
  canRedirectRolling(d){
    return d.rhythm?.train&&d.rhythm.slots?.[d.rhythm.index]?.key==='K';
  }
  startRoll(d){
    const p=d.p;
    if(p.action&&p.action!=='parry'&&!(p.action==='redirect'&&this.canRedirectRolling(d)))return false;
    p.railRoll=this.roll(p);
    p.cd.roll=d.cooldown.roll;
    d.stats.rolls++;
    d.emit('roll',p);
    return true;
  }
  moveRoll(p,dt){
    const r=p.railRoll;
    r.left-=dt;
    const progress=Math.min(1,1-r.left/r.duration);
    p.x=Math.max(38,Math.min(1242,r.x+r.dx*progress));
    p.y=Math.max(304,Math.min(618,r.y+r.dy*progress));
    if(r.left<1e-8)p.railRoll=null;
  }
  wreck(d,dt){
    const q=d.death;
    q.time+=dt;
    this.railCues(d,'wreck',q.time,dt);
    if(q.time>=RAIL_BREAKUP-1e-8){
      d.state='won';
      d.emit('shatter',{x:640+q.dir*166,y:346,train:true});
    }
  }
  express(d){
    d.b.x=640+Math.sin(this.tick/280)*245;
    this.hot=false;
    this.crossing=false;
    const count=Math.floor(this.tick/RAIL_TICKS);
    const sub=this.tick%RAIL_TICKS;
    // Two six-count Crossings before the first Run only. Finish on the
    // starting track so the regular Loop keeps its original lane order.
    const n=count-(this.phase?0:OPENING_TRACKS.length*CROSSING_COUNTS);
    this.warmup=n<0?Math.floor(count/CROSSING_COUNTS)+1:0;
    if(this.warmup){
      this.pos=count+sub/RAIL_TICKS;
      this.cross(d,this.pos%CROSSING_COUNTS,CROSSING_COUNTS,this.warmup===1?4:3.25);
      return;
    }
    // Two long runs, then a short passage of ordinary fans.
    const cycle=n%60,step=cycle%24;
    this.pos=step+sub/RAIL_TICKS;
    if(!sub){
      if(!step){
        this.bar++;
        this.break=cycle===48;
        d.markAttack(this.break?'break':'run',this.bar);
        this.combo=0;
        this.results={};
        if(!this.break){
          const taps=Array.from(TAPS,(key,i)=>key==='J'?i:-1).filter(i=>i>=0);
          d.rhythm={attack:d.attackId,train:true,externalClock:true,sound:'spark',miss:'spark',beats:taps.map(i=>(3+i)*RAIL_COUNT),time:0,index:0,count:2,results:[],taps};
        }
      }
      if(this.break){
        if([0,2,4].includes(step)){
          d.markAttack('fan',this.tick);
          const {x,y}=d.b,aim=Math.atan2(d.p.y-y,d.p.x-x);
          for(let i=-6;i<=6;i++)d.fire(x,y,aim+i*.16,394,i?7:11);
          d.emit('ring',{x,y});
        }
        if(step===7)d.event({type:'special',args:[this.phase?'vault':'redirect',.9]});
      }
    }
    if(d.rhythm)d.rhythm.time=this.pos*RAIL_COUNT;
    if(!sub)d.emit('pulse',{n,key:this.break?null:TAPS[step-3],break:this.break,phase:this.phase});
    if(this.break)return;
    const period=this.phase?4:CROSSING_COUNTS;
    const since=this.pos-(this.phase?1:2);
    if(since<0||since>=(this.phase?20:18))return;
    this.cross(d,since%period,period,this.phase?2.5:3.25);
  }
  cross(d,local,period,lead,route){
    this.crossing=true;
    if(local===0){
      if(this.warmup){
        this.safe=OPENING_TRACKS[this.warmup-1];
        this.dir=1;
      }else{
        this.safe=route?.lane??[1,0,1,2][this.crossings%4];
        if(route?.change!==undefined)this.switchTarget=route.change;
        this.crossings++;
        this.dir=this.crossings%2?1:-1;
      }
      this.crossingId=d.markAttack('crossing',this.tick);
      d.emit('crossing',{dir:this.dir,opening:!!this.warmup});
    }
    if(this.switchTarget!==undefined&&local===1.5){
      this.safe=this.switchTarget;
      delete this.switchTarget;
      this.switchTick=this.tick;
      d.emit('railSwitch',{lane:this.safe});
    }
    this.warning=Math.max(0,1-local/lead);
    this.hot=local>=lead;
    this.passage=(local-lead)/(period-lead);
    if(this.hot){
      if(local===lead)d.emit('depart',{dir:this.dir});
      if(d.constructor.legacyRail?this.unsafe(d.p):this.contact(d.p))d.hurt('rail',this.crossingId);
    }
  }
}
const RailFight={
  titleAt:RAIL_TITLE,Stage:RailStage,resultsDelay:1.1,homeY:590,
  start(d,change){
    d.p.y=this.homeY;
    if(change)d.stage.dir=change.dir;
  },
  break(d){
    d.change.dir=d.stage.dir||1;
    d.stage.hot=d.stage.crossing=false;
  },
  entrance(d,before,t){d.stage.railCues(d,'entrance',t,t-before)},
  recover(d,t,dt){d.stage.railCues(d,'change',t,dt)},
  judged(d,r){d.stage.results[r.taps[r.index]]=r.results.at(-1)},
  finish(d){
    d.death.dir=d.stage.dir||1;
    d.stage.hot=d.stage.crossing=false;
    d.p.railRoll=null;
    d.p.guard=d.p.vx=d.p.vy=0;
    d.emit('railWreck',d.b);
  },
  ending(d,dt){d.stage.wreck(d,dt)}
};
if(typeof module!=='undefined')module.exports=RailFight;
