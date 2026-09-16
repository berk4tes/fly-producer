import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {loadVendoredModel,measureLegReach,measureStandingReach,openLimitDofs,openLimitDetail,effectiveLimitDeg,legDofs,tipOffset,chainLength,LEGS} from '../src/reach.js';
import {validateFK,neutralPoseRad,segmentTransforms} from '../ui/vendor/neuromechfly/fk.js';

const root=fileURLToPath(new URL('../',import.meta.url));
const assets=loadVendoredModel(root);

test('the vendored model loads in Node, passes the FK self-test and has six 24-DOF legs',()=>{
  const {model,vertices}=assets;
  assert.equal(model.root,'c_thorax');assert.equal(model.segments.length,69);assert.equal(model.dofs.length,204);
  assert.ok(validateFK(model)<1e-5);
  assert.equal(Object.keys(vertices).length,model.segments.length);
  for(const leg of LEGS){
    assert.equal(legDofs(model,leg).length,24,leg);
    const biological=legDofs(model,leg,{biologicalOnly:true}).length;
    assert.ok(biological>=6&&biological<24,`${leg} biological DOFs ${biological}`);
    assert.ok(vertices[`${leg}_tarsus5`].length%9===0);
  }
  const transforms=segmentTransforms(model,neutralPoseRad(model));
  for(const leg of LEGS)assert.ok(transforms[`${leg}_tarsus5`][11]<.35,`${leg} stands near the floor in neutral`);
});

test('claw tip offsets are real mesh extents and the chain length bounds every sampled reach',()=>{
  const {model,vertices}=assets;
  for(const leg of LEGS){
    const tip=tipOffset(vertices[`${leg}_tarsus5`]);
    assert.ok(Math.hypot(...tip)>.05&&Math.hypot(...tip)<.6,`${leg} tip offset ${Math.hypot(...tip)} mm`);
    const chain=chainLength(model,vertices,leg);
    assert.ok(chain>1&&chain<3.5,`${leg} chain ${chain} mm`);
  }
});

test('reach boxes are non-degenerate, stay inside the chain bound, mirror left to right and are seeded',()=>{
  const biological=measureLegReach(assets,{samples:600,seed:7,biologicalOnly:true});
  const all=measureLegReach(assets,{samples:600,seed:7,biologicalOnly:false});
  for(const leg of LEGS){
    for(const set of [biological,all]){
      const r=set[leg];
      for(let i=0;i<3;i++){assert.ok(r.max[i]-r.min[i]>.3,`${leg} axis ${i} degenerate`);assert.ok(Math.abs(r.min[i])<5&&Math.abs(r.max[i])<5,`${leg} outside plausible mm range`);}
      assert.ok(r.radius<=r.chainLength+1e-6,`${leg} radius ${r.radius} exceeds chain ${r.chainLength}`);
      assert.ok(r.radius>.5,`${leg} radius ${r.radius} too small`);
    }
    // Both sweeps are random samples, so their maxima cannot be ordered; only the chain bound is exact.
    assert.ok(biological[leg].radius>.6*biological[leg].chainLength,`${leg}: biological DOFs alone should still reach most of the chain`);
  }
  for(const [left,right] of [['lf','rf'],['lm','rm'],['lh','rh']]){
    assert.ok(Math.abs(biological[left].coxa[1]+biological[right].coxa[1])<1e-6,`${left}/${right} coxa mirror`);
    assert.ok(Math.abs(biological[left].chainLength-biological[right].chainLength)<1e-6,`${left}/${right} chain mirror`);
    assert.ok(Math.abs(biological[left].radius-biological[right].radius)<.25,`${left}/${right} radius should be close`);
  }
  const again=measureLegReach(assets,{samples:600,seed:7,biologicalOnly:true});
  assert.deepEqual(again,biological,'sampling is seeded and repeatable');
});

test('open joints are reported, including DOFs with no limit in the data, so Milestone 3 can bias IK away from them',()=>{
  const open=openLimitDofs(assets.model),detail=openLimitDetail(assets.model);
  assert.ok(open.length>0);
  assert.ok(detail.explicit.includes('lf_trochanterfemur-lf_tibia-pitch'));
  assert.ok(detail.none.includes('lf_tarsus1-lf_tarsus2-pitch'),'null limitDeg must count as open');
  assert.equal(open.length,detail.explicit.length+detail.none.length);
  assert.ok(open.every(name=>assets.model.dofs.some(dof=>dof.name===name)));
  for(const dof of assets.model.dofs){const [low,high]=effectiveLimitDeg(dof);assert.ok(Number.isFinite(low)&&Number.isFinite(high)&&low<high,dof.name);}
  assert.deepEqual(effectiveLimitDeg({limitDeg:[-90,90],rangeDeg:[-180,180]}),[-90,90]);
  assert.deepEqual(effectiveLimitDeg({limitDeg:null,rangeDeg:[-180,180]}),[-180,180]);
});

test('the standing envelope keeps every counted foot on the floor and gives each leg a usable footprint',()=>{
  const standing=measureStandingReach(assets,{samples:1500,seed:11});
  for(const leg of LEGS){
    const r=standing[leg];
    assert.equal(r.dofs,6,`${leg} proximal DOFs`);
    assert.ok(r.hits>50,`${leg} only ${r.hits} floor hits`);
    assert.ok(r.max[2]-r.min[2]<=2*r.floorTolerance+1e-9,`${leg} feet left the floor band`);
    assert.ok(r.max[0]-r.min[0]>.2&&r.max[1]-r.min[1]>.2,`${leg} footprint too small: ${r.max[0]-r.min[0]} × ${r.max[1]-r.min[1]}`);
  }
  for(const [left,right] of [['lf','rf'],['lm','rm'],['lh','rh']])assert.ok(Math.abs(standing[left].neutralTip[1]+standing[right].neutralTip[1])<1e-6,`${left}/${right} neutral feet mirror`);
});
