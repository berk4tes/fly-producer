import test from 'node:test';
import assert from 'node:assert/strict';
import {AdaptiveReadout,changedEnough,extractFeatures,FEATURE_NAMES} from '../src/readout.js';
import {generateNeuralComposition} from '../src/composition.js';

test('readout extracts interpretable neural features',()=>{
  const state={activity:[.4,.2,.1,.1,.2,.3],time:1,spikes:100};
  const f=extractFeatures(state).raw;
  assert.equal(f.energy,13/60);assert.ok(f.lr>0);assert.ok(f.hindFront<0);assert.equal(f.burst,0);
});

test('adaptive outputs remain bounded and deterministic',()=>{
  const run=()=>{const r=new AdaptiveReadout(),result=[];for(let i=1;i<=80;i++){const activity=Array.from({length:6},(_,j)=>.12+.08*Math.sin(i/7+j));result.push(r.update({activity,time:i*.05,spikes:i*i*5}).normalized);}return result;};
  const a=run(),b=run();assert.deepEqual(a,b);for(const row of a)for(const name of FEATURE_NAMES)assert.ok(row[name]>=0&&row[name]<=1);
  assert.equal(changedEnough(.5,.501),false);assert.equal(changedEnough(.5,.51),true);
});

test('neural composition is repeatable, bounded and exactly eight scored bars',()=>{
  const a=generateNeuralComposition(),b=generateNeuralComposition();assert.deepEqual(a,b);
  assert.equal(a.bars,8);assert.equal(a.lengthBeats,32);assert.ok(Math.abs(a.durationSeconds-32*60/104)<1e-9);assert.ok(a.notes.length>20);
  assert.ok(a.notes.every(n=>Number.isInteger(n.pitch)&&n.pitch>=0&&n.pitch<=127&&n.start>=0&&n.start<a.lengthBeats&&n.duration>0&&n.velocity>=1&&n.velocity<=127));
  assert.notDeepEqual(a.notes,generateNeuralComposition({drive:.2}).notes);
});
