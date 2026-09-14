import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {generateNeuralComposition,detectOnsets,createOUProcess,signalStatistics,measureControlStatistics,createRandomControls,quantiseWithHysteresis,Hysteresis,decodeNodes,FRAME_MS} from '../src/composition.js';
import {shuffleCircuit,circuit,createBrain,CONDITIONS} from '../src/model.js';
import {FEATURE_NAMES} from '../src/readout.js';

const mean=values=>values.reduce((sum,value)=>sum+value,0)/values.length;
const correlation=(a,b)=>{const am=mean(a),bm=mean(b);const top=a.reduce((sum,x,i)=>sum+(x-am)*(b[i]-bm),0);return top/Math.sqrt(a.reduce((sum,x)=>sum+(x-am)**2,0)*b.reduce((sum,x)=>sum+(x-bm)**2,0))||0;};

test('no hash in the decision path: chord degree follows normalized hind/front balance (|r| > 0.5 over 24 s)',()=>{
  const source=fs.readFileSync(new URL('../src/composition.js',import.meta.url),'utf8');
  assert.ok(!/neuralCode/.test(source));
  for(const seed of [1337,2,3]){
    const composition=generateNeuralComposition({seed,drive:.7});
    assert.ok(composition.durationSeconds>=20&&composition.durationSeconds<=30);
    const r=correlation(composition.barsTrace.map(bar=>bar.degree),composition.barsTrace.map(bar=>bar.hindFront));
    assert.ok(Math.abs(r)>.5,`seed ${seed}: r=${r}`);
    assert.ok(composition.barsTrace.every(bar=>bar.degree>=0&&bar.degree<=6&&bar.inversion>=0&&bar.inversion<=2));
  }
});

test('onset detector fires 1–8 times per bar at drive 0.7 and stays silent at drive 0',()=>{
  for(const seed of [1337,2,3,11]){
    const composition=generateNeuralComposition({seed,drive:.7});
    for(const bar of composition.barsTrace)assert.ok(bar.onsets>=1&&bar.onsets<=8,`seed ${seed} bar ${bar.bar}: ${bar.onsets} onsets`);
    const melody=composition.notes.filter(note=>note.source==='melody');
    assert.ok(melody.length>0);assert.ok(melody.every(note=>note.velocity>=64&&note.velocity<=120));
  }
  assert.equal(generateNeuralComposition({drive:0}).notes.length,0);
  assert.deepEqual(detectOnsets(Array(500).fill(119)),[]);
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

test('every condition renders a reproducible timeline with automation and panel activity',()=>{
  assert.deepEqual(CONDITIONS,['circuit','shuffled','random','fixed']);
  for(const condition of CONDITIONS){
    const a=generateNeuralComposition({seed:7,condition}),b=generateNeuralComposition({seed:7,condition});
    assert.deepEqual(a,b);
    assert.equal(a.timeline.frameMs,FRAME_MS);assert.equal(a.timeline.frames.length,a.timeline.durationMs/FRAME_MS);
    for(const frame of a.timeline.frames){
      assert.equal(frame.activity.length,6);
      for(const name of FEATURE_NAMES)assert.ok(frame.normalized[name]>=0&&frame.normalized[name]<=1,`${condition} ${name}`);
      assert.equal(decodeNodes(frame.nodes,circuit.neurons.length).length,circuit.neurons.length);
    }
    assert.ok(a.notes.every(n=>Number.isInteger(n.pitch)&&n.pitch>=0&&n.pitch<=127&&n.start>=0&&n.start<a.lengthBeats&&n.duration>0&&n.velocity>=1&&n.velocity<=127));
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
  assert.equal(register.update(.5),1);assert.equal(register.update(.65),1);assert.equal(register.update(.75),2);assert.equal(register.update(.62),2);assert.equal(register.update(.55),1);assert.equal(register.update(.2),0);
});
