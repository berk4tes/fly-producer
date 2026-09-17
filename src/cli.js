import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {performance} from 'node:perf_hooks';
import {createBrain,modelInfo} from './model.js';
import {AbletonOSC} from './osc.js';
import {quantile} from './statistics.js';
import {platformReport,createOperatorConfig} from './platform.js';
const root=fileURLToPath(new URL('../',import.meta.url));
const command=process.argv[2]??'doctor';
const mean=v=>v.reduce((a,b)=>a+b,0)/Math.max(1,v.length);
const correlation=(a,b)=>{const am=mean(a),bm=mean(b),top=a.reduce((s,x,i)=>s+(x-am)*(b[i]-bm),0),aa=a.reduce((s,x)=>s+(x-am)**2,0),bb=b.reduce((s,x)=>s+(x-bm)**2,0);return top/Math.sqrt(aa*bb)||0;};
try{
  if(command==='doctor'){console.log(JSON.stringify({...platformReport(root),model:modelInfo},null,2));}
  else if(command==='setup-operator'){
    const target=createOperatorConfig(root);
    console.log(`Created Operator mapping config: ${target}`);
    console.log('Connect to Live and use each mapping Test button before enabling output.');
  }
  else if(command==='sim-test'||command==='benchmark'){
    const start=performance.now(),brain=createBrain();for(let i=0;i<1000;i++)brain.step(10);const s=brain.snapshot();
    const report={model:modelInfo,simulatedSeconds:s.time,wallMs:performance.now()-start,totalSpikes:s.spikes,activity:s.activity,finite:s.activity.every(Number.isFinite),status:s.spikes>0?'PASS':'CHECK'};
    console.log(JSON.stringify(report,null,2));
    if(command==='benchmark'){fs.mkdirSync('takes',{recursive:true});fs.writeFileSync(path.join('takes','model-benchmark.json'),JSON.stringify(report,null,2));}
  }else if(command==='take-stats'){
    const file=process.argv[3];if(!file)throw new Error('Usage: npm run take-stats -- takes/EXP-….jsonl');
    const rows=fs.readFileSync(file,'utf8').trim().split(/\r?\n/).map(JSON.parse),session=rows.find(r=>r.event==='session');
    const activity=rows.filter(r=>r.event==='activity'&&Array.isArray(r.controls));if(!activity.length)throw new Error('No activity rows in take');
    const controls=activity[0].controls.map((_,i)=>activity.map(r=>r.controls[i]));
    const controlStats=controls.map((values,i)=>({feature:session.mappings[i]?.feature??`control-${i+1}`,p5:quantile(values,.05),p50:quantile(values,.5),p95:quantile(values,.95),span:quantile(values,.95)-quantile(values,.05)}));
    const correlations=[];for(let a=0;a<controls.length;a++)for(let b=a+1;b<controls.length;b++)correlations.push({pair:`${controlStats[a].feature}/${controlStats[b].feature}`,r:correlation(controls[a],controls[b])});
    const commands=rows.filter(r=>r.event==='parameter-command');
    const automation=(session.mappings??[]).map(m=>{const values=commands.filter(r=>r.target.join(':')===[m.track,m.device,m.parameter].join(':')).map(r=>r.mapped??r.value);return {feature:m.feature,target:`${m.deviceName} / ${m.name}`,commands:values.length,p5:values.length?quantile(values,.05):null,p95:values.length?quantile(values,.95):null,windowCoverage:values.length?(quantile(values,.95)-quantile(values,.05))/((m.high-m.low)*(m.max-m.min)):null};});
    console.log(JSON.stringify({file,durationSeconds:activity.at(-1).simMs/1000,activitySamples:activity.length,controlStats,correlations,automation},null,2));
  }else if(command==='live-test'){
    const osc=new AbletonOSC();try{await osc.open();await osc.ping();console.log(JSON.stringify({connected:true,version:await osc.query('/live/application/get/version'),tracks:await osc.inventory()},null,2));}finally{osc.close();}
  }else throw new Error('Commands: doctor, setup-operator, sim-test, benchmark, live-test, take-stats <jsonl>');
}catch(error){console.error(error.message);process.exitCode=1;}
