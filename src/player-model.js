import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {athleteById} from './roster.js';

const sphere=new THREE.SphereGeometry(1,14,9);
const shirt=new RoundedBoxGeometry(1,1,1,1,.19);
const tones=new THREE.DataTexture(new Uint8Array([54,144,250]),3,1,THREE.RedFormat);
tones.minFilter=tones.magFilter=THREE.NearestFilter;
tones.needsUpdate=true;
const up=new THREE.Vector3(0,1,0);
const ink=new THREE.Color(0x222437);
const legShape=new THREE.Shape();
legShape.moveTo(-.28,.47);
legShape.quadraticCurveTo(0,.56,.30,.46);
legShape.lineTo(.32,-.29);
legShape.quadraticCurveTo(.64,-.30,.72,-.42);
legShape.quadraticCurveTo(.72,-.49,.59,-.49);
legShape.lineTo(-.27,-.49);
legShape.quadraticCurveTo(-.36,-.48,-.36,-.39);
legShape.lineTo(-.28,.47);
const legGeometry=new THREE.ExtrudeGeometry(legShape,{
 depth:.78,bevelEnabled:true,bevelSegments:1,bevelSize:.072,bevelThickness:.072,curveSegments:4,
}).translate(0,0,-.39).rotateY(-Math.PI/2);

let face;
function faceTexture(){
 if(face)return face;
 const canvas=document.createElement('canvas');
 canvas.width=256;
 canvas.height=128;
 const ctx=canvas.getContext('2d');
 ctx.fillStyle='#fff';
 ctx.fillRect(0,0,256,128);
 ctx.fillStyle=ctx.strokeStyle='#201724';
 for(const x of [56,72]){
  ctx.beginPath();
  ctx.ellipse(x,58,2.1,4.7,0,0,Math.PI*2);
  ctx.fill();
 }
 ctx.beginPath();
 ctx.moveTo(60,67);
 ctx.quadraticCurveTo(64,72,68,67);
 ctx.lineCap='round';
 ctx.lineWidth=1.8;
 ctx.stroke();
 face=new THREE.CanvasTexture(canvas);
 face.colorSpace=THREE.SRGBColorSpace;
 return face;
}

function toonMaterial(part,kit,map=null){
 const material=new THREE.MeshToonMaterial({gradientMap:tones,map,toneMapped:false});
 material.customProgramCacheKey=()=>`player-toon-${part}`;
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,kit);
  shader.vertexShader='varying vec3 kitPosition;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\nkitPosition = position;');
  shader.fragmentShader=`
   varying vec3 kitPosition;
   uniform vec3 kitPrimary, kitTrim, kitShorts, kitSkin;
   #define KIT_PART ${part}
  `+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   #if KIT_PART == 1
    float sidePanel = smoothstep(.31, .34, abs(kitPosition.x));
    float band = 1.0 - step(.035, abs(kitPosition.y + .12));
    vec3 jersey = mix(kitPrimary, kitTrim, max(sidePanel, band));
    diffuseColor.rgb *= mix(kitShorts, jersey, step(-.16, kitPosition.y));
   #elif KIT_PART == 2
    vec3 upperLeg = mix(kitSkin, kitShorts, step(.21, kitPosition.y));
    vec3 sock = mix(vec3(.76,.83,.91), kitTrim, step(-.24, kitPosition.y));
    vec3 shoe = mix(kitShorts, kitPrimary, step(-.40, kitPosition.y));
    vec3 lowerLeg = mix(shoe, sock, step(-.32, kitPosition.y));
    diffuseColor.rgb *= mix(lowerLeg, upperLeg, step(-.15, kitPosition.y));
   #endif
  `).replace('#include <opaque_fragment>',`
   float line = smoothstep(.13, .29, dot(normalize(vViewPosition), normal));
   outgoingLight = mix(outgoingLight * .34, outgoingLight, line);
   #include <opaque_fragment>
  `);
 };
 return material;
}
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

function shape(parent,geometry,material,x,y,z){
 const mesh=new THREE.Mesh(geometry,material);
 mesh.scale.set(x,y,z);
 parent.add(mesh);
 return mesh;
}

export class PlayerModel {
 constructor(){
  this.root=new THREE.Group();
  this.kit={
   kitPrimary:{value:new THREE.Color()},
   kitTrim:{value:new THREE.Color()},
   kitShorts:{value:new THREE.Color()},
   kitSkin:{value:new THREE.Color()},
  };
  const skin=toonMaterial(0,this.kit);
  const head=toonMaterial(0,this.kit,faceTexture());
  const uniform=toonMaterial(1,this.kit);
  const legs=toonMaterial(2,this.kit);
  this.skinMaterials=[skin,head];
  this.materials=[skin,head,uniform,legs];
  this.body=new THREE.Group();
  this.root.add(this.body);
  this.trunk=shape(this.body,shirt,uniform,.68,.87,.42);
  this.head=shape(this.body,sphere,head,.306,.25,.235);
  this.head.position.y=.744;
  this.hands=[-1,1].map(()=>shape(this.body,sphere,skin,.142,.142,.142));
  this.legs=[-1,1].map(()=>shape(this.root,legGeometry,legs,.36,1,.34));
  this.pose=new Float32Array(ready);
  this.target=new Float32Array(ready);
  this.impact=new THREE.Vector3();
  this.hip=new THREE.Vector3();
  this.foot=new THREE.Vector3();
  this.legAxis=new THREE.Vector3();
  this.airborne=false;
  this.launchSpeed=8;
 }
 setUniform(team,athleteId,libero){
  if(this.team===team&&this.athleteId===athleteId&&this.libero===libero)return;
  this.team=team;
  this.athleteId=athleteId;
  this.libero=libero;
  this.kit.kitPrimary.value.set(libero?'#eef4ff':team.primary);
  this.kit.kitTrim.value.set(libero?team.primary:team.secondary);
  this.kit.kitShorts.value.set(team.secondary).lerp(ink,.64);
  this.kit.kitSkin.value.set(athleteById(athleteId)?.skin??'#c88c64');
  for(const material of this.skinMaterials)material.color.copy(this.kit.kitSkin.value);
 }
 update(p,{dt,time,flight,clock,warmup=false,power=null,frozenHit=false}){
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
  this.root.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*(frozenHit?1:1-Math.exp(-dt*15));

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
  const blend=frozenHit?1:1-Math.exp(-dt*(snap?58:27));
  for(let i=0;i<target.length;i++)this.pose[i]=mix(this.pose[i],target[i],blend);
  const [height,lean,twist]=this.pose;
  this.body.position.y=height;
  this.body.rotation.set(lean,twist,-twist*.24);
  this.trunk.scale.y=.87*(1-.19*Math.max(0,lean));
  this.hands[0].position.fromArray(this.pose,3);
  this.hands[1].position.fromArray(this.pose,6);
  for(const [index,leg] of this.legs.entries()){
   this.foot.fromArray(this.pose,9+3*index);
   this.hip.set(index?.17:-.17,height-.23,-lean*.19);
   this.legAxis.subVectors(this.hip,this.foot);
   leg.scale.y=this.legAxis.length()+.085;
   leg.position.copy(this.foot).lerp(this.hip,.5);
   leg.quaternion.setFromUnitVectors(up,this.legAxis.normalize());
  }
  if((attacking||serving)&&justHit&&t<.24){
   const ball=this.impact.copy(flight.origin);
   this.body.worldToLocal(ball);
   const reach=ball.clampLength(0,1.03);
   this.hands[1].position.lerp(reach,(1-smooth(t/.24))*.88);
  }
  const tint=power==='blue'?0x1389ff:power==='gold'?0xff9c19:p.recoil?0x9635ff:0;
  for(const material of this.materials){
   material.emissive.setHex(tint);
   material.emissiveIntensity=tint?.24*(1+.14*Math.sin(time*22)):0;
  }
 }
}
