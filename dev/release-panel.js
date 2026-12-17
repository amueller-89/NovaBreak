'use strict';
function downloadJSON(name,source){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([source],{type:'application/json'}));
  a.download=name;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
function releasePanel(store){
  const t=practiceText.release,rows={};
  const bosses=Object.keys(BOSSES);
  const profiles=bosses.map(boss=>{
    const current=store.current(boss);
    const saved=store.state.rows.filter(r=>r.kind==='profile'&&r.boss===boss&&!r.archived&&!r.incompatible);
    saved.sort((a,b)=>b.updated-a.updated);
    rows[boss]=[store.builtins(boss)[0],...saved];
    const options=rows[boss].map(r=>{
      const star=(current?r===current:r.builtin)?'★ ':'';
      const rev=r.builtin?'':' · '+escapeHTML(PATTERN_TEXT.revision)+' '+r.revision;
      const tags=r.data.tags?' · '+escapeHTML(r.data.tags):'';
      return '<option value="'+escapeHTML(r.data.id)+'">'+star+escapeHTML(r.data.name)+rev+tags+'</option>';
    });
    return '<label>'+bossName(boss)+'<select data-profile="'+boss+'"><option value="">'+t.skip+'</option>'+options.join('')+'</select></label>';
  });
  const field=(key,boss)=>{
    const value=boss?modeShares[tuningMode()][boss]:tuningSource(key)[key];
    const base=boss?defaultShare(tuningMode()):(tuningMode()==='story'?PatternDuel.storyTiming[key]:undefined)??TUNING[key][0];
    const label=boss?bossName(boss):practiceText.sliders[key];
    const change=value!==base?'<small>'+base+' → </small>':'';
    const name=boss?' aria-label="'+formatText(practiceText.bossDodge,{boss:label})+'"':'';
    return '<label><input type="checkbox" data-base="'+base+'" data-key="'+key+'" data-boss="'+(boss||'')+'"'+name+' value="'+value+'">'+
      label+'<span>'+change+value+' '+escapeHTML(tuningUnit(key))+'</span></label>';
  };
  const shared=Object.keys(TUNING).filter(k=>k!=='dodge').map(k=>field(k));
  const actions=['changed','all','none'].map(k=>'<button data-pick="'+k+'">'+t[k]+'</button>');
  const body='<div id="releaseForm"><h3>'+t.profiles+'</h3><div class="releaseProfiles">'+profiles.join('')+'</div>'+
    '<div class="releaseHead"><h3>'+t.tuning+'</h3>'+actions.join('')+'</div>'+
    '<div class="releaseValues">'+shared.join('')+'</div><h4>'+practiceText.sliders.dodge+'</h4>'+
    '<div class="releaseValues">'+bosses.map(id=>field('dodge',id)).join('')+'</div>'+
    '<div role="alert" id="releaseError"></div></div>';
  const buttons=menuButton('back',menu.back,'back')+
    '<button id="releaseDownload" disabled>'+icon('download')+t.download+'</button>';
  function bind(){
    const form=$('releaseForm'),save=$('releaseDownload');
    const selects=[...form.querySelectorAll('select')],checks=[...form.querySelectorAll('input')];
    const selectedRows=()=>selects.filter(s=>s.value).map(s=>rows[s.dataset.profile].find(r=>r.data.id===s.value));
    function update(){
      $('releaseError').textContent='';
      save.disabled=!checks.some(c=>c.checked)&&!selectedRows().length;
      choices=[...$('panel').querySelectorAll('nav button:enabled')];
      select(choices.length-1);
    }
    form.onchange=update;
    for(const button of form.querySelectorAll('button'))button.onclick=()=>{
      const mode=button.dataset.pick;
      for(const c of checks)c.checked=mode==='all'||mode==='changed'&&c.value!==c.dataset.base;
      update();
    };
    save.onclick=()=>{
      const tuning={};
      for(const c of checks){
        if(!c.checked)continue;
        const {key,boss}=c.dataset;
        if(boss)(tuning.dodge??={})[boss]=Number(c.value);
        else tuning[key]=Number(c.value);
      }
      try{
        const chosen=selectedRows();
        const source=ReleaseFile.encode(NOVA_BUILD,NOVA_SIM,chosen,tuning);
        const scope=chosen.map(row=>row.boss).join('-')||'tuning';
        const stamp=new Date().toISOString().slice(0,19).replaceAll(':','-');
        downloadJSON('nova-release-'+scope+'-'+stamp+'.json',source);
      }catch(e){
        $('releaseError').textContent=e.message==='budget'?PRACTICE.release.size:PRACTICE.release.failed;
      }
    };
  }
  return {body,buttons,bind};
}
