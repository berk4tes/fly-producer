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

export function createFlyScene(canvas,{model,vertices}){
  let renderer;
  try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});}
  catch(error){throw new Error(`WebGL renderer unavailable: ${error.message}`);}
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  renderer.setClearColor(0x000000,0);
  const scene=new THREE.Scene();
  const hemisphere=new THREE.HemisphereLight(0xdfe8ff,0x2a1e14,1.3);hemisphere.position.set(0,0,1);scene.add(hemisphere);
  const key=new THREE.DirectionalLight(0xffffff,2.2);key.position.set(3,-2,5);scene.add(key);
  const fill=new THREE.DirectionalLight(0x9fd8ff,.6);fill.position.set(-3,3,2);scene.add(fill);

  // One mesh per body segment. Segment matrices come straight from the vendored FK (row-major
  // 4x4, the argument order of Matrix4.set), so poses never pass through Three.js hierarchy math.
  const meshes={};
  for(const segment of model.segments){
    const local=vertices[segment];if(!local)continue;
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.BufferAttribute(local,3));
    geometry.computeVertexNormals();geometry.computeBoundingBox();
    const [r,g,b]=model.colors[segment]??[.59,.39,.12];
    const mesh=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color:new THREE.Color(r,g,b),roughness:.75,metalness:0}));
    mesh.matrixAutoUpdate=false;mesh.name=segment;meshes[segment]=mesh;scene.add(mesh);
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
  const camera=new THREE.PerspectiveCamera(32,1,radius*.05,radius*60);camera.up.set(0,0,1);
  const orbit={azimuth:-.8,elevation:.4,distance:radius*3};
  const floor=new THREE.GridHelper(radius*6,24,0x3a4d55,0x1f2a2f);floor.rotation.x=Math.PI/2;floor.position.set(center.x,center.y,bounds.min.z);scene.add(floor);
  function placeCamera(){
    const flat=Math.cos(orbit.elevation);
    camera.position.set(center.x+orbit.distance*flat*Math.cos(orbit.azimuth),center.y+orbit.distance*flat*Math.sin(orbit.azimuth),center.z+orbit.distance*Math.sin(orbit.elevation));
    camera.lookAt(center);
  }

  // Render on demand only: a resting body should cost the GPU nothing while Live and OBS run.
  let pending=false;
  function render(){
    pending=false;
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

  function dispose(){
    observer.disconnect();
    canvas.removeEventListener('pointerdown',onDown);canvas.removeEventListener('pointerup',onUp);canvas.removeEventListener('pointercancel',onUp);
    canvas.removeEventListener('pointermove',onMove);canvas.removeEventListener('wheel',onWheel);
    for(const mesh of Object.values(meshes)){mesh.geometry.dispose();mesh.material.dispose();}
    renderer.dispose();
  }
  return {renderer,scene,camera,meshes,model,setPose,requestRender,render,dispose,frame:{center:center.toArray(),radius,floorZ:bounds.min.z}};
}
