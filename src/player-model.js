import * as THREE from 'three';

const sphere=new THREE.SphereGeometry(1,16,10);
const mix=THREE.MathUtils.lerp;
const ease=t=>t*t*(3-2*t);
const clamp=t=>THREE.MathUtils.clamp(t,0,1);

// Hips, torso lean and twist, then shoulder swing/spread/bend and hip swing/knee bend.
const ready=[.87,.18,0,-.42,.27,-.75,-.42,.27,-.75,-.33,.59,-.33,.59];
const plant=[.72,.34,.22,.79,.24,-.32,.94,.3,-.24,-.75,1.21,-.63,1.13];
const lift=[.94,-.12,-.33,-2.15,.32,-.47,-1.15,.64,-1.36,-.32,.66,.38,.55];
const load=[.96,-.22,-.52,-2.27,.28,-.49,-1.68,1.13,-1.55,-.46,.88,.37,.76];
const strike=[.97,-.12,.36,-.99,.43,-.31,-2.68,.22,-.19,-.35,.56,.19,.52];
const follow=[.89,.45,.53,-.63,.37,-.59,-.88,-.38,-.2,-.53,.83,.05,.76];
const platform=[.68,.43,0,-.98,-.13,-.13,-.98,-.13,-.13,-.66,1.24,-.66,1.24];
const overhead=[.90,-.07,0,-2.13,.27,-.72,-2.13,.27,-.72,-.35,.61,-.35,.61];
const extension=[.94,-.12,0,-2.72,.18,-.21,-2.72,.18,-.21,-.22,.38,-.22,.38];
const wall=[.96,.09,0,-2.98,.17,-.08,-2.98,.17,-.08,-.21,.45,-.21,.45];
const serveHold=[.90,.05,-.15,-.95,.15,-1.3,.49,.5,-.97,-.23,.45,-.06,.22];
const toss=[.94,-.1,-.4,-2.35,.19,-.33,-1.14,.96,-1.55,-.19,.42,.16,.4];
const dive=[.52,1.1,0,-1.65,.1,-.15,-1.65,.1,-.15,.67,.5,.78,.43];
const recoil=[.71,-.56,.24,-.13,.91,-.53,-.36,.92,-.62,-.84,1.37,-.39,.91];

const jumpClip=[[0,plant],[.25,lift],[.49,load],[.69,lift],[.86,ready],[1,plant],[1.15,ready]];
const attackClip=[[0,strike],[.31,follow],[.65,plant],[1,ready]];
const serveClip=[[0,strike],[.22,follow],[.62,serveHold],[1,ready]];
const passClip=[[0,platform],[.27,[...platform.slice(0,3),-1.31,-.1,-.08,-1.31,-.1,-.08,...platform.slice(9)]],[.55,platform],[1,ready]];
const setClip=[[0,overhead],[.26,extension],[.55,overhead],[1,ready]];
const blockClip=[[0,overhead],[.2,wall],[.52,wall],[.77,overhead],[1,ready]];
const diveClip=[[0,platform],[.34,dive],[.56,dive],[1,ready]];
const serveToss=[[0,serveHold],[.6,toss],[1,ready]];
const recoilClip=[[0,recoil],[.62,plant],[1,ready]];

function sample(clip,t,out){
 const next=clip.findIndex(([time])=>time>t);
 if(next<1){out.set(clip[next===0?0:clip.length-1][1]);return;}
 const [start,a]=clip[next-1],[end,b]=clip[next];
 const weight=ease((t-start)/(end-start));
 for(let i=0;i<out.length;i++)out[i]=mix(a[i],b[i],weight);
}

function joint(parent,x,y,z){
 const pivot=new THREE.Group();
 pivot.position.set(x,y,z);
 parent.add(pivot);
 return pivot;
}

function volume(parent,material,x,y,z,width,height,depth){
 const mesh=new THREE.Mesh(sphere,material);
 mesh.position.set(x,y,z);
 mesh.scale.set(width,height,depth);
 parent.add(mesh);
}

function limb(parent,material,x,y,upper,lower,radius,leg){
 const base=joint(parent,x,y,0);
 const middle=joint(base,0,-upper,0);
 const end=joint(middle,0,-lower,0);
 volume(base,material,0,0,0,radius,radius,radius);
 volume(base,material,0,-upper/2,0,radius*.88,upper*.63,radius*.88);
 volume(middle,material,0,0,0,radius*.81,radius*.81,radius*.81);
 volume(middle,material,0,-lower/2,0,radius*.71,lower*.63,radius*.71);
 if(leg)volume(end,material,0,-.025,.065,radius*.84,.082,.18);
 else volume(end,material,0,-.018,0,radius*.84,.105,radius*.8);
 return {base,middle,end};
}

export class PlayerModel {
 constructor(){
  this.root=new THREE.Group();
  this.material=new THREE.MeshStandardMaterial({color:0x8c9298,roughness:.62});
  this.hips=joint(this.root,0,.87,0);
  this.torso=joint(this.hips,0,0,0);
  this.head=joint(this.torso,0,.76,0);
  volume(this.hips,this.material,0,.04,0,.218,.18,.16);
  volume(this.torso,this.material,0,.36,0,.297,.424,.191);
  volume(this.torso,this.material,0,.72,0,.10,.135,.10);
  volume(this.head,this.material,0,.19,0,.224,.224,.224);
  this.arms=[-1,1].map(side=>limb(this.torso,this.material,side*.317,.61,.32,.30,.113,false));
  this.legs=[-1,1].map(side=>limb(this.hips,this.material,side*.137,0,.414,.388,.137,true));
  this.pose=new Float32Array(ready);
  this.target=new Float32Array(ready);
 }
 update(player,{dt,time,flight,clock,warmup=false,power=null}){
  const p=player, airborne=p.y>.13, running=p.action==='run';
  const action=p.actionTime>0?p.actionPose:null;
  const justHit=flight?.playerId===p.id&&clock-flight.started<.56;
  const attacking=action==='attack'&&justHit&&flight.kind==='attack';
  const serving=p.action==='serve-ready'||action==='serve';
  let yaw=warmup?p.facing:p.team?Math.PI:0;
  if((attacking||action==='serve')&&justHit)yaw=Math.atan2(flight.target.z-p.z,flight.target.x-p.x);
  else if(running&&!action&&p.jumpProgress==null)yaw=p.facing;
  const turn=Math.PI/2-yaw-this.root.rotation.y;
  this.root.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-dt*13));

  const t=clamp(1-p.actionTime/.55),pose=this.target;
  if(p.recoil)sample(recoilClip,p.recoil.slideProgress,pose);
  else if(attacking)sample(attackClip,t,pose);
  else if(action==='serve')sample(serveClip,t,pose);
  else if(action==='pass')sample(passClip,t,pose);
  else if(action==='set')sample(p.action==='Lançamento'?serveToss:setClip,p.action==='Lançamento'?clamp(1-p.actionTime/.35):t,pose);
  else if(action==='block')sample(blockClip,airborne?Math.min(t,.57):t,pose);
  else if(action==='dive')sample(diveClip,t,pose);
  else if(p.jumpProgress!=null)sample(jumpClip,p.jumpProgress,pose);
  else if(airborne)pose.set(load);
  else if(serving)pose.set(serveHold);
  else if(running){
   const stride=Math.sin(p.anim*3.7);
   pose.set([.90+.047*Math.abs(stride),.27,.21*stride,-.24+.85*stride,.23,-.79,-.24-.85*stride,.23,-.79,
    -.26-.77*stride,.3+Math.max(0,stride)*1.03,-.26+.77*stride,.3+Math.max(0,-stride)*1.03]);
  }else{
   pose.set(ready);
   pose[0]+=.018*Math.sin(time*4+p.id);
   pose[1]+=.04*Math.sin(time*3+p.id);
  }
  const smoothing=1-Math.exp(-dt*(attacking||action==='serve'?37:23));
  for(let i=0;i<pose.length;i++)this.pose[i]=mix(this.pose[i],pose[i],smoothing);
  const [height,lean,twist,leftSwing,leftSpread,leftBend,rightSwing,rightSpread,rightBend,
   leftStep,leftKnee,rightStep,rightKnee]=this.pose;
  this.hips.position.y=height;
  this.hips.rotation.y=-twist*.45;
  this.torso.rotation.set(lean,twist,-twist*.3);
  this.head.rotation.set(-lean*.58,-twist*.48,twist*.21);
  for(const [index,arm] of this.arms.entries()){
   const side=index?1:-1;
   arm.base.rotation.set(index?rightSwing:leftSwing,0,side*(index?rightSpread:leftSpread),'ZXY');
   arm.middle.rotation.x=index?rightBend:leftBend;
  }
  for(const [index,leg] of this.legs.entries()){
   const step=index?rightStep:leftStep,knee=index?rightKnee:leftKnee;
   leg.base.rotation.set(step,0,index?.105:-.105);
   leg.middle.rotation.x=knee;
   leg.end.rotation.x=-(step+knee)*.67;
  }
  this.material.emissive.setHex(power==='blue'?0x13a5ff:power==='gold'?0xffa619:p.recoil?0x9635ff:0);
  const glow=power==='gold' ? .36 : (power||p.recoil) ? .72 : 0;
  this.material.emissiveIntensity=glow*(1+.18*Math.sin(time*22));
 }
}
