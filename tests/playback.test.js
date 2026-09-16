import test from 'node:test';
import assert from 'node:assert/strict';
import {ClipTimelineClock,notesMatch} from '../src/playback.js';
import {quantile} from '../src/statistics.js';

test('clip clock waits for quantized launch, follows Live position and stops on external stop',()=>{
  const clock=new ClipTimelineClock({tempo:120,frameMs:50,frameCount:480,lengthBeats:48});
  for(let i=0;i<200;i++)assert.equal(clock.update({playing:false,triggered:true}).phase,'waiting');
  assert.equal(clock.update({playing:true,position:.2}).index,2);
  assert.equal(clock.update({playing:true,position:12}).index,120);
  // No advancement without a new Live position, however much wall time has passed.
  assert.equal(clock.update({playing:true,position:12}).index,120);
  assert.equal(clock.update({playing:false}).phase,'stopped');
});
test('clip clock ends at its length or a loop/seek backwards instead of silently replaying',()=>{
  const spec={tempo:120,frameMs:50,frameCount:480,lengthBeats:48};
  const a=new ClipTimelineClock(spec);a.update({playing:true,position:47.9});
  assert.equal(a.update({playing:true,position:48}).phase,'ended');
  const b=new ClipTimelineClock(spec);b.update({playing:true,position:20});
  assert.equal(b.update({playing:true,position:0}).phase,'ended');
});
test('clip validation detects edited notes even if count and name stay the same',()=>{
  const notes=[{pitch:60,start:0,duration:.3,velocity:80,mute:0},{pitch:64,start:1,duration:.4,velocity:81,mute:0}];
  const reply=[0,1,64,1,.40000001,81,0,60,0,.30000001,80,0];
  assert.ok(notesMatch(notes,reply));reply[2]=65;assert.equal(notesMatch(notes,reply),false);
  assert.equal(notesMatch(notes,reply.slice(0,-5)),false);
});
test('quantiles preserve single values, integer ranks and interpolate between ranks',()=>{
  assert.equal(quantile([.7],.5),.7);
  assert.equal(quantile([.1,.4,.9],.5),.4);
  assert.equal(quantile([1,2,3,4,5],.25),2);
  assert.equal(quantile([1,3],.25),1.5);
  assert.equal(quantile([3,1],1),3);
  assert.equal(quantile([],.5),null);
});
