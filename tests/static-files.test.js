import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {resolveVendorFile,resolveUiFile} from '../src/static-files.js';

const root=fileURLToPath(new URL('../',import.meta.url));

test('vendor path resolver only yields files inside ui/vendor with allowed types',()=>{
  const vendor=path.resolve(root,'ui','vendor');
  const model=resolveVendorFile(root,'/vendor/neuromechfly/model.json');
  assert.equal(model.file,path.join(vendor,'neuromechfly','model.json'));assert.equal(model.type,'application/json');
  assert.equal(resolveVendorFile(root,'/vendor/three/three.module.js').type,'text/javascript');
  assert.equal(resolveVendorFile(root,'/vendor/neuromechfly/meshes/c_thorax.stl').type,'model/stl');
  assert.equal(resolveVendorFile(root,'/vendor/fly-studio/fly-studio-neural-take-v01.glb').type,'model/gltf-binary');
  assert.equal(resolveVendorFile(root,'/vendor/SOURCE.md').type,'text/markdown; charset=utf-8');
  assert.equal(resolveVendorFile(root,'/vendor/neuromechfly/meshes/c%5fthorax.stl').file,path.join(vendor,'neuromechfly','meshes','c_thorax.stl'));
  const refused=['/vendor/../package.json','/vendor/neuromechfly/../../package.json','/vendor/%2e%2e/package.json','/vendor/neuromechfly/%2e%2e/%2e%2e/src/server.js',
    '/vendor/..%2fpackage.json','/vendor/neuromechfly\\..\\..\\package.json','/vendor/neuromechfly/..%5c..%5cpackage.json','/vendor/C:/Windows/win.ini','/vendor//etc/passwd',
    '/vendor/neuromechfly/model.json/','/vendor/neuromechfly/.hidden.js','/vendor/neuromechfly/model.json%00.txt','/vendor/neuromechfly/model.json%','/vendor/neuromechfly/viewer.html',
    '/vendor/neuromechfly/model.json5','/vendor/','/vendor','/vendors/x.js','/app.js','/vendor/neuromechfly/me shes/c_thorax.stl'];
  for(const request of refused)assert.equal(resolveVendorFile(root,request),null,request);
});

test('panel file resolver serves only plain top-level ui files',()=>{
  const ui=path.resolve(root,'ui');
  assert.deepEqual(resolveUiFile(root,'/'),{file:path.join(ui,'index.html'),type:'text/html'});
  assert.deepEqual(resolveUiFile(root,'/app.js'),{file:path.join(ui,'app.js'),type:'text/javascript'});
  assert.deepEqual(resolveUiFile(root,'/legmotion.js'),{file:path.join(ui,'legmotion.js'),type:'text/javascript'});
  assert.deepEqual(resolveUiFile(root,'/style.css'),{file:path.join(ui,'style.css'),type:'text/css'});
  for(const request of ['/package.json','/../package.json','/%2e%2e/src/server.js','/vendor/three/three.module.js','/src/server.js','/.hidden.js','/app.js/','/app%2ejs','/a\\b.js','/C:/x.js','//app.js','/app.json','/README.md','','/api/info'])
    assert.equal(resolveUiFile(root,request),null,request);
});

function rawGet(port,requestPath){
  return new Promise((resolve,reject)=>{
    const request=http.request({host:'127.0.0.1',port,path:requestPath,method:'GET'},response=>{
      const chunks=[];response.on('data',chunk=>chunks.push(chunk));
      response.on('end',()=>resolve({status:response.statusCode,type:response.headers['content-type']??'',body:Buffer.concat(chunks)}));
    });
    request.on('error',reject);request.end();
  });
}

test('the running server serves vendor files and answers traversal with 404, not an error state',async()=>{
  const port=41000+Math.floor(Math.random()*3000);
  const child=spawn(process.execPath,['src/server.js'],{cwd:root,env:{...process.env,FLY_PORT:String(port)},stdio:['ignore','pipe','pipe']});
  let log='';
  try{
    await new Promise((resolve,reject)=>{
      child.stdout.on('data',data=>{log+=data;if(log.includes('Fly Producer:'))resolve();});
      child.stderr.on('data',data=>{log+=data;});
      child.on('exit',code=>reject(new Error(`server exited ${code}\n${log}`)));
      setTimeout(()=>reject(new Error(`server start timeout\n${log}`)),25000);
    });
    let response=await rawGet(port,'/vendor/neuromechfly/model.json');
    assert.equal(response.status,200);assert.match(response.type,/application\/json/);assert.equal(JSON.parse(response.body.toString()).root,'c_thorax');
    response=await rawGet(port,'/vendor/three/three.module.js');
    assert.equal(response.status,200);assert.match(response.type,/text\/javascript/);
    response=await rawGet(port,'/vendor/three/GLTFLoader.js');
    assert.equal(response.status,200);assert.match(response.type,/text\/javascript/);assert.match(response.body.toString(),/class GLTFLoader/);
    response=await rawGet(port,'/vendor/neuromechfly/meshes/c_thorax.stl');
    assert.equal(response.status,200);assert.equal(response.type,'model/stl');assert.equal(response.body.readUInt32LE(80)*50+84,response.body.length);
    response=await rawGet(port,'/vendor/fly-studio/fly-studio-neural-take-v01.glb');
    assert.equal(response.status,200);assert.equal(response.type,'model/gltf-binary');assert.equal(response.body.subarray(0,4).toString(),'glTF');
    response=await rawGet(port,'/scene3d.js');assert.equal(response.status,200);
    response=await rawGet(port,'/blender3d.js');assert.equal(response.status,200);assert.match(response.body.toString(),/createBlenderStudio/);
    response=await rawGet(port,'/legmotion.js');assert.equal(response.status,200);assert.match(response.type,/text\/javascript/);
    response=await rawGet(port,'/app.js');assert.equal(response.status,200);
    response=await rawGet(port,'/');assert.equal(response.status,200);assert.match(response.type,/text\/html/);
    for(const bad of ['/package.json','/../src/server.js','/src/server.js','/missing-module.js'])assert.equal((await rawGet(port,bad)).status,404,bad);
    // Raw HTTP paths bypass the URL normalisation a browser would do, so these reach the server as written.
    for(const bad of ['/vendor/../package.json','/vendor/neuromechfly/../../src/server.js','/vendor/%2e%2e/package.json','/vendor/neuromechfly/%2e%2e/%2e%2e/package.json',
      '/vendor/neuromechfly/..%5c..%5cpackage.json','/vendor/neuromechfly/missing.stl','/vendor/neuromechfly/.hidden.js','/vendor/','/vendor/neuromechfly/model.json%00.txt','/ui/vendor/neuromechfly/model.json']){
      response=await rawGet(port,bad);assert.equal(response.status,404,bad);
    }
    const info=JSON.parse((await rawGet(port,'/api/info')).body.toString());
    assert.equal(info.status.error,'','vendor misses must not set the panel error');
  }finally{child.kill();}
});
