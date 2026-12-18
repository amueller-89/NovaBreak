'use strict';
const patternData=typeof module==='undefined'?Patterns:require('../engine/patterns.js');
class PatternLibrary{
  constructor(){
    this.state={rows:[],defaults:{},drafts:{}};
    this.queue=Promise.resolve();
    this.memory=false;
    this.fallback=new Set();
  }
  static id(){return crypto.randomUUID()}
  static parts(kind,data){
    if(kind==='phrase')return [data];
    const phases=kind==='phase'?[data]:data.phases;
    return phases.flatMap(f=>f.slots.flatMap(s=>[s.phrase,...s.pool]));
  }
  static check(r){
    patternData.validate(r.boss,r.n,r.kind,r.data);
    return r;
  }
  async load({temporary=false}={}){
    if(temporary){this.memory=true;return this}
    try{
      this.db=await new Promise((ok,fail)=>{
        const req=indexedDB.open('nova.patterns',1);
        req.onupgradeneeded=()=>req.result.createObjectStore('library');
        req.onsuccess=()=>ok(req.result);
        req.onerror=()=>fail(req.error);
        req.onblocked=()=>fail(Error('blocked'));
      });
      const value=await new Promise((ok,fail)=>{
        const r=this.db.transaction('library').objectStore('library').get('v1');
        r.onsuccess=()=>ok(r.result);
        r.onerror=()=>fail(r.error);
      });
      if(value){
        this.state=value;
        for(const row of this.state.rows){
          try{PatternLibrary.check(row)}catch{row.archived=true;row.incompatible=true}
        }
        for(const boss of Object.keys(value.defaults))this.current(boss);
      }
    }catch{this.memory=true}
    return this;
  }
  write(){
    // Serialized writes keep rapid undo, switching profiles and saves in order.
    this.queue=this.queue.then(async()=>{
      if(!this.db)return false;
      try{
        await new Promise((ok,fail)=>{
          const tx=this.db.transaction('library','readwrite');
          tx.oncomplete=ok;
          tx.onabort=tx.onerror=fail;
          tx.objectStore('library').put(this.state,'v1');
        });
        this.memory=false;
        return true;
      }catch{this.memory=true;return false}
    });
    return this.queue;
  }
  builtins(boss){
    const data=patternData.original(boss);
    const row=(kind,data,n=0)=>({kind,boss,n,data,builtin:true,revision:0});
    return [row('profile',data),...data.phases.flatMap((f,n)=>[row('phase',f,n),...f.slots.map(s=>row('phrase',s.phrase,n))])];
  }
  current(boss){
    const id=this.state.defaults[boss];
    const row=this.state.rows.find(r=>r.boss===boss&&r.kind==='profile'&&!r.archived&&r.data.id===id);
    if(id&&!row){this.fallback.add(boss);delete this.state.defaults[boss]}
    return row;
  }
  uses(boss,id){
    return this.state.rows.filter(r=>r.boss===boss&&r.kind==='profile'&&!r.incompatible&&
      PatternLibrary.parts('profile',r.data).some(p=>p.id===id));
  }
  // Apply a complete batch only after checking every touched profile.
  save(kind,boss,n,data,{as=false,every=new Set()}={}){
    const rows=structuredClone(this.state.rows);
    const next=structuredClone(data);
    let row=!as&&rows.find(r=>r.kind===kind&&r.data.id===next.id&&r.boss===boss);
    if(!row){
      next.id=PatternLibrary.id();
      row={kind,boss,n,revision:0};
      rows.push(row);
    }
    const revise=(r,value)=>{
      const checked=PatternLibrary.check({...r,data:value});
      if(r.data)r.old=r.data;
      r.data=checked.data;
      r.updated=Date.now();
      r.revision++;
    };
    if(kind==='profile'){
      const groups=new Map();
      for(const p of PatternLibrary.parts('profile',next)){
        if(!groups.has(p.id))groups.set(p.id,[]);
        groups.get(p.id).push(p);
      }
      const forks=new Map();
      for(const other of rows){
        if(other===row||other.boss!==boss||other.kind!=='profile'||other.incompatible)continue;
        const value=structuredClone(other.data);
        let changed=false;
        for(const p of PatternLibrary.parts('profile',value)){
          const source=groups.get(p.id)?.[0];
          if(!source||JSON.stringify(p)===JSON.stringify(source))continue;
          if(every.has(p.id)){
            Object.assign(p,structuredClone(source));
            changed=true;
          }else if(!forks.has(p.id))forks.set(p.id,PatternLibrary.id());
        }
        if(changed)revise(other,value);
      }
      for(const [id,fork] of forks)for(const p of groups.get(id))p.id=fork;
    }
    revise(row,next);
    this.state.rows=rows;
    return row;
  }
  bundle(rows=this.state.rows){
    return JSON.stringify({format:'nova-patterns',version:1,items:rows.map(({kind,boss,n,data,archived})=>
      ({kind,boss,n,data,archived:!!archived}))},null,2);
  }
  parse(source){
    if(typeof source!=='string'||source.length>8*1024*1024)throw Error('budget');
    let blob=JSON.parse(source);
    if(blob?.format==='nova-release'){
      const release=typeof module==='undefined'?ReleaseFile:require('./release.js');
      const profiles=Object.entries(release.validate(blob).profiles);
      if(!profiles.length)throw Error('noProfiles');
      // Import as ordinary copies. Never apply preferences or change defaults.
      blob={format:'nova-patterns',version:1,items:profiles.map(([boss,{data}])=>({kind:'profile',boss,n:0,data}))};
    }
    if(blob.format!=='nova-patterns'||blob.version!==1||!Array.isArray(blob.items)||!blob.items.length||blob.items.length>1000)throw Error('invalid');
    const ids=new Map();
    const remap=o=>{
      if(!ids.has(o.id))ids.set(o.id,PatternLibrary.id());
      o.id=ids.get(o.id);
    };
    return blob.items.map(({kind,boss,n,data,archived})=>{
      PatternLibrary.check({kind,boss,n,data});
      if(kind==='profile')remap(data);
      if(kind!=='phrase')for(const f of kind==='phase'?[data]:data.phases)remap(f);
      for(const p of PatternLibrary.parts(kind,data))remap(p);
      return {kind,boss,n,data,archived:!!archived,revision:1,updated:Date.now()};
    });
  }
}
if(typeof module!=='undefined')module.exports=PatternLibrary;
