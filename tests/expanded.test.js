import {test} from 'node:test';
import assert from 'node:assert/strict';
import {places,arrivals,plan,walkable,raceTrack} from '../public/hood.js';
import {create,take,publicBoard,square,progress} from '../public/play.js';
import {rooms} from '../server/rooms.js';
import {pack} from '../public/space.js';
import {Chess} from 'chess.js';
import {valid,limits} from '../public/styleData.js';
test('all neighbourhood stops and course gates are reachable and outside walls',()=>{
  const points=[...arrivals.filter(s=>s.id!=='terrace'),...raceTrack.map(([x,z])=>({x,z}))];
  for(const a of points)for(const b of points){
    const path=plan(a,b);assert.deepEqual(path.at(-1),{x:b.x,z:b.z});
    let prev=a;for(const end of path){
      for(let j=0;j<=100;j++){
        const x=prev.x+(end.x-prev.x)*j/100,z=prev.z+(end.z-prev.z)*j/100;
        const point=walkable(x,z);assert.ok(Math.hypot(x-point.x,z-point.z)<.01);
      }prev=end;
    }
  }
  for(const s of places)assert.ok(Math.hypot(s.x-s.dx,s.z-s.dz)<s.r);
});
test('room avatars, poses, movement and travel cannot take arbitrary values',()=>{
  assert.equal(valid(limits),true);
  assert.equal(valid({...limits,nose:5}),false);
  const a={name:'sam',id:1},b={name:'ara',id:2},r=rooms({blocked:()=>false},()=>{});
  r.act(a,'create',{});r.act(b,'join',{code:r.state(1).code});
  assert.throws(()=>r.act(b,'look',{look:2,avatar:{...limits,src:'data:'}}));
  r.act(b,'look',{look:2,avatar:limits});
  assert.deepEqual(r.state(1).players[1].avatar,limits);
  r.act(a,'offer',{name:b.name});const id=r.state(2).offer.id;
  assert.equal(r.state(1).offer,null);assert.throws(()=>r.act(a,'respond',{id,yes:true}));
  r.act(b,'respond',{id,yes:true});assert.equal(r.state(1).players[0].pose,'salute');
  assert.throws(()=>r.act(b,'respond',{id,yes:true}));
  assert.throws(()=>r.act(b,'travel',{stop:'missing'}));
  assert.throws(()=>r.act(a,'walk',pack(0,134)));
  r.act(a,'travel',{stop:'garage'});r.act(a,'ride',{ride:3});
  assert.equal(r.state(2).players[0].ride,3);
  assert.throws(()=>r.act(a,'race',{}));r.act(a,'travel',{stop:'terrace'});r.act(a,'race',{});
  assert.throws(()=>r.act(a,'travel',{stop:'garage'}));
});
test('checkmate, wrong actor and stale board turns',()=>{
  const g=create('chess',['a','b']);g.round='1';
  const play=(who,move,seq=g.seq)=>take(g,who,{move,seq,round:'1'},null,Chess);
  assert.throws(()=>play('b','e7e5'));assert.throws(()=>play('a','e2e5'));
  play('a','f2f3q');assert.throws(()=>play('b','e7e5q',0));play('b','e7e5q');play('a','g2g4q');play('b','d8h4q');
  assert.equal(g.result,'b wins');assert.throws(()=>play('a','e2e4'));
});
test('Ludo exit, capture, safe stars, turn order and exact finish',()=>{
  const g=create('ludo',['a','b']);
  const go=(data,n)=>take(g,'a',{...data,seq:g.seq},()=>n-1);
  go({roll:true},6);go({token:2});assert.equal(g.men[0][2],0);
  g.men[1][0]=28;assert.equal(square(1,28,2),2);
  go({roll:true},2);go({token:2});assert.equal(g.men[1][0],-1);
  g.men[1][0]=34;go({roll:true},6);go({token:2});assert.equal(g.men[1][0],34);
  assert.equal(progress(55,2),-1);g.men[0]=[56,56,56,55];go({roll:true},1);go({token:3});assert.equal(g.result,'a wins');
});
test('Dominoes hides opponents and the draw pile',()=>{
  const g=create('domino',['a','b','c'],()=>0),view=publicBoard(g,'a');
  assert.equal(view.hands,undefined);assert.equal(view.bag,undefined);
  assert.equal(view.hand.length,5);assert.equal(view.remaining,13);
  assert.throws(()=>take(g,'a',{seq:0,tile:-1}));
  take(g,'a',{seq:0,tile:0});assert.equal(g.line.length,1);
});
import {replayInfo,encodeReplay,interpolate} from '../public/replay.js';
test('compact challenge replays reject long or out-of-city records and interpolate',()=>{
  const text=encodeReplay({time:50000,frames:[[0,52,190,0],[500,56,184,1]]},2);
  const r=replayInfo(text);
  assert.equal(replayInfo(encodeReplay({time:50000.2,frames:[[0,52,190,0]]},1)).time,50000);
  assert.equal(r.ride,2);assert.equal(r.time,50000);
  assert.deepEqual(interpolate(r,250).slice(1,3),[54,187]);assert.equal(interpolate(r,50001),null);
  assert.equal(replayInfo(text+'1234'),null);
  assert.equal(replayInfo(text.replace(':50000:',':50000:ffff').slice(0,-4)),null);
});
