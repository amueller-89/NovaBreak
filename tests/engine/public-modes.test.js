'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {BOSSES}=require('../../engine/registry.js');
const {Duel,tick,step,scoreRun}=require('../helpers.js');
const {play,playStage}=require('../pilot.js');
const PatternDuel=require('../../engine/pattern-duel.js');
const {Scoreboard,Progression,SCORE_KEY}=require('../../engine/scores.js');
const Timeline=require('../../engine/timeline.js');
const Replay=require('../../engine/replay.js');
const Recording=require('../../engine/recording.js');
const fingerprint=require('../../tools/version.js');
const simulation=fingerprint();
const log=()=>new Timeline({record:true,build:'test',simulation});
const load=t=>new Replay(Recording.parse(JSON.stringify(t),simulation),simulation);
const start=opts=>new PatternDuel(undefined,{mode:'standard',retry:true,timeline:log(),...opts});
const roster=Object.keys(BOSSES);
class PreviousDuel extends PatternDuel{
  static standardDodge=15;
}

test('fingerprint includes the profile engine and all public adapters',()=>{
  for(const name of ['engine/patterns','engine/pattern-duel','bosses/oni-9/patterns','bosses/vesper/patterns',
    'bosses/redline/patterns','bosses/dead-air/patterns']){
    assert.notEqual(fingerprint(()=>''),fingerprint(f=>f===name+'.js'?'changed':''));
  }
});

test('public presets set Burn share and J timing and reject local overrides',()=>{
  const tuning={window:80,miss:900,damage:250,lives:8};
  const normal=start({tuning}),story=start({mode:'story',tuning});
  assert.deepEqual(normal.tuning,{...new Duel().tuning,dodge:30});
  assert.deepEqual(story.tuning,{...new Duel().tuning,window:210,miss:340});
  for(const d of [normal,story]){
    d.tune(tuning);
    d.act('parry');
    assert.deepEqual([d.p.left,d.p.cd.parry],d===normal?[.17,.46]:[.21,.34]);
    assert.equal(d.p.hp,3);
  }
  assert.throws(()=>start({mode:'other'}));
  assert.throws(()=>start({pattern:normal.pattern}));
  for(const opts of [{mode:undefined,pattern:normal.pattern},{phase:1},{infiniteHealth:true},{practice:true},{inspection:true}]){
    const d=start(opts);
    d.state='won';
    assert.equal(scoreRun(d),null);
  }
});

for(const boss of roster){
  test(boss+' draws by Type in both phases and Story ignores seed',()=>{
    for(const phase of [0,1]){
      const sequences=mode=>[0,1,2,3,7,9,42,99].map(seed=>{
        const d=start({mode,boss,phase,seed});
        assert.equal(d.b.hp,BOSSES[boss].hp[phase]);
        assert.equal(d.timeline.decisions.length>0,mode==='standard');
        return d.sequence.map(({p})=>p.id).join('/');
      });
      assert.equal(new Set(sequences('story')).size,1);
      const orders=sequences('standard');
      assert.ok(new Set(orders).size>1);
      assert.deepEqual(orders,sequences('standard'));
    }
  });
  for(const mode of ['standard','story']){
    test(boss+' '+mode+' clears, verifies, seeks and branches without replay credit',()=>{
      const seed=0;
      const d=BOSSES[boss].fight.Stage?playStage(boss,34,log(),seed,mode):play(true,34,boss,log(),seed,mode);
      assert.equal(d.state,'won');
      assert.ok(scoreRun(d));
      const tape=d.timeline.tape(d);
      assert.equal(tape.initial.mode,mode);
      assert.equal(tape.initial.profileVersion,d.pattern.hash);
      assert.equal(tape.initial.pattern,undefined);
      const r=load(tape);
      assert.deepEqual(r.duel.capture(),d.capture());
      assert.equal(scoreRun(r.duel),null);
      assert.equal(r.seek(0).phase,0);
      assert.equal(r.seek(d.tick).phase,1);
      const fork=r.branch(600);
      step(fork,300);
      assert.equal(fork.mode,mode);
      assert.ok(fork.practice);
      assert.deepEqual(load(fork.timeline.tape(fork)).duel.capture(),fork.capture());
    });
  }
}

test('mode, profile version, decisions and seed are verified on import',()=>{
  const d=start({seed:11});
  step(d,120);
  const tape=d.timeline.tape(d);
  for(const change of [{seed:12},{mode:'story'},{mode:'unknown'},{profileVersion:0},{pattern:d.pattern}]){
    assert.throws(()=>load({...tape,initial:{...tape.initial,...change}}));
  }
  const changed=structuredClone(tape);
  changed.initial.tuning.damage=200;
  assert.throws(()=>load(changed),/invalid/);
  tape.decisions[0][2]='other';
  assert.throws(()=>load(tape),/diverged/);
});

test('previous public recordings keep immediate neutral rolls in either mode',()=>{
  for(const mode of ['standard','story']){
    const timeline=new Timeline({record:true,build:'old',simulation:'80d94b6ae29538b28e9231e7'});
    const d=new PreviousDuel(undefined,{mode,timeline,retry:true});
    d.press('roll');
    d.step(tick,0,-1);
    assert.deepEqual([d.p.x,d.p.y],[646,546]);
    assert.deepEqual(load(timeline.tape(d)).duel.capture(),d.capture());
  }
});

test('legacy ranked and edited attempts still load under the new fingerprint',()=>{
  for(const edited of [true,false]){
    const timeline=new Timeline({record:true,build:'old',simulation:'eb8aad8a69097d7520469279'});
    const pattern=edited?PatternDuel.pack(require('../../engine/patterns.js').original('oni')):undefined;
    const d=new (edited?PatternDuel:Duel)(undefined,{timeline,pattern,retry:true});
    for(let i=0;i<500;i++)d.step(tick);
    assert.deepEqual(load(timeline.tape(d)).duel.capture(),d.capture());
  }
});

test('ranked boards retain old keys, save independently and unlock across modes',()=>{
  const data=new Map(),storage=()=>({getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)});
  const boards=mode=>Scoreboard.forMode(roster,mode,storage);
  const standard=boards('standard'),story=boards('story');
  assert.equal(standard.oni.key,SCORE_KEY);
  assert.equal(standard.vesper.key,'novaBreak.vesper.v1');
  for(const [i,boss] of roster.entries()){
    const progress=new Progression(roster,boards('standard'),storage);
    assert.equal(progress.count,i+1);
    const d=start({boss,mode:i%2?'standard':'story'});
    d.state='won';d.elapsed=55;
    assert.equal(progress.clear(d),roster[i+1]??null);
    standard[boss].add(scoreRun(d),'STD');
    story[boss].add(scoreRun(d),'TRY');
    assert.deepEqual(boards('standard')[boss].rows.map(r=>r.name),['STD']);
    assert.deepEqual(boards('story')[boss].rows.map(r=>r.name),['TRY']);
  }
});

test('practice starts in both phases take preset timing, record overrides and stay unranked',()=>{
  for(const mode of ['standard','story'])for(const phase of [0,1]){
    const d=start({mode,phase,practice:true,infiniteHealth:true,tuning:{lives:6,damage:150}});
    const story=mode==='story';
    assert.deepEqual([d.p.hp,d.tuning.window,d.tuning.miss,d.tuning.damage],[6,story?210:170,story?340:460,150]);
    assert.equal(d.pattern.hash,PatternDuel.builtIn('oni',mode).hash);
    step(d,120);
    d.tune({lives:4,window:80,miss:900});
    step(d,120);
    const replay=load(d.timeline.tape(d));
    assert.deepEqual(replay.duel.capture(),d.capture());
    assert.equal(replay.seek(0).p.hp,6);
    assert.deepEqual([d.p.hp,d.tuning.window,d.tuning.miss],[4,80,900]);
    d.state='won';
    assert.equal(scoreRun(d),null);
  }
});

test('recordings from the Space roll build still verify in both modes',()=>{
  for(const mode of ['standard','story']){
    const timeline=new Timeline({record:true,build:'old',simulation:'9a2971c4f96101ce9d279689'});
    const d=new PreviousDuel(undefined,{mode,timeline,retry:true});
    d.press('roll',0,0,true);
    step(d,120);
    assert.deepEqual(load(timeline.tape(d)).duel.capture(),d.capture());
  }
});

test('ordinary shots in both phases are 30% Burns in Standard and 15% in Story',()=>{
  for(const boss of roster)for(const mode of ['standard','story']){
    const expected=mode==='standard'?30:15;
    const d=start({boss,mode,tuning:{dodge:100}});
    for(const phase of [0,1]){
      if(phase)d.phaseStart(phase);
      d.tune({dodge:0});
      const offset=d.shots.length;
      for(let i=0;i<100;i++){
        d.fire(640,240,0,180);
        d.fire(640,240,0,180,8,0,true);
      }
      const shots=d.shots.slice(offset);
      assert.equal(shots.filter(a=>a.dodge).length,expected);
      assert.ok(shots.every(a=>!a.scale||!a.dodge));
    }
    const practice=start({boss,mode,practice:true,tuning:{lives:6}});
    assert.equal(practice.tuning.dodge,expected);
    practice.tune({dodge:7});
    assert.equal(practice.tuning.dodge,7);
  }
});

test('15% Standard replays preserve their Burn pattern through seeking and takeover',()=>{
  const timeline=new Timeline({record:true,build:'old',simulation:'d7c9ea4b5a7947c3111053e3'});
  const d=new PreviousDuel(undefined,{mode:'standard',retry:true,timeline});
  step(d,600);
  const tape=timeline.tape(d);
  const replay=load(tape);
  assert.deepEqual(replay.duel.capture(),d.capture());
  assert.equal(replay.seek(240).tuning.dodge,15);
  const fork=replay.branch(360);
  assert.equal(fork.tuning.dodge,15);
  fork.tune({dodge:45});
  step(fork,120);
  assert.deepEqual(load(fork.timeline.tape(fork)).duel.capture(),fork.capture());
  tape.initial.tuning.dodge=30;
  assert.throws(()=>load(tape),/invalid/);
});
