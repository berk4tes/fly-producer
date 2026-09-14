import dgram from 'node:dgram';
import {EventEmitter} from 'node:events';

function paddedString(value){
  if(typeof value!=='string'||value.includes('\0'))throw new TypeError('Invalid OSC string');
  const raw=Buffer.from(value+'\0');const out=Buffer.alloc(Math.ceil(raw.length/4)*4);raw.copy(out);return out;
}
export function encodeOSC(address,args=[]){
  if(!address.startsWith('/'))throw new TypeError('OSC address must start with /');
  let tags=',';const values=[];
  for(const arg of args){
    if(typeof arg==='string'){tags+='s';values.push(paddedString(arg));}
    else if(typeof arg==='number'&&Number.isFinite(arg)){
      const b=Buffer.alloc(4);
      if(Number.isInteger(arg)&&arg>=-2147483648&&arg<=2147483647){tags+='i';b.writeInt32BE(arg);}
      else {tags+='f';b.writeFloatBE(arg);if(!Number.isFinite(b.readFloatBE()))throw new RangeError('OSC float overflow');}
      values.push(b);
    }else throw new TypeError('OSC supports finite numbers and strings');
  }
  return Buffer.concat([paddedString(address),paddedString(tags),...values]);
}
export function decodeOSC(buffer){
  let offset=0;
  const string=()=>{const end=buffer.indexOf(0,offset);if(end<0)throw new Error('Truncated OSC string');const s=buffer.toString('utf8',offset,end);offset=Math.ceil((end+1)/4)*4;if(offset>buffer.length)throw new Error('Truncated OSC padding');return s;};
  const address=string();
  if(!address.startsWith('/'))throw new Error('Unsupported OSC packet');
  const tags=string();if(!tags.startsWith(','))throw new Error('Missing OSC type tags');
  const args=[];
  for(const t of tags.slice(1)){
    if(t==='s'){args.push(string());continue;}
    if(t==='T'||t==='F'){args.push(t==='T');continue;}
    if(t==='N'){args.push(null);continue;}
    const size=t==='d'?8:4;
    if(!['i','f','d'].includes(t)||offset+size>buffer.length)throw new Error('Unsupported or truncated OSC argument');
    args.push(t==='i'?buffer.readInt32BE(offset):t==='f'?buffer.readFloatBE(offset):buffer.readDoubleBE(offset));offset+=size;
  }
  return {address,args};
}

export class AbletonOSC extends EventEmitter {
  constructor({port=11000,responsePort=11001,timeout=1800}={}){
    super();this.port=port;this.responsePort=responsePort;this.timeout=timeout;this.pending=[];this.queue=Promise.resolve();this.lastReply=0;
  }
  async open(){
    if(this.socket)return;
    this.socket=dgram.createSocket('udp4');
    this.socket.on('message',(packet,remote)=>{
      if(remote.address!=='127.0.0.1')return;
      let msg;try{msg=decodeOSC(packet);}catch{return;}
      this.lastReply=Date.now();this.emit('message',msg);
      if(msg.address==='/live/error'){for(const p of [...this.pending])p.reject(new Error(String(msg.args[0])));return;}
      const p=this.pending.find(p=>p.address===msg.address&&p.prefix.every((v,i)=>msg.args[i]===v));
      if(p)p.resolve(msg.args);
    });
    try{
      await new Promise((resolve,reject)=>{this.socket.once('error',reject);this.socket.bind(this.responsePort,'127.0.0.1',()=>{this.socket.off('error',reject);resolve();});});
    }catch(error){this.socket.close();this.socket=null;throw error;}
    this.socket.on('error',error=>{for(const p of [...this.pending])p.reject(error);this.emit('connectionError',error);});
  }
  send(address,args=[]){
    if(!this.socket)throw new Error('OSC socket is closed');
    const data=encodeOSC(address,args);this.socket.send(data,this.port,'127.0.0.1');
  }
  query(address,args=[],prefix=[]){
    const run=()=>new Promise((resolve,reject)=>{
      const cleanup=()=>{clearTimeout(timer);this.pending=this.pending.filter(p=>p!==pending);};
      const pending={address,prefix,resolve:a=>{cleanup();resolve(a);},reject:e=>{cleanup();reject(e);}};
      const timer=setTimeout(()=>pending.reject(new Error('Ableton did not reply. Select AbletonOSC in Live Settings → Tempo & MIDI.')),this.timeout);
      this.pending.push(pending);try{this.send(address,args);}catch(e){pending.reject(e);}
    });
    const result=this.queue.then(run,run);this.queue=result.catch(()=>{});return result;
  }
  async ping(){const result=await this.query('/live/test');if(result[0]!=='ok')throw new Error('Unexpected AbletonOSC response');return true;}
  async inventory(){
    await this.ping();
    const names=await this.query('/live/song/get/track_names');const tracks=[];
    for(let track=0;track<names.length;track++){
      const deviceNames=(await this.query('/live/track/get/devices/name',[track],[track])).slice(1);
      const devices=[];
      for(let device=0;device<deviceNames.length;device++){
        const props={};for(const prop of ['name','min','max','value','is_quantized'])props[prop]=(await this.query('/live/device/get/parameters/'+prop,[track,device],[track,device])).slice(2);
        devices.push({index:device,name:deviceNames[device],parameters:props.name.map((name,index)=>({index,name,min:props.min[index],max:props.max[index],value:props.value[index],quantized:!!props.is_quantized[index]}))});
      }
      tracks.push({index:track,name:names[track],devices});
    }
    return tracks;
  }
  close(){for(const p of [...this.pending])p.reject(new Error('OSC connection closed'));this.socket?.close();this.socket=null;}
}
