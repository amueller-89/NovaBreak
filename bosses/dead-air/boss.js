'use strict';
{
  const fight=typeof module==='undefined'?AirFight:require('./attacks.js');
  const boss={
    fight,
    id:'deadair',name:'Dead Air',title:'The Pirate Broadcaster',second:'SECOND SET',
    hp:[320,465],devOnly:true,art:{deadair:'deadair',broadcast:'broadcast'},
    titleAt:fight.titleAt,holdAt:3.6,entrance:4.5,recoverAt:1.9
  };
  if(typeof module!=='undefined')module.exports=boss;
  else BOSSES[boss.id]=boss;
}
