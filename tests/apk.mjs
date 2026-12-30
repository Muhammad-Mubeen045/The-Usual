// Test only files present in the finished archive. No dev server or CDN.
import {chromium} from 'playwright-core';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,unlinkSync} from 'node:fs';
import assert from 'node:assert/strict';
const apk=process.argv[2]||'build/test/The_Usual_0.7.apk';
const origin='https://appassets.androidplatform.net';
const errors=[],loaded=new Set();
const policy=readFileSync('android/app/src/main/java/pk/theusual/game/MainActivity.java','utf8').match(/"Content-Security-Policy","([^"]+)"/)[1];
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
try{
  const p=await browser.newPage({viewport:{width:393,height:820},hasTouch:true,isMobile:true});
  p.setDefaultTimeout(90000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,700));errors.push(m.text().slice(0,200));}});
  await p.route('**/*',route=>{
    const url=new URL(route.request().url());
    const path=url.pathname==='/'?'/index.html':url.pathname;
    const type={js:'text/javascript',html:'text/html',css:'text/css',svg:'image/svg+xml',webp:'image/webp',wav:'audio/wav'}[path.split('.').pop()];
    if(url.origin!==origin||!type||!/^\/[A-Za-z0-9_-]+\.[a-z]+$/.test(path))return route.abort();
    loaded.add(path);
    return route.fulfill({body:execFileSync('unzip',['-p',apk,'assets'+path],{maxBuffer:16*1024*1024}),contentType:type,
      headers:{'Content-Security-Policy':policy,'X-Content-Type-Options':'nosniff'}});
  });
  const shot=async n=>{if(process.env.ROOF_SHOTS)await p.screenshot({path:process.env.ROOF_SHOTS+'/'+n+'.png'});};
  const tap=name=>p.getByRole('button',{name,exact:true}).tap();
  const close=()=>p.locator('#sheet .close').tap();
  await p.goto(origin);
  await p.locator('body.is3d .person.mine').waitFor();
  // Stand in for the native picker on exactly the same MessagePort protocol.
  await p.evaluate(()=>{
    const channel=new MessageChannel();
    window.videoChunks=[];
    channel.port1.onmessage=({data})=>{
      if(/^vid:[0-9]+$/.test(data))window.videoBytes=Number(data.slice(4));
      else if(data.startsWith('pcm:'))window.videoChunks.push(data.slice(4));
      else if(data==='finish'){channel.port1.postMessage('saved');return;}
      else throw Error('Unexpected message');
      channel.port1.postMessage('ready');
    };
    window.postMessage('usual-media-v1',location.origin,[channel.port2]);
  });
  await shot('dusk');
  console.log('Packaged rooftop started with WebGL 2.');
  await tap('Wave');
  await p.waitForTimeout(1400);
  await shot('wave');
  for(const effect of ['Night','Rain','Day']){
    await tap('Phone');await tap('Weather');await tap(effect);
    await p.waitForTimeout(1900);await shot(effect);
  }
  console.log('Weather transitions ran.');
  for(const quality of ['High','Ultra','Battery saver']){
    await tap('Settings');await tap(quality);await close();await p.waitForTimeout(320);
  }
  await tap('Jam');
  await p.locator('.concertFilm').waitFor();
  await tap('Add band');
  await shot('band');
  await tap('Film stage · 15 s');
  await p.getByText('Stop filming',{exact:true}).waitFor();
  await tap('Play Kick');
  await p.waitForTimeout(1800);
  const stop=p.getByText('Stop filming',{exact:true});
  if(await stop.isVisible())await stop.tap();
  await tap('Save video');
  await p.getByText('Video saved.',{exact:true}).waitFor();
  const {size,chunks}=await p.evaluate(()=>({size:window.videoBytes,chunks:window.videoChunks}));
  const bytes=Buffer.concat(chunks.map(c=>Buffer.from(c,'base64')));
  assert.equal(bytes.length,size);assert(size>45&&size<=8388608);
  assert.equal(bytes.readUInt32BE(0),0x1a45dfa3);assert(bytes.subarray(0,128).includes('webm'));
  const path=(process.env.ROOF_SHOTS||'build/test')+'/clip.webm';
  writeFileSync(path,bytes);
  const streams=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-of','json',path])).streams;
  assert.deepEqual(streams.map(t=>t.codec_name).sort(),['opus','vp8']);
  execFileSync('ffmpeg',['-v','error','-xerror','-i',path,'-f','null','-']);
  if(!process.env.ROOF_SHOTS)unlinkSync(path);
  await close();
  assert(loaded.has('/kinetics.js')&&loaded.has('/dusk.js'));
  assert.deepEqual(errors,[]);
  console.log('Packaged graphics settings, concert, VP8 + Opus output and decoding passed.');
}finally{await browser.close();}
