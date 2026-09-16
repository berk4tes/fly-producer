const $=id=>document.getElementById(id);
let state=null,inventory=[],points=[],rotation=.3,tilt=.2,lastError='';
const pending=new Set();
const featureLabels={LF:'Left front motor activity',LM:'Left middle motor activity',LH:'Left hind motor activity',RF:'Right front motor activity',RM:'Right middle motor activity',RH:'Right hind motor activity',energy:'Whole-circuit energy',lr:'Left ↔ right balance',hindFront:'Hind ↔ front balance',burst:'Spike onset / burst'};
async function post(route,body={}){const res=await fetch('/api/'+route,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const result=await res.json();if(!res.ok)throw new Error(result.error);return result;}
function message(text){$('message').textContent=text;}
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
function preparedMessage(r){$('composition-summary').textContent=summary(r);$('condition').value=r.condition;$('style').value=r.style;$('seed').value=r.seed;message(`Prepared in Live scene ${r.scene+1}: ${r.condition} / ${r.style}. Enable Live output, then play the prepared take once. Save your Live Set to keep the clip.`);}
action('neural-loop',async()=>{message('Rendering the model and checking the notes in Live…');const r=await post('neural-loop',{condition:$('condition').value,style:$('style').value,seed:Number($('seed').value)});preparedMessage(r);await refreshSaved();});
action('restore-neural',async()=>{message('Restoring the saved notes and activity timeline…');const r=await post('neural-loop',{file:$('saved-takes').value});preparedMessage(r);await refreshSaved();});
$('saved-takes').onchange=updateButtons;
action('arm-neural',async()=>{await post('arm');message('Output enabled. Play the prepared take to launch notes and synth control.');});
action('run-neural',async()=>{const r=await post('run-neural');message(`Take ${r.takeId}: waiting for Live’s clip launch. Playback follows Live’s position and stops after one pass. Record audio and screen separately.`);});
action('neural-stop',async()=>{await post('stop');message('Neural take stopped. The clip and automation output are off.');});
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
const center=[0,1,2].map(axis=>info.geometry.reduce((s,p)=>s+p.position[axis],0)/info.geometry.length);
const scale=Math.max(...info.geometry.flatMap(p=>p.position.map((v,i)=>Math.abs(v-center[i]))));
points=info.geometry.map(p=>({...p,xyz:p.position.map((v,i)=>(v-center[i])/scale)}));
for(const voice of info.model.voices){const div=document.createElement('div');div.innerHTML=`<div class="voice-label"><span>${voice}</span><span id="label-${voice}">0.00</span></div><div class="bar"><div id="bar-${voice}"></div></div>`;$('voices').append(div);}
inventory=info.inventory??[];renderSelectors();restoreSelectors(info.status.mappings);
await refreshSaved();
const stream=new EventSource('/events');
stream.onmessage=event=>{
  state=JSON.parse(event.data);
  if(state.error&&state.error!==lastError)message(state.error);lastError=state.error;
  $('connection').textContent=state.connected?(state.liveEnabled?'LIVE OUTPUT ENABLED':'LIVE CONNECTED / OUTPUT OFF'):'LIVE DISCONNECTED';
  $('gate-live').classList.toggle('on',state.connected);$('gate-live').querySelector('strong').textContent=state.connected?'Connected':'Disconnected';
  $('gate-output').classList.toggle('on',state.liveEnabled);$('gate-output').querySelector('strong').textContent=state.liveEnabled?'Enabled':'Off';
  $('gate-model').classList.toggle('on',state.running);$('gate-model').querySelector('strong').textContent=state.playback?(state.playbackPhase==='waiting'?'Waiting for Live':'Activity replay'):state.running?'Simulating':'Stopped';
  $('time').textContent=state.state.time.toFixed(2)+' s';$('spikes').textContent=state.state.spikes.toLocaleString();
  $('drive-value').textContent=state.state.drive.toFixed(2);$('turn-value').textContent=state.state.turn.toFixed(2);
  $('take').textContent=state.takeId||'No take recording';$('lag').textContent=state.lagMs>100?`Model is ${Math.round(state.lagMs)} ms behind wall time.`:'';
  info.model.voices.forEach((v,i)=>{$('label-'+v).textContent=state.state.activity[i].toFixed(2);$('bar-'+v).style.width=state.state.activity[i]*100+'%';});
  state.mappings.forEach((m,i)=>{const actual=state.readbacks[[m.track,m.device,m.parameter].join(':')];const raw=state.features?.raw?.[m.feature];$('value-'+i).textContent=`${featureLabels[m.feature]??m.feature}: ${raw===undefined?'—':Number(raw).toFixed(3)} → normalized ${state.controls[i].toFixed(3)} → Live ${actual===undefined?'—':Number(actual).toFixed(4)}`;});
  if(state.neuralClip)$('composition-summary').textContent=(state.playback?(state.playbackPhase==='waiting'?'Waiting for Live: ':'Activity replay: '):'')+summary(state.neuralClip);
  const baseline=['random','fixed'].includes(state.condition);
  $('activity-context').textContent=state.playback?(baseline?'Control baseline replay · no simulated neuron activity.': 'Stored simulated activity replay · aligned to Live clip position.'):(baseline?'Reference circuit shown · sound controls use the selected baseline.':'Measured positions · simulated rates. No audio feedback or learning.');
  $('event-label').firstChild.textContent=state.playback&&baseline?'SYNTHETIC EVENTS ':'SPIKES ';
  $('condition').disabled=state.running;
  if(state.running)$('condition').value=state.condition;
  for(const id of ['drive','turn'])if(document.activeElement!==$(id))$(id).value=state.state[id];
  updateButtons();
};
stream.onerror=()=>message('Local application disconnected. Restart the launcher if needed.');
const canvas=$('brain'),ctx=canvas.getContext('2d');let dragging=false,lastX=0,lastY=0;
const roleColors={descending:[248,196,115],premotor:[128,199,248],motor:[129,232,197],sensory:[210,166,247],ascending:[247,155,145]};
const legend=document.createElement('div');legend.className='role-legend';
for(const [role,color] of Object.entries(roleColors)){const item=document.createElement('span');item.textContent=role;item.style.color=`rgb(${color.join(',')})`;legend.append(item);}canvas.after(legend);
canvas.onpointerdown=e=>{dragging=true;lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture(e.pointerId);};
canvas.onpointerup=()=>dragging=false;
canvas.onpointermove=e=>{if(!dragging)return;rotation+=(e.clientX-lastX)*.008;tilt+=(e.clientY-lastY)*.008;lastX=e.clientX;lastY=e.clientY;};
let lastFrame=0;
function draw(now){requestAnimationFrame(draw);if(now-lastFrame<33)return;lastFrame=now;
  const {width,height}=canvas.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,2),w=Math.round(width*dpr),h=Math.round(height*dpr);
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,width,height);
  const span=Math.min(width,height)*2.1,baseline=state?.playback&&['random','fixed'].includes(state.condition);
  const projected=points.map(p=>{const [x,y,z]=p.xyz;const rx=x*Math.cos(rotation)+z*Math.sin(rotation),rz=-x*Math.sin(rotation)+z*Math.cos(rotation);const ry=y*Math.cos(tilt)-rz*Math.sin(tilt),depth=y*Math.sin(tilt)+rz*Math.cos(tilt);const perspective=1/(2.8+depth);return {index:p.index,role:p.role,x:width/2+rx*span*perspective,y:height/2+ry*span*perspective,z:depth};}).sort((a,b)=>b.z-a.z);
  for(const p of projected){const a=baseline?0:state?.state.nodes[p.index]??0,color=baseline?[90,105,110]:(roleColors[p.role]??[155,180,190]);ctx.fillStyle=`rgba(${color.join(',')},${.25+a*.75})`;ctx.beginPath();ctx.arc(p.x,p.y,1.1+a*2,0,Math.PI*2);ctx.fill();if(a>.5){ctx.fillStyle=`rgba(${color.join(',')},${a*.12})`;ctx.beginPath();ctx.arc(p.x,p.y,4+a*5,0,Math.PI*2);ctx.fill();}}
}
requestAnimationFrame(draw);
