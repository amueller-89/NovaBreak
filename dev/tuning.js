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
function tuningPanel(){
  const slider=(key,boss)=>{
    const [label,,min,max,step,unit]=TUNING[key];
    const value=boss?shares[boss]:settings[key];
    return '<label class="dial"><span>'+(boss?BOSSES[boss].name:label)+'</span><output>'+value+' '+unit+'</output>'+
      '<input type="range" aria-label="'+(boss?BOSSES[boss].name+' dodge-only orbs':label)+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'" data-key="'+key+'" data-boss="'+(boss||'')+'"></label>';
  };
  return '<div class="tune"><h3>Dodge-only orbs <small>Red</small></h3>'+
    Object.keys(BOSSES).map(id=>slider('dodge',id)).join('')+
    '<h3>All practice fights</h3>'+Object.keys(TUNING).filter(key=>key!=='dodge').map(key=>slider(key)).join('')+
    '<label class="dial"><span>Game speed</span><select id="timeScale">'+rates.map(n=>'<option '+(n===rate?'selected':'')+' value="'+n+'">'+n+'×</option>').join('')+'</select></label>'+healthToggle()+'</div>'+
    '<p>Hitbox changes apply immediately. Lockout starts on press and lasts at least the parry window. Successful parries reset immediately.</p>';
}
function bindTuning(){
  for(const slider of document.querySelectorAll('.dial input')){
    slider.oninput=()=>{
      const {key,boss}=slider.dataset;
      if(boss)shares[boss]=slider.valueAsNumber;
      else settings[key]=slider.valueAsNumber;
      slider.previousElementSibling.value=slider.value+' '+TUNING[key][5];
      persistTuning();
    };
  }
  $('timeScale').onchange=e=>{rate=Number(e.target.value);persistTuning()};
}
function resetTuning(){
  Object.assign(settings,tuneValues());
  for(const id in shares)shares[id]=settings.dodge;
  setInfiniteHealth(false);
  rate=1;
  persistTuning();
}
