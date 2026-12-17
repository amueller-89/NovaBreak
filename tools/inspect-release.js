'use strict';
// Read only. Only changes committed to the game can change public fights.
const fs=require('node:fs');
const {isDeepStrictEqual}=require('node:util');
const Release=require('../dev/release.js');
const {TUNING}=require('../engine/rules.js');
const Patterns=require('../engine/patterns.js');
const PatternDuel=require('../engine/pattern-duel.js');

function inspect(path){
  if(!path)throw Error('Expected a release JSON path');
  if(fs.statSync(path).size>Release.maxBytes)throw Error('File exceeds the release size limit');
  const file=Release.validate(JSON.parse(fs.readFileSync(path,'utf8')));
  const current=require('./version.js')();
  const build=fs.readFileSync(require.resolve('../index.html'),'utf8').match(/const NOVA_BUILD="(\w+)"/)[1];
  console.log('Build',file.build,build===file.build?'(current)':'(local '+build+')');
  console.log('Simulation',file.simulation,current===file.simulation?'(current)':'(local '+current+')');
  for(const [boss,{data,revision}] of Object.entries(file.profiles)){
    const original=Patterns.original(boss);
    console.log(boss,JSON.stringify(data.name),'revision',revision);
    data.phases.forEach((phase,i)=>{
      const base=original.phases[i];
      const changed=!isDeepStrictEqual(phase,base);
      console.log('  Phase',i+1,changed?'differs from Original':'matches Original',
        '· HP',phase.hp,'· slots',phase.slots.length,'· weighted slots',phase.slots.filter(s=>s.type).length);
    });
  }
  for(const [key,value] of Object.entries(file.tuning)){
    // Release files carry selected values without a mode. Show both baselines.
    const standard=key==='dodge'?PatternDuel.standardDodge:TUNING[key][0];
    const story=PatternDuel.storyTiming[key]??TUNING[key][0];
    const base=standard===story?standard:'Standard '+standard+' / Story '+story;
    if(key==='dodge'){
      for(const [boss,share] of Object.entries(value))console.log(boss,key,base,'→',share);
    }else console.log(key,base,'→',value);
  }
}
try{inspect(process.argv[2])}catch(e){console.error('Cannot inspect release.',e.message);process.exitCode=1}
