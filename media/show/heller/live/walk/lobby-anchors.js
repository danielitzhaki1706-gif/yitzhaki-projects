// From the studio master cameras in rooms/atelier.py, metres in X, Z, -Y.
// A narrow extension of the walkable mask within the actual terrazzo floor
// reaches the side camera. CAD boundaries and physical collisions stay intact.
export const anchors={
 office:{position:[14.4,2.752],eye:[21.219,-2.27],height:1.595,focal:27.4,shift:-.032},
 salon:{position:[7.477,23.49],eye:[4.494,21.612],height:1.548,focal:22.5,shift:-.082},
 meeting:{position:[32.652,20.203],eye:[30.413,22.256],height:1.585,focal:23.5,shift:-.052},
 foyer:{position:[26.875,-.896],eye:[24.871,7.04],height:1.57,focal:25.4,shift:.038},
 reception:{position:[31.868,.933],eye:[24.838,4.5],height:1.54,focal:25.032,shift:.042}
};
export function registerLobby(data){
 data.ground.regions.push([[28,.4],[32.32,.4],[32.32,2.44],[28,2.44]]);
 return data;
}
export function lens(camera,anchor,w,h){
 camera.clearViewOffset();camera.aspect=w/h;
 camera.fov=anchor?360/Math.PI*Math.atan(18/(anchor.focal*Math.max(1,camera.aspect))):65;
 if(anchor)camera.setViewOffset(w,h,0,-anchor.shift*Math.max(w,h),w,h);
 camera.updateProjectionMatrix();
}
