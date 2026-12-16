'use strict';
{
  const fight=typeof module==='undefined'?OniFight:require('./attacks.js');
  const boss={
    fight,
    id:'oni',name:'Oni-9',title:'Core Overdrive',second:'CORE OVERDRIVE',
    hp:[260,360],devOnly:false,art:{boss:'boss',bg:'arena'},
    portrait:'boss',
    hints:()=>({lanes:'Roll sideways out of the striped lanes. Stay in the gap until the red light fades.'}),
    titleAt:fight.titleAt,holdAt:3.4,entrance:4.52,recoverAt:1.9
  };
  if(typeof module!=='undefined')module.exports=boss;
  else registerBoss(boss);
}
