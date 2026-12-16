'use strict';
const {play,playStage}=require('../tests/pilot.js');
const Timeline=require('../engine/timeline.js');
const {BOSSES}=require('../engine/registry.js');
const [target='all',list='0,1,42,12345']=process.argv.slice(2);
const seeds=list.split(',').map(Number);
if(seeds.some(n=>n!==(n>>>0)))throw Error('Expected unsigned 32-bit seeds');
for(const boss of target==='all'?Object.keys(BOSSES):[target]){
  if(!Object.hasOwn(BOSSES,boss))throw Error('Unknown boss');
  for(const threshold of [34,42,55]){
    const hits={},failures={},times=[];
    const count=(table,id)=>table[id]=(table[id]||0)+1;
    for(const seed of seeds){
      const log=new Timeline();
      const d=BOSSES[boss].fight.Stage?playStage(boss,threshold,log,seed):play(true,threshold,boss,log,seed);
      for(const [,cause,id] of log.hits)count(hits,'P'+(Number(id?.split('/')[1])+1)+' '+cause);
      if(d.state==='won')times.push(d.elapsed);
      else count(failures,d.state==='lost'?log.hits.at(-1)?.[2]:'timeout');
    }
    const avg=times.length?times.reduce((a,b)=>a+b)/times.length:null;
    console.log(boss,threshold+'px',times.length+'/'+seeds.length,'clears',
      avg==null?'':avg.toFixed(2)+'s mean',JSON.stringify({hits,failures}));
  }
}
