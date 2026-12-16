'use strict';
// Folder order is roster order. Classic scripts also work directly from file://.
const BOSS_FOLDERS=['oni-9','vesper','redline','dead-air'];
const BOSSES={};
const bossCopy=typeof module==='undefined'?BOSS_TEXT:require('../text/bosses.js');
const renderLabel=typeof module==='undefined'?formatText:require('./text.js').formatText;
function registerBoss(boss){
  if(!boss.id||boss.id in BOSSES)throw Error('Missing or duplicate boss ID '+boss.id);
  if(!boss.art[boss.portrait])throw Error('Missing portrait for '+boss.id);
  const {name,title,second}=bossCopy[boss.id];
  Object.assign(boss,{name,title,second,defeated:renderLabel(bossCopy.defeated,{boss:name})});
  boss.plate=phase=>phase?boss.second:boss.name.toUpperCase();
  BOSSES[boss.id]=boss;
}
if(typeof module!=='undefined'){
  for(const folder of BOSS_FOLDERS){
    const boss=require('../bosses/'+folder+'/boss.js');
    registerBoss(boss);
  }
  module.exports={BOSS_FOLDERS,BOSSES};
}
