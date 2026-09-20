import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {generateNeuralComposition,detectOnsets,createOUProcess,signalStatistics,measureControlStatistics,createRandomControls,quantiseWithHysteresis,shapeFeature,Hysteresis,decodeNodes,STYLES,FRAME_MS,DARK_NEURAL_PROFILE,buildDarkChordEvents} from '../src/composition.js';
import {shuffleCircuit,circuit,createBrain,CONDITIONS} from '../src/model.js';
import {FEATURE_NAMES} from '../src/readout.js';

const mean=values=>values.reduce((sum,value)=>sum+value,0)/values.length;
test('Dark Neural is an eight-bar, four-voice state machine driven by measured features, never a hash',()=>{
  const source=fs.readFileSync(new URL('../src/composition.js',import.meta.url),'utf8');
  assert.ok(!/neuralCode/.test(source));
  assert.equal(DARK_NEURAL_PROFILE.recommendedTempo,104);
  assert.equal(DARK_NEURAL_PROFILE.physicalVoices,4);
  const allowed={dm:new Set(['bb','gm','eb']),bb:new Set(['gm','dm']),gm:new Set(['bb','as','dm']),eb:new Set(['gm','as']),as:new Set(['dm'])};
  for(const seed of [1337,2,3,11,42]){
    const composition=generateNeuralComposition({seed,drive:.7});
    assert.equal(composition.profile,'dark-neural-v1');
    assert.equal(composition.bars,8);assert.equal(composition.lengthBeats,32);
    assert.ok(Math.abs(composition.durationSeconds-32*60/104)<1e-9);
    assert.deepEqual(composition.chordEvents.map(event=>event.phase),['anchor','explore','tension','release','home']);
    assert.equal(composition.chordEvents[0].id,'dm');assert.equal(composition.chordEvents.at(-1).id,'dm');
    assert.ok(composition.chordEvents.every(event=>event.voicing.length===4&&event.tension>=0&&event.tension<=1));
    for(let index=1;index<composition.chordEvents.length-1;index++)assert.ok(allowed[composition.chordEvents[index-1].id].has(composition.chordEvents[index].id),`${composition.chordEvents[index-1].id} -> ${composition.chordEvents[index].id}`);
    for(const event of composition.chordEvents.filter(event=>!event.silent)){
      const chord=composition.notes.filter(note=>note.source==='chord'&&note.start===event.startBeat);
      assert.equal(chord.length,4);assert.ok(chord.every(note=>note.physical&&note.visible));
    }
  }
});

test('the hidden fifth voice appears only when both fixed neural thresholds are crossed',()=>{
  const frameBeats=Array.from({length:321},(_,index)=>index/10),energySignal=frameBeats.map(()=>.8),silent=frameBeats.map(()=>false);
  const events=buildDarkChordEvents({frameBeats,tensionSignal:frameBeats.map(()=>.9),energySignal,burstSignal:frameBeats.map(()=>.8),lengthBeats:32,numerator:4,silent});
  assert.ok(events.every(event=>event.fifthVoice));
  const quiet=buildDarkChordEvents({frameBeats,tensionSignal:frameBeats.map(()=>.9),energySignal,burstSignal:frameBeats.map(()=>.2),lengthBeats:32,numerator:4,silent});
  assert.ok(quiet.every(event=>!event.fifthVoice));
});

test('the melodic line moves mostly by step instead of jumping',()=>{
  for(const seed of [1337,2,3,11,42]){
    const {statistics}=generateNeuralComposition({seed,drive:.7});
    assert.ok(statistics.stepwiseShare>.6,`seed ${seed}: ${statistics.stepwiseShare}`);
    assert.ok(statistics.meanStep<4,`seed ${seed}: mean step ${statistics.meanStep}`);
  }
});

test('steering moves the melodic line, which the adaptive readout alone would erase',()=>{
  const height=turn=>{const notes=generateNeuralComposition({seed:1337,drive:.7,turn}).notes.filter(note=>note.source==='melody');return mean(notes.map(note=>note.pitch));};
  const left=height(-1),centre=height(0),right=height(1);
  assert.ok(Math.max(left,centre,right)-Math.min(left,centre,right)>2,`left ${left} centre ${centre} right ${right}`);
});

test('raw style drops the scale, the grid, the chords and the bass',()=>{
  assert.deepEqual(STYLES,['scored','raw']);
  for(const seed of [1337,2]){
    const raw=generateNeuralComposition({seed,drive:.7,style:'raw'});
    const scored=generateNeuralComposition({seed,drive:.7,style:'scored'});
    assert.equal(raw.style,'raw');assert.equal(raw.key,'none (chromatic)');
    assert.deepEqual([...new Set(raw.notes.map(note=>note.source))],['melody']);
    assert.ok(new Set(raw.notes.map(note=>note.pitch%12)).size>7,'raw pitch should leave the seven-note scale');
    assert.ok(raw.notes.some(note=>Math.abs(note.start/.25-Math.round(note.start/.25))>1e-9),'raw notes should sit off the grid');
    assert.ok(new Set(scored.notes.filter(note=>note.physical!==false).map(note=>note.pitch%12)).size<=8,'D natural minor plus the add9 colour');
    assert.ok(scored.notes.every(note=>Math.abs(note.start/.5-Math.round(note.start/.5))<1e-9));
    assert.ok(scored.notes.some(note=>note.source==='chord')&&scored.notes.some(note=>note.source==='bass'));
    assert.ok(scored.notes.filter(note=>note.source==='bass'||note.source==='tension').every(note=>note.physical===false&&note.visible===false));
  }
  assert.throws(()=>generateNeuralComposition({style:'free'}),RangeError);
});

test('onset detector fires 1–8 times per bar at drive 0.7 and stays silent at drive 0',()=>{
  for(const seed of [1337,2,3,11]){
    const composition=generateNeuralComposition({seed,drive:.7});
    for(const bar of composition.barsTrace)assert.ok(bar.onsets>=1&&bar.onsets<=8,`seed ${seed} bar ${bar.bar}: ${bar.onsets} onsets`);
    const melody=composition.notes.filter(note=>note.source==='melody');
    assert.ok(melody.length>0);assert.ok(melody.every(note=>note.velocity>=64&&note.velocity<=120));
  }
  for(const style of STYLES)assert.equal(generateNeuralComposition({drive:0,style}).notes.length,0);
  assert.deepEqual(detectOnsets(Array(500).fill(119)),[]);
});

test('zero-phase shaping smooths without delaying the signal',()=>{
  const step=[...Array(40).fill(0),...Array(40).fill(1)];
  const shaped=shapeFeature(step,{tauMs:200}),causal=shapeFeature(step,{tauMs:200,zeroPhase:false});
  const crossing=series=>series.findIndex(value=>value>=.5);
  assert.ok(Math.abs(crossing(shaped)-40)<=1,`zero-phase crossing at ${crossing(shaped)}`);
  assert.ok(crossing(causal)>crossing(shaped),'a one-way filter must lag');
  assert.ok(shaped.every(value=>value>=0&&value<=1));
  assert.deepEqual(shapeFeature([]),[]);
});

test('Ornstein–Uhlenbeck controls reproduce the requested mean, sd and correlation time',()=>{
  const target={mean:.42,sd:.12,tau:.3},dt=.05,samples=[];
  const process=createOUProcess({seed:5,...target});
  for(let i=0;i<40000;i++)samples.push(process.step(dt));
  const measured=signalStatistics(samples,dt);
  assert.ok(Math.abs(measured.mean-target.mean)<.015,`mean ${measured.mean}`);
  assert.ok(Math.abs(measured.sd-target.sd)/target.sd<.1,`sd ${measured.sd}`);
  assert.ok(Math.abs(measured.tau-target.tau)/target.tau<.25,`tau ${measured.tau}`);
  const again=createOUProcess({seed:5,...target});assert.equal(again.step(dt),samples[0]);
  const statistics=measureControlStatistics({drive:.7});
  const controls=createRandomControls({seed:1337,statistics});
  const trace=[];for(let i=0;i<4000;i++)trace.push({...controls.step(dt)});
  for(const name of ['energy','lr','hindFront']){
    const values=trace.map(row=>row[name]);assert.ok(values.every(value=>value>=0&&value<=1));
    assert.ok(Math.abs(mean(values)-statistics.features[name].mean)<.06,`${name} mean drift`);
  }
});

test('shuffled control keeps neurons and out-degree but changes the music',()=>{
  const shuffled=shuffleCircuit(1337);
  assert.equal(shuffled.edges.length,circuit.edges.length);assert.equal(shuffled.neurons,circuit.neurons);
  const outDegree=edges=>{const counts=new Map();for(const [pre] of edges)counts.set(pre,(counts.get(pre)??0)+1);return counts;};
  assert.deepEqual(outDegree(shuffled.edges),outDegree(circuit.edges));
  assert.ok(shuffled.edges.some((edge,i)=>edge[1]!==circuit.edges[i][1]));
  assert.deepEqual(shuffled.edges.map(edge=>edge[2]),circuit.edges.map(edge=>edge[2]));
  assert.deepEqual(createBrain(1337,'shuffled').snapshot().activity,createBrain(1337,'shuffled').snapshot().activity);
  const measured=generateNeuralComposition({seed:1337,condition:'circuit'}),permuted=generateNeuralComposition({seed:1337,condition:'shuffled'});
  assert.equal(permuted.condition,'shuffled');
  assert.notDeepEqual(measured.notes,permuted.notes);
  assert.notDeepEqual(measured.statistics,permuted.statistics);
  assert.notDeepEqual(measured.timeline.frames.map(frame=>frame.activity),permuted.timeline.frames.map(frame=>frame.activity));
});

test('every condition and style renders a reproducible timeline with automation and panel activity',()=>{
  assert.deepEqual(CONDITIONS,['circuit','shuffled','random','fixed']);
  for(const condition of CONDITIONS)for(const style of STYLES){
    const a=generateNeuralComposition({seed:7,condition,style}),b=generateNeuralComposition({seed:7,condition,style});
    assert.deepEqual(a,b);
    assert.equal(a.timeline.frameMs,FRAME_MS);assert.equal(a.timeline.frames.length,a.timeline.durationMs/FRAME_MS);
    for(const frame of a.timeline.frames){
      assert.equal(frame.activity.length,6);
      for(const name of FEATURE_NAMES)assert.ok(frame.normalized[name]>=0&&frame.normalized[name]<=1,`${condition} ${name}`);
      assert.equal(decodeNodes(frame.nodes,circuit.neurons.length).length,circuit.neurons.length);
    }
    assert.ok(a.notes.every(n=>Number.isInteger(n.pitch)&&n.pitch>=0&&n.pitch<=127&&n.start>=0&&n.start<a.lengthBeats&&n.duration>0&&n.velocity>=1&&n.velocity<=127));
    assert.equal(new Set(a.notes.map(note=>`${note.pitch}:${note.start.toFixed(4)}`)).size,a.notes.length,'Live must not receive duplicate pitch/start pairs');
    for(const pitch of new Set(a.notes.map(note=>note.pitch))){
      const samePitch=a.notes.filter(note=>note.pitch===pitch).sort((x,y)=>x.start-y.start);
      for(let i=1;i<samePitch.length;i++)assert.ok(samePitch[i-1].start+samePitch[i-1].duration<=samePitch[i].start+1e-9,'Live must not receive overlapping notes of the same pitch');
    }
  }
  const random=generateNeuralComposition({seed:7,condition:'random'});
  assert.ok(random.timeline.matched.features.energy.sd>0);
  assert.equal(generateNeuralComposition({seed:7,condition:'fixed'}).onsets.length,0);
  assert.throws(()=>generateNeuralComposition({condition:'live'}),RangeError);
});

test('hysteresis helpers hold their state inside the band',()=>{
  assert.equal(quantiseWithHysteresis(.5,7,null),3);
  assert.equal(quantiseWithHysteresis(.44,7,3,.05),3);
  assert.equal(quantiseWithHysteresis(.30,7,3,.05),2);
  const register=new Hysteresis();
  assert.equal(register.update(.5),1);assert.equal(register.update(.65),1);assert.equal(register.update(.85),2);
  assert.equal(register.update(.62),2);assert.equal(register.update(.55),1);assert.equal(register.update(.2),0);
});
