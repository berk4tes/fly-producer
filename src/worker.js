import {parentPort} from 'node:worker_threads';
import {performance} from 'node:perf_hooks';
import {createBrain} from './model.js';
let brain=createBrain(),running=false,last=performance.now(),debt=0,lastSent=0;
parentPort.on('message',m=>{
  if(m.type==='start'){running=true;last=performance.now();}
  if(m.type==='stop')running=false;
  if(m.type==='reset'){running=false;brain=createBrain(m.seed??1337,m.condition==='shuffled'?'shuffled':'circuit');debt=0;parentPort.postMessage({state:brain.snapshot(),running,lagMs:0});}
  if(m.type==='stimulus')brain.setStimulus(m.value);
});
setInterval(()=>{
  const now=performance.now();
  if(running){debt+=now-last;let ticks=0;while(debt>=10&&ticks<10){brain.step(10);debt-=10;ticks++;}}
  last=now;
  // An idle page does not need twenty identical snapshots every second. Reset and
  // stimulus endpoints already publish explicit state; stream frames only while running.
  if(running&&now-lastSent>=50){parentPort.postMessage({state:brain.snapshot(),running,lagMs:debt});lastSent=now;}
},10);
