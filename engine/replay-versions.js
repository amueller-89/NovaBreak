'use strict';
// Append reviewed, backward-compatible simulations in release order. Each row
// changes only the rules introduced by that build. Profile hashes stay with
// the boss adapters. Never infer compatibility from dates or version numbers.
const ReplayVersions=(()=>{
  const versions=new Map();
  let rules={};
  function add(id,changes={}){
    rules=Object.freeze({...rules,...changes});
    versions.set(id,{index:versions.size,rules});
  }
  add('3fcf9e0f76ad0c7da87fd281',{
    keepRedirectCooldown:true,omitDefaultLives:true,twoHearts:true,publicModes:false,
    skipVesperLead:true,standardDodge:15,fixedWings:true,recallOniShots:true,legacyOniFans:true,
    legacyCore:21,legacyRoll:true,legacyRail:true,frozenSnap:true,legacyAirFans:true,legacyAirWaves:true
  });
  add('a92a101fe293b80c36407ac2',{keepRedirectCooldown:false});
  add('d289fc2ef7e936706683ae3c',{omitDefaultLives:false});
  add('eb8aad8a69097d7520469279',{twoHearts:false});
  add('80d94b6ae29538b28e9231e7',{publicModes:true});
  add('9a2971c4f96101ce9d279689'); // Neutral roll aim
  add('da62aaa1a0bd0e3d08d183b1'); // Practice presets
  add('d7c9ea4b5a7947c3111053e3',{skipVesperLead:false});
  add('8031c78449ecae7d6097a0a9',{standardDodge:null});
  add('5e8575008dbfadcf5cac9318'); // Mixed Oni-9 draws
  add('ed01f995d753f4473925a75c'); // Color Check
  add('a6dfcdad471ddfabd03df494',{fixedWings:false});
  add('26c5521f5c1fb41e79f49d4e'); // Switchback
  add('1ceb6b61f80f785f2424b868',{recallOniShots:false,waitForAllOniShots:true});
  add('f7ce1d1329d3b0bbe83d2cbf',{legacyOniFans:false});
  add('c4bd8fca0d62a06263430767',{legacyCore:null});
  add('656ac47feed03d45169eb83b',{legacyRoll:false});
  add('241529afe54af06446cb7975',{waitForAllOniShots:false});
  add('ec92522bbc539ae5a7e88ac7',{legacyRail:false});
  add('9e60fcbf17d2c7e56e50847f',{frozenSnap:false});
  add('4a68a8ecb990778e5be353ae',{legacyAirFans:false});
  add('9254809411126143d8216bb9',{legacyAirWaves:false});

  return Object.freeze({
    ids:Object.freeze([...versions.keys()]),
    // An experimental build can always replay itself, never another
    // unreviewed fingerprint. Missing rows must not inherit an older adapter.
    compatible(recorded,current){
      if(typeof current!=='string'||!current)return false;
      if(recorded===current)return true;
      const from=versions.get(recorded),to=versions.get(current);
      return !!from&&!!to&&from.index<to.index;
    },
    rulesFor(id){return versions.get(id)?.rules??rules}
  });
})();
if(typeof module!=='undefined')module.exports=ReplayVersions;
