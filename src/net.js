import * as THREE from 'three';

// A suspended grid with tensioned tapes. Keep both ends fixed to the posts.
export class CourtNet {
 constructor(scene){
  const geometry=new THREE.PlaneGeometry(10,1,80,12);
  const material=new THREE.ShaderMaterial({
   side:THREE.DoubleSide,transparent:true,depthWrite:false,
   vertexShader:`
    varying vec2 grid;
    void main(){
     grid=uv;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }
   `,
   fragmentShader:`
    varying vec2 grid;
    void main(){
     vec2 cell=grid*vec2(80.,8.);
     vec2 dist=abs(fract(cell+.5)-.5);
     vec2 pixel=max(fwidth(cell),vec2(.001));
     vec2 cord=1.-smoothstep(vec2(.01),.72*pixel+.02,dist);
     float tape=max(smoothstep(.918,.946,grid.y),1.-smoothstep(.025,.048,grid.y));
     tape=max(tape,1.-smoothstep(.002,.004,abs(abs(grid.x-.5)-.45)));
     vec3 color=mix(vec3(.021,.026,.038),vec3(.98,.95,.86),tape);
     gl_FragColor=vec4(color,mix(.50*max(cord.x,cord.y),.98,tape));
     #include <colorspace_fragment>
    }`,
  });
  material.forceSinglePass=true;
  this.mesh=new THREE.Mesh(geometry,material);
  this.mesh.frustumCulled=false;
  this.position=geometry.attributes.position.setUsage(THREE.DynamicDrawUsage);
  this.uv=geometry.attributes.uv;
  this.deform(null,0);
  scene.add(this.mesh);
 }
 update(game){
  const hit=game.netImpact;
  const age=hit?game.clock-hit.time:Infinity;
  const active=age>=0&&age<1.1;
  if(active||this.active)this.deform(active?hit:null,age);
  this.active=active;
 }
 deform(hit,age){
  for(let i=0;i<this.position.count;i++){
   const z=(this.uv.getX(i)-.5)*10,v=this.uv.getY(i);
   const slack=1-z*z/25;
   let x=0;
   if(hit){
    const distance=Math.hypot(z*this.mesh.scale.z-hit.z,2.55-(1-v)-hit.y);
    const t=age-distance*.052;
    if(t>0)x=hit.force*slack**.45*Math.sin(23*t)*Math.exp(-5*t-distance*1.2)*(.6+.4*Math.sin(Math.PI*v));
   }
   this.position.setXYZ(i,x,1.60+v-slack*(.11-.06*v)-Math.abs(x)*.1,z);
  }
  this.position.needsUpdate=true;
 }
}
