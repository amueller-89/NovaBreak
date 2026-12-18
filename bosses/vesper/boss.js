'use strict';
{
  const fight=typeof module==='undefined'?VesperFight:require('./attacks.js');
  const boss={
    fight,
    id:'vesper',seedStory:true,
    hp:[280,515],devOnly:false,art:{vesper:'vesper',observatory:'observatory'},
    portrait:'vesper',
    titleAt:fight.titleAt,holdAt:3.08,entrance:4.5,recoverAt:1.9
  };
  if(typeof module!=='undefined')module.exports=boss;
  else registerBoss(boss);
}
