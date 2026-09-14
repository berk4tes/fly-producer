import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {Worker} from 'node:worker_threads';
import {fileURLToPath} from 'node:url';
import {AbletonOSC} from './osc.js';
import {modelInfo,geometry,createBrain} from './model.js';
import {parameterValue,validIndex} from './mapping.js';
import {TakeLog} from './telemetry.js';

const root=fileURLToPath(new URL('../',import.meta.url));
const configFile=path.join(root,'config','local.json');
const phraseName='EXP-001 | human-authored test phrase';
const port=Number(process.env.FLY_PORT??4318),host='127.0.0.1';
const clients=new Set();const osc=new AbletonOSC();
let oscReady=false,connected=false,liveEnabled=false,lastError='',inventory=[],mappings=[],take=null;
let latest={state:createBrain().snapshot(),running:false,lagMs:0},condition='circuit',controls=[0,0,0];
let worker=new Worker(new URL('./worker.js',import.meta.url));
const readbacks=new Map(),originals=new Map();
const status=()=>({...latest,controls,condition,connected,liveEnabled,mappings,readbacks:Object.fromEntries(readbacks),takeId:take?.id??null,error:lastError});
function broadcast(){const payload='data: '+JSON.stringify(status())+'\n\n';for(const client of clients){if(client.writableLength>512000){client.destroy();clients.delete(client);}else client.write(payload);}}
function disarm(reason=''){
  liveEnabled=false;
  if(oscReady&&!reason){for(const m of mappings){const key=[m.track,m.device,m.parameter].join(':');if(originals.has(key))osc.send('/live/device/set/parameter/value',[m.track,m.device,m.parameter,originals.get(key)]);}}
  originals.clear();if(reason)lastError=reason;
  take?.write('live-output-disabled',{reason});
}
function stop(){worker.postMessage({type:'stop'});latest.running=false;disarm();take?.close();take=null;broadcast();}
osc.on('message',m=>{
  if(m.address==='/live/device/get/parameter/value'&&m.args.length===4){const key=m.args.slice(0,3).join(':');readbacks.set(key,m.args[3]);take?.write('device-readback',{target:key,value:m.args[3]});}
  if(m.address==='/live/error'){disarm(String(m.args[0]));broadcast();}
});
osc.on('connectionError',error=>{connected=false;disarm(error.message);});
worker.on('error',error=>{lastError='Simulation stopped: '+error.message;stop();});
worker.on('message',message=>{
  latest=message;
  controls=condition==='fixed'?[.5,.5,.5]:[message.state.activity[0],message.state.activity[2],message.state.activity[4]];
  if(liveEnabled&&message.running){
    if(Date.now()-osc.lastReply>4000){connected=false;disarm('Ableton connection lost; output stopped.');}
    else for(let i=0;i<mappings.length;i++){
      const m=mappings[i],value=parameterValue(controls[i],m);
      osc.send('/live/device/set/parameter/value',[m.track,m.device,m.parameter,value]);
      take?.write('parameter-command',{simMs:message.state.time*1000,target:[m.track,m.device,m.parameter],sourceVoice:modelInfo.voices[[0,2,4][i]],normalized:controls[i],value});
    }
  }
  if(message.running)take?.write('activity',{simMs:message.state.time*1000,activity:message.state.activity,nodes:message.state.nodes,spikes:message.state.spikes,controls,lagMs:message.lagMs});
  broadcast();
});
let heartbeatBusy=false;
const heartbeat=setInterval(async()=>{
  if(!connected||!oscReady||heartbeatBusy)return;
  heartbeatBusy=true;
  try{await osc.query('/live/application/get/version');if(liveEnabled)for(const m of mappings)await validateTarget(m);}
  catch(e){connected=false;disarm(e.message);broadcast();}
  finally{heartbeatBusy=false;}
},1500);

async function connect(){
  if(liveEnabled)throw new Error('Disable Live output before rescanning.');
  if(!oscReady){await osc.open();oscReady=true;}
  inventory=await osc.inventory();mappings=[];readbacks.clear();connected=true;lastError='';
  try{const saved=JSON.parse(fs.readFileSync(configFile,'utf8')).mappings;
    if(saved.every(m=>inventory[m.track]?.devices[m.device]?.name===m.deviceName&&inventory[m.track]?.devices[m.device]?.parameters[m.parameter]?.name===m.name))await setMappings(saved);
  }catch{/* A missing or stale preset leaves output unassigned. */}
  return {tracks:inventory,mappings};
}
async function setMappings(specs){
  if(liveEnabled)throw new Error('Disable Live output before changing mappings.');
  if(!Array.isArray(specs)||specs.length>3)throw new Error('Choose up to three controls.');
  const result=[];const seen=new Set();
  for(const s of specs){
    if(![s.track,s.device,s.parameter].every(validIndex))throw new Error('Invalid parameter index');
    const device=inventory[s.track]?.devices[s.device],p=device?.parameters[s.parameter];
    if(!p||p.quantized||p.max<=p.min)throw new Error('Select an available continuous parameter.');
    const key=[s.track,s.device,s.parameter].join(':');if(seen.has(key))throw new Error('Each control must target a different parameter.');seen.add(key);
    const mapping={track:s.track,device:s.device,parameter:s.parameter,name:p.name,deviceName:device.name,min:p.min,max:p.max,low:s.low??.15,high:s.high??.75};
    parameterValue(.5,mapping);result.push(mapping);
  }
  mappings=result;fs.mkdirSync(path.dirname(configFile),{recursive:true});fs.writeFileSync(configFile,JSON.stringify({mappings},null,2));return {mappings};
}
async function preparePhrase(){
  if(!connected||!mappings.length||latest.running||liveEnabled)throw new Error('Connect, apply mappings and stop output first.');
  const ids=[mappings[0].track,0];
  const exists=(await osc.query('/live/clip_slot/get/has_clip',ids,ids))[2];
  if(exists)throw new Error('First clip slot is occupied. Existing clips are preserved. Use its play button in Live.');
  osc.send('/live/clip_slot/create_clip',[...ids,8]);
  await osc.query('/live/clip_slot/get/has_clip',ids,ids);
  const pitches=[48,55,60,63,55,60,67,63,48,55,60,67,63,60,55,51];
  osc.send('/live/clip/add/notes',[...ids,...pitches.flatMap((p,i)=>[p,i*.5,.35,72,0])]);
  osc.send('/live/clip/set/name',[...ids,phraseName]);
  const notes=await osc.query('/live/clip/get/notes',ids,ids);
  return {track:ids[0],clip:0,notes:(notes.length-2)/5,authorship:'Human-authored fixed C minor phrase; not generated by the circuit.'};
}
async function playPhrase(){
  if(!connected||!mappings.length)throw new Error('Connect and map first.');
  const ids=[mappings[0].track,0];
  const name=(await osc.query('/live/clip/get/name',ids,ids))[2];
  if(name!==phraseName)throw new Error('Use Live to play your own clip. This button only launches the named test phrase.');
  osc.send('/live/clip_slot/fire',ids);return {playing:true};
}
async function validateTarget(m){
  const prefix=[m.track,m.device];
  const name=await osc.query('/live/device/get/name',prefix,prefix);
  const param=await osc.query('/live/device/get/parameter/name',[...prefix,m.parameter],[...prefix,m.parameter]);
  if(name[2]!==m.deviceName||param[3]!==m.name)throw new Error('Live device layout changed. Rescan and map again.');
}
async function arm(){
  if(liveEnabled)return {liveEnabled};
  if(!connected||!mappings.length)throw new Error('Connect to Live and select a parameter first.');
  for(const m of mappings){
    await validateTarget(m);
    const ids=[m.track,m.device,m.parameter];
    const r=await osc.query('/live/device/get/parameter/value',ids,ids);originals.set(ids.join(':'),r[3]);
    osc.send('/live/device/start_listen/parameter/value',ids);
  }
  liveEnabled=true;lastError='';take?.write('live-output-enabled',{mappings});return {liveEnabled};
}
async function testMapping(index){
  if(latest.running||liveEnabled)throw new Error('Stop the simulation before testing a parameter.');
  const m=mappings[index];if(!m)throw new Error('Choose a parameter first.');
  await validateTarget(m);const ids=[m.track,m.device,m.parameter];const initial=await osc.query('/live/device/get/parameter/value',ids,ids);const samples=[];
  try{for(const n of [.2,.5,.8]){
    const target=parameterValue(n,m);osc.send('/live/device/set/parameter/value',[...ids,target]);
    await new Promise(r=>setTimeout(r,180));const actual=(await osc.query('/live/device/get/parameter/value',ids,ids))[3];
    samples.push({target,actual,passed:Math.abs(actual-target)<=Math.max(1e-5,(m.max-m.min)*.01)});
  }}finally{osc.send('/live/device/set/parameter/value',[...ids,initial[3]]);await osc.query('/live/device/get/parameter/value',ids,ids);}
  const report={date:new Date().toISOString(),type:'EXP-000',mapping:m,samples,passed:samples.every(s=>s.passed)};
  fs.mkdirSync(path.join(root,'takes'),{recursive:true});fs.writeFileSync(path.join(root,'takes','connection-test-'+Date.now()+'.json'),JSON.stringify(report,null,2));return report;
}
let busy=false;
const routes={
  '/api/phrase':()=>preparePhrase(),
  '/api/play-phrase':()=>playPhrase(),
  '/api/connect':()=>connect(),
  '/api/mappings':b=>setMappings(b.mappings),
  '/api/arm':()=>arm(),
  '/api/disarm':()=>{disarm();return {liveEnabled};},
  '/api/test':b=>testMapping(b.index??0),
  '/api/start':b=>{
    if(take||latest.running)throw new Error('Already running.');
    if(!['circuit','fixed'].includes(b.condition??'circuit'))throw new Error('Unsupported condition.');
    condition=b.condition??'circuit';
    take=new TakeLog(path.join(root,'takes'),{model:modelInfo,seed:1337,condition,mappings,liveEnabled,node:process.version,stimulus:{drive:latest.state.drive,turn:latest.state.turn}});
    worker.postMessage({type:'reset'});worker.postMessage({type:'stimulus',value:{drive:latest.state.drive,turn:latest.state.turn}});worker.postMessage({type:'start'});latest.running=true;return {takeId:take.id};
  },
  '/api/stop':()=>{stop();return {running:false};},
  '/api/reset':()=>{stop();worker.postMessage({type:'reset'});return {reset:true};},
  '/api/stimulus':b=>{if(!Number.isFinite(b.drive)||b.drive<0||b.drive>1||!Number.isFinite(b.turn)||Math.abs(b.turn)>1)throw new Error('Invalid stimulus');worker.postMessage({type:'stimulus',value:b});take?.write('stimulus',b);return b;},
  '/api/pulse':()=>{worker.postMessage({type:'pulse'});take?.write('engineered-input-pulse');return {sent:true};},
  '/api/marker':()=>{take?.write('marker',{simMs:latest.state.time*1000});return {marked:!!take};}
};
const server=http.createServer(async(req,res)=>{
  const hostHeader=req.headers.host;
  if(![`127.0.0.1:${port}`,`localhost:${port}`].includes(hostHeader)){res.writeHead(403);res.end();return;}
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self'; frame-ancestors 'none'");
  const url=new URL(req.url,`http://${host}:${port}`);
  try{
    if(req.method==='GET'&&url.pathname==='/events'){res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache','Connection':'keep-alive'});clients.add(res);res.write('data: '+JSON.stringify(status())+'\n\n');req.on('close',()=>clients.delete(res));return;}
    if(req.method==='GET'&&url.pathname==='/api/info'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify({model:modelInfo,geometry,inventory,status:status()}));return;}
    const assets={'/':'index.html','/app.js':'app.js','/style.css':'style.css'};
    if(req.method==='GET'&&assets[url.pathname]){const file=assets[url.pathname];res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html');res.end(fs.readFileSync(path.join(root,'ui',file)));return;}
    if(req.method!=='POST'||!routes[url.pathname]){res.writeHead(404);res.end();return;}
    if(req.headers.origin&&![`http://127.0.0.1:${port}`,`http://localhost:${port}`].includes(req.headers.origin)){res.writeHead(403);res.end();return;}
    if(busy){res.writeHead(409,{'Content-Type':'application/json'});res.end(JSON.stringify({error:'Another action is still running.'}));return;}
    let body='';for await(const chunk of req){body+=chunk;if(body.length>32768)throw new Error('Request too large');}
    busy=true;
    try{const result=await routes[url.pathname](JSON.parse(body||'{}'));res.setHeader('Content-Type','application/json');res.end(JSON.stringify(result));broadcast();}finally{busy=false;}
  }catch(error){lastError=error.message;res.writeHead(400,{'Content-Type':'application/json'});res.end(JSON.stringify({error:error.message}));broadcast();}
});
server.listen(port,host,()=>console.log(`Fly Producer: http://${host}:${port}\nModel: ${modelInfo.neurons} neurons; ${modelInfo.edges} edges. Live output starts disabled.`));
function shutdown(){stop();clearInterval(heartbeat);worker.terminate();if(oscReady)osc.close();for(const c of clients)c.end();server.close();}
process.on('SIGINT',shutdown);process.on('SIGTERM',shutdown);
