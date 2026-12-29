import * as THREE from 'three';

const sphere=new THREE.SphereGeometry(1,14,9);
const tones=new THREE.DataTexture(new Uint8Array([90,175,255]),3,1,THREE.RedFormat);
tones.minFilter=tones.magFilter=THREE.NearestFilter;
tones.needsUpdate=true;
const mix=THREE.MathUtils.lerp;
const unit=t=>THREE.MathUtils.clamp(t,0,1);
const smooth=t=>t*t*(3-2*t);

// Torso height/lean/twist, then the positions of the hands and feet.
const pose=(body,left,right,leftFoot=[-.24,.13,.05],rightFoot=[.24,.13,-.06])=>
 [...body,...left,...right,...leftFoot,...rightFoot];
const ready=pose([1,.15,0],[-.43,.02,.34],[.43,.02,.34]);
const plant=pose([.82,.36,-.12],[-.42,-.29,-.40],[.44,-.24,-.45]);
const rise=pose([1.08,-.10,0],[-.41,.76,.25],[.41,.76,.25],[-.23,.18,-.14],[.23,.18,-.14]);
const load=pose([1.08,-.23,-.53],[-.37,.71,.36],[.49,.49,-.49],[-.27,.29,.14],[.24,.37,-.30]);
const strike=pose([1.06,.07,.36],[-.35,-.17,.24],[.29,.86,.38],[-.25,.22,.29],[.23,.33,-.16]);
const fold=pose([.98,.56,.58],[-.38,-.22,.03],[.10,-.28,.62],[-.25,.29,.27],[.23,.43,-.20]);
const land=pose([.83,.28,0],[-.48,-.18,.19],[.48,-.18,.19]);
const dig=pose([.74,.39,0],[-.18,-.11,.57],[.18,-.11,.57]);
const digLift=pose([.84,.34,0],[-.16,.01,.62],[.16,.01,.62]);
const setReady=pose([.92,-.04,0],[-.26,.48,.41],[.26,.48,.41]);
const setRelease=pose([1.04,-.08,0],[-.27,.72,.36],[.27,.72,.36]);
const wall=pose([1.08,.20,0],[-.31,.84,.38],[.31,.84,.38],[-.23,.15,-.11],[.23,.15,-.11]);
const serveHold=pose([1,-.04,-.12],[-.30,.05,.48],[.43,-.12,-.26]);
const toss=pose([1.07,-.11,-.34],[-.28,.69,.38],[.43,.43,-.35]);
const dive=pose([.40,1.05,0],[-.19,.13,.49],[.19,.13,.49],[-.23,.2,-.62],[.24,.23,-.58]);
const recoil=pose([.84,-.53,.2],[-.56,-.1,.16],[.57,.07,.10]);
const jumpMotion=[[0,plant],[.16,rise],[.43,load],[.63,load],[.85,ready],[1,land],[1.15,ready]];
const spikeMotion=[[0,strike],[.22,fold],[.60,land],[1,ready]];
const serveMotion=[[0,strike],[.24,fold],[.68,serveHold],[1,ready]];
const passMotion=[[0,dig],[.24,digLift],[.58,dig],[1,ready]];
const setMotion=[[0,setReady],[.24,setRelease],[.57,setReady],[1,ready]];
const blockMotion=[[0,plant],[.19,rise],[.36,wall],[.62,wall],[.91,setReady],[1,land],[1.15,ready]];
const blockContact=[[0,wall],[.39,wall],[.78,setReady],[1,ready]];
const diveMotion=[[0,dig],[.27,dive],[.57,dive],[1,ready]];
const tossMotion=[[0,serveHold],[.62,toss],[1,ready]];
const recoilMotion=[[0,recoil],[.61,land],[1,ready]];

function sample(frames,time,out){
 const next=frames.findIndex(([at])=>at>time);
 if(next<1){out.set(frames[next===0?0:frames.length-1][1]);return;}
 const [start,a]=frames[next-1],[end,b]=frames[next];
 const weight=smooth((time-start)/(end-start));
 for(let i=0;i<out.length;i++)out[i]=mix(a[i],b[i],weight);
}

function shape(parent,material,x,y,z){
 const mesh=new THREE.Mesh(sphere,material);
 mesh.scale.set(x,y,z);
 parent.add(mesh);
 return mesh;
}

export class PlayerModel {
 constructor(){
  this.root=new THREE.Group();
  this.material=new THREE.MeshToonMaterial({color:0x92979e,gradientMap:tones});
  this.body=new THREE.Group();
  this.root.add(this.body);
  this.trunk=shape(this.body,this.material,.335,.44,.205);
  this.head=shape(this.body,this.material,.227,.227,.227);
  this.head.position.y=.725;
  this.hands=[-1,1].map(()=>shape(this.body,this.material,.142,.142,.142));
  this.feet=[-1,1].map(()=>shape(this.root,this.material,.156,.122,.188));
  this.pose=new Float32Array(ready);
  this.target=new Float32Array(ready);
  this.impact=new THREE.Vector3();
  this.airborne=false;
  this.launchSpeed=8;
 }
 update(p,{dt,time,flight,clock,warmup=false,power=null}){
  const airborne=p.y>.025;
  if(airborne&&!this.airborne)this.launchSpeed=Math.max(1,p.vy);
  this.airborne=airborne;
  const action=p.actionTime>0?p.actionPose:null;
  const justHit=flight?.playerId===p.id&&clock-flight.started<.56;
  const attacking=action==='attack'&&justHit&&flight.kind==='attack';
  const serving=action==='serve';
  const blocking=action==='block'||airborne&&Math.abs(p.x)<1.58&&flight?.team!==p.team&&flight?.kind==='attack';
  const jump=p.jumpProgress??unit((this.launchSpeed-p.vy)/(2*this.launchSpeed));
  let facing=warmup?p.facing:p.team?Math.PI:0;
  if((attacking||serving)&&justHit)facing=Math.atan2(flight.target.z-p.z,flight.target.x-p.x);
  else if(p.action==='run'&&!action&&!airborne&&p.jumpProgress==null)facing=p.facing;
  const turn=Math.PI/2-facing-this.root.rotation.y;
  this.root.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-dt*15));

  const t=unit(1-p.actionTime/.55),target=this.target;
  if(p.recoil)sample(recoilMotion,p.recoil.slideProgress,target);
  else if(attacking)sample(spikeMotion,t,target);
  else if(serving)sample(serveMotion,t,target);
  else if(action==='pass')sample(passMotion,t,target);
  else if(action==='set')sample(p.action==='Lançamento'?tossMotion:setMotion,p.action==='Lançamento'?unit(1-p.actionTime/.35):t,target);
  else if(action==='dive')sample(diveMotion,t,target);
  else if(blocking&&justHit&&flight.kind==='block')sample(blockContact,t,target);
  else if(airborne||p.jumpProgress!=null)sample(blocking?blockMotion:jumpMotion,jump,target);
  else if(p.action==='serve-ready')target.set(serveHold);
  else if(p.action==='run'){
   const stride=Math.sin(p.anim*3.7);
   target.set(ready);
   target[0]+=.05*Math.abs(stride);
   target[1]=.27;
   target[2]=.19*stride;
   target[4]=-.13+.18*stride;target[5]=.10-.43*stride;
   target[7]=-.13-.18*stride;target[8]=.10+.43*stride;
   target[10]=.13+.26*Math.max(0,stride);target[11]=.42*stride;
   target[13]=.13+.26*Math.max(0,-stride);target[14]=-.42*stride;
  }else{
   target.set(ready);
   target[0]+=.019*Math.sin(time*4+p.id);
  }
  const snap=(attacking||serving)&&t<.11;
  const blend=1-Math.exp(-dt*(snap?58:27));
  for(let i=0;i<target.length;i++)this.pose[i]=mix(this.pose[i],target[i],blend);
  const [height,lean,twist]=this.pose;
  this.body.position.y=height;
  this.body.rotation.set(lean,twist,-twist*.24);
  this.trunk.scale.y=.44*(1-.19*Math.max(0,lean));
  this.hands[0].position.fromArray(this.pose,3);
  this.hands[1].position.fromArray(this.pose,6);
  this.feet[0].position.fromArray(this.pose,9);
  this.feet[1].position.fromArray(this.pose,12);
  if((attacking||serving)&&justHit&&t<.24){
   const ball=this.impact.copy(flight.origin);
   this.body.worldToLocal(ball);
   const reach=ball.clampLength(0,1.03);
   this.hands[1].position.lerp(reach,(1-smooth(t/.24))*.88);
  }
  this.material.emissive.setHex(power==='blue'?0x1389ff:power==='gold'?0xff9c19:p.recoil?0x9635ff:0);
  const glow=power==='gold' ? .31 : (power||p.recoil) ? .59 : 0;
  this.material.emissiveIntensity=glow*(1+.14*Math.sin(time*22));
 }
}
