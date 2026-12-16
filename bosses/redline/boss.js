'use strict';
{
  const fight=typeof module==='undefined'?RailFight:require('./attacks.js');
  const boss={
    fight,
    id:'redline',name:'Redline',title:'The Last Express',second:'SWITCHBACK',
    hp:[340,515],devOnly:false,art:{redline:'redline',crossing:'crossing'},
    portrait:'redline',
    guide:()=>'Keep tapping in pairs while moving to cyan. Roll up or down one lane and parry mid-roll.',
    hints:()=>({
      rail:'Move or roll into the cyan track before the train arrives. Stay there until the clear track changes.',
      spark:'Tap twice, rest one count, repeat. Keep parrying the rings even as you roll between tracks.'
    }),
    titleAt:fight.titleAt,holdAt:3.55,entrance:4.5,recoverAt:1.9
  };
  if(typeof module!=='undefined')module.exports=boss;
  else registerBoss(boss);
}
