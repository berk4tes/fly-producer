import test from 'node:test';
import assert from 'node:assert/strict';
import dgram from 'node:dgram';
import {AbletonOSC,encodeOSC,decodeOSC} from '../src/osc.js';
import {parameterValue,shapeControl,smoothControl} from '../src/mapping.js';
test('OSC bytes match the protocol, including Unicode and float values',()=>{
  assert.equal(encodeOSC('/x',[1]).toString('hex'),'2f7800002c69000000000001');
  const m=decodeOSC(encodeOSC('/test',[0,-3,.25,'Atēş']));assert.deepEqual(m,{address:'/test',args:[0,-3,.25,'Atēş']});
  assert.throws(()=>decodeOSC(Buffer.from('/bad')));assert.throws(()=>encodeOSC('/bad',[NaN]));
});
test('mapping respects device range and rejects invalid limits',()=>{
  assert.equal(parameterValue(.5,{min:100,max:2100,low:.2,high:.8}),1100);
  assert.equal(parameterValue(.25,{min:0,max:1,low:0,high:1,curve:'smooth'}),.15625);
  assert.equal(shapeControl(.5,'smooth'),.5);
  const moved=smoothControl(.2,.8,50,450);assert.ok(moved>.2&&moved<.3);
  assert.equal(smoothControl(undefined,.8,Infinity,450),.8);
  assert.throws(()=>parameterValue(.5,{min:0,max:1,low:.9,high:.1}));
  assert.throws(()=>shapeControl(.5,'hard'));
});
test('OSC can receive replies from a separate UDP peer and times out without one',async()=>{
  const peer=dgram.createSocket('udp4');await new Promise(r=>peer.bind(0,'127.0.0.1',r));
  const client=new AbletonOSC({port:peer.address().port,responsePort:0,timeout:100});await client.open();
  peer.on('message',packet=>{const m=decodeOSC(packet);if(m.address==='/live/test')peer.send(encodeOSC('/live/test',['ok']),client.socket.address().port,'127.0.0.1');});
  try{assert.equal(await client.ping(),true);await assert.rejects(client.query('/no/reply'),/did not reply/);}finally{client.close();peer.close();}
});
test('a busy response port can be retried after its owner closes',async()=>{
  const owner=dgram.createSocket('udp4');await new Promise(r=>owner.bind(0,'127.0.0.1',r));
  const client=new AbletonOSC({responsePort:owner.address().port});
  await assert.rejects(client.open(),{code:'EADDRINUSE'});assert.equal(client.socket,null);
  await new Promise(r=>owner.close(r));await client.open();assert.ok(client.socket);client.close();
});
