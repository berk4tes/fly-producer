import {activeNotesAt,upcomingNotesAt,createKeyboardLayout,isBlackKey} from './performance.js';

const $=id=>document.getElementById(id);
let state=null,inventory=[],points=[],rotation=.3,tilt=.2,lastError='',lastStreamPayload='',performanceNotes=[],performanceClip=null;
const stageHost=$('stage'),viewSelect=$('performance-view'),sceneDebug=$('scene-debug'),previewToggle=$('preview-toggle');
let scene3d=null,blenderStudio=null,graphicsLost=false,replay=null,replayFrame=null,replayFrameIndex=-1,replayAnimation=0;
const studioPreview={playing:false,startedAt:0,from:0};
const studioLiveClock={value:null,arrival:0};
const canvas=$('brain'),ctx=canvas.getContext('2d');
const tissueCanvas=document.createElement('canvas'),tissueContext=tissueCanvas.getContext('2d');
let dragging=false,lastX=0,lastY=0,brainFrame=0,brainDirty=true,lastStudioFrame=0,lastNeuralDomFrame=0;
let projectedCache=[],projectionKey='',interpolatedNodes=null,interpolatedActivity=[];
let neuralDisplay={nodes:[],running:false,condition:'circuit',replay:false};
const pending=new Set();
const featureLabels={LF:'Left front motor activity',LM:'Left middle motor activity',LH:'Left hind motor activity',RF:'Right front motor activity',RM:'Right middle motor activity',RH:'Right hind motor activity',energy:'Whole-circuit energy',lr:'Left ↔ right balance',hindFront:'Hind ↔ front balance',burst:'Spike onset / burst'};
const legUi={LF:{name:'Left front',color:'#65a995'},LM:{name:'Left middle',color:'#65a995'},LH:{name:'Left hind',color:'#65a995'},RF:{name:'Right front',color:'#65a995'},RM:{name:'Right middle',color:'#65a995'},RH:{name:'Right hind',color:'#65a995'}};
const roleColors={descending:[89,151,134],premotor:[62,137,119],motor:[34,117,100],sensory:[127,164,151],ascending:[102,153,137]};
const noteNames=['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
const noteName=pitch=>noteNames[pitch%12]+(Math.floor(pitch/12)-1);
const conditionLabels={circuit:'Measured wiring · simulated activity',shuffled:'Shuffled targets · simulated comparison',random:'Matched random control · circuit display inactive',fixed:'Fixed control (0.5) · circuit display inactive'};
async function post(route,body={}){const res=await fetch('/api/'+route,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const result=await res.json();if(!res.ok)throw new Error(result.error);return result;}
function message(text){$('message').textContent=text;}
function workflow(){
  if(!state)return {label:'Loading…',title:'Loading session',hint:'Reading the local model and Ableton state.',target:null};
  if(state.playback||state.running)return {label:state.playbackPhase==='waiting'?'Waiting for Ableton…':'Performance running',title:state.playback?'Neural take in progress':'Manual run in progress',hint:'The neural view, fly motion and Ableton playback now share the same clock.',target:null};
  if(!state.connected)return {label:'Connect Ableton',title:'Connect Ableton',hint:'Open your Live Set, then make the local AbletonOSC connection.',target:'connect'};
  if(!state.mappings.length)return {label:'Open automation setup',title:'Choose synth controls',hint:'Assign at least one neural feature to an Ableton parameter. This is normally a one-time setup.',target:'setup'};
  if(!state.neuralClip)return {label:'Prepare neural take',title:'Prepare a take',hint:'Generate one repeatable neural timeline and write its notes into Ableton.',target:'neural-loop'};
  if(!state.liveEnabled)return {label:'Enable Live output',title:'Ready to enable output',hint:'The notes and neural timeline are prepared. Enable synth automation before playback.',target:'arm-neural'};
  return {label:'Play once',title:'Ready to perform',hint:'Starts the Ableton clip and the synchronized neural/visual replay for one pass.',target:'run-neural'};
}
function updateWorkflow(){
  if(!state)return;
  const flow=workflow(),button=$('next-action'),prepared=!!state.neuralClip;
  $('workflow-title').textContent=flow.title;$('workflow-hint').textContent=flow.hint;button.textContent=flow.label;button.dataset.target=flow.target??'';
  button.disabled=!flow.target||(flow.target!=='setup'&&($(flow.target)?.disabled||pending.has(flow.target)));
  $('neural-stop').hidden=!(state.running||state.playback);
  $('gate-take').classList.toggle('on',prepared);$('gate-take').querySelector('strong').textContent=prepared?'Prepared':'Not prepared';
}
function updateButtons(){
  if(!state)return;
  const running=state.running,prepared=!!state.neuralClip,ready=state.connected&&state.mappings.length>0;
  const blocked={connect:running||state.liveEnabled,save:running||state.liveEnabled,test:running||state.liveEnabled||!ready,
    'neural-loop':running||state.liveEnabled||!ready,'restore-neural':running||state.liveEnabled||!ready||!$('saved-takes').value,
    'arm':state.liveEnabled||!ready,'arm-neural':state.liveEnabled||!ready,
    'run-neural':running||!prepared||!ready||!state.liveEnabled,
    'start':running,'style':running,'seed':running,'condition':running,'drive':state.playback,'turn':state.playback,
    'phrase':running||state.liveEnabled||!ready,'play-phrase':running||!ready};
  for(const [id,value] of Object.entries(blocked))$(id).disabled=!!value||pending.has(id);
  for(const id of pending)$(id).disabled=true;
  updateWorkflow();
}
function action(id,fn){$(id).onclick=async()=>{try{pending.add(id);$(id).disabled=true;await fn();}catch(e){message(e.message);}finally{pending.delete(id);$(id).disabled=false;updateButtons();}};}
function renderSelectors(){
  const host=$('mappings');host.replaceChildren();
  for(let i=0;i<3;i++){
    const card=document.createElement('div');card.className='mapping-card';
    const title=document.createElement('h3');title.textContent=`Automation ${i+1}`;card.append(title);
    const sourceLabel=document.createElement('label');sourceLabel.textContent='Neural source';const source=document.createElement('select');source.id='feature-'+i;
    for(const [value,label] of Object.entries(featureLabels))source.append(new Option(label,value));source.value=['energy','lr','hindFront'][i];sourceLabel.append(source);card.append(sourceLabel);
    const select=document.createElement('select');select.id='target-'+i;select.append(new Option('Not assigned',''));
    for(const t of inventory)for(const d of t.devices)for(const p of d.parameters)if(!p.quantized&&p.max>p.min)select.append(new Option(`${t.name} / ${d.name} / ${p.name}`,[t.index,d.index,p.index].join(':')));
    card.append(select);
    const pair=document.createElement('div');pair.className='range-pair';
    for(const [which,value] of [['low',.15],['high',.75]]){const label=document.createElement('label');label.textContent=which==='low'?'Low fraction':'High fraction';const input=document.createElement('input');Object.assign(input,{type:'number',min:'0',max:'1',step:'.05',value:String(value),id:`${which}-${i}`});label.append(input);pair.append(label);}
    card.append(pair);const read=document.createElement('div');read.className='mapping-value';read.id='value-'+i;read.textContent='No parameter selected';card.append(read);host.append(card);
  }
}
function restoreSelectors(mappings){for(let i=0;i<mappings.length;i++){const m=mappings[i];$('target-'+i).value=[m.track,m.device,m.parameter].join(':');$('feature-'+i).value=m.feature??['energy','lr','hindFront'][i];$('low-'+i).value=m.low;$('high-'+i).value=m.high;}}
action('connect',async()=>{message('Waiting for AbletonOSC…');const r=await post('connect');inventory=r.tracks;renderSelectors();restoreSelectors(r.mappings);message(`Connected. ${inventory.length} tracks found. ${r.mappings.length?'Saved mappings restored.':'Select up to three controls, then Apply mappings.'}`);});
action('phrase',async()=>{const r=await post('phrase');message(`Created ${r.notes} fixed notes in the first clip slot. These notes are human-authored. Play the phrase, then enable circuit control.`);});
action('play-phrase',async()=>{await post('play-phrase');message('Test phrase launched in Live. Stop audio with the square Stop button in Live.');});
const summary=r=>`Ready: ${r.condition} · ${r.style} · ${r.bars} bars · ${r.durationSeconds.toFixed(1)} s · ${r.notes} notes · ${r.statistics?.chordCount??0} chords · ${r.onsets} onsets · Live scene ${r.scene+1} · seed ${r.seed}`;
async function refreshSaved(){const rows=await(await fetch('/api/compositions')).json();$('saved-takes').replaceChildren(new Option(rows.length?'Choose a saved take':'No compatible saved takes',''));for(const row of rows)$('saved-takes').append(new Option(`${new Date(row.created).toLocaleString()} · ${row.condition} / ${row.style} · seed ${row.seed} · ${row.notes} notes`,row.file));updateButtons();}
async function loadPerformance(){const result=await(await fetch('/api/performance')).json();performanceNotes=result.notes??[];performanceClip=result.clip;const pitches=performanceNotes.map(note=>note.pitch);$('performance-range').textContent=pitches.length?`${performanceNotes.length} note events · MIDI ${Math.min(...pitches)}–${Math.max(...pitches)} · ${performanceClip.tempo} BPM`:'No MIDI range loaded';}
function decodeReplayNodes(encoded){
  if(!encoded)return new Float32Array(info.model.neurons);
  const binary=atob(encoded),nodes=new Float32Array(info.model.neurons);
  for(let i=0;i<Math.min(binary.length,nodes.length);i++)nodes[i]=binary.charCodeAt(i)/255;
  return nodes;
}
function renderNeuralReadouts(snapshot,{condition:sourceCondition='circuit',running=false,isReplay=false}={}){
  const activity=snapshot?.activity??[],nodes=snapshot?.nodes??[],baseline=['random','fixed'].includes(sourceCondition);
  neuralDisplay={nodes,running,condition:sourceCondition,replay:isReplay};
  brainDirty=true;scheduleBrain();
  const now=performance.now();
  if(running&&now-lastNeuralDomFrame<100)return;
  lastNeuralDomFrame=now;
  $('time').textContent=`${Number(snapshot?.time??0).toFixed(2)} s`;
  $('spikes').textContent=Number(snapshot?.spikes??0).toLocaleString();
  info.model.voices.forEach((voice,index)=>{
    const value=running&&!baseline?Number(activity[index])||0:0;
    $(`label-${voice}`).textContent=baseline?'—':value.toFixed(2);
    $(`bar-${voice}`).style.width=`${Math.min(100,value*300)}%`;
  });
  for(const role of ['descending','premotor','motor']){
    const indices=info.roleIndices?.[role]??[],level=baseline||!running||!indices.length?0:indices.reduce((sum,index)=>sum+(Number(nodes[index])||0),0)/indices.length;
    $(`level-${role}`).textContent=baseline?'—':level.toFixed(2);
    $(`role-${role}`).style.setProperty('--activity',String(Math.min(1,level*2.5)));
  }
  $('circuit-mode').textContent=conditionLabels[sourceCondition]??sourceCondition;
  $('circuit-mode').classList.toggle('baseline',baseline);
  $('activity-context').textContent=isReplay
    ?(baseline?'Saved control preview · no circuit activity.':'Saved simulated activity · same clock as the studio animation.')
    :(baseline?'Reference circuit shown · sound controls use the selected baseline.':'Measured positions · simulated rates. No audio feedback or learning.');
  $('event-label').firstChild.textContent=baseline?'SYNTHETIC EVENTS ':'SPIKES ';
}
function renderLiveNeuralReadouts(){
  if(!state)return;
  renderNeuralReadouts(state.state,{condition:state.condition,running:state.running,isReplay:false});
}
function syncReplay(forcedTime=0){
  if(!replay?.available)return;
  const frames=replay.timeline?.frames??[];
  if(!frames.length)return;
  const clock=Number(forcedTime)||0;
  const time=Math.max(0,Math.min(clock,replay.duration??0));
  const frameMs=Number(replay.timeline.frameMs)||50,position=time*1000/frameMs;
  const index=Math.max(0,Math.min(frames.length-1,Math.floor(position))),nextIndex=Math.min(frames.length-1,index+1),blend=Math.max(0,Math.min(1,position-index));
  const replayRunning=studioPreview.playing||(state?.playback&&state.playbackPhase==='playing');
  const source=frames[index],next=frames[nextIndex];
  if(!source._nodes)source._nodes=decodeReplayNodes(source.nodes);
  if(!next._nodes)next._nodes=decodeReplayNodes(next.nodes);
  if(!interpolatedNodes||interpolatedNodes.length!==source._nodes.length)interpolatedNodes=new Float32Array(source._nodes.length);
  for(let i=0;i<interpolatedNodes.length;i++)interpolatedNodes[i]=source._nodes[i]+(next._nodes[i]-source._nodes[i])*blend;
  const count=Math.max(source.activity?.length??0,next.activity?.length??0);
  if(interpolatedActivity.length!==count)interpolatedActivity=new Array(count).fill(0);
  for(let i=0;i<count;i++)interpolatedActivity[i]=(Number(source.activity?.[i])||0)+((Number(next.activity?.[i])||0)-(Number(source.activity?.[i])||0))*blend;
  replayFrame={...source,time,spikes:Math.round((Number(source.spikes)||0)+((Number(next.spikes)||0)-(Number(source.spikes)||0))*blend),activity:interpolatedActivity,nodes:interpolatedNodes};
  replayFrameIndex=index;
  renderNeuralReadouts(replayFrame,{condition:replay.condition,running:!!replayRunning,isReplay:true});
  // Hold the explanation briefly beyond the physical key press so it remains
  // readable in a screen recording without changing the authored animation.
  const contacts=(replay.events??[]).filter(event=>time>=event.start-.03&&time<=event.end+.22);
  const contact=contacts[0]??null,leg=String(contact?.leg??'').toUpperCase();
  document.querySelectorAll('.voice-output').forEach(item=>item.classList.toggle('contact',contacts.some(event=>String(event.leg).toUpperCase()===item.dataset.leg)));
  const readout=$('contact-readout');
  readout.textContent=contact?`${legUi[leg]?.name??leg} → ${noteName(contact.pitch)}`:'Between notes';
  readout.classList.toggle('resting',!contact);
  blenderStudio?.setActiveKey(contact?.key??null);
  blenderStudio?.setActiveLeg(leg||null);
  blenderStudio?.setTime(time);
  const status=`${time.toFixed(1)} / ${Number(replay.duration).toFixed(1)} s · ${replay.condition} / ${replay.style}`;
  if($('performance-status').textContent!==status)$('performance-status').textContent=status;
}
function studioClock(){
  if(state?.playback&&state.playbackPhase==='playing'){
    const now=performance.now();
    if(state.state.time!==studioLiveClock.value){studioLiveClock.value=state.state.time;studioLiveClock.arrival=now;}
    return studioLiveClock.value+Math.min(.12,(now-studioLiveClock.arrival)/1000);
  }
  studioLiveClock.value=null;
  if(!studioPreview.playing)return studioPreview.from;
  const duration=Math.min(replay?.duration||blenderStudio?.duration||24,blenderStudio?.duration||Infinity);
  return duration?((studioPreview.from+(performance.now()-studioPreview.startedAt)/1000)%duration):0;
}
function followReplay(now=performance.now()){
  cancelAnimationFrame(replayAnimation);
  if(viewSelect.value!=='studio'||!blenderStudio)return;
  if(now-lastStudioFrame<16){replayAnimation=requestAnimationFrame(followReplay);return;}
  lastStudioFrame=now;
  syncReplay(studioClock());
  if(studioPreview.playing||state?.playback)replayAnimation=requestAnimationFrame(followReplay);
}
async function loadReplay(){
  try{
    const result=await(await fetch('/api/replay',{cache:'no-store'})).json();replay=result;
    if(!result.available){sceneDebug.textContent='No saved neural timeline found.';$('performance-status').textContent='Studio loaded · neural timeline unavailable';return;}
    performanceNotes=result.notes??[];performanceClip={tempo:result.tempo};
    const pitches=performanceNotes.map(note=>note.pitch);
    $('performance-range').textContent=pitches.length?`${performanceNotes.length} notes · MIDI ${Math.min(...pitches)}–${Math.max(...pitches)} · ${result.tempo} BPM`:'No MIDI notes in this take';
    $('neural-title').textContent='Neural activity';
    sceneDebug.textContent=`Shared take · ${result.duration.toFixed(1)} s · ${result.timeline.frames.length} neural frames`;
    replayFrameIndex=-1;syncReplay(0);
  }catch(error){sceneDebug.textContent=`Neural timeline unavailable: ${error.message}`;$('performance-status').textContent='Studio loaded · neural timeline unavailable';}
}
async function loadStudio(){
  try{
    const {createBlenderStudio}=await import('./blender3d.js');
    blenderStudio=await createBlenderStudio($('blender-stage'),{
      onContextLost(){graphicsLost=true;sceneDebug.textContent='Studio 3D stopped because Firefox dropped the WebGL context.';applyView();},
      onContextRestored(){graphicsLost=false;sceneDebug.textContent='Studio 3D restored.';applyView();}
    });
    stageHost.classList.remove('waiting');
    sceneDebug.textContent=`Blender scene · ${blenderStudio.animations} animated objects · ${blenderStudio.duration.toFixed(1)} s`;
    $('performance-status').textContent='Studio ready · press Play preview';
    $('reset-camera').disabled=false;
    followReplay();
  }catch(error){
    blenderStudio=null;viewSelect.querySelector('option[value="studio"]').disabled=true;viewSelect.value='3d';
    stageHost.classList.remove('waiting');
    sceneDebug.textContent=`Studio 3D unavailable: ${error.message}`;
  }
}
function applyView(){
  const requested=viewSelect.value,effective=requested==='studio'&&(!blenderStudio||graphicsLost)?(scene3d?'3d':'2d'):requested==='3d'&&(!scene3d||graphicsLost)?'2d':requested;
  stageHost.classList.remove('show-studio','show-3d','show-2d');stageHost.classList.add(`show-${effective}`);
  document.querySelector('.mode-pill').textContent=effective==='studio'?'LIVE 3D':effective==='3d'?'MOTION DEBUG':'TIMING DEBUG';
  previewToggle.hidden=effective!=='studio';
  sceneDebug.hidden=effective==='studio';
  if(effective==='studio')followReplay();
  else{cancelAnimationFrame(replayAnimation);renderLiveNeuralReadouts();if(effective==='3d')scene3d?.requestRender();}
}
viewSelect.onchange=applyView;
previewToggle.onclick=()=>{
  if(state?.playback)return;
  if(studioPreview.playing){studioPreview.from=studioClock();studioPreview.playing=false;previewToggle.textContent='Play preview';syncReplay(studioPreview.from);}
  else{studioPreview.startedAt=performance.now();studioPreview.playing=true;previewToggle.textContent='Pause preview';followReplay();}
};
$('reset-camera').onclick=()=>blenderStudio?.resetCamera();
async function preparedMessage(r){$('composition-summary').textContent=summary(r);$('condition').value=r.condition;$('style').value=r.style;$('seed').value=r.seed;await loadPerformance();message(`Prepared in Live scene ${r.scene+1}: ${r.condition} / ${r.style}. Enable Live output, then play the prepared take once. Save your Live Set to keep the clip.`);}
action('neural-loop',async()=>{message('Rendering the model and checking the notes in Live…');const r=await post('neural-loop',{condition:$('condition').value,style:$('style').value,seed:Number($('seed').value)});await preparedMessage(r);await refreshSaved();});
action('restore-neural',async()=>{message('Restoring the saved notes and activity timeline…');const r=await post('neural-loop',{file:$('saved-takes').value});await preparedMessage(r);await refreshSaved();});
$('saved-takes').onchange=updateButtons;
action('arm-neural',async()=>{await post('arm');message('Output enabled. Play the prepared take to launch notes and synth control.');});
action('run-neural',async()=>{const r=await post('run-neural');message(`Take ${r.takeId}: waiting for Live’s clip launch. Playback follows Live’s position and stops after one pass. Record audio and screen separately.`);});
action('neural-stop',async()=>{await post('stop');message('Neural take stopped. The clip and automation output are off.');});
$('next-action').onclick=()=>{
  const target=$('next-action').dataset.target;
  if(target==='setup'){
    document.querySelector('.operator-panel').open=true;
    const panel=document.querySelector('.live');panel.open=true;panel.scrollIntoView({behavior:'smooth',block:'start'});
    message('Choose one to three Ableton parameters, apply the mappings, then return to Next action.');
    return;
  }
  if(target)$(target).click();
};
action('save',async()=>{
  const mappings=[];let foundGap=false;
  for(let i=0;i<3;i++){const value=$('target-'+i).value;if(!value){foundGap=true;continue;}if(foundGap)throw new Error('Assign automations from left to right without gaps.');const [track,device,parameter]=value.split(':').map(Number);mappings.push({track,device,parameter,feature:$('feature-'+i).value,low:Number($('low-'+i).value),high:Number($('high-'+i).value)});}
  await post('mappings',{mappings});message('Mappings applied. Test the first control while stopped.');
});
action('test',async()=>{const r=await post('test');message((r.passed?'PASS':'CHECK')+' — target / actual\n'+r.samples.map(s=>`${s.target.toFixed(5)} / ${s.actual.toFixed(5)}`).join('\n')+'\nOriginal value restored. Report saved locally.');});
action('arm',async()=>{await post('arm');message('Live output enabled. Start the circuit to move the selected parameters.');});
action('disarm',async()=>{await post('disarm');message('Live output disabled.');});
action('start',async()=>{const r=await post('start',{condition:$('condition').value});message(`Recording telemetry: ${r.takeId}. ${state?.liveEnabled?'Live output enabled.':'Live output is disabled; this is a model-only run.'}`);});
action('stop',async()=>{await post('stop');message('Stopped. Telemetry saved. Live output disabled.');});
action('reset',async()=>{await post('reset');message('Reset to seed 1337.');});
action('marker',async()=>{const r=await post('marker');message(r.marked?'Marker saved in the take.':'Start a take before adding a marker.');});
for(const id of ['drive','turn'])$(id).onchange=async()=>{try{const value={drive:Number($('drive').value),turn:Number($('turn').value)};await post('stimulus',value);}catch(e){message(e.message);}};
const info=await (await fetch('/api/info')).json();
state=info.status;
$('drive').value=info.status.state.drive;$('turn').value=info.status.state.turn;$('condition').value=info.status.condition;
$('counts').textContent=`${info.model.neurons.toLocaleString('en-US')} neurons / ${info.model.edges.toLocaleString('en-US')} edges`;
$('geometry').textContent=`${info.model.located} measured soma positions`;
for(const role of ['descending','premotor','motor','sensory','ascending'])$(`count-${role}`).textContent=info.model.roleCounts?.[role]??'—';
const center=[0,1,2].map(axis=>info.geometry.reduce((s,p)=>s+p.position[axis],0)/info.geometry.length);
const scale=Math.max(...info.geometry.flatMap(p=>p.position.map((v,i)=>Math.abs(v-center[i]))));
points=info.geometry.map(p=>({...p,xyz:p.position.map((v,i)=>(v-center[i])/scale)}));
for(const voice of info.model.voices){
  const meta=legUi[voice]??{name:voice,color:'#81e8c5'},div=document.createElement('div');div.className='voice-output';div.dataset.leg=voice;div.style.setProperty('--voice-color',meta.color);
  const label=document.createElement('div');label.className='voice-label';const name=document.createElement('b');name.textContent=`${voice} · ${meta.name}`;const value=document.createElement('span');value.id=`label-${voice}`;value.textContent='0.00';label.append(name,value);
  const bar=document.createElement('div');bar.className='bar';const fill=document.createElement('div');fill.id=`bar-${voice}`;bar.append(fill);div.append(label,bar);$('voices').append(div);
}
inventory=info.inventory??[];renderSelectors();restoreSelectors(info.status.mappings);
await refreshSaved();
if(info.status.neuralClip)await loadPerformance();
await loadReplay();await loadStudio();applyView();
const stream=new EventSource('/events');
stream.onmessage=event=>{
  if(event.data===lastStreamPayload)return;
  lastStreamPayload=event.data;
  state=JSON.parse(event.data);
  if(state.error&&state.error!==lastError)message(state.error);lastError=state.error;
  $('connection').textContent=state.connected?(state.liveEnabled?'LIVE OUTPUT ENABLED':'LIVE CONNECTED / OUTPUT OFF'):'LIVE DISCONNECTED';
  $('gate-live').classList.toggle('on',state.connected);$('gate-live').querySelector('strong').textContent=state.connected?'Connected':'Disconnected';
  $('gate-output').classList.toggle('on',state.liveEnabled||state.playback);$('gate-output').querySelector('strong').textContent=state.playback?(state.playbackPhase==='waiting'?'Waiting for Live':'Playing'):state.liveEnabled?'Ready':'Not ready';
  $('drive-value').textContent=state.state.drive.toFixed(2);$('turn-value').textContent=state.state.turn.toFixed(2);
  $('take').textContent=state.takeId||'No take recording';$('lag').textContent=state.lagMs>100?`Model is ${Math.round(state.lagMs)} ms behind wall time.`:'';
  if(viewSelect.value!=='studio')renderLiveNeuralReadouts();
  state.mappings.forEach((m,i)=>{const actual=state.readbacks[[m.track,m.device,m.parameter].join(':')];const raw=state.features?.raw?.[m.feature];$('value-'+i).textContent=`${featureLabels[m.feature]??m.feature}: ${raw===undefined?'—':Number(raw).toFixed(3)} → normalized ${state.controls[i].toFixed(3)} → Live ${actual===undefined?'—':Number(actual).toFixed(4)}`;});
  if(state.neuralClip)$('composition-summary').textContent=(state.playback?(state.playbackPhase==='waiting'?'Waiting for Live: ':'Activity replay: '):'')+summary(state.neuralClip);
  $('performance').closest('.performance').classList.toggle('playing',state.playback&&state.playbackPhase==='playing');
  $('condition').disabled=state.running;
  if(state.running)$('condition').value=state.condition;
  for(const id of ['drive','turn'])if(document.activeElement!==$(id))$(id).value=state.state[id];
  previewToggle.disabled=!!state.playback;
  previewToggle.textContent=state.playback?'Following Ableton':studioPreview.playing?'Pause preview':'Play preview';
  if(viewSelect.value==='studio'&&state.playback)followReplay();
  updateButtons();
};
stream.onerror=()=>message('Local application disconnected. Restart the launcher if needed.');
const legend=document.createElement('div');legend.className='role-legend';
for(const [role,color] of Object.entries(roleColors)){const item=document.createElement('span');item.textContent=role;item.style.color=`rgb(${color.join(',')})`;legend.append(item);}canvas.after(legend);
function scheduleBrain(){if(!brainFrame)brainFrame=requestAnimationFrame(draw);}
function invalidateProjection(){projectionKey='';brainDirty=true;scheduleBrain();}
canvas.onpointerdown=e=>{dragging=true;lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture(e.pointerId);};
canvas.onpointerup=()=>{dragging=false;};
canvas.onpointermove=e=>{if(!dragging)return;rotation+=(e.clientX-lastX)*.008;tilt+=(e.clientY-lastY)*.008;lastX=e.clientX;lastY=e.clientY;invalidateProjection();};
function draw(){brainFrame=0;if(!brainDirty)return;brainDirty=false;
  const {width,height}=canvas.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,1.25),w=Math.round(width*dpr),h=Math.round(height*dpr);
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,width,height);
  const currentKey=`${w}:${h}:${rotation.toFixed(4)}:${tilt.toFixed(4)}:${points.length}`;
  if(currentKey!==projectionKey){
    projectionKey=currentKey;const span=Math.min(width,height)*2.72;
    projectedCache=points.map(p=>{const [x,y,z]=p.xyz;const rx=x*Math.cos(rotation)+z*Math.sin(rotation),rz=-x*Math.sin(rotation)+z*Math.cos(rotation);const ry=y*Math.cos(tilt)-rz*Math.sin(tilt),depth=y*Math.sin(tilt)+rz*Math.cos(tilt);const perspective=1/(2.8+depth);return {index:p.index,role:p.role,x:width/2+rx*span*perspective,y:height/2+ry*span*perspective,z:depth};}).sort((a,b)=>b.z-a.z);
    tissueCanvas.width=w;tissueCanvas.height=h;tissueContext.setTransform(dpr,0,0,dpr,0,0);tissueContext.clearRect(0,0,width,height);
    tissueContext.save();tissueContext.filter='blur(11px)';tissueContext.fillStyle='rgba(42,126,105,.075)';
    for(let i=0;i<projectedCache.length;i+=3){const p=projectedCache[i];tissueContext.beginPath();tissueContext.arc(p.x,p.y,7.5,0,Math.PI*2);tissueContext.fill();}
    tissueContext.restore();
  }
  ctx.drawImage(tissueCanvas,0,0,width,height);
  const baseline=['random','fixed'].includes(neuralDisplay.condition);
  for(const p of projectedCache){const a=baseline?0:neuralDisplay.nodes[p.index]??0,color=baseline?[90,105,110]:(roleColors[p.role]??[76,136,120]);ctx.fillStyle=`rgba(${color.join(',')},${.42+a*.58})`;ctx.beginPath();ctx.arc(p.x,p.y,1.35+a*2.7,0,Math.PI*2);ctx.fill();if(a>.5){ctx.fillStyle=`rgba(${color.join(',')},${a*.18})`;ctx.beginPath();ctx.arc(p.x,p.y,5+a*6,0,Math.PI*2);ctx.fill();}}
}
scheduleBrain();

const performanceCanvas=$('performance'),performanceContext=performanceCanvas.getContext('2d');
const legState=Array.from({length:6},()=>({x:0,y:0}));let flyBodyX=.5,lastPerformanceStatus='';
function roundedRect(context,x,y,width,height,radius){const r=Math.max(0,Math.min(radius,width/2,height/2));context.beginPath();context.moveTo(x+r,y);context.arcTo(x+width,y,x+width,y+height,r);context.arcTo(x+width,y+height,x,y+height,r);context.arcTo(x,y+height,x,y,r);context.arcTo(x,y,x+width,y,r);context.closePath();}
function drawFlyPerformance(){
  requestAnimationFrame(drawFlyPerformance);
  if(viewSelect.value!=='2d')return;
  const box=performanceCanvas.getBoundingClientRect(),width=box.width,height=box.height,dpr=Math.min(window.devicePixelRatio||1,2),pixelWidth=Math.round(width*dpr),pixelHeight=Math.round(height*dpr);
  if(width<4||height<4)return;
  if(performanceCanvas.width!==pixelWidth||performanceCanvas.height!==pixelHeight){performanceCanvas.width=pixelWidth;performanceCanvas.height=pixelHeight;}
  const context=performanceContext;context.setTransform(dpr,0,0,dpr,0,0);context.clearRect(0,0,width,height);
  const glow=context.createRadialGradient(width*.5,height*.35,10,width*.5,height*.35,width*.65);glow.addColorStop(0,'rgba(95,70,150,.26)');glow.addColorStop(1,'rgba(8,12,15,0)');context.fillStyle=glow;context.fillRect(0,0,width,height);
  context.strokeStyle='rgba(155,124,215,.09)';context.lineWidth=1;for(let i=0;i<13;i++){const y=height*.48+i*height*.035;context.beginPath();context.moveTo(width*.06,y);context.lineTo(width*.94,y);context.stroke();}
  if(!performanceNotes.length||!performanceClip){context.fillStyle='rgba(223,214,239,.55)';context.font='14px system-ui';context.textAlign='center';context.fillText('Generate or restore a neural take to load its exact MIDI events.',width/2,height/2);return;}
  const layout=createKeyboardLayout(performanceNotes),keyboardLeft=width*.055,keyboardWidth=width*.89,keyboardTop=height*.64,whiteHeight=height*.29,whiteWidth=keyboardWidth/layout.whiteCount;
  const playing=!!state?.playback&&state.playbackPhase==='playing',time=playing?state.state.time:0,active=playing?activeNotesAt(performanceNotes,time,performanceClip.tempo):[],upcoming=playing?upcomingNotesAt(performanceNotes,time,performanceClip.tempo,.18):[];
  const activePitches=new Set(active.map(note=>note.pitch)),keyPoints=new Map();
  for(const key of layout.keys.filter(key=>!key.black)){
    const x=keyboardLeft+(key.x*keyboardWidth-whiteWidth/2),pressed=activePitches.has(key.pitch);context.save();context.shadowBlur=pressed?24:0;context.shadowColor='#91f3d0';context.fillStyle=pressed?'#a3f2d7':'#d9d8de';roundedRect(context,x,keyboardTop,whiteWidth-2,whiteHeight,3);context.fill();context.strokeStyle=pressed?'#d6fff1':'#77747f';context.stroke();context.restore();keyPoints.set(key.pitch,{x:x+whiteWidth/2,y:keyboardTop+whiteHeight*.74});
  }
  for(const key of layout.keys.filter(key=>key.black)){
    const blackWidth=whiteWidth*.62,x=keyboardLeft+key.x*keyboardWidth-blackWidth/2,blackHeight=whiteHeight*.59,pressed=activePitches.has(key.pitch);context.save();context.shadowBlur=pressed?26:9;context.shadowColor=pressed?'#d5b2ff':'rgba(0,0,0,.55)';context.fillStyle=pressed?'#a174dc':'#17141d';roundedRect(context,x,keyboardTop,blackWidth,blackHeight,3);context.fill();context.restore();keyPoints.set(key.pitch,{x:x+blackWidth/2,y:keyboardTop+blackHeight*.7});
  }
  context.fillStyle='rgba(11,13,17,.9)';context.fillRect(keyboardLeft-5,keyboardTop-10,keyboardWidth+10,12);
  const focus=active.length?active:upcoming.slice(0,6),focusPoints=focus.map(note=>keyPoints.get(note.pitch)).filter(Boolean),desiredX=focusPoints.length?focusPoints.reduce((sum,point)=>sum+point.x,0)/focusPoints.length:width*.5;
  flyBodyX+=(desiredX-flyBodyX)*.11;if(flyBodyX<keyboardLeft+90||flyBodyX>keyboardLeft+keyboardWidth-90)flyBodyX=Math.max(keyboardLeft+90,Math.min(keyboardLeft+keyboardWidth-90,flyBodyX));
  const bodyY=height*.35,hips=[[-32,-24],[-38,0],[-31,25],[32,-24],[38,0],[31,25]],available=new Set([0,1,2,3,4,5]),targets=hips.map(([dx,dy],index)=>({x:flyBodyX+(index<3?-105-index*13:105+(index-3)*13),y:keyboardTop-28+Math.abs(index%3-1)*10,contact:false}));
  for(const note of focus){const point=keyPoints.get(note.pitch);if(!point||!available.size)continue;let leg=[...available].sort((a,b)=>Math.abs(flyBodyX+hips[a][0]-point.x)-Math.abs(flyBodyX+hips[b][0]-point.x))[0];available.delete(leg);const contact=active.includes(note);targets[leg]={x:point.x,y:contact?point.y:keyboardTop-17,contact};}
  context.lineCap='round';for(let i=0;i<6;i++){
    const hip={x:flyBodyX+hips[i][0],y:bodyY+hips[i][1]},target=targets[i],leg=legState[i];if(!leg.x){leg.x=target.x;leg.y=target.y;}if(target.contact){leg.x=target.x;leg.y=target.y;}else{leg.x+=(target.x-leg.x)*.24;leg.y+=(target.y-leg.y)*.24;}
    const dx=leg.x-hip.x,dy=leg.y-hip.y,length=Math.hypot(dx,dy)||1,bend=(i<3?-1:1)*(30+i%3*7),knee={x:hip.x+dx*.48-dy/length*bend,y:hip.y+dy*.48+dx/length*bend};context.strokeStyle='rgba(17,10,12,.72)';context.lineWidth=8;context.beginPath();context.moveTo(hip.x,hip.y);context.lineTo(knee.x,knee.y);context.lineTo(leg.x,leg.y);context.stroke();context.strokeStyle=target.contact?'#f5c477':'#c69055';context.lineWidth=3;context.beginPath();context.moveTo(hip.x,hip.y);context.lineTo(knee.x,knee.y);context.lineTo(leg.x,leg.y);context.stroke();context.fillStyle=target.contact?'#ecffb2':'#8b5c36';context.beginPath();context.arc(leg.x,leg.y,target.contact?5:3,0,Math.PI*2);context.fill();
  }
  context.save();context.translate(flyBodyX,bodyY);context.rotate((desiredX-flyBodyX)/width*.7);context.fillStyle='rgba(196,218,231,.24)';context.strokeStyle='rgba(220,238,247,.46)';context.lineWidth=1.4;context.beginPath();context.ellipse(-45,-8,54,21,-.45,0,Math.PI*2);context.fill();context.stroke();context.beginPath();context.ellipse(45,-8,54,21,.45,0,Math.PI*2);context.fill();context.stroke();const abdomen=context.createLinearGradient(0,-50,0,65);abdomen.addColorStop(0,'#d9a13e');abdomen.addColorStop(1,'#6d341f');context.fillStyle=abdomen;context.beginPath();context.ellipse(0,23,27,49,0,0,Math.PI*2);context.fill();context.strokeStyle='rgba(52,24,17,.7)';for(let y=2;y<48;y+=12){context.beginPath();context.moveTo(-22,y);context.lineTo(22,y);context.stroke();}context.fillStyle='#8c552b';context.beginPath();context.ellipse(0,-16,38,31,0,0,Math.PI*2);context.fill();context.fillStyle='#c97b36';context.beginPath();context.ellipse(0,-49,29,24,0,0,Math.PI*2);context.fill();for(const x of [-16,16]){const eye=context.createRadialGradient(x-4,-55,2,x,-52,13);eye.addColorStop(0,'#ffb54a');eye.addColorStop(.35,'#e34232');eye.addColorStop(1,'#641520');context.fillStyle=eye;context.beginPath();context.ellipse(x,-52,13,16,0,0,Math.PI*2);context.fill();}context.strokeStyle='#b77942';context.lineWidth=2;for(const x of [-8,8]){context.beginPath();context.moveTo(x,-67);context.quadraticCurveTo(x*2,-84,x*3,-88);context.stroke();}context.restore();
  const label=active.map(note=>noteName(note.pitch)).join(' + '),status=playing?(label?`${time.toFixed(2)} s · pressing ${label}`:`${time.toFixed(2)} s · moving to next event`):`${performanceNotes.length} note events ready · play the prepared take`;
  if(viewSelect.value!=='studio'&&status!==lastPerformanceStatus){$('performance-status').textContent=status;lastPerformanceStatus=status;}
  context.textAlign='left';context.fillStyle='rgba(238,228,255,.78)';context.font='11px ui-monospace,monospace';context.fillText(playing?'LIVE CLIP POSITION':'PREPARED MIDI',keyboardLeft,height*.56);context.textAlign='right';context.fillStyle=active.length?'#a9f5dc':'rgba(238,228,255,.55)';context.font='600 15px system-ui';context.fillText(active.length?label:'—',keyboardLeft+keyboardWidth,height*.56);
}
requestAnimationFrame(drawFlyPerformance);

// ---- 3D kinematic view. This is the main performance view. The 2D timing view above stays untouched
// as the acceptance/debug tool. Everything below follows the same prepared notes and the same Live clip
// position: keys press exactly while their notes sound, each note's assigned leg travels to its key,
// touches down at the note start, holds for the duration and lifts at the end, and the body slides along
// the keyboard. Legs are posed every frame by the vendored EPFL inverse kinematics. This is a kinematic
// visualization of a human-designed mapping; no physics is simulated and no note is decided here.
// A failed 3D load falls back to the 2D view without touching the rest of the panel.
(async()=>{
  // The former motion-debug scene created a second WebGL renderer and animated it
  // behind the visible studio. Keep that development-only renderer unloaded.
  if(viewSelect.value!=='3d')return;
  try{
    const [{loadFlyModel,createFlyScene},{createKeyboard3d,KEY},{planBody,evalBody,assignLegs,LEGS,LEG_COLORS,NO_LEG_COLOR},{createLegDriver,buildLegSchedule,legTargetAt,keyPressureAt,LEG_MOTION}]=
      await Promise.all([import('./scene3d.js'),import('./keyboard3d.js'),import('./assignment.js'),import('./legmotion.js')]);
    const assets=await loadFlyModel('/vendor/neuromechfly');
    const lostMessage='3D graphics stopped: the browser dropped its WebGL context, so the 3D canvas cannot draw. Showing Timing debug. Close other Fly Producer tabs, fully restart the browser and reload. If it keeps happening, check chrome://gpu (WebGL should say "Hardware accelerated").';
    scene3d=createFlyScene($('stage3d'),assets,{
      onContextLost(){graphicsLost=true;sceneDebug.textContent=lostMessage;console.warn(lostMessage);applyView();},
      onContextRestored(){graphicsLost=false;sceneDebug.textContent='3D graphics restored by the browser.';applyView();}
    });
    scene3d.tintLegs(LEG_COLORS);scene3d.setBodyZ(LEG_MOTION.bodyZ);window.flyScene=scene3d;
    const driver=createLegDriver(assets.model,assets.vertices),neutralPose={...driver.pose};scene3d.setPose(driver.pose);
    function secondaryMotion(t){
      const values=state?.state?.activity??[],features=state?.features?.normalized??{},mean=values.length?values.reduce((sum,value)=>sum+(Number(value)||0),0)/values.length:0;
      const energy=Math.max(0,Math.min(1,Number.isFinite(Number(features.energy))?Number(features.energy):mean));
      const lr=Math.max(0,Math.min(1,Number.isFinite(Number(features.lr))?Number(features.lr):.5));
      const burst=Math.max(0,Math.min(1,Number(features.burst)||0)),breath=Math.sin(t*2.35),scan=Math.sin(t*.73);
      const set=(name,offset)=>{if(Object.hasOwn(neutralPose,name))driver.pose[name]=neutralPose[name]+offset;};
      set('c_thorax-c_head-yaw',(lr-.5)*.24+scan*.018);
      set('c_thorax-c_head-pitch',-.02+energy*.045+Math.sin(t*1.17)*.012);
      set('c_thorax-c_head-roll',Math.sin(t*.51)*.008);
      set('c_thorax-c_abdomen12-pitch',breath*(.012+energy*.018));
      set('c_thorax-c_abdomen12-roll',(lr-.5)*.035);
      const wing=Math.sin(t*(7+burst*11))*(.012+energy*.055+burst*.045);
      set('c_thorax-l_wing-pitch',wing+energy*.025);set('c_thorax-r_wing-pitch',wing+energy*.025);
      set('c_thorax-l_wing-roll',wing*.72);set('c_thorax-r_wing-roll',-wing*.72);
      set('c_thorax-l_haltere-roll',-wing*.48);set('c_thorax-r_haltere-roll',wing*.48);
    }
    const modelLine=`FK self-test ${assets.fkError.toExponential(1)} mm · ${assets.meshCount} meshes · three r${assets.threeRevision} · ${scene3d.graphicsMode}`;
    sceneDebug.textContent=`3D: NeuroMechFly neutral pose · ${modelLine}`;
    viewSelect.querySelector('option[value="3d"]').disabled=false;

    let performance3d=null,seenNotes=null,atRest=false,lastKeys='',lastDebug=0,restStartedAt=null,restFromPose=null,restFromBodyY=0,lastBodyY=0;
    // Console hook for checking the 3D view without Live.
    //   flyPerformanceDebug.load(notes,120)  load notes     flyPerformanceDebug.play()  run them on a local clock
    //   flyPerformanceDebug.time=3.5         freeze at 3.5 s flyPerformanceDebug.stop()  back to Live's clock
    const flyDebug={time:null,playing:false,startedAt:0,from:0,
      load(notes,tempo=120){performanceNotes=notes;performanceClip={tempo};},
      play(from=0){this.time=null;this.from=from;this.startedAt=performance.now();this.playing=true;},
      stop(){this.time=null;this.playing=false;}};
    window.flyPerformanceDebug=flyDebug;

    // Live's clip position reaches the panel in 50 ms frames. Between frames the view extrapolates at real
    // speed (at most 120 ms ahead), so feet move smoothly instead of stepping 20 times a second.
    const liveClock={value:null,arrival:0};
    function currentTime(){
      if(flyDebug.time!==null)return flyDebug.time;
      if(flyDebug.playing){
        const t=flyDebug.from+(performance.now()-flyDebug.startedAt)/1000;
        if(performance3d&&t>performance3d.lastEnd+1)flyDebug.stop();else return t;
      }
      if(!(state?.playback&&state.playbackPhase==='playing')){liveClock.value=null;return null;}
      const now=performance.now();
      if(state.state.time!==liveClock.value){liveClock.value=state.state.time;liveClock.arrival=now;}
      return liveClock.value+Math.min(.12,(now-liveClock.arrival)/1000);
    }

    function syncPerformance(){
      if(seenNotes===performanceNotes)return;
      seenNotes=performanceNotes;lastKeys='';atRest=false;restStartedAt=null;
      if(!performanceNotes.length||!performanceClip){performance3d=null;scene3d.clearKeyboard();sceneDebug.textContent=`3D: NeuroMechFly neutral pose · ${modelLine}`;return;}
      const keyboard=createKeyboard3d(performanceNotes),tempo=performanceClip.tempo;
      const plan=planBody(performanceNotes,tempo,keyboard),assignment=assignLegs(performanceNotes,tempo,keyboard,plan);
      const schedule=buildLegSchedule(performanceNotes,tempo,keyboard,assignment);
      performance3d={tempo,plan,schedule,legs:new Map(performanceNotes.map((note,index)=>[note,assignment.legs[index].leg])),
        stats:assignment.stats,keyCount:keyboard.keys.length,lastEnd:Math.max(...performanceNotes.map(note=>(note.start+note.duration)*60/tempo))};
      scene3d.buildKeyboard(keyboard,{legColors:LEG_COLORS,noLegColor:NO_LEG_COLOR,pressDepth:KEY.pressDepth,thickness:KEY.whiteThickness,gap:KEY.gap});
      sceneDebug.textContent=`3D: ${keyboard.keys.length} keys · ${assignment.stats.assigned}/${performanceNotes.length} notes reach a leg · body slide ≤ ${plan.maxSlide.toFixed(2)} mm · ${modelLine}`;
    }

    function rest(){
      if(atRest)return;
      const now=performance.now();
      if(restStartedAt===null){restStartedAt=now;restFromPose={...driver.pose};restFromBodyY=lastBodyY;scene3d.setKeys([]);lastKeys='';}
      const u=Math.min(1,(now-restStartedAt)/450),q=u*u*u*(10+u*(-15+u*6)),pose={};
      for(const [name,target] of Object.entries(neutralPose))pose[name]=(restFromPose[name]??target)*(1-q)+target*q;
      scene3d.setPose(pose);scene3d.setBodyY(restFromBodyY*(1-q));
      if(u>=1){driver.reset();scene3d.setPose(driver.pose);lastBodyY=0;restStartedAt=null;atRest=true;}
    }

    function update(){
      if(graphicsLost)return;
      try{syncPerformance();}catch(error){performance3d=null;seenNotes=performanceNotes;sceneDebug.textContent=`3D keyboard failed: ${error.message}`;return;}
      const visualTime=currentTime();
      scene3d.setActivity({activity:state?.state?.activity,features:state?.features?.normalized,time:visualTime??state?.state?.time??0,active:!!state?.running||flyDebug.playing||flyDebug.time!==null});
      if(!performance3d){rest();return;}
      const t=visualTime;
      if(t===null){rest();return;}
      atRest=false;restStartedAt=null;
      const {plan,schedule,tempo}=performance3d,bodyY=evalBody(plan,t),bodyZ=LEG_MOTION.bodyZ,targets={},phases={};
      for(const leg of LEGS){
        const restFoot=driver.restBody[leg];
        const step=legTargetAt(schedule[leg],t,time=>[restFoot[0],restFoot[1]+evalBody(plan,time),restFoot[2]+bodyZ]);
        phases[leg]=step.phase;targets[leg]=[step.target[0],step.target[1]-bodyY,step.target[2]-bodyZ];
      }
      const solved=driver.solve(targets);secondaryMotion(t);
      scene3d.setPose(driver.pose);scene3d.setBodyY(bodyY);lastBodyY=bodyY;
      const active=activeNotesAt(performanceNotes,t,tempo),pressed=active.map(note=>[note.pitch,performance3d.legs.get(note)??null,keyPressureAt(note.start*60/tempo,t)]);
      const keys=pressed.map(([pitch,leg,pressure])=>`${pitch}:${leg}:${pressure.toFixed(3)}`).join(',');
      if(keys!==lastKeys){scene3d.setKeys(pressed);lastKeys=keys;}
      const now=performance.now();
      if(now-lastDebug>400){
        lastDebug=now;
        if(scene3d.contextLost)return;
        const touching=LEGS.filter(leg=>phases[leg]==='contact').length;
        sceneDebug.textContent=`3D: ${t.toFixed(2)} s · ${active.length} keys down · ${touching} feet on keys · IK max error ${solved.maxError.toFixed(3)} mm · ${performance3d.stats.assigned}/${performanceNotes.length} notes reach a leg`;
      }
    }
    function tick(){requestAnimationFrame(tick);update();}
    // Also catch a context that is lost while nothing is changing, when no render is being requested.
    setInterval(()=>{if(scene3d&&!graphicsLost&&scene3d.contextLost)scene3d.requestRender();},2000);
    flyDebug.step=update; // one synchronous update, for console checks when no frame is scheduled
    requestAnimationFrame(tick);
  }catch(error){
    scene3d=null;viewSelect.querySelector('option[value="3d"]').disabled=true;
    if(viewSelect.value==='3d')viewSelect.value='2d';
    sceneDebug.textContent=`Live 3D debug unavailable: ${error.message}`;
  }
  applyView();
})();
