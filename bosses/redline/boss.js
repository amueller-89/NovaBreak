'use strict';
{
  const fight=typeof module==='undefined'?RailFight:require('./attacks.js');
  const boss={
    fight,
    id:'redline',
    hp:[340,515],devOnly:false,art:{redline:'redline',crossing:'crossing'},
    portrait:'redline',
    titleAt:fight.titleAt,holdAt:3.55,entrance:4.5,recoverAt:1.9
  };
  if(typeof module!=='undefined')module.exports=boss;
  else registerBoss(boss);
}
