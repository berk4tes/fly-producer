import test from 'node:test';
import assert from 'node:assert/strict';
import {createKeyboard3d,KEY} from '../ui/keyboard3d.js';
import {createKeyboardLayout,isBlackKey} from '../ui/performance.js';

const notes=[{pitch:61},{pitch:72},{pitch:83}];

test('every pitch of the shared 2D layout gets exactly one 3D key with the right colour and size',()=>{
  const keyboard=createKeyboard3d(notes),layout=createKeyboardLayout(notes);
  assert.equal(keyboard.keys.length,layout.keys.length);
  assert.deepEqual([...keyboard.byPitch.keys()].sort((a,b)=>a-b),layout.keys.map(key=>key.pitch));
  assert.equal(keyboard.first,layout.first);assert.equal(keyboard.last,layout.last);
  for(const key of keyboard.keys){
    assert.equal(key.black,isBlackKey(key.pitch),key.pitch);
    assert.equal(key.width,key.black?KEY.blackWidth:KEY.whiteWidth);
    assert.equal(key.zTop,key.black?KEY.blackHeight:0);
    assert.ok(key.xMin<key.xMax&&key.xMax===KEY.xMax);
    assert.ok(key.contact[0]>key.xMin&&key.contact[0]<key.xMax,`${key.pitch} contact x inside the key`);
    assert.equal(key.contact[1],key.y);assert.equal(key.contact[2],key.zTop);
  }
  assert.ok(Math.abs(keyboard.width-layout.whiteCount*KEY.whiteWidth)<1e-9);
});

test('keys run across the body: low pitches toward +y, centred on the fly, black keys between their whites',()=>{
  const keyboard=createKeyboard3d(notes),byPitch=keyboard.byPitch;
  const ordered=keyboard.keys.slice().sort((a,b)=>a.pitch-b.pitch);
  for(let i=1;i<ordered.length;i++)assert.ok(ordered[i].y<ordered[i-1].y,`pitch ${ordered[i].pitch} must sit at smaller y than ${ordered[i-1].pitch}`);
  const whites=ordered.filter(key=>!key.black);
  assert.ok(Math.abs(whites[0].y+whites[whites.length-1].y)<1e-9,'white keys are centred on y = 0');
  assert.ok(Math.abs(whites[0].y-whites[1].y-KEY.whiteWidth)<1e-9,'white pitch is one key width');
  const sharp=byPitch.get(61),c=byPitch.get(60),d=byPitch.get(62);
  assert.ok(sharp.y<c.y&&sharp.y>d.y,'C# sits between C and D');
  assert.ok(Math.abs(sharp.y-(c.y+d.y)/2)<1e-9,'a black key sits on the seam of its two whites');
  assert.ok(byPitch.get(60).contact[0]<KEY.blackXMin,'a white key is pressed behind the black keys');
  assert.ok(byPitch.get(61).contact[0]>KEY.blackXMin,'a black key is pressed on the black key');
});

test('a scored-range keyboard is wider than the six feet can cover, which is why the body must slide',()=>{
  const keyboard=createKeyboard3d([{pitch:36},{pitch:91}]);
  assert.equal(keyboard.first,36);assert.equal(keyboard.last,95);
  assert.equal(keyboard.keys.length,60);assert.equal(keyboard.whiteCount,35);
  assert.ok(keyboard.width>4.47,`${keyboard.width} mm wide`);
  assert.ok(Math.abs(keyboard.width-10.5)<1e-9);
});
