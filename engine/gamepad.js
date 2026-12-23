'use strict';
// Standard Gamepad API layout. Bindings use physical controls, never display
// strings. Only the resulting movement and combat actions reach the Duel.
const xboxLayout={
  buttons:['south','east','west','north','leftBumper','rightBumper','leftTrigger','rightTrigger',
    'view','menu','leftStick','rightStick','up','down','left','right'],
  axes:[0,1]
};
const xboxBindings={
  fight:{parry:'leftBumper',roll:'south',redirect:'east',vault:'north',pause:'menu'},
  menu:{confirm:'south',back:'east',pause:'menu',retry:'west',tuning:'view',tracks:'north',share:'north'},
  practice:{freeze:'west',advance:'rightBumper',slower:'leftTrigger',faster:'rightTrigger',tuning:'view'},
  review:{confirm:'south',back:'east',play:'menu',rewind:'west',prevHit:'leftBumper',nextHit:'rightBumper',takeOver:'north'}
};

class PlayerControls{
  constructor(slot,layout=xboxLayout,bindings=xboxBindings){
    this.slot=slot;
    this.layout=layout;
    this.bindings=bindings;
    this.device=null;
    this.held=new Set();
    this.direction=null;
    this.x=this.y=0;
    this.blocked=false;
  }
  labels(names){
    const labels={};
    for(const group of Object.values(this.bindings)){
      for(const [action,button] of Object.entries(group))labels[action]=names[button];
    }
    return labels;
  }
  // Suppress held input across focus loss and reconnection, including a
  // Menu button that would otherwise resume an automatically paused fight.
  suspend(){
    this.blocked=true;
    this.direction=null;
    this.x=this.y=0;
  }
  screenChanged(){
    // A direction held through a transition must not scroll the new menu.
    this.repeatAt=Infinity;
  }
  read(pad){
    const down=new Set();
    this.layout.buttons.forEach((name,i)=>{
      const b=pad.buttons[i];
      if(b?.pressed||b?.value>=.5)down.add(name);
    });
    let x=Number(down.has('right'))-Number(down.has('left'));
    let y=Number(down.has('down'))-Number(down.has('up'));
    if(!x&&!y){
      const [a,b]=this.layout.axes;
      const dx=pad.axes[a]||0,dy=pad.axes[b]||0;
      const length=Math.hypot(dx,dy);
      // Radial dead zone and a small outer margin for worn sticks.
      if(length>.22){
        const scale=Math.min(1,(length-.22)/.73)/length;
        x=dx*scale;y=dy*scale;
      }
    }
    return {down,x,y};
  }
  poll(pads,now,contexts){
    // The first deliberate input claims this slot until disconnection.
    const available=Array.from(pads).filter(p=>p&&p.connected!==false&&p.mapping==='standard');
    const assigned=this.device;
    const pad=available.find(p=>p.index===assigned);
    if(assigned!==null&&!pad){
      this.device=null;
      this.suspend();
      this.held.clear();
      return {disconnected:true};
    }
    let sample;
    if(pad)sample=this.read(pad);
    else for(const candidate of available){
      const state=this.read(candidate);
      if(!state.down.size&&!state.x&&!state.y)continue;
      sample=state;
      this.device=candidate.index;
      break;
    }
    if(!sample){
      // A neutral connected pad can be used again after a disconnect.
      if(available.length)this.blocked=false;
      return;
    }
    const {down,x,y}=sample;
    const pressed=[...down].filter(name=>!this.held.has(name));
    this.held=down;
    if(this.blocked){
      if(!down.size&&!x&&!y)this.blocked=false;
      return;
    }
    const moved=(x||y)&&!this.x&&!this.y;
    this.x=x;this.y=y;
    const actions=[];
    for(const context of contexts){
      for(const [action,name] of Object.entries(this.bindings[context])){
        if(pressed.includes(name))actions.push(action);
      }
    }
    // A held direction repeats only in the same menu. Action buttons never repeat.
    let direction=null;
    const threshold=this.direction ? .25 : .45;
    if(Math.max(Math.abs(x),Math.abs(y))>threshold){
      direction=Math.abs(x)>Math.abs(y)?(x<0?'left':'right'):(y<0?'up':'down');
    }
    const changed=this.direction!==direction;
    this.direction=direction;
    const navigate=direction&&(changed||now>=this.repeatAt);
    if(navigate)this.repeatAt=now+(changed?350:110);
    const active=pressed.length>0||!!moved||!!(direction&&changed);
    return {active,actions,direction:navigate?direction:null,pressed:pressed.length>0};
  }
}
if(typeof module!=='undefined')module.exports={PlayerControls,xboxLayout,xboxBindings};
