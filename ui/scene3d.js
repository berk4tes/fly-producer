// 3D kinematic performance view. Milestone 1: the NeuroMechFly body in its neutral pose.
// The kinematic tree, joint conventions, forward kinematics and STL meshes come unmodified from
// NeLy-EPFL/fly-svg-maker (see vendor/SOURCE.md). Units are millimetres, z is up, the fly faces +x.
// This is a visualization: nothing here simulates physics and nothing here decides a note.
import * as THREE from './vendor/three/three.module.js';
import {parseBinarySTL,transformVertices} from './vendor/neuromechfly/stl.js';
import {segmentTransforms,neutralPoseRad,validateFK} from './vendor/neuromechfly/fk.js';

export const FK_TOLERANCE=1e-5;
export const threeRevision=THREE.REVISION;

const STUDIO=Object.freeze({
  floorZ:-.72,
  deskZ:-.28,
  monitorX:4.65,
  monitorZ:2.25,
  speakerY:2.65
});

function studioMaterial(color,{roughness=.72,metalness=.05,emissive=0x000000,emissiveIntensity=0}={}){
  return new THREE.MeshStandardMaterial({color,roughness,metalness,emissive,emissiveIntensity});
}

function addBox(group,name,size,position,material,{cast=true,receive=true}={}){
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(...size),material);
  mesh.name=name;mesh.position.set(...position);mesh.castShadow=cast;mesh.receiveShadow=receive;group.add(mesh);return mesh;
}

function disposeObject(root){
  root.traverse(object=>{
    object.geometry?.dispose?.();
    if(Array.isArray(object.material))for(const material of object.material)material.dispose();
    else object.material?.dispose?.();
  });
}

// A compact, intentionally stylised producer desk. Geometry stays primitive so the scene remains
// offline, quick to load and cheap enough to record beside Live. The monitor sits in front of the fly
// (+x, the direction the model faces), which makes the performance read as a tiny studio session.
function buildStudio(scene,radius){
  const studio=new THREE.Group();studio.name='fly-studio';scene.add(studio);
  const charcoal=studioMaterial(0x11151c,{roughness:.9});
  const desk=studioMaterial(0x24202a,{roughness:.66,metalness:.14});
  const trim=studioMaterial(0x080b10,{roughness:.45,metalness:.52});
  const cyan=studioMaterial(0x4af5d2,{roughness:.34,emissive:0x18a98e,emissiveIntensity:1.8});
  const violet=studioMaterial(0xb87cff,{roughness:.4,emissive:0x6e32b5,emissiveIntensity:1.35});
  const amber=studioMaterial(0xffb44a,{roughness:.42,emissive:0xb65c12,emissiveIntensity:1.1});

  addBox(studio,'STUDIO_FLOOR',[radius*6.8,radius*6.8,.18],[.6,0,STUDIO.floorZ],charcoal,{cast:false});
  addBox(studio,'STUDIO_BACK_WALL',[.2,radius*5.2,radius*2.9],[5.88,0,radius*1.25],studioMaterial(0x0c111a,{roughness:.94}),{cast:false});
  for(const side of [-1,1])addBox(studio,side<0?'ACOUSTIC_PANEL_R':'ACOUSTIC_PANEL_L',[.16,1.55,2.65],[5.73,side*3.25,2.18],studioMaterial(side<0?0x211934:0x102d30,{roughness:.86}),{cast:false});
  addBox(studio,'WALL_SIGNAL_STRIP',[.09,9.1,.055],[5.7,0,4.18],violet,{cast:false,receive:false});
  addBox(studio,'DESK_TOP',[6.9,10.6,.32],[.4,0,STUDIO.deskZ-.18],desk);
  addBox(studio,'DESK_EDGE',[.25,10.6,.48],[-3.08,0,STUDIO.deskZ-.14],trim);

  const monitor=new THREE.Group();monitor.name='STUDIO_MONITOR';studio.add(monitor);
  addBox(monitor,'MONITOR_FRAME',[.28,4.2,2.55],[STUDIO.monitorX,0,STUDIO.monitorZ],trim);
  addBox(monitor,'MONITOR_SCREEN',[.035,3.78,2.12],[STUDIO.monitorX-.16,0,STUDIO.monitorZ],studioMaterial(0x071318,{roughness:.28,emissive:0x062f38,emissiveIntensity:1.25}),{cast:false,receive:false});
  addBox(monitor,'MONITOR_STEM',[.34,.34,1.18],[STUDIO.monitorX+.02,0,.55],trim);
  addBox(monitor,'MONITOR_FOOT',[.75,2.15,.16],[STUDIO.monitorX-.05,0,-.02],trim);

  // A simple DAW-like display: timeline, playhead and coloured activity lanes.
  addBox(monitor,'SCREEN_HEADER',[.025,3.28,.11],[STUDIO.monitorX-.19,0,STUDIO.monitorZ+.73],cyan,{cast:false,receive:false});
  const playhead=addBox(monitor,'SCREEN_PLAYHEAD',[.025,.055,1.42],[STUDIO.monitorX-.215,-.12,STUDIO.monitorZ-.08],amber.clone(),{cast:false,receive:false});
  const laneColors=[0x4af5d2,0xb87cff,0xffb44a,0x4af5d2,0xb87cff],lanes=[];
  for(let i=0;i<5;i++){
    const material=studioMaterial(laneColors[i],{roughness:.34,emissive:laneColors[i],emissiveIntensity:.8});
    const lane=addBox(monitor,`SCREEN_LANE_${i}`,[.025,1,.11],[STUDIO.monitorX-.21,.7,STUDIO.monitorZ+.36-i*.27],material,{cast:false,receive:false});
    lane.userData={baseY:.7,maxWidth:1.9};lanes.push(lane);
  }

  // Six activity nodes make the actual LF/LM/LH/RF/RM/RH motor outputs legible inside the scene.
  // They deliberately have no decorative cross-links: hue is leg identity and intensity is activity.
  const nodePositions=[[-1.25,.42],[-.83,.08],[-1.22,-.34],[-.3,.42],[.12,.08],[-.28,-.34]]
    .map(([y,z])=>new THREE.Vector3(STUDIO.monitorX-.235,y,STUDIO.monitorZ+z));
  const neuralNodes=nodePositions.map((position,index)=>{
    const color=[0x81e8c5,0x5bb8ff,0xb48cff,0xffc857,0xff8a5b,0xff5d8f][index];
    const node=new THREE.Mesh(new THREE.SphereGeometry(.105,18,12),studioMaterial(color,{roughness:.25,emissive:color,emissiveIntensity:.8}));
    node.name=`NEURAL_ACTIVITY_${index}`;node.position.copy(position);node.castShadow=false;monitor.add(node);return node;
  });
  const speakerCones=[];
  for(const side of [-1,1]){
    const speaker=new THREE.Group();speaker.name=side<0?'SPEAKER_R':'SPEAKER_L';studio.add(speaker);
    const y=side*STUDIO.speakerY;
    addBox(speaker,'SPEAKER_CABINET',[1.05,1.16,2.2],[4.18,y,1.28],trim);
    for(const [z,size,color] of [[1.65,.55,0x6b4cff],[.82,.78,0x36dbc0]]){
      const cone=new THREE.Mesh(new THREE.CylinderGeometry(size*.5,size*.38,.08,24),studioMaterial(color,{roughness:.4,emissive:color,emissiveIntensity:.35}));
      cone.rotation.z=Math.PI/2;cone.position.set(3.62,y,z);cone.castShadow=true;cone.userData.baseScale=1;speaker.add(cone);speakerCones.push(cone);
    }
  }

  // Vertical light bars give the studio depth without introducing downloaded textures or effects.
  const lightBars=[];
  for(const side of [-1,1]){
    const material=(side<0?violet:cyan).clone();
    lightBars.push(addBox(studio,side<0?'LIGHT_BAR_R':'LIGHT_BAR_L',[.12,.12,3.5],[5.35,side*4.1,1.15],material,{cast:false,receive:false}));
  }
  return {group:studio,lanes,playhead,neuralNodes,speakerCones,lightBars};
}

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
  renderer.setClearColor(0x080b12,1);
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.22;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  const scene=new THREE.Scene();
  scene.background=new THREE.Color(0x080b12);
  scene.fog=new THREE.Fog(0x080b12,16,34);
  const hemisphere=new THREE.HemisphereLight(0xbad9ff,0x160f18,1.02);hemisphere.position.set(0,0,1);scene.add(hemisphere);
  const key=new THREE.DirectionalLight(0xffd6a0,4.05);key.position.set(-3,-4,8);key.castShadow=true;
  key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-8;key.shadow.camera.right=8;key.shadow.camera.top=8;key.shadow.camera.bottom=-8;scene.add(key);
  const fill=new THREE.PointLight(0x54f2db,7,15,2);fill.position.set(1.5,4.5,3.4);scene.add(fill);
  const rim=new THREE.PointLight(0xa762ff,8,16,2);rim.position.set(3.2,-4.3,4.1);scene.add(rim);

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
    const material=new THREE.MeshStandardMaterial({color:new THREE.Color(r,g,b),roughness:.62,metalness:.04});
    if(segment.includes('eye')){material.roughness=.3;material.emissive=new THREE.Color(0x4e0508);material.emissiveIntensity=.42;}
    const mesh=new THREE.Mesh(geometry,material);
    mesh.castShadow=true;mesh.receiveShadow=true;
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
  const target=new THREE.Vector3(.65,0,1.05); // fixed studio framing; body motion must not drag the camera
  const camera=new THREE.PerspectiveCamera(34,1,radius*.04,radius*80);camera.up.set(0,0,1);
  const orbit={azimuth:-2.18,elevation:.39,distance:radius*2.78};
  const studio=buildStudio(scene,radius);
  function placeCamera(){
    const flat=Math.cos(orbit.elevation),distance=orbit.distance;
    camera.position.set(target.x+distance*flat*Math.cos(orbit.azimuth),target.y+distance*flat*Math.sin(orbit.azimuth),target.z+distance*Math.sin(orbit.elevation));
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
    orbit.azimuth-=(event.clientX-lastX)*.008;orbit.elevation=Math.min(1.2,Math.max(.08,orbit.elevation+(event.clientY-lastY)*.008));
    lastX=event.clientX;lastY=event.clientY;requestRender();
  };
  const onWheel=event=>{event.preventDefault();orbit.distance=Math.min(radius*8,Math.max(radius*1.55,orbit.distance*Math.exp(event.deltaY*.0012)));requestRender();};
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
    disposeObject(keyboardGroup);
    keyMeshes.clear();scene.remove(keyboardGroup);keyboardGroup=null;requestRender();
  }
  function buildKeyboard(layout,{legColors={},noLegColor=0xff3b5c,pressDepth=.06,thickness=.12,gap=.02}={}){
    clearKeyboard();keyStyle={legColors,noLegColor,pressDepth};
    keyboardGroup=new THREE.Group();keyboardGroup.name='keyboard';
    const housing=studioMaterial(0x0d1118,{roughness:.42,metalness:.44});
    const rail=studioMaterial(0x352b43,{roughness:.48,metalness:.24});
    const xMin=Math.min(...layout.keys.map(key=>key.xMin)),xMax=Math.max(...layout.keys.map(key=>key.xMax)),xCenter=(xMin+xMax)/2;
    addBox(keyboardGroup,'PIANO_CASE',[xMax-xMin+.42,layout.width+.42,.22],[xCenter,0,-.18],housing);
    addBox(keyboardGroup,'PIANO_BACK_RAIL',[.3,layout.width+.46,.34],[xMax+.05,0,.05],rail);
    for(const side of [-1,1])addBox(keyboardGroup,side<0?'PIANO_END_R':'PIANO_END_L',[xMax-xMin+.48,.18,.32],[xCenter,side*(layout.width/2+.16),-.02],rail);
    const knobGeometry=new THREE.CylinderGeometry(.055,.055,.085,14),knobColors=[0x4af5d2,0xb87cff,0xffb44a];
    for(let i=0;i<7;i++){
      const material=studioMaterial(knobColors[i%knobColors.length],{roughness:.36,metalness:.3,emissive:knobColors[i%knobColors.length],emissiveIntensity:.38});
      const knob=new THREE.Mesh(knobGeometry,material);knob.name=`SYNTH_KNOB_${i}`;knob.rotation.x=Math.PI/2;knob.position.set(xMax+.03,(i-3)*.32,.29);knob.castShadow=true;keyboardGroup.add(knob);
    }
    const markerGeometry=new THREE.SphereGeometry(.05,10,8);
    for(const key of layout.keys){
      const length=key.xMax-key.xMin,height=key.black?key.zTop+.02:thickness,baseColor=key.black?0x1a1720:0xe8e6ea;
      const mesh=new THREE.Mesh(new THREE.BoxGeometry(length,key.width-gap,height),new THREE.MeshStandardMaterial({color:baseColor,roughness:key.black?.55:.4,metalness:0}));
      mesh.castShadow=true;mesh.receiveShadow=true;
      const baseZ=key.black?key.zTop-height/2:-height/2;
      mesh.position.set((key.xMin+key.xMax)/2,key.y,baseZ);mesh.name=`KEY_${String(key.pitch).padStart(3,'0')}`;
      const marker=new THREE.Mesh(markerGeometry,new THREE.MeshBasicMaterial({color:noLegColor}));
      marker.position.set(key.contact[0],key.y,key.zTop+.18);marker.visible=false;
      keyboardGroup.add(mesh,marker);keyMeshes.set(key.pitch,{mesh,marker,baseZ,baseColor,key});
    }
    scene.add(keyboardGroup);requestRender();
  }
  // pressed: array of [pitch, leg name or null, pressure 0…1]. Everything not listed is released.
  function setKeys(pressed){
    if(!keyMeshes.size)return;
    for(const entry of keyMeshes.values()){entry.mesh.position.z=entry.baseZ;entry.mesh.material.color.setHex(entry.baseColor);entry.marker.visible=false;}
    for(const [pitch,leg,rawPressure=1] of pressed){
      const entry=keyMeshes.get(pitch);if(!entry)continue;
      const pressure=Math.max(0,Math.min(1,Number(rawPressure)||0));
      entry.mesh.position.z=entry.baseZ-keyStyle.pressDepth*pressure;
      entry.mesh.material.color.setHex(leg?(keyStyle.legColors[leg]??0xffffff):keyStyle.noLegColor);
      entry.marker.visible=!leg&&pressure>.08;
    }
    requestRender();
  }
  function setBodyY(y){body.position.y=y;requestRender();}
  function setBodyZ(z){body.position.z=z;requestRender();}
  const activityState={values:Array(6).fill(0),energy:0,lr:.5,hindFront:.5,burst:0};let lastActivityAt=0,legPalette={};
  function setActivity({activity=[],features={},time=0,active=false}={}){
    const now=performance.now(),dt=lastActivityAt?Math.min(.1,(now-lastActivityAt)/1000):1/60;lastActivityAt=now;
    const valueAlpha=1-Math.exp(-dt/.11),featureAlpha=1-Math.exp(-dt/.16);
    const targetValues=Array.from({length:6},(_,i)=>active?Math.max(0,Math.min(1,Number(activity[i])||0)):0);
    for(let i=0;i<6;i++)activityState.values[i]+=(targetValues[i]-activityState.values[i])*valueAlpha;
    for(const name of ['energy','lr','hindFront','burst']){
      const fallback=(name==='lr'||name==='hindFront') ? 0.5 : 0;
      const supplied=Number(features[name]),target=active?Math.max(0,Math.min(1,Number.isFinite(supplied)?supplied:fallback)):fallback;
      activityState[name]+=(target-activityState[name])*featureAlpha;
    }
    const energy=activityState.energy,burst=activityState.burst;
    studio.neuralNodes.forEach((node,i)=>{
      const value=activityState.values[i],pulse=1+value*.85+burst*.2;
      node.scale.setScalar(pulse);node.material.emissiveIntensity=.55+value*3.4;
    });
    const legOrder=['lf','lm','lh','rf','rm','rh'];
    legOrder.forEach((leg,index)=>{for(let part=1;part<=5;part++){const mesh=meshes[`${leg}_tarsus${part}`];if(!mesh?.material?.emissive)continue;mesh.material.emissive.setHex(legPalette[leg]??0x000000);mesh.material.emissiveIntensity=.04+activityState.values[index]*1.55;}});
    studio.lanes.forEach((lane,i)=>{
      const value=i<3?[activityState.energy,activityState.lr,activityState.hindFront][i]:activityState.values[(i-3)*3];
      lane.scale.y=.22+value*.78;lane.position.y=lane.userData.baseY-(1-lane.scale.y)*lane.userData.maxWidth*.5;
      lane.material.emissiveIntensity=.45+value*2.1;
    });
    studio.playhead.position.y=-.12+(((Math.max(0,time)*.32)%1)-.5)*2.8;
    studio.playhead.material.emissiveIntensity=.8+burst*2.4;
    studio.speakerCones.forEach((cone,i)=>{const value=.5*energy+.5*activityState.values[i%6];cone.scale.set(1,1,1+value*.2);cone.material.emissiveIntensity=.25+value*1.2;});
    studio.lightBars[0].material.emissiveIntensity=.5+Math.max(0,.5-activityState.lr)*4+burst;
    studio.lightBars[1].material.emissiveIntensity=.5+Math.max(0,activityState.lr-.5)*4+burst;
    fill.intensity=4.5+energy*8;rim.intensity=5+activityState.hindFront*6;
    for(const wing of [meshes.l_wing,meshes.r_wing])if(wing)wing.material.emissiveIntensity=active?.04+energy*.32:0;
    const settling=Math.max(...activityState.values,energy,burst,Math.abs(activityState.lr-.5),Math.abs(activityState.hindFront-.5))>.002;
    if(active||settling)requestRender();
  }
  // Colour each leg's tarsus segments so the key colours read as a legend on the body itself.
  function tintLegs(legColors){
    legPalette={...legColors};
    Object.entries(legColors).forEach(([leg,hex],index)=>{for(let i=1;i<=5;i++){const mesh=meshes[`${leg}_tarsus${i}`];if(mesh)mesh.material.color.setHex(hex);}const node=studio.neuralNodes[index];if(node){node.material.color.setHex(hex);node.material.emissive.setHex(hex);}});
    requestRender();
  }

  function dispose(){
    observer.disconnect();
    canvas.removeEventListener('pointerdown',onDown);canvas.removeEventListener('pointerup',onUp);canvas.removeEventListener('pointercancel',onUp);
    canvas.removeEventListener('pointermove',onMove);canvas.removeEventListener('wheel',onWheel);
    clearKeyboard();
    disposeObject(studio.group);scene.remove(studio.group);
    for(const mesh of Object.values(meshes)){mesh.geometry.dispose();mesh.material.dispose();}
    renderer.dispose();
  }
  return {renderer,graphicsMode,scene,camera,meshes,model,body,setPose,requestRender,render,dispose,buildKeyboard,clearKeyboard,setKeys,setBodyY,setBodyZ,setActivity,tintLegs,
    get contextLost(){return contextLost||renderer.getContext().isContextLost();},frame:{center:center.toArray(),radius,floorZ:bounds.min.z}};
}
