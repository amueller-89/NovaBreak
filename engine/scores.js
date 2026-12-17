'use strict';

const BOARD_SIZE=10;
// A winning pilot can lose all but the last heart in each phase.
const MAX_CLEAR_HITS=2*((typeof module==='undefined'?TUNING:require('./rules.js').TUNING).lives[0]-1);
const SCORE_KEY='novaBreak.highScores.v1';
const RANKS={S:95000,A:75000,B:55000,C:40000,D:0};

function grade(points,hits=0){
  return Object.keys(RANKS).find(rank=>points>=RANKS[rank]&&(rank!=='S'||hits===0));
}

function tally(ms,hits,perfect,scoring=2){
  const victory=40000;
  // Original boards stored only the run stats. Preserve their totals and ranks.
  const penalty=scoring===1?[0,18000,30000][hits]:10000*hits;
  const speed=Math.floor(1600000000/ms);
  const precision=750*perfect;
  const total=victory-penalty+speed+precision;
  const rank=grade(total,scoring===1?0:hits);
  return {ms,hits,perfect,scoring,victory,penalty,speed,precision,total,rank};
}

function publicClear(duel){
  return duel.state==='won'&&!duel.practice&&!duel.inspection;
}

function scoreRun(duel){
  if(!publicClear(duel)||duel.mode==='story')return null;
  return tally(Math.max(1,Math.round(duel.elapsed*1000)),duel.stats.hits,duel.stats.perfect);
}

function compareScores(a,b){
  return b.total-a.total||a.ms-b.ms||a.hits-b.hits||b.perfect-a.perfect;
}

function readBoard(raw){
  const rows=JSON.parse(raw||'[]');
  if(!Array.isArray(rows))return [];
  return rows.filter(row=>row&&typeof row.name==='string'&&/^[A-Z]{3}$/.test(row.name)
    &&Number.isSafeInteger(row.ms)&&row.ms>0
    &&[undefined,1,2].includes(row.scoring)
    &&Number.isInteger(row.hits)&&row.hits>=0&&row.hits<=(row.scoring===2?MAX_CLEAR_HITS:2)
    &&Number.isSafeInteger(row.perfect)&&row.perfect>=0&&row.perfect<1000)
    .map(row=>({...tally(row.ms,row.hits,row.perfect,row.scoring??1),name:row.name}))
    .sort(compareScores).slice(0,BOARD_SIZE);
}

class Scoreboard{
  static forRoster(roster,storage){
    return Object.fromEntries(roster.map(boss=>{
      const key=boss==='oni'?SCORE_KEY:'novaBreak.'+boss+'.v1';
      return [boss,Object.assign(new Scoreboard(storage,key),{boss})];
    }));
  }
  constructor(storage,key=SCORE_KEY){
    this.storage=storage;
    this.key=key;
    this.rows=[];
    this.temporary=false;
    this.load();
  }
  load(){
    if(this.temporary)return;
    try{
      this.rows=readBoard(this.storage().getItem(this.key));
    }catch(error){
      if(!(error instanceof SyntaxError))this.temporary=true;
    }
  }
  qualifies(score){
    return !!score&&(this.rows.length<BOARD_SIZE||compareScores(score,this.rows.at(-1))<0);
  }
  add(score,name){
    this.load();
    if(!this.qualifies(score)||typeof name!=='string'||!/^[A-Z]{3}$/.test(name))return null;
    const entry={...score,name};
    this.rows=[...this.rows,entry].sort(compareScores).slice(0,BOARD_SIZE);
    try{
      this.storage().setItem(this.key,JSON.stringify(this.rows,['name','ms','hits','perfect','scoring']));
    }catch{this.temporary=true}
    return entry;
  }
}
// Each clear persists immediately, even when initials are skipped.
class Progression{
  constructor(roster,boards,storage){
    this.roster=roster;
    this.storage=storage;
    this.count=1;
    // Legacy Vesper scores also prove Oni-9 was cleared. Older experimental
    // boards stay intact without bypassing the new unlock order.
    if(boards.vesper?.rows.length)this.count=3;
    else if(boards.oni.rows.length)this.count=2;
    this.storyCount=this.count;
    const read=key=>{try{return storage().getItem(key)}catch{return null}};
    for(let i=this.count;i<roster.length;i++){
      const key=this.key(roster[i]),previous=boards[roster[i-1]];
      const shared=read(key)==='1';
      // Old shared flags didn't record the difficulty. Keep access unless a
      // Story-only score identifies the clear. Never rewrite retired boards.
      let storyWin=false;
      try{storyWin=readBoard(read(previous.key+'.story')).length>0}catch{}
      if(this.count===i&&(read(key+'.standard')==='1'||shared&&(!storyWin||previous.rows.length)))this.count++;
      if(this.storyCount===i&&(this.count>i||shared||storyWin||read(key+'.story')==='1'))this.storyCount++;
    }
  }
  key(id){return id==='vesper'?'novaVesperUnlocked':'novaBreak.unlocked.'+id}
  has(id,mode='standard'){
    const i=this.roster.indexOf(id);
    return i>=0&&i<(mode==='story'?this.storyCount:mode==='standard'?this.count:0);
  }
  clear(d){
    if(!publicClear(d))return null;
    const mode=d.mode??'standard';
    const index=this.roster.indexOf(d.boss);
    const next=this.roster[index+1];
    if(!next||!this.has(d.boss,mode)||this.has(next,mode))return null;
    if(mode==='standard')this.count++;
    this.storyCount=Math.max(this.storyCount,index+2);
    const key=this.key(next);
    try{
      this.storage().setItem(key+'.'+mode,'1');
      if(mode==='standard')this.storage().setItem(key,'1');
    }catch{}
    return next;
  }
}
if(typeof module!=='undefined')module.exports={Progression,Scoreboard,grade,scoreRun,tally,SCORE_KEY};
