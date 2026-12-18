// GPU integration smoke test. Run on a WebGL 2 capable Chrome or software GL.
import {chromium} from 'playwright-core';
import {makeServer} from '../server/main.js';
import assert from 'node:assert/strict';
import {once} from 'node:events';

const site='http://127.0.0.1:8881',app=makeServer({origin:site});
app.server.listen(8881,'127.0.0.1');await once(app.server,'listening');
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,
  args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
try{
  const p=await browser.newPage({viewport:{width:360,height:760},isMobile:true,hasTouch:true});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(45000);
  await p.goto(site);
  assert.equal(await p.locator('body.is3d').count(),1,'WebGL 2 expected');
  const shot=async name=>{if(process.env.ROOF_SHOTS)await p.screenshot({path:process.env.ROOF_SHOTS+'/'+name+'.png'});};
  await p.locator('.person.mine').waitFor();
  await shot('portrait');
  const original=await p.locator('.person.mine').boundingBox();
  await p.mouse.move(120,390);await p.mouse.down();await p.mouse.move(235,430,{steps:4});await p.mouse.up();
  await p.mouse.wheel(0,-130);
  await p.waitForFunction(y=>Math.abs(document.querySelector('.person.mine').getBoundingClientRect().y-y)>4,original.y);
  await p.locator('#reset').tap();
  await p.setViewportSize({width:920,height:490});await p.waitForTimeout(400);
  await shot('landscape');
  await p.setViewportSize({width:360,height:760});
  const visit=async(name,action)=>{
    await p.locator('#explore').tap();
    if(name==='Sky terrace')await shot('map');
    await p.locator('.plan').getByRole('button',{name}).tap();
    await p.waitForFunction(text=>document.querySelector('#play').innerText.includes(text)&&document.querySelector('#banner').hidden,action);
  };
  await visit('Sky terrace','Watch the sky');
  await p.locator('#play').tap();
  await p.getByText('Back to roof',{exact:true}).waitFor();
  await shot('skyline');
  await p.locator('#play').tap();
  await visit('Photo wall','Photo wall');
  await shot('wall');
  await p.locator('#play').tap();await p.locator('dialog[open]').waitFor();
  await p.goto(site);await p.getByText('Photo wall',{exact:true}).last().waitFor();
  await p.locator('#games').tap();
  await p.getByText('Kite Run · Solo time trial',{exact:true}).tap();
  await p.getByText('Start solo run',{exact:true}).tap();
  await p.locator('#compass').waitFor();
  await shot('kite');
  await p.locator('#play').tap();await p.getByText('End run',{exact:true}).tap();
  assert.deepEqual(errors,[]);
  console.log('WebGL 2, drag, zoom, reset, resize, terrace, photo wall, local return and solo Kite Run passed.');
}finally{app.stop();await browser.close();}
