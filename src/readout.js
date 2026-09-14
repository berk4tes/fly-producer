const clamp=(value,low=0,high=1)=>Math.min(high,Math.max(low,value));
const mean=values=>values.reduce((sum,value)=>sum+value,0)/Math.max(1,values.length);
const quantile=(values,q)=>{
  if(!values.length)return 0;
  const sorted=[...values].sort((a,b)=>a-b),position=(sorted.length-1)*q;
  const lower=Math.floor(position),upper=Math.ceil(position),mix=position-lower;
  return sorted[lower]*(1-mix)+sorted[upper]*mix;
};

export const FEATURE_NAMES=Object.freeze(['LF','LM','LH','RF','RM','RH','energy','lr','hindFront','burst']);
export const DEFAULT_FEATURES=Object.freeze(['energy','lr','hindFront']);
const defaults={LF:[0,.35],LM:[0,.35],LH:[0,.55],RF:[0,.35],RM:[0,.35],RH:[0,.35],energy:[0,.35],lr:[-.5,.5],hindFront:[-.35,.35],burst:[0,1]};

export function extractFeatures(state,previous=null){
  const activity=state.activity;
  if(!Array.isArray(activity)||activity.length!==6||!activity.every(Number.isFinite))throw new TypeError('Six finite motor activities are required');
  const left=mean(activity.slice(0,3)),right=mean(activity.slice(3));
  const energy=mean(activity),lr=(left-right)/(left+right+1e-9);
  const hindFront=mean([activity[2],activity[5]])-mean([activity[0],activity[3]]);
  let burst=0,spikeRate=0;
  if(previous&&state.time>previous.time){
    const dt=state.time-previous.time;
    spikeRate=Math.max(0,(state.spikes-previous.spikes)/dt);
    const priorRate=previous._spikeRate??spikeRate;
    const activityRise=Math.max(0,energy-mean(previous.activity));
    burst=clamp(activityRise*12+Math.max(0,spikeRate-priorRate)/50000);
  }
  return {raw:{LF:activity[0],LM:activity[1],LH:activity[2],RF:activity[3],RM:activity[4],RH:activity[5],energy,lr,hindFront,burst},spikeRate};
}

export class AdaptiveReadout{
  constructor({windowSize=200,minSamples=20,minWidth=.05,smoothing=.28}={}){Object.assign(this,{windowSize,minSamples,minWidth,smoothing});this.reset();}
  reset(){this.histories=Object.fromEntries(FEATURE_NAMES.map(name=>[name,[]]));this.smoothed=Object.fromEntries(FEATURE_NAMES.map(name=>[name,.5]));this.previous=null;}
  update(state){
    const enrichedPrevious=this.previous?{...this.previous,_spikeRate:this.previousSpikeRate}:null;
    const {raw,spikeRate}=extractFeatures(state,enrichedPrevious);this.previous=state;this.previousSpikeRate=spikeRate;
    const normalized={},bounds={};
    for(const name of FEATURE_NAMES){
      const history=this.histories[name];history.push(raw[name]);if(history.length>this.windowSize)history.shift();
      let [low,high]=defaults[name];
      if(history.length>=this.minSamples){low=quantile(history,.05);high=quantile(history,.95);const center=(low+high)/2;if(high-low<this.minWidth){low=center-this.minWidth/2;high=center+this.minWidth/2;}}
      const target=clamp((raw[name]-low)/(high-low));
      this.smoothed[name]+=this.smoothing*(target-this.smoothed[name]);normalized[name]=this.smoothed[name];bounds[name]={low,high};
    }
    return {raw,normalized,bounds};
  }
}

export function changedEnough(previous,next,deadband=.003){return previous===undefined||Math.abs(previous-next)>=deadband;}
