// Use Live's clip position (quarter-note beats), never elapsed time since sending fire.
// UDP/Live API updates are not sample accurate; each frame records the position actually observed.
export class ClipTimelineClock {
  constructor({tempo,frameMs,frameCount,lengthBeats}) {
    Object.assign(this,{tempo,frameMs,frameCount,lengthBeats});
    this.started=false;this.index=-1;this.previousBeat=-1;
  }
  update({playing,triggered=false,position=0}) {
    if(!playing||triggered)return {phase:this.started?'stopped':'waiting',index:this.index};
    if(!Number.isFinite(position)||position<0)throw new Error('Invalid clip position from Live');
    if(position>=this.lengthBeats||position+.01<this.previousBeat)return {phase:'ended',index:this.index};
    this.started=true;this.previousBeat=position;
    this.index=Math.min(this.frameCount-1,Math.floor(position*60000/this.tempo/this.frameMs));
    return {phase:'playing',index:this.index,position};
  }
}

// Live can reorder notes and round their timing to float32. Compare content, not just count.
export function notesMatch(expected,response) {
  const fields=['pitch','start','duration','velocity','mute'];
  if(!Array.isArray(response)||(response.length-2)!==expected.length*5)return false;
  const rows=[];
  for(let i=2;i<response.length;i+=5)rows.push(response.slice(i,i+5).map(Number));
  const sort=(a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2]||a[3]-b[3]||a[4]-b[4];
  const wanted=expected.map(note=>fields.map(field=>Number(note[field]))).sort(sort);
  rows.sort(sort);
  return wanted.every((row,i)=>row.every((value,j)=>Number.isFinite(value)&&Math.abs(value-rows[i][j])<1e-4));
}
