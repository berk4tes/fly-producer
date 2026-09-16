import fs from 'node:fs';
import path from 'node:path';
import {FEATURE_NAMES} from './readout.js';

const filePattern=/^neural-composition-\d+\.json$/;
export function readComposition(directory,file) {
  if(typeof file!=='string'||!filePattern.test(file))throw new Error('Choose a saved neural composition.');
  const target=path.join(directory,file),stat=fs.lstatSync(target);
  if(!stat.isFile()||stat.isSymbolicLink()||stat.size>20*1024*1024)throw new Error('Unsupported composition file.');
  const data=JSON.parse(fs.readFileSync(target,'utf8'));
  if(!['circuit','shuffled','random','fixed'].includes(data.condition)||!['raw','scored'].includes(data.style)||
    !Number.isInteger(data.seed)||!Number.isFinite(data.tempo)||data.tempo<40||data.tempo>300||
    !Number.isFinite(data.lengthBeats)||data.lengthBeats<=0||data.lengthBeats>192||
    !Number.isFinite(data.drive)||data.drive<0||data.drive>1||!Number.isFinite(data.turn)||Math.abs(data.turn)>1||
    !Array.isArray(data.notes)||data.notes.length>4000||!data.timeline?.frames?.length||data.timeline.frames.length>6000||data.timeline.frameMs!==50)
    throw new Error('This saved take has no supported note/automation timeline. Generate a new loop.');
  for(const n of data.notes)if(!Number.isInteger(n.pitch)||n.pitch<0||n.pitch>127||!Number.isFinite(n.start)||n.start<0||n.start>=data.lengthBeats||!Number.isFinite(n.duration)||n.duration<=0||!Number.isFinite(n.velocity)||n.velocity<1||n.velocity>127||![0,1,false,true].includes(n.mute))throw new Error('Invalid saved MIDI notes.');
  for(const [index,frame] of data.timeline.frames.entries()){
    if(Math.abs(frame.time-index*.05)>1e-6||!Number.isFinite(frame.spikes)||!Array.isArray(frame.activity)||frame.activity.length!==6||!frame.activity.every(Number.isFinite)||
      !FEATURE_NAMES.every(name=>Number.isFinite(frame.raw?.[name])&&Number.isFinite(frame.normalized?.[name])&&frame.normalized[name]>=0&&frame.normalized[name]<=1)||
      (frame.nodes!==null&&(typeof frame.nodes!=='string'||Buffer.from(frame.nodes,'base64').length!==1045)))throw new Error('Invalid saved activity timeline.');
  }
  const expectedFrames=Math.ceil(data.lengthBeats*60000/data.tempo/50-1e-7);
  if(data.timeline.frames.length!==expectedFrames)throw new Error('Saved timeline length does not match its clip.');
  // Early raw-mode files were written before their scored harmonic metadata was
  // removed. Keep those takes playable, but never claim that raw mode made chords.
  if(data.style==='raw'){
    data.chordEvents=[];
    data.statistics={...(data.statistics??{}),chordCount:0,chordLengths:[],distinctChordLengths:0,degrees:[],distinctDegrees:0};
  }
  return data;
}
export function listCompositions(directory) {
  if(!fs.existsSync(directory))return [];
  return fs.readdirSync(directory).filter(name=>filePattern.test(name)).sort().reverse().slice(0,100).flatMap(file=>{
    try{const d=readComposition(directory,file);return [{file,condition:d.condition,style:d.style,seed:d.seed,notes:d.notes.length,durationSeconds:d.lengthBeats*60/d.tempo,created:new Date(Number(file.match(/\d+/)[0])).toISOString()}];}
    catch{return [];}
  });
}
