import {DIVE_DISTANCE,diveAssist,BEACH_LENGTH,BEACH_WIDTH,BALL_RADIUS,BALL_GRAVITY,clamp,clampPlayerX,dist,floorContactTime,launch,minimumLandingDepth,shotDuration,shotGravity,stepBall,JUMP_HEIGHT_SCALE,MAX_SPIKE_SPEED,PLAYER_JUMP_SPEED as playerJumpSpeed,PLAYER_JUMP_GRAVITY as jumpGravity} from './physics.js';
import {Rules} from './rules.js';
import {makePlayers,updateAI,chooseAIAttackTarget} from './ai.js';
import {attackOption,isFront,legalReception,officialZone,orient,receptionFormation,rotations,serverIndex,servingFormation,settingZone} from './tactics.js';
import {selectSetPlay} from './tactical-play.js';
import {assignAthletes,athleteById,drawRivalRoster} from './roster.js';
import {matchTeams} from './teams.js';
import {jumpLandingProgress} from './jump-animation.js';

const groundHeight=BALL_RADIUS;
const powerWindowHalf=.23;
const desktopSpeed=5.2;
const runUpDuration=.15;
const attackHitStopDuration=.4;
const serveHitStopDuration=.5;
const chargeTime={jump:.60,attack:.48};
const specialSpikeSpeed=MAX_SPIKE_SPEED*1.70;
const netHeight=2.55;
const spikeNetClearance=netHeight+.02;
const serveNetClearance=2.83;
const serveAimArc=10;
const recoilDistance=4.4;
const recoilFlight=.6;
const recoilDuration=recoilFlight+1;
const diveSlide=.34;
const diveDuration=.59;
const spinByTouch={serve:2.5,attack:3.8,block:2.8,set:1.6,pass:1.7};

function opponentAim(target,direction,{distance,height,netHeight,arc,width,depth}){
 const minimum=clamp(minimumLandingDepth({distance,height,landingHeight:groundHeight,netHeight,arc}),.5,depth);
 return {x:direction*clamp(direction*target.x,minimum,depth),z:clamp(target.z,-width,width)};
}

function spikeLandingDepth(ball,direction){
 return minimumLandingDepth({distance:-direction*ball.x,height:ball.y,
  landingHeight:groundHeight,netHeight:spikeNetClearance});
}

export class Game{
 constructor(options,notify){this.options=options;this.beach=!!options.beach;this.halfLength=this.beach?BEACH_LENGTH/2:9;this.halfWidth=this.beach?BEACH_WIDTH/2:4.5;this.notify=notify;this.rules=new Rules(options.quick);this.players=makePlayers();
  this.teams=matchTeams(options.rivalTeam);
  this.rivalRoster=drawRivalRoster();
  this.liberoAthletes=[assignAthletes(this.players,options.athlete),this.rivalRoster.libero];
  for(const player of this.players){
   if(player.team===1)player.baseAthleteId=this.rivalRoster.lineup[player.index];
  }
  this.controlled=options.role==='Líbero'?this.players[4]:this.players.find(p=>p.team===0&&p.athleteId===options.athlete)||this.players.find(p=>p.team===0&&p.role===options.role)||this.players[2];this.liberoOff=false;this.ball={x:0,y:1,z:0,vx:0,vy:0,vz:0,live:false};this.aim={x:5,z:0};this.keys={};this.touchMove={x:0,y:0};this.touchAiming=false;this.difficulty=options.difficulty;this.paused=false;this.timer=1.5;this.message='Prepare-se para o saque';this.lastHit='';this.hitLock=0;this.clock=0;this.recentSetTargets=[[],[]];this.debugTactics=false;this.serve();}
 applyLibero(){
  const players=this.players;
  this.liberoOff=false;
  for(const p of players){p.role=p.baseRole;p.athleteId=p.baseAthleteId;}
  for(const team of [0,1]){
   const rotation=this.rules.rotation[team];
   const back=players.find(p=>p.team===team&&p.baseRole==='Central'&&!isFront(p,rotation));
   const serving=this.rules.server===team&&back.index===serverIndex(rotation);
   if(!serving){
    back.role='Líbero';back.athleteId=this.liberoAthletes[team];
   }
   if(team===0&&this.options.role==='Líbero'){
    this.controlled=back;this.liberoOff=serving;
   }
  }
 }
 serve(){
  this.cancelCharges();
  this.botServe=null;
  this.netImpact=null;
  this.setTarget=null;this.serveFlight=false;this.flight=null;this.firstAttackTeam=null;
  this.serveToss=false;
  this.groundBounce=null;
  this.touchAiming=false;
  this.rallyEnded=false;this.liberoOverhand=false;this.prediction=[];
  this.teamTactics=[{phase:'Pré-saque',entryIndex:0},{phase:'Pré-saque',entryIndex:0}];
  this.applyLibero();
  const team=this.rules.server;
  for(const player of this.players){
   const rotation=this.rules.rotation[player.team], serving=player.team===team;
   const position=serving?servingFormation(player,rotation):receptionFormation(player,rotation);
   const server=serving&&player.index===serverIndex(rotation);
   Object.assign(player,position,{y:0,vy:0,navX:undefined,navZ:undefined,moveVX:0,moveVZ:0,
    moving:false,attackJump:false,jumpProgress:null,runUp:0,runningTakeoff:false,action:'idle',actionTime:0,cool:0,jumpRecovery:0,hitHold:null,recoil:null,dive:null,
    facing:player.team?Math.PI:0,spriteBack:player.team===0,spriteMirror:false,officialZone:officialZone(player,rotation),
    frontRow:isFront(player,rotation),phase:'Pré-saque',tacticalTarget:{...position},moveTarget:{...position},
    contactPriority:server?1:0,responsibility:server?'Sacar':serving?'Formação de saque':'Formação de recepção'});
  }
  const server=this.players[team*6+serverIndex(this.rules.rotation[team])];
  server.action='serve-ready';
  Object.assign(this.ball,{x:server.x,z:server.z,y:1.8,vx:0,vy:0,vz:0,live:false,comet:false,pendingFault:null,
   targetTeam:1-team,angle:0,spin:0,spinDirection:1,impact:null});
  this.awaitUserServe=server===this.controlled&&!this.liberoOff;
  this.timer=1.5;
  this.message=this.awaitUserServe?'Seu saque · bata parado ou lance a bola':team===0?'Seu time vai sacar':'Saque adversário';
 }
 trackFlight(kind,p,target){
  const b=this.ball;
  this.finishComet(b.x,b.y,b.z);
  b.spinDirection*=-1;
  b.spin=b.spinDirection*(spinByTouch[kind]??1.4);
  this.flight={kind,team:p.team,playerId:p.id,started:this.clock,origin:{x:b.x,y:b.y,z:b.z},target:{...target}};
 }
 finishComet(x,y,z,time=this.clock){
  if(this.flight?.comet&&!this.flight.end)this.flight.end={x,y,z,time};
 }
 markBallImpact(x,y,z,strength,ground=false,time=this.clock){
  const f=this.flight;
  const stretch=!ground&&time===f?.started&&['attack','serve'].includes(f.kind);
  this.ball.impact={x,y,z,strength,ground,time,stretch};
 }
 debugSetup(rotation,server){
  this.rules.rotation=[rotation,rotation];this.rules.server=server;
  this.rules.side=-1;this.rules.touches=0;this.rules.last=null;this.rules.lastTouchTeam=null;
  this.rules.over=false;this.touchAiming=false;this.lastHit='';this.serve();this.timer=3;
 }
 debugAttack(zone){
  this.debugSetup(this.rules.rotation[0],1);
  const rotation=this.rules.rotation[1], z=zone===4?3.18:zone===2?-3.18:0;
  const attacker=this.players.slice(6).filter(p=>p.frontRow&&p.role!=='Levantador').sort((a,b)=>
   Math.abs((attackOption(a,rotation,false)?.spot.z??0)-z)-Math.abs((attackOption(b,rotation,false)?.spot.z??0)-z))[0];
  const setter=this.players[6];const duration=zone===3?1.02:1.52;
  Object.assign(attacker,{x:2.1,z,navX:undefined,navZ:undefined});
  Object.assign(this.ball,{...settingZone(1),y:2.15,live:true,comet:false,targetTeam:1});
  Object.assign(this.rules,{side:1,touches:2,last:setter.id,lastTouchTeam:1});
  const target={x:1.82,z,y:2.37};
  this.hitLock=.2;
  this.setTarget={team:1,playerId:attacker.id,x:target.x,z,tempo:zone===3?'Rápida de meio':'Bola alta',time:this.clock+duration};
  this.trackFlight('set',setter,target);
  launch(this.ball,target,duration);
  this.message='Simulação · ataque adversário P'+zone;
 }
 planServeShot(target,power,{jumping=false,strong=false,special=false,limitAim=false}={},origin=this.ball){
  const direction=this.rules.server?-1:1;
  if(limitAim)target=opponentAim(target,direction,{
   distance:Math.max(-origin.x*direction,-this.controlled.x*direction),height:origin.y,
   netHeight:serveNetClearance,arc:serveAimArc,width:this.halfWidth,depth:this.halfLength,
  });
  if(this.beach)target=this.boundAim(target);
  const x=this.rules.server?Math.min(-.5,target.x):Math.max(.5,target.x);
  const destination={x,z:target.z,y:limitAim||this.beach?groundHeight:.35};
  const gravity=special?36:strong?26:jumping?16:9.8;
  let duration=strong?Math.hypot(x-origin.x,target.z-origin.z)/(MAX_SPIKE_SPEED*(special?2.05:1.55)):
   jumping?1.2-.55*power:1.55-.32*power;
  const fraction=-origin.x/(x-origin.x);
  const baseline=origin.y+(destination.y-origin.y)*fraction;
  const clearance=(serveNetClearance-baseline)/(.5*gravity*fraction*(1-fraction));
  if(clearance>0)duration=Math.max(duration,Math.sqrt(clearance));
  return {origin,destination,duration:clamp(duration,.35,2.3),gravity};
 }
 inPowerWindow(player=this.controlled){
  return Boolean(player?.attackJump&&player.y>.2&&Math.abs(player.vy)<=jumpGravity*powerWindowHalf);
 }
 get chargeEnabled(){return !!this.options.desktopCharge}
 cancelCharges(){
  this.charging??={};
  this.charging.jump=this.charging.attack=null;
 }
 beginCharge(kind){
  const p=this.controlled;
  if(!this.chargeEnabled||this.liberoOff||this.paused||this.rules.over||this.rallyEnded||p.dive||p.hitHold||p.recoil)return;
  if(!this.ball.live&&!(this.awaitUserServe&&kind==='attack'))return;
  if(kind==='jump'&&this.canDive(p))return this.special();
  if(kind==='jump'&&(p.y>0||p.vy!==0))return;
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
   if(kind==='attack'){
    const hit=this.userTouch();
    if(!hit&&!p.y&&this.ball.live&&!this.canDive(p)){
     p.actionPose='swing';
     p.actionTime=.55;
    }
    return hit;
   }
   if(p.y>0||p.vy!==0||p.cool>0)return;
   this.jump(p);
   if(p.attackJump){
    const height=.82+2.93*this.charge('jump');
    p.vy=p.takeoffSpeed=Math.sqrt(2*jumpGravity*height);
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
  if(this.chargeEnabled){
   const charge=this.charge('attack');
   return {jumping:this.controlled.y>.1,strong:charge>=.5,special:charge===1};
  }
  const p=this.controlled;
  const strong=this.inPowerWindow(p);
  const special=this.serveToss&&strong&&Math.hypot(p.x-p.takeoffX,p.z-p.takeoffZ)>=.45;
  return {jumping:p.y>.1,strong,special};
 }
 touchStyle(){
  const p=this.controlled;
  if(this.chargeEnabled&&(this.awaitUserServe||p.y>.2&&!this.canDive(p))){
   const charge=this.charge('attack');
   return {power:charge>=.5?1:.5+charge*.4,button:0};
  }
  if(p.dive||p.role==='Líbero'||p.y<=.2)return {power:.25,button:2};
  return {power:this.inPowerWindow(p)?1:.65,button:0};
 }
 swing(){
  const p=this.controlled;
  if(!this.paused&&!this.rules.over&&!p.hitHold&&!p.recoil&&!p.dive&&
    (p.y>.01||p.vy>0)&&!(p.actionPose==='attack'&&p.actionTime>.3)){
   p.actionPose='swing';p.actionTime=.55;
  }
 }
 userTouch(){
  if(this.paused||this.rules.over||this.liberoOff||this.controlled.hitHold||this.controlled.dive)return false;
  this.swing();
  const {power,button}=this.touchStyle();
  if(this.awaitUserServe)return this.userServe(this.aim,power);
  if(!this.ball.live)return false;
  return this.contact(this.controlled,this.aim,power,false,null,button);
 }
 playerName(player){return player.team===0?athleteById(player.athleteId)?.name:undefined}
 userServe(target,power){
  if(!this.awaitUserServe||this.paused||this.rules.over||this.controlled.hitHold)return false;
  if(this.serveToss&&!this.canReachServeBall()){
   this.message='Aproxime-se da bola e bata ao alcançá-la';
   return false;
  }
  this.doServe({target,power:clamp(power,.12,1),...this.serveStyle()});
  return true;
 }
 servingPlayer(){
  const team=this.rules.server;
  return this.players[team*6+serverIndex(this.rules.rotation[team])];
 }
 serveFault(server,team){
  const receiving=1-team;
  if(!legalReception(this.players,receiving,this.rules.rotation[receiving])){
   return {winner:team,reason:'Falta de posição na recepção'};
  }
  const onCourt=this.players.slice(team*6,team*6+6).every(p=>
   p===server||(Math.abs(p.x)<=9.05&&Math.abs(p.z)<=4.55));
  return onCourt?null:{winner:receiving,reason:'Jogador fora da quadra no saque'};
 }
 doServe(manual=null,botTarget=null){
  const team=this.rules.server,receiving=1-team,server=this.servingPlayer(),b=this.ball;
  const tossed=Boolean(manual&&this.serveToss);
  this.botServe=null;
  b.live=true;
  const takeoff=manual?.jumping?{x:server.takeoffX,z:server.takeoffZ}:server;
  const steppedOutside=tossed&&(Math.abs(takeoff.x)<=this.halfLength||Math.abs(takeoff.z)>this.halfWidth);
  const fault=steppedOutside?{winner:receiving,reason:'Pise atrás da linha e dentro da zona de saque'}:this.serveFault(server,team);
  if(fault){this.point(fault.winner,fault.reason);return;}
  if(!tossed)Object.assign(b,{x:server.x,z:server.z,y:1.8+server.y});
  Object.assign(b,{pendingFault:null,comet:manual?.strong??false,targetTeam:receiving});
  server.action='serve';server.actionPose='serve';server.actionTime=.55;
  this.awaitUserServe=false;this.serveToss=false;this.serveFlight=true;this.firstAttackTeam=receiving;this.hitLock=.25;
  Object.assign(this.rules,{side:team,touches:1,last:server.id,lastTouchTeam:team});
  let shot;
  if(manual)shot=this.planServeShot(manual.target,manual.power,{...manual,limitAim:true});
  else{
   const target=botTarget??orient(team,5.8+Math.random()*2.05,(Math.random()-.5)*7.15);
   shot=this.planServeShot(target,server.y>0 ? .65 : .38,{jumping:server.y>0});
  }
  this.trackFlight('serve',server,shot.destination);
  this.flight.special=manual?.special??false;
  this.flight.comet=b.comet;
  this.flight.gravity=shot.gravity;
  launch(b,shot.destination,shot.duration,shot.gravity);
  this.markBallImpact(b.vx,b.vy,b.vz,manual?.special ? .27 : manual?.strong ? .22 : .13);
  this.message=manual?(manual.special?'Saque especial azul':manual.strong?'Saque viagem potente':manual.jumping?'Saque viagem':'Saque parado'):'Rally em andamento';
  const impact={x:b.x,y:b.y,z:b.z};
  if(manual?.special)server.hitHold={remaining:serveHitStopDuration,flight:this.flight};
  if(b.comet)this.notify('impact',this.flight.special?{...impact,special:true}:impact);
  this.notify('serve');
 }
 tossServe(){
  const p=this.controlled,b=this.ball;
  this.serveToss=true;
  Object.assign(b,{x:p.x,y:1.8,z:p.z,vx:p.team?-1.8:1.8,vy:8.9,vz:0,gravity:9.8,live:true,impact:null});
  Object.assign(p,{action:'Lançamento',actionPose:'set',actionTime:.35});
  this.message='Bola lançada · corra, salte e bata';
  this.notify('pass');
 }
 boundAim(point){
  return {x:clamp(point.x,-this.halfLength,this.halfLength),z:clamp(point.z,-this.halfWidth,this.halfWidth)};
 }
 aimValid(aim=this.aim){return Math.abs(aim.x)<=this.halfLength&&Math.abs(aim.z)<=this.halfWidth}
 nextTouchNumber(){
  return this.rules.side===this.controlled.team?this.rules.touches+1:1;
 }
 canReachServeBall(){
  const p=this.controlled,b=this.ball;
  return dist(p,b)<=1.15&&b.y>=.65&&b.y<=p.y+2.45;
 }
 isBlockedHitter(p){
  return this.flight?.kind==='block'&&this.flight.cover?.playerId===p.id;
 }
 canReachBall(p){
  if(this.isBlockedHitter(p))return false;
  const b=this.ball;
  if(!b.live||(p.team?b.x<-.05:b.x>.05))return false;
  if(p.dive){
   const {elapsed,saved,dx,dz}=p.dive;
   if(saved||elapsed<.025||elapsed>.53||b.y<groundHeight||b.y>1.62)return false;
   // Capsule from the torso to the extended hands, aligned with the dive.
   const x=b.x-p.x,z=b.z-p.z;
   const reach=clamp(x*dx+z*dz,0,1.02);
   return Math.hypot(x-dx*reach,z-dz*reach)<=1.28;
  }
  return dist(p,b)<=1.15&&b.y>=.25&&b.y<=3.35+p.y;
 }
 aimedShot(includeOtherTouches=false){
  const p=this.controlled,{power,button}=this.touchStyle();
  if(this.awaitUserServe){
   const origin=this.serveToss&&this.canReachServeBall()?this.ball:{x:p.x,y:1.8+p.y,z:p.z};
   return this.planServeShot(this.aim,power,{...this.serveStyle(),limitAim:true},origin);
  }
  const touches=this.nextTouchNumber();
  const target=this.beach&&this.chargeEnabled&&button===0?this.spikeTarget(p,this.aim):this.aim;
  const aimingSpike=button!==2&&(target.x*(p.team?-1:1)>0||touches===3);
  if(!aimingSpike&&!includeOtherTouches)return null;
  const origin=aimingSpike&&!this.canReachBall(p)?{x:p.x,y:2.35+p.y,z:p.z}:this.ball;
  return {...this.planShot(p,target,power,touches,button,origin),origin};
 }
 displayAim(){
  return this.aimedShot()?.destination??this.aim;
 }
 contact(p,target,power,_forced=false,intendedId=null,button=0,setPlan=null){
  const b=this.ball;
  if(this.hitLock>0||p.hitHold||p.recoil||this.isBlockedHitter(p))return false;
  if(!this.canReachBall(p)){
   if(p===this.controlled)this.message='Aproxime-se da bola para tocar';
   return false;
  }
  const assistedByLibero=this.rules.side===p.team&&this.liberoOverhand;
  const fault=this.rules.contact(p.team,p.id);
  if(fault){this.point(1-p.team,fault);return false;}
  const shot=this.planShot(p,target,power,this.rules.touches,button);
  const {other,attack,kind,destination,blockedAngle,special}=shot;
  const rotation=this.rules.rotation[p.team];
  this.setTarget=null;
  if(kind==='Levantamento'){
   const receiver=this.selectSetRecipient(p,target,intendedId);
   if(setPlan&&receiver){
    destination.y=setPlan.height;
    shot.duration=setPlan.time;
   }
   if(receiver&&setPlan){
    const history=this.recentSetTargets[p.team];
    history.push(receiver.id);
    if(history.length>6)history.shift();
   }
   if(receiver)this.setTarget={team:p.team,playerId:receiver.id,x:destination.x,z:destination.z,
    tempo:setPlan?.kind,back:!this.beach&&!isFront(receiver,rotation),time:this.clock+shot.duration};
  }
  const frontZone=Math.abs(p.y>.01?(p.takeoffX??p.x):p.x)<3;
  const aboveNet=b.y>2.81;
  const reason=p.role==='Líbero'?'Ataque irregular do líbero':
   !isFront(p,rotation)&&frontZone?'Ataque irregular do fundo':
   assistedByLibero?'Ataque após levantamento de toque do líbero na zona de frente':null;
  b.pendingFault=!this.beach&&other&&aboveNet&&reason?{team:p.team,reason}:null;
  this.liberoOverhand=!other&&kind==='Levantamento'&&p.role==='Líbero'&&frontZone&&b.y>=1.72&&!setPlan?.forearm;
  this.startBlueRecoil(p);
  const emergency=kind==='Recepção'&&!!p.recoil;
  if(emergency&&p!==this.controlled){
   const safe=Math.random()<.5;
   shot.duration=safe?1.85:1.04;
   if(!safe)destination.z=Math.sign(b.z||1)*(this.halfWidth+2.2);
  }
  b.comet=attack&&power>=1;
  this.trackFlight(blockedAngle?'net':setPlan?.kind==='Bola de segurança'?'free':kind==='Largada'?'tip':attack?'attack':other?'free':
   kind==='Levantamento'?'set':'pass',p,destination);
  if(emergency)this.flight.emergency=true;
  const chargedImpact={x:b.x,y:b.y,z:b.z};
  this.flight.special=special;
  this.flight.comet=b.comet;
  this.flight.gravity=shot.gravity;
  launch(b,destination,shot.duration,shot.gravity);
  this.markBallImpact(b.vx,b.vy,b.vz,special ? .28 : b.comet ? .24 : attack ? .18 : .11);
  this.serveFlight=false;
  if(other){
   this.teamTactics[p.team].entryIndex=0;
   if(!blockedAngle&&this.firstAttackTeam===p.team)this.firstAttackTeam=null;
  }
  if(b.comet)p.hitHold={remaining:attackHitStopDuration,flight:this.flight};
  if(b.comet)this.notify('impact',special?{...chargedImpact,special:true}:chargedImpact);
  b.targetTeam=other?1-p.team:p.team;
  this.hitLock=.2;p.cool=.45;p.action=kind;
  p.actionPose=other?(attack?'attack':'pass'):(this.rules.touches===1||p.role==='Líbero'&&!this.liberoOverhand?'pass':'set');
  p.actionTime=.55;p.anim+=.5;
  const recipient=this.setTarget&&this.players.find(a=>a.id===this.setTarget.playerId);
  const label=setPlan?.kind??kind;
  this.message=recipient?(recipient===this.controlled&&!this.liberoOff?'Levantamento para você':
   'Levantamento para '+(this.playerName(recipient)||recipient.role+' #'+(recipient.index+1))) :
   label+' · '+this.rules.touches+'º toque';
  this.lastHit=kind;
  this.notify(other?'hit':'pass');return true;
 }
 selectSetRecipient(p,target,intendedId=null){
  const rotation=this.rules.rotation[p.team], first=this.firstAttackTeam===p.team;
  const options=this.players.filter(a=>a.team===p.team&&a.id!==p.id)
   .flatMap(player=>{
    const option=attackOption(player,rotation,first);
    return option?[{player,option}]:[];
   });
  return (options.find(a=>a.player.id===intendedId)||
   options.sort((a,b)=>dist(a.option.spot,target)-dist(b.option.spot,target))[0])?.player??null;
 }
 planShot(p,target,power,touches,button=0,ball=this.ball){
  const direction=p.team?-1:1;
  let other=target.x*direction>0;
  if(touches===3&&!other){target={x:direction*5,z:target.z};other=true;}
  if(this.beach)target=this.boundAim(target);
  const jumping=p.y>.2;
  const tip=other&&button===2;
  const blockedAngle=other&&!tip&&!jumping&&Math.abs(target.x)<3;
  const attack=other&&!tip&&!blockedAngle&&(ball.y>2.35||jumping&&p===this.controlled);
  const shotKind=other?(attack?'attack':'free'):(touches===1?'pass':'set');
  const kind=blockedAngle?'Ataque sem ângulo':tip?'Largada':attack?'Ataque':
   other?'Bola enviada':touches===1?'Recepção':'Levantamento';
  const destination={x:target.x,z:target.z,y:other?.3:shotKind==='set'?2.35:1.46};
  if(attack){
   const minimum=clamp(spikeLandingDepth(ball,direction),.5,this.halfLength);
   const depth=direction*target.x;
   destination.x=direction*(p===this.controlled?clamp(depth,minimum,this.halfLength):Math.max(depth,minimum));
   if(p===this.controlled)destination.z=clamp(target.z,-this.halfWidth,this.halfWidth);
   destination.y=groundHeight;
  }
  const jumpingAttackFault=p.role==='Líbero'||
   (!isFront(p,this.rules.rotation[p.team])&&Math.abs(p.takeoffX??p.x)<3)||
   (this.rules.side===p.team&&this.liberoOverhand);
  const controlledSpecial=p===this.controlled&&(this.chargeEnabled?
   this.charge('attack')===1:this.inPowerWindow(p)&&p.runningTakeoff);
  const rivalSpecial=p!==this.controlled&&p.team===1&&p.y>1.25*JUMP_HEIGHT_SCALE&&Math.abs(p.vy)<jumpGravity*powerWindowHalf;
  const special=attack&&power>=1&&(controlledSpecial||rivalSpecial)&&(this.beach||!(ball.y>2.81&&jumpingAttackFault));
  const gravity=shotGravity(shotKind);
  if(blockedAngle){
   const fraction=-ball.x/(destination.x-ball.x);
   Object.assign(destination,{x:direction*.15,y:1.45,z:ball.z+(destination.z-ball.z)*fraction});
  }
  let duration=blockedAngle?.38:special?Math.hypot(destination.x-ball.x,destination.y-ball.y,destination.z-ball.z)/specialSpikeSpeed:
   shotDuration(ball,destination,shotKind,power)/(attack&&power>=1?1.15:1);
  if(shotKind==='pass')duration=Math.max(1.42,duration+.28);
  return {other,attack,kind,destination,duration,gravity,blockedAngle,special};
 }
 previewShot(){
  if(!this.touchAiming||(!this.awaitUserServe&&!this.ball.live))return null;
  const shot=this.aimedShot(true);
  const {origin,destination}=shot;
  if(!shot.attack||origin.x*destination.x>=0)return shot;
  const fraction=-origin.x/(destination.x-origin.x);
  const y=origin.y+(destination.y-origin.y)*fraction;
  const z=origin.z+(destination.z-origin.z)*fraction;
  if(y<netHeight||Math.abs(z)>=this.halfWidth)shot.previewEnd={x:0,y,z};
  return shot;
 }
 safetyReturn(p){
  // Send a high, central free ball without requiring a jump or a third hit.
  return this.contact(p,orient(p.team,5.6,0),.28,true,null,2,{kind:'Bola de segurança'});
 }
 aiHit(p){
  const {rules,ball}=this, team=p.team, n=rules.side===team?rules.touches:0;
  if(n===0){
   const setter=this.players[team*6], ideal=settingZone(team);
   const stretched=dist(p,ball);
   const floorSave=ball.y<1&&stretched>.75;
   const tempo=Math.hypot(ball.vx,ball.vz);
   const drift=clamp((stretched-.38)*1.5+Math.max(0,tempo-11)*.11+(floorSave?1.55:0),0,3.2);
   const target=setter===this.controlled&&!this.liberoOff&&dist(setter,ideal)>3.7?
    {x:ideal.x*.67+setter.x*.33,z:ideal.z*.67+setter.z*.33}:
    {x:ideal.x+(team?drift:-drift),z:ideal.z*(.92-.11*drift)+ball.z*(.08+.11*drift)};
   return this.contact(p,target,.45,true);
  }
  if(n===1){
   if(this.flight?.emergency)return this.safetyReturn(p);
   const play=selectSetPlay(this,p);
   if(play.tip)return this.contact(p,play.tip,.35,true,null,2,play);
   if(play.safe)return this.contact(p,play.safe,.25,true,null,2,play);
   if(p.role==='Líbero'&&Math.abs(p.x)<3&&ball.y>=1.72){
    const target={...play.spot,x:play.back?play.spot.x:play.spot.x+(team?.75:-.75)};
    return this.contact(p,target,.35,true,play.player.id,0,{...play,height:1.5,time:1.6,forearm:true});
   }
   return this.contact(p,play.spot,.5,true,play.player.id,0,play);
  }
  const target=this.aiAttackAim(team);
  const strongChance=this.difficulty==='Muito difícil'?.43:this.difficulty==='Fácil'?.09:this.difficulty==='Difícil'?.32:.24;
  const power=Math.random()<strongChance?1:.68+Math.random()*.27;
  if(spikeLandingDepth(ball,team?-1:1)>9||p.role==='Líbero'||!isFront(p,rules.rotation[team])&&
     Math.abs(p.y>.01?(p.takeoffX??p.x):p.x)<3&&ball.y>2.81){
   const safe={kind:'Bola de segurança'};
   return this.contact(p,{...target,x:team?-6.6:6.6},.24,true,null,2,safe);
  }
  const short=orient(team,2.15,clamp(ball.z*.6,-2.9,2.9)*(team?-1:1));
  const unguarded=this.players.every(a=>a.team===team||dist(a,short)>2.35);
  if(unguarded&&power<1&&Math.random()<.12)return this.contact(p,short,.33,true,null,2);
  return this.contact(p,target,power,true);
 }
 aiAttackAim(team){
  const target=chooseAIAttackTarget(team,this.difficulty);
  if(Math.abs(target.z)>4.5||Math.abs(target.x)<6||this.difficulty==='Fácil')return target;
  const defense=this.players.slice((1-team)*6,(1-team)*6+6);
  const openSpace=q=>Math.min(...defense.map(p=>dist(q,p)));
  const choices=[target,...[.36,-.36].map(offset=>({x:target.x,z:clamp(target.z+offset*4.4,-3.95,3.95)}))];
  return choices.reduce((best,q)=>openSpace(q)>openSpace(best)+.24?q:best);
 }
 tryBlock(attackingTeam,crossY,crossZ,crossTime=this.clock){
  const attack=this.flight;
  if(this.hitLock>=.5||!['attack','tip'].includes(attack?.kind)||crossY<2.57)return false;
  const team=1-attackingTeam;
  const gap=p=>Math.abs(p.z+(p.blockShift??0)-crossZ);
  const blockers=this.players.slice(team*6,team*6+6).filter(p=>
   !p.inactive&&!p.hitHold&&!p.recoil&&(this.beach||isFront(p,this.rules.rotation[team]))&&p.role!=='Líbero'&&p.y>.17&&
   (p.actionPose==='block'||p===this.controlled&&(!this.beach||p.blockShift!=null||
    p.actionPose==='swing'&&p.actionTime>.3))&&Math.abs(p.x)<(p.blockShift!=null?1.58:1.13)&&
   gap(p)<.68&&crossY<2.47+p.y);
  if(!blockers.length)return false;
  const defender=blockers.reduce((a,b)=>gap(a)<gap(b)?a:b);
  const direction=attackingTeam?1:-1, b=this.ball;
  const pace=Math.hypot(b.vx,b.vz);
  this.finishComet(0,crossY,crossZ,crossTime);
  this.startBlueRecoil(defender);
  Object.assign(b,{x:direction*.035,y:crossY,z:crossZ,comet:false,pendingFault:null,
   targetTeam:attackingTeam});
  // Return beyond the hitter, even on attacks from the back row.
  const hitter=this.players[attack.playerId]??attack.origin;
  const depth=Math.max(Math.abs(hitter.x)+1.9,clamp(2.75+pace*.12,2.75,4.8));
  const destination={x:direction*Math.min(this.halfLength-.15,depth),y:groundHeight,
   z:clamp(hitter.z+(crossZ-hitter.z)*.3+(defender.blockShift??0)*3,-this.halfWidth+.15,this.halfWidth-.15)};
  this.trackFlight('block',defender,destination);
  this.flight.cover=attack;
  // Give a high jumper room to descend while the rebound clears the front row.
  const lift=clamp(((hitter.y??0)-.5)*.135,0,.24);
  launch(b,destination,clamp(.68+depth*.026,.76,.97)+lift);
  this.markBallImpact(b.vx,b.vy,b.vz,.19);
  this.rules.block(team);this.liberoOverhand=false;this.setTarget=null;
  this.hitLock=.12;defender.actionPose='block';defender.actionTime=.5;
  this.message='Bloqueio · bola em jogo';this.notify('block');
  return true;
 }
 startBlueRecoil(player){
  const flight=this.flight;
  if(!flight?.special||flight.team===player.team||!['attack','serve'].includes(flight.kind))return;
  const {vx,vz}=this.ball;
  const speed=Math.hypot(vx,vz);
  if(!speed)return;
  const dx=vx/speed,dz=vz/speed;
  const edgeX=clampPlayerX(dx>0?Infinity:-Infinity,player.team,this.halfLength,this.runoff);
  const edgeZ=dz>0?5.6:-5.6;
  const distance=Math.max(0,Math.min(recoilDistance,dx?(edgeX-player.x)/dx:Infinity,dz?(edgeZ-player.z)/dz:Infinity));
  player.recoil={x:player.x,y:player.y,z:player.z,dx:dx*distance,dz:dz*distance,elapsed:0,progress:0,groundTime:0,facing:Math.atan2(-dz,-dx)};
  Object.assign(player,{vy:0,attackJump:false,jumpProgress:null,runUp:0,runningTakeoff:false,dive:null,
   moving:false,navX:undefined,navZ:undefined,moveVX:0,moveVZ:0});
  if(player===this.controlled)this.touchAiming=false;
 }
 updateRecoil(player,dt){
  const recoil=player.recoil;
  recoil.elapsed+=dt;
  const t=recoil.progress=clamp(recoil.elapsed/recoilFlight,0,1);
  recoil.groundTime=Math.max(0,recoil.elapsed-recoilFlight);
  const travelled=t*(1.3-.3*t);
  player.x=recoil.x+recoil.dx*travelled;
  player.z=recoil.z+recoil.dz*travelled;
  player.y=recoil.y*(1-t)+4.6*t*(1-t);
  if(recoil.elapsed+1e-9>=recoilDuration){
   player.recoil=null;
   player.action='idle';
   player.actionPose=null;
   player.actionTime=0;
  }
 }
 point(team,reason){
  if(!this.ball.live&&!(this.beach&&this.awaitUserServe))return;
  this.finishComet(this.ball.x,this.ball.y,this.ball.z);
  this.cancelCharges();
  this.ball.live=false;this.ball.comet=false;this.awaitUserServe=false;this.serveToss=false;
  if(!this.groundBounce)this.ball.spin=0;
  this.setTarget=null;this.rallyEnded=true;
  this.rules.point(team);
  for(const state of this.teamTactics){
   Object.assign(state,{phase:'Final do ponto',next:null,blockers:[],regions:[],settingGoal:null});
  }
  for(const p of this.players){
   p.phase='Final do ponto';
   p.responsibility='Aguardar o próximo ponto';
   p.contactPriority=0;
   p.moveTarget={x:p.x,z:p.z};
  }
  this.message=(team===0?'Ponto seu':'Ponto adversário')+' · '+reason;
  this.notify('point',{team});this.timer=2.3;
 }
 autoContact(){let p=this.controlled,b=this.ball;if(this.chargeEnabled&&this.charging.attack!==null&&p?.y>.2)return false;if(!p||this.isBlockedHitter(p)||p.hitHold||p.recoil||this.liberoOff||this.touchAiming||!b.live||b.targetTeam!==p.team||b.vy>=0||b.y<.45||b.y>2.65+p.y||dist(p,b)>.78||this.hitLock>0||this.rules.last===p.id)return false;let touches=this.rules.side===p.team?this.rules.touches:0;if(touches>=2)return false;let target={...this.aim},other=p.team===0?target.x>0:target.x<0;if(this.contact(p,target,.45,false,null,other?2:0)){this.message=(other?'Devolução automática':touches===0?'Recepção automática':'Levantamento automático');return true}return false}
 diveForward(roll){
  const p=this.controlled;
  if(!p||this.paused||this.rules.over||this.liberoOff||
     !this.ball.live||this.serveToss||p.inactive||p.hitHold||p.recoil||p.dive||p.y>.03||p.vy!==0)return false;
  const movement=this.movementIntent();
  const dx=movement?.x??Math.cos(p.facing),dz=movement?.z??Math.sin(p.facing);
  p.dive={x:p.x,z:p.z,dx,dz,elapsed:0,progress:0,saved:false,roll:roll??(Math.random()<.5),
   targetX:clampPlayerX(p.x+dx*DIVE_DISTANCE,p.team,this.halfLength,this.runoff),targetZ:clamp(p.z+dz*DIVE_DISTANCE,-5.6,5.6)};
  Object.assign(p,{attackJump:false,jumpProgress:null,runUp:0,runningTakeoff:false,
   facing:Math.atan2(dz,dx),action:p.dive.roll?'Rolamento':'Mergulho',actionPose:'dive',actionTime:.55});
  this.touchAiming=false;
  return true;
 }
 updateDive(player,dt){
  const dive=player.dive;
  // A dive started during the impact pause reaches full extension before release.
  if(this.ballHold&&this.flight.kind==='attack'&&!dive.saved&&dive.elapsed>=.24)return;
  dive.elapsed=Math.min(diveDuration,dive.elapsed+dt);
  dive.progress=dive.elapsed/diveDuration;
  const travel=1-(1-clamp(dive.elapsed/diveSlide,0,1))**2;
  player.x=dive.x+(dive.targetX-dive.x)*travel;
  player.z=dive.z+(dive.targetZ-dive.z)*travel;
  // Blend a marginal save back onto the original path, never retarget the dive.
  if(dive.assist){
   const {x,z,elapsed}=dive.assist;
   const t=clamp((dive.elapsed-elapsed)/Math.min(.22,diveDuration-elapsed),0,1);
   const weight=1-t*t*(3-2*t);
   player.x=clampPlayerX(player.x+x*weight,player.team,this.halfLength,this.runoff);
   player.z=clamp(player.z+z*weight,-5.6,5.6);
  }
  player.y=.21*Math.sin(Math.PI*dive.elapsed/diveDuration);
  player.actionPose='dive';
  player.actionTime=.55*(1-dive.elapsed/diveDuration);
  if(dive.elapsed>=diveDuration){
   Object.assign(player,{dive:null,y:0,action:'idle',actionPose:null,actionTime:0});
  }
 }
 diveContact(p){
  const b=this.ball,dive=p.dive;
  if(this.hitLock>0||b.targetTeam!==p.team||b.vy>0||!this.canReachBall(p))return;
  const touches=this.rules.side===p.team?this.rules.touches:0;
  if(touches>=3||this.rules.side===p.team&&this.rules.last===p.id)return;
  const target=touches===0?settingZone(p.team):touches===2?orient(p.team,5.9,0):orient(p.team,-2.6,-2.4);
  const setPlan=touches===1?{height:2.25,time:1.26,forearm:true}:null;
  if(this.contact(p,target,.38,false,null,touches===2?2:0,setPlan)){
   dive.saved=true;
   p.hitHold={remaining:attackHitStopDuration,flight:this.flight,dive};
   const offset=diveAssist(b.x-p.x,b.z-p.z,dive.dx,dive.dz);
   if(offset){
    const nextX=clampPlayerX(p.x+offset.x,p.team,this.halfLength,this.runoff);
    const nextZ=clamp(p.z+offset.z,-5.6,5.6);
    dive.assist={x:nextX-p.x,z:nextZ-p.z,elapsed:dive.elapsed};
    p.x=nextX;p.z=nextZ;
    if(p.recoil){
     p.recoil.dx+=p.recoil.x-p.x;
     p.recoil.dz+=p.recoil.z-p.z;
     p.recoil.x=p.x;p.recoil.z=p.z;
    }
   }
   dive.contact={x:b.x,y:b.y,z:b.z,elapsed:dive.elapsed};
   if(p.dive){
    p.action=dive.roll?'Rolamento':'Mergulho';
    p.actionPose='dive';
    p.actionTime=.55*(1-dive.elapsed/diveDuration);
   }
   this.message=(dive.roll?'Defesa de rolamento · ':'Defesa de mergulho · ')+this.rules.touches+'º toque';
  }
 }
 special(){
  if(this.liberoOff||this.controlled.hitHold||this.controlled.recoil||this.controlled.dive)return;
  if(this.awaitUserServe&&!this.ball.live&&this.controlled.y===0){this.tossServe();return;}
  this.jump(this.controlled);
 }
 canDive(p){return p.role==='Líbero'}
 jump(p){
  if(p.hitHold||p.recoil||p.dive)return;
  const libero=this.canDive(p);
  if(!this.beach&&!libero&&!isFront(p,this.rules.rotation[p.team])&&Math.abs(p.x)<3){
   this.message='Jogador de fundo: salte atrás da linha de ataque';
   return;
  }
  if(p.y!==0||p.cool>0)return;
  p.takeoffSpeed=playerJumpSpeed;
  p.takeoffX=p.x;
  p.takeoffZ=p.z;
  p.runningTakeoff=p.runUp>=runUpDuration;
  p.runUp=0;
  p.attackJump=!libero;
  p.jumpProgress=libero?null:0;
  p.vy=libero?3.2*JUMP_HEIGHT_SCALE:playerJumpSpeed;
  const holdingServe=this.awaitUserServe&&!this.serveToss;
  p.action=holdingServe?'serve-ready':libero?'Mergulho':'Salto';
  p.actionPose=holdingServe?'serve-ready':libero?'dive':'jump';
  p.actionTime=libero?.5:0;
  p.cool=.35;
  if(p===this.controlled)this.notify('jump');
 }
 get landingAim(){
  const f=this.flight;
  if(!this.ball.live||this.rallyEnded||!f||f.end)return null;
  return f.kind==='attack'?f.target:null;
 }
 get ballHold(){
  const hold=this.players[this.flight?.playerId]?.hitHold;
  return hold&&hold.flight===this.flight?hold:null;
 }
 update(dt){
  if(this.paused)return;
  if(this.chargeEnabled&&(this.controlled.dive||this.controlled.recoil))this.cancelCharges();
  const hold=this.ballHold;
  if(hold&&dt>hold.remaining+1e-9){
   const held=hold.remaining;
   this.update(held);
   this.update(dt-held);
   return;
  }
  this.clock+=dt;
  const ball=this.ball;
  if(hold){
   // Keep flight, compression and spin at the instant of contact.
   this.flight.started+=dt;
   if(ball.impact)ball.impact.time+=dt;
  }else{
   this.hitLock=Math.max(0,this.hitLock-dt);
   const spin=Math.sign(ball.spin)*Math.max(0,Math.abs(ball.spin)-dt*2.8);
   ball.angle+=(ball.spin+spin)*.5*dt;
   ball.spin=spin;
  }
  for(const q of this.players){
   if(q.hitHold){
    q.hitHold.remaining-=dt;
    if(q.hitHold.remaining>1e-9)continue;
    q.hitHold=null;
    continue;
   }
   q.cool=Math.max(0,q.cool-dt);
   q.jumpRecovery=Math.max(0,q.jumpRecovery-dt);
   q.actionTime=Math.max(0,(q.actionTime||0)-dt);
   if(q.recoil)this.updateRecoil(q,dt);
   else if(q.dive)this.updateDive(q,dt);
   else this.updateJump(q,dt);
  }
  const player=this.controlled;
  if(this.serveToss){
   this.moveControlled(dt);
   stepBall(ball,dt);
   if(ball.y<=groundHeight){
    ball.y=groundHeight;
    this.point(1-player.team,'Lançamento sem contato');
   }
   return;
  }
  if(!ball.live){
   this.updateGroundBounce(dt);
   if(this.awaitUserServe){
    if(this.chargeEnabled&&!this.beach)this.faceServe();
    if(this.beach)this.walkToServe(dt);
    else ball.y=1.8+player.y;
    return;
   }
   if(this.training)this.moveControlled(dt);
   this.timer-=dt;
   if(!this.training&&!this.drill&&!this.rallyEnded&&!this.rules.over&&this.timer<=.85)this.prepareBotServe();
   if(this.timer<=0&&!this.rules.over){
    this.resumePlay();
   }
   return;
  }
  this.moveControlled(dt);
  if(player?.dive)this.diveContact(player);
  else this.autoContact();
  this.updateBots(dt);
  if(ball.live&&!hold&&!this.ballHold)this.updateBall(dt);
 }
 prepareBotServe(){
  const server=this.servingPlayer();
  const prep=this.botServe??={jump:server.role!=='Líbero'&&Math.random()<.5};
  if(prep.jump&&this.timer<=.53&&!prep.started){
   this.jump(server);
   prep.started=true;
  }
  server.action=prep.jump?'jump-serve':'standing-serve';
  server.actionPose='windup';
  server.actionTime=Math.max(0,this.timer);
  const t=clamp(1-this.timer/.62,0,1);
  prep.toss=t;
  const rise=prep.jump?playerJumpSpeed**2/(2*jumpGravity):0;
  Object.assign(this.ball,{x:server.x,z:server.z,y:1+t*(.8+rise)+(prep.jump?8:4.6)*t*(1-t)});
 }
 resumePlay(){
  if(this.rallyEnded)this.serve();
  else this.doServe();
 }
 updateBots(dt){updateAI(this,dt)}
 movementIntent(){
  let dx=(this.keys.d?1:0)-(this.keys.a?1:0),dz=(this.keys.s?1:0)-(this.keys.w?1:0);
  const keyboard=Boolean(dx||dz);
  if(!keyboard){dx=this.touchMove.x;dz=this.touchMove.y;}
  const length=Math.hypot(dx,dz);
  if(!length)return null;
  const strength=Math.min(1,length),angle=this.cameraYaw||0;
  return {
   x:(-dz*Math.cos(angle)+dx*Math.sin(angle))/length,
   z:(dz*Math.sin(angle)+dx*Math.cos(angle))/length,
   speed:keyboard?desktopSpeed:(3.4+1.8*strength)*strength*1.1,
  };
 }
 get runoff(){return this.beach?this.halfLength/2:1.4}
 moveControlled(dt){
  const player=this.controlled;
  if(player&&!player.hitHold&&!player.recoil&&!player.dive&&!this.liberoOff){
   const movement=this.movementIntent();
   if(movement){
    const {x:mx,z:mz,speed}=movement;
    const x=clampPlayerX(player.x+mx*speed*dt,player.team,this.halfLength,this.runoff);
    const z=clamp(player.z+mz*speed*dt,-5.6,5.6);
    const moved=Math.hypot(x-player.x,z-player.z);
    player.runUp=player.y===0&&player.vy===0&&moved>=desktopSpeed*.78*dt?player.runUp+dt:0;
    player.x=x;
    player.z=z;
    player.anim+=dt*speed;player.facing=Math.atan2(mz,mx);player.action='run';
   }else{player.runUp=0;player.action='idle';}
  }
 }
 updateJump(player,dt){
  const before=player.vy;
  player.vy-=jumpGravity*dt;
  const speed=player.attackJump?(before+player.vy)*.5:player.vy;
  player.y=Math.max(0,player.y+speed*dt);
  if(player.attackJump){
   const speed=player.takeoffSpeed??playerJumpSpeed;
   player.jumpProgress=clamp((speed-player.vy)/(2*speed),0,1);
  }
  if(player.y===0&&player.vy<0){
   player.vy=0;
   if(player.attackJump)player.jumpProgress=1;
   else if(player.jumpProgress!=null){
    const progress=player.jumpProgress+dt*jumpGravity/(2*playerJumpSpeed);
    player.jumpProgress=progress>=1+jumpLandingProgress?null:progress;
   }
   player.attackJump=false;
  }
 }
 updateGroundBounce(dt){
  const bounce=this.groundBounce;
  if(!bounce)return;
  const {x,y,z,vx,vy,vz,gravity}=bounce;
  stepBall(bounce,dt);
  const ball=this.ball;
  if(bounce.y>groundHeight){
   Object.assign(ball,{x:bounce.x,y:bounce.y,z:bounce.z});
   return;
  }
  const contact=clamp(floorContactTime(y-groundHeight,vy,gravity),0,dt);
  Object.assign(bounce,{x:x+vx*contact,y:groundHeight,z:z+vz*contact});
  Object.assign(ball,{x:bounce.x,y:bounce.y,z:bounce.z});
  this.markBallImpact(0,1,0,clamp(Math.abs(vy-gravity*contact)*.035,.06,.18),true,this.clock-dt+contact);
  bounce.remaining--;
  if(!bounce.remaining){
   this.groundBounce=null;
   ball.spin=0;
   return;
  }
  bounce.vy=Math.max(.42,-(vy-gravity*contact)*.56);
  bounce.vx*=.62;bounce.vz*=.62;
 }
 updateBall(dt){
  const b=this.ball,{x:oldX,y:oldY,z:oldZ,vx,vy,vz}=b,gravity=b.gravity??BALL_GRAVITY;
  stepBall(b,dt);
  const floor=b.y<=groundHeight?clamp(floorContactTime(oldY-groundHeight,vy,gravity),0,dt):Infinity;
  const cross=oldX!==0&&oldX*b.x<=0?-oldX/vx:Infinity;
  if(cross<=Math.min(dt,floor)){
   const side=oldX<0?0:1;
   const crossY=oldY+vy*cross-.5*gravity*cross*cross;
   const crossZ=oldZ+vz*cross;
   if(Math.abs(crossZ)>=this.halfWidth){
    this.finishComet(0,crossY,crossZ,this.clock-dt+cross);
    this.notify('net');this.point(1-side,'Bola fora das antenas');return;
   }
   if(crossY<netHeight){
    this.netImpact={time:this.clock-dt+cross,z:crossZ,y:clamp(crossY,1.55,netHeight),
     force:Math.sign(vx)*clamp(Math.abs(vx)*.045,.35,1.1)};
    this.finishComet(0,crossY,crossZ,this.clock-dt+cross);
    this.notify('net');
    if(this.serveFlight||this.rules.side===side&&this.rules.touches>=3){
     this.point(1-side,this.serveFlight?'Saque na rede':'Terceiro toque na rede');return;
    }
    Object.assign(b,{x:side===0?-.001:.001,y:crossY,z:crossZ,vx:vx*-.35,
     vy:Math.max(2.6,Math.abs(vy-gravity*cross)*.4),gravity:BALL_GRAVITY,
     comet:false,pendingFault:null,targetTeam:side});
    this.markBallImpact(1,0,0,.15,false,this.clock-dt+cross);
    this.setTarget=null;
    if(this.flight)this.flight.kind='net';
    this.message='Bola na rede · ainda pode recuperar';
    stepBall(b,dt-cross);
    return;
   }else{
    if(b.pendingFault){
     this.finishComet(0,crossY,crossZ,this.clock-dt+cross);
     const {team,reason}=b.pendingFault;b.pendingFault=null;
     this.point(1-team,reason);return;
    }
    if(this.tryBlock(side,crossY,crossZ,this.clock-dt+cross))return;
   }
  }
  if(floor<=dt){
   Object.assign(b,{x:oldX+vx*floor,y:groundHeight,z:oldZ+vz*floor});
   this.finishComet(b.x,b.y,b.z,this.clock-dt+floor);
   this.markBallImpact(0,1,0,clamp(Math.abs(vy-gravity*floor)*.027,.09,.27),true,this.clock-dt+floor);
   const drift=Math.min(.28,3.4/(Math.hypot(b.vx,b.vz)||1));
   this.groundBounce={x:b.x,y:b.y,z:b.z,vx:b.vx*drift,vz:b.vz*drift,
    vy:clamp(-(vy-gravity*floor)*.40,1.25,3.35),gravity:BALL_GRAVITY,remaining:3};
   const inside=Math.abs(b.x)<=this.halfLength+1e-9&&Math.abs(b.z)<=this.halfWidth+1e-9;
   const winner=inside?(b.x<0?1:0):(this.rules.lastTouchTeam===null?0:1-this.rules.lastTouchTeam);
   this.point(winner,inside?'Bola no chão':'Bola fora');
  }
 }
}
