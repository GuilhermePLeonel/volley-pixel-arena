import * as THREE from 'three';

const outlineUniforms=[
 'uniform vec3 powerTint;',
 'uniform vec3 powerHighlight;',
 'uniform float powerGlow;',
 'uniform vec4 frameBounds;',
 'float atlasAlpha(vec2 uv) {',
 ' return texture2D(map, clamp(uv, frameBounds.xy, frameBounds.zw)).a;',
 '}',
 'float rimAlpha(vec2 uv, float radius) {',
 ' vec2 r = vec2(radius, 0.0);',
 ' vec2 d = vec2(radius * 0.707);',
 ' float a = max(atlasAlpha(uv + r), atlasAlpha(uv - r));',
 ' a = max(a, max(atlasAlpha(uv + r.yx), atlasAlpha(uv - r.yx)));',
 ' a = max(a, max(atlasAlpha(uv + d), atlasAlpha(uv - d)));',
 ' return max(a, max(atlasAlpha(uv + vec2(d.x, -d.y)), atlasAlpha(uv + vec2(-d.x, d.y))));',
 '}',
].join('\n');
const outlineFragment=[
 'float base = atlasAlpha(vMapUv);',
 'float inner = clamp(rimAlpha(vMapUv, 0.0035) - base, 0.0, 1.0);',
 'float outer = clamp(rimAlpha(vMapUv, 0.0073) - base, 0.0, 1.0);',
 'diffuseColor = vec4(mix(powerTint, powerHighlight, inner), max(inner, outer * 0.58) * powerGlow);',
].join('\n');

function makeOutline(scene,map){
 const uniforms={powerTint:{value:new THREE.Color()},powerHighlight:{value:new THREE.Color()},
  powerGlow:{value:1},frameBounds:{value:new THREE.Vector4()}};
 const material=new THREE.SpriteMaterial({map,transparent:true,depthWrite:false,depthTest:false});
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,uniforms);
  shader.fragmentShader=shader.fragmentShader
   .replace('#include <map_pars_fragment>','#include <map_pars_fragment>\n'+outlineUniforms)
   .replace('#include <map_fragment>',outlineFragment);
 };
 const sprite=new THREE.Sprite(material);
 sprite.renderOrder=12;
 sprite.visible=false;
 scene.add(sprite);
 return {sprite,uniforms};
}

function drawOutline(outline,source,tint,highlight,time){
 const {sprite,uniforms}=outline;
 sprite.visible=Boolean(source?.visible);
 if(!sprite.visible)return;
 const {position,scale,center,material:{map,rotation}}=source;
 sprite.position.copy(position);
 sprite.scale.copy(scale);
 sprite.center.copy(center);
 sprite.material.map=map;
 sprite.material.rotation=rotation;
 const {offset,repeat}=map;
 const edge=.0006;
 uniforms.frameBounds.value.set(Math.min(offset.x,offset.x+repeat.x)+edge,offset.y+edge,
  Math.max(offset.x,offset.x+repeat.x)-edge,offset.y+repeat.y-edge);
 uniforms.powerTint.value=tint;
 uniforms.powerHighlight.value=highlight;
 uniforms.powerGlow.value=.78+.22*(.5+.5*Math.sin(time*18));
}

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
 constructor(scene,map){
  this.scene=scene;
  this.blueFire=blueFlameTexture();
  this.gold=new THREE.Color(0xffb323);
  this.goldLight=new THREE.Color(0xfff3a4);
  this.blue=new THREE.Color(0x25aaff);
  this.blueLight=new THREE.Color(0xbef9ff);
  this.purple=new THREE.Color(0xa13bff);
  this.purpleLight=new THREE.Color(0xe5aeff);
  this.outline=makeOutline(scene,map);
  this.recoilOutlines=[];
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
 updateRecoil(sources,time){
  for(const [i,source] of sources.entries()){
   const outline=this.recoilOutlines[i]??=makeOutline(this.scene,source.material.map);
   drawOutline(outline,source,this.purple,this.purpleLight,time);
  }
  for(let i=sources.length;i<this.recoilOutlines.length;i++)this.recoilOutlines[i].sprite.visible=false;
 }
 update(source,cinematic,time,progress=0){
  drawOutline(this.outline,source,cinematic?this.blue:this.gold,cinematic?this.blueLight:this.goldLight,time);
  for(const spark of this.aura)spark.visible=Boolean(source?.visible&&cinematic);
  for(const wave of this.waves)wave.visible=false;
  if(!this.outline.sprite.visible||!cinematic)return;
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
