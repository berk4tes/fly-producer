import fs from 'node:fs';
import crypto from 'node:crypto';
import { FlyBrain, VOICES } from '../vendor/fly-lab/src/brain.js';
import { validateLocomotorCircuit } from '../vendor/fly-lab/src/vendor/desktop-fly/locomotor.js';

const bytes=fs.readFileSync(new URL('../vendor/fly-lab/data/locomotor_circuit.json',import.meta.url));
export const circuit=JSON.parse(bytes);
if(!validateLocomotorCircuit(circuit))throw new Error('Circuit validation failed');
if(circuit.rawSynapseCounts.length!==circuit.edges.length)throw new Error('Contact count alignment failed');
export const modelInfo=Object.freeze({
  neurons:circuit.neurons.length,edges:circuit.edges.length,
  contacts:circuit.rawSynapseCounts.reduce((a,b)=>a+b,0),
  located:circuit.neurons.filter(n=>Array.isArray(n.annotations?.somaLocation)&&n.annotations.somaLocation.length===3).length,
  sha256:crypto.createHash('sha256').update(bytes).digest('hex'),
  voices:VOICES,scope:'Measured MaleCNS motor subset · simulated activity',
  sourceCommit:'631ada7f1e074581ac986e91c7e68ad7074fedb1'
});
export const geometry=circuit.neurons.flatMap((n,index)=>Array.isArray(n.annotations?.somaLocation)?[{index,id:n.id,position:n.annotations.somaLocation,role:n.role}]:[]);
export function createBrain(seed=1337){return new FlyBrain({seed});}
