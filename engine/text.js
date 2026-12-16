'use strict';
// Interpolate once. A player's initials or an edited boss name stay literal.
function formatText(template,values){
  return template.replace(/\{(\w+)\}/g,(_,key)=>{
    if(!Object.hasOwn(values,key))throw Error('Missing text value '+key+' in '+template);
    return values[key];
  });
}
function escapeHTML(value){
  return value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
}
// HTML panels use escaped copies. Canvas, textContent and DOM attributes use
// the original strings, including literal punctuation.
function htmlText(data){
  if(typeof data==='string')return escapeHTML(data);
  if(Array.isArray(data))return data.map(htmlText);
  return Object.fromEntries(Object.entries(data).map(([key,value])=>[key,htmlText(value)]));
}
// The manual is already escaped by htmlText. Omit optional lines left blank
// or commented out without substituting a tip from the other phase.
function manualIntroHTML(manual,duel){
  const {opening,warning,healing,infiniteHealth,tips}=manual;
  const tip=tips[duel?.boss]??tips.general;
  const health=duel?.infiniteHealth?[infiniteHealth]:[warning&&'<strong>'+warning+'</strong>',healing];
  return [opening,...health,Array.isArray(tip)?tip[duel.phase]:tip].filter(Boolean).join(' ');
}
if(typeof module!=='undefined')module.exports={formatText,htmlText,manualIntroHTML};
