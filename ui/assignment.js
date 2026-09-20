// Which leg plays which note, and where the body stands while it does. Pure module, testable in Node.
// Everything here is a human-designed mapping layer: the notes come from the rendered take, the legs
// are chosen by reach, and a note no leg can reach is marked "no-leg" rather than faked.
import {noteStartSeconds,noteEndSeconds} from './performance.js';

export const LEGS=Object.freeze(['lf','lm','lh','rf','rm','rh']);
export const LEG_COLORS=Object.freeze({lf:0x81e8c5,lm:0x5bb8ff,lh:0xb48cff,rf:0xffc857,rm:0xff8a5b,rh:0xff5d8f});
export const NO_LEG_COLOR=0xff3b5c;

// Standing envelope per leg and the neutral foot position, millimetres in the body frame, copied from
// docs/3D-REACH.md (six proximal joints within ±60° of neutral, foot kept on the floor). It is a design
// choice, not model data. tests/assignment.test.js regenerates it from the vendored model and fails if
// these numbers drift.
export const STANDING_ENVELOPE=Object.freeze({
  lf:{x:[-1.13,2.18],y:[-1.65,1.98],foot:[1.35,1.05]},
  lm:{x:[-1.77,1.84],y:[-1.17,2.09],foot:[.28,1.50]},
  lh:{x:[-2.47,1.28],y:[-1.01,2.23],foot:[-1.51,1.04]},
  rf:{x:[-1.14,2.22],y:[-1.96,1.59],foot:[1.35,-1.05]},
  rm:{x:[-1.98,1.74],y:[-2.16,1.12],foot:[.28,-1.50]},
  rh:{x:[-2.50,1.26],y:[-2.23,.98],foot:[-1.51,-1.04]}
});

// Body motion: slides along y only, toward the centre of the keys that are sounding or about to sound.
export const BODY=Object.freeze({maxSpeed:10,maxAccel:45,lookahead:.25,dt:.02,settle:.5}); // mm/s, mm/s², s, s, s
export const LEG_GAP=.1; // seconds a leg needs between releasing one key and pressing the next
// A leg that released a key less than `window` seconds ago costs up to `weight × window` mm extra,
// so consecutive notes alternate legs the way hands alternate instead of one side taking every tie.
export const LEG_FATIGUE=Object.freeze({window:.6,weight:.5});

const inside=(box,x,y)=>x>=box.x[0]&&x<=box.x[1]&&y>=box.y[0]&&y<=box.y[1];
const isMelody=note=>note.source==='melody'||note.source==='melody-echo';

export function planBody(notes,tempo,keyboard,{maxSpeed=BODY.maxSpeed,maxAccel=BODY.maxAccel,lookahead=BODY.lookahead,dt=BODY.dt}={}){
  const events=notes.filter(note=>note.physical!==false).map(note=>({start:noteStartSeconds(note,tempo),end:noteEndSeconds(note,tempo),melody:isMelody(note),y:keyboard.byPitch.get(note.pitch)?.contact[1]??0}));
  const duration=events.length?Math.max(...events.map(event=>event.end))+BODY.settle:0;
  const steps=Math.max(1,Math.ceil(duration/dt)+1),y=new Float64Array(steps),half=keyboard.width/2;
  let current=0,velocity=0,min=0,max=0;
  for(let k=0;k<steps;k++){
    const t=k*dt,relevant=events.filter(event=>event.start<=t+lookahead&&event.end>t);
    // The melody leads: the body goes where the line is, so chord tones are reached when they lie near
    // it, instead of parking between the bass and the melody and reaching neither.
    const lead=relevant.filter(event=>event.melody),focus=lead.length?lead:relevant;
    const target=focus.length?Math.max(-half,Math.min(half,focus.reduce((sum,event)=>sum+event.y,0)/focus.length)):0;
    // Critically damped steering, with explicit velocity and acceleration limits. The previous
    // speed-clamp reversed direction in one frame whenever the musical focus jumped.
    const acceleration=Math.max(-maxAccel,Math.min(maxAccel,(target-current)*70-velocity*15));
    velocity=Math.max(-maxSpeed,Math.min(maxSpeed,velocity+acceleration*dt));
    current+=velocity*dt;
    y[k]=current;min=Math.min(min,current);max=Math.max(max,current);
  }
  return {dt,y,maxSpeed,maxAccel,lookahead,minY:min,maxY:max,maxSlide:max-min};
}

export function evalBody(plan,t){
  if(!plan||!plan.y.length)return 0;
  const position=t/plan.dt;
  if(!(position>0))return plan.y[0];
  const index=Math.floor(position);
  if(index>=plan.y.length-1)return plan.y[plan.y.length-1];
  const fraction=position-index;
  return plan.y[index]*(1-fraction)+plan.y[index+1]*fraction;
}

// Deterministic greedy assignment in time order. Within one instant, melody first, then louder, then
// higher. A leg is eligible only if the key's contact point stays inside that leg's standing envelope
// for the whole time the foot needs it: from the start of its approach until the note ends, sampled
// against where the body is at each moment. Checking only the start let the sliding body drag held
// chord keys out of reach, measured at up to 4 mm of foot error. Among free eligible legs the one whose
// neutral foot is nearest the key wins. A leg is never given two overlapping notes and keeps LEG_GAP
// between releasing one key and pressing the next. When the composition carries a winning motor
// channel, that physical leg gets first refusal: the animation then preserves the neural event's
// identity instead of recolouring it through a second nearest-foot decision.
export const REACH_CHECK=Object.freeze({lead:.14,step:.04}); // s before start the foot must already reach; sample spacing
export function assignLegs(notes,tempo,keyboard,plan,{envelope=STANDING_ENVELOPE,gap=LEG_GAP,fatigue=LEG_FATIGUE,reach=REACH_CHECK}={}){
  const order=notes.map((note,index)=>({note,index,start:noteStartSeconds(note,tempo),end:noteEndSeconds(note,tempo)}))
    .sort((a,b)=>a.start-b.start||(isMelody(b.note)-isMelody(a.note))||((b.note.velocity??0)-(a.note.velocity??0))||(b.note.pitch-a.note.pitch)||(a.index-b.index));
  const busy=Object.fromEntries(LEGS.map(leg=>[leg,[]])),lastRelease={},legs=new Array(notes.length),reasons={};
  const record=(index,entry)=>{legs[index]=entry;reasons[entry.reason]=(reasons[entry.reason]??0)+1;};
  for(const {note,index,start,end} of order){
    if(note.physical===false){record(index,{leg:null,reason:'nonphysical'});continue;}
    const key=keyboard.byPitch.get(note.pitch);
    if(!key){record(index,{leg:null,reason:'no-key'});continue;}
    const x=key.contact[0],from=Math.max(0,start-reach.lead),offsets=[];
    for(let t=from;t<end;t+=reach.step)offsets.push(key.contact[1]-evalBody(plan,t));
    offsets.push(key.contact[1]-evalBody(plan,end));
    const y=key.contact[1]-evalBody(plan,start);
    const eligible=LEGS.filter(leg=>offsets.every(offset=>inside(envelope[leg],x,offset)));
    if(!eligible.length){record(index,{leg:null,reason:'unreachable'});continue;}
    const free=eligible.filter(leg=>busy[leg].every(([s,e])=>start>=e+gap||end+gap<=s));
    if(!free.length){record(index,{leg:null,reason:'no-free-leg'});continue;}
    const winner=typeof note.winner==='string'?note.winner.toLowerCase():null;
    const ranked=free.map(candidate=>{
        const last=lastRelease[candidate],recent=last===undefined?0:Math.max(0,fatigue.window-(start-last));
        return {candidate,cost:Math.abs(envelope[candidate].foot[1]-y)+.25*Math.abs(envelope[candidate].foot[0]-x)+fatigue.weight*recent};
      }).sort((a,b)=>a.cost-b.cost||LEGS.indexOf(a.candidate)-LEGS.indexOf(b.candidate));
    const winningCandidate=ranked.find(entry=>entry.candidate===winner);
    // Keep neural identity when it remains a physically natural choice. A distant winner can be
    // envelope-valid yet force the local IK solver into a folded pose, so reach quality wins there.
    const leg=winningCandidate&&winningCandidate.cost<=ranked[0].cost+.35?winner:ranked[0].candidate;
    busy[leg].push([start,end]);lastRelease[leg]=Math.max(lastRelease[leg]??-Infinity,end);
    record(index,{leg,reason:'ok',start,end});
  }
  const assigned=legs.filter(entry=>entry.leg).length,physicalNotes=notes.filter(note=>note.physical!==false).length;
  return {legs,stats:{notes:physicalNotes,totalNotes:notes.length,hidden:notes.length-physicalNotes,assigned,noLeg:physicalNotes-assigned,noLegShare:physicalNotes?(physicalNotes-assigned)/physicalNotes:0,reasons}};
}
