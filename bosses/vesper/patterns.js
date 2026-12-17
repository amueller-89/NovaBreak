'use strict';
{
  const P=typeof module==='undefined'?Patterns:require('../../engine/patterns.js');
  const side=[1,[-1,1]],gate=['',['','scales','silk']],index=[0,0,8,1];
  P.adapters.vesper={
    eighth:.25,catalog:{duet:{notes:['J-J-K-J-'],side},silk:{side,index,scale:[1,.5,2.5,.05]},scales:{side,index},
      K:{...P.spec.K,gate},L:{...P.spec.L,gate},move:P.spec.move},
    publicProfile(mode){
      const profile=P.original('vesper');
      profile.id='vesper-'+mode;
      if(mode==='standard'){
        for(const {slots} of profile.phases){
          // Draw whole duets by their follow-up. Keep the wing, Scales
          // and gated Ks with the Call that determines them.
          for(const {phrase} of slots)phrase.types=phrase.moves.some(m=>m.kind==='L')?'vault':'fans';
          // Keep the wing swap as the fixed close of every Loop.
          for(const s of slots.slice(0,-1)){
            s.type=s.phrase.types;
            s.pool=slots.filter(q=>q.phrase.types===s.type).map(q=>structuredClone(q.phrase));
          }
        }
      }
      return P.validate('vesper',0,'profile',profile);
    },
    source(n,fight){
      const events=fight.score(n);
      const parts=P.scoreSource(events,[0,1,2,3].map(i=>i*events.at(-1).time/4),(moves,e,at)=>{
        const kind=e.type,[side,index,scale=1]=e.args;
        moves.push(kind==='duet'?{kind,at,side:index,notes:side}:{kind,at,side,index,...(kind==='silk'?{scale}:{})});
      });
      for(const p of parts)for(const m of p.moves)if(m.tell)m.gate??='';
      return parts;
    },
    emit(add,m,t){
      if(m.kind==='duet')add(t,m.kind,m.notes,m.side);
      if(m.kind==='silk')add(t,m.kind,m.side,m.index,...(m.scale===1?[]:[m.scale]));
      if(m.kind==='scales')add(t,m.kind,m.side,m.index);
    }
  };
}
