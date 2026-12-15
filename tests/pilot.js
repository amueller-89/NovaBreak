'use strict';
// Estimate the crossing point from the visible velocity. Move toward the
// middle to avoid orange shots and roll if one gets too close.
function sidestep({p,shots}){
  const threat=shots.some(a=>a.dodge&&a.vy>0&&p.y>a.y&&p.y-a.y<160&&
    Math.abs(a.x+a.vx*(p.y-a.y)/a.vy-p.x)<a.r+p.core+14);
  return threat?(p.x<640?1:-1):0;
}
function defend({p,shots},threshold){
  const close=(a,range)=>Math.hypot(a.x-p.x,a.y-p.y)-a.r<=range;
  if(shots.some(a=>a.dodge&&close(a,p.core+13)&&(a.x-p.x)*a.vx+(a.y-p.y)*a.vy<0))return 'roll';
  if(shots.some(a=>!a.dodge&&close(a,threshold)))return 'parry';
}
module.exports={sidestep,defend};
