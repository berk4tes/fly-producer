export const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
export function parameterValue(normalized,mapping){
  for(const k of ['min','max','low','high'])if(!Number.isFinite(mapping[k]))throw new TypeError('Invalid parameter range');
  if(!Number.isFinite(normalized)||mapping.max<=mapping.min||mapping.low<0||mapping.high>1||mapping.low>=mapping.high)throw new RangeError('Invalid mapping');
  const fraction=mapping.low+clamp(normalized)*(mapping.high-mapping.low);
  return mapping.min+fraction*(mapping.max-mapping.min);
}
export function validIndex(n){return Number.isInteger(n)&&n>=0;}
