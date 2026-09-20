// Neural Free Run: one offline pass renders a timeline (notes, automation curve, panel activity) that
// the server later plays back against Live's clip position. Every musical decision is sourced from readout.js
// features; nothing here hashes activity into numbers.
import {createBrain,CONDITIONS,seededRandom} from './model.js';
import {AdaptiveReadout,FEATURE_NAMES,extractFeatures} from './readout.js';

export const TICK_MS=10,FRAME_MS=50;
// 'scored' places the circuit's decisions inside the Dark Neural performance profile below.
// 'raw' removes all three: chromatic pitch, unquantised onset times, no chords and no bass.
export const STYLES=Object.freeze(['scored','raw']);
const LEGS=Object.freeze(['LF','LM','LH','RF','RM','RH']);
const MINOR=[0,2,3,5,7,8,10];
const D_MINOR=[0,1,3,5,7,8,10];
const CHORD_OFFSETS=[0,2,4];
const REGISTER_BASE=[48,60,72];
// Keep the first reel's visible performance inside a compact two-octave keyboard. Energy still
// shapes velocity and synth timbre; it must not teleport the fly several octaves between notes.
const DARK_REGISTER_BASE=[50,50,50];
const MELODY_SPAN=13; // scale degrees the melodic line can roam, just under two octaves
export const DARK_NEURAL_PROFILE=Object.freeze({
  id:'dark-neural-v1',recommendedTempo:104,bars:8,meter:'4/4',gridBeats:.5,physicalVoices:4,
  tensionThreshold:.78,burstThreshold:.55,
  sections:Object.freeze([
    {phase:'anchor',fromBar:1,toBar:2},
    {phase:'explore',fromBar:3,toBar:4},
    {phase:'tension',fromBar:5,toBar:6},
    {phase:'release',fromBar:7,toBar:7},
    {phase:'home',fromBar:8,toBar:8}
  ]),
  velocity:Object.freeze({chord:[56,82],motif:[62,104],bass:[46,70],tension:[28,52]}),
  modulation:Object.freeze({
    energy:{label:'Timbre',range:[.25,.60],smoothingMs:450},
    lr:{label:'Movement',range:[.30,.58],smoothingMs:700},
    hindFront:{label:'Space',range:[.18,.42],smoothingMs:1200}
  })
});
const DARK_CHORDS=Object.freeze({
  dm:{name:'Dm(add9)',degree:0,inversion:0,target:.10,voicing:[50,52,57,65],bass:38,tensionPitch:63,next:['bb','gm','eb']},
  bb:{name:'Bbmaj7/D',degree:5,inversion:1,target:.28,voicing:[50,53,57,58],bass:34,tensionPitch:64,next:['gm','dm']},
  gm:{name:'Gm9(no5)/F',degree:3,inversion:2,target:.45,voicing:[53,55,57,58],bass:31,tensionPitch:61,next:['bb','as','dm']},
  eb:{name:'Ebmaj7(#11)/D',degree:1,inversion:1,target:.68,voicing:[50,51,55,57],bass:27,tensionPitch:64,next:['gm','as']},
  as:{name:'Asus(b9)/D',degree:4,inversion:1,target:.90,voicing:[50,52,57,58],bass:33,tensionPitch:59,next:['dm']}
});
// Melodic height reads the RAW left/right balance through this fixed window rather than the
// adaptive normalized one. The adaptive readout re-ranges itself every ten seconds, which erases
// the offset steering puts on the signal: measured over 24 s renders, raw lr moves 0.245 to 0.142
// between turn -1 and +1 while the normalized value only moves 0.531 to 0.497. A fixed window is
// what lets the steering slider visibly raise and lower the melodic line between runs.
const LR_WINDOW=[-.10,.42];
// Calibration windows for the three decision signals, measured over circuit and shuffled renders
// at seeds 1337/2/3/11 and steering -1/0/+1. Smoothing pulls each signal well inside 0..1, so
// without these most chord degrees and the top of the melodic span were simply unreachable and the
// harmony sat on a two-chord vamp. The windows are fixed constants, never per-render percentiles,
// so a steering change or a shuffled circuit still moves the music instead of being normalized away.
const HARMONY_WINDOW=[.26,.70];  // smoothed hind/front balance: p02 0.252, p50 0.475, p98 0.705
const CONTOUR_WINDOW=[.09,.78];  // smoothed left/right balance: p02 0.095, p50 0.304, p98 0.766
const REGISTER_WINDOW=[.33,.72]; // smoothed whole-circuit energy
const window01=(value,[low,high])=>clamp((value-low)/(high-low));
const clamp=(value,low=0,high=1)=>Math.min(high,Math.max(low,value));
const mean=values=>values.length?values.reduce((sum,value)=>sum+value,0)/values.length:0;
const pitchAt=(degree,base=48)=>base+MINOR[((degree%7)+7)%7]+12*Math.floor(degree/7);
const darkPitchAt=(degree,base=50)=>base+D_MINOR[((degree%7)+7)%7]+12*Math.floor(degree/7);

// ---- seeded noise -------------------------------------------------------------------------------
function gaussian(random){let u=0;while(u===0)u=random();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*random());}

export function createOUProcess({seed=1,mean:mu=.5,sd=.1,tau=1,initial=mu}={}){
  if(!(tau>0)||!(sd>=0))throw new RangeError('OU process needs tau > 0 and sd >= 0');
  const random=seededRandom(seed);let value=initial;
  return {value:()=>value,step(dt){const decay=Math.exp(-dt/tau);value=mu+(value-mu)*decay+sd*Math.sqrt(1-decay*decay)*gaussian(random);return value;}};
}

// Mean, sd and correlation time (from lag-1 autocorrelation at sample spacing dt seconds).
export function signalStatistics(values,dt){
  const m=mean(values),variance=mean(values.map(value=>(value-m)**2)),sd=Math.sqrt(variance);
  let r1=0;
  if(values.length>2&&variance>0){let top=0;for(let i=1;i<values.length;i++)top+=(values[i]-m)*(values[i-1]-m);r1=top/((values.length-1)*variance);}
  return {mean:m,sd,r1,tau:clamp(-dt/Math.log(clamp(r1,1e-3,.999)),dt,10)};
}

// ---- timeline rendering -------------------------------------------------------------------------
const encodeNodes=nodes=>Buffer.from(nodes.map(value=>Math.round(clamp(value)*255))).toString('base64');
export function decodeNodes(encoded,length){if(!encoded)return Array(length).fill(0);const bytes=Buffer.from(encoded,'base64');return Array.from(bytes,byte=>byte/255);}

function renderCircuitTimeline({seed,drive,turn,durationMs,preRollMs,condition}){
  const brain=createBrain(seed,condition);brain.setStimulus({drive,turn});
  const readout=new AdaptiveReadout(),ticksPerFrame=FRAME_MS/TICK_MS;
  const preRollTicks=Math.round(preRollMs/TICK_MS),totalTicks=preRollTicks+Math.round(durationMs/TICK_MS);
  const spikeDelta=[],frames=[];let previousSpikes=0,startSpikes=0,features=null;
  for(let tick=0;tick<totalTicks;tick++){
    const state=brain.step(TICK_MS);
    spikeDelta.push(state.spikes-previousSpikes);previousSpikes=state.spikes;
    if(tick%ticksPerFrame===0)features=readout.update(state);
    if(tick===preRollTicks)startSpikes=state.spikes-spikeDelta[tick];
    if(tick>=preRollTicks&&(tick-preRollTicks)%ticksPerFrame===0)frames.push({time:(tick-preRollTicks)*TICK_MS/1000,activity:[...state.activity],spikes:state.spikes-startSpikes,nodes:encodeNodes(state.nodes),raw:{...features.raw},normalized:{...features.normalized}});
  }
  return {condition,seed,drive,turn,tickMs:TICK_MS,frameMs:FRAME_MS,preRollMs,durationMs,preRollTicks,spikeDelta,frames};
}

function timelineStatistics(timeline){
  const dt=timeline.frameMs/1000;
  return {
    features:Object.fromEntries(FEATURE_NAMES.map(name=>[name,signalStatistics(timeline.frames.map(frame=>frame.normalized[name]),dt)])),
    activity:LEGS.map((_,index)=>signalStatistics(timeline.frames.map(frame=>frame.activity[index]),dt)),
    spikeDelta:signalStatistics(timeline.spikeDelta.slice(timeline.preRollTicks),timeline.tickMs/1000)
  };
}

export function measureControlStatistics({seed=1337,drive=.7,turn=0,durationMs=24000,preRollMs=2000}={}){
  return timelineStatistics(renderCircuitTimeline({seed,drive,turn,durationMs,preRollMs,condition:'circuit'}));
}

// Seeded Ornstein–Uhlenbeck noise per control, matched to a circuit take's mean/sd/tau.
export function createRandomControls({seed=1337,statistics}){
  if(!statistics?.features)throw new TypeError('Control statistics are required');
  const processes=Object.fromEntries(FEATURE_NAMES.map((name,index)=>[name,createOUProcess({seed:seed*7919+index+1,...statistics.features[name]})]));
  const values=Object.fromEntries(FEATURE_NAMES.map(name=>[name,clamp(processes[name].value())]));
  return {statistics,values,step(dt){for(const name of FEATURE_NAMES)values[name]=clamp(processes[name].step(dt));return values;}};
}

function renderRandomTimeline({seed,drive,turn,durationMs,preRollMs}){
  const reference=renderCircuitTimeline({seed,drive,turn,durationMs,preRollMs,condition:'circuit'});
  const statistics=timelineStatistics(reference),controls=createRandomControls({seed,statistics});
  const legs=statistics.activity.map((stat,index)=>createOUProcess({seed:seed*104729+index+1,...stat}));
  const spikes=createOUProcess({seed:seed*15485863+1,...statistics.spikeDelta});
  const ticksPerFrame=FRAME_MS/TICK_MS,frameDt=FRAME_MS/1000,tickDt=TICK_MS/1000;
  const spikeDelta=[],frames=[];let cumulative=0;
  for(let tick=0;tick<reference.spikeDelta.length;tick++){
    const delta=Math.max(0,Math.round(spikes.step(tickDt)));spikeDelta.push(delta);
    if(tick%ticksPerFrame===0){controls.step(frameDt);for(const process of legs)process.step(frameDt);}
    if(tick>=reference.preRollTicks){
      cumulative+=delta;
      if((tick-reference.preRollTicks)%ticksPerFrame===0){
        const activity=legs.map(process=>clamp(process.value())),time=(tick-reference.preRollTicks)*TICK_MS/1000;
        frames.push({time,activity,spikes:cumulative,nodes:null,raw:extractFeatures({activity,time,spikes:cumulative}).raw,normalized:{...controls.values}});
      }
    }
  }
  return {...reference,condition:'random',spikeDelta,frames,matched:statistics};
}

function renderFixedTimeline({seed,drive,turn,durationMs,preRollMs}){
  const ticksPerFrame=FRAME_MS/TICK_MS,preRollTicks=Math.round(preRollMs/TICK_MS),totalTicks=preRollTicks+Math.round(durationMs/TICK_MS);
  const spikeDelta=Array(totalTicks).fill(0),frames=[];
  const activity=Array(6).fill(.5),normalized=Object.fromEntries(FEATURE_NAMES.map(name=>[name,.5]));
  for(let tick=preRollTicks;tick<totalTicks;tick+=ticksPerFrame){const time=(tick-preRollTicks)*TICK_MS/1000;frames.push({time,activity:[...activity],spikes:0,nodes:null,raw:extractFeatures({activity,time,spikes:0}).raw,normalized:{...normalized}});}
  return {condition:'fixed',seed,drive,turn,tickMs:TICK_MS,frameMs:FRAME_MS,preRollMs,durationMs,preRollTicks,spikeDelta,frames};
}

export function renderTimeline({seed=1337,drive=.7,turn=0,durationMs=24000,preRollMs=2000,condition='circuit'}={}){
  if(!CONDITIONS.includes(condition))throw new RangeError('Unsupported condition');
  if(!Number.isInteger(seed)||!Number.isFinite(drive)||drive<0||drive>1||!Number.isFinite(turn)||Math.abs(turn)>1)throw new RangeError('Invalid seed or stimulus');
  if(!Number.isInteger(durationMs)||durationMs<=0||durationMs>300000||durationMs%FRAME_MS||!Number.isInteger(preRollMs)||preRollMs<0||preRollMs>30000||preRollMs%FRAME_MS)throw new RangeError('Invalid duration or pre-roll frame length');
  if(condition==='random')return renderRandomTimeline({seed,drive,turn,durationMs,preRollMs});
  if(condition==='fixed')return renderFixedTimeline({seed,drive,turn,durationMs,preRollMs});
  return renderCircuitTimeline({seed,drive,turn,durationMs,preRollMs,condition});
}

// ---- decision layer -----------------------------------------------------------------------------
// Onset detector on the per-tick spike delta (10 ms): a fast envelope crossing an adaptive
// mean + threshold·sd level while rising, then a refractory period. Warm-up runs over the pre-roll.
export function detectOnsets(spikeDelta,{tickMs=TICK_MS,fastMs=20,slowMs=500,threshold=.8,refractoryMs=300,floorSd=4,startTick=0}={}){
  const fastGain=1-Math.exp(-tickMs/fastMs),slowGain=1-Math.exp(-tickMs/slowMs),refractoryTicks=Math.round(refractoryMs/tickMs);
  let fast=spikeDelta[0]??0,previousFast=fast,mu=fast,variance=0,lastFire=-Infinity;const onsets=[];
  for(let tick=0;tick<spikeDelta.length;tick++){
    const value=spikeDelta[tick];fast+=fastGain*(value-fast);
    const sigma=Math.max(floorSd,Math.sqrt(variance));
    if(fast>mu+threshold*sigma&&fast>previousFast&&tick-lastFire>=refractoryTicks){
      lastFire=tick;
      if(tick>=startTick)onsets.push({tick:tick-startTick,timeMs:(tick-startTick)*tickMs,strength:clamp((fast-mu)/(3*sigma)),density:fast});
    }
    previousFast=fast;mu+=slowGain*(value-mu);variance+=slowGain*((value-mu)**2-variance);
  }
  return onsets;
}

// Smooth a per-frame feature to a musical rate, then expand it around the centre so the
// middle-heavy normalized distribution actually reaches the ends of its musical range.
// The expansion is a fixed gain rather than a per-render rank: ranking would spread the values
// evenly but would also erase the constant offset that steering produces, so turning the fly
// would stop moving the music between runs. Smoothing first is what makes a crossing mean
// "the circuit shifted" instead of "a frame flickered".
// Filtering runs forward and then backward, which cancels the phase lag a one-way filter leaves.
// That matters musically: with a causal filter the chord changed a beat or two after the circuit
// actually moved, and the sounding chord stopped correlating with its own source feature. Reading
// the signal in both directions is only possible because this whole pass is offline.
export function shapeFeature(values,{tauMs=400,gain=1,frameMs=FRAME_MS,zeroPhase=true}={}){
  if(!values.length)return [];
  const rate=1-Math.exp(-frameMs/tauMs),forward=new Array(values.length);
  let smooth=values[0];
  for(let index=0;index<values.length;index++){smooth+=rate*(values[index]-smooth);forward[index]=smooth;}
  if(!zeroPhase)return forward.map(value=>clamp(.5+(value-.5)*gain));
  const shaped=new Array(values.length);
  smooth=forward[forward.length-1];
  for(let index=values.length-1;index>=0;index--){smooth+=rate*(forward[index]-smooth);shaped[index]=clamp(.5+(smooth-.5)*gain);}
  return shaped;
}

export function quantiseWithHysteresis(value,levels,previous=null,margin=.05){
  const raw=Math.min(levels-1,Math.max(0,Math.floor(value*levels)));
  if(previous===null||previous===undefined)return raw;
  const low=previous/levels-margin,high=(previous+1)/levels+margin;
  return value>=low&&value<=high?previous:raw;
}

// Three-state Schmitt trigger: level rises above up[level], falls below down[level-1].
export class Hysteresis{
  constructor({up=[.45,.80],down=[.25,.58],level=1}={}){Object.assign(this,{up,down,level});}
  update(value){while(this.level<this.up.length&&value>this.up[this.level])this.level++;while(this.level>0&&value<this.down[this.level-1])this.level--;return this.level;}
}

function nearestChordTone(degree,root){
  let best=degree,distance=Infinity;
  for(let octave=-1;octave<=2;octave++)for(const offset of CHORD_OFFSETS){
    const tone=root+offset+7*octave;
    if(Math.abs(tone-degree)<distance){distance=Math.abs(tone-degree);best=tone;}
  }
  return best;
}

// Harmony is segmented, not bar locked. A new chord starts wherever the circuit's hind/front
// balance has travelled far enough from where the current chord began, snapped to the next beat
// and held for a minimum dwell, so chord lengths follow the circuit instead of the bar line.
// Each chord is then read from the MEAN of the signal across its own span, which is what keeps the
// chord that sounds correlated with the activity underneath it. Choosing the chord at the crossing
// instant instead, with hysteresis, froze the degree while the signal wandered on and decorrelated
// the two: measured r fell to 0.08 that way and sits near 0.9 like this.
export function buildChordEvents({frameBeats,degreeSignal,inversionSignal,energySignal,lengthBeats,minDwellBeats=2,moveThreshold=.12,silent}){
  const bounds=[0];let anchor=degreeSignal[0],lastBeat=0;
  for(let index=0;index<frameBeats.length;index++){
    const beat=frameBeats[index];
    if(beat>=lengthBeats)break;
    if(Math.abs(degreeSignal[index]-anchor)<moveThreshold)continue;
    const snapped=Math.ceil(beat-1e-9);
    if(snapped-lastBeat<minDwellBeats||snapped>=lengthBeats)continue;
    bounds.push(snapped);lastBeat=snapped;anchor=degreeSignal[index];
  }
  bounds.push(lengthBeats);
  const level=(value,steps)=>Math.min(steps-1,Math.max(0,Math.floor(value*steps)));
  const events=[];
  for(let i=0;i+1<bounds.length;i++){
    const startBeat=bounds[i],endBeat=bounds[i+1];
    let from=frameBeats.findIndex(beat=>beat>=startBeat);if(from<0)from=0;
    let to=frameBeats.findIndex(beat=>beat>=endBeat);if(to<0)to=frameBeats.length;
    to=Math.max(from+1,to);
    const span=array=>array.slice(from,to);
    const signal=mean(span(degreeSignal));
    const event={startBeat,endBeat,degree:level(signal,7),inversion:level(mean(span(inversionSignal)),3),
      signal,energy:mean(span(energySignal)),silent:span(silent).every(Boolean)};
    const previous=events.at(-1);
    if(previous&&previous.degree===event.degree&&previous.inversion===event.inversion&&previous.silent===event.silent)previous.endBeat=endBeat;
    else events.push(event);
  }
  return events;
}

const rangeMean=(values,frameBeats,startBeat,endBeat)=>{
  const selected=values.filter((_,index)=>frameBeats[index]>=startBeat&&frameBeats[index]<endBeat);
  return mean(selected);
};
const closestChord=(ids,tension)=>ids.map(id=>({id,distance:Math.abs(DARK_CHORDS[id].target-tension)}))
  .sort((a,b)=>a.distance-b.distance||a.id.localeCompare(b.id))[0].id;

// Dark Neural is deliberately a small, legible state machine rather than a free random walk.
// The circuit chooses among allowed harmonic neighbours by its span-averaged tension. The human
// authored graph guarantees anchor -> exploration -> tension -> release -> home, while the saved
// tension values make every choice auditable after the take.
export function buildDarkChordEvents({frameBeats,tensionSignal,energySignal,burstSignal,lengthBeats,numerator=4,silent}){
  const boundaries=[0,2,4,6,7,8].map(bar=>Math.min(lengthBeats,bar*numerator));
  const phases=['anchor','explore','tension','release','home'],events=[];
  let previous='dm';
  for(let index=0;index<phases.length;index++){
    const startBeat=boundaries[index],endBeat=boundaries[index+1];
    if(!(endBeat>startBeat))continue;
    const tension=rangeMean(tensionSignal,frameBeats,startBeat,endBeat);
    const energy=rangeMean(energySignal,frameBeats,startBeat,endBeat);
    const burst=rangeMean(burstSignal,frameBeats,startBeat,endBeat);
    let id='dm';
    if(index===1)id=closestChord(['bb','gm','eb'],tension);
    else if(index===2)id=closestChord(DARK_CHORDS[previous].next.filter(candidate=>candidate!=='dm'),tension);
    else if(index===3){
      const release=DARK_CHORDS[previous].next.filter(candidate=>['bb','gm','dm'].includes(candidate));
      id=closestChord(release.length?release:['gm','dm'],Math.min(tension,.48));
    }
    const chord=DARK_CHORDS[id];
    const from=frameBeats.findIndex(beat=>beat>=startBeat),toIndex=frameBeats.findIndex(beat=>beat>=endBeat),to=toIndex<0?frameBeats.length:toIndex;
    const isSilent=silent.slice(Math.max(0,from),Math.max(from+1,to)).every(Boolean);
    events.push({startBeat,endBeat,phase:phases[index],id,name:chord.name,degree:chord.degree,inversion:chord.inversion,
      voicing:[...chord.voicing],bass:chord.bass,targetTension:chord.target,tension,energy,burst,silent:isSilent,
      fifthVoice:!isSilent&&tension>DARK_NEURAL_PROFILE.tensionThreshold&&burst>DARK_NEURAL_PROFILE.burstThreshold});
    previous=id;
  }
  return events;
}

function summarize(notes,onsets,barsTrace,chordEvents,style){
  const melody=notes.filter(note=>note.source.startsWith('melody')),pitches=melody.map(note=>note.pitch),pitchMean=mean(pitches);
  // Raw style sounds no chords, so it reports none however the harmonic trace reads underneath.
  const lengths=style==='raw'?[]:chordEvents.filter(event=>!event.silent).map(event=>event.endBeat-event.startBeat);
  const steps=[];for(let i=1;i<melody.length;i++)steps.push(Math.abs(melody[i].pitch-melody[i-1].pitch));
  return {
    notes:notes.length,melodyNotes:melody.length,onsets:onsets.length,onsetsPerBar:onsets.length/Math.max(1,barsTrace.length),
    pitchMean,pitchSd:Math.sqrt(mean(pitches.map(pitch=>(pitch-pitchMean)**2))),velocityMean:mean(notes.map(note=>note.velocity)),
    degrees:style==='raw'?[]:chordEvents.map(event=>event.degree),distinctDegrees:style==='raw'?0:new Set(chordEvents.map(event=>event.degree)).size,
    chordCount:lengths.length,chordLengths:lengths,distinctChordLengths:new Set(lengths).size,
    meanStep:mean(steps),stepwiseShare:steps.length?steps.filter(step=>step<=2).length/steps.length:0,
    registers:[0,1,2].map(level=>melody.filter(note=>note.register===level).length),silentBars:barsTrace.filter(bar=>bar.silent).length
  };
}

export function generateNeuralComposition({seed=1337,drive=.7,turn=0,tempo=104,numerator=4,targetSeconds=24,condition='circuit',style='scored',preRollMs=2000}={}){
  if(!Number.isFinite(targetSeconds)||targetSeconds<1||targetSeconds>60)throw new RangeError('Target duration must be between 1 and 60 seconds');
  if(!Number.isFinite(tempo)||tempo<40||tempo>300)throw new RangeError('Tempo must be between 40 and 300 BPM');
  if(!Number.isInteger(numerator)||numerator<2||numerator>12)throw new RangeError('Unsupported time-signature numerator');
  if(!Number.isInteger(seed))throw new RangeError('Seed must be an integer');
  if(!CONDITIONS.includes(condition))throw new RangeError('Unsupported condition');
  if(!STYLES.includes(style))throw new RangeError('Unsupported style');
  const bars=style==='scored'?DARK_NEURAL_PROFILE.bars:clamp(Math.round(targetSeconds*tempo/(60*numerator)),4,16),lengthBeats=bars*numerator;
  const beatMs=60000/tempo,barMs=numerator*beatMs,gridBeats=style==='scored'?DARK_NEURAL_PROFILE.gridBeats:.25;
  const durationMs=Math.ceil(lengthBeats*beatMs/FRAME_MS)*FRAME_MS;
  const timeline=renderTimeline({seed,drive,turn,durationMs,preRollMs,condition});
  const {frames}=timeline,frameIndexAt=ms=>Math.min(frames.length-1,Math.floor(ms/FRAME_MS));
  const onsets=detectOnsets(timeline.spikeDelta,{startTick:timeline.preRollTicks}).filter(onset=>onset.timeMs<lengthBeats*beatMs);
  const silent=frames.map(frame=>frame.raw.energy<.01);
  // Harmony follows the adaptive hind/front balance. Melodic height follows the RAW left/right
  // balance, because the adaptive one re-ranges away the offset that steering creates. Register
  // follows energy on a much slower constant, so the octave moves once every few bars instead of
  // twice a second, which is what made the line leap about.
  const degreeSignal=shapeFeature(frames.map(frame=>frame.normalized.hindFront),{tauMs:400}).map(value=>window01(value,HARMONY_WINDOW));
  const contourSignal=shapeFeature(frames.map(frame=>window01(frame.raw.lr,LR_WINDOW)),{tauMs:300}).map(value=>window01(value,CONTOUR_WINDOW));
  const energySignal=shapeFeature(frames.map(frame=>frame.normalized.energy),{tauMs:1100}).map(value=>window01(value,REGISTER_WINDOW));
  const burstSignal=shapeFeature(frames.map(frame=>frame.normalized.burst),{tauMs:240,gain:1.1});
  const tensionSignal=frames.map((_,index)=>clamp(.5*degreeSignal[index]+.3*energySignal[index]+.2*burstSignal[index]));
  const register=new Hysteresis(),registerByFrame=energySignal.map(value=>register.update(value));
  const frameBeats=frames.map(frame=>frame.time*1000/beatMs);
  const chordEvents=style==='scored'
    ?buildDarkChordEvents({frameBeats,tensionSignal,energySignal,burstSignal,lengthBeats,numerator,silent})
    :buildChordEvents({frameBeats,degreeSignal,inversionSignal:contourSignal,energySignal,lengthBeats,minDwellBeats:Math.max(1,numerator/2),silent});
  const chordAt=beat=>chordEvents.find(event=>beat>=event.startBeat&&beat<event.endBeat)??chordEvents.at(-1);
  const notes=[];

  // Chord bed and bass exist only in the scored style; raw keeps the trigger stream alone.
  if(style==='scored')for(const event of chordEvents){
    const length=event.endBeat-event.startBeat;
    if(event.silent||length<=0)continue;
    const velocity=Math.round(DARK_NEURAL_PROFILE.velocity.chord[0]+event.energy*(DARK_NEURAL_PROFILE.velocity.chord[1]-DARK_NEURAL_PROFILE.velocity.chord[0]));
    // Feet strike four keys for a readable chord; the synth's release carries the pad after contact.
    for(const pitch of event.voicing)notes.push({pitch,start:event.startBeat,duration:Math.min(1.75,length-.15),velocity,mute:0,source:'chord',physical:true,visible:true,chord:event.name,phase:event.phase});
    notes.push({pitch:event.bass,start:event.startBeat,duration:Math.min(2.5,length-.15),velocity:Math.round(DARK_NEURAL_PROFILE.velocity.bass[0]+event.energy*(DARK_NEURAL_PROFILE.velocity.bass[1]-DARK_NEURAL_PROFILE.velocity.bass[0])),mute:0,source:'bass',physical:false,visible:false,chord:event.name,phase:event.phase});
    if(event.fifthVoice)notes.push({pitch:DARK_CHORDS[event.id].tensionPitch,start:event.startBeat+.5,duration:Math.min(1.25,length-.65),velocity:Math.round(DARK_NEURAL_PROFILE.velocity.tension[0]+event.tension*(DARK_NEURAL_PROFILE.velocity.tension[1]-DARK_NEURAL_PROFILE.velocity.tension[0])),mute:0,source:'tension',physical:false,visible:false,chord:event.name,phase:event.phase});
  }

  // Melodic line: a walk that steps toward a target height set by the left/right balance, so a
  // sustained turn draws the contour up or down. Step size grows with onset strength, which keeps
  // motion mostly stepwise with occasional leaps instead of the jumps a per-frame argmax produced.
  // Live represents one MIDI note per pitch/start pair. If the melody lands on a chord or bass
  // note that is already sounding at the exact same beat, the key is already played; adding a
  // second event would be collapsed by Live and make the write/readback safety check fail.
  let melodyDegree=null;const used=new Set(notes.map(note=>`${note.pitch}:${note.start.toFixed(4)}`));
  for(const onset of onsets){
    const beat=onset.timeMs/beatMs;
    if(beat>=lengthBeats)continue;
    const index=frameIndexAt(onset.timeMs);
    if(silent[index])continue;
    const level=registerByFrame[index];
    const target=Math.round(contourSignal[index]*MELODY_SPAN);
    if(melodyDegree===null)melodyDegree=target;
    else{
      // Walk toward the target one or two degrees at a time; a strong onset is allowed the leap.
      const gap=target-melodyDegree,maxStep=onset.strength>.6?2:1;
      melodyDegree+=Math.sign(gap)*Math.min(maxStep,Math.abs(gap));
    }
    melodyDegree=Math.max(0,Math.min(MELODY_SPAN,melodyDegree));
    const legLevels=LEGS.map(name=>frames[index].normalized[name]),winner=legLevels.indexOf(Math.max(...legLevels));
    const darkVelocity=DARK_NEURAL_PROFILE.velocity.motif;
    const velocity=style==='scored'?Math.round(darkVelocity[0]+onset.strength*(darkVelocity[1]-darkVelocity[0])):clamp(Math.round(64+56*onset.strength),1,127);
    const duration=style==='scored'?.35+.4*onset.strength:.2+.3*onset.strength;
    let start,pitch;
    if(style==='raw'){
      start=beat; // exact onset time, no grid
      pitch=Math.round(REGISTER_BASE[level]+contourSignal[index]*24); // chromatic, no scale
    }else{
      const grid=gridBeats;
      start=Math.floor(beat/grid)*grid; // the low register uses an eighth-note grid
      const event=chordAt(start);
      // Never ask the visible performer for a fifth simultaneous foot while the four-note chord
      // strike is still down. Neural onset events resume as a sparse motif after the attack.
      if(event&&start<event.startBeat+1.75)continue;
      const onBeat=Math.abs(start-Math.round(start))<1e-9;
      // Pull to a chord tone on downbeats, but only when it is already a step away, so the
      // harmony colours the line without yanking it out of its contour.
      const tone=event?nearestChordTone(melodyDegree,event.degree):melodyDegree;
      pitch=darkPitchAt(onBeat&&Math.abs(tone-melodyDegree)<=1?tone:melodyDegree,DARK_REGISTER_BASE[level]);
    }
    pitch=Math.max(0,Math.min(127,pitch));
    const key=`${pitch}:${start.toFixed(4)}`;if(used.has(key))continue;used.add(key);
    notes.push({pitch,start,duration,velocity,mute:0,source:'melody',register:level,winner:LEGS[winner],degree:melodyDegree,physical:true,visible:true});
  }

  const barsTrace=[];
  for(let bar=0;bar<bars;bar++){
    const first=frameIndexAt(bar*barMs),last=Math.max(first,frameIndexAt((bar+1)*barMs-1)),window=frames.slice(first,last+1);
    const event=chordAt(bar*numerator);
    barsTrace.push({bar:bar+1,degree:event?.degree??0,inversion:event?.inversion??0,register:registerByFrame[last],
      hindFront:mean(window.map(frame=>frame.normalized.hindFront)),hindFrontShaped:mean(degreeSignal.slice(first,last+1)),
      lr:mean(window.map(frame=>frame.normalized.lr)),lrShaped:mean(contourSignal.slice(first,last+1)),
      energy:mean(window.map(frame=>frame.normalized.energy)),rawEnergy:mean(window.map(frame=>frame.raw.energy)),
      silent:silent.slice(first,last+1).every(Boolean),
      onsets:onsets.filter(onset=>onset.timeMs>=bar*barMs&&onset.timeMs<(bar+1)*barMs).length});
  }
  for(const note of notes)note.duration=Math.min(note.duration,lengthBeats-note.start);
  notes.sort((a,b)=>a.start-b.start||a.pitch-b.pitch);
  // Live shortens a MIDI note when another note of the same pitch starts before it ends. Mirror
  // that rule before writing the clip so the saved composition, readback and animation timeline
  // describe the exact notes Live will play.
  const previousByPitch=new Map();
  for(const note of notes){
    const previous=previousByPitch.get(note.pitch);
    if(previous&&previous.start+previous.duration>note.start)previous.duration=note.start-previous.start;
    previousByPitch.set(note.pitch,note);
  }
  return {seed,condition,style,profile:style==='scored'?DARK_NEURAL_PROFILE.id:null,drive,turn,tempo,numerator,bars,lengthBeats,durationSeconds:lengthBeats*60/tempo,key:style==='raw'?'none (chromatic)':'D minor / Dark Neural',notes,barsTrace,onsets,chordEvents:style==='raw'?[]:chordEvents,statistics:summarize(notes,onsets,barsTrace,chordEvents,style),timeline,
    method:style==='raw'
      ?'Offline readout without a musical scale, timing grid, chords or bass. Triggers: an engineered onset detector on spike delta. Chromatic pitch: raw left/right balance through fixed calibration windows and offline forward/backward smoothing. Register: normalized energy. Velocity, duration and synth ranges remain human-designed mappings. Random/fixed conditions are synthetic baselines.'
      :'Offline readout inside the human-authored eight-bar Dark Neural profile in D minor. Four visible chord voices follow an allowed transition graph; the selected state minimizes distance to span-averaged neural tension (50% hind/front, 30% energy, 20% burst). A fifth, low-velocity tension voice is audio-only and only appears above fixed tension and burst thresholds. Triggers come from spike-delta onsets; motif velocity comes from onset strength; energy shapes chord velocity and synth automation; contour follows raw left/right balance inside a compact two-octave performance range. Parameter automation and panel activity replay from this same saved pass. Random/fixed conditions are synthetic baselines.'};
}
