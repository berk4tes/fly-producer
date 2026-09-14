import fs from 'node:fs';
import path from 'node:path';
import {performance} from 'node:perf_hooks';
import {createBrain,modelInfo} from './model.js';
import {AbletonOSC} from './osc.js';
const command=process.argv[2]??'doctor';
try{
  if(command==='doctor'){console.log(JSON.stringify({node:process.version,platform:process.platform,model:modelInfo,requirements:'Node only. AbletonOSC for Live output; no MIDI driver needed for parameter control.'},null,2));}
  else if(command==='sim-test'||command==='benchmark'){
    const start=performance.now(),brain=createBrain();for(let i=0;i<1000;i++)brain.step(10);const s=brain.snapshot();
    const report={model:modelInfo,simulatedSeconds:s.time,wallMs:performance.now()-start,totalSpikes:s.spikes,activity:s.activity,finite:s.activity.every(Number.isFinite),status:s.spikes>0?'PASS':'CHECK'};
    console.log(JSON.stringify(report,null,2));
    if(command==='benchmark'){fs.mkdirSync('takes',{recursive:true});fs.writeFileSync(path.join('takes','model-benchmark.json'),JSON.stringify(report,null,2));}
  }else if(command==='live-test'){
    const osc=new AbletonOSC();try{await osc.open();await osc.ping();console.log(JSON.stringify({connected:true,version:await osc.query('/live/application/get/version'),tracks:await osc.inventory()},null,2));}finally{osc.close();}
  }else throw new Error('Commands: doctor, sim-test, benchmark, live-test');
}catch(error){console.error(error.message);process.exitCode=1;}
