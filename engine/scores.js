'use strict';

const BOARD_SIZE=10;
const SCORE_KEY='novaBreak.highScores.v1';
const RANKS={S:95000,A:75000,B:55000,C:40000,D:0};

function grade(points){
  return Object.keys(RANKS).find(rank=>points>=RANKS[rank]);
}

function tally(ms,hits,perfect){
  const victory=10000;
  const survival=[30000,12000,0][hits];
  const speed=Math.floor(1600000000/ms);
  const precision=750*perfect;
  const total=victory+survival+speed+precision;
  return {ms,hits,perfect,victory,survival,speed,precision,total,rank:grade(total)};
}

function scoreRun(duel){
  if(duel.state!=='won'||duel.practice||duel.inspection)return null;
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
    &&[0,1,2].includes(row.hits)
    &&Number.isSafeInteger(row.perfect)&&row.perfect>=0&&row.perfect<1000)
    .map(row=>({...tally(row.ms,row.hits,row.perfect),name:row.name}))
    .sort(compareScores).slice(0,BOARD_SIZE);
}

class Scoreboard{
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
      this.storage().setItem(this.key,JSON.stringify(this.rows,['name','ms','hits','perfect']));
    }catch{this.temporary=true}
    return entry;
  }
}
if(typeof module!=='undefined')module.exports={Scoreboard,grade,scoreRun,tally,SCORE_KEY};
