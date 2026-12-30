import * as T from 'three';
// This mask represents short-range contact with the exposed floor finish.
// It follows the furniture toggle, never the surveyed floor or wall geometry.
export async function groundContact(root,id){
 if(!['ground','floor-4','floor-5'].includes(id)||!root.userData.core09)return null;
 try{
  const response=await fetch(new URL('./assets/detail/shade9-'+id+'.bin',import.meta.url));
  if(!response.ok)throw Error('Missing floor shade');
  const bytes=new Uint8Array(await response.arrayBuffer());
  if(bytes.length!==1024*1024)throw Error('Floor shade length changed');
  const map=new T.DataTexture(bytes,1024,1024,T.RedFormat);
  map.minFilter=map.magFilter=T.LinearFilter;map.needsUpdate=true;
  const weight={value:1},seen=new Set();
  root.traverse(n=>{
   const m=n.material;
   if(!n.isMesh||n.userData?.role!=='floor'||!m?.isMeshStandardMaterial||seen.has(m))return;
   seen.add(m);
   const old=m.onBeforeCompile,k=m.customProgramCacheKey();
   m.onBeforeCompile=function(shader,renderer){
    old.call(this,shader,renderer);
    shader.uniforms.floorShade09={value:map};shader.uniforms.furnish09=weight;
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 floorPoint09;')
     .replace('#include <project_vertex>','#include <project_vertex>\nfloorPoint09=(modelMatrix*vec4(transformed,1.)).xyz;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D floorShade09; uniform float furnish09; varying vec3 floorPoint09;')
     .replace('#include <opaque_fragment>',`
      vec2 cell09=(floorPoint09.xz+vec2(1.52,5.02))/40.96;
      float cast09=texture2D(floorShade09,cell09).r;
      float floorBand09=1.-smoothstep(.044,.093,abs(floorPoint09.y));
      outgoingLight*=1.-furnish09*floorBand09*cast09;
      #include <opaque_fragment>`);
   };
   m.customProgramCacheKey=()=>k+'|occupancy09';m.needsUpdate=true;
  });
  return {weight,dispose(){map.dispose()}}
 }catch(e){console.warn('Floor contact shade unavailable.',e);return null}
}