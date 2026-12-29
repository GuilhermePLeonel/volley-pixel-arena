import * as THREE from 'three';

const steps=24;
const edges=[-1,-.80,-.44,-.11,.11,.44,.80,1];
const bands=edges.length-1;
const fadeDuration=.19;
const colors={
 blue:[0x10288a,0x234bfa,0x18bdf4,0xe7ffff,0x18bdf4,0x234bfa,0x10288a],
 gold:[0x78271c,0xe35b24,0xffb12b,0xfff3b4,0xffb12b,0xe35b24,0x78271c],
};

export class PowerEffects {
 constructor(scene){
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
  this.trail=new THREE.Mesh(geometry,
   new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,transparent:true,depthWrite:false}));
  this.trail.frustumCulled=false;
  this.trail.visible=false;
  scene.add(this.trail);
  this.from=new THREE.Vector3();
  this.to=new THREE.Vector3();
  this.direction=new THREE.Vector3();
  this.lateral=new THREE.Vector3();
  this.eye=new THREE.Vector3();
  this.row=new THREE.Vector3();
  this.trailColor=null;
  this.shot=null;
  this.fade=0;
 }

 update({ball,flight,clock},camera,dt){
  if(!flight)this.shot=null;
  if(flight?.comet&&this.shot!==flight){
   this.shot=flight;
   this.fade=fadeDuration;
  }
  const shot=this.shot;
  if(!shot){this.trail.visible=false;return;}

  this.from.copy(shot.origin);
  this.to.copy(shot.end??ball);
  const distance=this.from.distanceTo(this.to);
  if(shot.end)this.fade=Math.max(0,this.fade-dt);
  this.trail.visible=distance>.025&&this.fade>0;
  if(!this.trail.visible)return;
  this.trail.material.opacity=this.fade/fadeDuration;

  const palette=shot.special?'blue':'gold';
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

  const time=Math.max(0,(shot.end?.time??clock)-shot.started);
  const arc=.5*shot.gravity*time*time;
  for(let step=0;step<=steps;step++){
   const fraction=step/steps;
   const width=(shot.special?.38:.25)*Math.min(1,distance/.65)*
    (.035+.965*fraction**1.12)*(step%3===1?.72:1);
   this.row.copy(this.from).lerp(this.to,fraction);
   this.row.y+=arc*fraction*(1-fraction);
   this.direction.subVectors(this.to,this.from);
   this.direction.y+=arc*(1-2*fraction);
   this.eye.subVectors(camera.position,this.row);
   this.lateral.crossVectors(this.direction,this.eye).normalize();
   for(let band=0;band<bands;band++)for(let edge=0;edge<2;edge++){
    const offset=edges[band+edge]*width;
    this.positions.setXYZ((step*bands+band)*2+edge,this.row.x+this.lateral.x*offset,
     this.row.y+this.lateral.y*offset,this.row.z+this.lateral.z*offset);
   }
  }
  this.positions.needsUpdate=true;
 }
}
