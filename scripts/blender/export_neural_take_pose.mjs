// Turn one saved Neural Free Run into a Blender-ready, frame-sampled pose cache.
//
// Notes and neural activity come from the same saved composition. The mapping
// from those signals to movement is deliberately cinematic and human-authored:
// it is not a claim that the simulated neurons reconstruct biological motion.

import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {readComposition} from '../../src/composition-store.js';
import {loadVendoredModel} from '../../src/reach.js';
import {createKeyboardLayout,isBlackKey,noteStartSeconds,noteEndSeconds} from '../../ui/performance.js';
import {assignLegs,evalBody,LEGS,planBody} from '../../ui/assignment.js';
import {createLegDriver,LEG_MOTION} from '../../ui/legmotion.js';
import {neutralPoseRad} from '../../ui/vendor/neuromechfly/fk.js';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const TAKES=path.join(ROOT,'takes');
const OUTPUT=path.join(ROOT,'blender','cache','neural_take_animation.json');
const FPS=30,SCALE=.9,WHITE_COUNT=25,SPACING=3.34/WHITE_COUNT;
const BASE=[-.36,0,.07],KEY_X=.80,WHITE_TOP=.4375,BLACK_TOP=.52,KEY_PRESS=.045;

const clamp01=value=>Math.max(0,Math.min(1,value));
const ease=value=>{const u=clamp01(value);return u*u*u*(10+u*(-15+u*6));};
const lerp=(a,b,u)=>a.map((value,index)=>value+(b[index]-value)*u);
const add=(a,b)=>a.map((value,index)=>value+b[index]);
const rad=degrees=>degrees*Math.PI/180;

function selectedTake(argument){
  if(argument){
    const full=path.resolve(argument);
    if(path.dirname(full)!==path.resolve(TAKES))throw new Error('The selected take must be inside takes/.');
    return path.basename(full);
  }
  const files=fs.readdirSync(TAKES).filter(name=>/^neural-composition-\d+\.json$/.test(name)).sort();
  if(!files.length)throw new Error('No saved neural composition exists in takes/.');
  return files.at(-1);
}

function physicalKeyboard(notes){
  const layout=createKeyboardLayout(notes);
  if(layout.whiteCount>WHITE_COUNT)throw new Error(`Take needs ${layout.whiteCount} white keys; the studio synth has ${WHITE_COUNT}.`);
  // The physical studio keyboard begins on C. Keep the same pitch-class pattern
  // instead of visually centring a shorter range, otherwise a C# may point at a
  // gap where this model correctly has no black key.
  const pad=0,byPitch=new Map(),objects=new Map();
  let whitesBefore=0;
  for(let pitch=layout.first;pitch<=layout.last;pitch++){
    const black=isBlackKey(pitch),index=pad+whitesBefore;
    if(black){
      const boundary=index,name=`Black key ${String(boundary).padStart(2,'0')}`;
      const y=-1.60+boundary*SPACING;
      byPitch.set(pitch,{pitch,black:true,contact:[(KEY_X-BASE[0])/SCALE,(y-BASE[1])/SCALE,(BLACK_TOP-BASE[2])/SCALE],y,zTop:BLACK_TOP});
      objects.set(pitch,name);
    }else{
      const number=index+1,name=`White key ${String(number).padStart(2,'0')}`;
      const y=-1.60+(index+.5)*SPACING;
      byPitch.set(pitch,{pitch,black:false,contact:[(KEY_X-BASE[0])/SCALE,(y-BASE[1])/SCALE,(WHITE_TOP-BASE[2])/SCALE],y,zTop:WHITE_TOP});
      objects.set(pitch,name);whitesBefore++;
    }
  }
  return {first:layout.first,last:layout.last,whiteCount:layout.whiteCount,width:3.34/SCALE,byPitch,objects};
}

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
  return [R[0]*p[0]+R[3]*p[1]+R[6]*p[2],R[1]*p[0]+R[4]*p[1]+R[7]*p[2],R[2]*p[0]+R[5]*p[1]+R[8]*p[2]];
}

function influence(entry,t){
  const begin=entry.start-.42,finish=entry.end+.32;
  if(t<begin||t>finish)return 0;
  if(t<entry.start)return ease((t-begin)/(entry.start-begin));
  if(t<=entry.end)return 1;
  return 1-ease((t-entry.end)/(finish-entry.end));
}

function pressEnvelope(entry,t){
  if(t<entry.start||t>entry.end+.12)return 0;
  if(t<=entry.end)return ease((t-entry.start)/.055);
  return 1-ease((t-entry.end)/.12);
}

const SUPPORT_TRIPOD=Object.freeze({LM:Math.PI,LH:0,RM:0,RH:Math.PI});

function supportGait(leg,t,rest,{speed=0,direction=0}={}){
  const phase=SUPPORT_TRIPOD[leg];
  if(phase===undefined||speed<.015||!direction)return rest;
  // Middle/hind support legs alternate in two diagonal pairs.  The target
  // still follows the travelling body rest point, but visibly swings against
  // that motion and lifts off the floor instead of sliding with the thorax.
  // This is a cinematic locomotion cue, not reconstructed fly biomechanics.
  const amount=clamp01(speed/.85),angle=t*(5.2+amount*3.4)+phase;
  const swing=Math.max(0,Math.sin(angle)),stride=Math.cos(angle)*.075*amount*direction;
  return add(rest,[0,stride,.085*swing*amount]);
}

function footWorld(entries,t,rest,activity,phase,leg,motion){
  const active=entries.find(entry=>t>=entry.start&&t<=entry.end);
  if(active){
    const pressure=pressEnvelope(active,t);
    return {target:add(active.world,[0,0,-KEY_PRESS*pressure]),pressure,event:active};
  }
  const previous=[...entries].reverse().find(entry=>t>entry.end),next=entries.find(entry=>t<entry.start);
  if(previous&&next&&t<next.start&&next.start-previous.end<=.80){
    const u=clamp01((t-previous.end)/(next.start-previous.end)),target=lerp(add(previous.world,[0,0,-KEY_PRESS]),next.world,ease(u));
    target[2]+=.13*Math.sin(Math.PI*u)**2;
    const pressure=pressEnvelope(previous,t);
    return {target,pressure,event:pressure>0?previous:next};
  }
  if(next&&t>=next.start-.34){
    const u=ease((t-(next.start-.34))/.34),target=lerp(rest,next.world,u);
    target[2]+=.12*Math.sin(Math.PI*u)**2;
    return {target,pressure:0,event:next};
  }
  if(previous&&t<previous.end+.50){
    const u=ease((t-previous.end)/.50),hover=add(previous.world,[0,0,.10]);
    const target=u<.45?lerp(add(previous.world,[0,0,-KEY_PRESS]),hover,ease(u/.45)):lerp(hover,rest,ease((u-.45)/.55));
    return {target,pressure:pressEnvelope(previous,t),event:previous};
  }
  // When a leg is not playing, its own motor channel creates a restrained
  // support-foot flex. This lets middle and hind outputs remain visible without
  // pretending that every neural fluctuation is a literal step.
  const walked=supportGait(leg,t,rest,motion);
  const pulse=Math.max(0,Math.sin(t*(3.0+phase*.17)+phase))*activity*activity;
  return {target:add(walked,[0,0,.020*pulse]),pressure:0,event:null};
}

function frameAt(t,timeline){
  const index=Math.max(0,Math.min(timeline.frames.length-1,Math.round(t*1000/timeline.frameMs)));
  return {index,frame:timeline.frames[index]};
}

const takeName=selectedTake(process.argv[2]);
const take=readComposition(TAKES,takeName),tempo=take.tempo;
// The synth has 25 white keys.  In scored mode the low bass belongs to
// Ableton/the backing track; the visible performer plays melody and harmony.
// This keeps the on-screen keyboard compact and makes multi-leg chords legible.
const notes=take.style==='scored'
  ?take.notes.filter(note=>note.source!=='bass'&&note.source!=='melody-echo'&&note.pitch<=83)
  :take.notes;
const keyboard=physicalKeyboard(notes),plan=planBody(notes,tempo,keyboard),assignment=assignLegs(notes,tempo,keyboard,plan);
const events=notes.flatMap((note,index)=>{
  const leg=assignment.legs[index]?.leg,key=keyboard.byPitch.get(note.pitch),object=keyboard.objects.get(note.pitch);
  if(!leg||!key||!object)return [];
  return [{leg,pitch:note.pitch,key:object,start:noteStartSeconds(note,tempo),end:noteEndSeconds(note,tempo),world:[KEY_X,key.y,key.zTop],winner:note.winner??null,source:note.source??null}];
});
const byLeg=Object.fromEntries(LEGS.map(leg=>[leg,events.filter(entry=>entry.leg===leg)]));
const {model,vertices}=loadVendoredModel(ROOT),neutral=neutralPoseRad(model),driver=createLegDriver(model,vertices,{...LEG_MOTION,maxCalls:6});
const restWorld=Object.fromEntries(LEGS.map(leg=>[leg,driver.restBody[leg].map((value,index)=>BASE[index]+SCALE*value)]));
const duration=take.durationSeconds??take.lengthBeats*60/tempo,frames=[];let maximumIkError=0,worst=null;

for(let number=1;number<=Math.round(duration*FPS)+1;number++){
  const t=(number-1)/FPS,{index:neuralFrameIndex,frame:neural}=frameAt(t,take.timeline);
  const energy=neural.normalized.energy,lr=neural.normalized.lr,hindFront=neural.normalized.hindFront,burst=neural.normalized.burst;
  let side=0,totalInfluence=0;
  for(const entry of events){const amount=influence(entry,t);side+=Math.sign(entry.world[1])*amount;totalInfluence+=amount;}
  if(totalInfluence)side=side/totalInfluence*Math.min(1,totalInfluence);
  const engagement=Math.min(1,totalInfluence),contact=events.reduce((sum,entry)=>sum+pressEnvelope(entry,t),0),bodyY=evalBody(plan,t);
  const sampleStep=1/FPS,bodyBefore=evalBody(plan,Math.max(0,t-sampleStep)),bodyAfter=evalBody(plan,Math.min(duration,t+sampleStep));
  const bodyVelocity=(bodyAfter-bodyBefore)/(2*sampleStep),motion={speed:Math.abs(bodyVelocity),direction:Math.sign(bodyVelocity)};
  const location=[
    BASE[0]+.015*engagement+.007*(energy-.5),
    BASE[1]+SCALE*bodyY,
    BASE[2]+.006*Math.sin(t*(1.2+energy*.5))-.006*Math.min(1,contact),
  ];
  const euler=[rad((.5-lr)*2.0-1.0*side),rad(.45+1.0*engagement+(hindFront-.5)*1.2),rad((burst-.5)*.7)];
  const targets={},keyPress={};
  for(let legIndex=0;legIndex<LEGS.length;legIndex++){
    const leg=LEGS[legIndex],travellingRest=add(restWorld[leg],[0,SCALE*bodyY,0]);
    const step=footWorld(byLeg[leg],t,travellingRest,neural.activity[legIndex]??0,legIndex+1,leg,motion);
    targets[leg]=worldToBody(step.target,location,euler);
    if(step.pressure>0&&step.event)keyPress[step.event.key]=Math.max(keyPress[step.event.key]??0,step.pressure);
  }
  const solved=driver.solve(targets);
  if(solved.maxError>maximumIkError){maximumIkError=solved.maxError;worst={time:t,errors:solved.errors,bodyY,location,euler};}
  const pose={...driver.pose},onset=events.reduce((sum,entry)=>sum+Math.exp(-(((t-entry.start)/.09)**2)),0);
  const gaze=Math.tanh(Math.sin(t*.73)*3.2);
  pose['c_thorax-c_head-pitch']+=rad(-2.4-1.7*engagement-1.0*Math.min(1,onset)+(energy-.5)*2.0+.55*Math.sin(t*1.13));
  pose['c_thorax-c_head-roll']+=rad((lr-.5)*3.8+.8*Math.sin(t*.67));
  pose['c_thorax-c_head-yaw']+=rad((lr-.5)*5.2+2.2*gaze+1.2*Math.sin(t*1.61));
  pose['c_head-l_pedicel-pitch']+=rad(2.4*Math.sin(t*2.1)+burst*2.2);
  pose['c_head-r_pedicel-pitch']+=rad(2.2*Math.sin(t*1.8+.8)-burst*1.8);
  pose['l_funiculus-l_arista-yaw']+=rad(3.0*Math.sin(t*2.6+.2));
  pose['r_funiculus-r_arista-yaw']-=rad(2.8*Math.sin(t*2.3+.7));
  pose['c_thorax-c_abdomen12-pitch']+=rad(.65*Math.sin(t*(1.1+energy*.45))+(hindFront-.5)*1.5);
  pose['c_abdomen12-c_abdomen3-pitch']+=rad(.40*Math.sin(t*1.25+.4));
  const wing=burst*burst*Math.sin(t*(7+burst*7));
  pose['c_thorax-l_wing-roll']+=rad(3.8*wing);pose['c_thorax-r_wing-roll']-=rad(3.5*wing);
  const changed={};for(const [name,value] of Object.entries(pose))if(Math.abs(value-neutral[name])>1e-8)changed[name]=value;
  frames.push({frame:number,time:t,neuralFrameIndex,activity:neural.activity,features:neural.normalized,master:{location,euler},pose:changed,keyPress});
}

fs.mkdirSync(path.dirname(OUTPUT),{recursive:true});
fs.writeFileSync(OUTPUT,JSON.stringify({
  schema:2,fps:FPS,duration,sourceTake:`takes/${takeName}`,condition:take.condition,style:take.style,seed:take.seed,tempo,
  timelineFrameMs:take.timeline.frameMs,frames,events,assignment:assignment.stats,
  method:'Saved Neural Free Run notes and six motor-channel activity drive a human-authored cinematic movement mapping. Non-playing middle and hind legs add an alternating support gait while the body travels; scored takes visualize harmony and melody while Ableton retains the bass. This is synchronized visualization, not reconstructed biological motion.',
  maximumIkError,worst,
},null,2));
console.log(JSON.stringify({output:OUTPUT,sourceTake:takeName,frames:frames.length,events:events.length,assignment:assignment.stats,maximumIkError,worst},null,2));
