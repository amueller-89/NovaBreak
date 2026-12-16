'use strict';
// Preview by default. Write only the selected boss after reviewing an
// intentional gameplay change. Never regenerate fixtures from a test run.
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const Timeline=require('../engine/timeline.js');
const {BOSSES}=require('../engine/registry.js');
const {play,playStage}=require('../tests/pilot.js');
const {measure}=require('../tests/clear.js');
const [boss,flag,...extra]=process.argv.slice(2);
if(!Object.hasOwn(BOSSES,boss)||flag&&flag!=='--write'||extra.length){
  throw Error('Usage: node tools/clear.js '+Object.keys(BOSSES).join('|')+' [--write]');
}
const timeline=new Timeline({build:'fixture',record:true});
const d=BOSSES[boss].fight.Stage?playStage(boss,34,timeline):play(true,34,boss,timeline);
assert.equal(d.state,'won','Review the fight and pilot before replacing a clear');
const {commands,ticks:steps}=timeline.tape(d);
const inputs=[];
let x=0,y=0;
for(const [tick,name,a,b] of commands){
  if(inputs.at(-1)?.[0]!==tick)inputs.push([tick,x,y]);
  const row=inputs.at(-1);
  if(name==='move'){
    row[1]=x=a;
    row[2]=y=b;
  }else{
    assert.ok(name==='act'&&row.length===3,'Unsupported pilot input');
    row.push(a);
  }
}
const fixture={boss,steps,inputs};
fixture.expected=measure(fixture);
const file=path.resolve(__dirname,'../tests/fixtures',boss+'.json');
const previous=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):null;
if(previous)console.log('Reference',previous.steps,previous.expected);
console.log('Candidate',steps,fixture.expected);
if(JSON.stringify(previous)===JSON.stringify(fixture)){
  console.log('Unchanged');
}else if(flag==='--write'){
  fs.writeFileSync(file,JSON.stringify(fixture)+'\n');
  console.log('Updated',file);
}else console.log('Different. Review before running again with --write.');
