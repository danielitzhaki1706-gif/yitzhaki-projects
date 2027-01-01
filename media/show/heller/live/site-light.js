// 08. A context-only contact atlas, roof seams and optional high-resolution
// asphalt maps use metres in model space. Positions and collision masks stay fixed.
const asset=f=>new URL('./assets/studio/'+f,import.meta.url);
const scope=/asphalt|limestone sidewalk|paving$|stone sidewalk|planting soil|urban mineral|groundcover|roof membrane|ramp concrete|^NF9 [|] (?:A[25]|B16 soil)/i;
const plans=new WeakMap();
function decorate(m,u){
 const road=/asphalt/.test(m.name),roof=/roof membrane/.test(m.name),lawn=/groundcover/.test(m.name);
 const old=m.onBeforeCompile,signature=m.customProgramCacheKey();
 m.customProgramCacheKey=()=>signature+'-08-site-'+(road?'road':roof?'roof':lawn?'lawn':'floor');
 m.onBeforeCompile=function(shader,renderer){
  old.call(this,shader,renderer);
  Object.assign(shader.uniforms,u);
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 h8XZ;')
    .replace('#include <project_vertex>',`#include <project_vertex>
      h8XZ=(modelMatrix*vec4(transformed,1.)).xz;`);
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
   varying vec2 h8XZ;
   uniform sampler2D h8Contact;uniform vec4 h8Extent;
   uniform sampler2D h8Base,h8Rough,h8Height;
   uniform float h8Precision;
   float h8Hash(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
   float h8Noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h8Hash(i),h8Hash(i+vec2(1.,0.)),f.x),mix(h8Hash(i+vec2(0.,1.)),h8Hash(i+vec2(1.,1.)),f.x),f.y);}
   `);
  let finish='';
  if(road){
   // Same 3 m primary course, rotated second course and broad resurfacing
   // pattern as the master. 2K CC0 source layers load only at High or Ultra.
   finish=`
    vec2 h8Road=h8XZ/3.;
    float h8Patch=smoothstep(.44,.62,.7*h8Noise(h8XZ*.126)+.3*h8Noise(h8XZ*.337));
    float h8Dust=.62*h8Noise(h8XZ*1.4)+.38*h8Noise(h8XZ*.53);
    vec3 h8Tone=diffuseColor.rgb*vec3(.94,.97,1.)+vec3(.028,.028,.026);
    if(h8Precision>.5){
     vec2 h8Rot=mat2(.233,.972,-.972,.233)*h8XZ*.188;
     vec3 h8Grain=mix(texture2D(h8Base,h8Road).rgb,texture2D(h8Base,h8Rot).rgb,h8Patch);
     h8Tone=mix(h8Tone,h8Grain*vec3(.47,.49,.51),.57);
    }
    diffuseColor.rgb=h8Tone*(.91+.19*h8Dust+.1*(h8Patch-.5));`;
   shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    if(h8Precision>.5)roughnessFactor=mix(.32,.835,texture2D(h8Rough,h8XZ/3.).g);`);
   shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    if(h8Precision>.5){
     vec2 ht=h8XZ/3.,step8=vec2(1./2048.,0.);
     float c8=texture2D(h8Height,ht).r;
     vec2 dh8=vec2(texture2D(h8Height,ht+step8.xy).r,texture2D(h8Height,ht+step8.yx).r)-c8;
     normal=normalize(normal+mat3(viewMatrix)*vec3(-dh8.x,0.,-dh8.y)*.6);
    }`);
  }else if(roof){
   finish=`
    vec2 h8Roof=h8XZ/vec2(7.9,1.02);
    h8Roof.x+=.314*mod(floor(h8Roof.y),2.);
    vec2 h8D=abs(fract(h8Roof+.5)-.5)*vec2(7.9,1.02);
    vec2 h8Pixel=max(vec2(.01),fwidth(h8XZ));
    vec2 h8Edge=(1.-smoothstep(vec2(.0),h8Pixel+vec2(.017),h8D))*min(vec2(1.),vec2(.048)/h8Pixel);
    float h8Seam=max(h8Edge.x,h8Edge.y);
    float h8Value=.86+.18*h8Hash(floor(h8Roof))+.16*(h8Noise(h8XZ*.34)-.5);
    diffuseColor.rgb*=vec3(1.02,1.,.975)*(h8Value-.34*h8Seam);`;
  }else if(lawn){
   finish=`
    float h8Tuft=.48*h8Noise(h8XZ*.47)+.38*h8Noise(h8XZ*1.13)+.14*h8Noise(h8XZ*5.83);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.113,.167,.047),.4)*(.51+.98*h8Tuft);`;
  }
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    ${finish}
    vec2 h8Uv=(h8XZ-h8Extent.xy)*h8Extent.zw;
    vec2 h8Border=min(h8Uv,1.-h8Uv);
    float h8Visible=smoothstep(0.,.035,min(h8Border.x,h8Border.y));
    diffuseColor.rgb*=mix(1.,texture2D(h8Contact,h8Uv).r,h8Visible);`);
 };
 m.needsUpdate=true;
}
export function siteQuality(root,quality,invalidate){
 const p=plans.get(root);if(!p)return;
 const detailed=['high','ultra'].includes(quality);
 p.high=detailed;
 if(detailed&&!p.task){
  const {THREE}=p;
  p.task=Promise.all(['diff','rough','disp'].map(async key=>{
   const t=await new THREE.TextureLoader().loadAsync(asset('asphalt_02_'+key+'_2k.jpg').href);
   t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;
   if(key==='diff')t.colorSpace=THREE.SRGBColorSpace;return t;
  })).then(([base,rough,height])=>{
   p.u.h8Base.value=base;p.u.h8Rough.value=rough;p.u.h8Height.value=height;
   p.ready=true;p.u.h8Precision.value=p.high?1:0;root.userData.site08.highResolution=p.high;
   invalidate();
  }).catch(e=>console.warn('2K pavement unavailable',e));
 }
 p.u.h8Precision.value=p.high&&p.ready?1:0;
 root.userData.site08.highResolution=!!p.u.h8Precision.value;
}
export async function siteLight(THREE,root,quality,invalidate){
 const response=await fetch(asset('site-contact.bin?v=1301'));
 if(!response.ok)throw Error('חסר מיפוי צל לסביבה');
 const b=await response.arrayBuffer(),[x,z,w,h,r]=new Float32Array(b,0,5);
 if(b.byteLength!==20+w*h)throw Error('מיפוי צל לא תקין');
 const map=new THREE.DataTexture(new Uint8Array(b,20),w,h,THREE.RedFormat);
 map.generateMipmaps=true;map.magFilter=THREE.LinearFilter;map.minFilter=THREE.LinearMipmapLinearFilter;
 map.anisotropy=4;map.needsUpdate=true;
 const u={h8Extent:{value:new THREE.Vector4(x,z,r/w,r/h)},h8Contact:{value:map},h8Base:{value:map},h8Rough:{value:map},h8Height:{value:map},h8Precision:{value:0}};
 const receivers=new Set();
 root.traverse(m=>{if(m.isMesh&&scope.test(m.material?.name)&&m.material.isMeshStandardMaterial)receivers.add(m.material);});
 for(const m of receivers)decorate(m,u);
 root.userData.site08={receivers:receivers.size,grid:[w,h],highResolution:false};
 plans.set(root,{THREE,u});siteQuality(root,quality,invalidate);
}
