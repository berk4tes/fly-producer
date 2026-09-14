// Neural Free Run: one offline pass renders a timeline (notes, automation curve, panel activity) that
// the server later plays back against wall clock. Every musical decision is sourced from readout.js
// features; nothing here hashes activity into numbers.
import {createBrain,CONDITIONS,seededRandom} from './model.js';
import {AdaptiveReadout,FEATURE_NAMES,extractFeatures} from './readout.js';

export const TICK_MS=10,FRAME_MS=50;
const LEGS=Object.freeze(['LF','LM','LH','RF','RM','RH']);
const MINOR=[0,2,3,5,7,8,10];
// Which leg is relatively most active (argmax over NORMALIZED legs) picks the melody step above the chord root.
const WINNER_OFFSETS=[0,2,4,6,1,3];
const REGISTER_BASE=[48,60,72];
const clamp=(value,low=0,high=1)=>Math.min(high,Math.max(low,value));
const mean=values=>values.length?values.reduce((sum,value)=>sum+value,0)/values.length:0;
const pitchAt=(degree,base=48)=>base+MINOR[((degree%7)+7)%7]+12*Math.floor(degree/7);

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
  if(!Number.isInteger(durationMs)||durationMs<=0||durationMs%FRAME_MS||preRollMs%FRAME_MS)throw new RangeError('Durations must be positive multiples of the frame length');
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

export function quantiseWithHysteresis(value,levels,previous=null,margin=.05){
  const raw=Math.min(levels-1,Math.max(0,Math.floor(value*levels)));
  if(previous===null||previous===undefined)return raw;
  const low=previous/levels-margin,high=(previous+1)/levels+margin;
  return value>=low&&value<=high?previous:raw;
}

// Three-state Schmitt trigger: level rises above up[level], falls below down[level-1].
export class Hysteresis{
  constructor({up=[.4,.7],down=[.3,.6],level=1}={}){Object.assign(this,{up,down,level});}
  update(value){while(this.level<this.up.length&&value>this.up[this.level])this.level++;while(this.level>0&&value<this.down[this.level-1])this.level--;return this.level;}
}

function summarize(notes,onsets,barsTrace){
  const melody=notes.filter(note=>note.source.startsWith('melody')),pitches=melody.map(note=>note.pitch),pitchMean=mean(pitches);
  return {
    notes:notes.length,melodyNotes:melody.length,onsets:onsets.length,onsetsPerBar:onsets.length/Math.max(1,barsTrace.length),
    pitchMean,pitchSd:Math.sqrt(mean(pitches.map(pitch=>(pitch-pitchMean)**2))),velocityMean:mean(notes.map(note=>note.velocity)),
    degrees:barsTrace.map(bar=>bar.degree),distinctDegrees:new Set(barsTrace.map(bar=>bar.degree)).size,
    registers:[0,1,2].map(level=>melody.filter(note=>note.register===level).length),silentBars:barsTrace.filter(bar=>bar.silent).length
  };
}

export function generateNeuralComposition({seed=1337,drive=.7,turn=0,tempo=120,numerator=4,targetSeconds=24,condition='circuit',preRollMs=2000}={}){
  if(!Number.isFinite(tempo)||tempo<40||tempo>300)throw new RangeError('Tempo must be between 40 and 300 BPM');
  if(!Number.isInteger(numerator)||numerator<2||numerator>12)throw new RangeError('Unsupported time-signature numerator');
  if(!Number.isInteger(seed))throw new RangeError('Seed must be an integer');
  if(!CONDITIONS.includes(condition))throw new RangeError('Unsupported condition');
  const bars=clamp(Math.round(targetSeconds*tempo/(60*numerator)),4,16),lengthBeats=bars*numerator;
  const beatMs=60000/tempo,barMs=numerator*beatMs,gridBeats=.25;
  const durationMs=Math.ceil(lengthBeats*beatMs/FRAME_MS)*FRAME_MS;
  const timeline=renderTimeline({seed,drive,turn,durationMs,preRollMs,condition});
  const {frames}=timeline,frameIndexAt=ms=>Math.min(frames.length-1,Math.floor(ms/FRAME_MS));
  const onsets=detectOnsets(timeline.spikeDelta,{startTick:timeline.preRollTicks}).filter(onset=>onset.timeMs<lengthBeats*beatMs);
  const register=new Hysteresis(),registerByFrame=frames.map(frame=>register.update(frame.normalized.energy));
  const notes=[],barsTrace=[];let degree=null,inversion=null;
  for(let bar=0;bar<bars;bar++){
    const first=frameIndexAt(bar*barMs),last=Math.max(first,frameIndexAt((bar+1)*barMs-1)),window=frames.slice(first,last+1);
    const head=window.slice(0,Math.max(1,Math.round(beatMs/FRAME_MS))); // chord decisions read the first beat of the bar
    const hindFront=mean(head.map(frame=>frame.normalized.hindFront)),lr=mean(head.map(frame=>frame.normalized.lr));
    const energy=mean(window.map(frame=>frame.normalized.energy)),rawEnergy=mean(window.map(frame=>frame.raw.energy));
    degree=quantiseWithHysteresis(hindFront,7,degree,.05);inversion=quantiseWithHysteresis(lr,3,inversion,.06);
    const silent=rawEnergy<.01,position=bar*numerator;
    if(!silent){
      const chord=[degree,degree+2,degree+4].map(d=>pitchAt(d,48));for(let i=0;i<inversion;i++)chord[i]+=12;chord.sort((a,b)=>a-b);
      const velocity=clamp(Math.round(48+energy*48),40,100);
      for(const pitch of chord)notes.push({pitch,start:position,duration:numerator-.15,velocity,mute:0,source:'chord'});
      for(let beat=0;beat<numerator;beat+=2)notes.push({pitch:pitchAt(degree,36),start:position+beat,duration:Math.min(1.8,numerator-beat-.2),velocity:clamp(Math.round(52+energy*40),44,96),mute:0,source:'bass'});
    }
    barsTrace.push({bar:bar+1,degree,inversion,register:registerByFrame[last],hindFront,lr,energy,rawEnergy,silent,onsets:onsets.filter(onset=>onset.timeMs>=bar*barMs&&onset.timeMs<(bar+1)*barMs).length});
  }
  const used=new Set();
  for(const onset of onsets){
    const bar=Math.floor(onset.timeMs/barMs),trace=barsTrace[bar];if(!trace||trace.silent)continue;
    const frameIndex=frameIndexAt(onset.timeMs),frame=frames[frameIndex],level=registerByFrame[frameIndex];
    const start=Math.floor(onset.timeMs/beatMs/gridBeats)*gridBeats;
    if(level===0&&Math.abs(start*2-Math.round(start*2))>1e-9)continue; // sparse register: eighth-note grid only
    const legLevels=LEGS.map(name=>frame.normalized[name]),winner=legLevels.indexOf(Math.max(...legLevels));
    const pitch=pitchAt(trace.degree+WINNER_OFFSETS[winner],REGISTER_BASE[level]);
    const velocity=clamp(Math.round(64+56*onset.strength),1,127),duration=.2+.3*onset.strength;
    const key=`${pitch}:${start}`;if(used.has(key))continue;used.add(key);
    notes.push({pitch,start,duration,velocity,mute:0,source:'melody',register:level,winner:LEGS[winner]});
    if(level===2&&start+gridBeats<lengthBeats)notes.push({pitch,start:start+gridBeats,duration:.15,velocity:Math.max(1,Math.round(velocity*.7)),mute:0,source:'melody-echo',register:level,winner:LEGS[winner]});
  }
  notes.sort((a,b)=>a.start-b.start||a.pitch-b.pitch);
  return {seed,condition,drive,turn,tempo,numerator,bars,lengthBeats,durationSeconds:lengthBeats*60/tempo,key:'C minor',notes,barsTrace,onsets,statistics:summarize(notes,onsets,barsTrace),timeline,
    method:'Offline neural readout inside a human-authored C minor pitch and timing system. Triggers: onset detector on spike delta; velocity: spike density; register and density: normalized energy with hysteresis; chord degree: normalized hind/front balance quantised to seven degrees with per-bar hysteresis; inversion: normalized left/right balance; melody step: most active leg among normalized leg activities. Automation and panel activity come from the same pass.'};
}
