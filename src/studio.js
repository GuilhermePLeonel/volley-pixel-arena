import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {BallModel} from './court-art.js';
import {PlayerModel} from './player-model.js';
import {athletesForRole} from './roster.js';
import {homeTeam,opponents} from './teams.js';
import {ballClips,ballPreview,playerClips,playerPreview} from './studio-motion.js';

const $=id=>document.getElementById(id);
const viewport=$('viewport');
const roles={
 Ponteiro:'attack',Central:'block',Oposto:'serve',Levantador:'set','Líbero':'pass',
};
const teams=[homeTeam,...opponents];
const movementKeys=new Set(['w','a','s','d','arrowup','arrowleft','arrowdown','arrowright']);
const seconds=new Intl.NumberFormat('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const center={x:0,z:0,facing:0};
let renderer;
try{
 renderer=new THREE.WebGLRenderer({antialias:true});
}catch{
 $('status').hidden=false;
 $('status').textContent='A prévia 3D precisa de WebGL habilitado.';
 throw new Error('WebGL indisponível');
}
renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
viewport.prepend(renderer.domElement);
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x222630);
scene.fog=new THREE.Fog(0x222630,12,30);
const camera=new THREE.PerspectiveCamera(41,1,.08,60);
const orbit=new OrbitControls(camera,renderer.domElement);
orbit.enableDamping=true;
orbit.enablePan=false;
orbit.mouseButtons.RIGHT=null;
orbit.maxPolarAngle=Math.PI*.48;

scene.add(new THREE.HemisphereLight(0xfff4e4,0x505b77,1.85));
const keyLight=new THREE.DirectionalLight(0xffebd6,2.1);
keyLight.position.set(5,8,6);
scene.add(keyLight);
const rim=new THREE.DirectionalLight(0xcadfff,.82);
rim.position.set(-5,3,-4);
scene.add(rim);
const floor=new THREE.Mesh(new THREE.PlaneGeometry(32,32),
 new THREE.MeshStandardMaterial({color:0x41434a,roughness:.92}));
floor.rotation.x=-Math.PI/2;
scene.add(floor);
const grid=new THREE.GridHelper(14,28,0x79777a,0x535761);
grid.position.y=.003;
scene.add(grid);

const model=new PlayerModel(),ball=new BallModel();
scene.add(model.root,ball.root);
const modelScale=model.root.scale.x;
const playerShadow=groundDisc(new THREE.CircleGeometry(.40,32),0x13161b,.32);
const ballShadow=groundDisc(new THREE.CircleGeometry(.23,24),0x13161b,.36);
const targetRing=groundDisc(new THREE.RingGeometry(.20,.25,36),0xffad61,1);

function groundDisc(geometry,color,opacity){
 const mesh=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({color,opacity,transparent:true,depthWrite:false}));
 mesh.rotation.x=-Math.PI/2;
 scene.add(mesh);
 return mesh;
}

let mode='player',role='Ponteiro',clip='idle',playing=true;
let origin={...center},preview=playerPreview(clip,origin),time=0,frameState=preview.sample(0);
let snap=true,walking=null;
let placedBall=null;
const keys=new Set(),forward=new THREE.Vector3(),right=new THREE.Vector3(),direction=new THREE.Vector3();
const reachTarget=new THREE.Vector3(),reachOffset=new THREE.Vector3();
const aimRay=new THREE.Raycaster(),pointer=new THREE.Vector2(),plane=new THREE.Plane(new THREE.Vector3(0,1,0),0);

function currentClips(){return mode==='player'?playerClips:ballClips}
function options(list,container){
 container.replaceChildren(...list.map(({id,name})=>new Option(name,id)));
}
function choices(list,container,selected,choose){
 container.replaceChildren(...list.map(([id,label])=>{
  const button=document.createElement('button');
  button.type='button';
  button.textContent=label;
  button.dataset.choice=id;
  button.setAttribute('aria-pressed',String(id===selected));
  button.addEventListener('click',()=>choose(id));
  return button;
 }));
}
function updateSubject(){
 const athlete=$('athlete').selectedOptions[0];
 const team=teams.find(team=>team.id===$('team').value);
 $('subject').textContent=mode==='player'?athlete.textContent:'Bola de vôlei';
 $('subject-detail').textContent=mode==='player'?role+' · '+team.name:'Painéis amarelos e azuis';
 model.setUniform(team,athlete.value,role==='Líbero');
}
function chooseRole(next,demonstrate=true){
 role=next;
 options(athletesForRole(role),$('athlete'));
 choices(Object.keys(roles).map(name=>[name,name]),$('roles'),role,chooseRole);
 updateSubject();
 if(demonstrate)setMotion(roles[role]);
}
function framing(){
 if(mode==='ball')return clip==='spin'?'ball':'court';
 if(clip==='idle')return 'portrait';
 if(clip==='dive'||clip==='roll')return 'defense';
 return ['jump','block','attack','serve'].includes(clip)?'air':'court';
}
function resetCamera(){
 const views={
  ball:{target:1.08,position:[1.2,1.74,1.64],min:.69,max:6},
  portrait:{target:.86,position:[3.15,2.20,3.16],min:1.7,max:15},
  air:{target:2.45,position:[6.55,5.25,6.25],min:2.2,max:17},
  defense:{target:.88,position:[6.5,4.5,7.6],min:2.2,max:17},
  court:{target:1.52,position:[5.5,4.15,5.4],min:2.2,max:17},
 };
 const view=views[framing()];
 const anchor=mode==='player'?{...origin}:center;
 if(framing()==='defense'){
  const end=preview.sample(preview.duration).player;
  anchor.x=(anchor.x+end.x)/2;anchor.z=(anchor.z+end.z)/2;
 }
 const [x,y,z]=view.position;
 orbit.target.set(anchor.x,view.target,anchor.z);
 camera.position.set(anchor.x+x,y,anchor.z+z);
 orbit.minDistance=view.min;
 orbit.maxDistance=view.max;
 orbit.update();
}
function setPlaying(on){
 playing=on;
 $('play').textContent=on?'Pausar':'Reproduzir';
}
function setMotion(next,{from=null,point=null}={}){
 const previousFraming=framing();
 clip=next;
 if(from)origin={...from};
 preview=mode==='ball'?ballPreview(clip):playerPreview(clip,origin,point??undefined,Boolean(point));
 time=0;
 snap=true;
 if(point)$('loop').checked=false;
 walking=null;
 $('time').max=preview.duration;
 $('time').value=0;
 for(const button of $('motions').children)button.setAttribute('aria-pressed',String(button.dataset.choice===clip));
 setPlaying(true);
 if(previousFraming!==framing()||point)resetCamera();
}
function showMode(next){
 mode=next;
 origin={...center};
 placedBall=null;
 keys.clear();
 const playerMode=mode==='player';
 $('player-settings').hidden=$('proportions').hidden=!playerMode;
 document.querySelectorAll('[data-mode]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.mode===mode)));
 $('guide').textContent=playerMode?
  'Arraste para girar · WASD ou setas para mover · Clique direito para mergulhar na direção do movimento · Shift + clique para posicionar a bola.':
  'Arraste para girar · Roda do mouse para zoom · Use a linha do tempo para inspecionar a bola durante o voo.';
 clip=playerMode?'idle':'spin';
 choices(Object.entries(currentClips()).map(([id,motion])=>[id,motion.label]),$('motions'),clip,
  id=>setMotion(id,mode==='player'?{from:center}:undefined));
 updateSubject();
 setMotion(clip);
 resetCamera();
}

function floorPoint(event){
 const bounds=renderer.domElement.getBoundingClientRect();
 pointer.set((event.clientX-bounds.left)/bounds.width*2-1,1-(event.clientY-bounds.top)/bounds.height*2);
 aimRay.setFromCamera(pointer,camera);
 const target=aimRay.ray.intersectPlane(plane,new THREE.Vector3());
 if(!target)return null;
 target.x=THREE.MathUtils.clamp(target.x,-5.5,5.5);
 target.z=THREE.MathUtils.clamp(target.z,-5.5,5.5);
 return target;
}

renderer.domElement.addEventListener('contextmenu',event=>event.preventDefault());
renderer.domElement.addEventListener('pointerdown',event=>{
 viewport.focus({preventScroll:true});
 if(event.button===2&&mode==='player'){
  event.preventDefault();
  const p=frameState.player??center;
  const heading=movementDirection();
  const facing=heading?Math.atan2(heading.z,heading.x):p.facing;
  const target=placedBall??{x:p.x+Math.cos(facing)*2.25,z:p.z+Math.sin(facing)*2.25};
  keys.clear();
  setMotion(Math.random()<.5?'roll':'dive',{from:{x:p.x,z:p.z,facing},point:target});
 }else if(event.button===0&&event.shiftKey&&mode==='player'){
  placedBall=floorPoint(event);
 }
});
viewport.addEventListener('keydown',event=>{
 const key=event.key.toLowerCase();
 if(mode==='player'&&movementKeys.has(key)){
  event.preventDefault();
  keys.add(key);
 }
});
window.addEventListener('keyup',event=>keys.delete(event.key.toLowerCase()));
viewport.addEventListener('blur',()=>keys.clear());
window.addEventListener('blur',()=>keys.clear());

function movementDirection(){
 const x=Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft'));
 const z=Number(keys.has('w')||keys.has('arrowup'))-Number(keys.has('s')||keys.has('arrowdown'));
 if(x===0&&z===0)return null;
 camera.getWorldDirection(forward);
 forward.y=0;
 forward.normalize();
 right.crossVectors(forward,camera.up);
 return direction.copy(forward).multiplyScalar(z).addScaledVector(right,x).normalize();
}
function walk(dt){
 const direction=movementDirection();
 if(!direction){
  if(walking)setMotion('idle',{from:walking});
  return null;
 }
 if(!walking){
  const p=frameState.player??center;
  walking={x:p.x,z:p.z,facing:p.facing,anim:0};
 }
 const distance=4.2*dt;
 walking.x=THREE.MathUtils.clamp(walking.x+direction.x*distance,-5,5);
 walking.z=THREE.MathUtils.clamp(walking.z+direction.z*distance,-5,5);
 walking.facing=Math.atan2(direction.z,direction.x);
 walking.anim+=distance;
 return {...walking,id:0,team:0,y:0,vy:0,action:'run',actionTime:0};
}

options(teams,$('team'));
chooseRole(role,false);
showMode(mode);
document.querySelectorAll('[data-mode]').forEach(button=>button.addEventListener('click',()=>showMode(button.dataset.mode)));
$('athlete').addEventListener('change',updateSubject);
$('team').addEventListener('change',updateSubject);
$('camera').addEventListener('click',resetCamera);
$('play').addEventListener('click',()=>{
 if(!playing&&time>=preview.duration){time=0;snap=true;}
 setPlaying(!playing);
});
$('replay').addEventListener('click',()=>{time=0;snap=true;setPlaying(true);});
$('time').addEventListener('pointerdown',()=>setPlaying(false));
$('time').addEventListener('input',()=>{time=$('time').valueAsNumber;snap=true;setPlaying(false);});
$('reset-shape').addEventListener('click',()=>{
 $('scale').value=$('head').value='100';
});

const resize=new ResizeObserver(()=>{
  const width=viewport.clientWidth,height=viewport.clientHeight;
  if(!width||!height)return;
  renderer.setSize(width,height,false);
  camera.aspect=width/height;
  camera.updateProjectionMatrix();
});
resize.observe(viewport);

let last=performance.now();
renderer.setAnimationLoop(now=>{
 const dt=Math.min((now-last)/1000,.06);
 last=now;
 const pace=Number($('speed').value);
 const manual=mode==='player'?walk(dt):null;
 if(playing&&!manual){
  time+=dt*pace;
  if(time>=preview.duration){
   if($('loop').checked){time%=preview.duration;snap=true;}
   else{time=preview.duration;setPlaying(false);}
  }
  $('time').value=time;
 }
 frameState=manual?{player:manual}:preview.sample(time);
 const {player,ball:ballState,flight,marker,reach,status=''}=frameState;
 model.root.visible=playerShadow.visible=Boolean(player);
 if(player){
  const scale=$('scale').valueAsNumber,head=$('head').valueAsNumber;
  $('scale-value').textContent=scale+'%';
  $('head-value').textContent=head+'%';
  model.root.scale.setScalar(modelScale*scale/100);
  model.headPivot.scale.setScalar(head/100);
  model.root.position.set(player.x,player.y+.045,player.z);
  model.update(player,{dt:dt*pace,time,clock:time,flight,warmup:true,frozenHit:snap});
  if(reach?.strength){
   reachOffset.set(reach.point.x-player.x,0,reach.point.z-player.z).clampLength(0,.79);
   reachTarget.set(player.x+reachOffset.x,Math.max(.16,reach.point.y-.17),player.z+reachOffset.z);
   model.body.worldToLocal(reachTarget);
   model.hands.forEach((hand,index)=>{
    reachOffset.copy(reachTarget);
    reachOffset.x+=index?.13:-.13;
    hand.position.lerp(reachOffset,reach.strength);
   });
  }
  playerShadow.position.set(player.x,.012,player.z);
  playerShadow.material.opacity=.32/(1+player.y*.56);
 }
 ball.root.visible=ballShadow.visible=Boolean(ballState);
 if(ballState){
  ball.update(ballState,time,mode==='ball'&&clip==='spin');
  ballShadow.position.set(ballState.x,.014,ballState.z);
  ballShadow.material.opacity=.37/(1+ballState.y*.67);
 }
 const location=marker??placedBall;
 targetRing.visible=Boolean(location);
 if(location)targetRing.position.set(location.x,.019,location.z);
 if($('status').textContent!==status)$('status').textContent=status;
 $('status').hidden=!status;
 $('seconds').value=seconds.format(time)+' s';
 snap=false;
 orbit.update();
 renderer.render(scene,camera);
});
