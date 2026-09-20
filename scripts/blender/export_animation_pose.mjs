// Export a music-independent piano animation for Blender.
//
// The existing tested NeuroMechFly IK solver pins all six feet while the body
// shifts its weight. Only the two forelegs play; the other four remain planted.
// This is a motion-quality proof, not neural activity or a finished song.

import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadVendoredModel} from '../../src/reach.js';
import {createLegDriver} from '../../ui/legmotion.js';
import {neutralPoseRad} from '../../ui/vendor/neuromechfly/fk.js';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const OUTPUT=path.join(ROOT,'blender','cache','piano_animation_v02.json');
const FPS=30,DURATION=12.5,SCALE=.9;
const BASE=[-.36,0,.07];
const WHITE_COUNT=25,SPACING=3.34/WHITE_COUNT;
const KEY_X=.80,KEY_TOP=.4375,KEY_PRESS=.045;
const LEGS=['lf','lm','lh','rf','rm','rh'];

const keyY=index=>-1.60+(index-.5)*SPACING;
const keyName=index=>`White key ${String(index).padStart(2,'0')}`;
const event=(leg,key,start,end)=>({leg,key,start,end,world:[KEY_X,keyY(key),KEY_TOP]});
const events=[
  // Phrase one: establish the alternating reach, then settle on a two-leg hit.
  event('lf',17,1.15,1.48),
  event('rf',9,1.72,2.05),
  event('lf',19,2.20,2.55),
  event('rf',7,2.78,3.12),
  event('lf',18,3.45,4.05),event('rf',8,3.45,4.05),
  // Phrase two: a slightly longer response after a visible listening pause.
  event('lf',16,5.25,5.60),
  event('rf',10,5.88,6.23),
  event('lf',19,6.55,6.93),event('rf',7,6.55,6.93),
  event('rf',9,7.12,7.48),
  event('lf',18,7.62,8.18),event('rf',8,7.62,8.18),
  // Short final answer and held resolution.
  event('lf',17,9.10,9.45),
  event('rf',9,9.66,10.02),
  event('lf',19,10.15,10.52),event('rf',7,10.15,10.52),
  event('lf',18,11.00,11.58),event('rf',8,11.00,11.58),
];
const byLeg=Object.fromEntries(LEGS.map(leg=>[leg,events.filter(entry=>entry.leg===leg)]));

const clamp01=value=>Math.max(0,Math.min(1,value));
const ease=value=>{const u=clamp01(value);return u*u*u*(10+u*(-15+u*6));};
const pressEnvelope=(entry,t)=>{
  if(t<entry.start||t>entry.end+.20)return 0;
  if(t<=entry.end)return ease((t-entry.start)/.16);
  return 1-ease((t-entry.end)/.20);
};
const lerp=(a,b,u)=>a.map((value,index)=>value+(b[index]-value)*u);
const add=(a,b)=>a.map((value,index)=>value+b[index]);
const rad=degrees=>degrees*Math.PI/180;

function rotationMatrix([x,y,z]){
  const cx=Math.cos(x),sx=Math.sin(x),cy=Math.cos(y),sy=Math.sin(y),cz=Math.cos(z),sz=Math.sin(z);
  return [
    cz*cy,cz*sy*sx-sz*cx,cz*sy*cx+sz*sx,
    sz*cy,sz*sy*sx+cz*cx,sz*sy*cx-cz*sx,
    -sy,cy*sx,cy*cx,
  ];
}

function worldToBody(world,location,euler){
  const p=world.map((value,index)=>(value-location[index])/SCALE),R=rotationMatrix(euler);
  // Rotation inverse is its transpose.
  return [
    R[0]*p[0]+R[3]*p[1]+R[6]*p[2],
    R[1]*p[0]+R[4]*p[1]+R[7]*p[2],
    R[2]*p[0]+R[5]*p[1]+R[8]*p[2],
  ];
}

function influence(entry,t){
  const begin=entry.start-.58,finish=entry.end+.48;
  if(t<begin||t>finish)return 0;
  if(t<entry.start)return ease((t-begin)/(entry.start-begin));
  if(t<=entry.end)return 1;
  return 1-ease((t-entry.end)/(finish-entry.end));
}

function footWorld(entries,t,rest){
  const active=entries.find(entry=>t>=entry.start&&t<=entry.end);
  if(active){
    const pressure=pressEnvelope(active,t);
    return {target:add(active.world,[0,0,-KEY_PRESS*pressure]),pressure,event:active};
  }
  const previous=[...entries].reverse().find(entry=>t>entry.end);
  const next=entries.find(entry=>t<entry.start);
  if(previous&&next&&t<next.start&&next.start-previous.end<=1.15){
    const u=clamp01((t-previous.end)/(next.start-previous.end));
    const target=lerp(add(previous.world,[0,0,-KEY_PRESS]),next.world,ease(u));
    target[2]+=.17*Math.sin(Math.PI*u)**2;
    const releasePressure=pressEnvelope(previous,t);
    return {target,pressure:releasePressure,event:releasePressure>0?previous:next};
  }
  if(next&&t>=next.start-.48){
    const u=ease((t-(next.start-.48))/.48),target=lerp(rest,next.world,u);
    target[2]+=.15*Math.sin(Math.PI*u)**2;
    return {target,pressure:0,event:next};
  }
  const releaseDuration=previous?(next?Math.min(.78,Math.max(.45,next.start-previous.end-.50)):.90):0;
  if(previous&&t<previous.end+releaseDuration){
    const u=ease((t-previous.end)/releaseDuration),hover=add(previous.world,[0,0,.12]);
    const first=u<.45?lerp(add(previous.world,[0,0,-KEY_PRESS]),hover,ease(u/.45)):lerp(hover,rest,ease((u-.45)/.55));
    return {target:first,pressure:pressEnvelope(previous,t),event:previous};
  }
  return {target:rest,pressure:0,event:null};
}

const {model,vertices}=loadVendoredModel(ROOT);
const neutral=neutralPoseRad(model),driver=createLegDriver(model,vertices);
const restWorld=Object.fromEntries(LEGS.map(leg=>[
  leg,driver.restBody[leg].map((value,index)=>BASE[index]+SCALE*value)
]));
const frames=[];
let maximumIkError=0;

for(let frame=1;frame<=Math.round(DURATION*FPS)+1;frame++){
  const t=(frame-1)/FPS;
  let side=0,totalInfluence=0;
  for(const entry of events){const amount=influence(entry,t);side+=Math.sign(entry.world[1])*amount;totalInfluence+=amount;}
  if(totalInfluence)side=side/totalInfluence*Math.min(1,totalInfluence);
  const engagement=Math.min(1,totalInfluence),contact=events.reduce((sum,entry)=>
    sum+pressEnvelope(entry,t),0);
  const listen=Math.exp(-(((t-4.58)/.42)**2))+.8*Math.exp(-(((t-8.55)/.34)**2));
  const location=[
    BASE[0]+.018*engagement+.006*Math.sin(t*.73)+.003*Math.sin(t*1.91+.4),
    BASE[1]-.032*side+.007*Math.sin(t*.61+.7),
    BASE[2]+.008*Math.sin(t*1.07)+.003*Math.sin(t*2.33)-.006*Math.min(1,contact),
  ];
  const euler=[
    rad(-1.20*side+.25*Math.sin(t*.87)),
    rad(.55+1.05*engagement+.32*Math.sin(t*.71)),
    rad(.32*Math.sin(t*.53)+.45*listen),
  ];

  const targets={},keyPress={};
  for(const leg of LEGS){
    const step=footWorld(byLeg[leg],t,restWorld[leg]);
    targets[leg]=worldToBody(step.target,location,euler);
    if(step.pressure>0&&step.event)keyPress[keyName(step.event.key)]=step.pressure;
  }
  const solved=driver.solve(targets);
  maximumIkError=Math.max(maximumIkError,solved.maxError);
  const pose={...driver.pose};

  // Secondary motion follows phrases and attention instead of one repeated
  // mirrored loop. Pauses get a small head/antenna scan, contacts get a nod,
  // and wing flicks occur only at phrase boundaries.
  const onset=events.reduce((sum,entry)=>sum+Math.exp(-(((t-entry.start)/.10)**2)),0);
  pose['c_thorax-c_head-pitch']+=rad(-2.1-1.0*engagement+1.8*listen-.55*Math.min(1,onset));
  pose['c_thorax-c_head-roll']+=rad(.65*Math.sin(t*.67+.4)+.65*side);
  pose['c_thorax-c_head-yaw']+=rad(1.55*side+1.2*listen*Math.sin(t*2.1));
  pose['c_head-l_pedicel-pitch']+=rad(3.2*Math.sin(t*2.15)+4.0*listen);
  pose['c_head-r_pedicel-pitch']+=rad(2.7*Math.sin(t*1.83+.9)-3.1*listen);
  pose['l_funiculus-l_arista-yaw']+=rad(3.8*Math.sin(t*2.73+.2)+2.2*listen);
  pose['r_funiculus-r_arista-yaw']-=rad(3.4*Math.sin(t*2.37+.8)-1.7*listen);
  pose['c_thorax-c_abdomen12-pitch']+=rad(.85*Math.sin(t*1.34)+.45*engagement);
  pose['c_abdomen12-c_abdomen3-pitch']+=rad(.48*Math.sin(t*1.34+.4));
  const twitch=Math.exp(-(((t-4.18)/.14)**2))+.72*Math.exp(-(((t-8.30)/.16)**2))+.55*Math.exp(-(((t-11.72)/.18)**2));
  pose['c_thorax-l_wing-roll']+=rad(5.5*twitch);
  pose['c_thorax-r_wing-roll']-=rad(4.8*twitch);

  const changed={};
  for(const [name,value] of Object.entries(pose))if(Math.abs(value-neutral[name])>1e-8)changed[name]=value;
  frames.push({frame,time:t,master:{location,euler},pose:changed,keyPress});
}

fs.mkdirSync(path.dirname(OUTPUT),{recursive:true});
fs.writeFileSync(OUTPUT,JSON.stringify({
  schema:1,fps:FPS,duration:DURATION,scale:SCALE,frames,events,
  method:'Human-authored 12.5 second piano motion using the tested NeuroMechFly six-leg IK controller; no neural data.',
  maximumIkError,
},null,2));
console.log(JSON.stringify({output:OUTPUT,frames:frames.length,maximumIkError},null,2));
