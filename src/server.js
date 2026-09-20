import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {Worker} from 'node:worker_threads';
import {fileURLToPath} from 'node:url';
import {AbletonOSC} from './osc.js';
import {modelInfo,geometry,roleIndices,createBrain,CONDITIONS} from './model.js';
import {parameterValue,smoothControl,validIndex} from './mapping.js';
import {TakeLog} from './telemetry.js';
import {AdaptiveReadout,changedEnough,DEFAULT_FEATURES,FEATURE_NAMES} from './readout.js';
import {generateNeuralComposition,measureControlStatistics,createRandomControls,decodeNodes,STYLES} from './composition.js';
import {ClipTimelineClock,notesMatch} from './playback.js';
import {resolveVendorFile,resolveUiFile} from './static-files.js';
import {readComposition,listCompositions} from './composition-store.js';

const root=fileURLToPath(new URL('../',import.meta.url));
const configFile=path.join(root,'config','local.json');
const phraseName='EXP-001 | human-authored test phrase';
const neuralName='EXP-002 | neural free run';
const replayPoseFile=path.join(root,'blender','cache','neural_take_animation.json');
const replayVideoFile=path.join(root,'blender','renders','neural_take_v01_preview.mp4');
const replayPosterFile=path.join(root,'blender','renders','neural_take_v01_poster.png');
const replayBoundGifFile=path.join(root,'blender','renders','neural_take_v01_preview.gif');
const replayMotionGifFile=path.join(root,'blender','renders','piano_animation_v02.gif');
const port=Number(process.env.FLY_PORT??4318),host='127.0.0.1';
const clients=new Set();const osc=new AbletonOSC();
let oscReady=false,connected=false,liveEnabled=false,lastError='',inventory=[],mappings=[],take=null;
let latest={state:createBrain().snapshot(),running:false,lagMs:0},condition='circuit',controls=[0,0,0];
let worker=new Worker(new URL('./worker.js',import.meta.url));
const readbacks=new Map(),originals=new Map();
const readout=new AdaptiveReadout(),lastSent=new Map();
const defaultSmoothing=Object.freeze({energy:450,lr:700,hindFront:1200,burst:250,LF:350,LM:350,LH:350,RF:350,RM:350,RH:350});
let featureState={raw:{},normalized:{},bounds:{}},neuralClip=null,neuralTimeline=null,neuralNotes=null,activeClip=null,playback=null,randomControls=null,lastSimTime=0,lastTargetValidation=0;
let controlMemory=[],lastControlTime=null;
const status=()=>({...latest,controls,condition,conditions:CONDITIONS,features:featureState,connected,liveEnabled,mappings,readbacks:Object.fromEntries(readbacks),takeId:take?.id??null,neuralClip,playback:!!playback,playbackPhase:playback?.phase??null,error:lastError});
function broadcast(){const payload='data: '+JSON.stringify(status())+'\n\n';for(const client of clients){if(client.writableLength>512000){client.destroy();clients.delete(client);}else client.write(payload);}}
function replayPayload(){
  if(!fs.existsSync(replayPoseFile))return {available:false,videoAvailable:false};
  const pose=JSON.parse(fs.readFileSync(replayPoseFile,'utf8'));
  const source=path.basename(pose.sourceTake??'');
  const composition=readComposition(path.join(root,'takes'),source);
  const fallbackBound=fs.existsSync(replayBoundGifFile),fallbackFile=fallbackBound?replayBoundGifFile:replayMotionGifFile;
  return {available:true,videoAvailable:fs.existsSync(replayVideoFile),videoUrl:'/media/neural-take.mp4',posterUrl:'/media/neural-take-poster.png',
    fallbackAvailable:fs.existsSync(fallbackFile),fallbackBound,fallbackUrl:'/media/blender-motion-preview.gif',fallbackDuration:fallbackBound?pose.duration:11.28,
    sourceTake:pose.sourceTake,duration:pose.duration,fps:pose.fps,tempo:composition.tempo,condition:pose.condition,style:pose.style,seed:pose.seed,
    assignment:pose.assignment,maximumIkError:pose.maximumIkError,events:pose.events??[],notes:composition.notes,timeline:composition.timeline};
}
function serveMedia(req,res,file,type){
  if(!fs.existsSync(file)){res.writeHead(404);res.end();return;}
  const size=fs.statSync(file).size,range=req.headers.range;
  res.setHeader('Accept-Ranges','bytes');res.setHeader('Content-Type',type);res.setHeader('Cache-Control','no-cache');
  if(!range){res.setHeader('Content-Length',size);fs.createReadStream(file).pipe(res);return;}
  const match=/^bytes=(\d*)-(\d*)$/.exec(range);
  if(!match){res.writeHead(416,{'Content-Range':`bytes */${size}`});res.end();return;}
  const start=match[1]?Number(match[1]):0,end=match[2]?Math.min(Number(match[2]),size-1):size-1;
  if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||start>end||start>=size){res.writeHead(416,{'Content-Range':`bytes */${size}`});res.end();return;}
  res.writeHead(206,{'Content-Range':`bytes ${start}-${end}/${size}`,'Content-Length':end-start+1});
  fs.createReadStream(file,{start,end}).pipe(res);
}
function disarm(reason=''){
  if(playback){stop(reason);return;}
  liveEnabled=false;
  if(oscReady&&!reason){for(const m of mappings){const key=[m.track,m.device,m.parameter].join(':');if(originals.has(key))osc.send('/live/device/set/parameter/value',[m.track,m.device,m.parameter,originals.get(key)]);}}
  originals.clear();if(reason)lastError=reason;
  take?.write('live-output-disabled',{reason});
}
function stop(reason=''){
  if(playback)clearInterval(playback.timer);playback=null;randomControls=null;
  const clip=activeClip;activeClip=null;
  if(clip&&oscReady)osc.send('/live/clip/stop',[clip.track,clip.scene]);
  worker.postMessage({type:'stop'});latest.running=false;controlMemory=[];lastControlTime=null;disarm(reason);take?.close();take=null;broadcast();
}
osc.on('message',m=>{
  if(m.address==='/live/device/get/parameter/value'&&m.args.length===4){const key=m.args.slice(0,3).join(':');readbacks.set(key,m.args[3]);take?.write('device-readback',{target:key,value:m.args[3]});}
  if(m.address==='/live/error'){disarm(String(m.args[0]));broadcast();}
});
osc.on('connectionError',error=>{connected=false;disarm(error.message);});
worker.on('error',error=>{lastError='Simulation stopped: '+error.message;stop();});
// One frame of state reaches Live, the take log and the panel through this path, whether it comes from
// the live worker (manual/experiment mode) or from a precomputed Neural Free Run timeline (playback).
function ingest(message,precomputed=null){
  latest=message;
  if(precomputed)featureState=precomputed;
  else if(message.running)featureState=readout.update(message.state);
  const sources=mappings.length?mappings.map(m=>m.feature):DEFAULT_FEATURES;
  let source=featureState.normalized;
  if(!precomputed&&condition==='random'&&randomControls&&message.running){const dt=Math.max(0,message.state.time-lastSimTime);lastSimTime=message.state.time;if(dt>0)randomControls.step(dt);source=randomControls.values;}
  const targets=condition==='fixed'?[.5,.5,.5]:sources.map(name=>source[name]??.5);
  const currentTime=Number(message.state.time),resetTime=lastControlTime===null||!Number.isFinite(currentTime)||currentTime<=lastControlTime;
  const dtMs=resetTime?Infinity:(currentTime-lastControlTime)*1000;
  controls=targets.map((target,index)=>smoothControl(resetTime?undefined:controlMemory[index],target,dtMs,mappings[index]?.smoothingMs??0));
  controlMemory=[...controls];lastControlTime=currentTime;
  if(liveEnabled&&message.running){
    if(Date.now()-osc.lastReply>4000){connected=false;disarm('Ableton connection lost; output stopped.');}
    else for(let i=0;i<mappings.length;i++){
      const m=mappings[i],value=parameterValue(controls[i],m);
      const key=[m.track,m.device,m.parameter].join(':');
      if(!changedEnough(lastSent.get(key),value,(m.max-m.min)*.003))continue;
      lastSent.set(key,value);osc.send('/live/device/set/parameter/value',[m.track,m.device,m.parameter,value]);
      take?.write('parameter-command',{simMs:message.state.time*1000,target:[m.track,m.device,m.parameter],feature:m.feature,raw:featureState.raw[m.feature],normalized:controls[i],mapped:value});
    }
  }
  if(message.running)take?.write('activity',{simMs:message.state.time*1000,activity:message.state.activity,nodes:message.state.nodes,spikes:message.state.spikes,features:featureState.raw,normalizedFeatures:featureState.normalized,controls,lagMs:message.lagMs,precomputed:!!precomputed});
  broadcast();
}
worker.on('message',message=>{if(!playback)ingest(message);});
// Query Live's actual position. A quantized launch cannot advance the timeline prematurely.
async function advancePlayback(){
  const current=playback;if(!current||current.busy)return;current.busy=true;
  try{
  const ids=[activeClip.track,activeClip.scene];
  const playing=!!(await osc.query('/live/clip/get/is_playing',ids,ids))[2];
  const position=playing?Number((await osc.query('/live/clip/get/playing_position',ids,ids))[2]):0;
  if(playback!==current)return;
  const tick=current.clock.update({playing,position});
  current.phase=tick.phase;
  if(['stopped','ended'].includes(tick.phase)){stop();return;}
  if(tick.phase==='waiting'){
    if(Date.now()-current.requestedAt>30000)stop('Live did not launch the clip within 30 seconds.');
    else broadcast();
    return;
  }
  if(tick.index===current.index)return;
  current.index=tick.index;const frame=neuralTimeline.frames[tick.index];
  take?.write('playback-position',{beat:position,frameIndex:tick.index,simMs:frame.time*1000});
  const state={...latest.state,time:frame.time,spikes:frame.spikes,activity:frame.activity,nodes:decodeNodes(frame.nodes,modelInfo.neurons),drive:neuralClip.drive,turn:neuralClip.turn};
  ingest({state,running:true,lagMs:0},{raw:frame.raw,normalized:frame.normalized,bounds:{}});
  }catch(error){if(playback===current)stop(error.message);}
  finally{current.busy=false;}
}
let heartbeatBusy=false;
const heartbeat=setInterval(async()=>{
  if(!connected||!oscReady||heartbeatBusy)return;
  heartbeatBusy=true;
  try{await osc.query('/live/application/get/version');if(liveEnabled&&Date.now()-lastTargetValidation>5000){for(const m of mappings)await validateTarget(m);lastTargetValidation=Date.now();}}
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
    const feature=s.feature??DEFAULT_FEATURES[result.length];if(!FEATURE_NAMES.includes(feature))throw new Error('Select an available neural feature.');
    const smoothingMs=s.smoothingMs??defaultSmoothing[feature]??500;
    if(!Number.isFinite(smoothingMs)||smoothingMs<0||smoothingMs>5000)throw new Error('Smoothing must be between 0 and 5000 ms.');
    const curve=s.curve??'smooth';
    const mapping={track:s.track,device:s.device,parameter:s.parameter,name:p.name,deviceName:device.name,feature,min:p.min,max:p.max,low:s.low??.15,high:s.high??.75,smoothingMs,curve};
    parameterValue(.5,mapping);result.push(mapping);
  }
  mappings=result;controlMemory=[];lastControlTime=null;fs.mkdirSync(path.dirname(configFile),{recursive:true});fs.writeFileSync(configFile,JSON.stringify({mappings},null,2));return {mappings};
}
function checkCondition(value){const selected=value??'circuit';if(!CONDITIONS.includes(selected))throw new Error('Unsupported condition.');return selected;}
function checkStyle(value){const selected=value??'scored';if(!STYLES.includes(selected))throw new Error('Unsupported style.');return selected;}
async function prepareNeuralLoop({condition:requested,seed,style:requestedStyle,file}={}){
  if(!connected||!mappings.length||latest.running||liveEnabled)throw new Error('Connect, apply mappings and keep output disabled before generating.');
  const selected=checkCondition(requested),style=checkStyle(requestedStyle);
  if(seed!==undefined&&!Number.isInteger(seed))throw new Error('Seed must be an integer.');
  for(const m of mappings)await validateTarget(m);
  const tempo=Number((await osc.query('/live/song/get/tempo'))[0]);
  const numerator=Number((await osc.query('/live/song/get/signature_numerator'))[0]);
  const denominator=Number((await osc.query('/live/song/get/signature_denominator'))[0]);
  if(denominator!==4)throw new Error('This experiment currently supports /4 time signatures. Set Live to 4/4 before generating.');
  const composition=file?readComposition(path.join(root,'takes'),file):generateNeuralComposition({seed:seed??1337,condition:selected,style,drive:latest.state.drive,turn:latest.state.turn,tempo,numerator});
  if(Math.abs(composition.tempo-tempo)>.001)throw new Error(`Set Live tempo to ${composition.tempo} BPM to restore this take.`);
  if((composition.numerator??composition.lengthBeats/composition.bars)!==numerator)throw new Error('Set Live time signature to match this saved take.');
  const track=mappings[0].track;let scene=-1;
  const scenes=Number((await osc.query('/live/song/get/num_scenes'))[0]);
  for(let candidate=1;candidate<scenes;candidate++){const ids=[track,candidate];if(!(await osc.query('/live/clip_slot/get/has_clip',ids,ids))[2]){scene=candidate;break;}}
  if(scene<0){osc.send('/live/song/create_scene',[-1]);const count=Number((await osc.query('/live/song/get/num_scenes'))[0]);if(count!==scenes+1)throw new Error('Could not append a scene.');scene=scenes;}
  const ids=[track,scene];osc.send('/live/clip_slot/create_clip',[...ids,composition.lengthBeats]);
  await osc.query('/live/clip_slot/get/has_clip',ids,ids);
  for(let i=0;i<composition.notes.length;i+=32){const chunk=composition.notes.slice(i,i+32);osc.send('/live/clip/add/notes',[...ids,...chunk.flatMap(n=>[n.pitch,n.start,n.duration,n.velocity,n.mute])]);}
  const stamp=Date.now(),name=`${neuralName} | ${composition.condition} | ${composition.style} | seed ${composition.seed} | ${stamp}`;
  osc.send('/live/clip/set/name',[...ids,name]);
  osc.send('/live/clip/set/looping',[...ids,0]);
  const saved=await osc.query('/live/clip/get/notes',ids,ids);
  if(!notesMatch(composition.notes,saved))throw new Error('Live note readback differs from the rendered notes. The new clip was left for inspection; generate again.');
  const savedFile=path.join('takes',`neural-composition-${stamp}.json`);
  const onsetList=composition.onsetList??composition.onsets;
  neuralClip={track,scene,name,seed:composition.seed,condition:composition.condition,style:composition.style,profile:composition.profile??null,tempo:composition.tempo,numerator,denominator,bars:composition.bars,lengthBeats:composition.lengthBeats,durationSeconds:composition.durationSeconds,key:composition.key,notes:composition.notes.length,drive:composition.drive,turn:composition.turn,onsets:onsetList.length,statistics:composition.statistics,chords:composition.chordEvents.map(e=>({startBeat:e.startBeat,endBeat:e.endBeat,phase:e.phase??null,id:e.id??null,name:e.name??null,degree:e.degree,inversion:e.inversion,tension:e.tension??null,fifthVoice:!!e.fifthVoice})),file:savedFile};
  neuralTimeline=composition.timeline;neuralNotes=composition.notes;
  fs.mkdirSync(path.join(root,'takes'),{recursive:true});fs.writeFileSync(path.join(root,savedFile),JSON.stringify({...neuralClip,noteCount:neuralClip.notes,restoredFrom:file??null,method:composition.method,barsTrace:composition.barsTrace,chordEvents:composition.chordEvents,onsetList,notes:composition.notes,timeline:composition.timeline},null,2));
  const stimulus={drive:composition.drive,turn:composition.turn};latest.state={...latest.state,...stimulus};worker.postMessage({type:'stimulus',value:stimulus});lastError='';
  return neuralClip;
}
function openTake(selectedCondition,mode,extra){
  if(take||latest.running)throw new Error('Already running.');
  condition=selectedCondition;readout.reset();lastSent.clear();featureState={raw:{},normalized:{},bounds:{}};lastSimTime=0;
  take=new TakeLog(path.join(root,'takes'),{model:modelInfo,seed:extra.seed??1337,condition,mode,...extra,mappings,liveEnabled,node:process.version,stimulus:{drive:latest.state.drive,turn:latest.state.turn}});
  return take.id;
}
// Manual/experiment mode: the live worker simulates in real time.
function beginTake(selectedCondition,mode='manual',extra={}){
  const stimulus={drive:latest.state.drive,turn:latest.state.turn};
  if(selectedCondition==='random'){const statistics=measureControlStatistics(stimulus);randomControls=createRandomControls({seed:1337,statistics});extra={...extra,randomStatistics:statistics.features};}
  const takeId=openTake(selectedCondition,mode,extra);
  worker.postMessage({type:'reset',seed:1337,condition:selectedCondition});worker.postMessage({type:'stimulus',value:stimulus});worker.postMessage({type:'start'});latest.running=true;return takeId;
}
// Neural Free Run: the worker stays stopped and the stored timeline follows Live's clip position.
async function runNeuralTake(){
  if(!neuralClip||!neuralTimeline)throw new Error('Generate a neural loop in this session first.');
  if(latest.running||playback)throw new Error('Stop the current take first.');
  if(!connected||!liveEnabled)throw new Error('Click Enable Live output before playing the neural take.');
  if(Math.abs(neuralClip.drive-latest.state.drive)>.0001||Math.abs(neuralClip.turn-latest.state.turn)>.0001)throw new Error('Drive or steering changed. Generate a new loop so notes and automation use the same neural run.');
  for(const m of mappings)await validateTarget(m);
  if(mappings[0].track!==neuralClip.track)throw new Error('The note track changed. Restore or generate the loop on the selected track.');
  const ids=[neuralClip.track,neuralClip.scene];
  const name=await clipNameAt(ids);
  if(name===null)throw new Error(`The prepared clip is no longer in Live (track ${neuralClip.track+1}, scene ${neuralClip.scene+1} is empty). Restore or generate a fresh loop.`);
  if(name!==neuralClip.name||!notesMatch(neuralNotes,await osc.query('/live/clip/get/notes',ids,ids)))throw new Error('The prepared clip changed or moved in Live. Restore or generate a fresh loop.');
  const tempo=Number((await osc.query('/live/song/get/tempo'))[0]);
  if(Math.abs(tempo-neuralClip.tempo)>.001)throw new Error(`Set Live to ${neuralClip.tempo} BPM or generate a new loop.`);
  if((await osc.query('/live/clip/get/is_playing',ids,ids))[2]||(await osc.query('/live/clip/get/is_triggered',ids,ids))[2])throw new Error('Stop this clip in Live before starting a new take.');
  for(const [property,value] of [['looping',0],['start_marker',0],['end_marker',neuralClip.lengthBeats]])osc.send('/live/clip/set/'+property,[...ids,value]);
  const takeId=openTake(neuralClip.condition,'neural-free-run',{seed:neuralClip.seed,composition:neuralClip});
  worker.postMessage({type:'stop'});activeClip={track:neuralClip.track,scene:neuralClip.scene};
  playback={requestedAt:Date.now(),phase:'waiting',index:-1,clock:new ClipTimelineClock({tempo:neuralClip.tempo,frameMs:neuralTimeline.frameMs,frameCount:neuralTimeline.frames.length,lengthBeats:neuralClip.lengthBeats}),timer:setInterval(advancePlayback,50)};
  osc.send('/live/clip/fire',ids);
  latest={...latest,running:true};
  return {takeId,...neuralClip,liveEnabled};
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
// Asking AbletonOSC for the name of a clip in an empty slot raises "'NoneType' object has no attribute
// 'name'" inside Live, which reaches the panel as a /live/error and disarms output. Check the slot first.
async function clipNameAt(ids){
  if(!(await osc.query('/live/clip_slot/get/has_clip',ids,ids))[2])return null;
  return (await osc.query('/live/clip/get/name',ids,ids))[2];
}
async function playPhrase(){
  if(!connected||!mappings.length)throw new Error('Connect and map first.');
  const ids=[mappings[0].track,0];
  const name=await clipNameAt(ids);
  if(name===null)throw new Error('The first clip slot on the note track is empty. Press Create reference phrase first.');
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
  '/api/neural-loop':b=>prepareNeuralLoop(b),
  '/api/run-neural':()=>runNeuralTake(),
  '/api/phrase':()=>preparePhrase(),
  '/api/play-phrase':()=>playPhrase(),
  '/api/connect':()=>connect(),
  '/api/mappings':b=>setMappings(b.mappings),
  '/api/arm':()=>arm(),
  '/api/disarm':()=>{disarm();return {liveEnabled};},
  '/api/test':b=>testMapping(b.index??0),
  '/api/start':b=>({takeId:beginTake(checkCondition(b.condition))}),
  '/api/stop':()=>{stop();return {running:false};},
  '/api/reset':()=>{stop();worker.postMessage({type:'reset',seed:1337,condition:'circuit'});return {reset:true};},
  '/api/stimulus':b=>{if(playback)throw new Error('A stored take is playing. Stop it before changing drive or steering.');if(!Number.isFinite(b.drive)||b.drive<0||b.drive>1||!Number.isFinite(b.turn)||Math.abs(b.turn)>1)throw new Error('Invalid stimulus');latest.state={...latest.state,drive:b.drive,turn:b.turn};worker.postMessage({type:'stimulus',value:b});take?.write('stimulus',b);return b;},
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
    if(req.method==='GET'&&url.pathname==='/api/info'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify({model:modelInfo,roleIndices,geometry,inventory,status:status()}));return;}
    if(req.method==='GET'&&url.pathname==='/api/compositions'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify(listCompositions(path.join(root,'takes'))));return;}
    if(req.method==='GET'&&url.pathname==='/api/performance'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify({clip:neuralClip,notes:neuralNotes??[]}));return;}
    if(req.method==='GET'&&url.pathname==='/api/replay'){res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-cache');res.end(JSON.stringify(replayPayload()));return;}
    if(req.method==='GET'&&url.pathname==='/media/neural-take.mp4'){serveMedia(req,res,replayVideoFile,'video/mp4');return;}
    if(req.method==='GET'&&url.pathname==='/media/neural-take-poster.png'){serveMedia(req,res,replayPosterFile,'image/png');return;}
    if(req.method==='GET'&&url.pathname==='/media/blender-motion-preview.gif'){serveMedia(req,res,fs.existsSync(replayBoundGifFile)?replayBoundGifFile:replayMotionGifFile,'image/gif');return;}
    // Panel files: any plain top-level file in ui/. no-cache makes the browser re-check after an update,
    // so a new module never runs against an old copy of another.
    const uiFile=req.method==='GET'?resolveUiFile(root,url.pathname):null;
    if(uiFile){
      let bytes=null;
      try{bytes=fs.readFileSync(uiFile.file);}catch(error){if(error.code!=='ENOENT')throw error;}
      if(bytes){res.setHeader('Content-Type',uiFile.type);res.setHeader('Cache-Control','no-cache');res.end(bytes);return;}
    }
    // Vendored 3D assets (NeuroMechFly model, meshes, three.js). Only ui/vendor is reachable by path,
    // and a miss is a plain 404 rather than a panel error.
    if(req.method==='GET'&&url.pathname.startsWith('/vendor/')){
      const vendor=resolveVendorFile(root,url.pathname);
      let bytes=null;
      if(vendor){try{bytes=fs.readFileSync(vendor.file);}catch(error){if(error.code!=='ENOENT'&&error.code!=='EISDIR')throw error;}}
      if(!bytes){res.writeHead(404);res.end();return;}
      res.setHeader('Content-Type',vendor.type);res.setHeader('Cache-Control','no-cache');res.end(bytes);return;
    }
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
