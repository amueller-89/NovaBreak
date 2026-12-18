'use strict';
// Profiles embed their dependencies. IDs track lineage, never a live lookup.
const Patterns=(()=>{
  const roster=typeof module==='undefined'?BOSSES:require('./registry.js').BOSSES;
  const copy=typeof module==='undefined'?PATTERN_TEXT:require('../text/patterns.js');
  const adapters={};
  const tags=s=>s.split(',').map(t=>t.trim().toLowerCase()).filter(Boolean);
  const slot=phrase=>({phrase,type:'',avoid:true,pool:[]});
  const candidates=s=>s.type?s.pool:[s.phrase];
  function draw(d,phase){
    const sequence=[];
    let at=0;
    phase.slots.forEach((s,i)=>{
      if(d.loop&&i<phase.opening)return;
      let p=s.phrase;
      if(s.type){
        const all=s.pool.filter(q=>!s.avoid||q.id!==d.lastPhrase);
        const pool=all.length?all:s.pool;
        const id=d.choose([d.phase,d.loop,i].join('/'),pool.flatMap(q=>Array(q.weight).fill(q.id)));
        p=pool.find(q=>q.id===id);
      }
      sequence.push({i,at,p});
      at+=p.duration;
      d.lastPhrase=p.id;
    });
    return sequence;
  }
  function original(boss){
    const b=roster[boss],a=adapters[boss];
    return {boss,id:'original-'+boss,name:copy.original,tags:'',phases:b.hp.map((hp,n)=>{
      const id=boss+'-'+n;
      const slots=a.source(n,b.fight).map((part,i)=>slot({id:id+'-'+i,name:copy.names[boss][n][i],
        tags:'',types:'',weight:1,wait:false,...part}));
      return {id,name:b.plate(n),tags:'',hp,opening:a.opening?.(n)||0,slots};
    })};
  }
  const spec={
    move:{x:[640,120,1160,1],travel:[1.1,.1,10,.01]},
    K:{tell:[1,.36,5,.01]},L:{tell:[1.16,.36,5,.01]},
    fan:{count:[11,1,39,1],speed:[330,100,850,1],spread:[.15,.01,.8,.001]}
  };
  const make=(a,kind,at=0)=>({kind,at,...Object.fromEntries(Object.entries(a.catalog[kind]).map(([k,v])=>[k,v[0]]))});
  const eighth=(a,p)=>a.eighth instanceof Function?a.eighth(p):a.eighth;
  function span(m,n){
    if(m.kind==='duet')return n?7.4:4.9;
    if(m.kind==='rhythm')return (m.notes.lastIndexOf('J')+4)*30/132+.26;
    if(m.kind==='taps')return m.notes.length/3;
    if(m.kind==='cross')return m.period*m.repeat/3;
    return m.tell||m.travel||(m.repeat-1)*m.interval||0;
  }
  const end=(p,n)=>Math.max(0,...p.moves.map(m=>m.at+span(m,n)));
  // Keep the original binary floating point time at authored tick boundaries.
  function scoreSource(events,cuts,convert){
    return cuts.map((start,i)=>{
      const stop=cuts[i+1]??events.at(-1).time;
      const group=events.filter(e=>e.time>=start&&e.time<stop);
      const moves=[];
      for(const e of group){
        const [v,w,x]=e.args,at=e.time-start;
        if(e.type==='special')moves.push({at,kind:v==='redirect'?'K':'L',tell:w,...(x?{gate:x}:{})});
        else if(e.type==='move')moves.push({at,kind:'move',x:v,travel:w});
        else convert(moves,e,at);
      }
      return {duration:stop-start,moves};
    });
  }
  function compile(d){
    const a=adapters[d.boss],events=[],base=d.fight.score(d.phase);
    const add=(time,type,...args)=>{
      const same=base.find(e=>e.type===type&&Math.abs(e.time-time)<1e-10);
      events.push({time:same?.time??time,type,args});
    };
    for(const {at,p} of d.sequence){
      for(const m of p.moves){
        const t=at+m.at;
        if(m.kind==='move')add(t,'move',m.x,m.travel);
        else if(['K','L'].includes(m.kind))add(t,'special',m.kind==='K'?'redirect':'vault',m.tell,...(m.gate?[m.gate]:[]));
        else a.emit(add,m,t);
      }
      if(p.wait)add(at+p.duration,'barrier');
    }
    const last=d.sequence.at(-1);
    add(last.at+last.p.duration,'loop');
    return events.sort((a,b)=>a.time-b.time);
  }
  // Evaluate every join, including the last slot back to the first loop slot.
  function warning(phase,index){
    const following=phase.slots[index+1]||phase.slots[phase.opening];
    let carry=false;
    for(const p of candidates(phase.slots[index])){
      const counters=p.moves.filter(m=>m.tell).sort((a,b)=>a.at-b.at);
      const last=counters.at(-1);
      if(counters.some((m,i)=>m.tell<.55||i&&m.at-counters[i-1].at-counters[i-1].tell<.06))return 'tight';
      for(const q of candidates(following)){
        if(last&&q.moves.some(m=>m.tell&&p.duration+m.at-last.at-last.tell<.08))return 'tight';
      }
      if(p.moves.some(m=>['fan','silk','ring','bloom','petals','scales'].includes(m.kind)&&m.at+span(m,0)+2>p.duration))carry=true;
    }
    return carry?'linger':'';
  }
  const keys=(o,list)=>o&&Object.getPrototypeOf(o)===Object.prototype&&Object.keys(o).every(k=>list.includes(k));
  function validate(boss,n,kind,data,{draft=false}={}){
    const a=adapters[boss],fail=code=>{throw Error(code)},check=(ok,code='invalid')=>{if(!ok)fail(code)};
    check(Object.hasOwn(roster,boss)&&[0,1].includes(n)&&['profile','phase','phrase'].includes(kind));
    const text=(s,len=160)=>typeof s==='string'&&s.length<=len;
    const int=(v,lo,hi)=>Number.isInteger(v)&&v>=lo&&v<=hi;
    const named=(o,extra)=>{
      check(keys(o,['id','name','tags',...extra])&&text(o.id,80)&&/^[\w-]+$/.test(o.id)&&text(o.tags,500)&&text(o.name));
      check(draft||o.name.trim(),'unnamed');
    };
    let budget=0;
    const phrase=(p,i)=>{
      named(p,['duration','moves','types','weight','wait',...(boss==='deadair'?['channel']:[])]);
      check(text(p.types)&&int(p.weight,1,20)&&typeof p.wait==='boolean'&&Array.isArray(p.moves)&&p.moves.length<=100);
      check(Number.isFinite(p.duration)&&p.duration>=.25&&p.duration<=90,'length');
      check(draft||p.moves.length,'empty');
      let cost=0;
      for(const m of p.moves){
        check(typeof m.kind==='string'&&Object.hasOwn(a.catalog,m.kind)&&Number.isFinite(m.at)&&m.at>=0&&m.at<=90);
        const spec=a.catalog[m.kind];
        check(keys(m,['at','kind',...Object.keys(spec)]));
        for(const [k,[v,min,max,step]] of Object.entries(spec)){
          if(k==='notes')check(text(m[k],32)&&m[k].length>=1&&
            (m.kind==='duet'?/^[JK-]{8}$/:m.kind==='taps'?/^[JK-]+$/:/^[J-]+$/).test(m[k])&&(draft||/[JK]/.test(m[k])),'notes');
          else if(Array.isArray(min))check(min.includes(m[k]));
          else check(Number.isFinite(m[k])&&m[k]>=min&&m[k]<=max&&(step!==1||Number.isInteger(m[k])),'range');
        }
        cost+=m.repeat||1;
      }
      budget+=cost;
      check(budget<=3500&&cost<=200,'budget');
      if(!draft){
        check(end(p,i)<=p.duration+1e-7&&p.moves.every(m=>m.at<p.duration),'length');
        check(cost<=24*p.duration+4,'budget');
        const occupied={};
        for(const m of [...p.moves].sort((a,b)=>a.at-b.at)){
          const key=['K','L'].includes(m.kind)?'special':m.kind;
          if(!['special','lanes','move','rhythm','duet','cross','taps'].includes(key))continue;
          check(!(occupied[key]>m.at+1e-7),'overlap');
          occupied[key]=m.at+span(m,i)+(key==='lanes'?.48:0);
        }
      }
      a.check?.(p,check,draft);
    };
    const phase=(f,i)=>{
      named(f,['hp','slots','opening']);
      check(int(f.hp,1,9999)&&Array.isArray(f.slots)&&f.slots.length<=48&&int(f.opening,0,Math.max(0,f.slots.length-1)));
      check(draft||f.slots.length,'empty');
      let seconds=0;
      for(const s of f.slots){
        check(keys(s,['phrase','type','pool','avoid'])&&text(s.type)&&Array.isArray(s.pool)&&s.pool.length<=24&&typeof s.avoid==='boolean');
        phrase(s.phrase,i);
        check(draft||!s.type||s.pool.length,'pool');
        check(new Set(s.pool.map(p=>p.id)).size===s.pool.length);
        for(const p of s.pool){
          phrase(p,i);
          check(draft||tags(p.types).includes(s.type),'pool');
        }
        seconds+=Math.max(0,...candidates(s).map(p=>p.duration));
        check(draft||seconds<=600,'budget');
      }
    };
    if(kind==='phrase')phrase(data,n);
    if(kind==='phase')phase(data,n);
    if(kind==='profile'){
      named(data,['boss','phases']);
      check(data.boss===boss&&Array.isArray(data.phases)&&data.phases.length===2);
      data.phases.forEach(phase);
    }
    return data;
  }
  return {adapters,slot,draw,candidates,warning,original,spec,make,eighth,span,end,compile,scoreSource,validate,tags};
})();
if(typeof module!=='undefined'){
  module.exports=Patterns;
  for(const folder of require('./registry.js').BOSS_FOLDERS)require('../bosses/'+folder+'/patterns.js');
}
