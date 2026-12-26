'use strict';
{
  const P=typeof module==='undefined'?Patterns:require('../../engine/patterns.js');
  const Base=typeof module==='undefined'?RailStage:require('./attacks.js').Stage;
  // Four Crossings per Run. A second destination replaces the first Tell
  // after 1.5 counts, leaving one full second to follow the new cyan track.
  const switchback=[
    {period:4,lead:2.5,lane:1},
    {period:5,lead:3.25,lane:0},
    {period:6,lead:4.25,lane:2},
    {period:6,lead:4.5,lane:1,change:0},
    {period:4,lead:2.5,lane:1},
    {period:5,lead:3.25,lane:2},
    {period:6,lead:4.5,lane:1,change:2},
    {period:6,lead:4.25,lane:0}
  ];
  // One track per tap pair. Finish the fakeout before announcing the sweep.
  const sweep=[0,1,2,1,0].map((lane,index)=>({period:3,lead:1.75,lane,index}));
  const secondRun=[sweep,[{period:6,lead:4.5,lane:2,change:1},...sweep]];
  function schedule(p,route){
    const [taps,cross]=p.moves;
    let count=Math.round(cross.at*3);
    p.moves=[taps,...route.map(({period,lead})=>{
      const at=count/3;
      count+=period;
      return {...cross,at,period,lead,repeat:1};
    })];
  }
  class Track extends Base{
    get sweepRoute(){return sweep}
    express(d){
      const {tick}=this;
      this.hot=this.crossing=false;
      d.b.x=640+Math.sin(tick/280)*245;
      if(d.tailTicks!==undefined){
        this.warmup=0;
        this.pos+=1/40;
        if(d.rhythm)d.rhythm.time=this.pos/3;
        return;
      }
      const {p,local}=d.stageSlot();
      const step=Math.floor(local/40);
      this.pos=local/40;
      const taps=p.moves.find(m=>m.kind==='taps');
      const cross=p.moves.find(m=>m.kind==='cross'&&local>=Math.round(m.at*120)&&local<Math.round(m.at*120)+m.period*40*m.repeat);
      this.warmup=cross?.track||0;
      if(!local){
        if(!this.warmup){
          this.bar++;
          delete this.sweep;
          this.break=!taps;
          d.markAttack(this.break?'break':'run',this.bar);
          this.combo=0;
          this.results={};
          this.patternTaps=taps?.notes||'';
          this.tapStart=taps?Math.round(taps.at*3):0;
          if(taps){
            const notes=[...taps.notes].flatMap((key,i)=>key==='-'?[]:[i]);
            d.rhythm={attack:d.attackId,train:true,externalClock:true,sound:'spark',miss:'spark',
              beats:notes.map(i=>(this.tapStart+i)*(1/3)),time:0,index:0,count:2,results:[],taps:notes};
            if(taps.notes.includes('K'))d.rhythm.slots=notes.map(i=>({key:taps.notes[i]}));
          }
        }
      }
      for(const m of p.moves){
        if(Math.round(m.at*120)!==local)continue;
        if(m.kind==='fan'){
          d.markAttack('fan',tick);
          const {x,y}=d.b,aim=Math.atan2(d.p.y-y,d.p.x-x);
          for(let i=0;i<m.count;i++){
            const offset=i-(m.count-1)/2;
            d.fire(x,y,aim+offset*m.spread,m.speed,offset?7:11);
          }
          d.emit('ring',{x,y});
        }
        if(m.tell)d.event({type:'special',args:[m.kind==='K'?'redirect':'vault',m.tell]});
      }
      if(d.rhythm)d.rhythm.time=this.pos*(1/3);
      if(!this.warmup){
        if(!local&&this.firstRun===undefined)this.firstRun=tick;
        if(!(local%40))d.emit('pulse',{n:Math.floor((tick-this.firstRun)/40),key:taps?taps.notes[step-this.tapStart]:null,break:this.break,phase:this.phase});
      }
      if(cross){
        const since=((local-Math.round(cross.at*120))%(cross.period*40))/40;
        let route;
        if(!since&&!this.warmup){
          const id=d.arrangement.id;
          if(id==='redline-switchback')route=switchback[this.crossings%switchback.length];
          if(id==='redline-sweep-'+this.phase){
            if(this.bar%3===1)route=secondRun[this.phase][p.moves.indexOf(cross)-1];
            else if(this.phase)route=switchback[p.moves.indexOf(cross)-1];
            if(route?.index!==undefined){
              this.sweep=route.index;
              if(!this.sweep)d.emit('railSweep',{});
            }
          }
        }
        this.cross(d,since,cross.period,cross.lead,route);
      }
    }
  }
  P.adapters.redline={
    Stage:Track,eighth:1/3,opening:n=>n?0:2,
    publicProfile(mode,version){
      const profile=P.original('redline');
      if(mode==='standard'){
        profile.id='standard-redline';
        for(const phase of profile.phases){
          const [first,second,rest]=phase.slots.slice(phase.opening);
          // Shift the Crossing Tells against the same kick, snare and Rest.
          // Share IDs across both Slots so draw can avoid the previous Run.
          const runs=[1,2,3].map(count=>{
            const p=structuredClone(first.phrase);
            p.moves.find(m=>m.kind==='cross').at=count/3;
            return {...p,id:phase.id+'-run-'+count,types:'run'};
          });
          first.type=second.type='run';
          first.pool=runs;
          second.pool=structuredClone(runs);
          rest.type='break';
          // Widen, hold or tighten the three Fans at the same firing speed.
          rest.pool=[[.14,.16,.18],[.16,.16,.16],[.18,.16,.14]].map((spreads,i)=>{
            const p=structuredClone(rest.phrase);
            p.moves.filter(m=>m.kind==='fan').forEach((m,j)=>m.spread=spreads[j]);
            return {...p,id:phase.id+'-break-'+i,types:'break'};
          });
        }
      }
      // Earlier public replays and the editable Original retain the J J score.
      if(version!==58516779&&version!==1914890854){
        // Pin both pre-sweep public profiles for recordings.
        const quick=version!==2037490301&&version!==1789018754;
        profile.phases.forEach((phase,n)=>{
          if(!quick&&!n)return;
          phase.id=quick?'redline-sweep-'+n:'redline-switchback';
          phase.slots.slice(phase.opening,phase.opening+2).forEach((slot,i)=>{
            const route=quick&&i?secondRun[n]:n?switchback.slice(i*4,i*4+4):null;
            for(const p of [slot.phrase,...slot.pool]){
              if(n)p.moves[0].notes='JK-'.repeat(6);
              if(route)schedule(p,route);
            }
          });
        });
      }
      return P.validate('redline',0,'profile',profile);
    },
    catalog:{taps:{notes:['JJ-'.repeat(6)]},cross:{period:[6,2,12,1],lead:[3.25,.5,10,.025],repeat:[1,1,12,1],track:[0,[0,1,2]]},
      fan:{count:[13,1,39,1],speed:[394,100,850,1],spread:[.16,.01,.8,.001]},K:P.spec.K,L:P.spec.L},
    check(p,check,draft){
      if(draft)return;
      const taps=p.moves.filter(m=>m.kind==='taps');
      check(taps.length<=1&&(!taps.length||Math.abs(taps[0].at*3-Math.round(taps[0].at*3))<1e-6),'track');
      for(const m of p.moves)if(m.kind==='cross')
        check(m.lead<m.period&&(!m.track||(!m.at&&m.repeat===1&&p.moves.length===1)),'track');
    },
    source(n){
      const warm=n?[]:[1,2].map(track=>({duration:2,moves:[{kind:'cross',at:0,period:6,repeat:1,lead:track===1?4:3.25,track}]}));
      const runs=[0,1].map(()=>({duration:8,moves:[{kind:'taps',at:1,notes:'JJ-'.repeat(6)},
        {kind:'cross',at:(n?1:2)/3,period:n?4:6,repeat:n?5:3,lead:n?2.5:3.25,track:0}]}));
      return [...warm,...runs,{duration:4,moves:[...[0,2,4].map(i=>({kind:'fan',at:i/3,count:13,speed:394,spread:.16})),
        {kind:n?'L':'K',at:7/3,tell:.9}]}];
    }
  };
}
