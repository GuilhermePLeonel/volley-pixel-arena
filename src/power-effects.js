import * as THREE from 'three';

const steps=30;
const cap=4;
const sides=16;
const rows=steps+1+cap*2;
const fadeDuration=.20;
const colors={
 blue:[0x1462ff,0x5df3ff],
 gold:[0xff7315,0xffe756],
};

export class PowerEffects {
 constructor(scene,ballRadius){
  this.ballRadius=ballRadius;
  this.positions=new THREE.BufferAttribute(new Float32Array(rows*sides*3),3);
  this.normals=new THREE.BufferAttribute(new Float32Array(rows*sides*3),3);
  const progression=new THREE.BufferAttribute(new Float32Array(rows*sides),1);
  for(const attribute of [this.positions,this.normals])attribute.setUsage(THREE.DynamicDrawUsage);
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',this.positions);
  geometry.setAttribute('normal',this.normals);
  geometry.setAttribute('progression',progression);
  const indices=[];
  for(let row=0;row<rows;row++){
   for(let side=0;side<sides;side++){
    const index=row*sides+side,nextSide=row*sides+(side+1)%sides;
    progression.setX(index,THREE.MathUtils.clamp((row-cap)/steps,0,1));
    if(row<rows-1)indices.push(index,nextSide,index+sides,nextSide,nextSide+sides,index+sides);
   }
  }
  geometry.setIndex(indices);
  const material=new THREE.ShaderMaterial({
   transparent:true,depthWrite:false,
   uniforms:{
    shade:{value:new THREE.Color()},light:{value:new THREE.Color()},fade:{value:1},halo:{value:0},
   },
   vertexShader:`
    attribute float progression;
    uniform float halo;
    varying float trailProgress;
    varying vec3 trailNormal,eyePosition;
    void main(){
     trailProgress=progression;
     trailNormal=normalize(normalMatrix*normal);
     vec4 pos=modelViewMatrix*vec4(position+normal*halo*.065,1.0);
     eyePosition=-pos.xyz;
     gl_Position=projectionMatrix*pos;
    }
   `,
   fragmentShader:`
    uniform vec3 shade,light;
    uniform float fade,halo;
    varying float trailProgress;
    varying vec3 trailNormal,eyePosition;
    void main(){
     float facing=max(0.0,dot(normalize(trailNormal),normalize(eyePosition)));
     float softEdge=smoothstep(.025,.58,facing);
     float freshness=mix(.64,1.0,pow(trailProgress,.68));
     float core=smoothstep(.80,.99,facing);
     vec3 color=mix(mix(shade,light,.18+softEdge*.61),vec3(.91,1.0,.97),core*.60);
     float glow=smoothstep(.0,.84,facing);
     if(halo>0.0)color=mix(shade,light,.53);
     float alpha=mix(.88*softEdge,.31*glow,halo)*freshness*fade;
     gl_FragColor=vec4(color,alpha);
     #include <colorspace_fragment>
    }
   `,
  });
  this.trail=new THREE.Mesh(geometry,material);
  const glow=material.clone();
  Object.assign(glow.uniforms,material.uniforms,{halo:{value:1}});
  glow.blending=THREE.AdditiveBlending;
  this.halo=new THREE.Mesh(geometry,glow);
  this.halo.frustumCulled=false;
  this.halo.visible=false;
  this.halo.renderOrder=this.trail.renderOrder+1;
  this.trail.frustumCulled=false;
  this.trail.visible=false;
  scene.add(this.trail,this.halo);
  this.from=new THREE.Vector3();
  this.to=new THREE.Vector3();
  this.direction=new THREE.Vector3();
  this.lateral=new THREE.Vector3();
  this.binormal=new THREE.Vector3();
  this.normal=new THREE.Vector3();
  this.row=new THREE.Vector3();
  this.trailColor=null;
  this.shot=null;
  this.fade=0;
 }

 update({ball,flight,clock},dt){
  if(!flight)this.shot=null;
  if(flight?.comet&&this.shot!==flight){
   this.shot=flight;
   this.fade=fadeDuration;
  }
  const shot=this.shot;
  if(!shot){this.trail.visible=this.halo.visible=false;return;}

  this.from.copy(shot.origin);
  this.to.copy(shot.end??ball);
  const distance=this.from.distanceTo(this.to);
  if(shot.end)this.fade=Math.max(0,this.fade-dt);
  this.trail.visible=this.halo.visible=distance>.025&&this.fade>0;
  if(!this.trail.visible)return;
  const {uniforms}=this.trail.material;
  uniforms.fade.value=this.fade/fadeDuration;
  const palette=shot.special?'blue':'gold';
  if(this.trailColor!==palette){
   this.trailColor=palette;
   const [shade,light]=colors[palette];
   uniforms.shade.value.setHex(shade);
   uniforms.light.value.setHex(light);
  }

  const time=Math.max(0,(shot.end?.time??clock)-shot.started);
  const arc=.5*shot.gravity*time*time;
  for(let row=0;row<rows;row++){
   const axial=(row-cap)/steps;
   const fraction=THREE.MathUtils.clamp(axial,0,1);
   const angle=THREE.MathUtils.clamp((axial-fraction)*steps/cap,-1,1)*Math.PI/2;
   this.row.copy(this.from).lerp(this.to,fraction);
   this.row.y+=arc*fraction*(1-fraction);
   this.direction.subVectors(this.to,this.from);
   this.direction.y+=arc*(1-2*fraction);
   this.direction.normalize();
   this.lateral.set(-this.direction.z,0,this.direction.x);
   if(this.lateral.lengthSq()<.00001)this.lateral.set(1,0,0);
   this.lateral.normalize();
   this.binormal.crossVectors(this.direction,this.lateral).normalize();
   for(let side=0;side<sides;side++){
    const radial=2*Math.PI*side/sides;
    this.normal.copy(this.lateral).multiplyScalar(Math.cos(radial))
     .addScaledVector(this.binormal,Math.sin(radial)).multiplyScalar(Math.cos(angle))
     .addScaledVector(this.direction,Math.sin(angle));
    const index=row*sides+side;
    this.positions.setXYZ(index,this.row.x+this.normal.x*this.ballRadius,
     this.row.y+this.normal.y*this.ballRadius,this.row.z+this.normal.z*this.ballRadius);
    this.normals.setXYZ(index,this.normal.x,this.normal.y,this.normal.z);
   }
  }
  this.positions.needsUpdate=true;
  this.normals.needsUpdate=true;
 }
}
