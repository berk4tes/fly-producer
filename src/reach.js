// Leg reach of the vendored NeuroMechFly model, measured in Node with the vendored forward
// kinematics and no Three.js. scripts/measure-reach.mjs writes the result to docs/3D-REACH.md and
// tests/reach.test.js checks it stays sane. Milestone 2 sizes the piano keys from these numbers.
import fs from 'node:fs';
import path from 'node:path';
import {segmentTransforms,neutralPoseRad,mat4ApplyPoint} from '../ui/vendor/neuromechfly/fk.js';
import {parseBinarySTL,transformVertices} from '../ui/vendor/neuromechfly/stl.js';

export const LEGS=Object.freeze(['lf','lm','lh','rf','rm','rh']);
export const CHAIN=Object.freeze(['coxa','trochanterfemur','tibia','tarsus1','tarsus2','tarsus3','tarsus4','tarsus5']);
const DEG=Math.PI/180;

export function loadVendoredModel(root){
  const base=path.join(root,'ui','vendor','neuromechfly');
  const model=JSON.parse(fs.readFileSync(path.join(base,'model.json'),'utf8'));
  const vertices={};
  for(const [segment,mesh] of Object.entries(model.meshes)){
    const buffer=fs.readFileSync(path.join(base,'meshes',mesh.file));
    const raw=parseBinarySTL(buffer.buffer.slice(buffer.byteOffset,buffer.byteOffset+buffer.byteLength));
    vertices[segment]=transformVertices(raw,model.meshScale,mesh.mirror);
  }
  return {model,vertices};
}

// The claw tip: the tarsus5 mesh vertex farthest from that segment's joint origin, in its local frame.
export function tipOffset(vertices){
  let best=[0,0,0],far=-1;
  for(let i=0;i<vertices.length;i+=3){const d=vertices[i]**2+vertices[i+1]**2+vertices[i+2]**2;if(d>far){far=d;best=[vertices[i],vertices[i+1],vertices[i+2]];}}
  return best;
}

function mulberry32(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};}
const origin=transform=>[transform[3],transform[7],transform[11]];
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);

export function legDofs(model,leg,{biologicalOnly=false}={}){
  return model.dofs.filter(dof=>dof.group===`${leg}_leg`&&(!biologicalOnly||dof.biological));
}
// The model data carries `limitDeg` only for some DOFs (from sequential-inverse-kinematics); the
// rest are null and fall back to the editor's `rangeDeg`, which is the full turn. Both are "open".
export const effectiveLimitDeg=dof=>Array.isArray(dof.limitDeg)?dof.limitDeg:dof.rangeDeg;
export function openLimitDetail(model){
  const open=model.dofs.filter(dof=>{const [low,high]=effectiveLimitDeg(dof);return low<=-180&&high>=180;});
  return {explicit:open.filter(dof=>Array.isArray(dof.limitDeg)).map(dof=>dof.name),none:open.filter(dof=>!Array.isArray(dof.limitDeg)).map(dof=>dof.name)};
}
export function openLimitDofs(model){const detail=openLimitDetail(model);return [...detail.explicit,...detail.none];}

// Straight-line length of the leg chain from the coxa joint to the claw tip in the neutral pose.
// No pose can put the tip farther from the coxa than this, whatever the sampling finds.
export function chainLength(model,vertices,leg){
  const transforms=segmentTransforms(model,neutralPoseRad(model));
  let total=0;
  for(let i=1;i<CHAIN.length;i++)total+=distance(origin(transforms[`${leg}_${CHAIN[i-1]}`]),origin(transforms[`${leg}_${CHAIN[i]}`]));
  return total+distance(origin(transforms[`${leg}_tarsus5`]),mat4ApplyPoint(transforms[`${leg}_tarsus5`],tipOffset(vertices[`${leg}_tarsus5`])));
}

// Sample joint angles uniformly inside each DOF's limitDeg (all leg DOFs, or only the DOFs the
// model marks biological, with the rest held at neutral) and record where the claw tip can go.
export function measureLegReach({model,vertices},{samples=3000,seed=7,biologicalOnly=false}={}){
  const neutral=neutralPoseRad(model),neutralTransforms=segmentTransforms(model,neutral),results={};
  for(const leg of LEGS){
    const dofs=legDofs(model,leg,{biologicalOnly}),random=mulberry32(seed*31+LEGS.indexOf(leg)+1);
    const segment=`${leg}_tarsus5`,tip=tipOffset(vertices[segment]),coxa=origin(neutralTransforms[`${leg}_coxa`]);
    const neutralTip=mat4ApplyPoint(neutralTransforms[segment],tip);
    const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];let radius=0;
    const pose={...neutral};
    for(let s=0;s<samples;s++){
      for(const dof of dofs){const [low,high]=effectiveLimitDeg(dof);pose[dof.name]=(low+(high-low)*random())*DEG;}
      const point=mat4ApplyPoint(segmentTransforms(model,pose)[segment],tip);
      for(let i=0;i<3;i++){min[i]=Math.min(min[i],point[i]);max[i]=Math.max(max[i],point[i]);}
      radius=Math.max(radius,distance(point,coxa));
    }
    results[leg]={leg,dofs:dofs.length,samples,coxa,neutralTip,min,max,radius,chainLength:chainLength(model,vertices,leg)};
  }
  return results;
}

// A proposed working envelope, not model data: move only the six proximal biological DOFs (coxa
// pitch/roll/yaw, femur pitch/roll, tibia pitch) within ±bandDeg of neutral, keep the tarsus at
// neutral, and keep only poses whose claw tip ends within floorTolerance of the neutral tip height.
// The result is where each foot can land on a flat surface without contortion. Milestone 2 places
// keys inside this footprint; Milestone 3 may widen or narrow the band once IK poses are visible.
// DOF names read `parent-child-axis`, e.g. `c_thorax-lf_coxa-pitch` or `lf_coxa-lf_trochanterfemur-pitch`.
const PROXIMAL=/-[lr][fmh]_(coxa-(pitch|roll|yaw)|trochanterfemur-(pitch|roll)|tibia-pitch)$/;
export function measureStandingReach({model,vertices},{samples=6000,seed=11,bandDeg=60,floorTolerance=.15}={}){
  const neutral=neutralPoseRad(model),neutralTransforms=segmentTransforms(model,neutral),results={};
  for(const leg of LEGS){
    const dofs=legDofs(model,leg,{biologicalOnly:true}).filter(dof=>PROXIMAL.test(dof.name)),random=mulberry32(seed*97+LEGS.indexOf(leg)+1);
    const segment=`${leg}_tarsus5`,tip=tipOffset(vertices[segment]),neutralTip=mat4ApplyPoint(neutralTransforms[segment],tip),floor=neutralTip[2];
    const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];let hits=0;
    const pose={...neutral};
    for(let s=0;s<samples;s++){
      for(const dof of dofs){const [low,high]=effectiveLimitDeg(dof);const centre=neutral[dof.name]/DEG;pose[dof.name]=Math.min(high,Math.max(low,centre+(random()*2-1)*bandDeg))*DEG;}
      const point=mat4ApplyPoint(segmentTransforms(model,pose)[segment],tip);
      if(Math.abs(point[2]-floor)>floorTolerance)continue;
      hits++;for(let i=0;i<3;i++){min[i]=Math.min(min[i],point[i]);max[i]=Math.max(max[i],point[i]);}
    }
    results[leg]={leg,dofs:dofs.length,samples,hits,bandDeg,floorTolerance,neutralTip,min,max};
  }
  return results;
}
