import {celMaterial} from './cel-material.js';
import * as THREE from 'three';
import {athleteById} from './roster.js';

import {faceFor} from './faces.js';

const sphere=new THREE.SphereGeometry(1,20,13);
// The foot is the rounded end of the shin. Only the paint changes at the ankle.
const shinGeometry=new THREE.LatheGeometry([
 [0,-.5],[.72,-.5],[.91,-.475],[.96,-.425],[.96,-.18],[1,.36],[.94,.46],[0,.5],
].map(([r,y])=>new THREE.Vector2(r,y)),16);
const modelScale=.79;
const up=new THREE.Vector3(0,1,0);
const legGeometry=new THREE.LatheGeometry([
 [0,-.52],[.72,-.51],[.81,-.42],[.92,.08],[1,.35],[.93,.46],[0,.52],
].map(([r,y])=>new THREE.Vector2(r,y)),12);
function connect(mesh,a,b,axis){
 axis.subVectors(b,a);
 mesh.position.lerpVectors(a,b,.5);
 mesh.scale.y=axis.length()+.042;
 if(axis.lengthSq()>1e-8)mesh.quaternion.setFromUnitVectors(up,axis.normalize());
}
const trunkGeometry=new THREE.LatheGeometry([
 [0,-1],[.68,-1],[.84,-.97],[.95,-.86],[1,-.68],[.90,.57],[.85,.78],
 [.69,.94],[.44,1],[0,1],
].map(([radius,y])=>new THREE.Vector2(radius,y)),24);
const headGeometry=new THREE.LatheGeometry([
 [0,-.90],[.63,-.90],[.76,-.865],[.86,-.78],[.915,-.62],[.96,-.34],
 [1,.06],[.99,.42],[.935,.66],[.8,.84],[.56,.96],[.3,1],[0,1],
].map(([radius,y])=>new THREE.Vector2(radius,y)),32).rotateY(-Math.PI/2);
const headUV=headGeometry.attributes.uv;
for(let i=0;i<headUV.count;i++)headUV.setY(i,(headGeometry.attributes.position.getY(i)+.90)/1.90);
const ink=new THREE.Color(0x222437);

function toonMaterial(part,kit,map=null){
 const material=celMaterial(map);
 const shade=material.onBeforeCompile;
 material.customProgramCacheKey=()=>`player-toon-${part}`;
 material.onBeforeCompile=shader=>{
  shade(shader);
  Object.assign(shader.uniforms,kit);
  shader.vertexShader='varying vec3 kitPosition;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\nkitPosition = position;');
  shader.fragmentShader=`
   varying vec3 kitPosition;
   uniform vec3 kitPrimary, kitTrim, kitShorts;
   #define KIT_PART ${part}
  `+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   #if KIT_PART == 1
    float collar = step(.72, kitPosition.y);
    float sidePanel = step(.70, abs(kitPosition.x));
    float waist = step(-.40, kitPosition.y);
    vec3 jersey = mix(kitPrimary, kitTrim, max(collar, sidePanel)*.83);
    diffuseColor.rgb *= mix(kitShorts, jersey, waist);
   #elif KIT_PART == 3
    diffuseColor.rgb *= kitShorts;
   #elif KIT_PART == 2
    vec3 upper = mix(kitPrimary, kitTrim, step(.35, kitPosition.z));
    vec3 paint = mix(vec3(.91,.94,1.), upper, step(-.425, kitPosition.y));
    diffuseColor.rgb = mix(paint, diffuseColor.rgb, step(-.20, kitPosition.y));
   #endif
  `);
 };
 return material;
}
const mix=THREE.MathUtils.lerp;
const unit=t=>THREE.MathUtils.clamp(t,0,1);
const smooth=t=>t*t*(3-2*t);

// Torso height/lean/twist, then the positions of the hands and feet.
const pose=(body,left,right,leftFoot=[-.20,.105,.05],rightFoot=[.20,.105,-.06])=>
 [...body,...left,...right,...leftFoot,...rightFoot];
const ready=pose([.65,.13,0],[-.47,-.04,.15],[.47,-.04,.15]);
const plant=pose([.45,.43,-.22],[-.54,-.17,-.55],[.56,-.14,-.58],[-.27,.105,.14],[.27,.105,-.19]);
const rise=pose([.79,-.17,0],[-.52,1.14,.38],[.52,1.14,.38],[-.23,.01,-.26],[.23,.01,-.26]);
const load=pose([.75,-.36,-.61],[-.56,.98,.55],[.67,.78,-.71],[-.33,.29,.18],[.33,.48,-.47]);
const crouch=pose([.385,.58,-.14],[-.58,-.12,-.62],[.58,-.12,-.62],[-.3,.105,.12],[.3,.105,-.16]);
const cocked=pose([.7,-.18,-.58],[-.55,.88,.52],[.085,.67,-.48]);
const strike=pose([.85,.14,.49],[-.55,-.25,.24],[.39,1.41,.62],[-.25,-.15,.37],[.21,.15,-.38]);
const fold=pose([.57,.83,.71],[-.48,-.25,-.12],[.10,-.47,.96],[-.26,.35,.46],[.28,.54,-.31]);
const land=pose([.46,.38,0],[-.56,-.17,.24],[.56,-.17,.24],[-.29,.105,.15],[.29,.105,-.10]);
const dig=pose([.43,.40,0],[-.16,-.19,.66],[.16,-.19,.66],[-.31,.105,.18],[.31,.105,-.13]);
const digLift=pose([.56,.34,0],[-.14,-.03,.80],[.14,-.03,.80],[-.28,.105,.16],[.28,.105,-.10]);
const setReady=pose([.61,-.08,0],[-.31,.70,.46],[.31,.70,.46]);
const setRelease=pose([.75,-.12,0],[-.33,1.13,.48],[.33,1.13,.48]);
const wall=pose([.79,.19,0],[-.43,1.33,.50],[.43,1.33,.50],[-.28,-.11,-.13],[.28,-.11,-.13]);
const serveHold=pose([.67,-.06,-.14],[-.32,.07,.48],[.42,-.17,-.31]);
const toss=pose([.73,-.14,-.40],[-.34,1.02,.43],[.54,.50,-.46]);
const dive=pose([.32,1.16,0],[-.24,.20,.74],[.24,.20,.74],[-.26,.24,-.82],[.28,.29,-.72]);
const recoil=pose([.49,-.68,.27],[-.66,.03,-.07],[.66,.21,.09]);
// Stagger reach, shoulder rotation and leg recovery through the apex.
const drive=pose([.69,.04,-.25],[-.58,.46,.72],[.54,.27,.55],[-.21,.23,.29],[.28,.14,-.45]);
const arch=pose([.81,-.27,-.38],[-.38,1.32,.49],[.65,1.08,-.28],[-.29,.16,.06],[.26,.42,-.57]);
const unwind=pose([.69,-.13,-.32],[-.64,.52,.57],[.76,1.02,-.21],[-.29,.19,.38],[.25,.32,-.4]);
const descend=pose([.63,.21,.04],[-.71,.09,.22],[.67,.31,.43],[-.30,.04,.23],[.29,.09,-.25]);
const press=pose([.84,.25,0],[-.38,1.48,.61],[.38,1.48,.61],[-.24,.11,-.33],[.24,.13,-.35]);
const jumpMotion=[[0,plant],[.11,drive],[.22,rise],[.36,arch],[.51,load],[.66,unwind],[.83,descend],[.95,ready],[1.02,land],[1.15,ready]];
const swingMotion=[[0,load],[.19,strike],[.48,fold],[.86,land],[1,ready]];
const spikeMotion=[[0,strike],[.23,fold],[.73,land],[1,ready]];
const windupMotion=[[0,serveHold],[.18,toss],[.38,plant],[.59,rise],[.85,load],[1,strike]];
const standingMotion=[[0,serveHold],[.24,toss],[.7,load],[.86,load],[1,strike]];
const serveMotion=[[0,strike],[.24,fold],[.68,serveHold],[1,ready]];
const passMotion=[[0,dig],[.24,digLift],[.58,dig],[1,ready]];
const setMotion=[[0,setReady],[.24,setRelease],[.57,setReady],[1,ready]];
const blockMotion=[[0,plant],[.19,rise],[.34,wall],[.49,press],[.65,wall],[.85,setReady],[.96,ready],[1.02,land],[1.15,ready]];
const blockContact=[[0,press],[.39,wall],[.78,setReady],[1,ready]];
const slide=pose([.24,1.34,.1],[-.31,.32,.64],[.29,.30,.66],[-.34,.37,-.74],[.29,.19,-.81]);
const recover=pose([.4,.65,-.16],[-.45,-.22,.48],[.47,-.15,.45],[-.32,.12,.22],[.24,.23,-.51]);
const diveMotion=[[0,dig],[.26,dive],[.55,slide],[.79,recover],[1,ready]];
const tuck=pose([.53,.29,-.24],[-.39,.22,.34],[.42,.25,.34],[-.23,.24,.26],[.21,.29,.34]);
const rollMotion=[[0,dig],[.24,dive],[.46,tuck],[.72,tuck],[.89,land],[1,ready]];
const tossMotion=[[0,serveHold],[.62,toss],[1,ready]];
// Hands follow the torso, feet are in ground space. Stagger their inertia.
const tossed=pose([.55,-1.04,-.45],[-.87,.53,.45],[.6,-.31,.64],[-.31,.42,.96],[.53,.18,.48]);
const flail=pose([.48,-1.83,.38],[-.61,.26,.59],[.91,.52,.32],[-.49,1.23,.59],[.27,.62,1.01]);
const down=pose([.29,-1.56,0],[-.78,.22,-.16],[.69,-.19,-.16],[-.4,.12,.9],[.32,.12,.72]);
const bounce=pose([.39,-1.42,-.08],[-.8,.16,.03],[.72,-.14,.19],[-.43,.48,.81],[.29,.28,.73]);
const recoilMotion=[[0,recoil],[.45,tossed],[.77,flail],[1,down],[1.11,bounce],[1.24,down],
 [1.72,down],[1.86,land],[2,ready]];

function sample(frames,time,out){
 const next=frames.findIndex(([at])=>at>time);
 if(next<1){out.set(frames[next===0?0:frames.length-1][1]);return;}
 const [start,a]=frames[next-1],[end,b]=frames[next];
 const before=frames[next-2],after=frames[next+1],duration=end-start;
 const t=(time-start)/duration,h=smooth(t);
 for(let i=0;i<out.length;i++){
  const slope=(b[i]-a[i])/duration;
  const left=before?velocity((a[i]-before[1][i])/(start-before[0]),slope):0;
  const right=after?velocity(slope,(after[1][i]-b[i])/(after[0]-end)):0;
  out[i]=mix(a[i],b[i],h)+duration*t*(1-t)*(left*(1-t)-right*t);
 }
}

function gait(out,phase,pace){
 const stride=Math.sin(phase),swing=Math.sin(phase-.38);
 const lift=Math.cos(phase);
 out[0]=.635+pace*(.015-.072*Math.cos(2*phase-.5));
 out[1]=.15+.24*pace+.045*pace*Math.sin(2*phase);
 out[2]=.32*swing*pace;
 for(let i=0;i<2;i++){
  const sign=i?1:-1,hand=3+i*3,foot=9+i*3;
  const forward=sign*swing,step=-sign*stride;
  const knee=Math.max(0,-sign*lift);
  out[hand]=sign*(.46+pace*(.07*lift-.11*forward));
  out[hand+1]=-.08+pace*(.36*forward+.18*swing*swing);
  out[hand+2]=.16+.78*pace*forward;
  out[foot]=sign*(.19+.055*pace*knee);
  out[foot+1]=.105+pace*knee*knee*(.46-.20*step);
  out[foot+2]=pace*(.63*step-.16*knee);
 }
}

// A damped spring keeps momentum when switching between unrelated poses.
function followPose(current,speed,goal,start,end,rate,dt){
 const decay=Math.exp(-rate*dt);
 for(let i=start;i<end;i++){
  const offset=current[i]-goal[i],v=speed[i]+rate*offset;
  current[i]=goal[i]+(offset+v*dt)*decay;
  speed[i]=(speed[i]-rate*v*dt)*decay;
 }
}

const velocity=(a,b)=>a*b>0?2*a*b/(a+b):0;

// Expand back faces in screen space so distant players keep a readable silhouette.
const outline=new THREE.ShaderMaterial({
 side:THREE.BackSide,
 uniforms:{viewportSize:{value:new THREE.Vector2()}},
 vertexShader:`
  uniform vec2 viewportSize;
  void main(){
   vec4 pos=projectionMatrix*modelViewMatrix*vec4(position,1.);
   vec3 n=normalize(normalMatrix*normal);
   vec2 direction=n.xy/max(length(n.xy),.001);
   float width=clamp(viewportSize.y*.00145,1.05,1.75);
   pos.xy+=direction*width*2.*pos.w/viewportSize;
   gl_Position=pos;
  }
 `,
 fragmentShader:'void main(){gl_FragColor=vec4(0.,0.,0.,1.);}',
});
outline.onBeforeRender=renderer=>renderer.getSize(outline.uniforms.viewportSize.value);

function shape(parent,geometry,material,x,y,z){
 const mesh=new THREE.Mesh(geometry,material);
 mesh.scale.set(x,y,z);
 mesh.outline=new THREE.Mesh(geometry,outline);
 mesh.add(mesh.outline);
 parent.add(mesh);
 return mesh;
}

export class PlayerModel {
 constructor(inCourt=false){
  this.inCourt=inCourt;
  this.root=new THREE.Group();
  this.root.scale.setScalar(modelScale);
  this.kit={
   kitPrimary:{value:new THREE.Color()},
   kitTrim:{value:new THREE.Color()},
   kitShorts:{value:new THREE.Color()},
  };
  const skin=toonMaterial(0,this.kit);
  const head=toonMaterial(0,this.kit,faceFor('joao',inCourt).texture);
  const uniform=toonMaterial(1,this.kit);
  this.shinMaterial=toonMaterial(2,this.kit);
  this.skin=skin;
  this.body=new THREE.Group();
  this.rig=new THREE.Group();
  this.root.add(this.rig);
  this.rig.add(this.body);
  this.trunk=shape(this.body,trunkGeometry,uniform,.255,.333,.205);
  this.headPivot=new THREE.Group();
  this.headPivot.position.y=.626;
  this.neck=shape(this.body,sphere,skin,.106,.136,.1);
  this.neck.position.y=.35;
  this.body.add(this.headPivot);
  this.head=shape(this.headPivot,headGeometry,head,.311,.318,.293);
  this.hair=shape(this.head,sphere,toonMaterial(0,this.kit),1,1,1);
  this.hair.visible=false;
  this.ears=[-1,1].map(side=>{
   const ear=shape(this.headPivot,sphere,skin,.044,.066,.050);
   ear.position.set(side*.30,-.032,-.038);
   return ear;
  });
  this.hands=[-1,1].map(()=>shape(this.body,sphere,skin,.142,.142,.142));
  const shorts=toonMaterial(3,this.kit);
  this.legs=[-1,1].map(()=>({
   foot:new THREE.Vector3(),
   thigh:shape(this.rig,legGeometry,shorts,.126,1,.128),
   shin:shape(this.rig,shinGeometry,this.shinMaterial,.091,1,.091),
  }));
  this.hip=new THREE.Vector3();
  this.knee=new THREE.Vector3();
  this.axis=new THREE.Vector3();
  this.pose=new Float32Array(ready);
  this.target=new Float32Array(ready);
  this.poseSpeed=new Float32Array(ready.length);
  this.pace=0;
  this.stepAngle=0;
  this.sway=0;
  this.bank=0;
  this.nod=0;
  this.impact=new THREE.Vector3();
  this.reach=new THREE.Vector3();
  this.airborne=false;
  this.launchSpeed=8;
 }
 setUniform(team,athleteId,libero){
  if(this.team===team&&this.athleteId===athleteId&&this.libero===libero)return;
  this.team=team;
  this.athleteId=athleteId;
  this.libero=libero;
  this.kit.kitPrimary.value.set(libero?(team.libero??'#eef4ff'):team.primary);
  this.kit.kitTrim.value.set(libero?team.primary:team.secondary);
  this.kit.kitShorts.value.set(team.secondary).lerp(ink,.64);
  const tone=athleteById(athleteId)?.skin??'#c88c64';
  this.skin.color.set(tone);
  this.shinMaterial.color.copy(this.skin.color);
  const face=faceFor(athleteId,this.inCourt);
  this.head.material.map=face.texture;
  this.hair.visible=!!face.geometry;
  if(face.geometry)this.hair.geometry=this.hair.outline.geometry=face.geometry;
  this.hair.material.color.set(face.hair);
 }
 update(p,{dt,time,flight,clock,warmup=false,frozenHit=false,jumpCharge=0,attackCharge=0}){
  const airborne=p.y>.025;
  if(airborne&&!this.airborne)this.launchSpeed=Math.max(1,p.vy);
  this.airborne=airborne;
  const action=p.actionTime>0?p.actionPose:null;
  const justHit=flight?.playerId===p.id&&clock-flight.started<.56;
  const attacking=action==='attack'&&justHit&&flight.kind==='attack';
  const serving=action==='serve';
  const blocking=action==='block'||airborne&&Math.abs(p.x)<1.58&&flight?.team!==p.team&&flight?.kind==='attack';
  const jump=p.jumpProgress??unit((this.launchSpeed-p.vy)/(2*this.launchSpeed));
  const diveState=p.hitHold?.dive??p.dive;
  let facing=warmup||diveState?p.facing:p.team?Math.PI:0;
  if(p.action==='serve-ready'||p.action==='serve-walk')facing=p.serveFacing??facing;
  if((attacking||serving)&&justHit)facing=Math.atan2(flight.target.z-p.z,flight.target.x-p.x);
  else if(p.action==='run'&&!action&&!airborne&&p.jumpProgress==null)facing=p.facing;
  if(p.recoil&&!diveState)facing=p.recoil.facing;
  const turn=Math.PI/2-facing-this.root.rotation.y;
  const delta=Math.atan2(Math.sin(turn),Math.cos(turn));
  const running=p.action==='run'&&!action&&!airborne&&p.jumpProgress==null;
  // Sweep through the contact pose during hit stop without delaying the simulation.
  if(this.woundUp&&!attackCharge&&(attacking||serving))this.strikeStart=time;
  this.woundUp=attackCharge>0;
  if(!attacking&&!serving)this.strikeStart=null;
  const swingThrough=this.strikeStart==null?1:unit((time-this.strikeStart)/.085);
  const reset=(frozenHit&&swingThrough===1)||this.lastAnim===undefined||dt>.15;
  const travel=Math.max(0,(p.anim??0)-(this.lastAnim??0));
  this.lastAnim=p.anim??0;
  // Simulation ticks at 60 Hz. Smooth distance before clamping for faster displays.
  const pace=running?(reset?1:travel/Math.max(.001,dt*4.6)):0;
  this.pace=mix(this.pace,pace,reset?1:1-Math.exp(-dt*15));
  const step=(p.anim??0)*3.45;
  this.stepAngle=mix(this.stepAngle,step,reset||!running?1:1-Math.exp(-dt*72));
  this.bank=mix(this.bank,running?Math.sin(delta)*unit(this.pace):0,reset?1:1-Math.exp(-dt*11));
  this.root.rotation.y+=delta*(reset?1:1-Math.exp(-dt*(running?16:12)));

  const t=unit(1-p.actionTime/.55),target=this.target;
  const rolling=diveState?.roll||action==='roll';
  const phase=diveState?.roll?diveState.progress:t;
  if(rolling)sample(rollMotion,phase,target);
  else if(diveState?.contact&&frozenHit)target.set(dive);
  else if(p.recoil)sample(recoilMotion,p.recoil.progress+p.recoil.groundTime,target);
  else if(p.blockShift!=null){
   const extension=Math.sin(Math.PI*unit(jump));
   for(let i=0;i<target.length;i++)target[i]=mix(wall[i],press[i],extension);
   // Local X points to screen left when facing the net.
   target[3]-=p.blockShift/modelScale;
   target[6]-=p.blockShift/modelScale;
   target[4]-=p.blockShift*.17;
   target[7]+=p.blockShift*.17;
  }
  else if(action==='swing')sample(swingMotion,t,target);
  else if(attacking)sample(spikeMotion,t,target);
  else if(action==='windup')sample(p.action==='jump-serve'?windupMotion:standingMotion,unit(1-p.actionTime/.85),target);
  else if(serving)sample(serveMotion,t,target);
  else if(action==='pass')sample(passMotion,t,target);
  else if(action==='set')sample(p.action==='Lançamento'?tossMotion:setMotion,p.action==='Lançamento'?unit(1-p.actionTime/.35):t,target);
  else if(action==='dive')sample(diveMotion,t,target);
  else if(blocking&&justHit&&flight.kind==='block')sample(blockContact,t,target);
  else if(airborne||p.jumpProgress!=null)sample(blocking?blockMotion:jumpMotion,jump,target);
  else if(p.action==='serve-ready'||p.action==='serve-walk'){
   target.set(serveHold);
   if(p.role==='Dupla'){
    target[3]=-.62;target[4]=.12;target[5]=.32;
   }
   if(p.action==='serve-walk'){
    const step=Math.sin(p.anim*3.7);
    target[10]+=.19*Math.max(0,step);target[11]+=.32*step;
    target[13]+=.19*Math.max(0,-step);target[14]-=.32*step;
    target[8]-=.25*step;
   }
  }
  else if(running){
   gait(target,this.stepAngle,.34+.66*unit(this.pace));
  }else{
   const breath=time*3.45+p.id*1.71;
   target.set(ready);
   target[0]+=.025*Math.sin(breath);
   target[1]+=.023*Math.sin(breath-.55);
   target[2]+=.044*Math.sin(breath*.53);
   target[4]+=.034*Math.sin(breath-.88);
   target[7]+=.034*Math.sin(breath-1.1);
  }
  // Let the feet trail a takeoff and settle under the body before landing.
  if(airborne&&!action&&!diveState&&!p.recoil&&p.blockShift==null){
   const arc=Math.sin(Math.PI*unit(jump));
   target[11]-=.11*arc;
   target[14]-=.17*arc;
   target[10]+=.064*arc;
  }
  // Plant the feet independently of the hitting arm, so both holds can overlap.
  const bend=smooth(jumpCharge);
  const wind=smooth(unit(attackCharge*1.5));
  const tension=Math.max(smooth(unit((jumpCharge-.9)*10)),wind);
  if(bend||wind){
   const breath=Math.sin(time*6.5),tremor=Math.sin(time*55)+.45*Math.sin(time*79);
   if(bend){
    for(let i=0;i<target.length;i++){
     const weight=running&&i>=9?bend*.35:bend;
     target[i]=mix(target[i],crouch[i],weight);
    }
   }
   if(wind){
    target[1]=mix(target[1],cocked[1],wind*(1-bend));
    target[2]=mix(target[2],cocked[2],wind);
    for(let i=3;i<9;i++)target[i]=mix(target[i],cocked[i],wind);
    target[6]+=.044*tremor*wind;
    target[7]+=.035*Math.sin(time*62)*wind;
   }
   target[0]+=tension*(.034*breath+.027*tremor);
   target[1]+=tension*.036*Math.sin(time*6.5-.7);
   target[2]+=tension*.036*Math.sin(time*59);
  }
  const snap=(attacking||serving||action==='swing')&&t<.11;
  if(reset){
   this.pose.set(target);
   this.poseSpeed.fill(0);
  }else{
   followPose(this.pose,this.poseSpeed,target,0,3,snap?94:running?43:37,dt);
   followPose(this.pose,this.poseSpeed,target,3,9,snap?110:running?48:39,dt);
   followPose(this.pose,this.poseSpeed,target,9,15,running?70:38,dt);
  }
  const [height,lean,twist]=this.pose;
  const sway=running ? .067*Math.cos(this.stepAngle-.5)*unit(this.pace):
   !action&&!airborne&&!p.recoil ? .022*Math.sin(time*1.9+p.id):0;
  this.sway=mix(this.sway,sway,reset?1:1-Math.exp(-dt*19));
  this.nod=mix(this.nod,lean,reset?1:1-Math.exp(-dt*14));
  this.body.position.x=this.sway+.08*this.bank;
  this.body.position.y=height+.048+.17*unit((height-.31)/.34);
  this.body.rotation.set(lean,twist,-twist*.2-this.sway-.22*this.bank);
  const compression=unit((.65-height)*3+Math.max(0,lean)*.32);
  const stretch=unit((height-.65)*5);
  this.trunk.scale.set(.255*(1+.17*compression-.07*stretch),.333*(1-.25*compression+.16*stretch),.205);
  this.headPivot.position.y=.68-.062*compression+.046*stretch;
  this.headPivot.rotation.set(-lean*.68+this.nod*.27-(this.inCourt?.19:0),-twist*.49+.19*this.bank,twist*.16+this.sway*.65);
  if(p.recoil){
   const {progress,groundTime}=p.recoil;
   const limp=smooth(unit(progress*2))*(1-smooth(unit((groundTime-.72)/.24)));
   this.headPivot.rotation.set(.12*limp,limp*(.58+.22*Math.sin(progress*12)),.28*limp);
  }
  this.hands[0].position.fromArray(this.pose,3);
  this.hands[1].position.fromArray(this.pose,6);
  this.body.updateMatrix();
  for(const [index,{foot,thigh,shin}] of this.legs.entries()){
   foot.fromArray(this.pose,9+3*index);
   foot.x=foot.x*.85+(index?1:-1)*.035*compression;
   foot.y-=.084;
   const hip=this.hip.set(index?.115:-.115,-this.trunk.scale.y*.62,0).applyMatrix4(this.body.matrix);
   const knee=this.knee.lerpVectors(hip,foot,.45);
   knee.z+=.05+.19*compression+.15*Math.max(0,foot.y-.11);
   knee.y+=.055*Math.max(0,-foot.z);
   connect(thigh,knee,hip,this.axis);
   connect(shin,foot,knee,this.axis);
  }
  // Rotate the tucked athlete around the hips in the local direction of travel.
  this.rig.rotation.set(0,0,0);
  this.rig.position.set(0,0,0);
  if(rolling){
   const angle=2*Math.PI*smooth(unit((phase-.31)/.62));
   this.rig.rotation.set(angle,0,-.68*Math.sin(angle*.5),'ZXY');
   const pivot=.74;
   this.rig.position.set(0,-pivot,0).applyQuaternion(this.rig.quaternion);
   this.rig.position.y+=pivot;
   // Keep the crown above the sand as the shoulders roll over.
   const head=this.axis.copy(this.headPivot.position).applyMatrix4(this.body.matrix)
    .applyQuaternion(this.rig.quaternion).add(this.rig.position);
   this.rig.position.y+=Math.max(0,.385-head.y-p.y/modelScale);
  }
  if((attacking||serving)&&justHit&&t<.24){
   const ball=this.impact.copy(flight.origin);
   this.body.worldToLocal(ball);
   const reach=ball.clampLength(0,1.58/modelScale);
   const hand=this.hands[1].position;
   hand.lerp(reach,(1-smooth(t/.24))*.97);
   if(swingThrough<1){
    const arc=Math.sin(Math.PI*swingThrough);
    hand.x=mix(cocked[6],hand.x,swingThrough)+.27*arc;
    hand.y=mix(cocked[7],hand.y,swingThrough)+.49*arc;
    hand.z=mix(cocked[8],hand.z,swingThrough);
   }
  }
  if(diveState){
   const {dx,dz,contact,elapsed}=diveState;
   const release=contact?smooth(unit(1-(elapsed-contact.elapsed)/.12)):0;
   const weight=contact?release:smooth(unit(elapsed/.12))*(1-smooth(unit((elapsed-.35)/.24)))*
    (rolling?1-smooth(unit((phase-.16)/.12)):1);
   if(contact&&elapsed-contact.elapsed<.12)this.reach.set(contact.x,Math.max(.15,contact.y-.17),contact.z);
   else this.reach.set(p.x+dx*.67,.25,p.z+dz*.67);
   this.body.worldToLocal(this.reach);
   this.hands.forEach((hand,index)=>{
    this.impact.copy(this.reach).x+=index?.14:-.14;
    hand.position.lerp(this.impact,weight);
   });
  }
  for(const [index,hand] of this.hands.entries()){
   const position=hand.position,torso=this.trunk.scale;
   const vertical=Math.max(0,Math.abs(position.y)-torso.y*.74)/.24;
   const clearance=Math.sqrt(Math.max(0,1-vertical*vertical));
   const horizontal=Math.hypot(position.x/(torso.x+.18),position.z/(torso.z+.18));
   if(horizontal<clearance){
    if(horizontal<.001)position.x=(index?1:-1)*clearance*(torso.x+.18);
    else{
     position.x*=clearance/horizontal;
     position.z*=clearance/horizontal;
    }
   }
   const reach=unit((position.length()-.55)*1.25);
   hand.rotation.x=position.z*.42;
   hand.scale.set(.141*(1-.12*reach),.141*(1+.37*reach),.141);
  }
 }
}
