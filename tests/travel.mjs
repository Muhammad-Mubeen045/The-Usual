import {chromium} from 'playwright-core';
import {once} from 'node:events';
import assert from 'node:assert/strict';
import {makeServer} from '../server/main.js';
import {charts,rng} from '../public/challenge.js';
import {trips} from '../public/trips.js';
const site='http://127.0.0.1:8932',app=makeServer({origin:site});
app.server.listen(8932,'127.0.0.1');await once(app.server,'listening');
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--disable-webgl','--disable-gpu']});
const errors=[];
try{
  async function play(t){
    const p=await browser.newPage({viewport:{width:360,height:800},hasTouch:true,isMobile:true});
    p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(18500);
    await p.goto(site);
    const tap=name=>p.getByRole('button',{name,exact:true}).tap();
    await tap('Trips');await tap(t.title);await tap('Map');
    await tap('Walk to '+t.game);await tap(t.game);
    if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+t.id+'.png'});
    await tap('Start challenge');
    const field=await p.locator('.trailGame').boundingBox();
    const at=(x,y)=>p.touchscreen.tap(field.x+x*field.width/340,field.y+y*field.height/348);
    if(t.id==='tide'){
      for(let i=0;i<5;i++){
        await at(128+i*17,126);
        if(i!==4){await p.getByText(new RegExp((i+1)+' / 5 throws')).waitFor();await p.waitForTimeout(660);}
      }
    }
    if(t.id==='frost'){
      await tap('Pause');await tap('Resume');
      await at(107,230);await p.waitForTimeout(800);await at(242,230);await p.waitForTimeout(1800);await at(190,200);
    }
    if(t.id==='dune'){
      const d=await p.evaluate(()=>new Date().toISOString().slice(0,10));
      const random=rng(d+t.id);
      for(const options of charts){
        const path=options[random()<.5?0:1];
        for(const n of path)await at(n===5?170:170+125*Math.sin(n*Math.PI*.4),n===5?179:178-125*Math.cos(n*Math.PI*.4));
        await p.waitForTimeout(700);
      }
    }
    await p.getByText(/DAILY COURSE/).waitFor({timeout:24000});
    const saved=await p.evaluate(id=>JSON.parse(localStorage.getItem('theusual-skill-'+id)),t.id);
    assert.ok(saved.xp>=1&&saved.best>=0&&saved.best<=100);
    if(t.id==='dune')assert.equal(saved.best,100);
    await tap('Back to '+t.title);await tap('Passport & recordings');
    await p.getByText(new RegExp(t.skill+' · Rookie')).waitFor();
    await tap('Wear '+t.title+' trail');
    assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('usual-prefs')).trail),t.id);
    console.log(t.game,'finished and skill persisted.');
    await p.close();
  }
  await Promise.all(trips.map(play));assert.deepEqual(errors,[]);
}finally{app.stop();await browser.close();}
