'use strict';
// A separate focus group keeps the title's selected command intact.
class Jukebox{
  constructor(){
    this.keys=Object.keys(MENUS.tracks);
    this.selected='title';
    try{
      const key=gameStorage.local().getItem('novaBreak.menuTrack');
      if(this.keys.includes(key))this.selected=key;
    }catch{}
    const button=$('musicToggle'),list=$('musicList');
    button.title=button.ariaLabel=list.ariaLabel=MENUS.soundtrack;
    button.innerHTML='<kbd>'+escapeHTML(padKeys.tracks)+'</kbd>'+icon('up');
    button.onclick=()=>list.hidden?this.open():this.close();
    const head=document.createElement('strong');
    head.textContent=MENUS.soundtrack;
    list.append(head);
    this.items=this.keys.map((key,i)=>{
      const item=document.createElement('button');
      item.textContent=MENUS.tracks[key];
      item.onclick=()=>this.choose(i);
      list.append(item);
      return item;
    });
    document.addEventListener('pointerdown',e=>{
      if(!e.target.closest('#speaker'))this.close();
    },true);
    $('speaker').addEventListener('focusout',e=>{
      if(e.relatedTarget&&!$('speaker').contains(e.relatedTarget))this.close();
    });
  }
  get available(){return developer||progress.finished}
  get key(){return this.available?this.selected:'title'}
  get visible(){return !$('musicList').hidden}
  refresh(){
    this.close();
    $('musicToggle').hidden=!this.available||ui!=='title';
    $('speaker').classList.toggle('unlocked',!$('musicToggle').hidden);
    this.items.forEach((b,i)=>b.setAttribute('aria-pressed',String(this.keys[i]===this.key)));
  }
  open(){
    if(!this.available||ui!=='title')return;
    $('musicList').hidden=false;
    $('musicToggle').setAttribute('aria-expanded','true');
    this.focus(this.keys.indexOf(this.key));
  }
  focus(i){
    this.index=(i+this.items.length)%this.items.length;
    this.items.forEach((item,n)=>item.classList.toggle('current',n===this.index));
    const item=this.items[this.index];
    item.focus({preventScroll:true});
    item.scrollIntoView({block:'nearest'});
  }
  close(){
    $('musicList').hidden=true;
    $('musicToggle').setAttribute('aria-expanded','false');
    $('speaker').querySelector(':focus')?.blur();
  }
  choose(i){
    if(!this.available||ui!=='title')return;
    this.selected=this.keys[i];
    try{gameStorage.local().setItem('novaBreak.menuTrack',this.selected)}catch{}
    audioEngine.unlock();
    this.refresh();
    screenMusic.set(this.key);
  }
  navigate(direction,confirm,back){
    if(back)return this.close();
    if(confirm)return this.choose(this.index);
    if(direction)this.focus(this.index+(['up','left'].includes(direction)?-1:1));
  }
}
