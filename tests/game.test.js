import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomInt} from 'node:crypto';
import {deal,view,computer,move} from '../public/bluff.js';

test('2–6 seats, 2,000 simulated deals with conservation, turn and privacy checks',()=>{
  for(let i=0;i<2000;i++){
    const names=Array.from({length:2+i%5},(_,n)=>'test'+n),g=deal(names,randomInt);
    const cards=[...g.hands.flat()].sort();
    assert.equal(new Set(cards).size,names.length*7);
    while(!g.winners.length){
      const actor=names[g.turn], v=view(g,actor);
      assert.ok(g.seq<104);assert.deepEqual(v.hand,g.hands[g.turn]);
      assert.equal(typeof v.pile,'number');assert.equal(v.hands,undefined);
      if(v.claim)assert.equal(v.event.card,undefined);
      move(g,actor,computer(v));
    }
    assert.deepEqual([...g.hands.flat(),...g.pile].sort(),cards);
  }
});
test('lying, calling a truthful claim, wrong turn, duplicate and invalid move',()=>{
  const g=deal(['A','B'],randomInt);
  g.hands=[[1,4,0],[13,2,3]];
  assert.throws(()=>move(g,'B',{action:'play',card:13,seq:0}));
  assert.throws(()=>move(g,'A',{action:'play',card:13,seq:0}));
  move(g,'A',{action:'play',card:1,seq:0});
  assert.throws(()=>move(g,'B',{action:'call',seq:0}));
  move(g,'B',{action:'call',seq:1});
  assert.equal(g.hands[0].length,3);
  move(g,'B',{action:'play',card:2,seq:2});
  move(g,'A',{action:'call',seq:3});
  assert.equal(g.hands[1].length,3);
  move(g,'A',{action:'play',card:0,seq:4});
  move(g,'B',{action:'accept',seq:5});
  move(g,'B',{action:'play',card:3,seq:6});
  move(g,'A',{action:'call',seq:7});
  assert.equal(g.hands[0].length,4);
});
