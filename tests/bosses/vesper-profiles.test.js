'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const P=require('../../engine/patterns.js');
const PatternDuel=require('../../engine/pattern-duel.js');
const Timeline=require('../../engine/timeline.js');
const Recording=require('../../engine/recording.js');
const Replay=require('../../engine/replay.js');
const current=require('../../tools/version.js')();
const {tick}=require('../helpers.js');

test('Vesper replays from before the opening pause keep their original first note on seek',()=>{
  class PreviousVesper extends PatternDuel{
    static standardDodge=15;
    resolveTuning(values){return {...super.resolveTuning(values),core:21}}
    get fight(){return {...super.fight,startTime:undefined}}
  }
  for(const mode of ['standard','story']){
    const timeline=new Timeline({record:true,build:'old',simulation:'da62aaa1a0bd0e3d08d183b1'});
    const d=new PreviousVesper(undefined,{boss:'vesper',mode,retry:true,timeline});
    for(let i=0;i<120;i++)d.step(tick);
    const tape=Recording.parse(JSON.stringify(timeline.tape(d)),current);
    const replay=new Replay(tape,current);
    assert.deepEqual(replay.duel.capture(),d.capture());
    assert.equal(replay.seek(60).rhythm.call,0);
    assert.equal(replay.seek(80).rhythm.call,1);
  }
});

const profile=mode=>P.adapters.vesper.publicProfile(mode);
function start(mode,phase,seed,emit){
  return new PatternDuel(emit,{boss:'vesper',mode,phase,seed,retry:true,infiniteHealth:true});
}

test('Vesper records one equal wing choice at the upbeat and holds it through both Echoes',()=>{
  class CheckDraw extends PatternDuel{
    choose(id,options){
      if(id.endsWith('/gold'))assert.deepEqual(options,[-1,1]);
      return super.choose(id,options);
    }
  }
  for(const mode of ['standard','story']){
    const first=new Set();
    for(let seed=0;seed<8;seed++){
      const timeline=new Timeline({record:true,build:'test',simulation:current});
      const d=new CheckDraw(undefined,{boss:'vesper',mode,phase:1,seed,retry:true,timeline,infiniteHealth:true});
      while(!d.rhythm)d.step(tick);
      const side=d.goldSide,at=d.tick,id=d.attackId+'/gold';
      first.add(side);
      assert.equal(d.rhythm.call,0);
      while(d.rhythm){
        assert.equal(d.rhythm.side,side);
        assert.equal(d.goldSide,side);
        d.step(tick);
      }
      assert.deepEqual(timeline.decisions.filter(([,key])=>key.endsWith('/gold')),[[at,id,side]]);
      const tape=Recording.parse(JSON.stringify(timeline.tape(d)),current);
      const r=new Replay(tape,current);
      assert.equal(r.seek(at).goldSide,side);
      assert.equal(r.seek(at+720).rhythm.side,side);
    }
    assert.equal(first.size,2);
  }
});

test('Vesper recordings before the wing draw keep their authored sides through seek and takeover',()=>{
  class PreviousVesper extends PatternDuel{static authoredVesperWings=true}
  const timeline=new Timeline({record:true,build:'old',simulation:'ed01f995d753f4473925a75c'});
  const calls=[];
  const d=new PreviousVesper((name,e)=>{
    if(name==='duet')calls.push([d.tick,e.side]);
  },{boss:'vesper',mode:'story',phase:1,retry:true,infiniteHealth:true,timeline});
  for(let i=0;i<120*50&&calls.length<4;i++)d.step(tick);
  assert.deepEqual(calls.map(([,side])=>side),[1,1,1,-1]);
  const tape=Recording.parse(JSON.stringify(timeline.tape(d)),current);
  const r=new Replay(tape,current);
  assert.equal(r.seek(d.tick).goldSide,-1);
  const branch=r.branch(d.tick-1);
  branch.step(tick);
  assert.equal(branch.goldSide,-1);
  assert.deepEqual(branch.timeline.decisions,[]);
});

test('Vesper public profiles are independent, valid and leave Original unchanged',()=>{
  const original=P.original('vesper');
  for(const mode of ['story','standard']){
    const data=profile(mode);
    assert.deepEqual(P.validate('vesper',0,'profile',data),profile(mode));
    const s=data.phases[0].slots[0];
    P.candidates(s)[0].moves[0].notes='KKKKKKKK';
    assert.notDeepEqual(data,profile(mode));
  }
  assert.deepEqual(profile('story').phases,original.phases);
  assert.deepEqual(P.original('vesper'),original);
});

for(const phase of [0,1]){
  test(`Vesper phase ${phase+1} keeps Story fixed and draws whole alternating Standard Phrases`,()=>{
    const original=P.original('vesper').phases[phase];
    const {slots}=profile('standard').phases[phase];
    assert.deepEqual(slots.map(s=>P.candidates(s).length),[2,2,2,1]);
    for(const seed of [0,1,42]){
      const story=start('story',phase,seed);
      assert.deepEqual(story.events,story.fight.score(phase));
    }
    const draw=seed=>start('standard',phase,seed).sequence.map(({p},i)=>{
      const source=original.slots.find(s=>s.phrase.id===p.id).phrase;
      assert.deepEqual(p.moves,source.moves);
      assert.equal(p.duration,source.duration);
      assert.equal(p.moves.filter(m=>m.kind==='L').length,i%2*(phase+1));
      if(i===3)assert.equal(p.id,original.slots[3].phrase.id);
      return p.id;
    });
    const orders=new Set();
    for(let seed=0;seed<12;seed++){
      const order=draw(seed);
      assert.deepEqual(draw(seed),order);
      orders.add(order.join('/'));
    }
    assert.ok(orders.size>1);
  });

  test(`Vesper phase ${phase+1} plays all Standard joins with clean and missed Echoes`,()=>{
    const joins=new Set();
    for(const seed of [2,7,8,9]){
      const calls=[];
      const d=start('standard',phase,seed,(name,e)=>{
        if(name==='duet'){
          assert.equal(e.side,d.goldSide);
          if(!phase)assert.equal(e.side,1);
          assert.equal(d.shots.length+d.returns.length,0);
          assert.equal(d.special,null);
          const id=d.sequence[calls.length%4].p.id;
          if(calls.length)joins.add(calls.at(-1).id+'/'+id);
          calls.push({id,chimes:[],echoes:[],scales:0,ks:0,ls:0,cracks:0});
        }
        const c=calls.at(-1);
        if(name==='chime'||name==='echo')assert.equal(e.side,d.goldSide);
        if(name==='chime')c.chimes.push([e.key,d.elapsed]);
        if(name==='echo')c.echoes.push([e.key,d.elapsed]);
        if(name==='crack')c.cracks++;
        if(name==='scales')c.scales++;
        if(name==='warn')e.kind==='vault'?c.ls++:c.ks++;
      });
      // Answer the first and fourth Calls. Miss the others to exercise
      // both follow-ups with and without the Scales and three Ks.
      for(let i=0;i<120*65&&calls.length<5;i++){
        const r=d.rhythm;
        if(r&&!d.p.action&&(calls.length===1||calls.length===4)&&r.beats[r.index]-r.time<.01){
          assert.ok(d.act(r.slots[r.index].key==='K'?'redirect':'parry'));
        }
        d.step(tick);
      }
      assert.equal(calls.length,5);
      calls.slice(0,4).forEach((c,i)=>{
        const clean=i===0||i===3;
        assert.equal(c.cracks,clean?1:0);
        assert.equal(c.scales,clean?0:3);
        assert.equal(c.ks,clean?0:3);
        assert.equal(c.ls,i%2*(phase+1));
        const count=c.chimes.length;
        assert.ok(count>0);
        assert.equal(c.echoes.length,count*(phase+1));
        c.echoes.forEach(([key,time],j)=>{
          const [note,at]=c.chimes[j%count];
          assert.equal(key,note);
          assert.ok(Math.abs(time-at-(j<count?2.5:5))<tick*1.1);
        });
      });
    }
    assert.equal(joins.size,8);
  });
}

test('Vesper public modes set the bar independently of practice preferences and pilot prompts',()=>{
  const fs=require('node:fs'),vm=require('node:vm');
  const vesper={};
  const page=vm.createContext({BOSSES:{vesper},developer:true,Arena:class{},aqua:'cyan',ink:'black',
    clamp:require('../../engine/rules.js').clamp,Path2D:class{rect(){}addPath(){}},DOMMatrix:class{}});
  for(const file of ['attacks','view']){
    vm.runInContext(fs.readFileSync(require.resolve('../../bosses/vesper/'+file+'.js'),'utf8'),page);
  }
  const screen=new vesper.View(),draws=[];
  screen.rings=()=>draws.push('rings');
  screen.melody=()=>draws.push('bar');
  screen.box=()=>{};
  screen.promptLabel=key=>key;
  screen.text=key=>draws.push(key);
  function render(mode,bar,hints,practice=false){
    const d=start(mode,0,0);
    d.practice=practice;
    for(let i=0;i<480;i++)d.step(tick);
    screen.config={hints,vesperDuetBar:bar,standardDuetBar:bar};
    screen.rhythm(d);
    return draws.splice(0);
  }
  assert.deepEqual(render('story',false,true),['rings','bar','parry']);
  assert.deepEqual(render('standard',true,true),['rings','parry']);
  assert.deepEqual(render('standard',true,false),['rings']);
  assert.deepEqual(render('story',false,false,true),['rings']);
  assert.deepEqual(render('standard',true,false,true),['rings','bar']);
});
