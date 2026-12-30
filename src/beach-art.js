import {BEACH_LENGTH,BEACH_WIDTH} from './physics.js';
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export function beachArt(){
 const length=BEACH_LENGTH/2,width=BEACH_WIDTH/2;
 const group=new THREE.Group(),pieces=[];
 const clock={value:0};
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(180,180),new THREE.ShaderMaterial({
  uniforms:{clock},
  vertexShader:`
   varying vec2 p;
   void main(){
    p=(modelMatrix*vec4(position,1.)).xz;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec2 p;
   uniform float clock;
   float hash(vec2 v){return fract(sin(dot(v,vec2(17.124,62.17)))*1352.17);}
   void main(){
    float t=clock*.8;
    float shore=p.y-10.6+.5*sin(p.x*.54)+.18*sin(2.3*p.x+t)+.35*sin(t);
    float grain=hash(floor(p*27.));
    float inside=step(abs(p.x),${length.toFixed(1)})*step(abs(p.y),${width.toFixed(1)});
    vec3 sand=mix(vec3(.97,.69,.36),vec3(.94,.61,.28),inside);
    sand*=.91+.14*grain+.04*sin(3.*p.x+sin(4.*p.y));
    if(grain>.974)sand*=.77;
    vec3 sea=mix(vec3(.04,.81,.68),vec3(.008,.24,.55),smoothstep(0.,15.,shore));
    float swell=sin(shore*2.+t*2.+.55*sin(p.x*2.));
    sea+=vec3(.035,.11,.09)*step(.7,swell);
    if(swell>.93&&hash(floor(p*vec2(2.,9.)))>.85)sea+=.34;
    vec3 color=mix(sand,sea,smoothstep(-.42,.1,shore));
    if(abs(shore+.02)<.13+.17*grain)color=vec3(.97,1.,.98);
    color=mix(color,vec3(.63,.90,1.),smoothstep(23.,65.,p.x));
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
   }`
 }));
 ground.rotation.x=-Math.PI/2;
 ground.position.y=.04;
 group.add(ground);
 function add(geometry,color,x,y,z){
  const g=geometry.index?geometry.toNonIndexed():geometry;
  g.translate(x,y,z);
  const colors=new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*3),3);
  const tint=new THREE.Color(color);
  for(let i=0;i<colors.count;i++)colors.setXYZ(i,tint.r,tint.g,tint.b);
  g.setAttribute('color',colors);
  pieces.push(g);
 }
 function box(x,y,z,w,h,d,color){add(new THREE.BoxGeometry(w,h,d),color,x,y,z)}
 const blue=0x0855b3;
 box(0,.066,0,.082,.035,BEACH_WIDTH,blue);
 for(const sign of [-1,1]){
  box(0,.066,sign*width,BEACH_LENGTH+.08,.035,.082,blue);
  box(sign*length,.066,0,.082,.035,BEACH_WIDTH+.08,blue);
  box(0,1.35,sign*(width+.55),.16,2.7,.16,0xff7b21);
  for(let i=0;i<8;i++)box(0,2.625+i*.125,sign*width,.073,.125,.073,i%2?0xffffff:0xe53935);
 }
 function palm(x,z,h){
  const lean=Math.sign(z)*.45;
  for(let j=0;j<9;j++)add(new THREE.CylinderGeometry(.145,.19,h/9+.04,7),j%2?0x9b552f:0xb97542,x,h*(j+.5)/9,z+lean*j*j/81);
  for(let i=0;i<10;i++){
   const a=i*2.4,length=1.9+.47*Math.sin(i*7),rise=i%2?.85:.42;
   const g=new THREE.OctahedronGeometry(1);
   g.scale(length*.52,.105,.39);
   const pos=g.attributes.position;
   for(let k=0;k<pos.count;k++){
    const f=pos.getX(k)/length+.5;
    pos.setY(k,pos.getY(k)+rise*Math.sin(f*Math.PI)-f*.52);
   }
   g.computeVertexNormals();g.translate(length/2,0,0);g.rotateY(a);
   add(g,[0x19835b,0x47b342,0x92c943][i%3],x,h,z+lean);
  }
 }
 function parasol(x,z,color){
  add(new THREE.CylinderGeometry(.04,.055,2.25,6),0x9b6842,x,1.12,z);
  for(let i=0;i<10;i++)add(new THREE.ConeGeometry(1.4,.63,1,1,true,i*Math.PI/5,Math.PI/5),
    i%2?0xfff4de:color,x,2.3,z);
  box(x-1,.061,z,2.1,.019,.93,color);
  for(const dx of [-1.82,-.18])box(x+dx,.073,z,.12,.014,.93,0xffffff);
 }
 for(const [x,z,h] of [[9,-7.8,4.8],[17,7.7,5.1],[-6,-9,4.1],[-9,9.8,5.2],[14,-4,5.4],[20,-1,4.5],[26,4.2,5.2],[25,-9,5.8]])palm(x,z,h);
 for(const [x,z,c] of [[6,-6.9,0xe64435],[11,6.6,0x14acd0],[13,1.7,0xff7838],[16,-7,0xffcf21],[22,4,0xe64435],[-5,7.7,0xff9e17],[-2,-9,0x14acd0]])parasol(x,z,c);
 // Small sailboats off the shoreline.
 for(const [x,z,c] of [[16,14,0xff6037],[28,17,0xffcf21],[37,24,0x0090bc]]){
  box(x,.23,z,.75,.32,2.7,0x20415c);
  box(x,.44,z,.8,.13,2.8,0xffffff);
  box(x,1.7,z,.06,3,.06,0x704639);
  for(const k of [-1,1]){
   const g=new THREE.BufferGeometry();
   g.setAttribute('position',new THREE.Float32BufferAttribute([0,.65,0,0,.65,1.23*k,0,k===1?3.2:2.35,0],3));
   g.computeVertexNormals();g.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,0,1,1,0],2));
   add(g,k===1?c:0xffffff,x,0,z);
  }
 }
 group.add(new THREE.Mesh(mergeGeometries(pieces),new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide,flatShading:true})));
 group.userData.clock=clock;
 return group;
}
