export const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
export function shapeControl(normalized,curve='linear'){
  if(!Number.isFinite(normalized))throw new RangeError('Invalid control value');
  const value=clamp(normalized);
  if(curve==='linear')return value;
  if(curve==='smooth')return value*value*(3-2*value);
  if(curve==='soft')return Math.sqrt(value);
  throw new RangeError('Unsupported control curve');
}

// A causal one-pole slew limiter for live parameter motion. Musical notes remain on Live's clock;
// only synth-control changes are slowed so a 50 ms neural frame cannot make a zippery parameter jump.
export function smoothControl(previous,target,dtMs,smoothingMs=0){
  if(!Number.isFinite(target)||(dtMs!==Infinity&&(!Number.isFinite(dtMs)||dtMs<0))||!Number.isFinite(smoothingMs)||smoothingMs<0)throw new RangeError('Invalid smoothing');
  const next=clamp(target);
  if(previous===undefined||previous===null||!Number.isFinite(previous)||smoothingMs===0||dtMs===Infinity)return next;
  return previous+(next-previous)*(1-Math.exp(-dtMs/smoothingMs));
}

export function parameterValue(normalized,mapping){
  for(const k of ['min','max','low','high'])if(!Number.isFinite(mapping[k]))throw new TypeError('Invalid parameter range');
  if(!Number.isFinite(normalized)||mapping.max<=mapping.min||mapping.low<0||mapping.high>1||mapping.low>=mapping.high)throw new RangeError('Invalid mapping');
  const fraction=mapping.low+shapeControl(normalized,mapping.curve??'linear')*(mapping.high-mapping.low);
  return mapping.min+fraction*(mapping.max-mapping.min);
}
export function validIndex(n){return Number.isInteger(n)&&n>=0;}
