import {makeServer} from '../server/main.js';
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {once} from 'node:events';

const site='http://127.0.0.1:8892';
const app=makeServer({origin:site});
app.server.listen(8892,'127.0.0.1');
await once(app.server,'listening');
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:process.env.STAGE_GL?['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']:['--disable-webgl']});
const errors=[];
async function player(name){
  const p=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true});
  p.setDefaultTimeout(45000);
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(site);
  await p.locator('#crew').tap();
  await p.getByText('Create account',{exact:true}).tap();
  await p.locator('form input').first().fill(name);
  await p.locator('form input').last().fill(randomBytes(18).toString('hex'));
  await p.locator('form button').tap();
  await p.locator('.secret').waitFor();
  await p.getByText('I’ve saved it').tap();
  await p.getByText('Create private roof').waitFor();
  return p;
}
try{
  const a=await player('alpha'),b=await player('beta'),c=await player('carol');
  const tap=(p,name)=>p.getByRole('button',{name,exact:true}).tap();
  const close=p=>p.locator('#sheet .close').tap();
  // The server accepts the spectator, but the client loses the join reply.
  // The keep request must verify that session before the stage continues.
  let recovered=false;
  await c.route('**/api/jam',async route=>{
    const body=route.request().postDataJSON();
    if(body.op==='join'){
      const ack=await route.fetch();
      assert.equal(ack.status(),200);
      await new Promise(resolve=>setTimeout(resolve,350));
      return route.abort('timedout');
    }
    if(body.op==='keep')recovered=true;
    return route.continue();
  });
  await tap(a,'Create private roof');
  const code=await a.locator('.invite').innerText();
  for(const p of [b,c]){
    await p.locator('#panel input').fill(code);await tap(p,'Join roof');
    await p.getByText('alpha · Host',{exact:true}).waitFor();
  }
  for(const p of [a,b,c]){
    await close(p);await tap(p,'Jam');await tap(p,p===c?'Watch & dance':'Join and play');
    await p.locator('.jamStatus').filter({hasText:/^Live ·/}).waitFor();
  }
  await tap(b,'Dhol');
  for(const p of [a,b,c]){
    await p.locator('.concertView[data-parts="0,1,-1"]').waitFor();
    await p.getByText('Live · 2 playing · 1 watching').waitFor();
    if(process.env.STAGE_GL)assert.ok(await p.locator('.concertFilm').isVisible());
  }
  assert.equal(await c.locator('.padBank').isVisible(),false);
  await tap(c,'Bhangra');await a.locator('[data-dances="bhangra"]').waitFor();
  await tap(c,'Encore!');await b.locator('.cheerBubble').filter({hasText:'carol'}).waitFor();
  await tap(c,'Record');
  await tap(a,'Play Kick');await c.locator('.jamLamp[data-from="alpha"]').waitFor();
  await tap(b,'Play Dha');await c.locator('.jamLamp[data-from="beta"]').waitFor();
  await c.locator('.recordKey').tap();await c.getByText(/2 notes · Save WAV/).waitFor();
  if(process.env.STAGE_GL){
    await tap(c,'Expand');await c.locator('#sheet.bigStage').waitFor();
    await tap(c,'Close-up');await c.locator('[data-camera="alpha"]').waitFor();
  }
  await tap(c,'Take the stage');await tap(c,'Strings');
  await a.locator('[data-parts="0,1,4"]').waitFor();
  await tap(a,'Starter beat');
  await tap(a,'Watch & dance');await tap(a,'Bounce');
  await b.locator('[data-parts="-1,1,4"][data-dances="bounce"]').waitFor();
  await tap(c,'Play E');await a.locator('.jamLamp[data-from="carol"]').waitFor();
  await tap(a,'Take the stage');await b.locator('[data-parts="0,1,4"]').waitFor();
  await c.waitForTimeout(420);await tap(c,'Record');await c.waitForTimeout(1200);
  await c.locator('.recordKey').tap();await c.getByText(/notes · Save WAV/).waitFor();
  for(const p of [a,b,c])await close(p);
  assert.ok(recovered,'lost join response should be reconciled');
  assert.deepEqual(errors,[]);console.log('Three-player performance, reactions, dancer recording, and role swaps passed.');
}finally{app.stop();await browser.close();}
