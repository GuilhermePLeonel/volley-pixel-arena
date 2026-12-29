import * as THREE from 'three';

const plane=new THREE.PlaneGeometry(1,1);
const palettes={
 gold:[0xffa21c,0xffd943,0xfffbc2],
 blue:[0x236bf4,0x36d9ff,0xd9fbff],
 violet:[0x8735e3,0xc877ff,0xf4d9ff],
};

export class PlayerAura {
 constructor(scene){
  const material=new THREE.ShaderMaterial({
   transparent:true,depthWrite:false,
   uniforms:{
    outer:{value:new THREE.Color()},inner:{value:new THREE.Color()},light:{value:new THREE.Color()},
    time:{value:0},intensity:{value:1},
   },
   vertexShader:`
    varying vec2 auraUv;
    void main(){
     auraUv=uv;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
    }
   `,
   fragmentShader:`
    uniform vec3 outer, inner, light;
    uniform float time, intensity;
    varying vec2 auraUv;
    void main(){
     vec2 p=auraUv*2.0-1.0;
     p.x+=sin(p.y*6.0-time*5.0)*.036;
     float theta=atan(p.y*.90,p.x);
     float radius=length(vec2(p.x,p.y*.94));
     float teeth=pow(.5+.5*sin(theta*17.0-time*4.0+p.y*3.7),3.3);
     float flare=pow(.5+.5*sin(theta*9.0+time*2.8),3.0);
     float top=smoothstep(-.84,.70,p.y);
     float boundary=.70+(.11+.06*top)*teeth+.095*flare;
     float field=boundary-radius;
     float edge=1.0-smoothstep(.0,.17,abs(field));
     float flame=smoothstep(-.045,.075,field);
     float innerWall=smoothstep(.34,.70,radius);
     float streak=pow(.5+.5*sin(32.0*p.x+7.0*p.y-time*12.0),5.0);
     float taper=smoothstep(-1.0,-.73,p.y)*(1.0-smoothstep(.89,1.0,p.y));
     vec3 color=mix(outer,inner,clamp(.23+innerWall*.47+streak*.30,0.0,1.0));
     color=mix(color,light,edge*.42+streak*.25);
     float alpha=flame*(.095+innerWall*.32+edge*.24+streak*.16)*taper*intensity;
     gl_FragColor=vec4(color,alpha);
     #include <colorspace_fragment>
    }
   `,
  });
  this.mesh=new THREE.Mesh(plane,material);
  this.mesh.visible=false;
  this.mesh.frustumCulled=false;
  this.cameraDirection=new THREE.Vector3();
  this.palette=null;
  scene.add(this.mesh);
 }
 update(root,camera,palette,time,intensity=1){
  this.mesh.visible=Boolean(palette);
  if(!palette)return;
  const {uniforms}=this.mesh.material;
  if(this.palette!==palette){
   const [outer,inner,light]=palettes[palette];
   uniforms.outer.value.setHex(outer);
   uniforms.inner.value.setHex(inner);
   uniforms.light.value.setHex(light);
   this.palette=palette;
  }
  const scale=root.scale.x;
  const pulse=.95+.05*Math.sin(time*13);
  this.mesh.scale.set(2.52*scale*pulse,3.24*scale*pulse,1);
  this.mesh.position.copy(root.position);
  this.mesh.position.y+=1.06*scale;
  this.cameraDirection.subVectors(this.mesh.position,camera.position).normalize();
  this.mesh.position.addScaledVector(this.cameraDirection,.52*scale);
  this.mesh.quaternion.copy(camera.quaternion);
  uniforms.time.value=time;
  uniforms.intensity.value=intensity;
 }
}
