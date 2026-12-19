import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sample,makeWav,rate,kits,maxSeconds,demoBar,patternOK} from '../public/synth.js';
import {rooms} from '../server/rooms.js';
test('each pad produces finite audio and exported PCM16 duration is bounded',()=>{
  assert.equal(kits.length,6);
  for(let i=0;i<48;i++){
    const wave=sample(i);assert.ok(wave.every(Number.isFinite)&&wave.some(v=>Math.abs(v)>.08));
  }
  assert.throws(()=>sample(48));
  const hits=[[.1,9,1],[.35,25,.7],[.4,21,.6]];
  const data=Buffer.from(makeWav(hits,1));
  assert.equal(data.toString('ascii',8,16),'WAVEfmt ');
  assert.equal(data.readUInt32LE(24),rate);assert.equal(data.readUInt16LE(34),16);
  assert.equal(data.readUInt32LE(40),rate*2);assert.equal(data.length,44+rate*2);
  assert.ok(data.subarray(44,44+rate/5).every(v=>v===0));assert.ok(data.subarray(rate).some(v=>v>0));
  assert.equal(makeWav([],999).length,44+maxSeconds*rate*2);
});
test('Jam limits hits to joined peers, validates timing and rejects old sessions',()=>{
  const delivered=[],r=rooms({blocked:()=>false},()=>{},(id,event)=>delivered.push({id,event}));
  const [a,b,c,d]=['one','two','three','four'].map((name,id)=>({name,id:id+1}));
  r.act(a,'create',{});r.act(d,'create',{});
  for(const u of [b,c])r.act(u,'join',{code:r.state(a.id).code});
  const session='a'.repeat(24),control=(u,op,more)=>r.act(u,'jam',{session,op,...more});
  const hits=(seq,notes)=>r.hits(a,{session,seq,notes});
  assert.throws(()=>hits(1,[0]));
  for(const u of [a,b,d])control(u,'join');
  assert.throws(()=>control(b,'tempo',{bpm:120}));
  control(a,'tempo',{bpm:124});assert.equal(r.state(b.id).jam.bpm,124);
  const bar=demoBar();assert.ok(patternOK(bar));control(a,'loop',{bar});
  assert.deepEqual(r.state(b.id).jam.players[0].bar,bar);
  assert.equal(r.state(c.id).jam.players[0].bar,undefined);
  assert.ok(!JSON.stringify(r.state(b.id)).includes(session));
  bar[2]=[1,1];assert.throws(()=>control(b,'loop',{bar}));
  for(const n of [[],[48],[-1],['3'],[1.5],Array(9).fill(4)])assert.throws(()=>hits(1,n));
  hits(1,[7,2]);assert.deepEqual(delivered.map(e=>e.id),[b.id]);
  assert.deepEqual(delivered[0].event.notes,[7,2]);assert.throws(()=>hits(1,[0]));
  r.act(a,'jam',{op:'join',session:'b'.repeat(24)});assert.throws(()=>hits(2,[3]));
  control(b,'leave');assert.throws(()=>r.hits(b,{session,seq:1,notes:[4]}));
});
