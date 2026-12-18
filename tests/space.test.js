import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sites,pack,unpack,constrain,route,visible,height,drops,nextDrop} from '../public/space.js';
import {rooms} from '../server/rooms.js';

const stops=sites.map(s=>({x:s.dx,z:s.dz}));
test('floor, furniture, network coordinates and height on the ramp',()=>{
  for(let x=-16;x<=16;x+=.2)for(let z=-13;z<=13;z+=.2){
    const p=constrain(x,z),q=constrain(p.x,p.z),v=pack(p.x,p.z),w=unpack(v.x,v.y);
    assert.ok(Math.abs(p.x)<=14.5&&Math.abs(p.z)<=11.5&&Math.hypot(p.x,p.z)>1.829);
    assert.ok(Math.hypot(q.x-p.x,q.z-p.z)<1e-6);
    assert.ok(Math.hypot(w.x-p.x,w.z-p.z)<1e-6);
  }
  assert.deepEqual([-11,-7,-6,-5,0].map(height),[1.1,1.1,.55,0,0]);
});
test('each stop and kite can be reached from every other stop',()=>{
  for(const a of [...stops,...drops]){
    for(const b of [...stops,...drops]){
      const path=route(a,b);let prev=a;
      for(const point of path){assert.ok(visible(prev,point));prev=point;}
      assert.deepEqual(path.at(-1),b);
    }
    const n=nextDrop(a,()=>0);
    assert.ok(Math.hypot(n.x-a.x,n.z-a.z)>9);
  }
});
test('host controls the race, score is earned by walking, results agree, leaving ends the race',t=>{
  t.mock.timers.enable({apis:['Date'],now:10000});
  const r=rooms({blocked:()=>false},()=>{}),a={id:1,name:'A'},b={id:2,name:'B'};
  r.act(a,'create',{});r.act(b,'join',{code:r.state(a.id).code});
  const state=()=>r.state(a.id);
  assert.throws(()=>r.act(b,'race',{}));
  r.act(a,'race',{});assert.throws(()=>r.act(a,'start',{}));
  const initial=state().race.target;
  assert.throws(()=>r.act(a,'walk',pack(initial.x,initial.z)));
  assert.equal(state().race.caught,0);
  assert.throws(()=>r.act(a,'walk',{x:NaN,y:Infinity}));
  for(let i=0;i<5;i++){
    const p=state().players[0],target=state().race.target;
    let start=unpack(p.x,p.y);
    for(const point of route(start,target)){
      const n=Math.max(1,Math.ceil(Math.hypot(point.x-start.x,point.z-start.z)/.45));
      for(let j=1;j<=n;j++){
        t.mock.timers.tick(130);
        r.act(a,'walk',{...pack(start.x+(point.x-start.x)*j/n,start.z+(point.z-start.z)*j/n),points:999});
      }
      start=point;
    }
    assert.equal(state().race.caught,i+1);
  }
  assert.equal(state().race.target,null);
  assert.deepEqual(r.state(b.id).race.scores.map(s=>s.points),[5,0]);
  r.act(a,'race',{});r.leave(b.id);assert.equal(state().race,null);
});
