import fs from 'node:fs';
import crypto from 'node:crypto';
import { FlyBrain, VOICES } from '../vendor/fly-lab/src/brain.js';
import { LocomotorSim, validateLocomotorCircuit } from '../vendor/fly-lab/src/vendor/desktop-fly/locomotor.js';

const bytes=fs.readFileSync(new URL('../vendor/fly-lab/data/locomotor_circuit.json',import.meta.url));
export const circuit=JSON.parse(bytes);
if(!validateLocomotorCircuit(circuit))throw new Error('Circuit validation failed');
if(circuit.rawSynapseCounts.length!==circuit.edges.length)throw new Error('Contact count alignment failed');
const roles=[...new Set(circuit.neurons.map(neuron=>neuron.role))];
const roleCounts=Object.freeze(Object.fromEntries(roles.map(role=>[role,circuit.neurons.filter(neuron=>neuron.role===role).length])));
export const roleIndices=Object.freeze(Object.fromEntries(roles.map(role=>[role,Object.freeze(circuit.neurons.flatMap((neuron,index)=>neuron.role===role?[index]:[]))])));
export const modelInfo=Object.freeze({
  neurons:circuit.neurons.length,edges:circuit.edges.length,
  contacts:circuit.rawSynapseCounts.reduce((a,b)=>a+b,0),
  located:circuit.neurons.filter(n=>Array.isArray(n.annotations?.somaLocation)&&n.annotations.somaLocation.length===3).length,
  sha256:crypto.createHash('sha256').update(bytes).digest('hex'),
  voices:VOICES,roleCounts,scope:'Measured MaleCNS motor subset · simulated activity',
  sourceCommit:'631ada7f1e074581ac986e91c7e68ad7074fedb1'
});
export const geometry=circuit.neurons.flatMap((n,index)=>Array.isArray(n.annotations?.somaLocation)?[{index,id:n.id,position:n.annotations.somaLocation,role:n.role}]:[]);

// Experimental conditions. 'circuit' is the measured wiring; 'shuffled' keeps every neuron and every
// out-degree but permutes edge targets in memory; 'random' replaces the controls with matched noise;
// 'fixed' holds every control at 0.5. Only 'circuit' and 'shuffled' run the simulator on wiring.
export const CONDITIONS=Object.freeze(['circuit','shuffled','random','fixed']);

export function seededRandom(seed){
  let state=(Number(seed)>>>0)||1;
  return()=>{state+=0x6d2b79f5;let value=Math.imul(state^(state>>>15),1|state);value^=value+Math.imul(value^(value>>>7),61|value);return((value^(value>>>14))>>>0)/4294967296;};
}

// In-memory control: same neurons, same synapse counts per edge, same out-degree per neuron; only the
// target column is permuted (seeded Fisher–Yates). Nothing is written to disk and vendor data stays intact.
export function shuffleCircuit(seed=1337){
  const random=seededRandom(seed^0x5bd1e995),targets=circuit.edges.map(edge=>edge[1]);
  for(let i=targets.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[targets[i],targets[j]]=[targets[j],targets[i]];}
  const edges=circuit.edges.map((edge,i)=>[edge[0],targets[i],edge[2]]);
  if(!validateLocomotorCircuit({...circuit,edges}))throw new Error('Shuffled circuit validation failed');
  return {...circuit,edges,shuffledFrom:modelInfo.sha256,shuffleSeed:seed};
}

class ShuffledBrain extends FlyBrain{
  constructor({seed=1337}={}){super({seed});this.circuitVariant=shuffleCircuit(seed);this.sim=new LocomotorSim(this.circuitVariant);}
  reset(){const snapshot=super.reset();if(this.circuitVariant)this.sim=new LocomotorSim(this.circuitVariant);return snapshot;}
}

export function createBrain(seed=1337,condition='circuit'){
  if(!CONDITIONS.includes(condition))throw new RangeError('Unsupported condition');
  return condition==='shuffled'?new ShuffledBrain({seed}):new FlyBrain({seed});
}
