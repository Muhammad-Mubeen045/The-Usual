import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeServer} from '../server/main.js';
import {once} from 'node:events';
import {randomBytes} from 'node:crypto';

test('private room integration and negative authorization checks',async t=>{
  const site='https://roof.example';
  const app=makeServer({origin:site});
  app.server.listen(0,'127.0.0.1');await once(app.server,'listening');
  t.after(()=>app.stop());
  const url='http://127.0.0.1:'+app.server.address().port;
  // Use a synthetic HTTPS origin to exercise the secure cookie policy on a loopback test socket.
  const {request}=await import('node:http');
  async function hit(c,action,b,status=200,extra={}) {
    const headers={host:'roof.example',origin:site,'content-type':'application/json',cookie:c.cookie||'',...extra};
    const req=request(url+'/api/'+action,{method:b?'POST':'GET',headers});
    const wait=once(req,'response');req.end(b?JSON.stringify(b):undefined);
    const [res]=await wait;let raw='';for await(const s of res)raw+=s;
    assert.equal(res.statusCode,status,action+' '+raw.slice(0,80));
    if(res.headers['set-cookie']){
      const set=res.headers['set-cookie'][0];
      for(const part of ['__Host-usual=','HttpOnly','Secure','SameSite=Strict','Path=/'])assert.ok(set.includes(part));
      c.cookie=set.split(';')[0];
    }
    assert.match(res.headers['content-security-policy'],/frame-ancestors 'none'/);
    return JSON.parse(raw);
  }
  const users=Array.from({length:7},(_,i)=>({name:'user_'+i,password:randomBytes(18).toString('hex')}));
  const [a,b]=users;
  await hit(a,'create',{},401);
  await hit(a,'signup',a,403,{origin:'https://bad.example'});
  await hit(a,'signup',a,403,{host:'bad.example'});
  await hit(a,'signup',a,403,{'content-type':'text/plain'});
  await hit(a,'signup',{name:'a',password:'test'},400);
  await hit(a,'signup',{padding:'x'.repeat(4500)},413);
  await hit(a,'session',null,200);
  for(const u of users){
    const signed=await hit(u,'signup',{name:u.name,password:u.password});
    assert.equal(signed.recovery.length,39);
    u.recovery=signed.recovery;
  }
  const old={cookie:users[6].cookie};
  const payload={name:users[6].name,code:users[6].recovery,password:randomBytes(18).toString('hex')};
  const recovered={};
  await hit(recovered,'recover',{...payload,code:'0000'},401);
  const response=await hit(recovered,'recover',payload);
  assert.notEqual(response.recovery,payload.code);
  assert.equal((await hit(old,'session')).name,null);
  await hit({},'recover',payload,401);
  users[6].cookie=recovered.cookie;
  await hit(a,'create',{});
  const first=(await hit(a,'session')).room.code;
  await hit(a,'rotate',{});
  await hit(b,'join',{code:first},404);
  const code=(await hit(a,'session')).room.code;
  for(const u of users.slice(1,6))await hit(u,'join',{code});
  await hit(users[6],'join',{code},409);
  assert.equal((await hit(b,'session')).room.code,null);
  await hit(b,'start',{},403);
  await hit(a,'start',{});
  const state=async u=>(await hit(u,'session')).room;
  const ga=(await state(a)).game,gb=(await state(b)).game;
  assert.equal(ga.hand.some(n=>gb.hand.includes(n)),false);
  assert.equal(ga.hands,undefined);
  const input={action:'play',card:ga.hand[0],seq:0,round:ga.round};
  await hit(a,'move',{...input,card:gb.hand[0]},409);
  await hit(a,'move',{...input,round:'old-round'},409);
  await hit(b,'move',input,409);
  await hit(a,'move',input);
  await hit(a,'move',input,409);
  const after=(await state(b)).game;
  assert.equal(after.event.card,undefined);assert.equal(after.pile,1);
  await hit(b,'move',{action:'call',seq:1,round:ga.round});
  assert.equal((await state(a)).game.event.card,input.card);
  await hit(a,'chat',{text:'a'.repeat(201)},400);
  await hit(a,'chat',{text:'hello'});
  const msg=(await state(b)).chat[0];
  await hit(b,'report',{id:msg.id});
  await hit(b,'remove',{name:a.name},403);
  await hit(a,'remove',{name:b.name});
  assert.equal(await state(b),null);
  await hit(b,'join',{code:(await state(a)).code},404);
  await hit(users[2],'block',{name:a.name});
  await hit(users[2],'join',{code:(await state(a)).code},404);
  const stale={cookie:a.cookie};
  await hit(a,'logout',{});
  await hit(stale,'create',{},401);
  await hit(a,'login',{name:a.name,password:b.password},401);
  await hit(a,'login',{name:a.name,password:a.password});
  const copy={cookie:a.cookie};
  await hit(a,'delete',{password:b.password},401);
  await hit(a,'delete',{password:a.password});
  assert.equal((await hit(copy,'session')).name,null);
  await hit(a,'login',{name:a.name,password:a.password},401);
  for(let i=0;i<15;i++)await hit(users[6],'wave',{},403);
  await hit(users[6],'wave',{},429);
});
test('refuse cleartext remote origins',()=>assert.throws(()=>makeServer({origin:'http://example.org'})));
