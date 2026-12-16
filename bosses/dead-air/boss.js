'use strict';
{
  const fight=typeof module==='undefined'?AirFight:require('./attacks.js');
  const boss={
    fight,
    id:'deadair',name:'Dead Air',title:'The Pirate Broadcaster',second:'SECOND SET',
    hp:[320,465],devOnly:false,art:{deadair:'deadair',broadcast:'broadcast'},
    portrait:'deadair',
    guide:()=>'Only the LIVE TV can hit you. Hollow shots turn solid when the host snaps to their channel.',
    parryHint:'Tap once per solid cyan shot. The trail shows which TV fired it.',
    hints:()=>({shot:'Hollow shots are harmless until their TV takes over. Watch NEXT before the snap, then parry cyan and dodge red.'}),
    titleAt:fight.titleAt,holdAt:3.6,entrance:4.5,recoverAt:1.9
  };
  if(typeof module!=='undefined')module.exports=boss;
  else registerBoss(boss);
}
