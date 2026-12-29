import * as THREE from 'three';
import {PlayerModel} from './player-model.js';
import {homeTeam} from './teams.js';

export function createPreview(host){
 const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true});
 renderer.setPixelRatio(Math.min(2,devicePixelRatio));
 host.replaceChildren(renderer.domElement);
 const scene=new THREE.Scene(),model=new PlayerModel();
 const camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,12);
 camera.position.set(0,.8,5);
 camera.lookAt(0,.8,0);
 const key=new THREE.DirectionalLight(0xffeee2,2.05);
 key.position.set(3,5,4);
 scene.add(model.root,key,new THREE.HemisphereLight(0xfffaff,0xffb89e,1.55));
 function resize(){
  const w=host.clientWidth,h=host.clientHeight;
  if(!w||!h)return;
  const height=Math.max(1.85,1.38*h/w);
  camera.top=height/2;camera.bottom=-height/2;
  camera.right=height*w/h/2;camera.left=-camera.right;
  camera.updateProjectionMatrix();
  renderer.setSize(w,h,false);
 }
 new ResizeObserver(resize).observe(host);
 const p={team:0,id:0,y:0,vy:0,actionTime:0,facing:Math.PI/2};
 let frame;
 function breathe(now){
  const time=now/1000;
  model.update(p,{dt:1/30,time,warmup:true});
  model.headPivot.rotation.x-=.10;
  model.body.position.y+=.014*Math.sin(time*4);
  model.hands.forEach(hand=>hand.position.y-=.022*Math.sin(time*4));
  renderer.render(scene,camera);
  frame=requestAnimationFrame(breathe);
 }
 return {
  show(a){
   model.setUniform(homeTeam,a.id,a.role==='Líbero');
   if(!frame){resize();breathe(performance.now())}
  },
  stop(){cancelAnimationFrame(frame);frame=null}
 };
}
