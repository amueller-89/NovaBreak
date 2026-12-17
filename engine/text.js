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
function manualRowsHTML(manual,touch){
  const row=({key,name,description,touch:gesture},color)=>'<div class="row"><b style="--color:'+color+'">'+
    (touch?'':'<kbd>'+key+'</kbd>')+name+'</b><span>'+(touch&&gesture||description)+'</span></div>';
  return row(manual.move,'white')+row(manual.parry,'var(--aqua)')+row(manual.roll,'white')+
    row(manual.redirect,'var(--gold)')+row(manual.vault,'var(--purple)');
}
if(typeof module!=='undefined')module.exports={formatText,htmlText,manualRowsHTML};
