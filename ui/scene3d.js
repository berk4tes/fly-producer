// 3D kinematic performance view. Milestone 1: the NeuroMechFly body in its neutral pose.
// The kinematic tree, joint conventions, forward kinematics and STL meshes come unmodified from
// NeLy-EPFL/fly-svg-maker (see vendor/SOURCE.md). Units are millimetres, z is up, the fly faces +x.
// This is a visualization: nothing here simulates physics and nothing here decides a note.
import * as THREE from './vendor/three/three.module.js';
import {parseBinarySTL,transformVertices} from './vendor/neuromechfly/stl.js';
import {segmentTransforms,neutralPoseRad,validateFK} from './vendor/neuromechfly/fk.js';

export const FK_TOLERANCE=1e-5;
export const threeRevision=THREE.REVISION;

async function fetchOrThrow(url,kind){
  const response=await fetch(url);
  if(!response.ok)throw new Error(`${url} → HTTP ${response.status}`);
  return kind==='json'?response.json():response.arrayBuffer();
}

// Mirroring y (right-side segments) reverses triangle winding, which would turn the normals
// inward. Swapping two vertices of every triangle restores outward-facing normals.
function flipWinding(vertices){
  for(let i=0;i<vertices.length;i+=9)for(let k=0;k<3;k++){const a=vertices[i+3+k];vertices[i+3+k]=vertices[i+6+k];vertices[i+6+k]=a;}
  return vertices;
}

export async function loadFlyModel(base='/vendor/neuromechfly'){
  const model=await fetchOrThrow(`${base}/model.json`,'json');
  const fkError=validateFK(model);
  if(!(fkError<FK_TOLERANCE))throw new Error(`FK self-test failed: max joint error ${fkError} mm`);
  const files=[...new Set(Object.values(model.meshes).map(mesh=>mesh.file))];
  const raw=Object.fromEntries(await Promise.all(files.map(async file=>[file,parseBinarySTL(await fetchOrThrow(`${base}/meshes/${file}`,'buffer'))])));
  const vertices={};
  for(const [segment,mesh] of Object.entries(model.meshes)){
    const local=transformVertices(raw[mesh.file],model.meshScale,mesh.mirror);
    vertices[segment]=mesh.mirror?flipWinding(local):local;
  }
  return {model,vertices,fkError,meshCount:files.length,threeRevision};
}

// Renderer settings from most to least demanding. On hybrid-GPU laptops a browser can refuse the
// high-performance (discrete GPU) request outright, e.g. Firefox with a powered-down or blocklisted
// NVIDIA driver, while the integrated GPU works fine. Each attempt reuses the canvas, which is allowed
// because a failed getContext binds nothing.
const RENDERER_ATTEMPTS=Object.freeze([
  {label:'discrete GPU',options:{powerPreference:'high-performance',antialias:true}},
  {label:'default GPU',options:{powerPreference:'default',antialias:true}},
  {label:'integrated GPU',options:{powerPreference:'low-power',antialias:false}},
  {label:'basic WebGL 2',options:{powerPreference:'default',antialias:false,failIfMajorPerformanceCaveat:false,precision:'mediump'}}
]);
function webglSupport(){
  const probe=kind=>{try{const context=document.createElement('canvas').getContext(kind);if(!context)return false;context.getExtension('WEBGL_lose_context')?.loseContext();return true;}catch{return false;}};
  return {webgl2:probe('webgl2'),webgl1:probe('webgl')};
}
function createRenderer(canvas){
  const failures=[];
  for(const attempt of RENDERER_ATTEMPTS){
    try{return {renderer:new THREE.WebGLRenderer({canvas,alpha:true,...attempt.options}),mode:attempt.label,failures};}
    catch(error){failures.push(`${attempt.label}: ${error.message}`);}
  }
  const support=webglSupport();
  throw new Error(`the browser refused WebGL 2 in all ${RENDERER_ATTEMPTS.length} modes (WebGL 2 on a fresh canvas: ${support.webgl2?'yes':'no'}, WebGL 1: ${support.webgl1?'yes':'no'}). `+
    `In Firefox open about:support and read the Graphics section's WebGL 2 lines for the reason, or open this page in Chrome or Edge. Last error: ${failures.at(-1)}`);
}

export function createFlyScene(canvas,{model,vertices},{onContextLost=()=>{},onContextRestored=()=>{}}={}){
  let renderer,graphicsMode;
  try{({renderer,mode:graphicsMode}=createRenderer(canvas));}
  catch(error){throw new Error(`WebGL renderer unavailable: ${error.message}`);}
  // A browser can drop the WebGL context after a successful start (GPU reset, driver switch, too many
  // 3D tabs). The canvas then goes blank without any error, so report it instead of drawing nothing.
  let contextLost=false;
  const lost=event=>{event?.preventDefault?.();if(contextLost)return;contextLost=true;onContextLost();};
  canvas.addEventListener('webglcontextlost',lost,false);
  canvas.addEventListener('webglcontextrestored',()=>{contextLost=false;onContextRestored();requestAnimationFrame(()=>renderer.render(scene,camera));},false);
  if(renderer.getContext().isContextLost())queueMicrotask(()=>lost());
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  renderer.setClearColor(0x000000,0);
  const scene=new THREE.Scene();
  const hemisphere=new THREE.HemisphereLight(0xdfe8ff,0x2a1e14,1.3);hemisphere.position.set(0,0,1);scene.add(hemisphere);
  const key=new THREE.DirectionalLight(0xffffff,2.2);key.position.set(3,-2,5);scene.add(key);
  const fill=new THREE.DirectionalLight(0x9fd8ff,.6);fill.position.set(-3,3,2);scene.add(fill);

  // One mesh per body segment. Segment matrices come straight from the vendored FK (row-major
  // 4x4, the argument order of Matrix4.set), so poses never pass through Three.js hierarchy math.
  // The whole body lives in one group so it can slide along the keyboard as a unit.
  const body=new THREE.Group();body.name='fly-body';scene.add(body);
  const meshes={};
  for(const segment of model.segments){
    const local=vertices[segment];if(!local)continue;
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.BufferAttribute(local,3));
    geometry.computeVertexNormals();geometry.computeBoundingBox();
    const [r,g,b]=model.colors[segment]??[.59,.39,.12];
    const mesh=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color:new THREE.Color(r,g,b),roughness:.75,metalness:0}));
    mesh.matrixAutoUpdate=false;mesh.name=segment;meshes[segment]=mesh;body.add(mesh);
  }
  function setPose(pose){
    const transforms=segmentTransforms(model,pose);
    for(const [segment,mesh] of Object.entries(meshes)){const t=transforms[segment];if(t)mesh.matrix.set(...t);}
    requestRender();
  }

  // Frame the neutral body once; the orbit pivots on its centre.
  const bounds=new THREE.Box3();
  setPoseSilently(neutralPoseRad(model));
  function setPoseSilently(pose){const transforms=segmentTransforms(model,pose);for(const [segment,mesh] of Object.entries(meshes)){const t=transforms[segment];if(t)mesh.matrix.set(...t);}}
  for(const mesh of Object.values(meshes))bounds.union(mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrix));
  const center=bounds.getCenter(new THREE.Vector3()),radius=bounds.getSize(new THREE.Vector3()).length()/2;
  const target=center.clone(); // orbit pivot; follows the body when it slides
  const camera=new THREE.PerspectiveCamera(32,1,radius*.05,radius*60);camera.up.set(0,0,1);
  const orbit={azimuth:-.8,elevation:.4,distance:radius*3};
  const floor=new THREE.GridHelper(radius*6,24,0x3a4d55,0x1f2a2f);floor.rotation.x=Math.PI/2;floor.position.set(center.x,center.y,Math.min(bounds.min.z,-.16));scene.add(floor);
  function placeCamera(){
    const flat=Math.cos(orbit.elevation);
    camera.position.set(target.x+orbit.distance*flat*Math.cos(orbit.azimuth),target.y+orbit.distance*flat*Math.sin(orbit.azimuth),target.z+orbit.distance*Math.sin(orbit.elevation));
    camera.lookAt(target);
  }

  // Render on demand only: a resting body should cost the GPU nothing while Live and OBS run.
  let pending=false;
  function render(){
    pending=false;
    if(contextLost||renderer.getContext().isContextLost()){lost();return;}
    const box=canvas.getBoundingClientRect(),width=Math.max(1,Math.round(box.width)),height=Math.max(1,Math.round(box.height));
    const size=renderer.getSize(new THREE.Vector2());
    if(size.x!==width||size.y!==height)renderer.setSize(width,height,false);
    camera.aspect=width/height;camera.updateProjectionMatrix();placeCamera();
    renderer.render(scene,camera);
  }
  function requestRender(){if(!pending){pending=true;requestAnimationFrame(render);}}

  // Built-in orbit: drag rotates, wheel zooms. Bounds keep the body in frame.
  let dragging=false,lastX=0,lastY=0;
  const onDown=event=>{dragging=true;lastX=event.clientX;lastY=event.clientY;canvas.setPointerCapture(event.pointerId);};
  const onUp=()=>{dragging=false;};
  const onMove=event=>{
    if(!dragging)return;
    orbit.azimuth-=(event.clientX-lastX)*.008;orbit.elevation=Math.min(1.45,Math.max(-.25,orbit.elevation+(event.clientY-lastY)*.008));
    lastX=event.clientX;lastY=event.clientY;requestRender();
  };
  const onWheel=event=>{event.preventDefault();orbit.distance=Math.min(radius*14,Math.max(radius*1.2,orbit.distance*Math.exp(event.deltaY*.0012)));requestRender();};
  canvas.addEventListener('pointerdown',onDown);canvas.addEventListener('pointerup',onUp);canvas.addEventListener('pointercancel',onUp);
  canvas.addEventListener('pointermove',onMove);canvas.addEventListener('wheel',onWheel,{passive:false});
  const observer=new ResizeObserver(requestRender);observer.observe(canvas);
  requestRender();

  // ---- Keyboard and body motion (Milestone 2). Keys are plain boxes in the model frame, one per
  // MIDI pitch, named KEY_060 etc. A pressed key sinks and takes the colour of the leg assigned to
  // its note; a note no leg can reach shows the no-leg colour and a marker instead of a fake press.
  let keyboardGroup=null;const keyMeshes=new Map();let keyStyle={legColors:{},noLegColor:0xff3b5c,pressDepth:.06};
  function clearKeyboard(){
    if(!keyboardGroup)return;
    for(const entry of keyMeshes.values()){entry.mesh.geometry.dispose();entry.mesh.material.dispose();entry.marker.material.dispose();}
    keyMeshes.clear();scene.remove(keyboardGroup);keyboardGroup=null;requestRender();
  }
  function buildKeyboard(layout,{legColors={},noLegColor=0xff3b5c,pressDepth=.06,thickness=.12,gap=.02}={}){
    clearKeyboard();keyStyle={legColors,noLegColor,pressDepth};
    keyboardGroup=new THREE.Group();keyboardGroup.name='keyboard';
    const markerGeometry=new THREE.SphereGeometry(.05,10,8);
    for(const key of layout.keys){
      const length=key.xMax-key.xMin,height=key.black?key.zTop+.02:thickness,baseColor=key.black?0x1a1720:0xe8e6ea;
      const mesh=new THREE.Mesh(new THREE.BoxGeometry(length,key.width-gap,height),new THREE.MeshStandardMaterial({color:baseColor,roughness:key.black?.55:.4,metalness:0}));
      const baseZ=key.black?key.zTop-height/2:-height/2;
      mesh.position.set((key.xMin+key.xMax)/2,key.y,baseZ);mesh.name=`KEY_${String(key.pitch).padStart(3,'0')}`;
      const marker=new THREE.Mesh(markerGeometry,new THREE.MeshBasicMaterial({color:noLegColor}));
      marker.position.set(key.contact[0],key.y,key.zTop+.18);marker.visible=false;
      keyboardGroup.add(mesh,marker);keyMeshes.set(key.pitch,{mesh,marker,baseZ,baseColor,key});
    }
    scene.add(keyboardGroup);requestRender();
  }
  // pressed: array of [pitch, leg name or null]. Everything not listed is released.
  function setKeys(pressed){
    if(!keyMeshes.size)return;
    for(const entry of keyMeshes.values()){entry.mesh.position.z=entry.baseZ;entry.mesh.material.color.setHex(entry.baseColor);entry.marker.visible=false;}
    for(const [pitch,leg] of pressed){
      const entry=keyMeshes.get(pitch);if(!entry)continue;
      entry.mesh.position.z=entry.baseZ-keyStyle.pressDepth;
      entry.mesh.material.color.setHex(leg?(keyStyle.legColors[leg]??0xffffff):keyStyle.noLegColor);
      entry.marker.visible=!leg;
    }
    requestRender();
  }
  function setBodyY(y){body.position.y=y;target.y=center.y+y;requestRender();}
  function setBodyZ(z){body.position.z=z;target.z=center.z+z;requestRender();}
  // Colour each leg's tarsus segments so the key colours read as a legend on the body itself.
  function tintLegs(legColors){
    for(const [leg,hex] of Object.entries(legColors))for(let i=1;i<=5;i++){const mesh=meshes[`${leg}_tarsus${i}`];if(mesh)mesh.material.color.setHex(hex);}
    requestRender();
  }

  function dispose(){
    observer.disconnect();
    canvas.removeEventListener('pointerdown',onDown);canvas.removeEventListener('pointerup',onUp);canvas.removeEventListener('pointercancel',onUp);
    canvas.removeEventListener('pointermove',onMove);canvas.removeEventListener('wheel',onWheel);
    clearKeyboard();
    for(const mesh of Object.values(meshes)){mesh.geometry.dispose();mesh.material.dispose();}
    renderer.dispose();
  }
  return {renderer,graphicsMode,scene,camera,meshes,model,body,setPose,requestRender,render,dispose,buildKeyboard,clearKeyboard,setKeys,setBodyY,setBodyZ,tintLegs,
    get contextLost(){return contextLost||renderer.getContext().isContextLost();},frame:{center:center.toArray(),radius,floorZ:bounds.min.z}};
}
