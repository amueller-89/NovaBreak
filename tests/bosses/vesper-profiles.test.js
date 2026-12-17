'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const P=require('../../engine/patterns.js');
const PatternDuel=require('../../engine/pattern-duel.js');
const {tick}=require('../helpers.js');

test('Vesper replays from before the opening pause keep their original first note on seek',()=>{
  const Timeline=require('../../engine/timeline.js');
  const Recording=require('../../engine/recording.js');
  const Replay=require('../../engine/replay.js');
  const current=require('../../tools/version.js')();
  class PreviousVesper extends PatternDuel{
    static standardDodge=15;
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
  return new PatternDuel(emit,{boss:'vesper',phase,seed,retry:true,infiniteHealth:true,
    pattern:PatternDuel.pack(profile(mode))});
}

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
    for(const seed of [2,7,8]){
      const calls=[];
      const d=start('standard',phase,seed,(name,e)=>{
        if(name==='duet'){
          assert.equal(d.shots.length+d.returns.length,0);
          assert.equal(d.special,null);
          const id=d.sequence[calls.length%4].p.id;
          if(calls.length)joins.add(calls.at(-1).id+'/'+id);
          calls.push({id,chimes:[],echoes:[],scales:0,ks:0,ls:0,cracks:0});
        }
        const c=calls.at(-1);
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
    d.mode=mode;d.practice=practice;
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
