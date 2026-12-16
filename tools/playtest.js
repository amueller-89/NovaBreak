'use strict';
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const browserCheck=require('./browser.js');
const {BOSSES}=require('../engine/registry.js');
const [target='all',phase='both',mode='local']=process.argv.slice(2);
assert.ok(['both','1','2'].includes(phase));
const fixtures=(target==='all'?Object.keys(BOSSES):[target]).map(id=>
  JSON.parse(fs.readFileSync(Object.hasOwn(BOSSES,id)?'tests/fixtures/'+id+'.json':id,'utf8')));
browserCheck(mode==='local'?['source','offline']:[mode],async(page,mode,dir)=>{
  for(const fixture of fixtures){
    const {boss,steps,inputs}=fixture;
    assert.ok(Object.hasOwn(BOSSES,boss));
    const actual=await page.evaluate(async({boss,steps,inputs,phase})=>{
      developerMode(true);
      await document.fonts.ready;
      await Promise.all(Object.values(art).filter(a=>a instanceof Image).map(a=>a.decode()));
      begin({boss,practice:true});
      const d=duel,hits=[];
      let j=0,x=0,y=0;
      for(let i=0;i<steps;i++){
        if(inputs[j]?.[0]===i){
          const [,u,v,a]=inputs[j++];x=u;y=v;if(a)d.act(a);
        }
        d.step(RULES.step,x,y);
        if(!d.held)view.advance(RULES.step,d);
        if(d.stats.hits>hits.length)hits.push(i);
        if(i%60===0||i===steps-1)view.paint(d);
        if(phase!=='both'&&d.phase+1===Number(phase)&&d.t>=2){
          view.paint(d);
          return {phase:d.phase+1};
        }
      }
      return {state:d.state,stats:d.stats,hits};
    },{boss,steps,inputs,phase});
    await page.screenshot({path:path.join(dir,mode+'-'+boss+'-'+phase+'.png')});
    if(phase==='both')assert.deepEqual(actual,{state:'won',stats:fixture.expected.stats,hits:fixture.expected.hits});
    else assert.equal(actual.phase,Number(phase));
    console.log(mode,boss,phase,'OK');
  }
}).catch(e=>{console.error(e);process.exitCode=1});
