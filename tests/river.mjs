import {chromium} from 'playwright-core';
import {once} from 'node:events';
import assert from 'node:assert/strict';
import {makeServer} from '../server/main.js';
import {river} from '../public/river.js';

const site='http://127.0.0.1:8934',app=makeServer({origin:site});
app.server.listen(8934,'127.0.0.1');await once(app.server,'listening');
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--disable-webgl','--disable-gpu']});
try{
  const errors=[],p=await browser.newPage({viewport:{width:360,height:760},hasTouch:true,isMobile:true});
  p.on('pageerror',e=>errors.push(e.message));
  // Accelerate virtual walking only. The Web Audio clock still runs normally.
  await p.addInitScript(()=>{
    const raf=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=fn=>raf(now=>fn(now*6));
  });
  await p.goto(site);
  const tap=name=>p.getByRole('button',{name,exact:true}).tap();
  const close=()=>p.locator('#sheet .close').tap();
  await tap('Trips');await tap('Riverlights');
  for(const n of [0,3,2,4,1,5,7,8]){
    const stop=river.sites[n];
    await tap('Map');await tap('Go to '+stop.title);
    await tap(stop.action);
    if(n<6){
      await p.locator('.padBank button').first().tap();
      if(n===5)await tap('River groove');
    }else{
      await tap('Start');
      if(n===7){await p.getByText('Your turn').waitFor();await tap('Kick');}
      else{
        await p.waitForTimeout(2370);await tap('Tap on the beat');
        await p.getByText(/Score .*Best/).waitFor();
      }
    }
    console.log(stop.title);await close();
  }
  await p.reload();await tap('Jam');await tap('River groove');await tap('Record');
  await p.waitForTimeout(950);await p.locator('.recordKey').tap();
  await p.getByText(/notes · Save WAV/).waitFor();
  console.log('Stored');await p.reload();await tap('Jam');await tap('Replay');await tap('Stop replay');await close();
  await tap('Settings');await tap('Clear local data');await Promise.all([p.waitForEvent('load'),tap('Clear this device')]);
  await p.waitForSelector('#sheet:not([open])',{state:'attached'});
  await tap('Jam');await p.waitForTimeout(350);
  assert.ok(await p.getByText('Replay',{exact:true}).isDisabled());
  assert.equal(await p.getByText('River groove',{exact:true}).count(),0);
  assert.deepEqual(errors,[]);
  console.log('All six sounds, unlock, challenges, save, replay, clearing device passed.');
}finally{app.stop();await browser.close();}
