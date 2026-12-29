import * as THREE from 'three';

function burstTexture(blue){
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=128;
 const ctx=canvas.getContext('2d');
 ctx.translate(64,64);
 const palette=blue?['#081a66','#1955eb','#18dfff','#f3ffff']:['#511b22','#e3441e','#ffb019','#fff6ca'];
 const spikes=[57,39,52,34,56,46,60,38,47,55,38,50];
 const polygon=(size,inner,color,offset=0)=>{
  ctx.beginPath();
  for(let i=0;i<spikes.length*2;i++){
   const angle=i*Math.PI/spikes.length+offset;
   const r=i%2===0?spikes[i/2]*size:inner;
   const x=Math.cos(angle)*r,y=Math.sin(angle)*r;
   if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
  }
  ctx.closePath();
  ctx.fillStyle=color;
  ctx.fill();
 };
 polygon(.93,16,palette[0],-.21);
 polygon(.82,14,palette[1],-.21);
 polygon(.67,11,palette[2],-.21);
 polygon(.41,8,palette[3],-.21);
 for(let i=0;i<7;i++){
  ctx.save();
  ctx.rotate(i*Math.PI*2/7+.2);
  ctx.beginPath();
  ctx.moveTo(53,-2);ctx.lineTo(62,-1);ctx.lineTo(55,2);
  ctx.closePath();
  ctx.fillStyle=palette[i%2===0?2:1];
  ctx.fill();
  ctx.restore();
 }
 const texture=new THREE.CanvasTexture(canvas);
 texture.colorSpace=THREE.SRGBColorSpace;
 return texture;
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
  this.bursts=[burstTexture(false),burstTexture(true)];
  this.burst=new THREE.Sprite(new THREE.SpriteMaterial({map:this.bursts[0],transparent:true,depthWrite:false,depthTest:false}));
  this.burst.visible=false;
  this.burst.renderOrder=20;
  scene.add(this.burst);
  this.impactAge=Infinity;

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

 hit(impact){
  this.burst.material.map=this.bursts[impact.special?1:0];
  this.burst.position.set(impact.x,impact.y,impact.z);
  this.burst.material.rotation=impact.special?-.32:.12;
  this.impactDuration=impact.special?.28:.19;
  this.impactAge=0;
 }

 update(game,camera,dt){
  const {ball,flight}=game;
  if(!ball.live)this.impactAge=Infinity;
  this.burst.visible=this.impactAge<this.impactDuration;
  if(this.burst.visible){
   const fraction=this.impactAge/this.impactDuration;
   this.burst.scale.setScalar(.88+2.0*(1-(1-fraction)**3));
   this.burst.material.opacity=Math.min(1,3*(1-fraction));
   this.impactAge+=dt;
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
