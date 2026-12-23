'use strict';
// This browser owns the token. Only its digest is stored with submitted scores.
class GlobalScores{
  static url='https://nova-break-scores.amueller.workers.dev/v1/scores';
  static preference='novaBreak.shareScores';
  static token='novaBreak.scoreToken';
  static prefix='novaBreak.pendingScore.';
  static random(bytes){
    return Array.from(crypto.getRandomValues(new Uint8Array(bytes)),n=>n.toString(16).padStart(2,'0')).join('');
  }
  constructor(storage,refresh){
    this.refresh=refresh;
    this.sharing=false;
    this.cache=new Map();
    this.delay=5000;
    try{
      this.storage=storage();
      this.sharing=this.storage.getItem(GlobalScores.preference)!=='off';
      this.token=this.storage.getItem(GlobalScores.token);
    }catch{}
  }
  pending(){
    const items=[];
    try{
      for(const key of Object.keys(this.storage)){
        if(!key.startsWith(GlobalScores.prefix))continue;
        try{
          const item=JSON.parse(this.storage.getItem(key));
          if(item.created>Date.now()-7*86400000&&item.key===key&&/^[a-z0-9_-]+$/.test(item.boss)){
            items.push(item);
            continue;
          }
        }catch{}
        this.storage.removeItem(key);
      }
    }catch{}
    return items.sort((a,b)=>a.created-b.created);
  }
  setSharing(on,persist=true){
    this.sharing=on;
    if(persist)try{this.storage.setItem(GlobalScores.preference,on?'on':'off')}catch{}
    if(!on){
      clearTimeout(this.timer);
      this.active?.abort();
      for(const item of this.pending())this.discard(item);
    }
  }
  discard(item){
    try{this.storage.removeItem(item.key)}catch{}
  }
  submit(boss,name,score){
    if(!this.sharing||this.deleting)return;
    try{
      const storage=this.storage;
      if(storage.getItem(GlobalScores.preference)==='off')return;
      this.token=storage.getItem(GlobalScores.token)||GlobalScores.random(32);
      storage.setItem(GlobalScores.token,this.token);
      const submission=GlobalScores.random(16),key=GlobalScores.prefix+submission;
      const {ms,hits,perfect,total,scoring,build,simulation}=score;
      const data={submission,build,simulation,scoring,name,ms,hits,perfect,total,
        rank:score.rank??null,phase:score.phase??null};
      const queue=this.pending();
      while(queue.length>=24)this.discard(queue.shift());
      storage.setItem(key,JSON.stringify({key,boss,created:Date.now(),data}));
      this.flush();
    }catch{} // A full or disabled store must never interrupt the local save.
  }
  async flush(){
    if(!this.sharing||!this.token||this.deleting)return;
    if(this.active){this.again=true;return}
    clearTimeout(this.timer);
    this.again=false;
    try{
      const task=this.active=new AbortController();
      for(const item of this.pending()){
        if(task.signal.aborted||this.storage.getItem(GlobalScores.token)!==this.token||
          this.storage.getItem(GlobalScores.preference)==='off')return;
        const response=await fetch(GlobalScores.url+'/'+item.boss,{
          method:'POST',headers:{Authorization:'Bearer '+this.token,'Content-Type':'application/json'},
          body:JSON.stringify(item.data),signal:AbortSignal.any([task.signal,AbortSignal.timeout(6000)])
        });
        if(!response.ok&&![400,413].includes(response.status))throw Error();
        this.discard(item);
        this.delay=5000;
        if(response.ok)this.refresh(item.boss);
      }
    }catch{
      if(this.sharing&&!this.active?.signal.aborted){
        this.again=false;
        this.timer=setTimeout(()=>this.flush(),this.delay);
        this.delay=Math.min(this.delay*3,300000);
      }
    }finally{
      this.active=null;
      if(this.again)this.flush();
    }
  }
  async remove(){
    if(!this.token||this.deleting)return false;
    this.deleting=true;
    this.setSharing(false);
    try{
      const response=await fetch(GlobalScores.url,{method:'DELETE',
        headers:{Authorization:'Bearer '+this.token},signal:AbortSignal.timeout(8000)});
      if(!response.ok)return false;
      this.storage.removeItem(GlobalScores.token);
      this.token=null;
      this.cache.clear();
      return true;
    }catch{return false}
    finally{this.deleting=false}
  }
  async load(boss){
    try{
      this.read?.abort();
      const task=this.read=new AbortController();
      const response=await fetch(GlobalScores.url+'/'+boss,{
        signal:AbortSignal.any([task.signal,AbortSignal.timeout(6000)])
      });
      if(!response.ok)return false;
      const rows=await response.json();
      const count=n=>Number.isSafeInteger(n)&&n>=0;
      if(task.signal.aborted||!Array.isArray(rows)||rows.length>10||!rows.every(r=>
        typeof r.name==='string'&&/^[A-Z]{3}$/.test(r.name)&&count(r.ms)&&count(r.total)&&
        (r.phase===null?typeof r.rank==='string'&&/^[A-Z]{1,4}$/.test(r.rank):count(r.phase)&&r.rank===null)))return false;
      this.cache.set(boss,rows);
      return true;
    }catch{return false}
  }
}
if(typeof module!=='undefined')module.exports=GlobalScores;
