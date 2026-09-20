// Leg motion for the 3D kinematic performance view. Pure module: no Three.js, runs in Node for tests.
// Each note assigned to a leg becomes a short foot path: travel above the key, touch down exactly at
// the note's start, hold the key pressed for its duration, lift off at its end, hover, then return to
// rest. The vendored EPFL inverse kinematics (ik.js, damped least squares over forward kinematics),
// run on a single-leg chain, turns every foot target into joint angles each frame, warm-started from
// the previous frame's pose.
// This is a human-designed motion controller driven by the take's MIDI timing, not a physics model.
import {segmentTransforms,neutralPoseRad,mat4ApplyPoint,quatToMatrix,axisAngleMatrix,mat4Mul} from './vendor/neuromechfly/fk.js';
import {noteStartSeconds,noteEndSeconds} from './performance.js';
import {LEGS} from './assignment.js';
import {KEY} from './keyboard3d.js';

export const LEG_MOTION=Object.freeze({
  approach:.14,   // s, longest time a foot spends travelling to a key and touching down
  minApproach:.04,// s, shortest approach when notes on the same leg come fast
  lift:.35,       // mm above the key top while travelling and hovering
  press:.055,     // s to ease from first contact to full key depth (avoids an instantaneous foot snap)
  release:.09,    // s to lift off after a note ends
  hover:.3,       // s a foot waits above its last key before going back to rest
  toRest:.2,      // s to return to the rest pose
  bodyZ:.1,       // mm the body stands above the white-key surface, so resting feet clear the keys
  band:80,        // degrees each moving joint may leave its neutral angle; measured to reach every assigned key
  tolerance:.02,  // mm of foot error below which a leg with an unchanged target is not solved again
  retryError:.1,  // mm of foot error after one solver call that earns another call in the same frame
  maxCalls:3      // solver calls per leg per frame; each is four damped least-squares iterations
});

// The six proximal joints that place a foot: coxa pitch/roll/yaw, femur pitch/roll, tibia pitch.
// DOF names read `parent-child-axis`, e.g. `c_thorax-lf_coxa-pitch`. Tarsal joints stay neutral.
const PROXIMAL=/-[lr][fmh]_(coxa-(pitch|roll|yaw)|trochanterfemur-(pitch|roll)|tibia-pitch)$/;
const DEG=Math.PI/180;
export function legChainDofs(model,leg){return model.dofs.filter(dof=>dof.group===`${leg}_leg`&&PROXIMAL.test(dof.name)).map(dof=>dof.name);}

// Joint range for IK: the model's own limit where it has one, intersected with ±band around neutral.
// Most leg DOFs have no real limit in the data (see docs/3D-REACH.md), so the band is what keeps poses natural.
export function createClamp(model,{band=LEG_MOTION.band}={}){
  const neutral=neutralPoseRad(model),byName=new Map(model.dofs.map(dof=>[dof.name,dof])),cache=new Map();
  return name=>{
    if(cache.has(name))return cache.get(name);
    const dof=byName.get(name);if(!dof)return null;
    const limit=Array.isArray(dof.limitDeg)?dof.limitDeg:dof.rangeDeg,centre=neutral[name]/DEG;
    const range=[Math.max(limit[0],centre-band)*DEG,Math.min(limit[1],centre+band)*DEG];
    cache.set(name,range);return range;
  };
}

// The claw tip: the tarsus5 vertex farthest from that segment's joint origin, in its local frame.
export function tipOffset(vertices){
  let best=[0,0,0],far=-1;
  for(let i=0;i<vertices.length;i+=3){const d=vertices[i]**2+vertices[i+1]**2+vertices[i+2]**2;if(d>far){far=d;best=[vertices[i],vertices[i+1],vertices[i+2]];}}
  return best;
}

// Per leg, the notes it plays in time order with the key's contact point in keyboard (world) coordinates.
export function buildLegSchedule(notes,tempo,keyboard,assignment){
  const schedule=Object.fromEntries(LEGS.map(leg=>[leg,[]]));
  notes.forEach((note,index)=>{
    const leg=assignment.legs[index]?.leg,key=keyboard.byPitch.get(note.pitch);
    if(!leg||!key)return;
    schedule[leg].push({pitch:note.pitch,start:noteStartSeconds(note,tempo),end:noteEndSeconds(note,tempo),x:key.contact[0],y:key.contact[1],top:key.zTop});
  });
  for(const leg of LEGS)schedule[leg].sort((a,b)=>a.start-b.start);
  return schedule;
}

// Quintic minimum-jerk timing has zero velocity and acceleration at both ends. That matters here:
// smoothstep still made the small fly limbs visibly kick as an approach or release changed phase.
const ease=u=>u<=0?0:u>=1?1:Math.max(0,Math.min(1,u*u*u*(10+u*(-15+u*6))));
const lerp3=(a,b,u)=>[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u];
const pressedPoint=entry=>[entry.x,entry.y,entry.top-KEY.pressDepth];
const surfacePoint=entry=>[entry.x,entry.y,entry.top];
const hoverPoint=(entry,motion)=>[entry.x,entry.y,entry.top+motion.lift];
const contactPoint=(entry,t,motion)=>lerp3(surfacePoint(entry),pressedPoint(entry),ease((t-entry.start)/motion.press));

export function keyPressureAt(start,t,motion=LEG_MOTION){return ease((t-start)/motion.press);}

function idleTarget(previous,t,restAt,motion){
  if(!previous)return {phase:'rest',pitch:null,target:restAt(t)};
  const since=t-previous.end;
  if(since<motion.release)return {phase:'release',pitch:previous.pitch,target:lerp3(contactPoint(previous,previous.end,motion),hoverPoint(previous,motion),ease(since/motion.release))};
  if(since<motion.release+motion.hover)return {phase:'hover',pitch:previous.pitch,target:hoverPoint(previous,motion)};
  const back=since-motion.release-motion.hover;
  if(back<motion.toRest)return {phase:'to-rest',pitch:null,target:lerp3(hoverPoint(previous,motion),restAt(t),ease(back/motion.toRest))};
  return {phase:'rest',pitch:null,target:restAt(t)};
}

// Foot target for one leg at time t (seconds), in keyboard coordinates. restAt(t) gives the leg's
// rest foot position at that time. Contact begins exactly at note start and ends exactly at note end.
export function legTargetAt(entries,t,restAt,motion=LEG_MOTION){
  let low=0,high=entries.length-1,index=-1;
  while(low<=high){const middle=(low+high)>>1;if(entries[middle].start<=t){index=middle;low=middle+1;}else high=middle-1;}
  const current=index>=0?entries[index]:null;
  if(current&&t<current.end)return {phase:'contact',pitch:current.pitch,pressure:keyPressureAt(current.start,t,motion),target:contactPoint(current,t,motion)};
  const next=entries[index+1]??null;
  if(next){
    const since=current?current.end:-Infinity;
    const span=Math.min(motion.approach,Math.max(motion.minApproach,(next.start-since)*.6)),begin=next.start-span;
    if(t>=begin){
      // One minimum-jerk travel arc replaces the old two-stage "hover, stop, drop" robot motion.
      const from=idleTarget(current,begin,restAt,motion).target,u=Math.max(0,Math.min(1,(t-begin)/span));
      const target=lerp3(from,surfacePoint(next),ease(u));
      target[2]+=motion.lift*Math.sin(Math.PI*u)**2;
      return {phase:'approach',pitch:next.pitch,target};
    }
  }
  return idleTarget(current,t,restAt,motion);
}

// ---- Single-leg kinematics -----------------------------------------------------------------------
// The vendored segmentTransforms recomputes all 69 body segments and every rest quaternion on each call,
// and the vendored ikSolve calls it seven times per iteration. For one foot only its own chain matters.
// These two functions reproduce the vendored forward kinematics and ikSolve exactly (same matrices, same
// multiplication order, same eps/lambda/step/iteration constants) restricted to one leg's chain, with the
// constant rest transforms computed once. tests/legmotion.test.js checks both against the vendored code.
const homogeneous=(R,p)=>[R[0],R[1],R[2],p[0],R[3],R[4],R[5],p[1],R[6],R[7],R[8],p[2],0,0,0,1];
function mat3Mul(A,B){
  const C=new Array(9);
  for(let i=0;i<3;i++)for(let j=0;j<3;j++)C[i*3+j]=A[i*3]*B[j]+A[i*3+1]*B[3+j]+A[i*3+2]*B[6+j];
  return C;
}
export function createChainKinematics(model,segment){
  const parent={};for(const [p,c] of model.joints)parent[c]=p;
  const path=[];for(let s=segment;s&&s!==model.root;s=parent[s])path.unshift(s);
  const root=model.rest[model.root],rootTransform=homogeneous(quatToMatrix(root.quat),root.pos);
  const links=path.map(child=>({
    rest:homogeneous(quatToMatrix(model.rest[child].quat),model.rest[child].pos),
    dofs:model.dofs.filter(dof=>dof.parent===parent[child]&&dof.child===child).map(dof=>({name:dof.name,axis:Array.isArray(dof.axis)?dof.axis:model.axisVector[dof.axis]}))
  }));
  return pose=>{
    let transform=rootTransform;
    for(const link of links){
      let rotation=[1,0,0,0,1,0,0,0,1];
      for(const {name,axis} of link.dofs){const angle=pose[name]||0;if(angle)rotation=mat3Mul(rotation,axisAngleMatrix(axis,angle));}
      transform=mat4Mul(mat4Mul(transform,link.rest),homogeneous(rotation,[0,0,0]));
    }
    return transform;
  };
}
function solve3(M,v){
  const [a,b,c]=M[0],[d,e,f]=M[1],[g,h,i]=M[2];
  const A=e*i-f*h,B=-(d*i-f*g),C=d*h-e*g,det=a*A+b*B+c*C;
  if(Math.abs(det)<1e-12)return [0,0,0];
  const inv=[[A,-(b*i-c*h),b*f-c*e],[B,a*i-c*g,-(a*f-c*d)],[C,-(a*h-b*g),a*e-b*d]];
  return [(inv[0][0]*v[0]+inv[0][1]*v[1]+inv[0][2]*v[2])/det,(inv[1][0]*v[0]+inv[1][1]*v[1]+inv[1][2]*v[2])/det,(inv[2][0]*v[0]+inv[2][1]*v[1]+inv[2][2]*v[2])/det];
}
// The vendored ik.js ikSolve step with the chain kinematics in place of full-body forward kinematics.
export function solveChain(chainTransform,pose,offset,target,dofs,clampRad){
  const eps=1e-4,lambda=.04,maxStep=.3,k=dofs.length;
  if(!k)return false;
  let moved=false;
  for(let iter=0;iter<4;iter++){
    const current=mat4ApplyPoint(chainTransform(pose),offset);
    const err=[target[0]-current[0],target[1]-current[1],target[2]-current[2]];
    if(Math.hypot(err[0],err[1],err[2])<1e-4)break;
    const J=[];
    for(let column=0;column<k;column++){
      const name=dofs[column],q0=pose[name]||0;
      pose[name]=q0+eps;
      const moved3=mat4ApplyPoint(chainTransform(pose),offset);
      pose[name]=q0;
      J.push([(moved3[0]-current[0])/eps,(moved3[1]-current[1])/eps,(moved3[2]-current[2])/eps]);
    }
    const M=[[lambda,0,0],[0,lambda,0],[0,0,lambda]];
    for(let column=0;column<k;column++)for(let i=0;i<3;i++)for(let j=0;j<3;j++)M[i][j]+=J[column][i]*J[column][j];
    const y=solve3(M,err);
    for(let column=0;column<k;column++){
      let dq=J[column][0]*y[0]+J[column][1]*y[1]+J[column][2]*y[2];
      dq=Math.max(-maxStep,Math.min(maxStep,dq));
      const name=dofs[column];let q=(pose[name]||0)+dq;
      const range=clampRad(name);
      if(range)q=Math.max(range[0],Math.min(range[1],q));
      if(q!==pose[name]){pose[name]=q;moved=true;}
    }
  }
  return moved;
}

// Per-frame IK driver shared by the browser and the Node tests. Targets are in the body frame.
export function createLegDriver(model,vertices,motion=LEG_MOTION){
  const neutral=neutralPoseRad(model),clampRad=createClamp(model,{band:motion.band});
  const chains=Object.fromEntries(LEGS.map(leg=>[leg,{segment:`${leg}_tarsus5`,dofs:legChainDofs(model,leg),tip:tipOffset(vertices[`${leg}_tarsus5`]),transform:createChainKinematics(model,`${leg}_tarsus5`)}]));
  const neutralTransforms=segmentTransforms(model,neutral);
  const restBody=Object.fromEntries(LEGS.map(leg=>[leg,mat4ApplyPoint(neutralTransforms[chains[leg].segment],chains[leg].tip)]));
  let pose={...neutral};
  const errors=Object.fromEntries(LEGS.map(leg=>[leg,0])),lastTargets={};
  const footPosition=leg=>mat4ApplyPoint(chains[leg].transform(pose),chains[leg].tip);
  function solve(targets){
    let calls=0;
    for(const leg of LEGS){
      const target=targets[leg];if(!target)continue;
      const last=lastTargets[leg];
      if(last&&errors[leg]<=motion.tolerance&&Math.abs(last[0]-target[0])+Math.abs(last[1]-target[1])+Math.abs(last[2]-target[2])<1e-7)continue;
      lastTargets[leg]=target.slice();
      const chain=chains[leg];let error=Infinity;
      // Targets move a little each frame, so one warm-started call usually lands; extra calls only on a real miss.
      for(let call=0;call<motion.maxCalls;call++){
        solveChain(chain.transform,pose,chain.tip,target,chain.dofs,clampRad);calls++;
        const foot=footPosition(leg);error=Math.hypot(foot[0]-target[0],foot[1]-target[1],foot[2]-target[2]);
        if(error<=motion.retryError)break;
      }
      errors[leg]=error;
    }
    return {calls,errors:{...errors},maxError:Math.max(...LEGS.map(leg=>errors[leg]))};
  }
  function reset(){pose={...neutral};for(const leg of LEGS){errors[leg]=0;delete lastTargets[leg];}}
  return {chains,restBody,get pose(){return pose;},solve,reset,footPosition,motion};
}
