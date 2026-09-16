import test from 'node:test';
import assert from 'node:assert/strict';
import {activeNotesAt,upcomingNotesAt,createKeyboardLayout,isBlackKey} from '../ui/performance.js';

test('performance events press on note start and release on note end',()=>{
  const notes=[{pitch:60,start:1,duration:.5},{pitch:64,start:1.25,duration:1}];
  assert.deepEqual(activeNotesAt(notes,.499,120),[]);
  assert.deepEqual(activeNotesAt(notes,.5,120).map(n=>n.pitch),[60]);
  assert.deepEqual(activeNotesAt(notes,.625,120).map(n=>n.pitch),[60,64]);
  assert.deepEqual(activeNotesAt(notes,.75,120).map(n=>n.pitch),[64]);
  assert.deepEqual(activeNotesAt(notes,1.125,120),[]);
});

test('lookahead moves a leg before contact without declaring the key active',()=>{
  const notes=[{pitch:73,start:2,duration:.4}];
  assert.deepEqual(activeNotesAt(notes,.9,120),[]);
  assert.deepEqual(upcomingNotesAt(notes,.9,120,.11).map(n=>n.pitch),[73]);
  assert.deepEqual(upcomingNotesAt(notes,.8,120,.11),[]);
});

test('keyboard layout keeps chromatic notes on correct white and black positions',()=>{
  const layout=createKeyboardLayout([{pitch:61},{pitch:72}]);
  assert.equal(layout.first,60);assert.equal(layout.last,83);
  assert.equal(layout.whiteCount,14);assert.equal(isBlackKey(61),true);assert.equal(isBlackKey(60),false);
  const c=layout.keys.find(key=>key.pitch===60),sharp=layout.keys.find(key=>key.pitch===61),d=layout.keys.find(key=>key.pitch===62);
  assert.ok(c.x<sharp.x&&sharp.x<d.x);assert.ok(sharp.width<c.width);
});
