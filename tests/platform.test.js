import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {MINIMUM_NODE,versionAtLeast,defaultAbletonUserLibrary,platformReport,createOperatorConfig} from '../src/platform.js';

const root=fileURLToPath(new URL('../',import.meta.url));

test('Node requirement comparison handles the supported boundary',()=>{
  assert.equal(MINIMUM_NODE,'22.12.0');
  assert.equal(versionAtLeast('22.12.0'),true);
  assert.equal(versionAtLeast('v22.11.9'),false);
  assert.equal(versionAtLeast('23.0.0'),true);
});

test('Ableton User Library defaults match Windows and macOS conventions',()=>{
  assert.equal(defaultAbletonUserLibrary({platform:'darwin',home:'/Users/ates',paths:path.posix}),'/Users/ates/Music/Ableton/User Library');
  assert.equal(defaultAbletonUserLibrary({platform:'win32',home:'C:\\Users\\ates',paths:path.win32}),'C:\\Users\\ates\\Documents\\Ableton\\User Library');
  assert.equal(defaultAbletonUserLibrary({platform:'linux',home:'/home/ates',paths:path.posix}),null);
});

test('doctor report finds the tracked portable assets',()=>{
  const report=platformReport(root);
  assert.equal(report.node.ok,true);
  assert.equal(report.supported,true);
  assert.equal(report.checks.assets,true);
});

test('Operator setup creates local config once and never overwrites it',()=>{
  const directory=fs.mkdtempSync(path.join(os.tmpdir(),'fly-producer-setup-'));
  try{
    fs.mkdirSync(path.join(directory,'config'));
    fs.writeFileSync(path.join(directory,'config','operator-example.json'),'{"mappings":[]}\n');
    const target=createOperatorConfig(directory);
    assert.equal(fs.readFileSync(target,'utf8'),'{"mappings":[]}\n');
    assert.throws(()=>createOperatorConfig(directory),/nothing was overwritten/);
  }finally{fs.rmSync(directory,{recursive:true,force:true});}
});

test('macOS command files keep Unix line endings after a Windows checkout',()=>{
  for(const file of ['Start Fly Producer.command','scripts/install-abletonosc-macos.command']){
    const content=fs.readFileSync(path.join(root,file),'utf8');
    assert.ok(content.startsWith('#!/bin/zsh\n'),file);
    assert.equal(content.includes('\r'),false,file);
  }
});
