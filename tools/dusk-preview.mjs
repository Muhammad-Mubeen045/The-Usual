// Optional deterministic capture of the in-game renderer. No game assets are
// downloaded. The same event list drives the musician poses and synth.
import {chromium} from 'playwright-core';
import {makeServer} from '../server/main.js';
import {once} from 'node:events';
import {mkdirSync,writeFileSync} from 'node:fs';
import {demoBar,makeWav} from '../public/synth.js';
const folder='build/preview',fps=24;
mkdirSync(folder,{recursive:true});
const hits=[];
for(let i=0;i<80;i++){
  const t=i/8,k=i%16;
  if(i>=78)break;
  if(i>=16)for(const key of demoBar()[k])hits.push([t,key,.68]);
  if(i%4===0)hits.push([t,24+[0,2,4,3,0,2,5,4][i/4%8],.69]);
  if([0,3,5,8,10,12,14].includes(k))
    hits.push([t,32+(i<48?[0,2,4,5,4,2,1]:[2,4,5,7,5,4,2])[[0,3,5,8,10,12,14].indexOf(k)],.7]);
}
writeFileSync(folder+'/score.wav',makeWav(hits,10));
const site='http://127.0.0.1:8898',app=makeServer({origin:site});
app.server.listen(8898,'127.0.0.1');await once(app.server,'listening');
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,
  args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
async function shoot(band){
  const p=await browser.newPage({viewport:{width:960,height:540}});
  p.on('pageerror',e=>console.error(e.message));
  await p.goto(site+'/privacy.html');
  await p.evaluate(async({hits,band})=>{
    const [{makeWorld},{seats},{createConcert}]=await Promise.all(
      ['roof3d','space','concert'].map(name=>import('/'+name+'.js')));
    document.body.innerHTML='<canvas style="width:960px;height:540px"></canvas><div id="tags"></div>';
    const canvas=document.querySelector('canvas');
    const players=seats.map(([x,y],i)=>({x,y,seat:i,name:'Guest '+i,look:i,part:[0,1,3,4,-1,-1][i],dance:'bhangra'}));
    const me=players[0];
    if(band){
      const concert=createConcert(canvas,{quality:'high',motion:true});
      concert.arrange(players);
      for(const [t,key] of hits)if(t>=4)concert.note(players.find(a=>a.part===Math.floor(key/8)).name,key,t);
      window.render=t=>{
        const focus=t<6?'Guest 0':t<8?'Guest 3':'';
        concert.draw(t,t*2,focus,Math.sin(t*1.33)*.125);
        return canvas.toDataURL('image/jpeg',.95);
      };
    }else{
      const world=makeWorld(canvas,canvas.getContext('webgl2',{antialias:true}));
      world.resize('high');world.rotate(63,-14);world.zoom(.84);
      me.lanterns={start:1540,colors:[0,1,2,3,4,5]};
      me.waving=2700;players[2].waving=3200;
      players[4].pose='dance';players[4].poseUntil=6000;
      players[1].pose='clap';players[1].poseUntil=6000;
      let last=0;
      window.render=t=>{
        world.rotate(-30*(t-last),-2*(t-last));last=t;
        world.render(players,me,1000+t*1000,true,false,null);
        return canvas.toDataURL('image/jpeg',.95);
      };
    }
  },{hits,band});
  for(let i=band?4*fps:0;i<fps*(band?10:4);i++){
    const frame=await p.evaluate(t=>window.render(t),i/fps);
    writeFileSync(folder+'/'+String(i).padStart(3,'0')+'.jpg',Buffer.from(frame.split(',')[1],'base64'));
    if(i%24===0)console.log(i);
  }
  await p.close();
}
try{await Promise.all([shoot(false),shoot(true)]);}
finally{app.stop();await browser.close();}
