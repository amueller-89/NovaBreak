'use strict';
const tutorialKey='novaBreakTutorialSeen';
let tutorialSeen=false;
try{tutorialSeen=gameStorage.local().getItem(tutorialKey)==='1'}catch{}
const ringLesson=d=>d.lesson==='rhythm'||d.lesson==='memory';
const dojoArt={art:{dojo:'dojo',mentor:'mentor'}};
const lessonNumber=index=>formatText(TUTORIAL.step,{number:pad(index+1),total:pad(TutorialDuel.lessons.length)});

class DojoArena extends (BOSSES.oni?.View??Arena){
  sky(d){
    const c=this.c;
    c.fillStyle=ink;c.fillRect(-20,-20,1320,760);
    if(this.dojo.naturalWidth)c.drawImage(this.dojo,-12,-7,1304,734);
    c.fillStyle='#05092455';c.fillRect(-20,-20,1320,760);
  }
  enemy(d){
    if(!this.mentor.naturalWidth)return;
    const c=this.c,{x,y,flash}=d.b;
    const color=d.special?accents[d.special.kind]:aqua;
    const charge=d.special?1-d.special.left/d.special.duration:0;
    const beat=d.rhythm?.beats.some(t=>Math.abs(t-d.rhythm.time)<.09);
    c.save();
    c.translate(x,y+(ringLesson(d)?60:15)-flash*65);
    c.rotate(clamp((d.p.x-x)/6000,-.08,.08));
    this.glow(0,0,133,color+'55');
    c.drawImage(this.mentor,-108,-99,216,198);
    for(const side of [-1,1]){
      this.glow(85*side,-4,beat?46:17+charge*23,color);
      this.circle(85*side,-4,beat?7:3+charge*3,'white');
    }
    c.restore();
  }
  hud(d){
    this.actionBar(d);
    this.box(24,18,288,62,ink+'ed',aqua);
    this.text(lessonNumber(d.lessonIndex).toUpperCase(),48,36,15,aqua,'left');
    this.text(TUTORIAL.lessons[d.lesson][0].toUpperCase(),45,59,21,'white','left',true);
    if(!ringLesson(d)){
      const start=640-d.goal*15;
      for(let i=0;i<d.goal;i++)this.box(start+i*30,32,24,10,i<d.answered?aqua:ink,aqua,4);
    }
    if(d.outcome==='pass')this.text(d.lessonIndex===TutorialDuel.lessons.length-1?TUTORIAL.complete:TUTORIAL.passed,640,365,45,aqua,'center',true,7);
  }
}

// Silent, looping close-ups of successful inputs. Keep pilot pose, cues and
// hit timing on the same simulation clock, even during slow motion.
class LessonDemo extends DojoArena{
  constructor(canvas,index){
    super({...art,c:canvas.getContext('2d'),motion:new PilotMotion(art.pilot),config:{hints:false}});
    this.index=index;
    // Clip boundaries and press times are 120 Hz ticks from the drill start.
    const rings={start:132,end:411,taps:[158,210,265,350,375]};
    this.clip={
      orbs:{start:155,end:206,taps:[158]},
      burns:{start:306,end:418,taps:[158,280,365]},
      burst:{start:121,end:390,taps:[135,202,338]},
      rhythm:rings,memory:rings,
      redirect:{start:161,end:243,taps:[192]},
      vault:{start:181,end:255,taps:[205]},
      combine:{start:159,end:463,taps:[180,296,414]},
      roll:{start:68,end:264,taps:[100]}
    }[TutorialDuel.lessons[index]];
    this.restart();
  }
  restart(){
    this.reset();
    this.pressed=-Infinity;
    this.d=new TutorialDuel(this.index,(name,e)=>this.event(name,e));
    this.bank=-.32;
    while(!this.d.outcome&&this.d.tick<this.clip.start)this.tickDemo();
  }
  tickDemo(){
    const d=this.d,n=d.tick;
    const walk=d.lesson==='burns'&&n>=310&&n<334;
    if(this.clip.taps.includes(n)){
      this.key=d.special?.kind||(d.lesson==='roll'?'roll':'parry');
      this.pressed=n;
      d.press(this.key,d.lesson==='roll'?1:0,0);
    }
    d.step(RULES.step,walk?1:0,0);
    this.advance(RULES.step,d);
  }
  frame(delta){
    this.bank+=delta*(ringLesson(this.d)?1:.6);
    while(this.bank>=RULES.step){
      this.bank-=RULES.step;
      if(this.d.outcome||this.d.tick>=this.clip.end){
        this.restart();break;
      }
      this.tickDemo();
    }
    const c=this.c,d=this.d;
    c.save();
    c.scale(2,2);
    c.translate(d.lesson==='roll'?-490:-390,-420);
    this.sky(d);
    this.danger(d);
    this.special(d,false);
    if(d.rhythm)this.rings(d,d.rhythm.beats.length,BEAT_LEAD);
    this.fx(false);this.player(d);this.projectiles(d);this.fx(true);this.special(d,true);
    c.restore();
    if(d.tick-this.pressed<20&&d.tick>=this.pressed){
      c.save();c.scale(2,2);
      this.box(376,135,100,36,accents[this.key],ink);
      this.text((this.touch?HUD.touch:this.keys)[this.key],429,153,19,ink,'center',true);
      c.restore();
    }
  }
}

function tutorialHint(){
  const lesson=TutorialDuel.lessons[run.lesson];
  const move=prompts.pad?TUTORIAL.stick:prompts.touch?TUTORIAL.drag:TUTORIAL.move;
  const labels=prompts.touch?HUD.touch:prompts.keys;
  const keys={...labels,move};
  const caps=Object.fromEntries(Object.entries(keys).map(([key,label])=>
    [key,'<kbd class="'+key+'">'+escapeHTML(label)+'</kbd>']));
  $('lessonHint').innerHTML=formatText(escapeHTML(TUTORIAL.lessons[lesson][1]),caps);
}
function lessonPanel(){
  const id=TutorialDuel.lessons[run.lesson],copy=htmlText(TUTORIAL);
  const retry=!!run.failure;
  const sub=escapeHTML(lessonNumber(run.lesson))+(retry?' · <b>'+copy[run.failure]+'</b>':'');
  const body='<div class="steps">'+TutorialDuel.lessons.map((_,i)=>'<i class="'+(i<=run.lesson?'lit':'')+'"></i>').join('')+
    '</div><canvas id="example" width="1000" height="380"></canvas><div id="lessonHint"></div>';
  const buttons=menuButton('drill',retry?menu.retry:copy.start,retry?'retry':'play')+menuButton('leaveDojo',copy.quit,'back');
  function bind(){
    $('panel').append(art.mentor);
    tutorialHint();
    run.demo=new LessonDemo($('example'),run.lesson);
    run.demo.frame(0);
  }
  return {sub,heading:copy.lessons[id][0],body,buttons,bind};
}
function lessonCard(index=0,failure=null){
  tutorialSeen=true;
  if(!index&&!failure)try{gameStorage.local().setItem(tutorialKey,'1')}catch{}
  art.load(dojoArt);
  art.mentor.alt=art.dojo.alt='';
  duel=null;
  view=art;
  run={lesson:index,failure,started:!!(index||failure)};
  endDelay=bank=0;
  show('lesson');
  $('overlay').prepend(art.dojo);
}
function startDrill(){
  run.demo=null;
  view=new DojoArena(art);
  duel=new TutorialDuel(run.lesson,(name,data)=>{
    view.event(name,data);
    audioEngine.effect(name,data);
  });
  if(!run.started)audioEngine.restart();
  run.started=true;
  frozen=false;
  endDelay=bank=0;
  show('fight');
}
function leaveDojo(){
  duel=null;
  view=art;
  run={};
  endDelay=bank=0;
  show('bosses',firstBoss);
}
function lessonResult(dt){
  if(!duel.outcome)return;
  endDelay+=dt;
  const done=duel.outcome==='pass'&&run.lesson===TutorialDuel.lessons.length-1;
  if(endDelay<(done?1.35:.55))return;
  if(duel.outcome!=='pass')lessonCard(run.lesson,duel.outcome);
  else if(run.lesson+1<TutorialDuel.lessons.length)lessonCard(run.lesson+1);
  else leaveDojo();
}
