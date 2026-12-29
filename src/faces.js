import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {athleteById} from './roster.js';

// Hair volume, curl radius, facial hair, glasses, smile, brow inclination.
const looks={
 thiago:[.16,.15,'',false,1,2],
 gaga:[0,0,'full',false,2,0],
 betinho:[.03,.06,'chin',false,2,1],
 joao:[.08,.09,'',false,0,2],
 ryan:[.34,.21,'goatee',false,0,3],
 leonel:[.19,.16,'goatee',false,1,3],
 gn:[.17,.14,'full',false,0,3],
 fabio:[.12,.12,'full',false,2,1],
 bahia:[.27,.2,'stache',false,2,1],
 'felipe-potter':[.34,.21,'',true,1,3],
 pele:[.09,.1,'full',false,2,1],
 ronan:[.07,.08,'goatee',false,2,2],
 lucas:[.14,.12,'full',true,0,2],
 gabe:[.41,.23,'stache',false,1,0],
 lionel:[.31,.19,'',true,2,0],
};
const cache=new Map();
function hairMesh(volume,radius,id){
 if(!radius)return null;
 const locks=[];
 for(let row=0;row<3;row++){
  const count=[20,14,7][row];
  for(let i=0;i<count;i++){
   const a=(i+row*.5)*2*Math.PI/count;
   const r=[.84,.58,.26][row],wave=Math.sin(i*17+row*5);
   const size=radius*(1+.23*wave);
   const lock=new THREE.SphereGeometry(1,8,6);
   lock.scale(.21+size*.35,size,.21+size*.3);
   lock.translate(r*Math.sin(a),.82+row*.092+volume*.59+.05*wave+
    (id==='bahia'?.14*Math.sin(a):0),(r+volume*.21)*Math.cos(a));
   locks.push(lock);
  }
 }
 return mergeGeometries(locks);
}
export function faceFor(id){
 if(cache.has(id))return cache.get(id);
 const [volume,radius,beard,glasses,smile,brow]=looks[id]??looks.joao;
 const skin=athleteById(id)?.skin??'#c88c64';
 const hair=id==='bahia'?'#563022':id==='gaga'?'#392521':'#211820';
 const canvas=document.createElement('canvas');
 canvas.width=512;canvas.height=256;
 const c=canvas.getContext('2d');
 c.scale(2,2);
 c.lineCap=c.lineJoin='round';
 function line(color,width,...points){
  c.strokeStyle=color;c.lineWidth=width;c.beginPath();
  c.moveTo(points[0],points[1]);
  if(points.length===6)c.quadraticCurveTo(...points.slice(2));
  else c.lineTo(...points.slice(2));
  c.stroke();
 }
 function oval(x,y,w,h,color){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill();
 }
 c.fillStyle=skin;c.fillRect(0,0,256,128);
 c.fillStyle=hair;c.beginPath();c.moveTo(0,0);c.lineTo(256,0);
 for(let x=256;x>=0;x--){
  const front=Math.cos((x-64)*Math.PI/128);
  const edge=id==='gaga'?Math.max(0,40-65*front):front>.64?29+volume*26+radius*12*Math.sin(x*.69):56-front*29;
  c.lineTo(x,edge);
 }
 c.fill();
 if(beard==='full'){
  c.fillRect(0,76,256,52);
  oval(64,75,30,22,skin);
  for(const sign of [-1,1])line(hair,12,64+sign*40,41,64+sign*33,79,64+sign*16,98);
 }else if(beard==='goatee'||beard==='chin'){
  c.fillRect(43,113,42,15);
  for(const sign of [-1,1])line(hair,beard==='chin'?6:10,64,114,64+sign*14,113,64+sign*22,104);
  if(beard==='goatee')oval(64,101,5,4,hair);
 }
 for(const sign of [-1,1]){
  const x=64+sign*12;
  line(hair,3.5,x-sign*6,47+brow,x,45,x+sign*6,46-brow);
  oval(x,60,3.25,6.4,'#171220');oval(x-.7,57,1,1.65,'white');
  if(beard&&beard!=='chin')line(hair,id==='gabe'?1.8:3.6,64+sign,74,64+sign*6,73,64+sign*10,77);
  if(glasses){
   c.strokeStyle='#17121b';c.lineWidth=2.8;c.beginPath();c.roundRect(x-10,50,20,19,4);c.stroke();
   line('#17121b',2.8,x+sign*10,55,x+sign*29,53);
   line('#ffe7d6',1,x-7,55,x-4,53);
  }
 }
 if(glasses)line('#17121b',3,62,57,66,57);
 if(smile===2){
  c.fillStyle='#331a25';c.beginPath();c.moveTo(52,80);c.quadraticCurveTo(64,102,76,80);c.fill();
  line('#fff8e9',3,55,81,64,84,73,81);
 }else line('#381b21',2.4,57,82,64,82+6*smile,71,82);
 const texture=new THREE.CanvasTexture(canvas);
 texture.colorSpace=THREE.SRGBColorSpace;
 const result={texture,hair,geometry:hairMesh(volume,radius,id)};
 cache.set(id,result);
 return result;
}
