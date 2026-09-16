// 3D keyboard layout in the fly's model frame: millimetres, z up, the fly faces +x, its left is +y.
// Keys run ACROSS the body along y, so each leg owns a band of keys (see docs/3D-REACH.md): low
// pitches toward +y on the fly's left, high pitches toward -y. Each key is a bar along x long enough
// to sit under every standing foot. Black keys are narrower, raised and occupy the +x end, in front
// of the fly, like the far end of a real keyboard. Pure module: no Three.js, testable in Node.
// The 2D timing view and this layout share createKeyboardLayout(), so both agree on which pitches exist.
import {createKeyboardLayout} from './performance.js';

export const KEY=Object.freeze({
  whiteWidth:.30,      // mm along y
  blackWidth:.18,
  xMin:-2.6,           // white keys span the standing footprint of all six feet (x -2.5…2.2)
  xMax:2.3,
  blackXMin:.6,        // black keys cover the front 1.7 mm of the key length
  whiteThickness:.12,  // key body below the top surface
  blackHeight:.12,     // black key top above the white surface
  gap:.02,             // visible seam between neighbouring keys
  whiteContactX:-.6,   // where a foot presses a white key: behind the black keys, inside every leg's x reach
  blackContactX:1.1,   // on the black key, still inside the hind legs' x reach (≤ 1.28)
  pressDepth:.06       // how far a pressed key sinks
});

export function createKeyboard3d(notes){
  const layout=createKeyboardLayout(notes),width=layout.whiteCount*KEY.whiteWidth,half=width/2;
  const keys=layout.keys.map(key=>{
    // key.x is the white-key centre or the black-key boundary as a fraction of the white count.
    const y=half-key.x*width;
    if(key.black)return {pitch:key.pitch,black:true,y,width:KEY.blackWidth,xMin:KEY.blackXMin,xMax:KEY.xMax,zTop:KEY.blackHeight,contact:[KEY.blackContactX,y,KEY.blackHeight]};
    return {pitch:key.pitch,black:false,y,width:KEY.whiteWidth,xMin:KEY.xMin,xMax:KEY.xMax,zTop:0,contact:[KEY.whiteContactX,y,0]};
  });
  return {first:layout.first,last:layout.last,whiteCount:layout.whiteCount,width,keys,byPitch:new Map(keys.map(key=>[key.pitch,key]))};
}
