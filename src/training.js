import {Game} from './game.js';
import {clamp,dist,launch} from './physics.js';
import {attackOption,receptionFormation,settingZone} from './tactics.js';
import {drills} from './training-options.js';

const readyMessage={
 attack:'Prepare-se para o passe do líbero',
 defense:'Posicione-se no fundo e acompanhe a bola',
 block:'Acompanhe o atacante e feche o espaço na rede',
 serve:'Mire e saque ou lance a bola para o saque viagem',
 set:'Vá ao encontro do passe e escolha o destino do levantamento',
};
const defenseTargets=[-2.6,1.7,0,2.8,-1.65];
const setterStarts={net:settingZone(0),'back-6':{x:-5.8,z:0},'back-5':{x:-5.8,z:-3}};
const attackPassDuration=1.38;

export class TrainingGame extends Game{
 constructor(options,notify){
  super(options,notify);
  this.originalPlayer=this.controlled;
  this.training=true;
  this.configure('attack');
 }
 configure(kind,option,variation){
  const drill=drills[kind];
  this.drill=kind;
  this.drillOption=drill.options?.find(item=>item.id===option)??drill.options?.[0];
  this.drillVariation=drill.variations?.find(item=>item.id===variation)?.id;
  this.repetitions=0;
  this.drillAttacker=null;
  this.keys={};
  this.touchMove={x:0,y:0};
  this.aim=kind==='defense'||kind==='set'?settingZone(0):{x:6,z:0};
  this.prepareRepetition(true);
 }
 prepareRepetition(resetPosition=false){
  const playerPosition={x:this.controlled.x,z:this.controlled.z};
  const {drill,drillOption:option}=this;
  const lane=option?.x?option:null;
  const opponent=drill==='defense'||drill==='block';
  this.rules.reset();
  if(lane)this.rules.rotation[opponent?1:0]=lane.rotation??0;
  if(drill==='set')this.rules.rotation[0]=({'back-6':1,'back-5':2,net:3})[option.id]??0;
  this.rules.server=opponent?1:0;
  // Keep the regular sprite IDs and lineups. Inactive players cannot take part in a drill.
  this.controlled=this.originalPlayer;
  super.serve();
  this.liberoOff=false;
  for(const p of this.players)p.inactive=true;
  const home=this.players.slice(0,6);
  let holder=this.controlled;
  if(drill==='attack'){
   this.controlled=home[lane.index];
   this.place(home[0],settingZone(0));
   holder=home.find(p=>p.role==='Líbero');
   this.place(holder,{x:-6.5,z:lane.z>0?-2.6:2.6});
   const start={x:-lane.x-.95,z:lane.z};
   this.place(this.controlled,resetPosition?start:playerPosition);
  }else if(opponent){
   const attacker=this.players[6+lane.index];
   this.place(this.players[6],settingZone(1));
   holder=this.players[6];
   this.place(attacker,{x:lane.x,z:-lane.z});
   this.drillAttacker=attacker;
   if(drill==='block')this.controlled=home[1];
   const start=drill==='block'?{x:-1.04,z:-lane.z}:{x:-6.7,z:0};
   this.place(this.controlled,resetPosition?start:playerPosition);
  }else if(drill==='serve'){
   // Retain the selected athlete, including a líbero training outside match restrictions.
   this.controlled=this.originalPlayer;
   if(this.options.role==='Líbero'){
    this.controlled.role='Líbero';
    this.controlled.athleteId=this.liberoAthletes[0];
   }
   this.place(this.controlled,{x:-10.4,z:0});
   this.controlled.action='serve-ready';
  }else{
   this.controlled=home[0];
   for(const p of home)this.place(p,receptionFormation(p,this.rules.rotation[0]));
   const start=setterStarts[option.id];
   if(start)this.place(this.controlled,start);
   holder=this.passer();
  }
  this.awaitUserServe=drill==='serve';
  this.setTarget=null;
  this.hitLock=0;
  this.lastHit='';
  this.timer=resetPosition?.85:.6;
  this.stage='ready';
  Object.assign(this.ball,{x:holder.x,z:holder.z,y:1.8});
  this.message=readyMessage[drill];
 }
 place(player,position){
  Object.assign(player,position,{inactive:false,action:'idle',actionPose:null,actionTime:0});
 }
 passer(){return this.players.slice(1,6).reduce((a,b)=>a.x<b.x?a:b)}
 servingPlayer(){return this.controlled}
 serveFault(){return null}
 canDive(player){return this.drill!=='serve'&&super.canDive(player)}
 resumePlay(){
  if(this.stage==='complete'){this.prepareRepetition();return;}
  if(this.drill==='attack'){
   const libero=this.players.find(p=>p.team===0&&!p.inactive&&p.role==='Líbero');
   this.feed(libero,{...settingZone(0),y:1.85},attackPassDuration,'pass',1);
   this.stage='attack-pass';
   this.message='Passe do líbero · abra para a passada';
   return;
  }
  if(this.drill==='defense'||this.drill==='block'){
   this.feedSet();
   return;
  }
  if(this.drill==='set'){
   const target={...settingZone(0),y:2.05};
   target.z+=this.repetitions%3*.4-.4;
   this.feed(this.passer(),target,1.54,'pass',1);
   this.stage='pass';
   this.message='Passe em jogo · escolha para onde levantar';
  }
 }
 feed(player,target,duration,kind,touches){
  Object.assign(this.ball,{x:player.x,z:player.z,y:1.85,live:true,targetTeam:player.team});
  Object.assign(this.rules,{side:player.team,touches,last:player.id,lastTouchTeam:player.team});
  this.trackFlight(kind,player,target);
  launch(this.ball,target,duration);
  Object.assign(player,{actionPose:kind,actionTime:.55});
  this.notify('pass');
 }
 feedSet(){
  const lane=this.drillOption,own=this.drill==='attack';
  const attacker=own?this.controlled:this.drillAttacker;
  const sign=own?-1:1;
  const duration=this.drillVariation==='high'?1.71:this.drillVariation==='quick'?.96:lane.time*.90;
  const height=lane.x>3?3.95:own?3.15:3.45;
  const target={x:sign*lane.x,y:height,z:-sign*lane.z};
  this.feed(this.players[own?0:6],target,duration,'set',2);
  this.setTarget={team:attacker.team,playerId:attacker.id,x:target.x,z:target.z,time:this.clock+duration};
  this.stage='feed';
  this.message=own?'Levantamento para você':'Levantamento para '+lane.label;
 }
 autoContact(){
  if(this.drill!=='defense'||this.stage!=='incoming'||!super.autoContact())return false;
  this.message='Defesa feita · acompanhe o passe';
  return true;
 }
 userTouch(){
  this.swing();
  if(this.drill==='block')return false;
  if(this.drill==='attack'&&this.stage!=='feed')return false;
  if((this.drill==='defense'&&this.stage!=='incoming')||(this.drill==='set'&&this.stage!=='pass'))return false;
  return super.userTouch();
 }
 touchStyle(){
  if(!this.chargeEnabled&&this.drill==='serve'&&this.serveToss&&this.controlled.y>.2)return {power:this.inPowerWindow()?1:.65,button:0};
  return super.touchStyle();
 }
 aimForDrill(target){
  if(this.drill!=='defense'&&this.drill!=='set')return target;
  return {x:clamp(target.x,-9,-1.05),z:clamp(target.z,-4.4,4.4)};
 }
 contact(player,target,power,forced,intendedId,button,setPlan){
  const controlled=player===this.controlled;
  if(controlled){
   target=this.aimForDrill(target);
   if(this.drill==='set')setPlan={height:Math.abs(target.x)>3?3.95:3.35,time:1.42};
  }
  const hit=super.contact(player,target,power,forced,intendedId,button,setPlan);
  if(!hit||!controlled)return hit;
  this.stage=this.drill==='set'?'set':'return';
  if(this.drill==='defense')this.message='Defesa feita · acompanhe o passe';
  if(this.drill==='attack'&&this.flight.special)this.message='Cortada especial azul';
  return hit;
 }
 tryBlock(...args){return this.drill==='block'&&super.tryBlock(...args)}
 updateBots(dt){
  if(this.stage==='attack-pass'){
   if(this.clock+dt/2>=this.flight.started+attackPassDuration)this.feedSet();
   return;
  }
  const target=this.setTarget;
  if(!target)return;
  const remaining=target.time-this.clock;
  if(this.drillAttacker&&this.stage==='feed'){
   const hitter=this.drillAttacker;
   if(remaining<.54&&remaining>.16&&hitter.y===0&&hitter.vy===0)this.jump(hitter);
   if(remaining<=dt/2){
    const z=defenseTargets[this.repetitions%defenseTargets.length];
    const power=this.drill==='block'?.79:.85;
    if(this.contact(hitter,{x:-7.4,z},power,true))this.stage='incoming';
   }
  }else if(this.stage==='set'){
   const hitter=this.players[target.playerId];
   const distance=dist(hitter,target);
   if(distance>.37){
    const travel=Math.min(distance,4.8*dt);
    hitter.x+=(target.x-hitter.x)*travel/distance;
    hitter.z+=(target.z-hitter.z)*travel/distance;
    hitter.anim+=dt*4.8;
    hitter.action='run';
   }else{
    hitter.action='idle';
   }
   const option=attackOption(hitter,this.rules.rotation[0],false);
   if(option&&remaining<.47&&remaining>.18&&distance<.75&&(option.back?Math.abs(hitter.x)>=3:true)&&hitter.y===0&&hitter.vy===0)this.jump(hitter);
   if(remaining<=dt/2&&this.contact(hitter,{x:6,z:hitter.z*.45},.72,true,null,hitter.y>.2?0:2)){
    this.stage='return';
    this.message='Levantamento aproveitado pelo atacante';
   }
  }
 }
 point(team,reason){
  if(!this.ball.live)return;
  this.cancelCharges();
  const kind=this.flight?.kind;
  const inside=reason==='Bola no chão';
  const atRival=this.ball.x>0;
  let feedback=reason;
  if(this.drill==='serve'&&this.serveFlight&&inside&&atRival)feedback='Saque dentro';
  if(this.drill==='attack'&&this.stage==='return'&&inside&&atRival)feedback='Ataque dentro';
  if(this.drill==='defense'&&this.stage==='return')feedback='Defesa concluída';
  if(this.drill==='block'&&kind==='block')feedback='Bloqueio feito';
  if(this.drill==='set'&&this.stage!=='pass')feedback=this.stage==='return'?'Levantamento concluído':'Levantamento sem ataque';
  if(this.stage==='feed'&&this.drill==='attack')feedback='Bola sem ataque';
  if(this.stage==='pass'&&this.drill==='set')feedback='Passe sem levantamento';
  Object.assign(this.ball,{live:false,comet:false});
  this.awaitUserServe=false;
  this.serveToss=false;
  this.setTarget=null;
  this.repetitions++;
  this.timer=1.45;
  this.stage='complete';
  this.message=feedback;
 }
}
