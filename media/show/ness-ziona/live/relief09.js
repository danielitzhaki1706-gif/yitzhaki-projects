import * as T from 'three';
import {relief} from './assets/detail/ridge09.js';

// The far field is the master's illustrative relief. Its orchard silhouettes are
// viewed from the footprint of the building, with parallax from each real base.
export function relief09(){
 let state=84632;
 const rng=()=>((state=Math.imul(1664525,state)+1013904223|0)>>>0)/4294967296;
 const atlas=document.createElement('canvas');atlas.width=512;atlas.height=256;
 const ctx=atlas.getContext('2d');
 ctx.fillStyle='white';ctx.fillRect(450,186,32,32);
 for(let j=0;j<7;j++){
  ctx.save();ctx.translate((j%4)*128+64,Math.floor(j/4)*128+123);
  const cypress=j<2;
  ctx.strokeStyle='#706d5d';ctx.lineWidth=cypress?7:3;
  ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-88);ctx.stroke();
  for(let k=0;k<16;k++){
   const q=k/16,x=cypress?8*Math.cos(k*2.4):40*Math.sin(k*2.4)*(.97-.47*q),y=cypress?-23-q*87:-64-37*q+rng()*13;
   if(!cypress){
    ctx.beginPath();ctx.moveTo(0,-23-24*q);ctx.lineTo(x,y);ctx.stroke()
   }
   const r=cypress?22*(1-.65*q):12+9*rng();
   for(let n=0;n<32;n++){
    const a=n*2.39996,d=r*Math.sqrt(rng()),xp=x+d*Math.cos(a),yp=y+d*Math.sin(a);
    const tone=Math.min(255,Math.round(117+52*rng()-d*Math.sin(a)*3+q*35));
    ctx.fillStyle='rgb('+tone+','+tone+','+tone+')';
    ctx.beginPath();ctx.ellipse(xp,yp,2.8+4*rng(),3+2.5*rng(),a,0,Math.PI*2);ctx.fill()
   }
  }
  ctx.restore()
 }
 const map=new T.CanvasTexture(atlas);map.anisotropy=2;
 const pos=[],uv=[],cols=[],inds=[];
 const point=([x,y,z],tint,k,s=.91,t=.21)=>{
  pos.push(x,y,z);cols.push(tint[0]*k,tint[1]*k,tint[2]*k);uv.push(s,t)
 };
 const color=[[.105,.132,.059],[.149,.156,.096],[.187,.195,.132]];
 for(let j=0;j<relief.bands.length;j++){
  const samples=relief.bands[j],f=pos.length/3;
  for(let i=0;i<samples.length;i++){
   const [x,y,z]=samples[i],rad=Math.hypot(x,z);
   for(const t of [0,.65,1,1.35]){
    const q=1+(t-1)*98/rad;
    point([x*q,-6.01+(y+6.01)*(t>1?.14:t),z*q],color[j],.74+rng()*.48)
   }
   for(let u=0;u<3;u++){
    const a=f+i*4+u,b=f+(i+1)%samples.length*4+u;
    inds.push(a,b,a+1,a+1,b,b+1)
   }
  }
 }
 const palette=[[.031,.065,.039],[.065,.103,.047],[.089,.144,.128]];
 for(const [x,y,z,c,h,w]of relief.trees){
  const i=pos.length/3,variant=c?2+Math.floor(5*rng()):Math.floor(2*rng());
  const col=palette[c],u=variant%4,v=Math.floor(variant/4),tint=.72+.56*rng();
  const r=(c?w*.48:w*.88)/Math.hypot(x,z);
  for(const t of [0,1])for(const s of [0,1]){
   const q=r*(2*s-1);
   point([x+z*q,y+h*t-.26,z-x*q],col,tint*(t?.99:.66),(u+.023+s*.954)/4,1-(v+.025+(1-t)*.95)/2)
  }
  inds.push(i,i+1,i+2,i+2,i+1,i+3)
 }
 const g=new T.BufferGeometry();g.setIndex(inds);
 for(const [name,data,n]of [['position',pos,3],['color',cols,3],['uv',uv,2]])g.setAttribute(name,new T.Float32BufferAttribute(data,n));
 g.computeBoundingSphere();
 // Broad aerial perspective for distant relief only. The near-field haze for
 // the registered streets stays independent of the silhouette beyond 240 m.
 const m=new T.MeshBasicMaterial({map,vertexColors:true,alphaTest:.3,alphaToCoverage:true,side:T.DoubleSide});
 m.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <fog_vertex>','#ifdef USE_FOG\nvFogDepth=length(mvPosition.xyz);\n#endif');
  s.fragmentShader=s.fragmentShader.replace('#include <fog_fragment>',[
   '#ifdef USE_FOG',
   'float haze=.055+.9*smoothstep(103.,1100.,vFogDepth);',
   'vec3 base=gl_FragColor.rgb*clamp(.16+2.15*fogColor.g,.28,1.1);',
   'gl_FragColor.rgb=mix(base,fogColor,haze);',
   '#endif'
  ].join('\n'))
 };
 m.customProgramCacheKey=()=>'street-relief-09';
 const root=new T.Mesh(g,m);root.name='09 / Distant orchard';root.userData={presentationOnly:true,source_class:'illustrative'};
 return {root,report:{trees:relief.trees.length,ridge09:relief.ridge09,bands:relief.bands.length,triangles:inds.length/3},dispose(){root.removeFromParent();g.dispose();map.dispose();m.dispose()}}
}
