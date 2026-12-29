import * as THREE from 'three';

function blueFlameTexture(){
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=96;
 const ctx=canvas.getContext('2d');
 const glow=ctx.createRadialGradient(48,53,4,48,53,42);
 glow.addColorStop(0,'#d5fbff');
 glow.addColorStop(.34,'#39baffbb');
 glow.addColorStop(1,'#184bff00');
 ctx.fillStyle=glow;
 ctx.fillRect(0,0,96,96);
 const layers=[
  ['#346cffb0',[[15,59],[33,37],[36,49],[58,13],[56,35],[81,19],[67,50],[88,43],[72,75],[52,85],[25,78]]],
  ['#38baff',[[24,62],[43,47],[44,59],[66,32],[63,53],[76,48],[63,74],[44,78]]],
  ['#cafbff',[[34,66],[53,54],[50,66],[64,59],[54,73],[43,75]]],
 ];
 for(const [color,points] of layers){
  ctx.fillStyle=color;
  ctx.beginPath();
  for(const [index,[x,y]] of points.entries()){
   if(index===0)ctx.moveTo(x,y);
   else ctx.lineTo(x,y);
  }
  ctx.closePath();
  ctx.fill();
 }
 const texture=new THREE.CanvasTexture(canvas);
 texture.colorSpace=THREE.SRGBColorSpace;
 return texture;
}

function shockwaveTexture(){
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=128;
 const ctx=canvas.getContext('2d');
 for(const [width,color] of [[9,'#187eff36'],[4,'#33bbffb0'],[1.8,'#bef6ff']]){
  ctx.beginPath();
  for(let i=0;i<=48;i++){
   const angle=i/48*Math.PI*2;
   const radius=49+Math.sin(angle*5)*3+Math.cos(angle*9)*2;
   const x=64+Math.cos(angle)*radius,y=64+Math.sin(angle)*radius;
   if(i===0)ctx.moveTo(x,y);
   else ctx.lineTo(x,y);
  }
  ctx.closePath();
  ctx.strokeStyle=color;
  ctx.lineWidth=width;
  ctx.stroke();
 }
 const texture=new THREE.CanvasTexture(canvas);
 texture.colorSpace=THREE.SRGBColorSpace;
 return texture;
}

export class PowerEffects {
 constructor(scene){
  this.blueFire=blueFlameTexture();
  this.aura=Array.from({length:10},()=>{
   const spark=new THREE.Sprite(new THREE.SpriteMaterial({map:this.blueFire,transparent:true,depthWrite:false,
    depthTest:false,blending:THREE.AdditiveBlending}));
   spark.renderOrder=11;
   spark.visible=false;
   scene.add(spark);
   return spark;
  });
  const ring=shockwaveTexture();
  this.waves=Array.from({length:4},()=>{
   const wave=new THREE.Sprite(new THREE.SpriteMaterial({map:ring,transparent:true,depthWrite:false,depthTest:false,
    blending:THREE.AdditiveBlending}));
   wave.renderOrder=10;
   wave.visible=false;
   scene.add(wave);
   return wave;
  });
 }
 update(source,cinematic,time,progress=0){
  for(const spark of this.aura)spark.visible=Boolean(source?.visible&&cinematic);
  for(const wave of this.waves)wave.visible=false;
  if(!source?.visible||!cinematic)return;
  const {position}=source;
  const flare=Math.sin(Math.PI*Math.min(1,progress*1.12));
  for(const [i,wave] of this.waves.entries()){
   const t=(progress-i*.21)/.44;
   if(t<0||t>=1)continue;
   wave.visible=true;
   wave.position.set(position.x,position.y+.95,position.z);
   wave.scale.setScalar(.6+t*(i===3?5.4:3.8));
   wave.material.rotation=i*.4+time*.6;
   wave.material.opacity=(1-t)*.75;
  }
  for(const [i,spark] of this.aura.entries()){
   const phase=time*3.5+i/this.aura.length;
   const angle=(i/this.aura.length)*Math.PI*2+time*2.8;
   const rise=phase%1;
   const radius=.56+rise*(.6+flare*.7);
   spark.position.set(position.x+Math.cos(angle)*radius*.42,position.y+rise*(2.3+flare*.5),
    position.z+Math.sin(angle)*radius);
   spark.scale.setScalar(.25+(.95+flare*.55)*(1-rise));
   spark.material.rotation=-.9+Math.sin(angle)*.9;
   spark.material.opacity=(1-rise)*.78;
  }
 }
}
