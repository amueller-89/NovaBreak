'use strict';

function easePose(t){
  t=clamp(t,0,1);
  return t*t*(3-2*t);
}

// Joint coordinates in the original pilot sprite. The shoulder plates overlap
// the moving arm and the hip plates overlap the two articulated legs.
const pilotParts={
  chest:new Path2D('M0 0H901V520L826 548L786 548L755 568L730 579L703 634L799 759L739 726L690 698L668 699L650 753H608L590 699L558 701L485 758L455 764L420 807H0Z'),
  forearm:new Path2D('M908 0H1235V832H831L837 702L775 663L781 621L823 580L866 555L908 538Z'),
  leftThigh:new Path2D('M480 749L553 686L595 680L616 747L549 827L502 808Z'),
  rightThigh:new Path2D('M652 698L686 681L767 743L759 795L710 827L649 762Z'),
  leftBoot:new Path2D('M503 774L551 777L582 857V1274H293V811H454Z'),
  rightBoot:new Path2D('M711 791L754 770L811 833L925 863V1274H656V857Z')
};
class PilotMotion{
  constructor(image){
    this.image=image;
    this.reset();
  }
  reset(){
    this.swing=null;
    this.jump=null;
  }
  event(name,e,now){
    if((name==='roll'&&!e.railRoll)||name==='hurt'||name==='intro')this.reset();
    if(name==='parry'||name==='redirect'){
      this.swing={start:now,kind:name,duration:e.duration};
    }
    if(name==='vault'){
      this.swing=null;
      this.jump={start:now};
    }
    if(name==='counter'){
      if(e.kind==='vault'&&this.jump)this.jump.hit=now;
      else if(this.swing)this.swing.hit=now;
    }
  }
  pose(now){
    const s=this.swing,j=this.jump;
    let raise=0,slash=0,turn=0,lift=0,tuck=0,land=0,boost=0;
    if(s){
      const t=now-s.start,redirect=s.kind==='redirect';
      // A point-blank parry can succeed on its first tick. Preserve the
      // windup in that case, then release the blade through the counter.
      const release=s.hit===undefined?(s.duration??(redirect?.22:.17)):Math.max(.085,s.hit-s.start+.035);
      const follow=t-release;
      raise=easePose(t/.075)*(1-easePose(follow/(s.hit===undefined?.15:.1)));
      if(s.hit!==undefined)slash=easePose(follow/.095)*(1-easePose((follow-.095)/.105));
      if(follow>.2)this.swing=null;
    }
    if(j){
      const t=now-j.start;
      const air=clamp((t-.055)/.43,0,1);
      const arc=4*air*(1-air);
      boost=j.hit===undefined?0:easePose((now-j.hit)/.105);
      turn=easePose((air-.07)/.86)*TAU;
      tuck=easePose(air/.36)*(1-easePose((air-.62)/.35));
      land=Math.sin(Math.PI*clamp((t-.465)/.105,0,1));
      const crouch=Math.sin(Math.PI*clamp(t/.065,0,1));
      lift=arc*(35+63*boost)-5*(land+crouch);
      tuck+=.4*(land+crouch);
      if(t>.57)this.jump=null;
    }
    return {raise,slash,turn,lift,tuck,land,boost};
  }
  part(c,name){
    c.save();c.clip(pilotParts[name]);
    c.drawImage(this.image,0,0);
    c.restore();
  }
  joint(c,x,y,angle){
    c.translate(x,y);c.rotate(angle);c.translate(-x,-y);
  }
  leg(c,side,tuck){
    const left=side==='left',sign=left?-1:1;
    const kneeX=left?531:733;
    c.save();
    this.joint(c,left?576:687,696,-sign*tuck*(left?1.12:.84));
    this.part(c,side+'Thigh');
    this.joint(c,kneeX,794,sign*tuck*(left?1.98:1.55));
    this.part(c,side+'Boot');
    c.restore();
  }
  draw(c,pose){
    if(!this.image.naturalWidth)return;
    const {raise,slash,tuck,boost}=pose;
    const size=1+.13*boost*tuck;
    c.save();
    c.rotate(-.16*raise+.13*slash);
    c.scale(86/1235*size,89/1274*size);
    c.translate(-617.5,-644);
    if(!(raise||slash||tuck)){
      c.drawImage(this.image,0,0);c.restore();return;
    }
    this.leg(c,'left',tuck);
    this.leg(c,'right',tuck);
    // Rotate the upper arm from the shoulder. The forearm carries the hilt
    // and blade together, with an extra bend as the pilot takes guard.
    c.save();
    this.joint(c,783,545,-1.51*raise+.16*slash-.65*tuck);
    c.beginPath();c.moveTo(783,538);c.lineTo(823,616);
    c.lineCap='round';c.lineWidth=83;c.strokeStyle='#09091c';c.stroke();
    c.lineWidth=57;c.strokeStyle='#32365b';c.stroke();
    this.joint(c,823,616,.27*raise+.15*slash+.16*tuck);
    if(raise>.12||slash>.1){
      c.save();
      c.translate(922,706);
      const angle=-1.05,span=slash>0?-1.4*slash:.75*raise;
      const edge=this.swing?.kind==='redirect'?'#ffdb61':'#61fff1';
      c.beginPath();c.moveTo(0,0);
      c.arc(0,0,594,angle,angle+span,span<0);
      c.quadraticCurveTo(195,-434,0,0);
      c.fillStyle=edge+'32';c.fill();
      c.beginPath();c.arc(0,0,594,angle,angle+span,span<0);
      c.lineWidth=20;c.strokeStyle=edge+'a0';c.stroke();
      c.restore();
    }
    this.part(c,'forearm');
    c.restore();
    this.part(c,'chest');
    c.restore();
  }
}
