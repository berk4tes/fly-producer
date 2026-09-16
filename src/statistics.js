export function quantile(values,q) {
  if(!values.length)return null;
  if(!Number.isFinite(q)||q<0||q>1)throw new RangeError('Quantile must be in 0..1');
  const sorted=[...values].sort((a,b)=>a-b),position=(sorted.length-1)*q;
  const lower=Math.floor(position),mix=position-lower;
  return sorted[lower]*(1-mix)+sorted[Math.ceil(position)]*mix;
}
