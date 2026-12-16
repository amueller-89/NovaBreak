'use strict';
// A proposal contains only explicitly selected values. Missing keys mean
// "leave unchanged", even when a local practice preference differs.
const ReleaseFile=(()=>{
  const patterns=typeof module==='undefined'?Patterns:require('../engine/patterns.js');
  const bosses=typeof module==='undefined'?BOSSES:require('../engine/registry.js').BOSSES;
  const rules=typeof module==='undefined'?TUNING:require('../engine/rules.js').TUNING;
  const maxBytes=8*1024*1024;
  const check=ok=>{if(!ok)throw Error('invalid')};
  function keys(obj,allowed){
    check(obj&&Object.getPrototypeOf(obj)===Object.prototype);
    const names=Object.keys(obj);
    check(names.every(k=>allowed.includes(k)));
    return names;
  }
  function validate(file){
    keys(file,['format','version','build','simulation','profiles','tuning']);
    check(file.format==='nova-release'&&file.version===1);
    check(typeof file.build==='string'&&/^[a-f0-9]{16}$/.test(file.build));
    check(typeof file.simulation==='string'&&/^[a-f0-9]{24}$/.test(file.simulation));
    const profiles=keys(file.profiles,Object.keys(bosses));
    const tuning=keys(file.tuning,Object.keys(rules));
    check(profiles.length||tuning.length);
    for(const boss of profiles){
      const row=file.profiles[boss];
      keys(row,['revision','data']);
      check(Number.isSafeInteger(row.revision)&&row.revision>=0);
      patterns.validate(boss,0,'profile',row.data);
    }
    for(const key of tuning){
      const [,min,max,step]=rules[key],v=file.tuning[key];
      const valid=n=>Number.isFinite(n)&&n>=min&&n<=max&&(n-min)%step===0;
      if(key==='dodge'){
        const ids=keys(v,Object.keys(bosses));
        check(ids.length&&ids.every(id=>valid(v[id])));
      }else check(valid(v));
    }
    return file;
  }
  function encode(build,simulation,rows,tuning){
    const profiles={};
    for(const {boss,kind,revision,data,archived,incompatible} of rows){
      check(kind==='profile'&&!archived&&!incompatible&&Object.hasOwn(bosses,boss)&&!Object.hasOwn(profiles,boss));
      profiles[boss]={revision,data};
    }
    const source=JSON.stringify(validate({format:'nova-release',version:1,build,simulation,profiles,tuning}),null,2);
    if(new TextEncoder().encode(source).length>maxBytes)throw Error('budget');
    return source;
  }
  return {encode,validate,maxBytes};
})();
if(typeof module!=='undefined')module.exports=ReleaseFile;
