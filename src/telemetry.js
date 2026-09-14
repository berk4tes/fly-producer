import fs from 'node:fs';
import path from 'node:path';
import {performance} from 'node:perf_hooks';
export class TakeLog{
  constructor(directory,metadata){
    fs.mkdirSync(directory,{recursive:true});
    this.id='EXP-001_'+new Date().toISOString().replaceAll(':','-').replaceAll('.','-');
    this.path=path.join(directory,this.id+'.jsonl');
    this.fd=fs.openSync(this.path,'wx');this.start=performance.now();this.seq=0;
    this.write('session',{schemaVersion:1,utc:new Date().toISOString(),...metadata});
  }
  write(event,data={}){if(this.fd===null)return;fs.writeSync(this.fd,JSON.stringify({takeId:this.id,seq:this.seq++,monotonicMs:performance.now()-this.start,event,...data})+'\n');}
  close(){if(this.fd!==null){this.write('end');fs.closeSync(this.fd);this.fd=null;}}
}
