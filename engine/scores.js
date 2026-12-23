'use strict';

const BOARD_SIZE=10;
// A winning pilot can lose all but the last heart in each phase.
const MAX_CLEAR_HITS=2*((typeof module==='undefined'?TUNING:require('./rules.js').TUNING).lives[0]-1);
const SCORE_KEY='novaBreak.highScores.v1';
const INITIALS_KEY='novaBreak.initials';
const validName=name=>typeof name==='string'&&/^[A-Z]{3}$/.test(name);
const hasClear=board=>board?.rows.some(row=>row.scoring!==3);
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

// Losses measure progress only. Each phase is worth 10,000 points.
function attemptScore(ms,hits,perfect,phase,hp,max){
  const total=phase*10000+Math.floor((max-hp)*10000/max);
  return {ms,hits,perfect,phase,hp,max,total,scoring:3};
}

function scoreRun(duel){
  if(duel.state==='lost'&&duel.mode==='standard'&&!duel.practice&&!duel.inspection){
    return attemptScore(Math.max(1,Math.round(duel.elapsed*1000)),duel.stats.hits,duel.stats.perfect,
      duel.phase,duel.b.hp,duel.b.max);
  }
  if(!publicClear(duel)||duel.mode==='story')return null;
  return tally(Math.max(1,Math.round(duel.elapsed*1000)),duel.stats.hits,duel.stats.perfect);
}

function compareScores(a,b){
  if((a.scoring===3)!==(b.scoring===3))return a.scoring===3?1:-1;
  return b.total-a.total||a.ms-b.ms||a.hits-b.hits||b.perfect-a.perfect;
}

function readBoard(raw){
  const rows=JSON.parse(raw||'[]');
  if(!Array.isArray(rows))return [];
  return rows.filter(row=>row&&validName(row.name)
    &&Number.isSafeInteger(row.ms)&&row.ms>0
    &&Number.isInteger(row.hits)&&row.hits>=0
    &&(row.scoring===3?
      [0,1].includes(row.phase)&&row.hits>=3&&row.hits<=3+2*row.phase&&
      Number.isInteger(row.max)&&row.max>0&&row.max<=9999&&
      Number.isInteger(row.hp)&&row.hp>=0&&row.hp<=row.max:
      [undefined,1,2].includes(row.scoring)&&row.hits<=(row.scoring===2?MAX_CLEAR_HITS:2))
    &&Number.isSafeInteger(row.perfect)&&row.perfect>=0&&row.perfect<1000)
    .map(row=>{
      const score=row.scoring===3?attemptScore(row.ms,row.hits,row.perfect,row.phase,row.hp,row.max):
        tally(row.ms,row.hits,row.perfect,row.scoring??1);
      if(typeof row.build==='string'&&typeof row.simulation==='string'){
        score.build=row.build;
        score.simulation=row.simulation;
      }
      return {...score,name:row.name};
    })
    .sort(compareScores).slice(0,BOARD_SIZE);
}

class Scoreboard{
  lastName(fallback){
    try{
      const name=this.storage().getItem(INITIALS_KEY);
      return validName(name)?name:fallback;
    }catch{return fallback}
  }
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
    if(!this.qualifies(score)||!validName(name))return null;
    const entry={...score,name};
    this.rows=[...this.rows,entry].sort(compareScores).slice(0,BOARD_SIZE);
    try{
      this.storage().setItem(this.key,JSON.stringify(this.rows,['name','ms','hits','perfect','scoring','phase','hp','max','build','simulation']));
    }catch{this.temporary=true}
    try{this.storage().setItem(INITIALS_KEY,name)}catch{}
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
    if(hasClear(boards.vesper))this.count=3;
    else if(hasClear(boards.oni))this.count=2;
    this.storyCount=this.count;
    const read=key=>{try{return storage().getItem(key)}catch{return null}};
    const last=roster.at(-1);
    this.finished=read(this.finishKey())==='1'||!!hasClear(boards[last]);
    for(let i=this.count;i<roster.length;i++){
      const key=this.key(roster[i]),previous=boards[roster[i-1]];
      const shared=read(key)==='1';
      // Old shared flags didn't record the difficulty. Keep access unless a
      // Story-only score identifies the clear. Never rewrite retired boards.
      let storyWin=false;
      try{storyWin=readBoard(read(previous.key+'.story')).length>0}catch{}
      if(this.count===i&&(read(key+'.standard')==='1'||shared&&(!storyWin||hasClear(previous))))this.count++;
      if(this.storyCount===i&&(this.count>i||shared||storyWin||read(key+'.story')==='1'))this.storyCount++;
    }
  }
  finishKey(){return 'novaBreak.cleared.'+this.roster.at(-1)+'.standard'}
  key(id){return id==='vesper'?'novaVesperUnlocked':'novaBreak.unlocked.'+id}
  has(id,mode='standard'){
    const i=this.roster.indexOf(id);
    return i>=0&&i<(mode==='story'?this.storyCount:mode==='standard'?this.count:0);
  }
  clear(d){
    if(!publicClear(d))return null;
    const mode=d.mode??'standard';
    const index=this.roster.indexOf(d.boss);
    if(mode==='standard'&&index===this.roster.length-1&&this.has(d.boss,mode)){
      this.finished=true;
      try{this.storage().setItem(this.finishKey(),'1')}catch{}
    }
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
