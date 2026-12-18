'use strict';
// Recent entries and pinned copies have separate IDs. Each edit is one
// transaction. Storage failures leave the in-memory copy available to export.
class ReplayLibrary{
  constructor({temporary=false}={}){
    this.rows=[];
    this.temporary=temporary;
    this.ready=this.load().catch(()=>{this.temporary=true});
  }
  async load(){
    if(this.temporary)return;
    this.db=await new Promise((resolve,reject)=>{
      const req=indexedDB.open('novaBreak.replays',1);
      req.onupgradeneeded=()=>req.result.createObjectStore('runs',{keyPath:'id'});
      req.onsuccess=()=>resolve(req.result);
      req.onblocked=req.onerror=reject;
    });
    const data=await new Promise((resolve,reject)=>{
      const req=this.db.transaction('runs').objectStore('runs').getAll();
      req.onsuccess=()=>resolve(req.result);
      req.onerror=reject;
    });
    this.rows=data.sort((a,b)=>b.date-a.date);
  }
  write(change){
    if(!this.db||this.temporary)return;
    try{
      const tx=this.db.transaction('runs','readwrite');
      tx.onabort=tx.onerror=()=>{this.temporary=true;this.onFailure?.()};
      change(tx.objectStore('runs'));
    }catch{this.temporary=true;this.onFailure?.()}
  }
  async add(tape,pinned=false){
    await this.ready;
    const id=Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-');
    const entry={id,date:Date.now(),pinned,tape};
    this.rows.unshift(entry);
    const expired=this.rows.filter(r=>!r.pinned).slice(10);
    this.rows=this.rows.filter(r=>!expired.includes(r));
    this.write(store=>{
      store.add(entry);
      for(const row of expired)store.delete(row.id);
    });
    return entry;
  }
  remove(id){
    this.rows=this.rows.filter(r=>r.id!==id);
    this.write(store=>store.delete(id));
  }
}
if(typeof module!=='undefined')module.exports=ReplayLibrary;
