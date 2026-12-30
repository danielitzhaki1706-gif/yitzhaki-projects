import {createMaterialDetailPixels,profiles} from './pixel-source.js';
// Transfer the two generated channels back to the model, without cloning.
self.onmessage=({data:{size}})=>{
 for(const role of Object.keys(profiles)){
  const pixels=createMaterialDetailPixels(role,size);
  self.postMessage({role,pixels},[pixels.detail.buffer,pixels.normal.buffer]);
 }
 self.postMessage({ready:true})
};
