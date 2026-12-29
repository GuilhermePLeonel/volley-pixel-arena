import * as THREE from 'three';

const steps=23;
const strands=3;
const sparks=14;
const arcVertices=(steps+1)*2*strands;
const palettes={
 gold:[0xff9c28,0xffdc54,0xfff8c0],
 blue:[0x2176ff,0x47e8ff,0xd8fbff],
 violet:[0x8e44eb,0xd18aff,0xf4ddff],
};

export class PlayerAura {
 constructor(scene){
  const count=arcVertices+sparks*4;
  this.positions=new THREE.BufferAttribute(new Float32Array(count*3),3);
  this.charge=new THREE.BufferAttribute(new Float32Array(count),1);
  const uv=new THREE.BufferAttribute(new Float32Array(count*2),2);
  for(const attribute of [this.positions,this.charge])attribute.setUsage(THREE.DynamicDrawUsage);
  const indices=[];
  for(let arc=0;arc<strands;arc++)for(let i=0;i<=steps;i++){
   const index=(arc*(steps+1)+i)*2;
   uv.setXY(index,0,i/steps);
   uv.setXY(index+1,1,i/steps);
   if(i<steps)indices.push(index,index+1,index+2,index+1,index+3,index+2);
  }
  for(let i=0;i<sparks;i++){
   const index=arcVertices+i*4;
   uv.setXY(index,0,0);uv.setXY(index+1,1,0);
   uv.setXY(index+2,0,1);uv.setXY(index+3,1,1);
   indices.push(index,index+1,index+2,index+1,index+3,index+2);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',this.positions);
  geometry.setAttribute('charge',this.charge);
  geometry.setAttribute('uv',uv);
  geometry.setIndex(indices);
  const material=new THREE.ShaderMaterial({
   transparent:true,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true,
   uniforms:{
    shade:{value:new THREE.Color()},color:{value:new THREE.Color()},highlight:{value:new THREE.Color()},
    intensity:{value:1},
   },
   vertexShader:`
    attribute float charge;
    varying vec2 stripe;
    varying float energy;
    void main(){
     stripe=uv;
     energy=charge;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
    }
   `,
   fragmentShader:`
    uniform vec3 shade,color,highlight;
    uniform float intensity;
    varying vec2 stripe;
    varying float energy;
    void main(){
     float edge=abs(stripe.x*2.0-1.0);
     float glow=1.0-smoothstep(.10,1.0,edge);
     float core=1.0-smoothstep(.13,.44,edge);
     vec3 tint=mix(mix(shade,color,glow),highlight,core*.86);
     float ends=smoothstep(0.0,.12,stripe.y)*(1.0-smoothstep(.82,1.0,stripe.y));
     float alpha=(.42*glow+.56*core)*ends*energy*intensity;
     gl_FragColor=vec4(tint,alpha);
     #include <colorspace_fragment>
    }
   `,
  });
  this.mesh=new THREE.Mesh(geometry,material);
  this.mesh.visible=false;
  this.mesh.frustumCulled=false;
  scene.add(this.mesh);
  this.eye=new THREE.Vector3();
  this.tangent=new THREE.Vector3();
  this.side=new THREE.Vector3();
  this.palette=null;
 }
 pair(index,x,y,z,energy){
  const {positions,charge,side}=this;
  positions.setXYZ(index,x-side.x,y-side.y,z-side.z);
  positions.setXYZ(index+1,x+side.x,y+side.y,z+side.z);
  charge.setX(index,energy);
  charge.setX(index+1,energy);
 }
 update(root,camera,palette,time,intensity=1){
  this.mesh.visible=Boolean(palette);
  if(!palette)return;
  const {uniforms}=this.mesh.material;
  if(this.palette!==palette){
   const [shade,color,highlight]=palettes[palette];
   uniforms.shade.value.setHex(shade);
   uniforms.color.value.setHex(color);
   uniforms.highlight.value.setHex(highlight);
   this.palette=palette;
  }
  const scale=root.scale.x;
  const special=palette==='blue';
  this.mesh.scale.setScalar(scale);
  this.mesh.position.copy(root.position);
  this.eye.subVectors(camera.position,root.position).normalize();
  for(let arc=0;arc<strands;arc++)for(let i=0;i<=steps;i++){
   const t=i/steps;
   const a=time*(arc%2?5:-6)+arc*2.2+t*(arc?4.1:5.6);
   const radius=.77+arc*.095+.12*Math.sin(t*5+arc);
   const y=arc?.42+arc*.15+1.49*t:.17+.57*t+.10*Math.sin(a*2);
   const pulse=.62+.38*(.5+.5*Math.sin(t*17-time*11+arc))**2;
   const width=(special?.115:.091)*(.59+.41*pulse);
   this.tangent.set(-Math.sin(a),arc?.41:.18,Math.cos(a));
   this.side.crossVectors(this.eye,this.tangent).normalize().multiplyScalar(width);
   this.pair((arc*(steps+1)+i)*2,Math.cos(a)*radius,y,Math.sin(a)*radius,pulse);
  }
  for(let i=0;i<sparks;i++){
   const phase=(time*(special?1.75:1.45)+i*.618)%1;
   const angle=i*2.399+time*1.55;
   const radius=.73+phase*.49;
   const x=Math.cos(angle)*radius,z=Math.sin(angle)*radius;
   const y=.16+phase*(1.55+(i%3)*.21);
   const energy=Math.sin(phase*Math.PI);
   const index=arcVertices+i*4;
   this.side.set(this.eye.z,0,-this.eye.x).normalize().multiplyScalar(.038+.013*(i%3));
   this.pair(index,x,y,z,energy);
   this.side.multiplyScalar(.62);
   this.pair(index+2,x+Math.cos(angle)*.045,y+.16+.03*(i%3),z+Math.sin(angle)*.045,energy);
  }
  uniforms.intensity.value=intensity;
  this.positions.needsUpdate=true;
  this.charge.needsUpdate=true;
 }
}
