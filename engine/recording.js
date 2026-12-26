'use strict';
// Untrusted input is validated before any commands reach a Duel.
const Recording={
  maxBytes:16*1024*1024,
  maxTicks:120*60*60,
  supports(format){return format===1||format===2},
  parse(text,simulation){
    if(typeof text!=='string'||text.length>this.maxBytes||new TextEncoder().encode(text).length>this.maxBytes)throw Error('size');
    let t;
    try{t=JSON.parse(text)}catch{throw Error('invalid')}
    const roster=typeof module==='undefined'?BOSSES:require('./registry.js').BOSSES;
    const check=ok=>{if(!ok)throw Error('invalid')};
    const int=(n,max=0xffffffff)=>Number.isInteger(n)&&n>=0&&n<=max;
    const fields=(o,keys)=>check(o&&typeof o==='object'&&!Array.isArray(o)&&
      Object.keys(o).length===keys.split(' ').length&&keys.split(' ').every(k=>Object.hasOwn(o,k)));
    const reader=typeof module==='undefined'?Replay:require('./replay.js');
    if(!this.supports(t?.format)||!reader.compatible(t.simulation,simulation))throw Error('version');
    const rules=reader.versions.rulesFor(t.simulation);
    const schema=typeof module==='undefined'?tuningFor:require('./rules.js').tuningFor;
    const tuning=schema(rules.frozenSnap?null:t.initial?.boss);
    const settings=o=>{
      if(rules.omitDefaultLives&&o&&!Object.hasOwn(o,'lives'))o={...o,lives:2};
      fields(o,Object.keys(tuning).join(' '));
      for(const [k,[,min,max,step]] of Object.entries(tuning))check(Number.isFinite(o[k])&&o[k]>=min&&o[k]<=max&&o[k]%step===0);
    };
    fields(t,'format simulation decisions checks final build initial commands hits ticks end'+(t.format===2?' afterHit':''));
    check(typeof t.build==='string'&&t.build.length<=80&&int(t.final));
    if(!int(t.ticks,this.maxTicks))throw Error('size');
    const init=t.initial;
    const custom=Object.hasOwn(init,'pattern');
    const builtIn=Object.hasOwn(init,'mode');
    fields(init,'seed boss phase practice retry infiniteHealth tuning'+(custom?' pattern':builtIn?' mode profileVersion':''));
    if(builtIn)check(rules.publicModes&&
      ['standard','story'].includes(init.mode)&&int(init.profileVersion));
    if(custom){
      check(init.practice===true);
      try{
        const simulation=typeof module==='undefined'?PatternDuel:require('./pattern-duel.js');
        simulation.verify(init.pattern,init.boss,init.phase);
      }catch{throw Error('invalid')}
    }
    check(int(init.seed)&&typeof init.boss==='string'&&Object.hasOwn(roster,init.boss)&&int(init.phase,1));
    for(const k of ['practice','retry','infiniteHealth'])check(typeof init[k]==='boolean');
    settings(init.tuning);
    const rows=(list,max,callback)=>{
      check(Array.isArray(list)&&list.length<=max);
      let prev=-1,count=0;
      for(const row of list){
        check(Array.isArray(row)&&int(row[0],t.ticks)&&row[0]>=prev);
        count=row[0]===prev?count+1:1;
        check(count<=256);
        prev=row[0];
        callback(row);
      }
    };
    const log=typeof module==='undefined'?Timeline:require('./timeline.js');
    const action=a=>log.actions.includes(a);
    const axis=x=>Number.isFinite(x)&&Math.abs(x)<=2.001;
    rows(t.commands,500000,([,name,...args])=>{
      const [a,b,c]=args,n=args.length;
      switch(name){
        case 'act':check(n===1&&action(a));break;
        case 'press':
          check(n===3&&action(a)&&axis(b)&&axis(c)||n===4&&a==='roll'&&b===0&&c===0&&args[3]===true);
          break;
        case 'move':check(n===2&&axis(a)&&axis(b));break;
        case 'tune':check(n===1);settings(a);break;
        case 'setInfiniteHealth':check(n===1&&typeof a==='boolean');break;
        case 'setBossHP':check(n===1&&int(a,9999)&&a>0);break;
        case 'releaseNameplate':case 'clearBuffer':case 'takeControl':check(n===0);break;
        default:throw Error('invalid');
      }
    });
    const label=v=>typeof v==='string'&&v.length<=160;
    rows(t.checks,Math.ceil(t.ticks/240)+2,row=>check(row.length===2&&int(row[1])));
    rows(t.hits,20000,row=>check(row.length===3&&label(row[1])&&(row[2]===null||label(row[2]))));
    rows(t.decisions,100000,row=>check(row.length===3&&label(row[1])&&
      (Number.isFinite(row[2])||label(row[2])||typeof row[2]==='boolean')));
    const e=t.end;
    fields(e,'state phase elapsed hearts hp stats');
    check(['intro','transition','fight','lost','dying','won'].includes(e.state)&&int(e.phase,1)&&
      Number.isFinite(e.elapsed)&&e.elapsed>=0&&int(e.hearts,tuning.lives[2])&&int(e.hp,9999));
    fields(e.stats,'parries perfect counters rolls hits');
    check(Object.values(e.stats).every(v=>int(v)));
    if(t.format===2){
      check(e.state==='lost'&&t.hits.at(-1)?.[0]===t.ticks);
      check(Array.isArray(t.afterHit)&&t.afterHit.length<=log.maxObservations);
      let prev=0;
      for(const row of t.afterHit){
        check(Array.isArray(row)&&int(row[0],log.afterHitMs)&&row[0]>=prev);
        prev=row[0];
        check(row.length===2&&action(row[1])||
          row.length===4&&row[1]==='move'&&axis(row[2])&&axis(row[3]));
      }
    }
    return t;
  }
};
if(typeof module!=='undefined')module.exports=Recording;
