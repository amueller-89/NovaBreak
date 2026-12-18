'use strict';
const fs=require('node:fs');
const {parseArgs}=require('node:util');
const Recording=require('../engine/recording.js');
const Replay=require('../engine/replay.js');
const sim=require('./version.js')();
const keys={parry:'J',redirect:'K',vault:'L',roll:'Roll',dodge:'Burn',shot:'Orb'};
const label=k=>Object.hasOwn(keys,k)?keys[k]:k;
function read(file){
  if(fs.statSync(file).size>Recording.maxBytes)throw Error('size');
  return Recording.parse(fs.readFileSync(file,'utf8'),sim);
}
function report(args){
  const flags=['hit','phase','tick','from','to'];
  const {values:v,positionals}=parseArgs({args,allowPositionals:true,options:Object.fromEntries(flags.map(k=>[k,{type:'string'}]))});
  if(positionals.length!==1)throw Error('Specify one .nbr file');
  const t=read(positionals[0]),reader=new Replay(t,sim,{inspect:true});
  for(const k of Object.keys(v)){
    v[k]=Number(v[k]);
    if(!Number.isFinite(v[k])||v[k]<0||(!['from','to'].includes(k)&&!Number.isInteger(v[k])))throw Error('Invalid '+k);
  }
  const events=reader.log.events,phase=v.phase;
  if(phase!==undefined&&![1,2].includes(phase))throw Error('Expected phase 1 or 2');
  const hit=v.hit===undefined?null:t.hits[v.hit-1];
  if(v.hit!==undefined&&!hit)throw Error('Hit number outside recording');
  const target=v.tick??hit?.[0];
  const tell=hit&&events.findLast(e=>e.tick<=hit[0]&&e.type==='attack'&&e.attack===hit[2]);
  const start=Math.max(0,Math.round(v.from!==undefined?v.from*120:target===undefined?0:target-120));
  const end=Math.min(reader.duration,Math.round(v.to!==undefined?v.to*120:target===undefined?reader.duration:target+24));
  if(start>end||target>reader.duration)throw Error('Outside recording');
  const {boss,seed,mode,profileVersion}=t.initial;
  if(mode)console.log('Mode',mode,'profile version',profileVersion);
  console.log(boss,'seed',seed,'build',JSON.stringify(t.build),t.end.state,t.ticks,'ticks',t.end.elapsed.toFixed(3),'fight seconds');
  t.hits.forEach(([n,cause,id],i)=>{
    if(v.hit&&v.hit!==i+1||phase&&reader.seek(n).phase+1!==phase||!v.hit&&(n<start||n>end))return;
    console.log('Hit',i+1,'tick',n,(n/120).toFixed(3)+'s',label(cause),id);
  });
  const ms=n=>Math.round(n*1000)+'ms';
  const lines=[];
  for(const e of events){
    if(phase&&phase!==e.phase+1)continue;
    const related=tell&&e.attack===tell.attack&&['attack','warn','cue'].includes(e.type);
    if((e.tick<start||e.tick>end)&&!related)continue;
    if(['break','stationBeat','pulse','parry','roll','redirect','vault'].includes(e.type))continue;
    if(target===undefined&&v.from===undefined&&v.to===undefined&&
      !['phaseBreak','attack','snap','hurt','station','choice'].includes(e.type))continue;
    lines.push([e.tick,'P'+(e.phase+1),e.type==='warn'?'Tell':e.type,e.attack,e.cue,
      e.name,e.name==='press'||e.name==='act'?label(e.args[0]):'',label(e.action||e.kind||e.cause),
      e.key,e.reason,e.result,e.id,e.value,e.channel!=null?'channel '+e.channel:'',
      e.window?'window '+ms(e.window):'',e.remaining?'remaining '+ms(e.remaining):'',
      e.lockout?'Lockout '+ms(e.lockout):'',e.offset!=null?'offset '+ms(e.offset):e.result==='miss'?'unmatched':'',
      e.success!=null?(e.success?'countered':'uncountered'):'',e.damage?'damage '+e.damage:'',
      e.hearts!=null?'hearts '+e.hearts:''].filter(x=>x!=null&&x!=='').join(' '));
  }
  console.log(lines.slice(0,160).join('\n'));
  if(lines.length>160)console.log('Narrow the range to see',lines.length-160,'additional events');
  if(t.end.state==='lost'&&end>=t.ticks&&(!phase||phase===t.end.phase+1)){
    if(!t.afterHit)console.log('No post-hit capture in this recording');
    else{
      console.log('After final hit (200 ms, observed inputs only)');
      for(const e of reader.afterHit){
        if(e.tick<start||e.tick>end)continue;
        const action=e.name==='move'?'move '+e.x+' '+e.y:label(e.name);
        console.log(e.tick,action,'+'+e.ms+' ms');
      }
    }
  }
  return {t,reader,start,end,target,tell,phase};
}
if(require.main===module){
  try{report(process.argv.slice(2))}
  catch(e){console.error(e.message);process.exitCode=1}
}
module.exports={read,report};
