'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {Duel,tick,advance}=require('../helpers.js');
const {play}=require('../pilot.js');
const Timeline=require('../../engine/timeline.js');
const Patterns=require('../../engine/patterns.js');
const PatternDuel=require('../../engine/pattern-duel.js');
const {publicProfile}=Patterns.adapters.oni;
const previousStandard=772651083;
const mixedStandard=2837809472;
class PreviousOpening extends PatternDuel{static legacyOniFans=true}

test('Oni-9 Story preserves Original and Standard keeps all 14 phase-one second Phrases',()=>{
  const original=Patterns.original('oni');
  const story=publicProfile('story'),standard=publicProfile('standard');
  assert.deepEqual(story,original);
  for(const p of [story,standard])Patterns.validate('oni',0,'profile',p);
  assert.deepEqual(standard.phases[0].slots[0].phrase.moves,original.phases[0].slots[0].phrase.moves);
  const mixed=publicProfile('standard',mixedStandard);
  assert.deepEqual(standard.phases[0],mixed.phases[0]);
  const previous=publicProfile('standard',previousStandard);
  const all=previous.phases.flatMap(p=>p.slots.flatMap(Patterns.candidates));
  const choices=all.filter(p=>p.moves.some(m=>m.kind==='lanes'||m.kind==='rhythm'));
  assert.equal(choices.length,14);
  for(const {slots} of mixed.phases){
    const pool=Patterns.candidates(slots[1]);
    assert.equal(pool.length,choices.length);
    for(const p of choices){
      const selected=pool.find(q=>q.id===p.id);
      assert.deepEqual(selected.moves,p.moves);
      assert.equal(selected.duration,p.duration);
    }
  }
  standard.phases[0].slots[1].pool[0].moves.length=0;
  assert.deepEqual(publicProfile('story'),original);
  assert.ok(publicProfile('standard').phases[0].slots[1].pool[0].moves.length);
});

test('Color Check 2 groups five, six and seven Rings around two mixed counter sets',()=>{
  const phase=publicProfile('standard').phases[1];
  assert.deepEqual(phase.slots.map(s=>s.type),[
    'rings-5','react-3','','hands','rings-6','react-4','crossfire','rings-7','lanes'
  ]);
  for(const [index,count,variants] of [[1,3,6],[5,4,10]]){
    const {pool}=phase.slots[index];
    assert.equal(pool.length,variants);
    for(const {moves} of pool){
      assert.equal(moves.length,count);
      assert.deepEqual(new Set(moves.map(m=>m.kind)),new Set(['K','L']));
      assert.ok(pool.some(p=>p.moves.every((m,i)=>m.kind!==moves[i].kind&&
        m.at===moves[i].at&&m.tell===moves[i].tell)));
      for(const [i,m] of moves.entries()){
        assert.ok(m.tell>=.77&&m.tell<=1.15);
        if(i)assert.ok(m.at+m.tell-moves[i-1].at-moves[i-1].tell>=.92-tick);
      }
    }
  }
});

test('pre-Color Check replays retain the mixed phase two through seek and takeover',()=>{
  const Replay=require('../../engine/replay.js');
  const Recording=require('../../engine/recording.js');
  const simulation=require('../../tools/version.js')();
  const timeline=new Timeline({record:true,build:'old',simulation:'5e8575008dbfadcf5cac9318'});
  const opts={boss:'oni',mode:'standard',phase:1,retry:true,infiniteHealth:true,profileVersion:mixedStandard};
  assert.throws(()=>new PatternDuel(undefined,opts),/version/);
  const d=new PatternDuel(undefined,{...opts,inspection:true,timeline});
  advance(d,16);
  const load=d=>new Replay(Recording.parse(JSON.stringify(d.timeline.tape(d)),simulation),simulation);
  const replay=load(d);
  assert.deepEqual(replay.duel.capture(),d.capture());
  assert.equal(replay.seek(120).sequence[0].p.types,'overdrive');
  const branch=replay.branch(360);
  advance(branch,5);
  assert.equal(branch.pattern.hash,mixedStandard);
  assert.deepEqual(load(branch).duel.capture(),branch.capture());
});

for(const [version,dodge] of [['d7c9ea4b5a7947c3111053e3',15],['8031c78449ecae7d6097a0a9',30]]){
  test('Oni-9 keeps the pre-mix Standard opening with '+dodge+'% Burns through seek and takeover',()=>{
    const Replay=require('../../engine/replay.js');
    const Recording=require('../../engine/recording.js');
    const simulation=require('../../tools/version.js')();
    const timeline=new Timeline({record:true,build:'old',simulation:version});
    const opts={boss:'oni',mode:'standard',retry:true,practice:true,infiniteHealth:true,
      profileVersion:previousStandard,tuning:{dodge}};
    assert.throws(()=>new PatternDuel(undefined,opts),/version/);
    const d=new PreviousOpening(undefined,{...opts,inspection:true,timeline});
    advance(d,8);
    const load=d=>new Replay(Recording.parse(JSON.stringify(d.timeline.tape(d)),simulation),simulation);
    const replay=load(d);
    assert.deepEqual(replay.duel.capture(),d.capture());
    assert.equal(replay.seek(360).lanes.duration,1.28);
    const branch=replay.branch(360);
    assert.equal(branch.tuning.dodge,dodge);
    advance(branch,3);
    assert.equal(branch.rhythm.beats.length,5);
    assert.deepEqual(load(branch).duel.capture(),branch.capture());
  });
}

test('Oni-9 aims a Burn on the third opening Fan without adding Burns',()=>{
  for(const mode of ['standard','story']){
    const fans=[];
    const d=new PatternDuel(type=>{
      if(type==='fan')fans.push(d.shots.filter(s=>s.attack===d.attackId));
    },{boss:'oni',mode,retry:true});
    advance(d,2.4);
    assert.deepEqual(fans.map(f=>f.length),[11,13,13]);
    assert.deepEqual(fans.map(f=>f.find(s=>s.r===11).dodge),[false,false,true]);
    assert.deepEqual(fans.map(f=>f.filter(s=>s.dodge).length),mode==='standard'?[3,4,4]:[1,2,2]);
    assert.ok(!fans[2][5].dodge&&!fans[2][7].dodge);
    const practice=new PatternDuel(undefined,{boss:'oni',mode,retry:true,practice:true,tuning:{dodge:0}});
    advance(practice,2.4);
    assert.ok(!practice.shots.some(s=>s.dodge));
  }
});

test('Oni-9 rewards a step to either side after the first two Js',()=>{
  for(const mode of ['standard','story'])for(const direction of [0,-1,1]){
    const d=new PatternDuel(undefined,{boss:'oni',mode,retry:true,seed:1});
    for(let i=0;i<440;i++){
      if(i===174||i===302||i===384)assert.ok(d.act('parry'));
      d.step(tick,i>=340&&i<365?direction:0);
    }
    assert.equal(d.stats.parries,direction?3:2);
    assert.equal(d.stats.hits,direction?0:1);
    if(!direction)assert.equal(d.cause,'dodge');
  }
});

test('Oni-9 lets the last opening Fan reach a stationary pilot before the first count-in',()=>{
  const d=new PatternDuel(undefined,{boss:'oni',mode:'standard',retry:true,seed:1,infiniteHealth:true});
  assert.equal(d.sequence[1].p.moves[0].kind,'rhythm');
  d.p.guard=5;
  advance(d,3.15);
  assert.ok(d.shots.some(s=>s.r===11&&s.y>=d.p.y-50&&s.y<=d.p.y+50));
  assert.equal(d.rhythm,null);
  advance(d,.4);
  assert.ok(d.rhythm);
  assert.ok(d.shots.length);
});

test('Oni-9 waits for Twin Spirals and preserves the old recall on replay seek and takeover',()=>{
  const Replay=require('../../engine/replay.js');
  const Recording=require('../../engine/recording.js');
  const simulation=require('../../tools/version.js')();
  class Previous extends PreviousOpening{static recallOniShots=true}
  for(const Game of [PatternDuel,Previous]){
    const legacy=Game===Previous;
    const timeline=new Timeline({record:true,build:'test',simulation:legacy?'26c5521f5c1fb41e79f49d4e':simulation});
    const d=new Game(undefined,{boss:'oni',mode:'standard',retry:true,seed:2102392865,infiniteHealth:true,timeline});
    const due=d.events.find(e=>e.type==='rhythm').time;
    for(let i=0;d.t+tick<due&&i<10/tick;i++)d.step(tick);
    const before=d.tick;
    assert.ok(d.shots.length>100&&d.shots.some(s=>s.dodge)&&d.shots.some(s=>!s.dodge));
    d.step(tick);
    if(legacy){
      assert.ok(d.rhythm);
      assert.equal(d.shots.length,0);
    }else{
      assert.equal(d.t,due);
      const shot=d.shots.find(s=>!s.dodge&&s.y>100&&s.y<400);
      const age=shot.age;
      d.step(tick);
      assert.equal(d.t,due);
      assert.equal(shot.age,age+tick);
      assert.equal(d.rhythm,null);
    }
    advance(d,.5);
    const load=tape=>new Replay(Recording.parse(JSON.stringify(tape),simulation),simulation);
    const replay=load(timeline.tape(d));
    assert.deepEqual(replay.seek(d.tick).capture(),d.capture());
    const branch=replay.branch(before);
    advance(branch,.25);
    assert.equal(!!branch.rhythm,legacy);
    assert.equal(branch.shots.length===0,legacy);
    assert.deepEqual(load(branch.timeline.tape(branch)).duel.capture(),branch.capture());
  }
});

test('Petal lanes lead into Rings while distant shots finish, including after takeover',()=>{
  const Replay=require('../../engine/replay.js');
  const simulation=require('../../tools/version.js')();
  class Previous extends PatternDuel{static waitForAllOniShots=true}
  for(const Game of [PatternDuel,Previous]){
    const legacy=Game===Previous;
    const timeline=new Timeline({record:true,build:'test',simulation:legacy?'656ac47feed03d45169eb83b':simulation});
    const d=new Game(undefined,{boss:'oni',mode:'standard',retry:true,seed:4097561059,infiniteHealth:true,timeline});
    assert.equal(d.sequence[1].p.id,'oni-1-2');
    advance(d,10);
    const replay=new Replay(timeline.tape(d),simulation);
    const fork=replay.branch(900);
    advance(fork,2.5);
    for(const run of [d,replay.seek(1200),fork]){
      assert.equal(!!run.rhythm,!legacy);
      assert.ok(run.shots.length>0);
    }
    assert.deepEqual(new Replay(fork.timeline.tape(fork),simulation).duel.capture(),fork.capture());
  }
});

test('Oni-9 allows a final J and counts the Story break from the last nearby Orb',()=>{
  for(const mode of ['standard','story']){
    const d=new PatternDuel(undefined,{boss:'oni',mode,retry:true});
    d.events=[{time:tick,type:'rhythm',args:[[0,2]]}];
    d.fire(d.p.x,d.p.y-25,Math.PI/2,120);
    d.fire(800,100,0,120);
    const burn=d.shots[1];
    burn.dodge=true;
    d.act('parry');
    d.step(tick);
    assert.equal(d.stats.parries,1);
    assert.equal(d.rhythm,null);
    const clear=d.elapsed;
    for(let i=0;!d.rhythm&&i<150;i++)d.step(tick);
    assert.ok(d.rhythm);
    assert.ok(Math.abs(d.elapsed-clear-(mode==='story'?1:tick))<1e-8);
    assert.deepEqual(d.shots,[burn]);
    assert.ok(burn.x>800);
  }
});

test('Oni-9 waits for a crossing Burn through the last Ring but ignores a receding one',()=>{
  const d=new PatternDuel(undefined,{boss:'oni',mode:'standard',retry:true});
  d.events=[{time:tick,type:'rhythm',args:[[0,2,4,6]]}];
  d.fire(d.p.x-400,d.p.y,0,200);
  const burn=d.shots[0];
  burn.dodge=true;
  d.p.guard=4;
  advance(d,2);
  assert.equal(d.rhythm,null);
  advance(d,.4);
  assert.ok(d.rhythm);
  assert.ok(d.shots.includes(burn)&&burn.x>d.p.x);
});

test('Oni-9 Standard repeats each seed and redraws through the normal Loop decisions',()=>{
  const pattern=PatternDuel.pack(publicProfile('standard'));
  for(const phase of [0,1]){
    function run(seed){
      const timeline=new Timeline();
      const d=new PatternDuel(undefined,{boss:'oni',pattern,phase,retry:true,seed,timeline,infiniteHealth:true});
      const first=d.events;
      d.p.guard=40;
      for(let i=0;!d.loop&&i<40/tick;i++)d.step(tick);
      assert.equal(d.loop,1);
      assert.deepEqual(timeline.decisions.map(([,id])=>id),[0,1].flatMap(loop=>
        d.arrangement.slots.flatMap((s,i)=>s.type?[phase+'/'+loop+'/'+i]:[])));
      return [first,d.events];
    }
    assert.deepEqual(run(42),run(42));
    assert.notDeepEqual(run(11)[0],run(29)[0]);
  }
});

test('Oni-9 public Loops leave all dodges, count-ins and counter variations playable',()=>{
  for(const mode of ['standard','story'])for(const phase of [0,1]){
    const colorCheck=mode==='standard'&&phase===1;
    const seen=new Set(),total=mode==='story'?1:colorCheck?16:14;
    for(let seed=0;seed<128&&seen.size<total;seed++){
      const rhythms=[],impacts=[];
      const d=new PatternDuel((type,e)=>{
        if(type==='rhythm')rhythms.push(e);
        if(type==='impact')impacts.push(e.success);
      },{boss:'oni',mode,phase,retry:true,seed,infiniteHealth:true,tuning:{damage:25}});
      const ids=(colorCheck?[1,5]:[1]).map(i=>d.sequence[i].p.id);
      if(ids.every(id=>seen.has(id)))continue;
      ids.forEach(id=>seen.add(id));
      assert.notEqual(d.sequence[2].p.id,ids[0]);
      const events=type=>d.events.filter(e=>e.type===type);
      const lanes=events('lanes').length,counters=events('special').length;
      const notes=events('rhythm').map(e=>e.args[0].length);
      assert.ok(lanes>=1&&notes.length>=2);
      if(colorCheck){
        assert.equal(counters,7);
        assert.deepEqual(notes,[5,6,7]);
      }
      for(let i=0;i<40/tick&&!d.loop;i++){
        const {special:s,rhythm:r,lanes:l}=d;
        if(s?.cued&&!d.p.action)d.act(s.kind);
        if(r&&r.beats[r.index]-r.time<=tick)d.act('parry');
        const dx=l&&l.left<.68&&l.left>.42?(l.origin>640?-1:1):0;
        if(dx&&l.left<.64&&!d.p.action&&Math.abs(d.p.x-l.origin)<60)d.act('roll');
        d.step(tick,dx,0);
        if(d.rhythm&&d.rhythm.index<d.rhythm.beats.length){
          assert.ok(d.shots.every(s=>Math.hypot(s.x-d.p.x,s.y-d.p.y)>d.tuning.reach+s.r));
        }
        if(d.lanes?.left<=0){
          const gap=Math.abs(d.p.x-l.origin);
          const edge=l.width/2+d.p.core;
          assert.ok(gap>=edge&&gap<=l.spacing-edge);
        }
      }
      assert.equal(d.loop,1);
      assert.equal(d.stats.rolls,lanes);
      assert.deepEqual(impacts,Array(counters).fill(true));
      assert.deepEqual(rhythms.map(r=>r.count),Array(notes.length).fill(2));
      assert.deepEqual(rhythms.map(r=>r.results.length),notes);
      for(const r of rhythms)assert.ok(!r.results.includes('miss'));
    }
    assert.equal(seen.size,total);
  }
});

test('Oni-9 phase two accepts L, L, K on successive flashes before the next lane dodge',()=>{
  const impacts=[];
  const d=new Duel((event,s)=>{
    if(event==='impact'&&(s.kind==='vault'||impacts.length)){
      assert.ok(s.success);
      impacts.push({kind:s.kind,time:d.t});
    }
  },{phase:1,invulnerable:true});
  for(let i=0;i<20/tick;i++){
    d.step(tick);
    if(impacts.length&&d.lanes)break;
    if(d.special?.cued&&!d.p.action)assert.ok(d.act(d.special.kind));
  }
  assert.ok(d.lanes);
  assert.deepEqual(impacts.map(s=>s.kind),['vault','vault','redirect']);
  for(let i=1;i<impacts.length;i++){
    const gap=impacts[i].time-impacts[i-1].time;
    assert.ok(Math.abs(gap-2*60/132)<tick);
  }
});
test('Oni-9 cues the nameplate once during the extended entrance and retries start on the same fan',()=>{
  const events=[];
  const first=new Duel(name=>events.push(name));
  const retry=new Duel(name=>events.push(name),{retry:true});
  assert.equal(retry.state,'fight');
  assert.equal(new Duel(undefined,{phase:1,retry:true}).state,'fight');
  assert.equal(first.act('parry'),false);
  advance(first,4);
  assert.equal(first.state,'intro');
  assert.equal(first.elapsed,0);
  assert.deepEqual(events,['intro','oniEyes','oniArm','oniArm','oniSlam']);
  advance(first,2.6);
  assert.equal(first.state,'fight');
  advance(retry,first.elapsed);
  advance(first,.5);
  advance(retry,.5);
  assert.ok(first.shots.length);
  assert.deepEqual(first.shots,retry.shots);
  assert.equal(first.elapsed,retry.elapsed);
});
test('the winning hit clears the field before the first short circuit',()=>{
  const d=new Duel(undefined,{phase:1,retry:true});
  d.fire(200,100,0,20);
  d.event({type:'lanes',args:[.4]});
  d.event({type:'special',args:['vault',.6]});
  d.returns.push({x:d.b.x,y:d.b.y,damage:d.b.hp},{x:640,y:530,damage:20});
  d.step(tick);
  assert.equal(d.state,'dying');
  assert.equal(d.shots.length+d.returns.length,0);
  assert.equal(d.lanes,null);
  assert.equal(d.special,null);
  advance(d,3);
  assert.equal(d.state,'won');
  assert.equal(d.stats.hits,0);
  assert.equal(d.elapsed,tick);
});
test('attack scores loop with bounded live shot counts',()=>{
  for(const phase of [0,1]){
    const d=new Duel();
    d.phaseStart(phase);
    d.p.guard=90;
    for(let i=0;d.loop<2&&i<90/tick;i++){
      d.step(tick);
      assert.ok(d.shots.length<500);
    }
    assert.equal(d.state,'fight');
    assert.equal(d.loop,2);
  }
});
test('a stationary pilot runs into the third Fan Burn and the first lanes',()=>{
  const log=new Timeline({inspect:true});
  const d=play(false,25,'oni',log);
  assert.equal(d.state,'lost');
  assert.deepEqual(log.hits.map(hit=>hit[1]),['shot','dodge','lanes']);
});
test('a moving pilot can clear both phases with perfect or ordinary parries',()=>{
  for(const timing of [34,55]){
    const d=play(true,timing);
    assert.equal(d.phase,1);
    assert.equal(d.state,'won');
    assert.ok(d.stats.counters>=4&&d.stats.rolls>=3&&d.stats.parries>10);
    if(timing===55)assert.ok(d.stats.perfect<d.stats.parries/2);
  }
});
