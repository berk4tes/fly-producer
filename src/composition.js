import {createBrain} from './model.js';

const clamp=(value,low,high)=>Math.min(high,Math.max(low,value));
const mean=values=>values.reduce((sum,value)=>sum+value,0)/values.length;
const minor=[0,2,3,5,7,8,10];
const pitchAt=(degree,base=48)=>base+minor[((degree%7)+7)%7]+12*Math.floor(degree/7);
const neuralCode=(activity,spikeDelta)=>Math.abs(spikeDelta+activity.reduce((sum,value,index)=>sum+Math.round(value*10000)*(index+1),0));

export function generateNeuralComposition({seed=1337,drive=.7,turn=0,tempo=120,numerator=4,targetSeconds=24}={}){
  if(!Number.isFinite(tempo)||tempo<40||tempo>300)throw new RangeError('Tempo must be between 40 and 300 BPM');
  if(!Number.isInteger(numerator)||numerator<2||numerator>12)throw new RangeError('Unsupported time-signature numerator');
  const bars=clamp(Math.round(targetSeconds*tempo/(60*numerator)),4,16),lengthBeats=bars*numerator;
  const stepBeats=.5,stepMs=60000/tempo*stepBeats,steps=Math.round(lengthBeats/stepBeats);
  const brain=createBrain(seed);brain.setStimulus({drive,turn});
  const notes=[],barsTrace=[];let previousSpikes=0;
  for(let step=0;step<steps;step++){
    brain.step(stepMs);const state=brain.snapshot(),activity=state.activity;
    const spikeDelta=state.spikes-previousSpikes;previousSpikes=state.spikes;
    const energy=mean(activity),left=mean(activity.slice(0,3)),right=mean(activity.slice(3));
    const lateral=(left-right)/(left+right+1e-9),winner=activity.indexOf(Math.max(...activity));
    const code=neuralCode(activity,spikeDelta),position=step*stepBeats;
    if(step%(numerator/stepBeats)===0){
      const degree=code%7,inversion=Math.abs(Math.round(lateral*10))%3;
      const chord=[degree,degree+2,degree+4].map(d=>pitchAt(d,48));
      for(let i=0;i<inversion;i++)chord[i]+=12;chord.sort((a,b)=>a-b);
      const velocity=clamp(Math.round(48+energy*100),42,96);
      for(const pitch of chord)notes.push({pitch,start:position,duration:numerator-.15,velocity,mute:0,source:'chord'});
      barsTrace.push({bar:barsTrace.length+1,degree,inversion,energy,lateral,spikes:state.spikes});
    }
    const gate=(code+winner)%5;
    if(gate<=2||step%4===0){
      const degree=(winner+code%7)%7,octave=energy>.28?12:0;
      const pitch=pitchAt(degree,60)+octave;
      const velocity=clamp(Math.round(50+energy*120+activity[winner]*45),48,116);
      const duration=[.18,.28,.38,.48][code%4];
      notes.push({pitch,start:position,duration,velocity,mute:0,source:'neural-pulse'});
    }
    if(step%(2/stepBeats)===0){
      const degree=code%7,pitch=pitchAt(degree,36);
      notes.push({pitch,start:position,duration:1.8,velocity:clamp(Math.round(52+energy*80),48,98),mute:0,source:'bass'});
    }
  }
  notes.sort((a,b)=>a.start-b.start||a.pitch-b.pitch);
  return {seed,drive,turn,tempo,numerator,bars,lengthBeats,durationSeconds:lengthBeats*60/tempo,key:'C minor',notes,barsTrace,method:'Deterministic neural readout inside a human-authored C minor pitch and timing system.'};
}
