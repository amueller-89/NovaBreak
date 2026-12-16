'use strict';
{
  const boss={
    id:'oni',name:'Oni-9',title:'Core Overdrive',second:'CORE OVERDRIVE',
    hp:[260,360],devOnly:false,art:{boss:'boss',bg:'arena'},
    titleAt:2.1,holdAt:3.4,entrance:4.52,recoverAt:1.9
  };
  if(typeof module!=='undefined')module.exports=boss;
  else BOSSES[boss.id]=boss;
}
