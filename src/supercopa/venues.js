import {Group} from 'three';

export const venueLooks={
 ciep:{floor:[0x9caaab,0x91a2a6],border:0x647d83,background:0x879f9c,wall:0xacbfbe,trim:0x337aa6,gym:'arches'},
 'thiago-costa':{floor:[0x628571,0x587c6d],border:0x88574d,background:0x73998d,wall:0xb4a784,trim:0x376d97,gym:'trusses'},
 sombrinha:{floor:[0x9ea0a3,0x8f9298],border:0x773d48,background:0x4d4450,wall:0xa4a4a6,trim:0x723848,gym:'annex'},
 'arena-sombrao':{floor:[0xa1aaad,0x9da5ab],border:0x703142,background:0x3d3842,wall:0xc1bcb7,trim:0x742d3a,gym:'arena'},
};

export function mountGym(view,look){
 const group=new Group();
 const box=(...args)=>{
  const mesh=view.box(...args);
  group.add(mesh);
  return mesh;
 };
 const {gym,wall,trim}=look;
 const tall=gym==='arena'?8.7:gym==='annex'?4.8:6.8;
 box(13.8,tall/2,0,.35,tall,22,wall);
 box(13.57,.6,0,.1,1.2,22,trim);
 box(13.56,tall-.35,0,.15,.65,22,trim);

 if(gym==='arches'){
  for(let z=-9;z<=9;z+=3){
   box(13.55,3.9,z,.12,4.9,2.25,0xcadbd7);
   for(const y of [2.1,4.6]){
    box(13.48,y,z,.1,.9,1.77,0x5a889a);
    box(13.47,y+.52,z,.1,.16,1.27,0x5a889a);
    box(13.43,y-.3,z,.13,.12,1.83,0x74a4bc);
   }
  }
  for(const z of [-9.7,9.7])for(const x of [6,9.7,13.3]){
   box(x,2.5,z,.45,5,.45,trim);
   box(x,5.11,z,1.3,.38,.58,0x89b2bf);
  }
 }else if(gym==='trusses'){
  for(let z=-9;z<=9;z+=3){
   box(13.55,4.65,z,.13,.63,2.05,0x5e726d);
   box(13.49,4.67,z,.09,.13,1.98,0xb4b495);
  }
  for(const x of [5.8,9.8,13]){
   for(const side of [-1,1]){
    box(x,2.9,side*10.05,.23,5.8,.27,trim);
    box(x,6.1,side*5.1,.22,.19,10.7,trim).rotation.x=side*.115;
    box(x,5.65,side*5.1,.13,.16,10.35,trim);
   }
  }
  for(const side of [-1,1]){
   box(10.1,4,side*10.11,5.6,2.1,.1,0x8aa492);
   box(10.1,5.1,side*10.11,5.6,.16,.2,trim);
  }
 }else{
  for(let z=-10;z<=10;z+=2.5){
   box(13.55,tall*.53,z,.18,tall*.8,.27,0xe0d9cf);
   box(13.42,tall*.72,z,.12,.31,.35,0xfbf1c8);
  }
  if(gym==='arena'){
   box(13.46,1.8,6.4,.16,3.6,2.1,0x3b3238);
   box(13.33,2.8,6.4,.18,1.2,1.9,0xc4a77c);
   for(const x of [6,9.3,12.6])for(const side of [-1,1]){
    box(x,3.55,side*11.05,.32,7.1,.3,trim);
    box(x,6.98,side*5.6,.16,.22,11.2,0x4b4650);
   }
  }
 }
 view.scene.add(group);
 return group;
}
