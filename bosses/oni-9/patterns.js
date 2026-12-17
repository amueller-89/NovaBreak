'use strict';
{
  const P=typeof module==='undefined'?Patterns:require('../../engine/patterns.js');
  const labels=(typeof module==='undefined'?PATTERN_TEXT:require('../../text/patterns.js')).oniColorCheck;
  const hand=[0,[-1,0,1]],repeat=[6,1,24,1],interval=[.16,.06,2,.005];
  // Each alternate keeps its source Phrase's boundaries and shot count.
  function pair(phase,index,type,edit){
    const slot=phase.slots[index];
    slot.type=type;
    const base=structuredClone(slot.phrase);
    base.types=type;
    const other=structuredClone(base);
    other.id+='-alt';
    edit(other.moves);
    slot.pool=[base,other];
  }
  function reverse(moves){
    for(const m of moves){
      if(m.kind==='ring')m.angle=-m.angle;
      if(m.kind==='fan'&&m.hand)m.hand=-m.hand;
    }
  }
  function mix(first,second){
    const phrases=[first,second].flatMap(phase=>phase.slots.flatMap(P.candidates));
    const rings=phrases.filter(p=>p.moves.some(m=>m.kind==='rhythm'));
    const lanes=phrases.filter(p=>p.moves.some(m=>m.kind==='lanes'));
    function pool(slot,type,choices){
      slot.type=type;
      slot.pool=structuredClone(choices);
      for(const p of slot.pool)p.types=type;
    }
    // Let the last Fan reach the pilot before a count-in recalls the Orbs.
    first.slots[0].phrase.duration+=.75;
    // Keep Petal lanes in the late dodge alongside the two Twin Spirals.
    pool(second.slots[7],'lanes',[second.slots[2].phrase,...P.candidates(second.slots[7])]);
    for(const phase of [first,second]){
      pool(phase.slots[1],'lanes-or-rings',[...lanes,...rings]);
      // Recall lingering shots before another lane dodge. Shared IDs keep
      // consecutive Ring sequences from repeating the same rhythm.
      pool(phase.slots[2],'rings',rings);
    }
    for(const slot of [first.slots[7],second.slots[6]])pool(slot,'rings',rings);
  }
  function drawSlot(type,pool){
    return {...P.slot(structuredClone(pool[0])),type,pool};
  }
  // Tells and gaps in ms. Mirror each sequence so its timing never gives
  // away whether the next flash needs a redirect or a vault.
  function reactions(name,lead,rest,sets){
    const type='react-'+sets[0][0].length;
    const pool=[];
    for(const [keys,tells,gaps] of sets){
      for(const mirror of [false,true]){
        const notes=[...keys].map(k=>mirror?(k==='K'?'L':'K'):k);
        let at=lead;
        const moves=notes.map((kind,i)=>{
          const move={kind,at:at/1000,tell:tells[i]/1000};
          at+=tells[i]+(gaps[i]??rest);
          return move;
        });
        const id='oni-'+type+'-'+notes.join('').toLowerCase();
        pool.push({id,name:name+' · '+notes.join(' '),types:type,tags:'reaction, counters',
          weight:1,wait:false,duration:at/1000,moves});
      }
    }
    return drawSlot(type,pool);
  }
  function colorCheck(profile){
    const [first,second]=profile.phases;
    const slots=second.slots;
    profile.id='oni-color-check-2';
    profile.name=labels.name;
    profile.tags='Oni-9, Rings, K, L, reaction';
    function rings(count,lead=0){
      const type='rings-'+count;
      const pool=structuredClone(slots[6].pool.filter(p=>p.moves[0].notes.replaceAll('-','').length===count));
      for(const p of pool){
        const r=p.moves[0];
        p.id+='-color2';
        p.types=type;
        r.at+=lead;
        p.duration+=lead;
        p.name=count+' '+labels.rings+' · '+[...r.notes].join(' ').replaceAll('-','·');
      }
      return drawSlot(type,pool);
    }
    const warmup=reactions(labels.warmup,500,500,[
      ['KKL',[1120,920,1030],[190,260]],
      ['KLK',[1060,1040,880],[240,150]],
      ['KLL',[1150,860,970],[180,290]]
    ]);
    const change=reactions(labels.change,200,450,[
      ['KKLL',[1020,810,960,840],[180,250,130]],
      ['KLKL',[980,940,780,870],[240,140,190]],
      ['KLKK',[1050,820,910,770],[150,260,160]],
      ['KLLK',[1000,900,790,930],[160,140,280]],
      ['KKLK',[1020,780,900,840],[170,270,120]]
    ]);
    const lanes=P.slot(structuredClone(first.slots[1].phrase));
    const fans=structuredClone(first.slots[5]);
    for(const p of [fans.phrase,...fans.pool]){
      p.duration=4.2;
      p.id+='-break';
    }
    second.slots=[rings(5,.5),warmup,lanes,fans,rings(6),change,slots[4],rings(7,.35),slots[7]];
  }
  P.adapters.oni={
    eighth:30/132,
    publicProfile(mode,version){
      const profile=P.original('oni');
      if(mode==='standard'){
        profile.id='oni-standard';
        const [first,second]=profile.phases;
        pair(first,3,'spiral',reverse);
        pair(first,5,'hands',reverse);
        pair(first,7,'rings',([r])=>{r.notes='J--JJ-JJ'});
        pair(first,9,'return',reverse);

        pair(second,0,'overdrive',([spiral])=>{spiral.angle=-.08});
        pair(second,1,'rings',([r])=>{r.notes='JJ-JJ-JJ'});
        pair(second,4,'crossfire',moves=>{
          reverse(moves);
          // Answer the lane dodge with three Fans, a break, then two.
          const fans=moves.filter(m=>m.kind==='fan');
          fans[1].at=.76;
          fans[2].at=1.1;
          fans[3].at=1.76;
        });
        pair(second,5,'counters',([,last])=>{last.kind='L'});
        pair(second,6,'final',([r])=>{r.notes='JJJ-J-JJJ'});
        pair(second,7,'spirals',reverse);
        // Earlier recordings pin either the original or the mixed opening.
        if(version!==772651083){
          mix(first,second);
          if(version!==2837809472)colorCheck(profile);
        }
      }
      return P.validate('oni',0,'profile',profile);
    },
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
