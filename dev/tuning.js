'use strict';
const rates=[.25,.5,.75,1];
const tuningKey='novaBreak.practice.v1';
let preferences={};
try{preferences=JSON.parse(localStorage[tuningKey]||'{}')||{}}catch{}
let rate=rates.includes(preferences.rate)?preferences.rate:1;
const settings=tuneValues(preferences.settings);
const shares=Object.fromEntries(Object.keys(BOSSES).map(id=>[id,tuneValues({dodge:preferences.shares?.[id]}).dodge]));
function bossTuning(id){
  return {...settings,dodge:shares[id]};
}
function persistTuning(){
  try{localStorage[tuningKey]=JSON.stringify({settings,shares,rate})}catch{}
  if(duel?.practice)duel.tune(bossTuning(duel.boss));
  if(frozen&&duel?.practice)view.paint(duel);
  transport();
}
function tuningUnit(key){
  if(key==='lives')return '';
  const units=PRACTICE.units;
  if(['roll','window','miss'].includes(key))return units.milliseconds;
  if(['core','reach'].includes(key))return units.pixels;
  return units.percent;
}
function tuningPanel(){
  const t=practiceText;
  const slider=(key,boss)=>{
    const [,min,max,step]=TUNING[key];
    const label=t.sliders[key],unit=escapeHTML(tuningUnit(key));
    const value=boss?shares[boss]:settings[key];
    return '<label class="dial"><span>'+(boss?bossName(boss):label)+'</span><output>'+value+' '+unit+'</output>'+
      '<input type="range" aria-label="'+(boss?formatText(t.bossDodge,{boss:bossName(boss)}):label)+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'" data-key="'+key+'" data-boss="'+(boss||'')+'"></label>';
  };
  return '<div class="tune"><h3>'+t.sliders.dodge+' <small>'+t.red+'</small></h3>'+
    Object.keys(BOSSES).map(id=>slider('dodge',id)).join('')+
    '<h3>'+t.shared+'</h3>'+slider('lives')+healthToggle()+
    Object.keys(TUNING).filter(key=>key!=='dodge'&&key!=='lives').map(key=>slider(key)).join('')+
    '<label class="dial"><span>'+t.speed+'</span><select id="timeScale">'+rates.map(n=>'<option '+(n===rate?'selected':'')+' value="'+n+'">'+formatText(t.rate,{speed:n})+'</option>').join('')+'</select></label>'+
    '<label class="health"><input type="checkbox" id="vesperDuetBar" '+(config.vesperDuetBar?'checked':'')+'> '+t.vesperDuetBar+'</label></div>'+
    '<p>'+t.help+'</p>';
}
function bindTuning(){
  for(const slider of document.querySelectorAll('.dial input')){
    slider.oninput=()=>{
      const {key,boss}=slider.dataset;
      if(boss)shares[boss]=slider.valueAsNumber;
      else settings[key]=slider.valueAsNumber;
      slider.previousElementSibling.value=slider.value+' '+tuningUnit(key);
      persistTuning();
    };
  }
  $('timeScale').onchange=e=>{rate=Number(e.target.value);persistTuning()};
  $('vesperDuetBar').onchange=e=>{
    config.vesperDuetBar=e.target.checked;
    options();
    if(duel?.boss==='vesper')view.paint(duel);
  };
}
function resetTuning(){
  Object.assign(settings,tuneValues());
  for(const id in shares)shares[id]=settings.dodge;
  config.vesperDuetBar=true;
  options();
  setInfiniteHealth(false);
  rate=1;
  persistTuning();
}
