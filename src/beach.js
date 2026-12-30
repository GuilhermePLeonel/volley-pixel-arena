import {beachPartner} from './roster.js';
import {Game} from './game.js';
import {BEACH_LENGTH,BEACH_WIDTH,PLAYER_JUMP_GRAVITY,BALL_GRAVITY,clamp,clampPlayerX,dist,launch} from './physics.js';


const chargeTime={jump:.60,attack:.48};
const airborne=p=>p.y>0||p.vy!==0;
const side=team=>team?1:-1;
const partner=(game,p)=>game.players[p.team*6+1-p.index];
const aimAt=(player)=>({x:player.x*.5,z:player.z});

function move(p,target,dt,speed){
 if(p.hitHold||p.recoil)return;
 const d=dist(p,target);
 if(d<.065){p.action='idle';p.runUp=0;return}
 const step=Math.min(d,dt*speed);
 p.facing=Math.atan2(target.z-p.z,target.x-p.x);
 p.x=clampPlayerX(p.x+step*Math.cos(p.facing),p.team,BEACH_LENGTH/2);
 p.z=clamp(p.z+step*Math.sin(p.facing),-BEACH_WIDTH/2-.55,BEACH_WIDTH/2+.55);
 p.anim+=step;p.action='run';
 if(!p.y)p.runUp+=dt;
}

// Time to the descending intersection at a chosen contact height.
function intercept(b,height){
 const g=b.gravity??BALL_GRAVITY;
 const t=g?(b.vy+Math.sqrt(Math.max(0,b.vy*b.vy+2*g*(b.y-height))))/g:
  (height-b.y)/(b.vy||-1);
 const time=clamp(t,0,2.5);
 return {x:b.x+b.vx*time,z:b.z+b.vz*time,time};
}

export class BeachGame extends Game{
 constructor(options,notify){
  super({...options,beach:true},notify);
 }
 serve(){
  super.serve();
  this.cancelCharges();
  this.plannedAim=null;
  this.read=null;
  const choice=this.options.athlete??'leonel';
  this.controlled=this.players[0];
  this.releaseBlock();
  this.liberoOff=false;
  this.pairs=[this.players.slice(0,2),this.players.slice(6,8)];
  this.duos=this.pairs.flat();
  this.partnerId=beachPartner(choice,this.options.partner).id;
  this.drill=this.options.beachDrill;
  const server=this.servingPlayer();
  for(const p of this.players){
   p.inactive=p.index>1;
   if(p.inactive)continue;
   p.athleteId=p.team?p.baseAthleteId:p.index?this.partnerId:choice;
   p.role='Dupla';p.frontRow=true;
   p.x=side(p.team)*(p===server?this.halfLength+.95:5.2);
   p.z=(p.index?1:-1)*2.3;
   p.action=p===server&&!this.drill?'serve-ready':'idle';
   p.actionPose=null;
  }
  Object.assign(this.ball,{x:server.x,z:server.z});
  this.awaitUserServe=server===this.controlled;
  this.message=this.awaitUserServe?'Seu saque':server.team?'Saque adversário':'Saque da dupla';
  if(!this.drill&&server.team)this.plannedAim={x:-5.8-Math.random()*2.05,z:(Math.random()-.5)*7.15};
  this.serveSeconds=this.drill?null:this.awaitUserServe?10:8;
  if(!this.drill&&!this.awaitUserServe)this.timer=1.6+Math.random()*2.4;
  if(this.drill){
   this.awaitUserServe=false;
   this.timer=1.15;
   this.message=this.drill==='receive'?'Receba e avance para atacar':this.drill==='second'?'Salte e ataque o passe':'Entre sob a bola sem clicar';
   Object.assign(this.controlled,{x:this.drill==='second'?-2:-4.8,z:-1});
   Object.assign(this.players[1],{x:-5.8,z:2});
  }
 }
 get chargeEnabled(){return !!this.options.desktopCharge}
 cancelCharges(){
  this.charging={jump:null,attack:null};
 }
 beginCharge(kind){
  const p=this.controlled;
  if(!this.chargeEnabled||this.paused||this.rules.over||this.rallyEnded||p.dive||p.hitHold||p.recoil)return;
  if(!this.ball.live&&!(this.awaitUserServe&&kind==='attack'))return;
  if(kind==='jump'&&airborne(p))return;
  this.charging[kind]??=this.clock;
 }
 charge(kind){
  const start=this.charging[kind];
  return start===null?0:clamp((this.clock-start+1e-9)/chargeTime[kind],0,1);
 }
 releaseCharge(kind){
  if(this.charging[kind]===null)return;
  try{
   const p=this.controlled;
   if(this.paused||this.rules.over||this.rallyEnded||p.dive||p.hitHold||p.recoil)return;
   if(kind==='attack'&&this.awaitUserServe&&!this.serveToss){
    const charge=this.charge('attack');
    this.faceServe();
    this.tossServe();
    const forward=.45+2.15*charge;
    Object.assign(this.ball,{vx:forward*Math.cos(p.facing),vz:forward*Math.sin(p.facing),vy:5.6+3.6*charge});
    return;
   }
   if(!this.ball.live)return;
   if(kind==='attack')return this.userTouch();
   if(airborne(p)||p.cool>0)return;
   this.jump(p);
   if(p.attackJump){
    const height=.82+2.93*this.charge('jump');
    p.vy=p.takeoffSpeed=Math.sqrt(2*PLAYER_JUMP_GRAVITY*height);
   }
  }finally{
   this.charging[kind]=null;
  }
 }
 faceServe(){
  const p=this.controlled;
  p.serveFacing=p.facing=Math.atan2(this.aim.z-p.z,Math.max(1,this.aim.x-p.x));
 }
 serveStyle(){
  if(!this.chargeEnabled)return super.serveStyle();
  const charge=this.charge('attack');
  return {jumping:this.controlled.y>.1,strong:charge>=.5,special:charge===1};
 }
 planShot(...args){
  const shot=super.planShot(...args);
  if(this.chargeEnabled&&shot.kind==='Recepção')shot.duration=Math.max(1.88,shot.duration+.23);
  return shot;
 }
 touchStyle(){
  if(!this.chargeEnabled||!this.awaitUserServe&&this.controlled.y<=.2)return super.touchStyle();
  const charge=this.charge('attack');
  return {power:charge>=.5?1:.5+charge*.4,button:0};
 }
 update(dt){
  if(this.paused)return;
  if(this.controlled.dive||this.controlled.recoil)this.cancelCharges();
  if(this.serveSeconds!=null&&!this.rules.over){
   this.serveSeconds-=dt;
   if(this.serveSeconds<=1e-9){
    if(this.awaitUserServe){
     this.point(1,'Tempo de saque esgotado');
     return;
    }
    this.timer=0;
   }
  }
  if(this.serveSeconds!=null&&this.rules.server===1)this.moveControlled(dt);
  super.update(dt);
 }
 doServe(manual=null){
  this.serveSeconds=null;
  super.doServe(manual,this.plannedAim);
 }
 canDirectBlock(){
  const p=this.controlled;
  return this.ball.live&&this.flight?.team===1&&this.flight.kind!=='serve'&&
   p.attackJump&&(p.y>0||p.vy>0)&&Math.abs(p.x)<1.58&&!p.recoil&&!p.hitHold;
 }
 beginBlock(){
  if(!this.canDirectBlock())return false;
  this.controlled.blockShift=0;
  return true;
 }
 releaseBlock(){this.controlled.blockShift=null}
 moveControlled(dt){
  const p=this.controlled;
  if(p.blockShift!=null){
   if(this.canDirectBlock()){
    const side=(this.keys.d?1:0)-(this.keys.a?1:0);
    p.blockShift+=(side*.57-p.blockShift)*(1-Math.exp(-dt*22));
    return;
   }
   this.releaseBlock();
  }
  super.moveControlled(dt);
 }
 walkToServe(dt){
  const p=this.controlled;
  const input=this.movementIntent();
  const x=p.x,z=p.z;
  if(input){
   p.x=clamp(x+input.x*input.speed*dt,-this.halfLength-this.runoff,-this.halfLength-.18);
   p.z=clamp(z+input.z*input.speed*dt,-this.halfWidth+.15,this.halfWidth-.15);
  }
  const moved=Math.hypot(p.x-x,p.z-z);
  if(this.chargeEnabled)this.faceServe();
  p.anim+=moved;
  p.action=moved>.0001?'serve-walk':'serve-ready';
  Object.assign(this.ball,{x:p.x,y:1.8,z:p.z});
 }
 servingPlayer(){return this.players[this.rules.server*6+this.rules.rotation[this.rules.server]%2]}
 serveFault(){return null}
 selectSetRecipient(p){return partner(this,p)}
 resumePlay(){
  if(!this.drill)return super.resumePlay();
  if(this.rallyEnded){this.serve();return}
  const b=this.ball,receive=this.drill==='receive';
  const feeder=this.players[receive?6:1];
  const target={x:receive?-5.4:this.drill==='second'?-1.6:-3.5,z:-1,y:1.65};
  Object.assign(b,{x:feeder.x,z:feeder.z,y:receive?3.6:1.8,live:true,targetTeam:0});
  Object.assign(this.rules,{side:feeder.team,touches:1,last:feeder.id,lastTouchTeam:feeder.team});
  this.trackFlight(receive?'free':'pass',feeder,target);
  launch(b,target,receive?1.85:this.chargeEnabled?1.92:1.6);
  this.hitLock=.16;
  this.message=receive?'Fique sob a bola para passar':this.drill==='second'?'Pule e bata antes do levantamento':'Chegue ao círculo e aguarde o toque';
 }
 point(team,reason){
  this.cancelCharges();
  this.serveSeconds=null;
  this.plannedAim=null;
  this.releaseBlock();
  if(!this.drill)return super.point(team,reason);
  this.finishComet(this.ball.x,this.ball.y,this.ball.z);
  this.ball.live=false;this.ball.comet=false;this.rallyEnded=true;
  this.setTarget=null;this.timer=1.45;
  this.message=team===0&&this.flight?.kind==='attack'?
   (this.drill==='set'?'Tente levantar sem apertar o botão':'Ataque realizado!'):reason;
 }
 spikeTarget(p,target){
  return {x:-side(p.team)*clamp(Math.abs(target.x),.6,this.halfLength-.05),z:clamp(target.z,.05-this.halfWidth,this.halfWidth-.05)};
 }
 contact(p,target,power,forced=false,intendedId=null,button=0,safety=null){
  if(safety?.kind==='Bola de segurança')return super.contact(p,target,power,forced,null,2,safety);
  const r=this.rules;
  if(p.inactive||this.ball.targetTeam!==p.team||r.last===p.id||this.isBlockedHitter(p))return false;
  const n=r.side===p.team?r.touches+1:1;
  const mate=partner(this,p);
  const spike=!p.dive&&p.y>.2&&button===0;
  if(airborne(p)&&!p.dive&&!spike)return false;
  let plan=null;
  if(!spike&&n<3){
   // Take a snapshot exactly once. Nothing in the flight tracks the runner afterwards.
   target=n===2?aimAt(mate):{x:side(p.team)*clamp(Math.abs(mate.x),1.6,6.2),z:clamp(mate.z,-4.6,4.6)};
   if(n===2)plan={height:2.2,time:this.chargeEnabled?1.92:1.48,kind:'Meio do caminho'};
   button=0;
  }else{
   target=this.spikeTarget(p,target);
  }
  const ok=super.contact(p,target,power,forced,mate.id,button,plan);
  if(!ok)return false;
  if(this.flight.kind==='set'&&this.plannedAim){
   const contact=intercept(this.ball,3.58);
   this.plannedAim=this.planShot(mate,this.plannedAim,.7,3,0,{...contact,y:3.58}).destination;
  }
  if(this.flight.kind==='pass')this.message=p.team?'Recepção adversária':mate===this.controlled?'Sua vez de levantar':'Avance para atacar';
  if(this.flight.kind==='set')this.message=p.team?'Levantamento adversário':mate===this.controlled?'Ataque no alvo verde':'Levantamento para a dupla';
  if(this.drill==='set'&&n===2&&spike)this.message='Ataque de segunda · tente levantar';
  return true;
 }
 autoContact(){
  const p=this.controlled,b=this.ball,n=this.nextTouchNumber();
  if(airborne(p)||!b.live||b.targetTeam!==0||b.vy>=0||b.y<.38||n>2||p.dive||dist(p,b)>.85)return false;
  // Leave the high ball available for a manual swing, even on a touch screen.
  if(b.y>(n===2?2.12:1.86))return false;
  return this.contact(p,this.aim,.42,false,null,2);
 }
 trackFlight(kind,p,target){
  super.trackFlight(kind,p,target);
  this.read=null;
  this.coverage=null;
  this.plannedAim=null;
  if(this.drill)return;
  if(kind==='set'&&p.team===1){
   // Commit to a lane when the set leaves the hands, before the attacker jumps.
   const z=Math.random()*8.6-4.3;
   this.plannedAim={x:-5.1-Math.random()*4.1,z};
  }
 }
 get rivalAim(){
  const f=this.flight;
  if(!this.ball.live||f?.team!==1)return null;
  if(f.kind==='attack')return this.landingAim;
  if(this.drill||this.ballHold||this.ball.x===f.origin.x)return null;
  return ['tip','free','serve'].includes(f.kind)?f.target:null;
 }
 readCursor(chosen,n){
  if(this.drill||chosen!==this.controlled||n<2||!this.flight)return null;
  if(!this.read){
   // One read per incoming ball. A misread sends the defender to the wrong lane.
   this.read={miss:Math.random()<.3,next:this.clock+.18};
  }
  const read=this.read;
  if(this.clock>=read.next){
   const aim=this.displayAim();
   const x=clamp(Math.abs(aim.x),.6,this.halfLength-.1);
   const z=read.miss?aim.z+(aim.z>0?-3.3:3.3):aim.z;
   read.target={x,z:clamp(z,-4.9,4.9)};
   read.next=this.clock+.16;
  }
  return read;
 }
 defensivePair(team,n){
  if(this.drill||n<2)return null;
  const [a,b]=this.pairs[1-team];
  const z=this.setTarget?.z??this.players[this.rules.last]?.z??0;
  const net={x:side(a.team)*1.04,z};
  // Keep roles stable through the set. A human approaching the net takes priority.
  if(!this.coverage){
   const blocker=a===this.controlled?(Math.abs(a.x)<2.6?a:b):
    dist(a,net)<dist(b,net)?a:b;
   this.coverage={blocker,defender:partner(this,blocker),net};
  }
  const c=this.coverage;
  if(a===this.controlled&&!airborne(b)){
   if(Math.abs(a.x)<2.3){c.blocker=a;c.defender=b}
   else if(Math.abs(a.x)>3.3){c.blocker=b;c.defender=a}
  }
  return c;
 }
 updateBots(dt){
  const b=this.ball,team=b.targetTeam,r=this.rules;
  const n=r.side===team?r.touches+1:1;
  if(this.drill&&team===1)return;
  if(this.drill==='receive'&&team===0&&n===1)return;
  const pair=this.pairs[team];
  const target=intercept(b,n===3?3.58:n===2?2.12:1.76);
  const coverage=this.defensivePair(team,n);
  const available=pair.filter(p=>(n===3||!airborne(p))&&!p.recoil&&!p.hitHold&&p.id!==r.last&&!this.isBlockedHitter(p));
  const user=this.controlled;
  const receiving=team===0&&n===1&&available.includes(user)&&!user.dive&&
   (dist(user,target)<=.85+Math.min(.6,target.time*2)||b.vy<0&&b.y<=1.86&&dist(user,b)<=.85);
  const chosen=receiving?user:available.sort((a,b)=>dist(a,target)-dist(b,target))[0];
  const read=team===0?this.readCursor(chosen,n):null;
  for(const p of this.duos){
   if(p===this.controlled||p.hitHold||p.recoil)continue;
   const sign=side(p.team);
   const speed=p.team?({'Fácil':3.45,'Normal':4.35,'Difícil':5.1}[this.difficulty]??4.35):5.15;
   // The blocker must land before starting a chase, even after the attack crosses.
   if(airborne(p)&&p.actionPose==='block')continue;
   if(receiving&&p.team===0){
    // The pass targets the partner's position at contact. Open a lane before it.
    const lane=Math.abs(user.z)>2.4?-Math.sign(user.z):p.z>=user.z?1:-1;
    const clear=Math.abs(user.x+2.4)<1.8||dist(p,user)<1.55;
    move(p,{x:-2.4,z:clear?user.z+lane*2:user.z*.32},dt,speed);
   }else if(p===coverage?.blocker){
    const net=coverage.net;
    move(p,net,dt,speed);
    if(n===3&&target.time<.34&&Math.abs(p.x)<1.13&&Math.abs(p.z-net.z)<.85&&!airborne(p)){
     this.jump(p);
     if(p.attackJump){p.actionPose='block';p.actionTime=1.1}
    }
   }else if(p===coverage?.defender){
    const aim=read?.target;
    const depth=aim?clamp(aim.x,4.2,8.6):6.3;
    move(p,{x:sign*depth,z:aim?.z??-coverage.net.z*.35},dt,speed*(aim ? .68 : 1));
   }else if(p===chosen){
    move(p,target,dt,speed);
    if(n===3&&this.drill!=='set'&&target.time<.52&&dist(p,target)<1.85&&!p.y&&!p.vy)this.jump(p);
   }else if(p.team===team&&n===2){
    move(p,{x:sign*3.6,z:p.z},dt,speed);
   }else{
    move(p,{x:sign*(p.index?6:4.1),z:(p.index?1:-1)*2.25},dt,speed);
   }
  }
  if(['set','second'].includes(this.drill)&&team===0&&n===3){
   if(b.vy<0&&b.y<=2.25)this.point(0,this.drill==='set'?'Levantamento feito!':'Passe salvo · salte mais cedo');
   return;
  }
  if(!chosen||chosen===this.controlled||this.hitLock>0||b.vy>=0||dist(chosen,b)>.98||b.y<.38)return;
  if(n===1&&team===0&&!airborne(this.controlled)&&dist(this.controlled,b)<.85)return;
  if(n<3){
   if(b.y<=(n===2?2.12:1.86)){
    if(n===2&&this.flight?.emergency)this.safetyReturn(chosen);
    else this.contact(chosen,target,.45,true,null,2);
   }
  }else if(b.y<=3.6&&this.canReachBall(chosen)){
   const aim=this.plannedAim??{x:-side(team)*(6.2+Math.random()*2.25),z:Math.random()*8.4-4.2};
   const strong=chosen.y>1.4&&b.y>3.25;
   this.contact(chosen,aim,strong&&Math.random()<.34?1:.7,true,null,strong?0:2);
  }
 }
}
