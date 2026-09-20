import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {performance} from 'node:perf_hooks';
import {LEG_MOTION,legChainDofs,createClamp,tipOffset,buildLegSchedule,legTargetAt,createLegDriver,createChainKinematics,solveChain} from '../ui/legmotion.js';
import {segmentTransforms} from '../ui/vendor/neuromechfly/fk.js';
import {ikSolve} from '../ui/vendor/neuromechfly/ik.js';
import {createKeyboard3d,KEY} from '../ui/keyboard3d.js';
import {planBody,evalBody,assignLegs,LEGS} from '../ui/assignment.js';
import {activeNotesAt} from '../ui/performance.js';
import {loadVendoredModel,tipOffset as reachTipOffset} from '../src/reach.js';
import {neutralPoseRad} from '../ui/vendor/neuromechfly/fk.js';
import {generateNeuralComposition} from '../src/composition.js';

const root=fileURLToPath(new URL('../',import.meta.url));
const {model,vertices}=loadVendoredModel(root);
const rest=[1,1,.4];
const restAt=()=>rest;
const entry=(start,end,x=-.6,y=0,top=0,pitch=60)=>({pitch,start,end,x,y,top});
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);

test('each leg moves its six proximal joints inside limits no wider than ±band around neutral',()=>{
  const clamp=createClamp(model),neutral=neutralPoseRad(model);
  for(const leg of LEGS){
    const dofs=legChainDofs(model,leg);
    assert.equal(dofs.length,6,leg);
    for(const name of dofs){
      const [low,high]=clamp(name);
      // Several model limits end exactly at the neutral angle (e.g. lm coxa yaw 113° with limit -50…113), so inclusive.
      assert.ok(low<=neutral[name]+1e-12&&neutral[name]<=high+1e-12&&low<high,`${name} neutral inside its range`);
      assert.ok(high-low<=2*LEG_MOTION.band*Math.PI/180+1e-9,`${name} range wider than the band`);
    }
    assert.deepEqual(tipOffset(vertices[`${leg}_tarsus5`]),reachTipOffset(vertices[`${leg}_tarsus5`]));
  }
});

test('single-leg kinematics and solver reproduce the vendored EPFL forward kinematics and ikSolve exactly',()=>{
  const neutral=neutralPoseRad(model),clamp=createClamp(model);
  let seed=12345;const random=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648;};
  for(const leg of LEGS){
    const segment=`${leg}_tarsus5`,chain=createChainKinematics(model,segment),dofs=legChainDofs(model,leg),tip=tipOffset(vertices[segment]);
    for(let trial=0;trial<25;trial++){
      const pose={...neutral};for(const name of model.dofs.map(dof=>dof.name))if(name.includes(`${leg}_`))pose[name]+=(random()-.5)*.8;
      const full=segmentTransforms(model,pose)[segment],fast=chain(pose);
      assert.ok(full.every((value,i)=>Math.abs(value-fast[i])<1e-12),`${leg} chain FK differs from vendored FK`);
      const target=[(random()-.5)*4,(random()-.5)*4,(random()-.5)*1.5];
      const vendored={...pose},ours={...pose};
      const movedVendored=ikSolve(model,vendored,segment,tip,target,dofs,clamp),movedOurs=solveChain(chain,ours,tip,target,dofs,clamp);
      assert.equal(movedOurs,movedVendored);
      for(const name of dofs)assert.ok(Math.abs(vendored[name]-ours[name])<1e-9,`${leg} ${name}: vendored ${vendored[name]} ours ${ours[name]}`);
    }
  }
});

test('a foot touches the surface at note start, eases the key down, then lifts at note end',()=>{
  const entries=[entry(1,1.5)];
  const pressedZ=-KEY.pressDepth;
  assert.equal(legTargetAt(entries,.5,restAt).phase,'rest');
  const approach=legTargetAt(entries,1-.001,restAt);
  assert.equal(approach.phase,'approach');assert.ok(approach.target[2]>=0,'no press before the note starts');
  assert.ok(distance(approach.target,[-.6,0,0])<.01,'the foot is at the key surface just before the start');
  const first=legTargetAt(entries,1,restAt);assert.equal(first.phase,'contact');assert.deepEqual(first.target,[-.6,0,0]);assert.equal(first.pressure,0);
  const pressing=legTargetAt(entries,1+LEG_MOTION.press/2,restAt);assert.equal(pressing.phase,'contact');assert.ok(pressing.target[2]<0&&pressing.target[2]>pressedZ);
  for(const t of [1+LEG_MOTION.press,1.2,1.5-1e-9]){const step=legTargetAt(entries,t,restAt);assert.equal(step.phase,'contact');assert.ok(distance(step.target,[-.6,0,pressedZ])<1e-12);assert.equal(step.pressure,1);}
  const lifting=legTargetAt(entries,1.5,restAt);
  assert.equal(lifting.phase,'release');assert.ok(Math.abs(lifting.target[2]-pressedZ)<1e-9,'release starts from the pressed key');
  assert.ok(legTargetAt(entries,1.5+LEG_MOTION.release/2,restAt).target[2]>pressedZ,'the foot rises after the end');
  assert.equal(legTargetAt(entries,1.5+LEG_MOTION.release+.1,restAt).phase,'hover');
  assert.equal(legTargetAt(entries,1.5+LEG_MOTION.release+LEG_MOTION.hover+LEG_MOTION.toRest+.1,restAt).phase,'rest');
  const early=legTargetAt(entries,1-LEG_MOTION.approach-.01,restAt);
  assert.equal(early.phase,'rest','approach starts no earlier than the approach window');
});

test('foot paths remain continuous through approach, contact, release and rest',()=>{
  const entries=[entry(.5,.8,-.6,.3),entry(.95,1.2,-.6,-.6),entry(2.5,2.7,1.1,.9,KEY.blackHeight,61)];
  let previous=legTargetAt(entries,0,restAt).target,worst=0;
  for(let ms=1;ms<=3500;ms++){
    const t=ms/1000,current=legTargetAt(entries,t,restAt).target,jump=distance(previous,current);
    worst=Math.max(worst,jump);
    previous=current;
  }
  assert.ok(worst<.025,`largest jump between 1 ms samples was ${worst} mm`);
});

function simulate(style,fps=60){
  const take=generateNeuralComposition({seed:1337,drive:.7,style}),notes=take.notes,tempo=take.tempo;
  const keyboard=createKeyboard3d(notes),plan=planBody(notes,tempo,keyboard),assignment=assignLegs(notes,tempo,keyboard,plan);
  const schedule=buildLegSchedule(notes,tempo,keyboard,assignment),driver=createLegDriver(model,vertices);
  const bodyZ=LEG_MOTION.bodyZ,dt=1/fps,end=take.durationSeconds;
  const contactErrors=[],landingErrors=[],earlyPresses=[];let solveMs=0,frames=0,worstFrameMs=0;
  const pending=Object.fromEntries(LEGS.map(leg=>[leg,0]));
  for(let t=0;t<=end;t+=dt){
    const bodyY=evalBody(plan,t),targets={},phases={};
    for(const leg of LEGS){
      const restFoot=driver.restBody[leg];
      const step=legTargetAt(schedule[leg],t,time=>[restFoot[0],restFoot[1]+evalBody(plan,time),restFoot[2]+bodyZ]);
      phases[leg]=step;targets[leg]=[step.target[0],step.target[1]-bodyY,step.target[2]-bodyZ];
    }
    const started=performance.now(),solved=driver.solve(targets),spent=performance.now()-started;
    solveMs+=spent;worstFrameMs=Math.max(worstFrameMs,spent);frames++;
    const active=new Set(activeNotesAt(notes,t,tempo).map(note=>note.pitch));
    for(const leg of LEGS){
      const step=phases[leg],foot=driver.footPosition(leg),world=[foot[0],foot[1]+bodyY,foot[2]+bodyZ];
      if(step.phase==='contact'){
        contactErrors.push(solved.errors[leg]);
        const entries=schedule[leg];
        while(pending[leg]<entries.length&&entries[pending[leg]].start<=t){landingErrors.push(solved.errors[leg]);pending[leg]++;}
        assert.ok(active.has(step.pitch),`${leg} presses ${step.pitch} at ${t.toFixed(3)} s while that note is not sounding`);
      }else if(step.phase==='approach'){
        const key=keyboard.byPitch.get(step.pitch);
        if(world[2]<key.zTop-KEY.pressDepth/2&&Math.abs(world[1]-key.y)<key.width/2)earlyPresses.push({leg,t,pitch:step.pitch});
      }
    }
  }
  contactErrors.sort((a,b)=>a-b);landingErrors.sort((a,b)=>a-b);
  const quantile=(values,q)=>values.length?values[Math.min(values.length-1,Math.floor(q*values.length))]:0;
  return {assigned:assignment.stats.assigned,notes:notes.length,contactFrames:contactErrors.length,contactP50:quantile(contactErrors,.5),contactP95:quantile(contactErrors,.95),contactMax:contactErrors.at(-1)??0,
    landings:landingErrors.length,landingP95:quantile(landingErrors,.95),landingMax:landingErrors.at(-1)??0,earlyPresses,msPerFrame:solveMs/frames,worstFrameMs};
}

test('a full Raw take at 60 fps: every foot lands on its key at the note start and never presses early',t=>{
  const result=simulate('raw');
  t.diagnostic(`raw: ${result.assigned}/${result.notes} notes, ${result.landings} landings, landing error p95 ${result.landingP95.toFixed(3)} mm max ${result.landingMax.toFixed(3)} mm, contact error p50 ${result.contactP50.toFixed(3)} p95 ${result.contactP95.toFixed(3)} max ${result.contactMax.toFixed(3)} mm, IK ${result.msPerFrame.toFixed(2)} ms/frame (worst ${result.worstFrameMs.toFixed(1)} ms)`);
  assert.equal(result.landings,result.assigned,'every assigned note gets a landing frame');
  assert.ok(result.landingP95<.05,`landing p95 ${result.landingP95} mm`);
  assert.ok(result.contactP95<.03,`contact p95 ${result.contactP95} mm`);
  assert.deepEqual(result.earlyPresses,[]);
});

test('a full Scored take at 60 fps: chords land and hold on distinct keys (reported)',t=>{
  const result=simulate('scored');
  t.diagnostic(`scored: ${result.assigned}/${result.notes} notes, ${result.landings} landings, landing error p95 ${result.landingP95.toFixed(3)} mm max ${result.landingMax.toFixed(3)} mm, contact error p50 ${result.contactP50.toFixed(3)} p95 ${result.contactP95.toFixed(3)} max ${result.contactMax.toFixed(3)} mm, IK ${result.msPerFrame.toFixed(2)} ms/frame (worst ${result.worstFrameMs.toFixed(1)} ms)`);
  assert.equal(result.landings,result.assigned);
  assert.ok(result.contactP95<.05,`contact p95 ${result.contactP95} mm`);
  assert.deepEqual(result.earlyPresses,[]);
});
