import * as THREE from 'three';

const seatsPerSide=4*23;

export class Stands {
 constructor(scene,crest){
  this.time=0;this.flags=[];this.dummy=new THREE.Object3D();
  this.crowds=[-1,1].map(side=>{
   const geometry=new THREE.PlaneGeometry(1.03,1.03).translate(0,.43,0);
   geometry.setAttribute('spectatorCell',new THREE.InstancedBufferAttribute(new Float32Array(seatsPerSide*2),2));
   const material=new THREE.MeshBasicMaterial({transparent:true,alphaTest:.55,side:THREE.DoubleSide});
   const columns={value:1};
   material.onBeforeCompile=shader=>{
    shader.uniforms.spectatorColumns=columns;
    shader.vertexShader='attribute vec2 spectatorCell;\nuniform float spectatorColumns;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',
     '#include <uv_vertex>\nvMapUv = (uv * 0.9875 + 0.00625 + spectatorCell) / vec2(spectatorColumns, 2.0);');
   };
   const mesh=new THREE.InstancedMesh(geometry,material,seatsPerSide);
   mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
   mesh.frustumCulled=false;
   mesh.visible=false;
   scene.add(mesh);
   const people=Array.from({length:seatsPerSide},(_,id)=>{
    const row=Math.floor(id/23),column=id%23,random=Math.random();
    return {x:-12.15+column*1.1+(random-.5)*.34,y:.60+row*.45,z:side*(8.5+row*.55),
     phase:random*Math.PI*2,scale:.77+random*.38};
   });
   return {mesh,people,columns};
  });
  crest.anisotropy=2;
  const flagMaterial=new THREE.MeshBasicMaterial({map:crest,side:THREE.DoubleSide});
  const flagCanvas=document.createElement('canvas');
  flagCanvas.width=flagCanvas.height=64;
  this.rivalFlag=new THREE.CanvasTexture(flagCanvas);
  this.rivalFlag.colorSpace=THREE.SRGBColorSpace;
  const rivalMaterial=new THREE.MeshBasicMaterial({map:this.rivalFlag,side:THREE.DoubleSide});
  const poleMaterial=new THREE.MeshStandardMaterial({color:0xd6d9d1,roughness:.8});
  for(let side of [-1,1])for(let x of [-6,5]){
   let z=side*9.75,pole=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,3.2,6),poleMaterial);pole.position.set(x,2.2,z);scene.add(pole);
   let geometry=new THREE.PlaneGeometry(1.65,1.65,10,2),flag=new THREE.Mesh(geometry,side>0?rivalMaterial:flagMaterial);flag.rotation.y=-Math.PI/2;flag.position.set(x,2.95,z+.825);scene.add(flag);
   this.flags.push({geometry,initial:Float32Array.from(geometry.attributes.position.array),phase:x*.4+side});
  }
 }
 setSupporters(textures,rival){
  const flag=this.rivalFlag.image.getContext('2d');
  flag.fillStyle=rival.primary;
  flag.fillRect(0,0,64,64);
  flag.fillStyle=rival.secondary;
  flag.fillRect(0,23,64,18);
  this.rivalFlag.needsUpdate=true;
  this.crowds.forEach(({mesh,columns},side)=>{
   const texture=textures[side];
   columns.value=texture.image.width/80;
   mesh.material.map=texture;
   mesh.material.needsUpdate=true;
   const cells=mesh.geometry.attributes.spectatorCell;
   for(let i=0;i<seatsPerSide;i++)cells.setXY(i,Math.floor(Math.random()*columns.value),Math.random()>.65?1:0);
   cells.needsUpdate=true;
   mesh.visible=true;
  });
 }
 update(dt,camera){
  this.time+=Math.min(dt,.1);
  this.dummy.rotation.y=Math.atan2(camera.position.x,camera.position.z);
  for(const {mesh,people} of this.crowds){
   if(!mesh.visible)continue;
   people.forEach((person,index)=>{
    const bounce=Math.max(0,Math.sin(this.time*3.4+person.phase))*.17;
    this.dummy.position.set(person.x,person.y+bounce,person.z);
    this.dummy.scale.setScalar(person.scale);
    this.dummy.updateMatrix();
    mesh.setMatrixAt(index,this.dummy.matrix);
   });
   mesh.instanceMatrix.needsUpdate=true;
  }
  for(let flag of this.flags){let attribute=flag.geometry.attributes.position,initial=flag.initial;for(let i=0;i<attribute.count;i++){let x=initial[i*3],offset=(x+.825)/1.65;attribute.array[i*3+2]=Math.sin(this.time*2.8+x*3+flag.phase)*.1*offset}attribute.needsUpdate=true}
 }
}
