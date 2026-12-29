import * as THREE from 'three';

const waveDuration=.6;
const ringGeometry=new THREE.RingGeometry(.76,1,48);
const waveColors={
 blue:{light:0x9ff4ff,body:0x2e8dff,edge:0x141d64},
 gold:{light:0xffe4a4,body:0xff7b23,edge:0x672531},
};
function waveRing(){
 const material=new THREE.ShaderMaterial({
  uniforms:{
   light:{value:new THREE.Color()},body:{value:new THREE.Color()},
   edge:{value:new THREE.Color()},opacity:{value:1},
  },
  transparent:true,depthWrite:false,depthTest:false,
  vertexShader:`
   varying float ringRadius;
   void main(){
    ringRadius=length(position.xy);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
   }
  `,
  fragmentShader:`
   varying float ringRadius;
   uniform vec3 light,body,edge;
   uniform float opacity;
   void main(){
    float band=smoothstep(.805,.83,ringRadius)*(1.0-smoothstep(.935,.96,ringRadius));
    float highlight=smoothstep(.835,.85,ringRadius)*(1.0-smoothstep(.865,.88,ringRadius));
    vec3 color=mix(mix(edge,body,band),light,highlight);
    float alpha=smoothstep(.76,.785,ringRadius)*(1.0-smoothstep(.977,1.0,ringRadius));
    gl_FragColor=vec4(color,alpha*opacity);
    #include <colorspace_fragment>
   }
  `,
 });
 const ring=new THREE.Mesh(ringGeometry,material);
 ring.renderOrder=20;
 return ring;
}

const steps=12;
const edges=[-1,-.80,-.44,-.11,.11,.44,.80,1];
const bands=edges.length-1;
const colors={
 blue:[0x10288a,0x234bfa,0x18bdf4,0xe7ffff,0x18bdf4,0x234bfa,0x10288a],
 gold:[0x78271c,0xe35b24,0xffb12b,0xfff3b4,0xffb12b,0xe35b24,0x78271c],
};

export class PowerEffects {
 constructor(scene){
  this.wave=new THREE.Group();
  this.rings=[waveRing(),waveRing()];
  this.wave.add(...this.rings);
  this.wave.visible=false;
  scene.add(this.wave);
  this.waveAge=Infinity;
  this.emitter=null;

  this.positions=new THREE.BufferAttribute(new Float32Array((steps+1)*bands*6),3);
  this.positions.setUsage(THREE.DynamicDrawUsage);
  this.colors=new THREE.BufferAttribute(new Float32Array(this.positions.array.length),3);
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',this.positions);
  geometry.setAttribute('color',this.colors);
  const indices=[];
  for(let step=0;step<steps;step++)for(let band=0;band<bands;band++){
   const index=(step*bands+band)*2,next=index+bands*2;
   indices.push(index,next,index+1,index+1,next,next+1);
  }
  geometry.setIndex(indices);
  this.trail=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}));
  this.trail.frustumCulled=false;
  this.trail.visible=false;
  scene.add(this.trail);
  this.direction=new THREE.Vector3();
  this.lateral=new THREE.Vector3();
  this.eye=new THREE.Vector3();
  this.row=new THREE.Vector3();
  this.trailColor=null;
 }

 hit(impact,hand){
  this.emitter=hand;
  this.wave.position.set(impact.x,impact.y,impact.z);
  const palette=waveColors[impact.special?'blue':'gold'];
  for(const ring of this.rings){
   for(const [name,color] of Object.entries(palette))ring.material.uniforms[name].value.setHex(color);
  }
  this.waveAge=0;
 }

 update(game,camera,dt){
  const {ball,flight}=game;
  if(!flight){
   this.waveAge=Infinity;
   this.emitter=null;
  }
  if(this.emitter){
   this.emitter.getWorldPosition(this.wave.position);
   this.emitter=null;
  }
  this.wave.visible=this.waveAge<waveDuration;
  if(this.wave.visible){
   this.wave.quaternion.copy(camera.quaternion);
   this.wave.rotateX(.32);
   this.wave.rotateZ(-.21);
   this.rings.forEach((ring,index)=>{
    const progress=(this.waveAge-index*.09)/(waveDuration-index*.09);
    ring.visible=progress>=0&&progress<1;
    if(!ring.visible)return;
    const size=.13+(index?1.43:1.94)*(1-(1-progress)**1.7);
    ring.scale.set(size,size*.81,1);
    ring.material.uniforms.opacity.value=(1-progress)**.85*(index?.64:1);
   });
   this.waveAge+=dt;
  }

  this.direction.set(ball.vx,ball.vy,ball.vz);
  const speed=this.direction.length();
  const elapsed=flight?game.clock-flight.started:0;
  const front=.22/Math.max(speed,1);
  const length=Math.min(elapsed,flight?.special ? .185 : .115)-front;
  this.trail.visible=Boolean(ball.live&&ball.comet&&!game.specialCutIn&&speed>1&&length>.006);
  if(!this.trail.visible)return;

  const palette=flight.special?'blue':'gold';
  if(this.trailColor!==palette){
   this.trailColor=palette;
   const shades=colors[palette].map(color=>new THREE.Color(color));
   for(let step=0;step<=steps;step++)for(const [band,color] of shades.entries()){
    const index=(step*bands+band)*2;
    this.colors.setXYZ(index,color.r,color.g,color.b);
    this.colors.setXYZ(index+1,color.r,color.g,color.b);
   }
   this.colors.needsUpdate=true;
  }

  this.eye.set(camera.position.x-ball.x,camera.position.y-ball.y,camera.position.z-ball.z);
  this.lateral.crossVectors(this.direction,this.eye).normalize();
  const gravity=ball.gravity??9.8;
  for(let step=0;step<=steps;step++){
   const fraction=step/steps,t=front+length*fraction;
   const width=(flight.special ? .39 : .24)*(1-fraction)**.72*(step%3===1 ? .72 : 1);
   this.row.set(ball.x-ball.vx*t,ball.y-ball.vy*t-.5*gravity*t*t,ball.z-ball.vz*t);
   for(let band=0;band<bands;band++)for(let edge=0;edge<2;edge++){
    const offset=edges[band+edge]*width;
    this.positions.setXYZ((step*bands+band)*2+edge,this.row.x+this.lateral.x*offset,
     this.row.y+this.lateral.y*offset,this.row.z+this.lateral.z*offset);
   }
  }
  this.positions.needsUpdate=true;
 }
}
