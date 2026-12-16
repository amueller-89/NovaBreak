'use strict';
{
  const boss={
    id:'redline',name:'Redline',title:'The Last Express',second:'SWITCHBACK',
    hp:[340,515],devOnly:true,art:{redline:'redline',crossing:'crossing'},
    titleAt:2.15,holdAt:3.55,entrance:4.5,recoverAt:1.9
  };
  if(typeof module!=='undefined')module.exports=boss;
  else BOSSES[boss.id]=boss;
}
