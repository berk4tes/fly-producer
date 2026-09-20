const BLACK_PITCH_CLASSES=new Set([1,3,6,8,10]);
export const isBlackKey=pitch=>BLACK_PITCH_CLASSES.has(((pitch%12)+12)%12);
export const noteStartSeconds=(note,tempo)=>note.start*60/tempo;
export const noteEndSeconds=(note,tempo)=>(note.start+note.duration)*60/tempo;

export function activeNotesAt(notes,timeSeconds,tempo){
  if(!Number.isFinite(timeSeconds)||!Number.isFinite(tempo)||tempo<=0)return [];
  return notes.filter(note=>note.visible!==false&&timeSeconds>=noteStartSeconds(note,tempo)&&timeSeconds<noteEndSeconds(note,tempo)).sort((a,b)=>a.pitch-b.pitch||a.start-b.start);
}

export function upcomingNotesAt(notes,timeSeconds,tempo,lookaheadSeconds=.18){
  if(!Number.isFinite(timeSeconds)||!Number.isFinite(tempo)||tempo<=0||lookaheadSeconds<0)return [];
  return notes.filter(note=>{const start=noteStartSeconds(note,tempo);return note.visible!==false&&start>timeSeconds&&start<=timeSeconds+lookaheadSeconds;}).sort((a,b)=>a.start-b.start||a.pitch-b.pitch);
}

export function createKeyboardLayout(notes){
  const pitches=notes.filter(note=>note.visible!==false).map(note=>note.pitch).filter(Number.isInteger),lowest=pitches.length?Math.min(...pitches):48,highest=pitches.length?Math.max(...pitches):83;
  const first=Math.max(0,Math.floor(lowest/12)*12),last=Math.min(127,Math.ceil((highest+1)/12)*12-1);
  const whiteCount=Array.from({length:last-first+1},(_,i)=>first+i).filter(pitch=>!isBlackKey(pitch)).length;
  let whitesBefore=0;const keys=[];
  for(let pitch=first;pitch<=last;pitch++){
    const black=isBlackKey(pitch);
    keys.push({pitch,black,x:(black?whitesBefore:whitesBefore+.5)/whiteCount,width:(black ? .62 : 1)/whiteCount});
    if(!black)whitesBefore++;
  }
  return {first,last,whiteCount,keys};
}
