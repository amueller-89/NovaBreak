'use strict';
{
  const fight=typeof module==='undefined'?VesperFight:require('./attacks.js');
  const boss={
    fight,
    id:'vesper',name:'Vesper',title:'The Mourning Bell',second:'COUNTERPOINT',
    hp:[280,515],devOnly:false,art:{vesper:'vesper',observatory:'observatory'},
    portrait:'vesper',
    guide:phase=>phase?'Echo twice. Rest two counts before each Echo.':'Echo the melody after two counts of rest.',
    hints:phase=>({duet:phase?'Echo the Call twice. Rest two counts before each Echo. Parry cyan rings and redirect gold notes.':
      'Listen for eight counts, rest for two, then echo the melody. Parry cyan rings and redirect gold notes.'}),
    titleAt:fight.titleAt,holdAt:3.08,entrance:4.5,recoverAt:1.9
  };
  if(typeof module!=='undefined')module.exports=boss;
  else registerBoss(boss);
}
