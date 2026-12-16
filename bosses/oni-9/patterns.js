'use strict';
{
  const P=typeof module==='undefined'?Patterns:require('../../engine/patterns.js');
  const hand=[0,[-1,0,1]],repeat=[6,1,24,1],interval=[.16,.06,2,.005];
  P.adapters.oni={
    eighth:30/132,
    catalog:{fan:{...P.spec.fan,hand,aim:[0,-3.14,3.14,.01]},K:P.spec.K,L:P.spec.L,
      rhythm:{notes:['J-J-J--JJ']},lanes:{tell:[1.28,.4,4,.01]},move:P.spec.move,
      bloom:{count:[18,3,36,1],speed:[199,90,600,1],hand,angle:[0,-3.14,3.14,.001]},
      ring:{count:[18,3,36,1],speed:[199,90,600,1],hand,repeat,interval,angle:[.064,-1,1,.001]},
      petals:{repeat,interval:[.24,.06,2,.01]}},
    source(n,fight){
      const cuts=n?[0,4.12,7,10.81,14.1-1e-6,17,19.65,22.84,26.4]:[0,2.7,4.69-1e-6,7.87,10.9,12.48,15.25,18.33,21.28,24,27.58];
      return P.scoreSource(fight.score(n),cuts,(moves,e,at)=>{
        const kind=e.type,[v,w,x,hand=0]=e.args;
        if(kind==='fan')moves.push({kind,at,count:v,speed:w,spread:x,hand,aim:0});
        if(kind==='lanes')moves.push({kind,at,tell:v});
        if(kind==='rhythm')moves.push({kind,at,notes:Array.from({length:v.at(-1)+1},(_,i)=>v.includes(i)?'J':'-').join('')});
        if(kind==='petals'||kind==='ring'){
          const group=moves.find(m=>m.kind===kind&&(m.hand??0)===hand);
          if(group){group.repeat++;return}
          moves.push(kind==='petals'?{kind,at,repeat:1,interval:.24}:
            {kind,at,count:v,speed:w,hand,repeat:1,interval:hand?.19:n?.135:.16,angle:hand?-hand*.074:!n&&e.time>20?-.064:.064});
        }
      });
    },
    emit(add,m,t){
      if(m.kind==='fan')add(t,'fan',m.count,m.speed,m.spread,m.hand,...(m.aim?[m.aim]:[]));
      if(m.kind==='bloom')add(t,'ring',m.count,m.speed,m.angle,m.hand);
      if(m.kind==='lanes')add(t,'lanes',m.tell);
      if(m.kind==='rhythm')add(t,'rhythm',[...m.notes].flatMap((c,i)=>c==='J'?[i]:[]));
      for(let j=0;j<m.repeat;j++){
        if(m.kind==='petals')add(t+j*m.interval,'petals',j);
        if(m.kind==='ring')add(t+j*m.interval,'ring',m.count,m.speed,j*m.angle,...(m.hand?[m.hand]:[]));
      }
    }
  };
}
