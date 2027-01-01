import {createSurfacePixels} from './surface-finish.js?v=1201';
import {pavingPixels} from './nearfield-refinement.js?v=1201';
self.onmessage=({data})=>{
 if(Array.isArray(data)){
  const maps=new Map(data.map(role=>[role,createSurfacePixels(role)]));
  self.postMessage(maps,[...maps.values()].flatMap(m=>[m.color.buffer,m.bump.buffer]));
  return;
 }
 const maps=pavingPixels(data);
 self.postMessage(maps,[maps.color.buffer,maps.normal.buffer,maps.rough.buffer]);
};
