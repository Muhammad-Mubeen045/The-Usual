import {chromium} from 'playwright-core';
import {makeServer} from '../server/main.js';
import {once} from 'node:events';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const site='http://127.0.0.1:8897', app=makeServer({origin:site});
app.server.listen(8897,'127.0.0.1');await once(app.server,'listening');
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,
  args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
const folder=process.env.ROOF_SHOTS;
if(folder)mkdirSync(folder,{recursive:true});
const errors=[];
try{
  const p=await browser.newPage({viewport:{width:1024,height:576}});
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300));});
  await p.goto(site+'/privacy.html');
  await p.evaluate(async()=>{
    const [{makeWorld},{pack,seats},{tripStops},{createConcert}]=await Promise.all(
      ['roof3d','space','trips','concert'].map(name=>import('/'+name+'.js')));
    document.body.innerHTML='<canvas></canvas><div id="tags"></div>';
    const canvas=document.querySelector('canvas');
    const context=canvas.getContext('webgl2',{antialias:true});
    const world=makeWorld(canvas,context);
    world.resize('ultra');
    const players=seats.map(([x,y],i)=>({x,y,seat:i,name:'Guest '+i,look:i,part:[0,1,3,4,-1,-1][i],dance:'bhangra'}));
    const me=players[0];
    let time=6200;
    window.frame=(where)=>{
      world.reset();
      if(where==='roof'){
        me.lanterns={start:1300,colors:[0,1,2,3,4,5]};
        players[1].waving=7400;
        players[5].pose='celebrate';players[5].poseUntil=10000;
        world.rotate(-35,-20);
      }else{
        const stop=where==='city'?{x:0,z:132}:tripStops.find(t=>t.id===where);
        for(const [i,v] of players.entries())Object.assign(v,pack(stop.x+[0,1.8,-1.8,-3.4,3.4,0][i],stop.z+(i===5?-1.4:0)));
        if(where==='city')me.ride=2;
        else me.ride=0;
      }
      world.render(players,me,time,true,false,null);
      const result=world.snapshot();
      if(context.getError()!==context.NO_ERROR)throw Error('WebGL error at '+where);
      time+=120;
      return result;
    };
    window.band=()=>{
      const stage=document.createElement('canvas');
      stage.style.cssText='width:1024px;height:576px';
      document.body.append(stage);
      const concert=createConcert(stage,{quality:'high',motion:true});
      concert.arrange(players);
      for(const a of players)if(a.part>=0)concert.note(a.name,a.part*8,1);
      concert.draw(1.036,.32);
      const picture=stage.toDataURL('image/jpeg',.94);
      concert.dispose();return picture;
    };
  });
  for(const name of ['roof','city','river','tide','frost','dune','stage']){
    const data=await p.evaluate(id=>id==='stage'?window.band():window.frame(id),name);
    const bytes=Buffer.from(data.split(',')[1],'base64');
    assert.ok(bytes.length>16000,name+' rendered too little detail');
    assert.deepEqual(errors,[]);
    if(folder)writeFileSync(folder+'/'+name+'.jpg',bytes);
    console.log('Six avatars rendered in',name);
  }
}finally{app.stop();await browser.close();}
