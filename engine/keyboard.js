'use strict';
// Keyboard gestures use real press times. Replays record only the resulting
// roll command and vector, using the same path as the touch button.
class KeyboardRoll{
  static windowMs=240;
  static directions=[
    ['KeyA','ArrowLeft',-1,0],['KeyD','ArrowRight',1,0],
    ['KeyW','ArrowUp',0,-1],['KeyS','ArrowDown',0,1]
  ];
  reset(){this.last=this.aim=null}
  // Called before adding the current key. Releasing the direction between
  // taps is required, even if the player switches between WASD and arrows.
  down(code,time,held,aiming=false){
    const direction=KeyboardRoll.directions.find(([a,b])=>code===a||code===b);
    if(!direction||held.has(direction[0])||held.has(direction[1]))return null;
    if(aiming){
      // A quick direction press can end between two movement samples.
      this.aim??=direction.slice(2);
      return null;
    }
    const previous=this.last;
    if(previous?.direction===direction&&time>=previous.time&&time-previous.time<=KeyboardRoll.windowMs){
      this.reset();
      return direction.slice(2);
    }
    this.last={direction,time};
    return null;
  }
}
if(typeof module!=='undefined')module.exports=KeyboardRoll;
