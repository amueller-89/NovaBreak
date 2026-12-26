'use strict';
const rates=[.25,.5,.75,1];
const tuningKey='novaBreak.practice.v1';
let preferences={};
try{preferences=JSON.parse(gameStorage.local().getItem(tuningKey)||'{}')||{}}catch{}
let rate=rates.includes(preferences.rate)?preferences.rate:1;
const settings=tuneValues(preferences.settings,'all');
const storyTiming={...PatternDuel.storyTiming};
for(const key in storyTiming){
  if(Number.isFinite(preferences.storyTiming?.[key]))storyTiming[key]=tuneValues(preferences.storyTiming)[key];
}
function defaultShare(mode){
  return mode==='standard'?PatternDuel.standardDodge:TUNING.dodge[0];
}
function loadShares(mode){
  return Object.fromEntries(Object.keys(BOSSES).map(id=>{
    // Older saves wrote every slider, including untouched 15% defaults.
    const old=preferences.shares?.[id];
    const saved=preferences.modeShares?.[mode]?.[id]??(old===TUNING.dodge[0]?undefined:old);
    const dodge=Number.isFinite(saved)?tuneValues({dodge:saved}).dodge:defaultShare(mode);
    return [id,dodge];
  }));
}
const modeShares={standard:loadShares('standard'),story:loadShares('story')};
function tuningMode(){return duel?.mode||practiceMode}
function tuningSource(key,mode=tuningMode()){
  return mode==='story'&&Object.hasOwn(storyTiming,key)?storyTiming:settings;
}
function bossTuning(id,mode=tuningMode()){
  return {...settings,...(mode==='story'?storyTiming:{}),dodge:modeShares[mode][id]};
}
function persistTuning(){
  try{gameStorage.local().setItem(tuningKey,JSON.stringify({settings,storyTiming,modeShares,rate}))}catch{}
  if(duel?.practice)duel.tune(bossTuning(duel.boss));
  if(frozen&&duel?.practice)view.paint(duel);
  transport();
}
const airTiming=['airInactive','airWindup'];
function tuningUnit(key){
  if(key==='lives')return '';
  const units=PRACTICE.units;
  if(airTiming.includes(key)||['roll','window','miss'].includes(key))return units.milliseconds;
  if(['core','reach'].includes(key))return units.pixels;
  return units.percent;
}
function standardBar(){
  if(duel?.boss==='vesper')return duel.mode==='standard';
  return tuningMode()==='standard'&&!editor.store.current('vesper');
}
function tuningPanel(){
  const t=practiceText;
  const slider=(key,boss)=>{
    const [,min,max,step]=TUNING[key];
    const label=t.sliders[key],unit=escapeHTML(tuningUnit(key));
    const value=boss?modeShares[tuningMode()][boss]:tuningSource(key)[key];
    return '<label class="dial"><span>'+(boss?bossName(boss):label)+'</span><output>'+value+' '+unit+'</output>'+
      '<input type="range" aria-label="'+(boss?formatText(t.bossDodge,{boss:bossName(boss)}):label)+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'" data-key="'+key+'" data-boss="'+(boss||'')+'"></label>';
  };
  const bar=standardBar()?config.standardDuetBar:config.vesperDuetBar;
  return '<div class="tune">'+healthToggle()+
    '<label class="seed">'+replayText.seed+' <input type="number" min="0" max="4294967295" id="practiceSeed" value="'+(practiceSeed??'')+'"></label>'+
    '<h3>'+t.sliders.dodge+' <small>'+t.red+'</small></h3>'+
    Object.keys(BOSSES).map(id=>slider('dodge',id)).join('')+
    '<h3>'+t.shared+'</h3>'+slider('lives')+
    Object.keys(TUNING).filter(key=>key!=='dodge'&&key!=='lives'&&!airTiming.includes(key)).map(key=>slider(key)).join('')+
    '<label class="dial"><span>'+t.speed+'</span><select id="timeScale">'+rates.map(n=>'<option '+(n===rate?'selected':'')+' value="'+n+'">'+formatText(t.rate,{speed:n})+'</option>').join('')+'</select></label>'+
    '<label class="health"><input type="checkbox" id="vesperDuetBar" '+(bar?'checked':'')+'> '+t.vesperDuetBar+'</label>'+
    '<label class="health"><input type="checkbox" id="redlineWhistle" '+(config.redlineWhistle?'checked':'')+'> '+t.redlineWhistle+'</label>'+
    '<h3>'+bossName('deadair')+'</h3>'+airTiming.map(key=>slider(key)).join('')+'</div>';
}
function bindTuning(){
  $('invulnerable').onchange=e=>setInfiniteHealth(e.target.checked);
  $('practiceSeed').oninput=e=>{
    practiceSeed=e.target.validity.valid&&e.target.value!==''?e.target.valueAsNumber:null;
  };
  for(const slider of document.querySelectorAll('.dial input')){
    slider.oninput=()=>{
      const {key,boss}=slider.dataset;
      if(boss)modeShares[tuningMode()][boss]=slider.valueAsNumber;
      else tuningSource(key)[key]=slider.valueAsNumber;
      slider.previousElementSibling.value=slider.value+' '+tuningUnit(key);
      persistTuning();
    };
  }
  $('timeScale').onchange=e=>{rate=Number(e.target.value);persistTuning()};
  $('redlineWhistle').onchange=e=>{config.redlineWhistle=e.target.checked;options()};
  $('vesperDuetBar').onchange=e=>{
    if(standardBar())config.standardDuetBar=e.target.checked;
    else config.vesperDuetBar=e.target.checked;
    options();
    if(duel?.boss==='vesper')view.paint(duel);
  };
}
function resetTuning(){
  Object.assign(settings,tuneValues(undefined,'all'));
  for(const mode in modeShares)for(const id in modeShares[mode])modeShares[mode][id]=defaultShare(mode);
  Object.assign(storyTiming,PatternDuel.storyTiming);
  practiceSeed=null;
  config.standardDuetBar=false;
  config.redlineWhistle=false;
  config.vesperDuetBar=true;
  options();
  setInfiniteHealth(false);
  rate=1;
  persistTuning();
}
