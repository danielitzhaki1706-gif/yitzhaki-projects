import {createMaterialDetailPixels} from './material-detail.js?v=20261024-r8';
onmessage=({data:role})=>{
 const pixels=createMaterialDetailPixels(role);
 postMessage({role,pixels},[pixels.normal.buffer,pixels.detail.buffer]);
};
