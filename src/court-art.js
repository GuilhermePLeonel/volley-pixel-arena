import * as THREE from 'three';

function texture(canvas){
 const t=new THREE.CanvasTexture(canvas);
 t.magFilter=THREE.NearestFilter;t.minFilter=THREE.NearestFilter;t.colorSpace=THREE.SRGBColorSpace;
 return t;
}

export function makeBall(){
 const canvas=document.createElement('canvas');
 canvas.width=384;canvas.height=192;
 const ctx=canvas.getContext('2d');
 ctx.fillStyle='#fff12e';
 ctx.fillRect(0,0,384,192);
 for(let column=-1;column<=3;column++){
  ctx.save();
  ctx.translate(column*128,0);
  ctx.beginPath();
  ctx.moveTo(-10,8);
  ctx.bezierCurveTo(24,3,27,29,52,58);
  ctx.bezierCurveTo(76,85,125,107,137,132);
  ctx.bezierCurveTo(102,119,59,107,32,86);
  ctx.bezierCurveTo(8,67,9,28,-10,18);
  ctx.closePath();
  ctx.fillStyle='#245fcc';
  ctx.fill();
  ctx.lineWidth=2;
  ctx.strokeStyle='#193477';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(137,184);
  ctx.bezierCurveTo(112,186,103,174,77,147);
  ctx.bezierCurveTo(55,124,21,109,-8,101);
  ctx.bezierCurveTo(32,111,74,112,100,142);
  ctx.bezierCurveTo(126,172,141,167,137,184);
  ctx.closePath();
  ctx.fillStyle='#245fcc';
  ctx.fill();
  ctx.stroke();
  ctx.restore();
 }
 const map=new THREE.CanvasTexture(canvas);
 map.colorSpace=THREE.SRGBColorSpace;
 map.anisotropy=2;
 return new THREE.Mesh(new THREE.SphereGeometry(.24,24,16),
  new THREE.MeshStandardMaterial({map,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.19,roughness:.64}));
}

const up=new THREE.Vector3(0,1,0);

export class BallModel {
 constructor(){
  this.root=new THREE.Group();
  this.mesh=makeBall();
  this.root.add(this.mesh);
  this.axis=new THREE.Vector3();
  this.spin=new THREE.Euler();
  this.spinQuaternion=new THREE.Quaternion();
 }
 update(ball,time,inspect=false){
  const {impact}=ball;
  const age=impact?Math.max(0,time-impact.time):Infinity;
  const fraction=Math.min(age/.20,1);
  const squeeze=fraction<1?-impact.strength*Math.cos(fraction*Math.PI*1.8)*(1-fraction)**1.65:0;
  const axial=1+squeeze,radial=1/Math.sqrt(axial);
  this.root.position.copy(ball);
  this.root.scale.set(radial,axial,radial);
  this.root.quaternion.identity();
  if(fraction<1){
   this.axis.set(impact.x,impact.y,impact.z);
   if(this.axis.lengthSq()>.000001)this.root.quaternion.setFromUnitVectors(up,this.axis.normalize());
   if(impact.ground){
    const radius=this.mesh.geometry.parameters.radius;
    const nearFloor=Math.max(0,1-(ball.y-radius)/.25);
    this.root.position.y+=radius*squeeze*nearFloor;
   }
  }
  if(inspect)this.spin.set(.31,ball.angle,.45);
  else this.spin.set(.31,ball.angle*.42-.40,ball.angle);
  this.spinQuaternion.setFromEuler(this.spin);
  this.mesh.quaternion.copy(this.root.quaternion).invert().multiply(this.spinQuaternion);
 }
}

// Small pixel-art official, separate from the athletes and the coach.
export function makeRefereeTexture(){
 const c=document.createElement('canvas');c.width=32;c.height=64;
 const x=c.getContext('2d');x.imageSmoothingEnabled=false;
 const r=(color,a,b,w,h)=>{x.fillStyle=color;x.fillRect(a,b,w,h)};
 r('#17242d',9,3,14,15);r('#25313a',8,5,16,10);r('#c18a65',10,8,12,10);
 r('#202a30',10,4,12,5);r('#202a30',9,7,2,6);r('#202a30',21,7,2,6);
 r('#27323c',11,11,2,2);r('#27323c',19,11,2,2);r('#e2a477',14,18,5,3);
 r('#20313c',6,20,20,21);r('#f2f4ee',8,21,16,18);r('#d5e3df',12,20,8,3);
 r('#477da5',15,23,2,15);r('#25547d',8,22,2,16);r('#25547d',22,22,2,16);
 r('#c18a65',5,24,3,14);r('#c18a65',24,24,3,14);r('#d39a70',5,35,3,5);r('#d39a70',24,35,3,5);
 r('#151f2b',8,39,16,15);r('#1d2b37',9,40,6,16);r('#1d2b37',17,40,6,16);
 r('#18232a',7,55,9,5);r('#18232a',17,55,9,5);r('#dae1dc',7,59,9,2);r('#dae1dc',17,59,9,2);
 return texture(c);
}

export function addRefereeStand(scene,box){
 const metal=0xa4b9bb,platform=0x314e59;
 box(0,1.4,-6.05,1.5,.16,1.25,platform);
 for(const x of [-.65,.65])for(const z of [-6.55,-5.55])box(x,.68,z,.1,1.35,.1,metal);
 for(const x of [-.65,.65]){
  box(x,1.95,-6.55,.09,1,.09,metal);
  box(x,1.95,-5.55,.09,1,.09,metal);
  box(x,2.42,-6.05,.09,.08,1.08,metal);
 }
 box(0,2.42,-6.55,1.35,.08,.09,metal);
 for(let y=.3;y<1.35;y+=.3)box(-.72,y,-6.05,.08,.07,1,metal);
 const referee=new THREE.Sprite(new THREE.SpriteMaterial({map:makeRefereeTexture(),transparent:true,depthWrite:false}));
 referee.center.set(.5,.03);referee.scale.set(1.05,1.85,1);referee.position.set(0,1.49,-6.04);scene.add(referee);
}
