import * as THREE from 'three';

// A single hard terminator, independent of environment lights and reflections.
export function celMaterial(map=null){
 const material=new THREE.MeshBasicMaterial({map,toneMapped:false});
 material.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 celNormal;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   celNormal=normalMatrix*normal;
  `);
  shader.fragmentShader='varying vec3 celNormal;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   float lit=step(.04,dot(normalize(celNormal),normalize(vec3(-.48,.75,.62))));
   outgoingLight*=mix(.46,1.,lit);
   #include <opaque_fragment>
  `);
 };
 return material;
}
