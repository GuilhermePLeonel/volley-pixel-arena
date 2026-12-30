import * as THREE from 'three';

const capacity=64,lifetime=.34;
const colors={white:0xffffff,blue:0x219bff,gold:0xffd520};

export class PowerEffects {
 constructor(scene,ballRadius){
  this.radius=ballRadius;
  this.points=[];
  this.tangent=new THREE.Vector3();
  this.eye=new THREE.Vector3();
  this.side=new THREE.Vector3();
  const geometry=new THREE.BufferGeometry();
  this.positions=new THREE.BufferAttribute(new Float32Array(capacity*6),3).setUsage(THREE.DynamicDrawUsage);
  this.uv=new THREE.BufferAttribute(new Float32Array(capacity*4),2).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position',this.positions);
  geometry.setAttribute('uv',this.uv);
  const indices=[];
  for(let i=0;i<2*(capacity-1);i+=2)indices.push(i,i+1,i+2,i+2,i+1,i+3);
  geometry.setIndex(indices);
  const material=new THREE.ShaderMaterial({
   transparent:true,depthWrite:false,side:THREE.DoubleSide,
   uniforms:{tint:{value:new THREE.Color()}},
   vertexShader:`
    varying vec2 v;
    void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
   `,
   fragmentShader:`
    varying vec2 v;
    uniform vec3 tint;
    void main(){
     float edge=abs(v.x);
     float alpha=(1.-smoothstep(.76,1.,edge))*pow(v.y,.65)*.9;
     gl_FragColor=vec4(mix(tint,vec3(1.),.22*(1.-edge)),alpha);
     #include <colorspace_fragment>
    }
   `,
  });
  material.forceSinglePass=true;
  this.trail=new THREE.Mesh(geometry,material);
  this.trail.frustumCulled=false;
  this.trail.visible=false;
  this.rim=new THREE.Mesh(new THREE.SphereGeometry(ballRadius*1.065,32,20),
   new THREE.MeshBasicMaterial({side:THREE.BackSide,transparent:true,opacity:.91,depthWrite:false}));
  this.rim.visible=false;
  scene.add(this.trail,this.rim);
 }

 update(game,camera,root){
  const {ball,clock,flight}=game,points=this.points;
  const visible=ball.live||!!game.groundBounce;
  this.rim.visible=visible;
  this.trail.visible=false;
  if(!visible||this.ball!==ball||clock<this.lastClock){
   points.length=0;
   this.ball=ball;
   if(!visible)return;
  }
  this.lastClock=clock;
  const tint=ball.comet?(flight?.special?colors.blue:colors.gold):colors.white;
  this.rim.material.color.setHex(tint);
  this.trail.material.uniforms.tint.value.setHex(tint);
  this.rim.position.copy(root.position);
  this.rim.scale.copy(root.scale);
  this.rim.quaternion.copy(root.quaternion);

  // Sample real world positions, including tosses, deflections and bounces.
  while(points.length&&clock-points[0].time>lifetime)points.shift();
  const last=points.at(-1);
  if(last&&last.distanceToSquared(root.position)>16)points.length=0;
  if(!points.length||last.distanceToSquared(root.position)>.00001){
   if(points.length===capacity)points.shift();
   const point=root.position.clone();
   point.time=clock;
   points.push(point);
  }
  const end=points.length-1;
  if(end<1)return;
  points[end].distance=0;
  for(let i=end-1;i>=0;i--)points[i].distance=points[i+1].distance+points[i].distanceTo(points[i+1]);
  const length=points[0].distance;
  if(length<.025)return;
  // Face the ribbon toward the camera so its width matches the projected sphere.
  for(let i=0;i<=end;i++){
   const point=points[i];
   this.tangent.subVectors(points[Math.min(i+1,end)],points[Math.max(0,i-1)]);
   this.eye.subVectors(camera.position,point);
   this.side.crossVectors(this.tangent,this.eye).normalize();
   const t=1-point.distance/length;
   const width=this.radius*(1-(1-t)**1.75);
   for(let j=0;j<2;j++){
    const offset=width*(j?1:-1);
    this.positions.setXYZ(i*2+j,point.x+this.side.x*offset,point.y+this.side.y*offset,point.z+this.side.z*offset);
    this.uv.setXY(i*2+j,j?1:-1,t*Math.min(1,length/.45));
   }
  }
  this.positions.needsUpdate=this.uv.needsUpdate=true;
  this.trail.geometry.setDrawRange(0,end*6);
  this.trail.visible=true;
 }
}
