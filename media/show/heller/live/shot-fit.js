import {galleryShots} from './shot-poses.js';
export function galleryShot(id){
 return Object.hasOwn(galleryShots,id)?galleryShots[id]:null;
}
// A Blender horizontal sensor. The camera rays and principal-point offset
// must both use the SAME gate width. The image is never stretched to a phone.
// For a narrow portrait, crop only lateral margins of the reference shot.
export function fitShot(s,w,h,clean=false){
 const aspect=w/h;
 const controls=clean?0:Math.min(h*.37,h<571?128:h>=850?186:170);
 const gate=Math.min((h-controls)*s.aspect,w/(aspect<1.04?s.crop:1));
 const tan=s.sensor/(2*s.lens)*(h/gate);
 return {refFov:Math.atan(tan)*360/Math.PI,refAspect:aspect,shift:-s.shiftY*gate/h,shiftX:0};
}
