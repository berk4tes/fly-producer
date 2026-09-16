import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {readComposition,listCompositions} from '../src/composition-store.js';
import {generateNeuralComposition,renderTimeline} from '../src/composition.js';

test('saved composition survives a fresh load with identical notes and activity; corrupt/traversal paths fail',()=>{
  const directory=fs.mkdtempSync(path.join(os.tmpdir(),'fly-composition-store-'));
  try{
    const original=generateNeuralComposition({condition:'fixed'}),file='neural-composition-1789380437962.json';
    fs.writeFileSync(path.join(directory,file),JSON.stringify(original));
    const restored=readComposition(directory,file);
    assert.deepEqual(restored.notes,original.notes);assert.deepEqual(restored.timeline,original.timeline);
    assert.equal(listCompositions(directory).length,1);
    assert.throws(()=>readComposition(directory,'../config/local.json'));
    original.timeline.frames.pop();fs.writeFileSync(path.join(directory,file),JSON.stringify(original));
    assert.throws(()=>readComposition(directory,file),/length/);assert.deepEqual(listCompositions(directory),[]);
  }finally{fs.rmSync(directory,{recursive:true,force:true});}
});
test('invalid stimuli and render lengths fail before running the model',()=>{
  for(const options of [{drive:NaN},{drive:2},{turn:Infinity},{preRollMs:-50},{preRollMs:Infinity},{durationMs:0}])assert.throws(()=>renderTimeline(options),RangeError);
  assert.throws(()=>generateNeuralComposition({targetSeconds:NaN}),RangeError);
});
test('legacy raw takes cannot report scored harmony metadata',()=>{
  const directory=fs.mkdtempSync(path.join(os.tmpdir(),'fly-raw-store-'));
  try{
    const original=generateNeuralComposition({condition:'circuit',style:'raw'}),file='neural-composition-1789380437999.json';
    original.chordEvents=[{startBeat:0,endBeat:4,degree:1,inversion:0}];
    original.statistics={...original.statistics,chordCount:1,chordLengths:[4],distinctChordLengths:1,degrees:[1],distinctDegrees:1};
    fs.writeFileSync(path.join(directory,file),JSON.stringify(original));
    const restored=readComposition(directory,file);
    assert.deepEqual(restored.chordEvents,[]);
    assert.deepEqual(restored.statistics.chordLengths,[]);
    assert.deepEqual(restored.statistics.degrees,[]);
    assert.equal(restored.statistics.chordCount,0);
    assert.equal(restored.statistics.distinctChordLengths,0);
    assert.equal(restored.statistics.distinctDegrees,0);
  }finally{fs.rmSync(directory,{recursive:true,force:true});}
});
