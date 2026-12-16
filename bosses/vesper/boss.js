'use strict';
{
  const boss={
    id:'vesper',name:'Vesper',title:'The Mourning Bell',second:'COUNTERPOINT',
    hp:[280,515],devOnly:false,art:{vesper:'vesper',observatory:'observatory'},
    titleAt:2.1,holdAt:3.08,entrance:4.5,recoverAt:1.9
  };
  if(typeof module!=='undefined')module.exports=boss;
  else BOSSES[boss.id]=boss;
}
