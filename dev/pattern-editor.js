'use strict';
// The workspace survives a test. DOM rendering never advances the simulation.
function createPatternEditor(root){
  const P=Patterns,L=PatternLibrary,store=new L(),t=htmlText(PATTERN_TEXT),esc=v=>escapeHTML(String(v));
  const clone=structuredClone,id=L.id,parts=L.parts;
  const ready=store.load({temporary:gameStorage.fresh});
  let boss='oni',w,rows=[],undo=[],redo=[],selection=[],mode='phrase',tab='profile',query='',filter='all',sort='updated',match=true;
  let zoom=1,snap=2,ruler='beats',offset=0,cursor=0,ripple=true,seed=1,lead=0,repeat=false,click=false,boxes=false,hp='',branch='auto';
  let message='',timer,drag,modal,pass=[],lastClick,historyKey,lastTape,context=false;
  const profile=()=>w.data,phase=()=>profile().phases[w.n],slot=()=>phase().slots[w.i],phrase=()=>slot().phrase;
  const current=()=>store.state.rows.find(r=>r.kind==='profile'&&r.data.id===profile().id);
  const adapter=()=>P.adapters[boss],unit=()=>P.eighth(adapter(),phrase());
  const selected=()=>phrase().moves[selection.at(-1)];
  const grid=()=>snap?unit()*2/snap:1/120;
  const round=v=>Math.round(v*10000)/10000;
  const quant=v=>Math.max(0,offset+Math.round((v-offset)/grid())*grid());
  const width=()=>Math.max(300,(root.querySelector('.pt-scroll')?.clientWidth||root.clientWidth-540)-56);
  const scale=()=>Math.min(460,Math.max(48,width()/phrase().duration))*zoom;
  const error=e=>t[e.message]||t.invalid;
  const button=(a,label,cls='',title='',disabled=false)=>'<button data-a="'+esc(a)+'" class="'+cls+'" title="'+(title||label)+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
  const field=(k,v,type='text',extra='')=>'<input data-f="'+esc(k)+'" type="'+type+'" '+extra+' value="'+esc(v)+'">';
  const num=(k,v,min=0,max=90,step='any')=>field(k,typeof v==='number'?round(v):v,'number','min="'+min+'" max="'+max+'" step="'+step+'"');
  const label=(title,body)=>'<label>'+title+body+'</label>';
  const toggle=(k,v,title)=>'<label class="pt-toggle">'+field(k,'','checkbox',v?'checked':'')+title+'</label>';
  const pick=(k,v,values,labels=values)=>'<select data-f="'+k+'">'+values.map((x,i)=>'<option value="'+esc(x)+'" '+(v===x?'selected':'')+'>'+labels[i]+'</option>').join('')+'</select>';
  const row=body=>'<div class="pt-row">'+body+'</div>';
  const active=yes=>yes?'active':'';
  const short=p=>round(p.duration).toFixed(2)+'s';
  const end=p=>P.end(p,w.n);
  const rest=p=>boss==='deadair'?0:Math.max(0,p.duration-end(p));
  const customName=o=>PATTERN_TEXT.copyName+' '+o.name;
  const fresh=(data,n=0,revision=0)=>({data:clone(data),n,i:0,revision,dirty:false,every:[]});
  const checkpoint=()=>({w:clone(w),selection:[...selection],mode,cursor,offset});
  function restore(s){
    ({w,selection,mode,cursor,offset}=s);
    historyKey=null;
    pass=[];persist();render();
  }
  function persist(){
    store.state.drafts[boss]=clone(w);
    clearTimeout(timer);
    timer=setTimeout(async()=>{if(!await store.write())status()},180);
  }
  function edit(fn,key=''){
    if(!key||key!==historyKey){
      undo.push(checkpoint());
      if(undo.length>60)undo.shift();
    }
    historyKey=key;redo=[];pass=[];message='';
    const before=phrase(),saved=JSON.stringify(before);
    fn();
    if(phrase()===before&&saved!==JSON.stringify(before)){
      for(const q of parts('profile',profile()))if(q!==before&&q.id===before.id)Object.assign(q,clone(before));
    }
    w.dirty=true;
    persist();
  }
  function switchSlot(i){
    w.i=i;cursor=0;selection=[];mode='phrase';message='';historyKey=null;pass=[];
    const first=phrase().moves.reduce((a,m)=>!a||a.at>m.at?m:a,null);
    offset=first?.tell?first.at+first.tell:first?.kind==='rhythm'?first.at+4*unit():0;
  }
  function workspace(next){
    w=next;undo=[];redo=[];lastTape=null;
    switchSlot(Math.min(w.i,phase().slots.length-1));
    tab='profile';query='';filter='all';branch='auto';zoom=1;
    persist();render();
  }
  function loadBoss(b){
    boss=b;
    const r=store.current(boss),draft=store.state.drafts[boss];
    if(draft)try{
      P.validate(boss,draft.n,'profile',draft.data,{draft:true});
      const saved=store.state.rows.find(row=>row.kind==='profile'&&row.data.id===draft.data.id);
      if(draft.dirty||!saved||saved.revision===draft.revision)return workspace(draft);
      if(!saved.incompatible)return workspace(fresh(saved.data,draft.n,saved.revision));
    }catch{}
    workspace(fresh(r?.data||P.original(boss),0,r?.revision));
  }
  function popup(title,body,actions){
    modal=actions;
    const dialog=root.querySelector('dialog');
    dialog.innerHTML='<h3>'+title+'</h3>'+body+row(Object.entries(actions).map(([k,[text,,cls]])=>button('dialog/'+k,text,cls)).join('')+button('dismiss',t.cancel));
    dialog.showModal();
    dialog.querySelector('input')?.select();
  }
  function confirm(title,fn,body='',ok=t.confirm){popup(title,body,{ok:[ok,fn,'primary']})}
  function naming(title,initial,fn,body=''){
    const html=body+'<input id="patternName" maxlength="160" value="'+esc(initial)+'">';
    popup(title,html,{ok:[t.save,()=>{const name=$('patternName').value.trim();if(name)fn(name)},'primary']});
  }
  function status(){
    const out=root.querySelector('.pt-status');
    if(!out)return;
    let problem=message;
    if(!problem)try{P.validate(boss,w.n,'profile',profile())}catch(e){problem=error(e)}
    const warn=P.warning(phase(),w.i);
    const warning=warn?t[warn]:'';
    out.innerHTML=problem||(store.memory?t.memory:store.fallback.has(boss)?t.fallback:warning);
    out.classList.toggle('error',!!problem||store.memory);
    for(const b of root.querySelectorAll('[data-a="default"]'))b.disabled=w.dirty;
    root.querySelector('[data-a="undo"]').disabled=!undo.length;
    root.querySelector('.pt-state').textContent=store.memory||w.dirty?PATTERN_TEXT.draft:w.revision?PATTERN_TEXT.saved+' · '+w.revision:PATTERN_TEXT.builtInHint;
  }
  function sharing(p){
    return store.uses(boss,p.id).filter(r=>r.data.id!==profile().id);
  }
  function changes(as){
    const unique=new Map();
    for(const p of parts('profile',profile())){
      const others=store.uses(boss,p.id).filter(r=>as||r.data.id!==profile().id);
      if(others.some(r=>parts('profile',r.data).some(q=>q.id===p.id&&JSON.stringify(q)!==JSON.stringify(p))))unique.set(p.id,{p,others});
    }
    return [...unique.values()];
  }
  async function commit(kind,data,as,every=new Set()){
    try{
      const r=store.save(kind,boss,w.n,data,{as,every});
      if(kind==='profile'){
        w.data=clone(r.data);w.revision=r.revision;w.every=[];w.dirty=false;
        store.state.drafts[boss]=clone(w);
        undo=[];redo=[];
      }else{
        edit(()=>{
          if(kind==='phase')phase().id=r.data.id;
          else if(!sharing(phrase()).length)phrase().id=r.data.id;
          (kind==='phase'?phase():phrase()).name=r.data.name;
        });
      }
      tab=kind;filter='all';query='';
      render();
      const saved=w;
      if(!await store.write())saved.dirty=true;
      message='';status();
    }catch(e){message=error(e);status()}
  }
  function save(kind,as=false){
    const data={profile:profile(),phase:phase(),phrase:phrase()}[kind];
    try{P.validate(boss,w.n,kind,data)}catch(e){message=error(e);status();return}
    const existing=store.state.rows.find(r=>r.kind===kind&&r.data.id===data.id);
    if(kind==='profile'&&!as&&existing&&existing.revision!==w.revision){message=t.stale;status();return}
    const finish=name=>{
      const copy=clone(data);copy.name=name;
      const shared=kind==='profile'?changes(as):[];
      const doSave=()=>commit(kind,copy,as,new Set(w.every));
      if(!shared.length)return doSave();
      const lines=shared.map(({p,others})=>{
        const option=(value,title)=>'<label class="pt-option"><input type="radio" name="scope-'+p.id+'" data-f="share/'+p.id+'" value="'+value+'" '+
          (w.every.includes(p.id)===(value==='every')?'checked':'')+'>'+title+'</label>';
        return '<section><b>'+esc(p.name)+'</b><p>'+others.map(r=>esc(r.data.name)+(r.archived?' · '+t.archived:'')).join(' · ')+'</p>'+
          option('local',t.local)+option('every',t.every)+'</section>';
      }).join('');
      popup(t.shared,lines,{ok:[t.saveChanges,doSave,'primary']});
    };
    if(as||!existing)naming(t.saveAs,as||data.name===PATTERN_TEXT.original?customName(data):data.name,finish,
      !existing&&kind==='profile'?'<p>'+t.protected+'</p>':'');
    else finish(data.name);
  }
  function download(items){
    downloadJSON('nova-'+(items?items[0].boss:'patterns')+'.json',store.bundle(items));
  }
  async function importFile(file){
    if(!file)return;
    try{
      if(file.size>8*1024*1024)throw Error('budget');
      const items=store.parse(await file.text());
      const conflicts=items.filter(r=>store.state.rows.some(q=>q.boss===r.boss&&q.kind===r.kind&&q.data.name===r.data.name));
      confirm((items.every(r=>r.kind==='profile')?t.importProfiles:t.import)+' · '+items.length,()=>{
        store.state.rows.push(...items);store.write();tab=items[0].kind;filter='custom';query='';render();
      },'<p>'+t.conflicts+' · '+conflicts.length+'</p>'+items.map(r=>'<p>'+bossName(r.boss)+' / '+t[r.kind]+' / '+esc(r.data.name)+'</p>').join(''),t.keep);
    }catch(e){message=error(e);status()}
  }
  function manage(r){
    const {data,kind,builtin}=r;
    const refresh=async()=>{store.current(boss);await store.write();render()};
    const actions={export:[t.export,()=>download([r])]};
    if(!r.incompatible){
      actions.duplicate=[t.duplicate,()=>naming(t.duplicate,customName(data),name=>{
        store.save(kind,boss,r.n,{...data,name},{as:true});filter='all';refresh();
      })];
      if(kind==='profile'&&!r.archived)actions.default=[t.default,()=>{
        store.state.defaults[boss]=builtin?null:data.id;store.fallback.delete(boss);refresh();
      },'primary'];
      if(!builtin){
        actions.archive=[r.archived?t.restore:t.archive,()=>{r.archived=!r.archived;refresh()}];
        actions.rename=[t.rename,()=>naming(t.rename,data.name,name=>{
          r.old=clone(data);data.name=name;r.updated=Date.now();r.revision++;sync();
        })];
        if(r.old)actions.rollback=[t.rollback,()=>confirm(t.rollback,()=>{
          L.check({...r,data:r.old});[r.old,r.data]=[r.data,r.old];r.revision++;r.updated=Date.now();sync();
        })];
      }
    }
    function sync(){
      if(kind==='profile'&&profile().id===data.id&&!w.dirty)workspace(fresh(r.data,w.n,r.revision));
      refresh();
    }
    const names=kind==='phase'?store.state.rows.filter(q=>q.kind==='profile'&&q.boss===boss&&q.data.phases.some(f=>f.id===data.id)):
      kind==='phrase'?store.uses(boss,data.id):[];
    popup(esc(data.name),'<p>'+t[kind]+' · '+t.revision+' '+r.revision+'</p>'+
      (names.length?'<p>'+t.usage+' · '+names.map(q=>esc(q.data.name)).join(', ')+'</p>':''),actions);
  }
  function libraryList(){
    const currentId=store.current(boss)?.data.id||'original-'+boss;
    rows=[...store.builtins(boss),...store.state.rows.filter(r=>r.boss===boss)].filter(r=>{
      if(r.kind!==tab||!!r.archived!==(filter==='archived')||filter==='custom'&&r.builtin||filter==='built'&&!r.builtin)return false;
      if(tab!=='profile'&&match&&r.n!==w.n)return false;
      const line=[r.data.name,r.data.tags,r.data.types].join(' ').toLowerCase();
      return query.toLowerCase().split(/[, ]+/).every(q=>line.includes(q));
    }).sort((a,b)=>(b[sort]||0)-(a[sort]||0));
    return rows.map(({data,kind,n,builtin,archived},i)=>{
      const isDefault=kind==='profile'&&data.id===currentId;
      const selected=({profile:profile(),phrase:phrase(),phase:phase()})[kind].id===data.id;
      const rhythm=kind==='phrase'?data.moves.map(m=>m.notes||t.kinds[m.kind]).join(' · '):'';
      return '<div class="pt-item '+active(selected)+'"><button data-a="'+(archived?'manage':'use')+'/'+i+'" title="'+(kind==='profile'?t.open:kind==='phase'?t.replace:t.insert)+'">'+
        '<b>'+(isDefault?'★ ':'')+esc(data.name)+'</b><small>'+(kind==='phrase'?short(data)+' · '+t.break+' '+rest(data).toFixed(2)+'s':builtin?t.built:t.revision+' '+(rows[i].revision))+
        (kind==='profile'?'':' · '+t.phase+' '+(n+1))+'</small>'+(rhythm?'<small>'+esc(rhythm)+'</small>':'')+
        (data.tags||data.types?'<small>'+esc([data.types,data.tags].filter(Boolean).join(' · '))+'</small>':'')+'</button>'+
        button('manage/'+i,'•••','',t.more)+'</div>';
    }).join('')||'<p>'+t.noMatches+'</p>';
  }
  function libraryPane(){
    return '<aside class="pt-library">'+row(Object.keys(t.tabs).map(k=>button('tab/'+k,t.tabs[k],active(k===tab))).join(''))+
      field('search',query,'search','placeholder="'+t.search+'"')+row(pick('filter',filter,['all','built','custom','archived'],[t.all,t.built,t.custom,t.archived])+
      pick('sort',sort,['updated','played'],[t.updated,t.played]))+
      (tab==='profile'?row(button('newProfile','+ '+t.profile)+button('reset',t.originalDefault)):toggle('match',match,t.match))+'<div class="pt-list">'+libraryList()+'</div>'+
      row(button('import',t.import)+button('backup',t.backup)+button('export',t.export,'',t.draft))+
      '<input type="file" accept=".json" hidden id="patternImport"></aside>';
  }
  function overview(){
    const f=phase();
    const draw=f.slots.some(s=>s.type&&!s.pool.length)?[]:P.draw({loop:0,randomState:seed,phase:w.n,choose:DuelRandom.choose},f);
    return '<div class="pt-over">'+row(profile().phases.map((f,n)=>button('phase/'+n,t.phase+' 0'+(n+1)+' · '+esc(f.name),active(n===w.n))).join('')+
      button('inspect/phase',f.hp+' '+t.hp,active(mode==='phase'),t.phase)+button('new', '+ '+t.add,'push'))+
      '<div class="pt-slots">'+f.slots.map((s,i)=>'<button data-a="slot/'+i+'" class="'+active(i===w.i)+(i===f.opening?' loop':'')+'">'+
      '<small>'+(i===f.opening?'↻ '+t.loop:i<f.opening?t.opening:String(i+1).padStart(2,'0'))+' · '+short(s.phrase)+'</small>'+
      (s.type?'⚄ '+esc(draw.find(q=>q.i===i)?.p.name||s.type):esc(s.phrase.name))+'</button>').join('')+'</div>'+
      row(button('prev','←','',t.left,!w.i)+button('next','→','',t.right,w.i===f.slots.length-1)+button('dupSlot','⧉','',t.duplicateSlot)+
        button('split',t.split,'','',boss==='deadair')+button('join',t.join,'','',boss==='deadair'||w.i===f.slots.length-1)+button('remove',t.remove,'','',f.slots.length===1)+
        button('inspect/slot',sTitle(),active(mode==='slot'))+button('save/phase',t.savePhase,'push'))+'</div>';
    function sTitle(){return slot().type?'⚄ '+esc(slot().type):t.slot+' · '+t.fixed}
  }
  function lane(m){
    if(m.kind==='emitter')return m.source;
    if(m.gate==='scales'||m.kind==='scales')return 4;
    if(m.tell&&m.kind!=='lanes')return 3;
    if(m.notes)return 2;
    if(['move','cross'].includes(m.kind))return 0;
    return 1;
  }
  function timeline(){
    const p=phrase(),px=scale(),e=unit(),air=boss==='deadair',tidal=air&&!p.channel;
    const pos=s=>round(s*px)+'px';
    const meter=tidal?6:8,beat=tidal?3:2;
    const lanes=air?t.channels:t.lanes;
    let lines='',clips='',y=30,labels='';
    const length=p.duration+.55;
    const division=snap===3?2*e/3:snap===4?e/2:e;
    const start=air?phase().slots.slice(0,w.i).reduce((sum,s)=>sum+Math.round(s.phrase.duration*120),0):0;
    const marker=(at,name,style='')=>'<i class="pt-line '+style+'" style="left:'+pos(at)+'">'+name+'</i>';
    for(let i=Math.ceil(-offset/division);i*division+offset<=length;i++){
      const time=i*division+offset,counts=i*division/e;
      const isBeat=Number.isInteger(counts/beat),bar=Number.isInteger(counts/meter);
      const text=ruler==='beats'?(counts<0?'':Math.floor(counts/beat)+1):ruler==='tick'?Math.round(time*120):round(time).toFixed(2);
      lines+=marker(time,isBeat&&(bar||px*e*beat>32)?text:'',bar?'down':isBeat?'beat':'');
    }
    const pip=(time,key='')=>'<i class="pt-note" style="left:'+pos(time)+'">'+key+'</i>';
    for(let l=0;l<lanes.length;l++){
      const tracks=[];
      const list=p.moves.map((m,i)=>({m,i})).filter(({m})=>lane(m)===l).sort((a,b)=>a.m.at-b.m.at);
      for(const {m,i} of list){
        const span=air?p.duration-m.at:P.span(m,w.n);
        const size=Math.max(m.tell?14:35,span*px);
        let track=tracks.findIndex(v=>v<=m.at*px);
        if(track<0)track=tracks.length;
        tracks[track]=m.at*px+size+2;
        let notes='';
        if(m.notes){
          const times=m.kind==='duet'?(w.n?[.4,2.9,5.4]:[.4,2.9]):[m.kind==='taps'?0:4*e];
          for(const time of times)notes+=[...m.notes].map((c,k)=>pip(time+k*e,c==='-'?'·':c)).join('');
        }
        if(m.repeat)for(let j=0;j<m.repeat;j++)notes+=pip(j*(m.interval||m.period/3));
        if(air){
          const delay=Math.round(m.at*120);
          const first=start<=delay?delay-start:(m.gap-(start-delay)%m.gap)%m.gap;
          for(let a=first;a/120<p.duration;a+=m.gap)notes+=pip(a/120-m.at);
        }
        const title=t.kinds[m.kind]+' · '+round(m.at)+'s';
        clips+='<button class="pt-clip lane'+l+' '+active(selection.includes(i))+'" data-clip="'+i+'" title="'+title+'" style="top:'+
          (y+track*32+5)+'px;left:'+pos(m.at)+';width:'+size+'px">'+(m.tell?'<i data-resize="tell"></i>':'')+
          '<span>'+(notes&&m.kind==='taps'?'':t.kinds[m.kind])+'</span>'+notes+'</button>';
      }
      const h=Math.max(1,tracks.length)*32+10;
      labels+='<small style="height:'+h+'px">'+lanes[l]+'</small>';
      clips+='<div class="pt-band" style="top:'+y+'px;height:'+h+'px"></div>';y+=h;
    }
    const tail=Math.max(p.duration,end(p));
    const contacts=pass.map(x=>marker(x.at,'','contact '+x.kind)).join('');
    return '<div class="pt-timeline"><div class="pt-labels">'+labels+'</div><div class="pt-scroll"><div class="pt-grid" style="width:'+pos(tail+.55)+';height:'+y+'px">'+
      lines+'<div class="pt-rest" style="left:'+pos(end(p))+';width:'+pos(rest(p))+'"></div>'+clips+
      '<i class="pt-line stop" data-resize="break" style="left:'+pos(p.duration)+'"></i>'+contacts+marker(cursor,'','cursor')+'</div></div></div>';
  }
  function board(){
    const p=phrase(),a=adapter();
    return '<div class="pt-center">'+overview()+
      row(button('inspect/phrase',esc(p.name),'pt-name',t.phrase)+
        '<small>'+short(p)+' · '+t.break+' '+rest(p).toFixed(2)+'s</small>'+button('save/phrase',t.savePhrase,'push'))+
      row('<b>'+(boss==='deadair'&&!p.channel?'6/8 · ':'')+Math.round(60/unit()/(boss==='deadair'&&!p.channel?3:2))+' '+t.bpm+'</b>'+
        pick('snap',snap,[1,2,4,3,0],['1/4','1/8','1/16',t.triplet,t.free])+pick('ruler',ruler,['beats','seconds','tick'],[t.beats,t.seconds,t.tick])+
        button('origin','⊙','',t.firstBeat)+button('minus','−','push',t.zoom)+button('fit',t.fit)+button('plus','+','',t.zoom))+
      timeline()+row('<small class="pt-time">'+cursorText()+'</small>'+(pass.length?'<small class="contacts">◆ '+t.contact+'</small>':'')+
        button('duplicate',t.duplicate,'push','',!selection.length)+button('delete',t.delete,'','',!selection.length))+
      '<div class="pt-palette"><small>'+t.palette+'</small>'+Object.keys(a.catalog).map(k=>'<button draggable="true" data-a="add/'+k+'" class="lane'+lane(P.make(a,k))+'">+ '+t.kinds[k]+'</button>').join('')+'</div></div>';
  }
  function cursorText(){return cursor.toFixed(3)+'s · '+Math.round(cursor*120)+' '+t.tick}
  function inspector(){
    const f=phase(),p=phrase(),m=selected(),s=slot();
    const obj={profile:profile(),phase:f,phrase:p}[mode];
    const linked=sharing(p);
    let html='';
    const item=(k,v)=>label(t[k],v);
    if(obj){
      html+=item('name',field(mode+'.name',obj.name,'text','maxlength="160"'))+item('tags',field(mode+'.tags',obj.tags,'text','list="pt-tags" maxlength="500"'));
    }
    if(mode==='profile'){
      html+=button('default',t.default,'primary','',!current()||w.dirty)+button('reset',t.originalDefault)+button('newProfile',t.new+' '+t.profile);
    }
    if(mode==='phase'){
      html+=item('hp',num('phase.hp',f.hp,1,9999,1))+item('opening',num('phase.opening',f.opening,0,f.slots.length-1,1))+button('save/phase',t.savePhase);
    }
    if(mode==='slot'){
      const all=eligible(),types=[...new Set(all.flatMap(q=>P.tags(q.types)))];
      if(s.type&&!types.includes(s.type))types.push(s.type);
      html+=item('draw',pick('type',s.type,['',...types],[t.fixed,...types.map(esc)]));
      if(!types.length)html+='<p>'+t.noCandidate+'</p>';
      if(s.type)html+=toggle('avoid',s.avoid,t.avoid)+button('refresh',t.refresh)+'<h4>'+t.choices+'</h4>'+
        all.filter(q=>P.tags(q.types).includes(s.type)).map(q=>toggle('candidate/'+q.id,s.pool.some(p=>p.id===q.id),esc(q.name)+' ×'+q.weight)).join('');
    }
    if(mode==='phrase'){
      html+=item('types',field('phrase.types',p.types,'text','list="pt-types" maxlength="160"'))+
        row(item('weight',num('phrase.weight',p.weight,1,20,1))+item('duration',num('phrase.duration',p.duration,.25,90)))+
        row((boss==='deadair'?'':item('break',num('break',rest(p))))+item('offset',num('offset',offset,-90,90)))+
        toggle('ripple',ripple,t.shift)+(boss==='deadair'?item('channel',pick('phrase.channel',p.channel,[0,1,2],t.channels)):
        boss==='redline'?'':toggle('phrase.wait',p.wait,t.wait));
    }
    if(mode==='move'&&m){
      html+='<h3>'+t.kinds[m.kind]+'</h3>'+item('at',num('move.at',m.at));
      if(m.tell)html+=item('impact',num('impact',m.at+m.tell));
      for(const [key,[,lo,hi,step]] of Object.entries(adapter().catalog[m.kind])){
        if(key==='notes'){
          html+='<h4>'+t.fields.notes+'</h4><div class="pt-notes" title="'+t.noteHelp+'">'+[...m.notes].map((c,i)=>button('note/'+i,c==='-'?'·':c,active(c!=='-'))).join('')+'</div>';
          if(m.kind!=='duet')html+=row(button('shorten','−')+button('extend','+'));
          else html+='<p>'+t.echo+' ×'+(w.n+1)+'</p>';
        }else html+=label(t.fields[key],Array.isArray(lo)?pick('move.'+key,m[key],lo,t.values[key]||t.channels):num('move.'+key,m[key],lo,hi,step));
      }
    }
    if(linked.length&&['phrase','move'].includes(mode))html+='<h4>'+t.shared+'</h4><small>'+linked.map(r=>esc(r.data.name)).join(' · ')+'</small>'+
      item('apply',pick('share/'+p.id,w.every.includes(p.id)?'every':'local',['local','every'],[t.local,t.every]));
    const all=[...store.state.rows.map(r=>r.data),profile(),f,...parts('profile',profile())];
    const list=k=>'<datalist id="pt-'+k+'">'+[...new Set(all.flatMap(q=>P.tags(q[k]||'')))].map(v=>'<option value="'+esc(v)+'">').join('')+'</datalist>';
    return '<aside class="pt-inspect">'+row(['phrase','move','phase'].map(k=>button('inspect/'+k,t[k],active(k===mode),'',k==='move'&&!m)).join(''))+
      '<div class="pt-fields">'+html+'</div>'+list('tags')+list('types')+'</aside>';
  }
  function strip(){
    return '<footer>'+row(button('play/phrase','▶ '+t.test+' '+t.phrase,'primary')+button('play/neighbors',t.neighbors)+
      button('play/phase',t.phase)+button('play/full',t.full)+button('step','▸|','',t.step)+toggle('repeat',repeat,t.loop)+
      label(t.lead,num('lead',lead,0,10))+label(t.seed,num('seed',seed,0,4294967295,1))+button('reroll','⚄','',t.reroll)+
      pick('rate',rate,rates,rates.map(v=>v+'×'))+toggle('infinite',infiniteHealth,t.infinite))+
      row('<span title="'+t.freshHint+'">'+toggle('context',context,t.context)+'</span>'+label(t.practiceHP,num('hp',hp,1,9999,1))+toggle('boxes',boxes,t.hitboxes)+toggle('click',click,t.click)+
        (boss==='vesper'?label(t.branch,pick('branch',branch,['auto','clean','miss'],[t.auto,t.clean,t.miss])):'')+
        (lastTape?button('watch',t.watch):'')+'<output class="pt-status"></output>')+'</footer>';
  }
  function render(){
    if(root.hidden||!w)return;
    const prior={};
    for(const k of ['pt-list','pt-scroll','pt-inspect','pt-slots','pt-center']){
      const el=root.querySelector('.'+k);
      if(el)prior[k]=[el.scrollLeft,el.scrollTop];
    }
    const isDefault=(store.current(boss)?.data.id||'original-'+boss)===profile().id;
    root.innerHTML='<header>'+button('back','‹ '+t.back)+'<strong>'+t.title+'</strong>'+
      pick('boss',boss,Object.keys(BOSSES),Object.keys(BOSSES).map(bossName))+
      button('inspect/profile',esc(profile().name),'pt-name',t.profile)+button('default',isDefault?'★':'☆',isDefault?'star':'',isDefault?t.current:t.default,w.dirty||(!current()&&!isDefault&&w.revision>0))+
      '<small class="pt-state"></small>'+button('undo','↶','push',t.undo,!undo.length)+button('redo','↷','',t.redo,!redo.length)+
      button('saveAs',t.saveAs)+button('save/profile',t.save,'primary')+'</header>'+
      libraryPane()+board()+inspector()+strip()+'<dialog></dialog>';
    for(const [k,[x,y]] of Object.entries(prior))root.querySelector('.'+k).scrollTo(x,y);
    root.querySelector('.pt-slots .active')?.scrollIntoView({block:'nearest',inline:'nearest'});
    status();
  }
  function eligible(){
    const choices=[...store.state.rows.filter(r=>r.kind==='phrase'&&!r.archived&&r.boss===boss&&r.n===w.n).map(r=>r.data),...parts('phase',phase())];
    return [...new Map(choices.map(p=>[p.id,p])).values()];
  }
  function pool(type){
    const s=slot();
    s.type=type;
    s.pool=type?clone(eligible().filter(p=>P.tags(p.types).includes(type))):[];
  }
  function length(value){
    const p=phrase(),next=phase().slots[w.i+1]?.phrase;
    let v=clamp(value,.25,90);
    if(!ripple&&next){
      v=clamp(v,Math.max(.25,p.duration+next.duration-90),Math.min(90,p.duration+next.duration-.25));
      next.duration+=p.duration-v;
    }
    p.duration=v;
  }
  function extend(){
    const p=phrase();
    if(end(p)>p.duration||p.moves.some(m=>m.at>=p.duration))length(end(p)+unit());
  }
  function setField(el){
    const k=el.dataset.f;
    if(!k)return;
    const value=el.type==='checkbox'?el.checked:el.value;
    if(k.startsWith('candidate/')){
      const key=k.slice(10);
      edit(()=>{
        const s=slot();
        if(value)s.pool.push(clone(eligible().find(p=>p.id===key)));
        else s.pool=s.pool.filter(q=>q.id!==key);
      });
      render();return;
    }
    if(k.startsWith('share/')){
      const key=k.slice(6);
      w.every=w.every.filter(q=>q!==key);
      if(value==='every')w.every.push(key);
      persist();return;
    }
    if(k==='search'){query=value;root.querySelector('.pt-list').innerHTML=libraryList();return}
    if(el.type==='number'&&(value===''||!Number.isFinite(+value))&&k!=='hp')return;
    const num=el.type==='number'&&value!==''?clamp(+value,+el.min,+el.max):+value;
    const state={
      boss:()=>loadBoss(value),filter:()=>filter=value,sort:()=>sort=value,match:()=>match=value,
      snap:()=>snap=num,ruler:()=>ruler=value,offset:()=>offset=num,seed:()=>seed=num>>>0,lead:()=>lead=num,
      hp:()=>hp=value===''?'':Math.round(num),rate:()=>rate=num,infinite:()=>infiniteHealth=value,boxes:()=>boxes=value,
      context:()=>context=value,repeat:()=>repeat=value,click:()=>click=value,branch:()=>branch=value,ripple:()=>ripple=value
    };
    if(Object.hasOwn(state,k))state[k]();
    else edit(()=>{
      const m=selected();
      if(k==='type')pool(value);
      else if(k==='avoid')slot().avoid=value;
      else if(k==='impact')m.at=Math.max(0,num-m.tell);
      else if(k==='break')length(end(phrase())+num);
      else if(k==='phrase.duration')length(num);
      else{
        const [part,key]=k.split('.');
        const obj={profile:profile(),phase:phase(),phrase:phrase(),move:m}[part];
        obj[key]=typeof obj[key]==='number'?(el.step==='1'?Math.round(num):num):value;
      }
    },k);
    if(['checkbox','select-one'].includes(el.type))render();
    else status();
  }
  function insert(p){
    edit(()=>{
      const prev=parts('profile',profile()).find(q=>q.id===p.id);
      if(prev&&JSON.stringify(prev)!==JSON.stringify(p))p.id=id();
      phase().slots.splice(w.i+1,0,P.slot(p));
      switchSlot(w.i+1);
    });
  }
  function use(r){
    if(r.kind==='profile'){
      const apply=()=>workspace(fresh(r.data,w.n,r.revision));
      if(w.dirty)return confirm(t.discard,apply);
      apply();
    }else if(r.kind==='phase'){
      confirm(t.replace+' · '+esc(phase().name),()=>{
        edit(()=>{profile().phases[w.n]=clone(r.data);switchSlot(0)});render();
      });
    }else insert(clone(r.data));
  }
  function split(){
    const p=phrase();
    if(boss==='deadair'||slot().type||cursor<.25||cursor>p.duration-.25||p.moves.some(m=>m.at<cursor&&m.at+P.span(m,w.n)>cursor+1e-8)){
      message=t.boundary;return;
    }
    edit(()=>{
      const second=clone(p);
      second.id=id();second.name+=' II';second.duration-=cursor;
      second.moves=second.moves.filter(m=>m.at>=cursor);
      for(const m of second.moves)m.at-=cursor;
      p.moves=p.moves.filter(m=>m.at<cursor);p.duration=cursor;p.wait=false;
      if(w.i<phase().opening)phase().opening++;
      phase().slots.splice(w.i+1,0,P.slot(second));switchSlot(w.i+1);
    });
  }
  function join(){
    const f=phase(),next=f.slots[w.i+1],p=phrase();
    if(slot().type||next.type||boss==='deadair'||p.duration+next.phrase.duration>90){message=t.noJoin;return}
    edit(()=>{
      const q=next.phrase;
      p.moves.push(...q.moves.map(m=>({...m,at:m.at+p.duration})));
      p.duration+=q.duration;p.wait=q.wait;
      f.slots.splice(w.i+1,1);
      if(f.opening>w.i)f.opening--;
      switchSlot(w.i);
    });
  }
  function add(k,at){
    edit(()=>{
      const m=P.make(adapter(),k,at);
      if(k==='taps')m.at=Math.round(m.at*3)/3;
      if(k==='emitter')m.source=[0,1,2].find(i=>!phrase().moves.some(q=>q.source===i))??0;
      selection=[phrase().moves.push(m)-1];mode='move';extend();
    });
  }
  function shift(delta){
    const items=selection.map(i=>phrase().moves[i]);
    if(!items.length)return;
    const distance=Math.max(delta,-Math.min(...items.map(m=>m.at)));
    for(const m of items)m.at=clamp(m.at+distance,0,89.99);
    extend();
  }
  function action(cmd){
    const [a,k]=cmd.split('/'),i=Number(k),f=phase(),p=phrase(),m=selected();
    historyKey=null;message='';
    if(a==='dialog'||a==='dismiss'){
      root.querySelector('dialog').close();
      if(a==='dialog')try{modal[k][1]()}catch(e){message=error(e);status()}
      return;
    }
    switch(a){
      case 'back':persist();root.hidden=true;command('practice');return;
      case 'tab':tab=k;query='';filter='all';break;
      case 'manage':return manage(rows[i]);
      case 'use':use(rows[i]);if(root.querySelector('dialog[open]'))return;break;
      case 'import':return $('patternImport').click();
      case 'backup':return download();
      case 'export':return download([{kind:'profile',boss,n:w.n,data:profile()}]);
      case 'save':return save(k);
      case 'saveAs':return save('profile',true);
      case 'default':case 'reset':
        store.state.defaults[boss]=a==='default'?current()?.data.id||null:null;
        store.fallback.delete(boss);store.write().then(status);break;
      case 'newProfile':return confirm(t.new+' '+t.profile,()=>{
        const x=P.original(boss);x.name=PATTERN_TEXT.new+' '+BOSSES[boss].name;x.id=id();
        workspace({...fresh(x),dirty:true});
      });
      case 'undo':if(undo.length){redo.push(checkpoint());restore(undo.pop())}return;
      case 'redo':if(redo.length){undo.push(checkpoint());restore(redo.pop())}return;
      case 'phase':w.n=i;switchSlot(0);persist();break;
      case 'slot':switchSlot(i);persist();break;
      case 'inspect':mode=k;break;
      case 'new':insert({id:id(),name:PATTERN_TEXT.new+' '+PATTERN_TEXT.phrase,tags:'',types:'',weight:1,duration:unit()*8,
        moves:[],wait:false,...(boss==='deadair'?{channel:p.channel}:{})});break;
      case 'prev':case 'next':edit(()=>{
        const to=w.i+(a==='prev'?-1:1);
        [f.slots[w.i],f.slots[to]]=[f.slots[to],f.slots[w.i]];switchSlot(to);
      });break;
      case 'dupSlot':insert({...clone(p),id:id(),name:customName(p)});break;
      case 'remove':edit(()=>{
        f.slots.splice(w.i,1);
        if(f.opening>w.i||f.opening===f.slots.length)f.opening--;
        switchSlot(Math.min(w.i,f.slots.length-1));
      });break;
      case 'join':join();break;
      case 'split':split();break;
      case 'origin':offset=cursor;break;
      case 'fit':zoom=Math.min(1,width()/(48*phrase().duration));break;
      case 'plus':case 'minus':zoom=clamp(zoom*(a==='plus'?1.5:1/1.5),.5,6);break;
      case 'refresh':edit(()=>pool(slot().type));break;
      case 'add':add(k,cursor);break;
      case 'note':edit(()=>{
        const cycle=m.kind==='duet'||m.kind==='taps'?'-JK':'-J',notes=[...m.notes];
        notes[i]=cycle[(cycle.indexOf(notes[i])+1)%cycle.length];m.notes=notes.join('');
      });break;
      case 'shorten':case 'extend':edit(()=>{
        if(a==='shorten'&&m.notes.length>1)m.notes=m.notes.slice(0,-1);
        if(a==='extend'&&m.notes.length<32)m.notes+='-';
        extend();
      });break;
      case 'delete':if(selection.length)edit(()=>{
        p.moves=p.moves.filter((_,j)=>!selection.includes(j));selection=[];mode='phrase';
      });break;
      case 'duplicate':if(selection.length)edit(()=>{
        selection=selection.map(j=>p.moves.push(clone(p.moves[j]))-1);shift(grid());
      });break;
      case 'reroll':seed=recordingId();break;
      case 'watch':return openReview(lastTape);
      case 'step':return play('phrase',true);
      case 'play':return play(k);
    }
    render();
  }
  function play(scope,step=false){
    try{
      if(scope==='phrase'&&context)scope='context';
      const n=scope==='full'?0:w.n;
      const data=clone(profile());
      // An unfinished second phase should never block auditioning one clip.
      if(scope!=='full'){
        const original=P.original(boss);
        data.phases[1-n]=original.phases[1-n];
        if(scope!=='phase'&&scope!=='context'){
          const f=data.phases[n],side=scope==='neighbors'?1:0;
          f.slots=f.slots.map((s,i)=>Math.abs(i-w.i)<=side?s:original.phases[n].slots[0]);
        }
      }
      const pattern=PatternDuel.pack(data,{scope,index:scope==='full'?0:w.i,lead,branch,revision:w.dirty?0:w.revision});
      PatternDuel.verify(pattern,boss,n);
      for(const r of store.state.rows)if([profile().id,phase().id,phrase().id].includes(r.data.id))r.played=Date.now();
      persist();pass=[];lastClick=null;
      lastTape=null;
      root.hidden=true;
      audioEngine.unlock();
      begin({practice:true,boss,pattern,phase:n,seed,editor:true,testHP:hp},true);
      if(step)practiceControl('advance');
    }catch(e){
      root.hidden=false;
      message=error(e);
      status();
      const out=root.querySelector('.pt-status');
      out.animate?.([{opacity:0},{opacity:1}],{duration:200});
    }
  }
  function observe(d){
    if(!d.pattern||!run.editor||d.state!=='fight'||d.leadTicks)return;
    const air=boss==='deadair';
    const beat=air||boss==='redline'?Math.floor(d.stage.pos/(air&&!d.stage.channel?3:2)):Math.floor(d.elapsed/(2*unit()));
    const key=[d.phase,d.stage?.bar,beat].join('/');
    if(click&&key!==lastClick&&audioEngine.ctx&&config.sound)audioEngine.track.tone(1050,750,.04,.055);
    lastClick=key;
  }
  function collect(d){
    if(!d?.pattern||!run.editor)return;
    const events=d.timeline.events;
    lastTape=captureAttempt();
    pass=events.filter(e=>e.phase===w.n&&e.patternIndex===(d.pattern.scope==='phrase'?0:d.pattern.scope==='neighbors'?Math.min(w.i,1):w.i)&&['hurt','judgement','impact','counter'].includes(e.type)&&Number.isFinite(e.patternTime))
      .map(e=>({at:e.patternTime,kind:e.type})).slice(-80);
  }
  root.addEventListener('click',e=>{
    const b=e.target.closest('button[data-a]');
    if(b)action(b.dataset.a);
  });
  root.addEventListener('input',e=>{
    const el=e.target;
    if(['text','search','number'].includes(el.type))setField(el);
  });
  root.addEventListener('change',e=>{
    const el=e.target;
    if(el.id==='patternImport')return importFile(el.files[0]);
    if(['checkbox','radio','select-one'].includes(el.type))setField(el);
  });
  root.addEventListener('focusout',e=>{
    historyKey=null;
    if(['number','text'].includes(e.target.type)&&e.target.dataset.f){
      setTimeout(()=>{if(!drag&&!root.contains(document.activeElement)&&!root.querySelector('dialog[open]'))render()},120);
    }
  });
  root.addEventListener('dragstart',e=>{
    if(e.target.draggable)e.dataTransfer.setData('text/plain',e.target.dataset.a.split('/')[1]);
  });
  const position=e=>quant((e.clientX-root.querySelector('.pt-grid').getBoundingClientRect().left)/scale());
  root.addEventListener('dragover',e=>{if(e.target.closest('.pt-grid'))e.preventDefault()});
  root.addEventListener('drop',e=>{
    if(!e.target.closest('.pt-grid'))return;
    e.preventDefault();
    const k=e.dataTransfer.getData('text/plain');
    if(Object.hasOwn(adapter().catalog,k)){add(k,position(e));render()}
  });
  root.addEventListener('pointerdown',e=>{
    if(e.button||!e.target.closest('.pt-grid'))return;
    const clip=e.target.closest('[data-clip]'),resize=e.target.dataset.resize;
    if(!clip&&!resize){
      cursor=Math.min(position(e),phrase().duration);selection=[];mode='phrase';render();return;
    }
    const i=Number(clip?.dataset.clip);
    if(clip){
      if(e.shiftKey||e.metaKey||e.ctrlKey){
        selection=selection.includes(i)?selection.filter(j=>j!==i):[...selection,i];mode=selection.length?'move':'phrase';render();return;
      }
      selection=selection.includes(i)?[...selection.filter(j=>j!==i),i]:[i];
      mode='move';
    }
    drag={x:e.clientX,resize,i,px:scale(),start:phrase().duration,m:clone(phrase().moves[i])};
    root.setPointerCapture(e.pointerId);
  });
  root.addEventListener('pointermove',e=>{
    if(!drag)return;
    const {x,px,resize,i,m,start}=drag,delta=(e.clientX-x)/px;
    if(Math.abs(e.clientX-x)<3&&!drag.moved)return;
    drag.moved=true;
    const target=root.querySelector('[data-clip="'+i+'"]');
    if(resize==='break'){
      drag.value=clamp(quant(start+delta),.25,90);
      root.querySelector('.stop').style.left=drag.value*px+'px';
    }else if(resize==='tell'){
      drag.value=clamp(quant(m.at+delta),Math.max(0,m.at+m.tell-5),m.at+m.tell-(m.kind==='lanes'?.4:.36));
      target.style.left=drag.value*px+'px';target.style.width=(m.at+m.tell-drag.value)*px+'px';
    }else{
      const anchor=m.at+(m.tell||0);
      drag.value=Math.max(-Math.min(...selection.map(j=>phrase().moves[j].at)),quant(anchor+delta)-anchor);
      for(const j of selection)root.querySelector('[data-clip="'+j+'"]').style.transform='translateX('+drag.value*px+'px)';
    }
    root.querySelector('.pt-time').textContent=round(drag.value+(resize?0:m.at+(m.tell||0)))+'s';
  });
  root.addEventListener('pointerup',()=>{
    if(!drag)return;
    const {m,i,moved,resize,value}=drag;drag=null;
    if(moved)edit(()=>{
      if(resize==='break')length(value);
      else if(resize==='tell'){
        const [,min,max]=adapter().catalog[m.kind].tell;
        const tell=clamp(m.at+m.tell-value,min,max);
        Object.assign(phrase().moves[i],{at:Math.max(0,m.at+m.tell-tell),tell});
      }
      else shift(value);
    });
    render();
  });
  root.addEventListener('pointercancel',()=>{drag=null;render()});
  function key(e){
    if(root.querySelector('dialog[open]')){
      if(e.key==='Enter'&&e.target.id==='patternName'){e.preventDefault();action('dialog/ok')}
      return;
    }
    const mod=e.ctrlKey||e.metaKey;
    if(mod&&e.code==='KeyS'){e.preventDefault();action('save/profile');return}
    if(e.target.matches('input,select')){
      if(['Escape','Enter'].includes(e.key)){e.preventDefault();e.target.blur();render()}
      return;
    }
    const cmd=mod?({KeyZ:e.shiftKey?'redo':'undo',KeyY:'redo',KeyD:'duplicate'})[e.code]:
      ({Escape:'back',Delete:'delete',Backspace:'delete',Space:'play/phrase'})[e.code];
    if(cmd){e.preventDefault();action(cmd)}
    if(['ArrowRight','ArrowLeft'].includes(e.key)){
      e.preventDefault();
      const delta=(e.key==='ArrowRight'?1:-1)*grid();
      if(selection.length)edit(()=>shift(delta));
      else cursor=clamp(cursor+delta,0,phrase().duration);
      render();
    }
  }
  window.addEventListener('resize',()=>{if(!root.hidden&&!root.querySelector('dialog[open]'))render()});
  window.addEventListener('pagehide',()=>{if(w)store.write()});
  return {ready,store,key,observe,collect,
    back(){
      action(root.querySelector('dialog[open]')?'dismiss':'back');
    },
    get boxes(){return boxes},get repeat(){return repeat},
    async open(){
      await ready;
      if(ui!=='editor'||!developer)return;
      root.hidden=false;
      if(!w)loadBoss(boss);else render();
    }};
}
