'use strict';
{
  const fight=typeof module==='undefined'?AirFight:require('./attacks.js');
  const boss={
    fight,
    id:'deadair',
    hp:[320,465],devOnly:false,art:{deadair:'deadair',broadcast:'broadcast'},
    portrait:'deadair',
    titleAt:fight.titleAt,holdAt:3.6,entrance:4.5,recoverAt:1.9
  };
  if(typeof module!=='undefined')module.exports=boss;
  else registerBoss(boss);
}
