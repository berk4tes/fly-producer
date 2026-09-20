import * as THREE from './vendor/three/three.module.js';
import {GLTFLoader} from './vendor/three/GLTFLoader.js';
import {OrbitControls} from './vendor/three/OrbitControls.js';

const DEFAULT_SCENE='/vendor/fly-studio/fly-studio-neural-take-v01.glb';
const CAMERA='CAM_HERO_WIDE';

function createRenderer(canvas){
  const attempts=[
    {powerPreference:'high-performance',antialias:true},
    {powerPreference:'default',antialias:true},
    {powerPreference:'low-power',antialias:false}
  ];
  let lastError;
  for(const options of attempts){
    try{return new THREE.WebGLRenderer({canvas,...options});}
    catch(error){lastError=error;}
  }
  throw new Error(`WebGL renderer unavailable: ${lastError?.message??'unknown browser error'}`);
}

function loadGltf(url){
  return new Promise((resolve,reject)=>{
    new GLTFLoader().load(url,resolve,undefined,reject);
  });
}

/**
 * Loads the authored Blender scene as a real-time Three.js scene. The GLB stores one
 * animation clip per Blender object, so every clip is enabled and the mixer is sought
 * to a single shared time. Nothing here invents notes or neural activity.
 */
export async function createBlenderStudio(canvas,{
  url=DEFAULT_SCENE,
  cameraName=CAMERA,
  onContextLost=()=>{},
  onContextRestored=()=>{}
}={}){
  const renderer=createRenderer(canvas);
  // Render at CSS-pixel resolution. On a Retina laptop 2x means four times the
  // fragment work, which is a poor trade for a moving reel preview.
  renderer.setPixelRatio(1);
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.52;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFShadowMap;
  // Rebuilding the complete animated shadow map for 160 meshes on every frame
  // costs more than the character animation itself. Reuse it between updates;
  // the colour pass still renders at the display cadence.
  renderer.shadowMap.autoUpdate=false;
  renderer.shadowMap.needsUpdate=true;

  let contextLost=false,pending=false,disposed=false;
  const lose=event=>{
    event?.preventDefault?.();
    if(contextLost)return;
    contextLost=true;onContextLost();
  };
  canvas.addEventListener('webglcontextlost',lose,false);
  canvas.addEventListener('webglcontextrestored',()=>{
    contextLost=false;onContextRestored();requestRender();
  },false);

  const gltf=await loadGltf(url);
  const scene=gltf.scene;
  scene.background=new THREE.Color(0x25302e);

  // Blender lights are deliberately not exported. A compact neutral rig keeps the
  // scene readable and inexpensive while preserving the authored materials.
  scene.add(new THREE.HemisphereLight(0xfff1d6,0x35423d,2.65));
  scene.add(new THREE.AmbientLight(0xffe8c6,.72));
  const key=new THREE.DirectionalLight(0xffd38a,5.4);
  key.position.set(6,5,-5);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.bias=-.00035;key.shadow.normalBias=.025;scene.add(key);
  const warm=new THREE.PointLight(0xffb64f,18,18,1.7);warm.position.set(3.8,3.4,-2.8);scene.add(warm);
  const amberRim=new THREE.PointLight(0xffd078,10,15,2);amberRim.position.set(-2.5,4.2,1.8);scene.add(amberRim);
  const cyan=new THREE.PointLight(0x78d8c5,6.5,14,2);cyan.position.set(-2,3.6,3.7);scene.add(cyan);
  const fill=new THREE.PointLight(0xfff0d8,7,14,2);fill.position.set(3,-4,4);scene.add(fill);

  const keyObjects=new Map(),legObjects=new Map();
  scene.traverse(object=>{
    if(!object.isMesh)return;
    object.castShadow=/^(fly\.|White key|Black key|Speaker)/i.test(object.name);object.receiveShadow=true;
    if(/^(White|Black) key \d+$/.test(object.name)){
      object.material=Array.isArray(object.material)?object.material.map(material=>material.clone()):object.material.clone();
      keyObjects.set(object.name,object);
    }else if(/^fly\.(lf|lm|lh|rf|rm|rh)_/i.test(object.name)){
      object.material=Array.isArray(object.material)?object.material.map(material=>material.clone()):object.material.clone();
      const leg=object.name.match(/^fly\.(lf|lm|lh|rf|rm|rh)_/i)[1].toUpperCase();
      if(!legObjects.has(leg))legObjects.set(leg,[]);legObjects.get(leg).push(object);
    }else if(/Speaker glow/i.test(object.name)||object.material?.name==='Fly / compound eyes'){
      object.material=Array.isArray(object.material)?object.material.map(material=>material.clone()):object.material.clone();
    }
    const materials=Array.isArray(object.material)?object.material:[object.material];
    for(const material of materials)if(material){
      if(material.name==='Fly / warm limb'){material.color.set(0xb98242);material.roughness=.4;}
      if(material.name==='Fly / amber carapace'){material.color.set(0x9a6734);material.roughness=.28;}
      if(material.name==='Wall / midnight acoustic'){material.color.set(0x263957);material.roughness=.58;}
      if(material.name==='Floor / polished graphite'){material.color.set(0x38413f);material.roughness=.34;}
      if(material.name==='Room / smoked oak')material.color.set(0x5a3923);
      if(material.name==='Fly / compound eyes')material.emissiveIntensity=.28;
      if(/Speaker glow/i.test(object.name))material.emissiveIntensity=.12;
      material.needsUpdate=true;
    }
  });

  let activeKey=null;
  function paintKey(name,on){
    const object=keyObjects.get(name);if(!object)return;
    const materials=Array.isArray(object.material)?object.material:[object.material];
    for(const material of materials){
      if(!material.userData.flyProducerBase){material.userData.flyProducerBase={color:material.color.clone(),emissive:material.emissive?.clone(),emissiveIntensity:material.emissiveIntensity};}
      const base=material.userData.flyProducerBase;
      material.color.copy(base.color);if(material.emissive&&base.emissive)material.emissive.copy(base.emissive);material.emissiveIntensity=base.emissiveIntensity;
      if(on){material.color.set(0x8ff5db);if(material.emissive)material.emissive.set(0x64e8c5);material.emissiveIntensity=2.25;}
    }
  }
  let activeLeg=null;
  function paintLeg(name,on){
    for(const object of legObjects.get(name)??[]){
      const materials=Array.isArray(object.material)?object.material:[object.material];
      for(const material of materials){
        if(!material.userData.flyProducerLegBase)material.userData.flyProducerLegBase={color:material.color.clone(),emissive:material.emissive?.clone(),emissiveIntensity:material.emissiveIntensity};
        const base=material.userData.flyProducerLegBase;
        material.color.copy(base.color);if(material.emissive&&base.emissive)material.emissive.copy(base.emissive);material.emissiveIntensity=base.emissiveIntensity;
        if(on){material.color.set(0x63d8b5);if(material.emissive)material.emissive.set(0x2c9b80);material.emissiveIntensity=1.1;}
      }
    }
  }

  const cameras=gltf.cameras.length?gltf.cameras:[];
  let camera=scene.getObjectByName(cameraName)||cameras.find(item=>item.name===cameraName)||cameras[0];
  if(!camera?.isCamera)throw new Error(`Camera ${cameraName} is missing from the Blender scene`);
  let controls=null;

  const mixer=new THREE.AnimationMixer(scene);
  const duration=Math.max(0,...gltf.animations.map(clip=>clip.duration));
  for(const clip of gltf.animations){
    const action=mixer.clipAction(clip);
    action.setLoop(THREE.LoopOnce,1);action.clampWhenFinished=true;action.play();
  }
  mixer.setTime(0);

  function resize(){
    const box=canvas.getBoundingClientRect();
    const width=Math.max(1,Math.round(box.width)),height=Math.max(1,Math.round(box.height));
    const size=renderer.getSize(new THREE.Vector2());
    if(size.x!==width||size.y!==height)renderer.setSize(width,height,false);
    if(camera.isPerspectiveCamera){camera.aspect=width/height;camera.updateProjectionMatrix();}
    else if(camera.isOrthographicCamera){
      const half=(camera.top-camera.bottom)/2,center=(camera.left+camera.right)/2;
      camera.left=center-half*width/height;camera.right=center+half*width/height;camera.updateProjectionMatrix();
    }
  }
  function render(){
    pending=false;
    if(disposed||contextLost||renderer.getContext().isContextLost()){lose();return;}
    resize();renderer.render(scene,camera);
  }
  function requestRender(){if(!pending&&!disposed){pending=true;requestAnimationFrame(render);}}
  function installControls(){
    controls?.dispose();
    if(camera.isPerspectiveCamera){camera.fov=Math.min(60,camera.fov*1.12);camera.updateProjectionMatrix();}
    controls=new OrbitControls(camera,canvas);
    // Preserve the authored Blender framing.  Orbit around a point on the
    // camera's existing sight line instead of guessing scene axes after glTF's
    // coordinate conversion.
    const viewDirection=new THREE.Vector3();camera.getWorldDirection(viewDirection);
    controls.target.copy(camera.position).add(viewDirection.multiplyScalar(7.5));
    controls.enableDamping=false;
    controls.enablePan=true;
    controls.minDistance=2.6;
    controls.maxDistance=14;
    controls.minPolarAngle=.18;
    controls.maxPolarAngle=Math.PI*.49;
    controls.addEventListener('change',requestRender);
    controls.update();
    controls.saveState();
  }
  let lastShadowTime=-Infinity;
  function setTime(seconds){
    const time=Math.max(0,Math.min(Number(seconds)||0,duration));
    mixer.setTime(time);
    if(Math.abs(time-lastShadowTime)>=1/12||time<lastShadowTime){renderer.shadowMap.needsUpdate=true;lastShadowTime=time;}
    requestRender();return time;
  }
  function setCamera(name){
    const next=scene.getObjectByName(name)||cameras.find(item=>item.name===name);
    if(!next?.isCamera)throw new Error(`Camera ${name} is missing from the Blender scene`);
    camera=next;installControls();requestRender();
  }

  const observer=new ResizeObserver(requestRender);observer.observe(canvas);
  installControls();
  requestRender();
  return {
    duration,
    animations:gltf.animations.length,
    objects:[...scene.children],
    cameraNames:cameras.map(item=>item.name),
    get contextLost(){return contextLost;},
    requestRender,
    setTime,
    setActiveKey(name){if(name===activeKey)return;paintKey(activeKey,false);activeKey=name;paintKey(activeKey,true);requestRender();},
    setActiveLeg(name){if(name===activeLeg)return;paintLeg(activeLeg,false);activeLeg=name;paintLeg(activeLeg,true);requestRender();},
    setCamera,
    resetCamera(){controls?.reset();requestRender();},
    dispose(){disposed=true;observer.disconnect();controls?.dispose();mixer.stopAllAction();renderer.dispose();}
  };
}
