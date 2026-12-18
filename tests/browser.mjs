import {makeServer} from '../server/main.js';
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {once} from 'node:events';

const site='http://127.0.0.1:8878';
const app=makeServer({origin:site});
app.server.listen(8878,'127.0.0.1');
await once(app.server,'listening');
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--disable-gpu','--disable-webgl']});
const errors=[];
async function player(name){
  const p=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true});
  p.setDefaultTimeout(15000);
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
  const a=await player('alpha'),b=await player('beta');
  await a.getByText('Create private roof').tap();
  const code=await a.locator('.invite').innerText();
  await b.locator('#panel input').fill(code);
  await b.getByText('Join roof',{exact:true}).tap();
  await a.getByText('beta',{exact:true}).waitFor();
  await a.locator('.close').tap();
  await a.locator('#games').tap();
  await a.getByRole('button',{name:'Chess',exact:true}).tap();
  await b.locator('.chessGrid').waitFor();
  await a.locator('[aria-label="e2"]').tap();
  await a.locator('[aria-label="e4"]').tap();
  await b.getByText('alpha · e4',{exact:true}).waitFor();
  await b.locator('[aria-label="e7"]').tap();await b.locator('[aria-label="e5"]').tap();
  await a.getByText('beta · e5',{exact:true}).waitFor();
  await a.getByText('Close board for everyone').tap();
  await b.locator('#sheet').waitFor({state:'hidden'});
  console.log('Private chess with two turns passed.');
  await a.locator('#games').tap();
  await a.getByText('Kite Run · Live race',{exact:true}).tap();
  await a.getByText('Start for everyone',{exact:true}).tap();
  await b.locator('#compass').waitFor({state:'visible'});
  assert.match(await b.locator('#progress').innerText(),/Kite 1/);
  await a.locator('#play').tap();await a.getByText('End run',{exact:true}).tap();
  await b.locator('#compass').waitFor({state:'hidden'});
  console.log('Live Kite Run start, synchronized target and host end passed.');
  await a.locator('#play').tap();
  await b.locator('#table[open]').waitFor();
  const card=a.locator('#hand .card').first();
  await card.evaluate(n=>Promise.all(n.getAnimations().map(a=>a.finished)));
  const r=await card.boundingBox();
  await a.mouse.move(r.x+15,r.y+45);await a.mouse.down();
  await a.mouse.move(r.x+75,r.y-105,{steps:9});await a.mouse.up();
  await b.getByText('Call bluff',{exact:true}).tap();
  await a.waitForFunction(()=>document.querySelector('#event').textContent.includes('takes'));
  await b.locator('#talk').tap();
  await b.locator('#panel input').fill('see you <b>soon</b>');
  await b.locator('form button').tap();
  await a.locator('#talk').tap();await a.locator('.message p').waitFor();
  assert.equal(await a.locator('.message p').textContent(),'see you <b>soon</b>');
  console.log('Two player sign-in, invite, flick, call and plain text chat passed.');
  await b.reload();await b.locator('#table[open]').waitFor();
  assert.equal(await a.locator('#track').textContent(),await b.locator('#track').textContent());
  await b.locator('#back').tap();await b.locator('#crew').tap();await b.getByText('Leave rooftop').tap();
  await a.locator('#table').waitFor({state:'hidden'});
  for(const id of ['thulla-open','high','shift','bluff','carrom-open','tennis-open','hunt-open','practice','party-open','open-wall','new-player']){
    await b.goto(site+'/arcade.html#'+id);
    await b.locator('dialog[open]').waitFor();
    await b.goto(site);
  }
  assert.deepEqual(errors,[]);
  console.log('Rejoin, leaving and all local activity shortcuts passed.');
}finally{
  app.stop();
  await browser.close();
}
