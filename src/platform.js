import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const MINIMUM_NODE='22.12.0';

export function versionAtLeast(actual,minimum=MINIMUM_NODE){
  const parts=value=>String(value).replace(/^v/,'').split('.').map(part=>Number.parseInt(part,10)||0);
  const a=parts(actual),b=parts(minimum);
  for(let i=0;i<Math.max(a.length,b.length);i++){
    if((a[i]??0)!==(b[i]??0))return (a[i]??0)>(b[i]??0);
  }
  return true;
}

export function defaultAbletonUserLibrary({platform=process.platform,home=os.homedir(),paths=path}={}){
  if(platform==='darwin')return paths.join(home,'Music','Ableton','User Library');
  if(platform==='win32')return paths.join(home,'Documents','Ableton','User Library');
  return null;
}

export function platformReport(root,{platform=process.platform,arch=process.arch,home=os.homedir(),node=process.versions.node,paths=path}={}){
  const userLibrary=defaultAbletonUserLibrary({platform,home,paths});
  const abletonOsc=userLibrary?paths.join(userLibrary,'Remote Scripts','AbletonOSC'):null;
  const localConfig=paths.join(root,'config','local.json');
  const requiredAssets=[
    paths.join(root,'ui','vendor','three','three.module.js'),
    paths.join(root,'ui','vendor','neuromechfly','model.json'),
    paths.join(root,'vendor','fly-lab','data','locomotor_circuit.json')
  ];
  return {
    node:{version:node,minimum:MINIMUM_NODE,ok:versionAtLeast(node)},
    platform,arch,
    supported:platform==='darwin'||platform==='win32',
    paths:{userLibrary,abletonOsc,localConfig},
    checks:{
      localConfig:fs.existsSync(localConfig),
      abletonOsc:!!abletonOsc&&fs.existsSync(abletonOsc),
      assets:requiredAssets.every(file=>fs.existsSync(file))
    },
    requirements:'Node only. AbletonOSC is required for Live output; no MIDI driver is needed.'
  };
}

export function createOperatorConfig(root){
  const source=path.join(root,'config','operator-example.json');
  const target=path.join(root,'config','local.json');
  if(!fs.existsSync(source))throw new Error(`Operator example config not found: ${source}`);
  try{fs.copyFileSync(source,target,fs.constants.COPYFILE_EXCL);}
  catch(error){
    if(error.code==='EEXIST')throw new Error(`Local config already exists; nothing was overwritten: ${target}`);
    throw error;
  }
  return target;
}
