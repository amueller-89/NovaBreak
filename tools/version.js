'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const {BOSS_FOLDERS,BOSSES}=require('../engine/registry.js');
const files=['rules','random','duel','input','pilot','projectiles','rhythm','cinematic','patterns','pattern-duel'].map(n=>'engine/'+n+'.js')
  .concat(BOSS_FOLDERS.flatMap(folder=>['attacks','patterns'].map(name=>'bosses/'+folder+'/'+name+'.js')));
function simulationId(read=file=>fs.readFileSync(path.resolve(__dirname,'..',file),'utf8'),roster=BOSSES){
  const metadata=Object.values(roster).map(({id,hp,devOnly,titleAt,holdAt,entrance,recoverAt})=>
    [id,hp,devOnly,titleAt,holdAt,entrance,recoverAt]);
  const hash=createHash('sha256').update(JSON.stringify(metadata));
  for(const file of files)hash.update(file).update(read(file).replaceAll('\r\n','\n'));
  return hash.digest('hex').slice(0,24);
}
module.exports=simulationId;
