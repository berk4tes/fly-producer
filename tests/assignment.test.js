import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {createKeyboard3d} from '../ui/keyboard3d.js';
import {planBody,evalBody,assignLegs,STANDING_ENVELOPE,LEGS,LEG_GAP,BODY} from '../ui/assignment.js';
import {noteStartSeconds,noteEndSeconds} from '../ui/performance.js';
import {loadVendoredModel,measureStandingReach} from '../src/reach.js';
import {generateNeuralComposition} from '../src/composition.js';

const root=fileURLToPath(new URL('../',import.meta.url));
const tempo=120;
const prepare=(notes,options)=>{const keyboard=createKeyboard3d(notes),plan=planBody(notes,tempo,keyboard,options);return {keyboard,plan,result:assignLegs(notes,tempo,keyboard,plan)};};

function checkLegSchedule(notes,result){
  const busy=Object.fromEntries(LEGS.map(leg=>[leg,[]]));
  result.legs.forEach((entry,index)=>{if(entry.leg)busy[entry.leg].push([noteStartSeconds(notes[index],tempo),noteEndSeconds(notes[index],tempo)]);});
  for(const leg of LEGS){
    const intervals=busy[leg].sort((a,b)=>a[0]-b[0]);
    for(let i=1;i<intervals.length;i++)assert.ok(intervals[i][0]>=intervals[i-1][1]+LEG_GAP-1e-9,`${leg}: notes overlap or break the ${LEG_GAP*1000} ms gap`);
  }
}

test('the standing envelope constant matches the vendored model, so reach never drifts silently',()=>{
  const standing=measureStandingReach(loadVendoredModel(root),{samples:8000,seed:11});
  for(const leg of LEGS){
    const measured=standing[leg],constant=STANDING_ENVELOPE[leg];
    assert.ok(Math.abs(measured.min[0]-constant.x[0])<.011&&Math.abs(measured.max[0]-constant.x[1])<.011,`${leg} x range drifted: ${measured.min[0]}…${measured.max[0]}`);
    assert.ok(Math.abs(measured.min[1]-constant.y[0])<.011&&Math.abs(measured.max[1]-constant.y[1])<.011,`${leg} y range drifted: ${measured.min[1]}…${measured.max[1]}`);
    assert.ok(Math.abs(measured.neutralTip[0]-constant.foot[0])<.011&&Math.abs(measured.neutralTip[1]-constant.foot[1])<.011,`${leg} neutral foot drifted`);
  }
});

test('a reachable chord gets one distinct leg per note, up to six',()=>{
  // Twelve keys around middle C are 2.1 mm wide, well inside the six feet's reach without moving.
  const range=[{pitch:60},{pitch:71}];
  for(const pitches of [[60,64],[60,64,67],[60,62,64,65],[60,62,64,65,67],[60,62,64,65,67,69]]){
    const notes=[...range.map(note=>({...note,start:8,duration:.5})),...pitches.map(pitch=>({pitch,start:1,duration:1,velocity:90}))];
    const {result}=prepare(notes);
    const chord=result.legs.slice(2);
    assert.ok(chord.every(entry=>entry.leg),`${pitches.length}-note chord: ${JSON.stringify(chord)}`);
    assert.equal(new Set(chord.map(entry=>entry.leg)).size,pitches.length,`${pitches.length}-note chord must use distinct legs`);
    checkLegSchedule(notes,result);
  }
});

test('a neural winner uses its matching physical leg when that leg is reachable and free',()=>{
  const envelope=Object.fromEntries(LEGS.map(leg=>[leg,{x:[-20,20],y:[-20,20],foot:[0,0]}]));
  const notes=[
    {pitch:60,start:1,duration:.4,velocity:90,source:'melody',winner:'RH'},
    {pitch:62,start:1,duration:.4,velocity:80,source:'melody',winner:'RH'}
  ];
  const keyboard=createKeyboard3d(notes),plan=planBody(notes,tempo,keyboard);
  const result=assignLegs(notes,tempo,keyboard,plan,{envelope});
  assert.equal(result.legs[0].leg,'rh','the first event keeps the neural channel identity');
  assert.ok(result.legs[1].leg&&result.legs[1].leg!=='rh','a busy winner falls back to another reachable leg');
});

test('a note no leg can reach is marked no-leg, never handed to a wrong leg',()=>{
  // Four octaves apart at the same instant: the body centres between them and neither is reachable.
  const notes=[{pitch:36,start:1,duration:1,velocity:80},{pitch:95,start:1,duration:1,velocity:80}];
  const {keyboard,plan,result}=prepare(notes);
  assert.ok(keyboard.width>10);
  assert.ok(Math.abs(evalBody(plan,.5))<1e-9,'body starts centred');
  assert.deepEqual(result.legs.map(entry=>entry.leg),[null,null]);
  assert.deepEqual(result.legs.map(entry=>entry.reason),['unreachable','unreachable']);
  assert.equal(result.stats.noLeg,2);
  // The same low note alone is reachable once the body has time to slide toward it.
  const alone=[{pitch:36,start:8,duration:1,velocity:80}];
  const solo=prepare(alone);
  assert.ok(solo.result.legs[0].leg,`solo note should be reachable after the body slides: ${JSON.stringify(solo.result.legs[0])}`);
});

test('a leg is never double-booked, keeps the gap, and an eight-note cluster overflows honestly',()=>{
  const fast=[];
  for(let i=0;i<40;i++)fast.push({pitch:60+(i%7)*2,start:i*.125,duration:.4,velocity:70+i%5,source:i%3?'melody':'bass'});
  const run=prepare(fast);
  checkLegSchedule(fast,run.result);
  assert.ok(run.result.legs.every(entry=>entry.leg||entry.reason==='no-free-leg'||entry.reason==='unreachable'));
  const used=new Set(run.result.legs.map(entry=>entry.leg).filter(Boolean));
  assert.ok(used.size>=4,`a fast melodic run should spread over legs, used ${[...used].join(' ')}`);
  // Eight reachable notes held at once: six get legs, two are reported as no-free-leg, never doubled up.
  const cluster=[60,61,62,63,64,65,66,67].map((pitch,i)=>({pitch,start:1,duration:4,velocity:100-i,source:'chord'}));
  const {result}=prepare([...cluster,{pitch:71,start:9,duration:.5}]);
  checkLegSchedule([...cluster,{pitch:71,start:9,duration:.5}],result);
  assert.equal(result.stats.reasons['no-free-leg'],2);
  assert.equal(new Set(result.legs.slice(0,8).map(entry=>entry.leg).filter(Boolean)).size,6);
});

test('assignment and body plan are deterministic and the body never exceeds its speed limit',()=>{
  const notes=generateNeuralComposition({seed:1337,drive:.7,style:'raw'}).notes;
  const a=prepare(notes),b=prepare(notes);
  assert.deepEqual(a.result,b.result);assert.deepEqual(a.plan,b.plan);
  for(let k=1;k<a.plan.y.length;k++)assert.ok(Math.abs(a.plan.y[k]-a.plan.y[k-1])<=BODY.maxSpeed*BODY.dt+1e-9,`step ${k} too fast`);
  for(let k=2;k<a.plan.y.length;k++){
    const previous=(a.plan.y[k-1]-a.plan.y[k-2])/BODY.dt,current=(a.plan.y[k]-a.plan.y[k-1])/BODY.dt;
    assert.ok(Math.abs(current-previous)<=BODY.maxAccel*BODY.dt+1e-8,`step ${k} accelerates too sharply`);
  }
  assert.ok(Math.abs(a.plan.minY)<=a.keyboard.width/2&&Math.abs(a.plan.maxY)<=a.keyboard.width/2,'body stays over the keyboard');
  assert.equal(evalBody(a.plan,-1),a.plan.y[0]);assert.equal(evalBody(a.plan,1e9),a.plan.y[a.plan.y.length-1]);
});

test('report: no-leg share for the seed 1337 takes (informational, never fails)',t=>{
  for(const style of ['raw','scored']){
    const composition=generateNeuralComposition({seed:1337,drive:.7,style}),notes=composition.notes;
    const {plan,result}=prepare(notes);
    checkLegSchedule(notes,result);
    const perLeg=Object.fromEntries(LEGS.map(leg=>[leg,result.legs.filter(entry=>entry.leg===leg).length]));
    t.diagnostic(`${style}: ${result.stats.assigned}/${notes.length} notes reach a leg, no-leg ${(result.stats.noLegShare*100).toFixed(1)}% ${JSON.stringify(result.stats.reasons)}, per leg ${JSON.stringify(perLeg)}, body slide ${plan.maxSlide.toFixed(2)} mm (${plan.minY.toFixed(2)}…${plan.maxY.toFixed(2)})`);
    assert.equal(result.legs.length,notes.length);
  }
});
