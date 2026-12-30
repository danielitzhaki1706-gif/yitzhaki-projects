// Ambient contact derived off-line from the 07H mesh heights. This is a
// presentation aid on the original floor only. There is no new collision plane.
const maps=new WeakMap();
export async function contact(THREE,root,level){
 const response=await fetch(new URL('./assets/studio/contact-'+level+'.bin',import.meta.url));
 if(!response.ok)throw Error('נתוני הצללת הרצפה חסרים');
 const b=await response.arrayBuffer(),[x,z,w,h,scale]=new Float32Array(b,0,5),a=new Uint8Array(b,24);
 if(a.length!==w*h)throw Error('ממדי מפת הרצפה שגויים');
 const raw=new Uint8Array(4*w*h);
 for(let i=0;i<w*h;i++){raw[i*4]=a[i];raw[i*4+1]=a[i];raw[i*4+2]=a[i];raw[i*4+3]=255;}
 const texture=new THREE.DataTexture(raw,w,h);texture.channel=3;texture.name='07H contact · '+level;
 texture.generateMipmaps=true;texture.minFilter=THREE.LinearMipmapLinearFilter;texture.magFilter=THREE.LinearFilter;texture.needsUpdate=true;texture.matrixAutoUpdate=false;
 const p=new THREE.Vector3(),selected=[];
 root.updateMatrixWorld(true);
 root.traverse(o=>{
  if(!o.isMesh)return;
  const name=o.name.replaceAll('_',' ');
  if(level==='G0'?!/^07H G0 terrazzo edge - stone/.test(name):!/^SOURCE FLOOR \| registered floor slab$|^07D F04 \| shelter finish$|^07H F04 (?:tracery - fleck|.*lounge .*rug)/i.test(name))return;
  if(o.material.map||o.geometry.attributes.uv3)return;
  const g=o.geometry.clone(),position=g.attributes.position,uv=new Float32Array(position.count*2);
  for(let i=0;i<position.count;i++){p.fromBufferAttribute(position,i).applyMatrix4(o.matrixWorld);uv[i*2]=(p.x-x)*scale/w;uv[i*2+1]=(p.z-z)*scale/h;}
  g.setAttribute('uv3',new THREE.BufferAttribute(uv,2));o.geometry=g;
  const m=o.material.clone();m.map=texture;m.needsUpdate=true;o.material=m;selected.push(o.name);
 });
 if(!selected.length)throw Error('לא נמצאה רצפה לגרסה זו');
 maps.set(root,texture);root.userData.s7Contact=selected;
}
export function hideContact(root,hide){
 const texture=maps.get(root);if(!texture)return;
 if(hide)texture.matrix.set(0,0,0,0,0,0,0,0,1);
 else texture.matrix.identity();
}
