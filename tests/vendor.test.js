import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url)),vendor=path.join(root,'ui','vendor');

// SOURCE.md is the single record of what was vendored; every row must still match the bytes on disk.
function manifest(){
  const rows=[];
  for(const line of fs.readFileSync(path.join(vendor,'SOURCE.md'),'utf8').split(/\r?\n/)){
    const match=/^\| (\S+) \| (\S+) \| (\d+) \| ([0-9a-f]{40}) \| ([0-9a-f]{64}) \| (\S+) \|$/.exec(line);
    if(match)rows.push({file:match[1],upstream:match[2],bytes:Number(match[3]),blob:match[4],sha256:match[5],license:match[6]});
  }
  return rows;
}

test('every vendored NeuroMechFly and three.js file keeps the sha256 recorded in SOURCE.md',()=>{
  const rows=manifest();
  assert.equal(rows.length,49);
  assert.equal(rows.filter(row=>row.file.endsWith('.stl')).length,39);
  for(const row of rows){
    const bytes=fs.readFileSync(path.join(vendor,row.file));
    assert.equal(bytes.length,row.bytes,row.file);
    assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),row.sha256,row.file);
    assert.equal(crypto.createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex'),row.blob,`${row.file} git blob`);
    assert.ok(['MIT','Apache-2.0','notice'].includes(row.license),row.file);
  }
  const source=fs.readFileSync(path.join(vendor,'SOURCE.md'),'utf8');
  assert.match(source,/152506d3471646f009480c81f34aefbaec29a6e5/);
  assert.match(fs.readFileSync(path.join(vendor,'three','VERSION.txt'),'utf8'),/three@0\.169\.0/);
  assert.match(fs.readFileSync(path.join(vendor,'three','three.module.js'),'utf8').slice(0,400),/REVISION = '169'/);
});

test('no vendored file outside the manifest, and licenses travel with the code',()=>{
  const listed=new Set(manifest().map(row=>row.file));
  const walk=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(entry=>entry.isDirectory()?walk(path.join(dir,entry.name)):[path.relative(vendor,path.join(dir,entry.name)).replaceAll('\\','/')]);
  const onDisk=walk(vendor).filter(file=>file!=='SOURCE.md');
  assert.deepEqual(onDisk.sort(),[...listed].sort());
  assert.ok(listed.has('neuromechfly/LICENSE')&&listed.has('neuromechfly/NOTICE')&&listed.has('ATTRIBUTION.txt'));
  assert.match(fs.readFileSync(path.join(vendor,'neuromechfly','NOTICE'),'utf8'),/Apache License, Version 2\.0/);
  assert.match(fs.readFileSync(path.join(vendor,'neuromechfly','LICENSE'),'utf8'),/MIT License/);
});
