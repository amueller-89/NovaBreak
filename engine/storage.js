'use strict';
// The fresh link runs the same build with page-local saves. Keep browser
// storage access lazy so normal play also works when a browser blocks it.
const gameStorage=(()=>{
  const fresh=typeof location!=='undefined'&&new URLSearchParams(location.search).get('fresh')==='1';
  const values=new Map();
  const local={
    getItem:key=>values.get(key)??null,
    setItem(key,value){values.set(key,String(value))}
  };
  const session=Object.create(null);
  return {
    fresh,
    local:()=>fresh?local:localStorage,
    session:()=>fresh?session:sessionStorage
  };
})();
