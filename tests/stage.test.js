import {test} from 'node:test';
import assert from 'node:assert/strict';
import {musician,solveElbow} from '../public/musician.js';
import {defaults} from '../public/avatar.js';
import {Vector3} from '../public/three.js';
import {rooms} from '../server/rooms.js';
import {demoBar} from '../public/synth.js';

test('Six-seat show separates instruments, floor controls and musical events',()=>{
  const inbox=[],r=rooms({blocked:()=>false},()=>{},(id,v)=>inbox.push([id,v]));
  const guests=Array.from({length:6},(_,i)=>({id:i+1,name:'guest'+i}));
  const [a,b,c]=guests;
  const session='d'.repeat(24);
  r.act(a,'create',{});
  for(const u of guests.slice(1))r.act(u,'join',{code:r.state(a.id).code});
  const jam=(u,op,v={})=>r.act(u,'jam',{session,op,...v});
  for(const part of [-2,6,.5,'2',null])assert.throws(()=>jam(c,'join',{part}));
  for(const [i,g] of guests.entries())jam(g,'join',{part:i<2?i:-1});
  assert.deepEqual(r.state(c.id).jam.players.map(p=>p.part),[0,1,-1,-1,-1,-1]);
  assert.throws(()=>jam(c,'loop',{bar:demoBar()}));
  assert.throws(()=>jam(a,'dance',{dance:'bounce'}));
  assert.throws(()=>jam(c,'dance',{dance:'unknown'}));
  assert.throws(()=>jam(c,'cheer',{cheer:'unknown'}));
  assert.throws(()=>r.hits(c,{seq:1,session,notes:[0]}));
  r.hits(a,{seq:1,session,notes:[3,6]});
  assert.equal(inbox.length,5);
  assert.deepEqual(inbox.find(([id])=>id===c.id)[1].notes,[3,6]);
  jam(c,'dance',{dance:'bhangra'});jam(c,'cheer',{cheer:'love'});
  assert.throws(()=>jam(c,'cheer',{cheer:'fire'}));
  const member=r.state(b.id).jam.players[2];
  assert.equal(member.dance,'bhangra');assert.equal(member.cheer.kind,'love');
  jam(a,'loop',{bar:demoBar()});jam(a,'part',{part:-1});
  assert.ok(r.state(b.id).jam.players[0].bar.every(step=>!step.length));
  assert.throws(()=>r.hits(a,{seq:2,session,notes:[0]}));
  jam(c,'part',{part:4});r.hits(c,{seq:1,session,notes:[33]});
  assert.equal(r.state(b.id).jam.players[2].part,4);
});
test('Elbows bend on the intended side and preserve both link lengths',()=>{
  for(const side of [-1,1]){
    const shoulder=new Vector3(side*.302,1.39,0),hand=new Vector3(side*.22,1.2,.44);
    const elbow=solveElbow(shoulder,hand,side,new Vector3());
    assert.ok(elbow.x*side>.302);
    for(const v of [shoulder,hand])assert.ok(Math.abs(elbow.distanceTo(v)-.332)<1e-6);
  }
});
test('Each instrument moves the hands at fixed phase, with valid transforms and bounded draw buffers',()=>{
  for(let part=-1;part<6;part++){
    const a=musician({look:3,avatar:{...defaults(3),cut:3,glasses:1,extra:2},part,dance:'bhangra'});
    const frame=t=>{
      a.animate(t,.13,true,0);a.body.updateMatrixWorld(true);
      return a.parts.flatMap(([obj])=>obj.matrixWorld.elements);
    };
    const base=frame(0);
    for(let n=0;n<8;n++){
      a.strike(n,n+1);const hit=frame(n+1.014);
      assert.ok(hit.every(Number.isFinite));
      if(part>=0)assert.ok(hit.some((v,i)=>Math.abs(v-base[i])>.035));
    }
    for(const key of ['round','box','ball','pole'])assert.ok(a.parts.filter(([,_,k])=>k===key).length<=100);
  }
});
