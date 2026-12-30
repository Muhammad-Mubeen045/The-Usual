import {test} from 'node:test';
import assert from 'node:assert/strict';
import {rooms} from '../server/rooms.js';
import {rig} from '../public/avatar.js';
import {limits} from '../public/styleData.js';
import {stepActor} from '../public/kinetics.js';

test('Waves need separate people on this roof, combine colours and expire',t=>{
  t.mock.timers.enable({apis:['Date'],now:10000});
  const r=rooms({blocked:()=>false},()=>{});
  const a={id:1,name:'amy'},b={id:2,name:'ben'},c={id:3,name:'cam'},other={id:4,name:'dee'};
  r.act(a,'create',{});r.act(other,'create',{});
  for(const g of [b,c])r.act(g,'join',{code:r.state(a.id).code});
  const wave=u=>r.act(u,'wave',{});
  wave(a);wave(a);wave(other);
  assert.equal(r.state(1).lanterns,null);
  r.act(c,'travel',{stop:'garage'});wave(c);assert.equal(r.state(1).lanterns,null);
  t.mock.timers.tick(4000);wave(b);assert.equal(r.state(2).lanterns,null);
  wave(a);assert.deepEqual(r.state(1).lanterns,{at:14000,colors:[0,1]});
  assert.equal(r.state(4).lanterns,null);
  r.act(c,'travel',{stop:'terrace'});wave(c);
  assert.deepEqual(r.state(2).lanterns,{at:14000,colors:[0,1,2]});
  t.mock.timers.tick(11000);wave(a);wave(b);
  assert.equal(r.state(2).lanterns,null);
});
test('Stride is independent of frame rate and resets for teleports or reduced motion',()=>{
  function walk(fps){
    const a=rig(1,{...limits,cut:3}),p={walking:true};
    for(let i=0;i<=fps;i++)
      stepActor(a,p,[p],0,0,i*3/fps,Math.PI,i*1000/fps,1/fps,true,false,false,0);
    a.body.updateMatrixWorld();
    assert.ok(a.knees.some(k=>k.rotation.x>.1));
    for(const [part] of a.parts)assert(part.matrixWorld.elements.every(Number.isFinite));
    for(const kind of ['round','box','ball','pole'])assert(a.parts.filter(v=>v[2]===kind).length<=96);
    return a;
  }
  const a=walk(30),b=walk(60);
  assert.ok(Math.abs(a.phase-b.phase)<.0001);
  stepActor(a,{walking:true},[],0,0,420,0,1500,.03,true,false,false,0);
  assert.equal(a.pace,0);
  stepActor(b,{walking:true},[],0,0,3.1,0,1500,.03,false,false,false,0);
  assert.equal(b.pace,0);assert.equal(b.knees[0].rotation.x,0);
});
