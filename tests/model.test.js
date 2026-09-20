import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {createBrain,modelInfo,roleIndices} from '../src/model.js';
test('every pinned engine, data and attribution file keeps its source hash',()=>{
  const provenance=JSON.parse(fs.readFileSync(new URL('../data/provenance.json',import.meta.url)));
  for(const f of provenance.files){const bytes=fs.readFileSync(new URL('../'+f.file,import.meta.url));assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),f.sha256,f.file);}
});
test('pinned measured data and raw contacts are intact',()=>{
  assert.equal(modelInfo.sha256,'8f76d94034dcf802453e3a0a8ed5342d122e57d37e2bb5ea28da66de0856f5d6');
  assert.equal(modelInfo.neurons,1045);assert.equal(modelInfo.edges,17224);assert.equal(modelInfo.contacts,708689);assert.equal(modelInfo.located,880);
  assert.deepEqual(modelInfo.roleCounts,{descending:16,premotor:622,motor:220,sensory:153,ascending:34});
  assert.equal(Object.values(roleIndices).flat().length,modelInfo.neurons);
});
test('simulation is independent of dashboard chunk size',()=>{
  const a=createBrain(1337),b=createBrain(1337);for(let i=0;i<100;i++)a.step(10);for(let i=0;i<20;i++)b.step(50);assert.deepEqual(a.snapshot(),b.snapshot());
});
test('changing descending input changes actual graph output',()=>{
  const a=createBrain(),b=createBrain();a.setStimulus({drive:0});b.setStimulus({drive:1});
  for(let i=0;i<500;i++){a.step(10);b.step(10);}
  assert.notEqual(a.snapshot().spikes,b.snapshot().spikes);assert.notDeepEqual(a.snapshot().activity,b.snapshot().activity);
  assert.ok(b.snapshot().activity.every(v=>Number.isFinite(v)&&v>=0&&v<=1));
});
