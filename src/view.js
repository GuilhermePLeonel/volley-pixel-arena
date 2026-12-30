import {BEACH_WIDTH} from './physics.js';
import {beachArt} from './beach-art.js';
import {CourtNet} from './net.js';
import {PowerEffects} from './power-effects.js';
import {PlayerAura} from './player-aura.js';
import {PlayerModel} from './player-model.js';
import xandaoSprite from './assets/xandao-quadra.png';
import {TacticalOverlay} from './tactical-debug.js';
import * as THREE from 'three';
import {Stands} from './stands.js';
import {BallModel,addRefereeStand} from './court-art.js';
import coachCelebration from './assets/jefferson-reaction.webp';
import crowdAtlas from './assets/torcida-atletas.webp';
import coachSprite from './assets/atletas/jefferson.webp';
import crestUrl from './assets/atletica-financas.webp';
import {crowdUniforms} from './sprite-variants.js';
import {athletes} from './roster.js';
import {mountGym,venueLooks} from './supercopa/venues.js';
const mat=(c)=>new THREE.MeshStandardMaterial({color:c,roughness:.85});
const uniformKey=(athleteId,team,alternate)=>team.id+':'+athleteId+':'+alternate;
const loader=new THREE.TextureLoader();
const previewSegments=24;
const fanIds=athletes.map(athlete=>athlete.id).sort();
const whiteFans=new Set(athletes.filter(athlete=>athlete.role==='Líbero').map(athlete=>fanIds.indexOf(athlete.id)));
async function loadTexture(url){
 const texture=await loader.loadAsync(url);
 await texture.image.decode();
 texture.colorSpace=THREE.SRGBColorSpace;
 return texture;
}

async function loadSprite(url){
 const texture=await loadTexture(url);
 texture.magFilter=THREE.NearestFilter;
 texture.minFilter=THREE.NearestFilter;
 return texture;
}

async function loadAssets(tasks,report){
 let ready=0;
 let reporting=true;
 report(ready,tasks.length);
 try{
  await Promise.all(tasks.map(async load=>{
   await load();
   if(reporting)report(++ready,tasks.length);
  }));
 }finally{
  reporting=false;
 }
}

export class View{
 async prepareMatch(game,report){
  if(game.beach||this.stands){report(1,1);return}
  const art={};
  await loadAssets([
   async ()=>{art.fans=await loadSprite(crowdAtlas)},
   async ()=>{art.coachIdle=await loadSprite(coachSprite)},
   async ()=>{art.xandao=await loadSprite(xandaoSprite)},
   async ()=>{art.coachCheer=await loadSprite(coachCelebration)},
   async ()=>{art.crest=await loadTexture(crestUrl)},
  ],report);
  this.fans=art.fans.image;
  this.coachIdle=art.coachIdle;
  this.xandao=art.xandao;
  this.coachCheer=art.coachCheer;
  this.stands=new Stands(this.indoor,art.crest);
  this.coaches=[0,1].map(side=>this.makeCoach(side));
  addRefereeStand(this.indoor,(...args)=>this.indoorBox(...args));
 }

 constructor(host,players){
  this.host=host;
  this.scene=new THREE.Scene();
  this.scene.background=new THREE.Color(0x101010);
  this.camera=new THREE.PerspectiveCamera(38,1,.1,120);
  this.camera.position.set(-27,20,.01);
  this.camera.lookAt(0,0,0);
  this.cameraYaw=0;
  this.lastRender=performance.now();
  const canvas=document.createElement('canvas');
  const mobile=matchMedia('(pointer: coarse)').matches;
  const context=canvas.getContext('webgl2',{antialias:!mobile,alpha:true})||
   canvas.getContext('webgl2',{antialias:false,powerPreference:'low-power'});
  if(!context)throw new Error('WebGL 2 indisponível');
  this.renderer=new THREE.WebGLRenderer({canvas,context});
  this.renderer.setPixelRatio(Math.min(devicePixelRatio,mobile?1.25:1.5));
  this.renderer.shadowMap.enabled=true;
  this.renderer.shadowMap.type=THREE.BasicShadowMap;
  host.appendChild(this.renderer.domElement);
  this.scene.add(new THREE.HemisphereLight(0xf5f3ef,0x574132,2));
  const light=new THREE.DirectionalLight(0xfff2df,2.3);
  light.position.set(-6,20,9);
  light.castShadow=true;
  light.shadow.mapSize.set(1024,1024);
  Object.assign(light.shadow.camera,{left:-16,right:16,top:16,bottom:-16});
  this.scene.add(light);
  this.indoor=new THREE.Group();
  this.scene.add(this.indoor);
  this.buildCourt();
  this.tacticalOverlay=new TacticalOverlay(this.scene);
  this.coaches=[];
  this.uniforms=new Map();
  this.rivalCoachFrames=new Map();
  this.passRing=new THREE.Mesh(new THREE.RingGeometry(.68,.75,48),new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide}));
  this.passRing.rotation.x=-Math.PI/2;
  this.scene.add(this.passRing);
  this.playerMeshes=players.map(()=>this.makePlayer());
  this.ballModel=new BallModel();
  this.ball=this.ballModel.mesh;
  this.scene.add(this.ballModel.root);
  this.powerEffects=new PowerEffects(this.scene,this.ball.geometry.parameters.radius);
  this.createWarmupArt();
  this.ballShadow=this.shadow(.3);
  this.createSetIndicator();
  this.aim=new THREE.Mesh(new THREE.RingGeometry(.3,.38,32),new THREE.MeshBasicMaterial({color:0xfff4e7,side:THREE.DoubleSide,transparent:true,opacity:.8}));
  this.aim.rotation.x=-Math.PI/2;
  this.aim.position.y=.035;
  this.scene.add(this.aim);
  this.rivalAim=new THREE.Group();
  const red=new THREE.MeshBasicMaterial({color:0xef163c,side:THREE.DoubleSide});
  const white=new THREE.MeshBasicMaterial({color:0xfff6e5,side:THREE.DoubleSide});
  for(const material of [red,white]){
   material.transparent=true;
   material.depthTest=false;
   material.depthWrite=false;
   material.opacity=.45;
  }
  const ring=new THREE.Mesh(new THREE.RingGeometry(.39,.51,40),red);
  const rim=new THREE.Mesh(new THREE.RingGeometry(.51,.56,40),white);
  const dot=new THREE.Mesh(new THREE.CircleGeometry(.105,16),red);
  this.landingInk=red;
  this.rivalAim.add(ring,rim,dot);
  this.rivalAim.renderOrder=20;
  this.rivalAim.rotation.x=-Math.PI/2;
  this.rivalAim.visible=false;
  this.scene.add(this.rivalAim);
  const previewGeometry=new THREE.BufferGeometry();
  previewGeometry.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array((previewSegments+1)*3),3));
  previewGeometry.setDrawRange(0,0);
  this.line=new THREE.Line(previewGeometry,new THREE.LineBasicMaterial({color:0xfff4e7,transparent:true,opacity:.55}));
  this.line.frustumCulled=false;
  this.scene.add(this.line);
  this.ray=new THREE.Raycaster();
  this.plane=new THREE.Plane(new THREE.Vector3(0,1,0),0);
  this.resize();
  window.addEventListener('resize',()=>this.resize());
 }
 createSetIndicator(){
  this.setArea=new THREE.Group();let disc=new THREE.Mesh(new THREE.CircleGeometry(.95,32),new THREE.MeshBasicMaterial({color:0x49e77c,transparent:true,opacity:.28,depthWrite:false,side:THREE.DoubleSide}));disc.rotation.x=-Math.PI/2;this.setArea.add(disc);let edge=new THREE.Mesh(new THREE.RingGeometry(.91,.98,32),new THREE.MeshBasicMaterial({color:0x88ffab,transparent:true,opacity:.88,side:THREE.DoubleSide,depthWrite:false}));edge.rotation.x=-Math.PI/2;edge.position.y=.01;this.setArea.add(edge);this.setArea.visible=false;this.scene.add(this.setArea);
  this.setLabelCanvas=document.createElement('canvas');this.setLabelCanvas.width=256;this.setLabelCanvas.height=64;this.setLabelTexture=this.texture(this.setLabelCanvas);this.setLabel=new THREE.Sprite(new THREE.SpriteMaterial({map:this.setLabelTexture,transparent:true,depthWrite:false,depthTest:false}));this.setLabel.scale.set(2.6,.65,1);this.setLabel.renderOrder=15;this.setLabel.visible=false;this.scene.add(this.setLabel);this.setLabelText='';
 }
 updateSetIndicator(game){let target=game.setTarget,player=target&&game.players.find(p=>p.id===target.playerId);let visible=!!(target&&player&&game.ball.live);this.setArea.visible=visible;this.setLabel.visible=visible;if(!visible)return;this.setArea.position.set(target.x,.105,target.z);this.setLabel.position.set(player.x,player.y+1.95,player.z);let name=player===game.controlled&&!game.liberoOff?'PARA VOCÊ':(player.team===0?'':'RIVAL · ')+(game.playerName(player)??(player.role+' #'+(player.index+1))).toUpperCase();if(name!==this.setLabelText){this.setLabelText=name;let c=this.setLabelCanvas,x=c.getContext('2d');x.clearRect(0,0,c.width,c.height);x.fillStyle='rgba(14,49,31,.92)';x.fillRect(0,5,256,52);x.fillStyle='#89ffab';x.font='bold 25px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(name,128,32,242);this.setLabelTexture.needsUpdate=true}}
 rivalCoachFrame(athleteId,team,cheering){
  const atlas=this.uniforms.get(team.id);
  const column=fanIds.indexOf(athleteId);
  if(!atlas||column<0)return null;
  const key=uniformKey(athleteId,team,cheering);
  if(!this.rivalCoachFrames.has(key)){
   const canvas=document.createElement('canvas');
   const size=80;
   canvas.width=canvas.height=size;
   const row=Number(cheering);
   canvas.getContext('2d').drawImage(atlas.image,column*size,row*size,size,size,0,0,size,size);
   this.rivalCoachFrames.set(key,this.texture(canvas));
  }
  return this.rivalCoachFrames.get(key);
 }
 makeCoach(side){
  const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:this.coachIdle,transparent:true,depthWrite:false}));
  sprite.center.set(.5,.1);
  sprite.scale.set(1.7,1.95,1);
  sprite.position.set(side?7:-7,.1,side?6.1:-6.1);
  this.scene.add(sprite);
  return {sprite,reaction:0};
 }
 showCoachReaction(side,xandao){
  if(this.coaches[side])this.coaches[side].reaction=side===1&&xandao?2.3:1.7;
 }
 resetMatchArt(game){
  this.follow=null;this.cameraYaw=0;
  for(const coach of this.coaches)coach.reaction=0;
  if(game.beach)return;
  for(const team of game.teams){
   if(!this.uniforms.has(team.id))this.uniforms.set(team.id,this.texture(crowdUniforms(this.fans,team,whiteFans)));
  }
  this.stands.setSupporters(game.teams.map(team=>this.uniforms.get(team.id)),game.teams[1]);
  for(const texture of this.rivalCoachFrames.values())texture.dispose();
  this.rivalCoachFrames.clear();
 }
 updateCoaches(game,dt){
  this.coaches.forEach((coach,side)=>{
   if(game.training||game.beach){coach.sprite.visible=false;return;}
   coach.reaction=Math.max(0,coach.reaction-dt);
   const cheering=coach.reaction>0;
   const texture=side===0?(game.xandao?this.xandao:cheering?this.coachCheer:this.coachIdle):
    this.rivalCoachFrame(game.rivalRoster.coach,game.teams[1],cheering);
   coach.sprite.visible=!!texture;
   if(texture)coach.sprite.material.map=texture;
  });
 }
 createWarmupArt(){
  this.coachBubble=document.createElement('div');
  this.coachBubble.className='coach-speech';
  this.coachBubble.setAttribute('role','status');
  this.coachBubble.hidden=true;
  this.host.appendChild(this.coachBubble);
  this.stagePoint=new THREE.Vector3();
  this.warmupBalls=Array.from({length:3},()=>{
   const ball=this.ball.clone();ball.visible=false;this.scene.add(ball);return ball;
  });
 }
 updateWarmupArt(game,elapsed,dt){
  const warming=elapsed!==null;
  this.warmupBalls.forEach(ball=>ball.visible=warming);
  this.aim.visible=!warming;
  if(!warming)return;
  this.ball.visible=this.ballShadow.visible=false;
  for(let i=0;i<6;i++){
   const home=game.players[i],mesh=this.playerMeshes[i];
   const pair=i%3,side=i<3?-1:1;
   const x=-7.6+pair*2.5,z=side*3.6;
   const cycle=(elapsed+pair*.23)%1.8;
   const phase=(cycle%.9)/.9;
   const from=cycle<.9?-1:1;
   const returning=side!==from;
   const contacting=returning?phase>.82:phase<.20;
   const jump=contacting?.1*Math.sin(Math.PI*(returning?(phase-.82)/.18:phase/.20)):0;
   mesh.model.root.position.set(x,.1+jump,z);
   mesh.shadow.position.set(x,.1,z);
   mesh.marker.visible=false;
   mesh.model.update({...home,action:contacting?'set':'idle',actionPose:'set',
    actionTime:contacting?.4:0,facing:-side*Math.PI/2},{dt,time:elapsed,warmup:true});
   if(i<3){
    const ball=this.warmupBalls[pair];
    ball.position.set(x,1.35+Math.sin(phase*Math.PI)*1.7,from*3.6*(1-2*phase));
    ball.rotation.set(elapsed*3,0,.31);
   }
  }
 }
 projectStage(position,dx,dy,width,height){
  const point=this.stagePoint.copy(position).applyMatrix4(this.camera.matrixWorldInverse);
  point.x+=dx;point.y+=dy;
  point.applyMatrix4(this.camera.projectionMatrix);
  return {x:(point.x+1)*width/2,y:(1-point.y)*height/2};
 }
 updateCoachSpeech(game,warming){
  const text=warming?'Aquecimento até o GN\nficar sóbrio!':
   game.xandao&&this.coaches[1].reaction>0?'Se tivesse feito o que eu pedi,\nnão teria perdido a Supercopa':'';
  const bubble=this.coachBubble;
  bubble.hidden=!text;
  if(!text)return;
  if(bubble.textContent!==text)bubble.textContent=text;
  const width=this.host.clientWidth,height=this.host.clientHeight;
  const w=bubble.offsetWidth,h=bubble.offsetHeight;
  const margin=14,gap=34;
  const clamp=(value,min,max)=>Math.max(min,Math.min(value,max));
  this.camera.updateMatrixWorld();
  const coach=this.coaches[0].sprite;
  const anchor=this.projectStage(coach.position,0,coach.scale.y*(1-coach.center.y),width,height);
  const players=this.playerMeshes.filter(({model})=>model.root.visible).map(({model})=>{
   const {scale,position}=model.root;
   const leftTop=this.projectStage(position,-.58*scale.x,2*scale.y,width,height);
   const rightBottom=this.projectStage(position,.58*scale.x,0,width,height);
   return {left:leftTop.x-6,top:leftTop.y-6,right:rightBottom.x+6,bottom:rightBottom.y+6};
  });
  const centered=anchor.x-w/2;
  const preferredTop=clamp(anchor.y-h-gap,margin,height-h-margin);
  let best;
  for(const [dx,dy] of [[0,0],[-w*.28,0],[w*.28,0],[0,-h*.55],[-w*.28,-h*.55],[w*.28,-h*.55]]){
   const x=clamp(centered+dx,margin,width-w-margin),y=Math.max(margin,preferredTop+dy);
   const overlap=players.reduce((area,p)=>area+
    Math.max(0,Math.min(x+w,p.right)-Math.max(x,p.left))*
    Math.max(0,Math.min(y+h,p.bottom)-Math.max(y,p.top)),0);
   const score=overlap*4+Math.hypot(x-clamp(centered,margin,width-w-margin),y-preferredTop);
   if(!best||score<best.score)best={x,y,score};
  }
  bubble.style.transform=`translate(${Math.round(best.x)}px,${Math.round(best.y)}px)`;
  bubble.style.setProperty('--tail-offset',`${clamp(anchor.x-best.x,22,w-22)}px`);
 }
 box(x,y,z,w,h,d,color){let m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(color));m.position.set(x,y,z);m.receiveShadow=true;this.scene.add(m);return m}
 indoorBox(...args){
  const item=this.box(...args);
  this.indoor.add(item);
  return item;
 }
 buildCourt(){
  this.indoorBox(0,-.38,0,34,.6,25,0x1b1b1b);
  this.courtBorder=this.indoorBox(0,-.03,0,23,.08,14,0x39342f);
  this.courtFloor=[this.indoorBox(-4.5,.02,0,9,.08,9,0xe3a26e),this.indoorBox(4.5,.02,0,9,.08,9,0xdd9566)];
  const line=(x,z,w,d)=>this.indoorBox(x,.075,z,w,.025,d,0xf6e8d0);
  line(0,-4.5,18,.07);line(0,4.5,18,.07);line(-9,0,.07,9);line(9,0,.07,9);
  line(-3,0,.055,9);line(3,0,.055,9);line(0,0,.08,9);
  for(const z of [-5,5])this.indoorBox(0,1.35,z,.15,2.7,.15,0xc4d5d3);
  for(const z of [-4.5,4.5]){
   for(let i=0;i<8;i++)this.indoorBox(0,2.625+i*.125,z,.075,.125,.075,i%2?0xf9f5ea:0xe53935);
  }
  this.net=new CourtNet(this.scene);
  for(let i=0;i<4;i++){
   this.indoorBox(0,.3+i*.45,-8.5-i*.55,27,.45,.8,0x292929);
   this.indoorBox(0,.3+i*.45,8.5+i*.55,27,.45,.8,0x292929);
  }
 }
 setVenue(id){
  if(this.venue===id)return;
  if(id==='beach'&&!this.shore){
   this.shore=beachArt();
   this.scene.add(this.shore);
  }
  this.venue=id;
  this.resize();
  const beach=id==='beach';
  this.indoor.visible=!beach;
  this.net.mesh.scale.z=beach?BEACH_WIDTH/9:1;
  if(this.shore)this.shore.visible=beach;
  if(this.venueArt){
   this.scene.remove(this.venueArt);
   this.venueArt.traverse(mesh=>{
    mesh.geometry?.dispose();
    mesh.material?.dispose();
   });
   this.venueArt=null;
  }
  const look=venueLooks[id];
  const floors=look?.floor??[0xe3a26e,0xdd9566];
  this.courtFloor.forEach((mesh,i)=>mesh.material.color.setHex(floors[i]));
  this.courtBorder.material.color.setHex(look?.border??0x39342f);
  this.scene.background.setHex(beach?0x80d5fa:look?.background??0x101010);
  if(look)this.venueArt=mountGym(this,look);
 }
 shadow(r){let m=new THREE.Mesh(new THREE.CircleGeometry(r,24),new THREE.MeshBasicMaterial({color:0x141110,transparent:true,opacity:.25,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.y=.09;this.scene.add(m);return m}
 texture(c){let t=new THREE.CanvasTexture(c);t.magFilter=THREE.NearestFilter;t.minFilter=THREE.NearestFilter;t.colorSpace=THREE.SRGBColorSpace;return t}
 makePlayer(){
  const model=new PlayerModel(true);
  this.scene.add(model.root);
  const shadow=this.shadow(.33);
  const marker=new THREE.Mesh(new THREE.RingGeometry(.39,.46,32),
   new THREE.MeshBasicMaterial({side:THREE.DoubleSide,transparent:true,depthWrite:false}));
  marker.rotation.x=-Math.PI/2;
  this.scene.add(marker);
  return {model,shadow,marker,aura:new PlayerAura(this.scene)};
 }
 pointer(clientX,clientY){let rect=this.renderer.domElement.getBoundingClientRect();this.ray.setFromCamera(new THREE.Vector2((clientX-rect.left)/rect.width*2-1,-((clientY-rect.top)/rect.height)*2+1),this.camera);let v=new THREE.Vector3();return this.ray.ray.intersectPlane(this.plane,v)?{x:v.x,z:v.z}:null}
 resize(){let w=this.host.clientWidth,h=this.host.clientHeight;this.renderer.setSize(w,h);this.camera.aspect=w/h;this.camera.fov=this.venue==='beach'?(w/h<.8?67:48):w/h<.8?55:38;this.camera.updateProjectionMatrix();this.camera.projectionMatrix.elements[0]*=this.venue==='beach'?1:1.16;this.camera.projectionMatrixInverse.copy(this.camera.projectionMatrix).invert()}
 createCharges(){
  const ring=(inner,outer,color,y)=>{
   const mesh=new THREE.Mesh(new THREE.RingGeometry(inner,outer,100,1,-2*Math.PI/3,4*Math.PI/3),
    new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide,depthWrite:false}));
   mesh.rotation.x=-Math.PI/2;
   mesh.scale.x=-1;
   mesh.position.y=y;
   this.jumpGauge.add(mesh);
   return mesh;
  };
  this.jumpGauge=new THREE.Group();
  ring(.54,.76,0x09261f,.12);
  this.jumpFill=ring(.575,.725,0x42ff83,.13);
  this.scene.add(this.jumpGauge);
  this.attackGauge=document.createElement('div');
  this.attackGauge.className='attack-charge';
  this.attackGauge.innerHTML=`<svg viewBox="0 0 56 56" aria-hidden="true">
   <path d="M39 47.05 A22 22 0 1 1 39 8.95" stroke="#09261f" stroke-width="10"/>
   <path d="M39 47.05 A22 22 0 1 1 39 8.95" stroke="#42ff83" stroke-width="6" pathLength="1" stroke-dasharray="1"/>
  </svg>`;
  this.attackFill=this.attackGauge.querySelector('path:last-child');
  this.gaugeLevels={jump:0,attack:0};
  this.host.appendChild(this.attackGauge);
 }
 updateCharges(game,dt){
  if(!this.jumpGauge){
   if(!game.chargeEnabled)return;
   this.createCharges();
  }
  const p=game.controlled;
  // Only the drawing drains after release. The shot uses the value at release.
  const levels=this.gaugeLevels;
  for(const kind of ['jump','attack']){
   levels[kind]=!game.chargeEnabled||game.rallyEnded?0:game.charging[kind]!==null?
    game.charge(kind):Math.max(0,levels[kind]-dt/.12);
  }
  this.jumpGauge.visible=levels.jump>0;
  if(this.jumpGauge.visible){
   this.jumpGauge.position.set(p.x,0,p.z);
   this.jumpGauge.rotation.y=this.cameraYaw;
   this.jumpGauge.scale.setScalar(game.beach?1:.95);
   this.jumpFill.geometry.setDrawRange(0,6*Math.round(100*levels.jump));
  }
  const gauge=this.attackGauge;
  gauge.hidden=levels.attack===0;
  if(gauge.hidden)return;
  this.camera.updateMatrixWorld();
  const root=this.playerMeshes[p.id].model.root.position;
  const pos=this.projectStage(root,-.56,.79,this.host.clientWidth,this.host.clientHeight);
  const base=this.projectStage(root,0,0,this.host.clientWidth,this.host.clientHeight);
  gauge.style.width=THREE.MathUtils.clamp((base.y-pos.y)*.78,game.beach?38:22,game.beach?62:38)+'px';
  gauge.style.left=pos.x+'px';
  gauge.style.top=pos.y+'px';
  this.attackFill.style.strokeDashoffset=1-levels.attack;
  gauge.dataset.level=game.awaitUserServe&&!game.serveToss?'toss':levels.attack===1?'blue':levels.attack>=.5?'gold':'normal';
 }
 updateBallModel(game){
  const {ball}=game;
  const holding=game.beach&&!game.drill&&!game.rallyEnded&&!ball.live;
  const visible=holding||!!game.botServe||ball.live||Boolean(game.groundBounce);
  this.ball.visible=this.ballShadow.visible=visible;
  if(!visible)return;
  this.ballModel.update(ball,game.clock);
  const position=this.ballModel.root.position;
  if(holding||game.botServe){
   const server=game.servingPlayer();
   this.playerMeshes[server.id].model.hands[0].getWorldPosition(position);
   position.y+=.32;
   if(game.botServe)position.lerp(ball,Math.min(1,game.botServe.toss*5));
  }
  this.ballShadow.position.set(position.x,.1,position.z);
  this.ballShadow.scale.setScalar(Math.max(.35,1-ball.y*.08));
 }
 followBeach(game,dt){
  const p=game.controlled;
  const portrait=this.camera.aspect<.8;
  const distance=portrait?Math.max(10.6,4.8/this.camera.aspect):8.8;
  const follow=this.follow??={x:p.x,z:p.z,lift:0,focus:0};
  const blend=1-Math.exp(-dt*9);
  // Frame the receiver and the landing ring together, even on narrow screens.
  const aim=game.rivalAim;
  const span=aim?Math.abs(aim.z-p.z)/2+.85:0;
  const halfFov=Math.tan(this.camera.fov*Math.PI/360)*this.camera.aspect;
  const extra=aim?Math.max(0,span/halfFov-distance):0;
  const x=aim?Math.min(p.x,aim.x)-extra:p.x;
  const z=aim?(p.z+aim.z)/2:p.z;
  follow.x+=(x-follow.x)*blend;
  follow.z+=(z-follow.z)*blend;
  follow.focus+=(Number(!!aim)-follow.focus)*blend;
  const jump=p.attackJump?Math.min(1,p.y/3.15):0;
  follow.lift+=(jump-follow.lift)*(1-Math.exp(-dt*12));
  const height=(portrait?distance*.61:5.6)+follow.lift*3.9;
  const yaw=Math.atan2(follow.z*.78*(1-follow.focus),distance+3-follow.x);
  const pitch=(portrait?.268:.32)+follow.lift*.16;
  this.cameraYaw=yaw;
  this.camera.position.set(follow.x-distance,height,follow.z);
  this.camera.lookAt(follow.x-distance+Math.cos(yaw),height-Math.tan(pitch),follow.z-Math.sin(yaw));
 }
 render(game,warmup=null,canPlay=false){
  const now=performance.now(),dt=Math.min((now-this.lastRender)/1000,.1);
  this.lastRender=now;
  this.updateCoaches(game,dt);
  if(game.beach)this.followBeach(game,dt);
  else{
   const desired=game.ball.live?THREE.MathUtils.clamp(game.ball.z*.045,-.22,.22):0;
   this.cameraYaw+=(desired-this.cameraYaw)*(1-Math.exp(-dt*1.8));
   const depth=27;
   this.camera.position.set(-depth*Math.cos(this.cameraYaw),20,depth*Math.sin(this.cameraYaw));
   this.camera.lookAt(0,0,0);
  }
  // Use render time so the kick plays through hit stop.
  const flight=game.flight;
  if(flight!==this.lastFlight){
   this.lastFlight=flight;
   if(flight?.comet&&flight.kind==='attack'&&warmup===null){
    this.kickStart=now;
    this.kickStrength=flight.special?.39:.24;
   }
  }
  const kick=(now-this.kickStart)/270;
  if(kick<1){
   const amplitude=this.kickStrength*(1-kick)**2;
   this.camera.translateX(amplitude*Math.cos(27*kick));
   this.camera.translateY(amplitude*.78*Math.sin(36*kick-.7));
  }
  if(game.beach)this.shore.userData.clock.value=game.clock;
  else this.stands.update(dt,this.camera);
  const pass=game.beach&&game.ball.live&&game.ball.targetTeam===0&&(game.flight?.kind==='pass'||game.drill==='receive'&&game.flight?.kind==='free')&&game.rules.last!==game.controlled.id;
  this.passRing.visible=!!pass;
  if(pass)this.passRing.position.set(game.flight.target.x,.11,game.flight.target.z);
  game.cameraYaw=this.cameraYaw;
  for(const [i,p] of game.players.entries()){
   const {model,shadow,marker,aura}=this.playerMeshes[i];
   model.root.visible=shadow.visible=marker.visible=!p.inactive;
   if(p.inactive){aura.mesh.visible=false;continue;}
   model.root.position.set(p.x,.09+p.y,p.z);
   const controlled=p===game.controlled&&!game.liberoOff;
   model.setUniform(game.teams[p.team],p.athleteId,p.role==='Líbero');
   // Keep the contact pose even if another player has already returned the ball.
   const held=p.hitHold?.flight;
   const preparing=controlled&&game.chargeEnabled&&!held&&!p.dive&&!p.recoil&&p.blockShift==null;
   model.update(p,{dt,time:game.clock,frozenHit:!!held,
    jumpCharge:preparing?game.charge('jump'):0,
    attackCharge:preparing&&(!game.awaitUserServe||game.serveToss)?game.charge('attack'):0,
    flight:held??flight,clock:held?.started??game.clock});
   aura.update(model.root,this.camera,warmup===null&&p.recoil?'violet':null,now/1000,.87);
   shadow.position.set(p.x,.1,p.z);
   shadow.scale.setScalar(model.root.scale.x*(1-p.y*.12));
   marker.position.set(p.x,.11,p.z);
   marker.scale.setScalar(controlled?1.2:.81);
   marker.material.color.set(controlled?0xffcc83:game.teams[p.team].primary);
   marker.material.opacity=controlled?1:.64;
  }
  this.updateCharges(game,dt);
  this.updateBallModel(game);
  const landing=game.landingAim??game.rivalAim;
  this.rivalAim.visible=!!landing;
  if(landing){
   this.landingInk.color.setHex(game.flight.team===0?0x0761ed:0xef163c);
   this.landingInk.opacity=game.ballHold?.flight.kind==='attack' ? .82 : .45;
   this.rivalAim.position.set(landing.x,.115,landing.z);
   this.rivalAim.scale.setScalar(1+.085*Math.sin(game.clock*11));
  }
  const aim=game.displayAim();
  this.aim.position.set(aim.x,.1,aim.z);
  this.aim.material.color.set(game.aimValid(aim)?0xfff4e7:0xff7a70);
  this.updateShotPreview(game);
  this.updateSetIndicator(game);
  this.tacticalOverlay.update(game);
  this.updateWarmupArt(game,warmup,dt);
  if(landing&&game.flight.team===0)this.aim.visible=false;
  this.updateCoachSpeech(game,warmup!==null);
  this.net.update(game);
  this.powerEffects.update(game,this.camera,this.ballModel.root);
  this.renderer.render(this.scene,this.camera);
 }
 updateShotPreview(game){
  const shot=game.controlled.hitHold?null:game.previewShot();
  const points=[];
  if(shot){
   const {destination,duration,gravity}=shot;
   const origin=shot.origin||game.ball;
   if(gravity===0){
    const end=shot.previewEnd??destination;
    points.push(new THREE.Vector3(origin.x,origin.y,origin.z),new THREE.Vector3(end.x,end.y,end.z));
   }else{
    for(let i=0;i<=previewSegments;i++){
     const f=i/previewSegments;
     points.push(new THREE.Vector3(origin.x+(destination.x-origin.x)*f,
      origin.y+(destination.y-origin.y)*f+.5*gravity*duration*duration*f*(1-f),
      origin.z+(destination.z-origin.z)*f));
    }
   }
  }
  if(points.length)this.line.geometry.setFromPoints(points);
  this.line.geometry.setDrawRange(0,points.length);
 }
}
