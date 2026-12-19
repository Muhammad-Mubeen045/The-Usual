import {river} from '../public/river.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {trips,zone,tune,patterns,tripAt,validTrack} from '../public/trips.js';
import {pack,unpack,route,constrain} from '../public/space.js';
import {charts,links,connect,rng} from '../public/challenge.js';
import {rooms} from '../server/rooms.js';
import {advanceRead,readView,chooseRead,dealReads} from '../public/instinct.js';
const a={id:1,name:'amira'},b={id:2,name:'amin'};
function open(){
  const r=rooms({blocked:()=>false},()=>{});r.act(a,'create',{});r.act(b,'join',{code:r.state(a.id).code});return r;
}
test('every trip landmark has a walkable path in both directions',()=>{
  for(const t of [...trips,river]){
    assert.equal(tripAt(t.z),t);assert.equal(zone(t.z),t.id);
    const pts=[{x:0,z:t.z+14},...t.sites.map(s=>({x:s.dx,z:s.dz}))];
    for(const start of pts)for(const stop of pts){
      const path=route(start,stop);
      assert.deepEqual(path.at(-1),stop);
      let last=start;
      for(const node of path){
        for(let i=0;i<=100;i++){
          const x=last.x+(node.x-last.x)*i/100,z=last.z+(node.z-last.z)*i/100,p=constrain(x,z);
          assert.ok(Math.hypot(x-p.x,z-p.z)<.001);
        }
        last=node;
      }
    }
    assert.deepEqual(route(pts[0],{x:0,z:154}),[]);
  }
});
test('music is local to a trip, needs proximity and fails on stale edits or early launches',()=>{
  const r=open(),t=trips[0],travel=(user,stop)=>r.act(user,'travel',{stop});
  const walk=(user,i)=>r.act(user,'walk',pack(t.sites[i].dx,t.sites[i].dz));
  const edit=(user,slot,notes=patterns[slot])=>r.act(user,'compose',{trip:t.id,slot,notes,revision:0});
  const perform=()=>r.act(a,'perform',{trip:t.id});
  travel(a,t.id);travel(b,t.id);assert.throws(perform);
  assert.throws(()=>r.act(a,'walk',pack(0,trips[1].z)));
  assert.throws(()=>r.act(a,'ride',{ride:1}));assert.throws(()=>edit(a,0));
  walk(a,0);assert.throws(()=>edit(a,0,'00000000'));assert.throws(()=>edit(a,0,'1'.repeat(9)));
  edit(a,0);walk(b,0);assert.throws(()=>edit(b,0));
  walk(b,1);edit(b,1);walk(a,2);edit(a,2);
  assert.throws(perform);walk(a,3);perform();assert.throws(perform);
  assert.deepEqual(r.state(b.id).songs.tide.notes,patterns);
  assert.deepEqual(r.state(b.id).songs.tide.by,[a.name,b.name,a.name]);
  assert.ok(r.state(b.id).songs.tide.show>0);
  r.act(a,'leave',{});assert.deepEqual(r.state(b.id).songs.tide.by,['',b.name,'']);
  travel(b,'dune');const p=r.state(b.id).players[0];assert.equal(zone(unpack(p.x,p.y).z),'dune');
});
test('only complete bounded note sequences are music postcards',()=>{
  const code='song1:tide:'+patterns.join(':');
  assert.deepEqual(tune(code).notes,patterns);
  for(const text of [null,{},'00000000','aaaa1234','34512349','123456789'])assert.ok(!validTrack(text));
  for(const text of [code+':',code+'0',code.slice(0,-1),code.replace('tide','alien'),null,{}])assert.equal(tune(text),null);
});
test('all daily star courses are traceable without reusing a single edge',()=>{
  const seeded=rng('date');assert.equal(seeded(),rng('date')());
  for(const [a,b] of charts){
    const edges=links(a);assert.deepEqual(links(b).sort(),[...edges].sort());
    for(const solution of [a,b]){
      let path=[];
      for(const v of solution){path=connect(path,v,edges);assert.ok(path);}
      assert.equal(connect(path,path.at(-2),edges),null);
    }
  }
});
test('2–6 private predictions, one answer per person, every seat hosts a turn',()=>{
  for(let n=2;n<=6;n++){
    const names=Array.from({length:n},(_,i)=>'seat'+i),g=dealReads(names,()=>0,'id');
    assert.equal(new Set(g.deck).size,n);
    for(let index=0;index<n;index++){
      const b={index,id:'id',pick:index%3};
      assert.equal(advanceRead(g,b),false);assert.equal(chooseRead(g,names[0],{...b,pick:3}),false);
      for(let i=0;i<n;i++){
        assert.ok(chooseRead(g,names[i],b));assert.equal(chooseRead(g,names[i],b),false);
        if(i<n-1){const other=readView(g,names[i+1]);assert.equal(other.answers,null);assert.equal(other.own,null);}
      }
      assert.ok(readView(g,names[0]).reveal);
      assert.equal(advanceRead(g,b),index<n-1);
      assert.equal(chooseRead(g,names[n-1],b),false);
    }
    assert.deepEqual(g.points,names.map(()=>n-1));
  }
});
test('the room owns predictions, controls and participant departures',()=>{
  const r=open();assert.throws(()=>r.act(b,'read',{}));r.act(a,'read',{});
  const q=r.state(1).reads,move={id:q.id,index:q.index,pick:1};
  r.act(a,'predict',move);assert.equal(r.state(2).reads.answers,null);assert.equal(r.state(2).reads.own,null);
  assert.throws(()=>r.act(a,'board',{kind:'chess'}));assert.throws(()=>r.act(a,'advance',move));
  r.act(b,'predict',move);assert.deepEqual(r.state(1).reads.answers,[1,1]);
  assert.throws(()=>r.act(b,'advance',move));r.act(a,'advance',move);assert.throws(()=>r.act(a,'predict',move));
  r.act(b,'leave',{});assert.equal(r.state(1).reads,null);
});
