'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {Duel}=require('../../engine/duel.js');
const {Progression,Scoreboard,grade,scoreRun,tally,SCORE_KEY}=require('../../engine/scores.js');

function memory(){
  const data=new Map();
  return {getItem:key=>data.get(key),setItem:(key,value)=>data.set(key,value)};
}

test('only completed victories earn points and phase healing preserves hits',()=>{
  const d=new Duel();
  assert.equal(scoreRun(d),null);
  d.state='fight';
  d.hurt('shot');
  d.phaseStart(1);
  assert.equal(d.p.hp,2);
  assert.equal(d.stats.hits,1);
  assert.equal(scoreRun(d),null);
  d.state='won';d.elapsed=50;d.stats.perfect=20;
  const result=scoreRun(d);
  assert.equal(result.total,10000+12000+32000+15000);
  assert.equal(result.rank,'B');
  d.state='lost';
  assert.equal(scoreRun(d),null);
});

test('each perfect, faster clear and avoided hit increases points',()=>{
  const base=tally(60000,1,16);
  assert.ok(tally(59990,1,16).total>base.total);
  assert.equal(tally(60000,1,17).total-base.total,750);
  assert.equal(tally(60000,0,16).total-base.total,18000);
  assert.equal(base.total-tally(60000,2,16).total,12000);
});
test('all five ranks and their inclusive cutoffs',()=>{
  for(const [threshold,rank,below] of [[95000,'S','A'],[75000,'A','B'],[55000,'B','C'],[40000,'C','D']]){
    assert.equal(grade(threshold),rank);
    assert.equal(grade(threshold-1),below);
  }
  assert.equal(tally(44200,0,48).rank,'S');
  assert.equal(tally(90000,2,10).rank,'D');
});
test('three-letter scores persist, sorted, with only ten slots',()=>{
  const db=memory(),b=new Scoreboard(()=>db);
  for(const name of ['','AA','AAAA','aAa','AB1','<b>'])assert.equal(b.add(tally(45000,0,2),name),null);
  assert.equal(b.add(null,'AAA'),null);
  for(let i=0;i<13;i++)b.add(tally(60000,1,i),'ABC');
  const board=new Scoreboard(()=>db);
  assert.deepEqual(board.rows.map(r=>r.perfect),[12,11,10,9,8,7,6,5,4,3]);
  assert.equal(board.add(tally(60000,1,3),'XYZ'),null);
  assert.equal(board.add(tally(60000,1,2),'DEF'),null);
  assert.equal(board.add(tally(44000,0,48),'TOP'),board.rows[0]);
  assert.equal(board.rows.length,10);
});
test('equal totals favor faster times, then earlier entries on a complete tie',()=>{
  const db=memory(),b=new Scoreboard(()=>db);
  b.add(tally(80000,0,16),'AAA');
  b.add(tally(50000,0,0),'BBB');
  b.add(tally(50000,0,0),'CCC');
  assert.deepEqual(b.rows.map(r=>r.name),['BBB','CCC','AAA']);
});
test('invalid saved data cannot inject a name or points into the board',()=>{
  const db=memory();
  db.setItem(SCORE_KEY,'{');
  const b=new Scoreboard(()=>db);
  assert.deepEqual(b.rows,[]);
  const valid={name:'XYZ',ms:50000,perfect:0,hits:2,total:999999};
  db.setItem(SCORE_KEY,JSON.stringify([null,valid,{...valid,name:'<b>'},{...valid,ms:0},{...valid,hits:3}]));
  b.load();
  assert.equal(b.rows.length,1);
  assert.equal(b.rows[0].total,42000);
});
test('blocked storage keeps a temporary leaderboard',()=>{
  const b=new Scoreboard(()=>{throw Error('Storage disabled')});
  b.add(tally(50000,0,22),'ACE');
  b.load();
  assert.equal(b.temporary,true);
  assert.equal(b.rows[0].name,'ACE');
});
test('the original Oni-9 board and Vesper board persist independently',()=>{
  const db=memory(),key='novaBreak.vesper.v1';
  new Scoreboard(()=>db).add(tally(49000,0,20),'ONI');
  new Scoreboard(()=>db,key).add(tally(61000,1,11),'VES');
  assert.deepEqual(new Scoreboard(()=>db).rows.map(r=>r.name),['ONI']);
  assert.deepEqual(new Scoreboard(()=>db,key).rows.map(r=>r.name),['VES']);
});

const roster=['oni','vesper','redline','deadair'];
function progression(data={},existing=[]){
  const boards=Object.fromEntries(roster.map(id=>[id,{rows:existing.includes(id)?[{}]:[]}]));
  return new Progression(roster,boards,()=>({
    getItem:key=>data[key],setItem:(key,value)=>{data[key]=value}
  }));
}
function victory(boss,options={}){
  const d=new Duel(undefined,{boss,...options});
  d.state='won';d.elapsed=45;
  return d;
}
test('ranked clears reveal one boss at a time even without saving initials',()=>{
  const data={};
  for(const [i,id] of roster.entries()){
    const progress=progression(data);
    assert.deepEqual(roster.filter(b=>progress.has(b)),roster.slice(0,i+1));
    assert.equal(progress.clear(victory(id)),roster[i+1]??null);
    assert.equal(progress.clear(victory(id)),null);
  }
  assert.equal(data.novaVesperUnlocked,'1');
  assert.equal(progression(data).count,4);
});
test('legacy ranked clears count and experimental scores cannot bypass locks',()=>{
  assert.equal(progression({},['oni']).count,2);
  assert.equal(progression({},['vesper']).count,3);
  assert.equal(progression({},['redline','deadair']).count,1);
});
test('practice, inspection, losses and out-of-order victories never advance progression',()=>{
  const p=progression();
  for(const id of roster){
    for(const settings of [{practice:true},{phase:1},{infiniteHealth:true},{inspection:true}]){
      const d=victory(id,settings);
      assert.equal(scoreRun(d),null);
      assert.equal(p.clear(d),null);
    }
    const loss=victory(id);loss.state='lost';
    assert.equal(p.clear(loss),null);
  }
  assert.equal(p.clear(victory('vesper')),null);
  assert.equal(p.count,1);
});
