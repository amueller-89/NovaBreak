'use strict';
// Folder order is roster order. Classic scripts also work directly from file://.
const BOSS_FOLDERS=['oni-9','vesper','redline','dead-air'];
const BOSSES={};
if(typeof module!=='undefined'){
  for(const folder of BOSS_FOLDERS){
    const boss=require('../bosses/'+folder+'/boss.js');
    BOSSES[boss.id]=boss;
  }
  module.exports={BOSS_FOLDERS,BOSSES};
}
