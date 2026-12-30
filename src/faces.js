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
 // Stagger the curls along the temples and nape, leaving the eyes clear.
 if(radius>=.12&&id!=='bahia'){
  const size=.13+radius*.49;
  for(let row=0;row<3;row++){
   for(let i=0;i<19;i++){
    const a=(i+row*.47)*2*Math.PI/19;
    const front=Math.cos(a);
    const wave=Math.sin(i*3.7+row*2.4);
    const y=.82+volume*.19-row*.244+.044*wave;
    const hairline=front>.62?.65:front>.22?.42:.17;
    if(y<hairline)continue;
    const curl=new THREE.SphereGeometry(1,7,5);
    const r=size*(1+.13*wave);
    curl.scale(r*1.16,r,r*1.14);
    const spread=(row===0?.91:.975)+(id==='gabe'?.045:0);
    curl.translate(spread*Math.sin(a),y,spread*front);
    locks.push(curl);
   }
  }
 }
 return mergeGeometries(locks);
}
export function faceFor(id,inCourt=false){
 const key=inCourt?id+'-court':id;
 if(cache.has(key))return cache.get(key);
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
  // Symmetric cheek curves, joined sideburns and a raised centre under the lip.
  c.fillStyle=hair;
  c.beginPath();
  c.moveTo(0,128);c.lineTo(0,69);c.lineTo(20,49);c.lineTo(27,49);
  c.bezierCurveTo(30,88,39,105,52,103);
  c.bezierCurveTo(58,102,57,94,64,94);
  c.bezierCurveTo(71,94,70,102,76,103);
  c.bezierCurveTo(89,105,98,88,101,49);
  c.lineTo(108,49);c.lineTo(128,69);c.lineTo(128,128);
  c.closePath();c.fill();
 }else if(beard==='goatee'||beard==='chin'){
  c.fillRect(43,113,42,15);
  for(const sign of [-1,1])line(hair,beard==='chin'?6:10,64,114,64+sign*14,113,64+sign*22,104);
  if(beard==='goatee')oval(64,101,5,4,hair);
 }
 for(const sign of [-1,1]){
  if(inCourt){
   const x=64+sign*15;
   line('#100c10',6.5,x-sign*9,45+brow,x,43,x+sign*9,44-brow);
   oval(x,60,5.9,9.8,'#090810');
   oval(x-1.5,56,1.8,2.5,'white');
   if(beard&&beard!=='chin')line(hair,id==='gabe'?4.5:6,64+sign,75,64+sign*8,72,64+sign*14,77);
   if(glasses){
    c.strokeStyle='#100e14';c.lineWidth=3.3;c.beginPath();(c.roundRect??c.rect).call(c,x-12,49,24,23,5);c.stroke();
    line('#100e14',3.4,x+sign*12,55,x+sign*24,53);
   }
   continue;
  }
  const x=64+sign*12;
  line(hair,3.5,x-sign*6,47+brow,x,45,x+sign*6,46-brow);
  oval(x,60,3.25,6.4,'#171220');oval(x-.7,57,1,1.65,'white');
  if(beard&&beard!=='chin')line(hair,id==='gabe'?1.8:3.6,64+sign,74,64+sign*6,73,64+sign*10,77);
  if(glasses){
   c.strokeStyle='#17121b';c.lineWidth=2.8;c.beginPath();(c.roundRect??c.rect).call(c,x-10,50,20,19,4);c.stroke();
   line('#17121b',2.8,x+sign*10,55,x+sign*29,53);
   line('#ffe7d6',1,x-7,55,x-4,53);
  }
 }
 if(glasses)line('#17121b',3,60,57,68,57);
 if(inCourt){c.translate(64,84);c.scale(1.48,1.26);c.translate(-64,-82);}
 if(smile===2){
  c.fillStyle='#331a25';c.beginPath();c.moveTo(52,80);c.quadraticCurveTo(64,102,76,80);c.fill();
  line('#fff8e9',3,55,81,64,84,73,81);
 }else line(inCourt?'#1b0d13':'#381b21',inCourt?3.9:2.4,57,82,64,82+6*smile,71,82);
 const texture=new THREE.CanvasTexture(canvas);
 if(inCourt)texture.anisotropy=4;
 texture.colorSpace=THREE.SRGBColorSpace;
 const result={texture,hair,geometry:hairMesh(volume,radius,id)};
 cache.set(key,result);
 return result;
}
