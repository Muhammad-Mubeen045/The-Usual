import '../tools/vendor.mjs';
import {createServer} from 'node:http';
import {readFileSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,extname} from 'node:path';
import {accounts,fail} from './accounts.js';
import {rooms} from './rooms.js';

const dir=fileURLToPath(new URL('../public/',import.meta.url));
const assets=['lanterns.js','kinetics.js','dusk.js','concert.js','musician.js','concert.css','studio.css','media.js','jam.js','synth.js','river.js','riverArt.js','trips.js','instinct.js','journey.js','resorts.js','challenge.js','journey.css','melody.js','predict.js','market.wav','replay.js','apartment.js','play.js','styleData.js','landmarks.js','weights.js','chess.js','avatar.js','hood.js','boards.js','life.js','district.js','social.js','activities.js','update.css','three.js','threeCore.js','roof3d.js','index.html','ui.css','art.js','app.js','bluff.js','space.js','arcade.html','arcade.js','arcade.css','roof.webp','privacy.html','icon.svg'];
const types={'.wav':'audio/wav','.js':'text/javascript','.css':'text/css','.html':'text/html','.webp':'image/webp','.svg':'image/svg+xml'};
const originPattern=/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/;
export function makeServer({file=':memory:',origin,proxy=false}) {
  const secure=origin?.startsWith('https://');
  if(!origin||new URL(origin).origin!==origin||(!secure&&!originPattern.test(origin)))throw Error('Set an HTTPS public origin or use loopback.');
  const auth=accounts(file);
  auth.clean();
  const streams=new Map(),buckets=new Map();
  const cookieName=secure?'__Host-usual':'usual_dev';
  const headers={
    'Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; form-action 'self'",
    'X-Content-Type-Options':'nosniff','Cache-Control':'no-store',
    'Referrer-Policy':'no-referrer','Cross-Origin-Resource-Policy':'same-origin',
    'Permissions-Policy':'camera=(), microphone=(), geolocation=()',
    ...(secure?{'Strict-Transport-Security':'max-age=31536000'}:{})
  };
  function limit(key,max,window=60000){
    if (buckets.size>20000&&!buckets.has(key))fail(429,'Busy. Try later.');
    let entry=buckets.get(key);
    if(!entry||entry.end<=Date.now()){
      entry={n:0,end:Date.now()+window};buckets.set(key,entry);
    }
    if(++entry.n>max)fail(429,'Slow down and try again shortly.');
  }
  function closeStream(id,replaced=false) {
    const s=streams.get(id);
    if(s){streams.delete(id);s.res.end(replaced?'event: replaced\ndata: {}\n\n':'');}
  }
  const world=rooms(auth,id=>{
    const s=streams.get(id);
    if(!s)return;
    if(s.res.writableLength>128*1024){closeStream(id);return;}
    s.res.write('data: '+JSON.stringify(world.state(id))+'\n\n');
  },(id,hit)=>{
    const s=streams.get(id);
    if(s&&s.res.writableLength<32768)s.res.write('event: notes\ndata: '+JSON.stringify(hit)+'\n\n');
  });
  const timer=setInterval(()=>{
    for(const [id,s] of streams) {
      if(!auth.find(s.token))closeStream(id);
      else s.res.write(': heartbeat\n\n');
    }
    world.tick(streams);auth.clean();
    for(const [k,b] of buckets)if(b.end<=Date.now())buckets.delete(k);
  },10000);
  timer.unref();
  const server=createServer({maxHeaderSize:8192,requestTimeout:12000,headersTimeout:10000},async(req,res)=>{
    for(const [k,v] of Object.entries(headers))res.setHeader(k,v);
    const reply=(status,data)=>{
      res.writeHead(status,{'Content-Type':'application/json'});
      res.end(JSON.stringify(data));
    };
    const setCookie=token=>res.setHeader('Set-Cookie',cookieName+'='+token+
      '; Path=/; HttpOnly; SameSite=Strict; Max-Age='+(token?604800:0)+(secure?'; Secure':''));
    try{
      if(req.headers.host!==new URL(origin).host)fail(403,'Host mismatch.');
      const ip=proxy?req.headers['x-real-ip']:req.socket.remoteAddress;
      if(typeof ip!=='string'||ip.length>64)fail(403,'Invalid proxy address.');
      const path=req.url.split('?')[0];
      if(!path.startsWith('/api/')){
        const asset=path==='/'?'index.html':path.slice(1);
        if(req.method!=='GET'||!assets.includes(asset))fail(404,'Missing resource.');
        const bytes=readFileSync(resolve(dir,asset));
        res.writeHead(200,{'Content-Type':types[extname(asset)]});res.end(bytes);return;
      }
      limit('api:'+ip,6000);
      if(req.headers.origin&&req.headers.origin!==origin)fail(403,'Origin mismatch.');
      const token=req.headers.cookie?.split(/; */).find(c=>c.startsWith(cookieName+'='))?.slice(cookieName.length+1);
      const user=auth.find(token);
      const action=path.slice(5);
      if(action==='session'&&req.method==='GET'){
        if(user)world.touch(user.id);
        return reply(200,{name:user?.name??null,room:user?world.state(user.id):null});
      }
      if(action==='events'&&req.method==='GET'&&user){
        limit('event:'+user.id,40);
        closeStream(user.id,true);
        res.writeHead(200,{'Content-Type':'text/event-stream','X-Accel-Buffering':'no'});
        const s={res,token};streams.set(user.id,s);
        res.on('close',()=>{if(streams.get(user.id)===s)streams.delete(user.id);});
        res.write('data: '+JSON.stringify(world.state(user.id))+'\n\n');return;
      }
      if(req.method!=='POST'||req.headers.origin!==origin||req.headers['content-type']!=='application/json')
        fail(403,'Use the app to submit this request.');
      let data='',size=0;req.setEncoding('utf8');
      for await(const chunk of req){
        size+=Buffer.byteLength(chunk);
        if(size>4096)fail(413,'Message too large.');
        data+=chunk;
      }
      let b;try{b=JSON.parse(data);}catch{fail(400,'Invalid JSON.');}
      if(!b||typeof b!=='object'||Array.isArray(b))fail(400,'Invalid action.');
      if(['signup','login','recover'].includes(action)){
        limit('auth:'+ip,24,300000);
        if(user)fail(409,'Sign out before changing accounts.');
        const name=typeof b.name==='string'?b.name.toLowerCase():'';
        if(name.length<=18)limit('name:'+name+':'+ip,8,300000);
        const u=action==='recover'?await auth.reset(name,b.code,b.password):await auth.verify(name,b.password,action==='signup');
        const key=auth.issue(u);closeStream(u.id,true);
        if(action==='recover')world.leave(u.id);
        setCookie(key);return reply(200,{name:u.name,recovery:u.recovery,room:world.state(u.id)});
      }
      if(!user||auth.find(token)?.id!==user.id)fail(401,'Sign in again.');
      if(action==='notes'){
        limit('notes:'+user.id,920);
        world.hits(user,b);return reply(200,{ok:true});
      }
      limit('player:'+user.id,900);
      if(action==='logout'||action==='delete'){
        if(action==='delete'){
          limit('delete:'+user.id,5);
          await auth.verify(user.name,b.password,false);
          if(auth.find(token)?.id!==user.id)fail(401,'Sign in again.');
          auth.erase(user);
        }else auth.logout(token);
        closeStream(user.id);world.leave(user.id);
        setCookie('');return reply(200,{ok:true});
      }
      if(action==='contacts'){
        limit('contacts:'+user.id,90);
        if(b.op==='ask'||b.op==='report')limit(b.op+':'+user.id,10);
        if(b.op==='write')limit('letters:'+user.id,26);
        const data=auth.contacts(auth,user,b,streams,world.position(user.id));
        if(b.op==='block')world.leave(user.id);
        return reply(200,data);
      }
      if(action==='jam')limit('jam:'+user.id,180);
      else if(action!=='walk')limit('actions:'+user.id,100);
      if(['chat','join','create','report','wave','compose','perform','read'].includes(action))limit(action+':'+user.id,action==='chat'?30:15);
      world.act(user,action,b);
      reply(200,{ok:true});
    }catch(e){
      if(!res.headersSent)reply(e.status||500,{error:e.status?e.message:'Action failed. Please try again.'});
      else res.end();
    }
  });
  return {server,stop(){
    clearInterval(timer);for(const id of streams.keys())closeStream(id);
    server.close();server.closeAllConnections();auth.close();
  }};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  process.umask(0o077);
  const port=Number(process.env.PORT||8787);
  const origin=process.env.PUBLIC_ORIGIN||'http://127.0.0.1:'+port;
  if(process.env.NODE_ENV==='production'&&!origin.startsWith('https://'))throw Error('Production needs PUBLIC_ORIGIN with HTTPS.');
  mkdirSync('private',{recursive:true,mode:0o700});
  const app=makeServer({file:'private/rooftop.sqlite',origin,proxy:process.env.TRUST_LOCAL_PROXY==='1'});
  app.server.listen(port,'127.0.0.1',()=>console.log('The Usual · '+origin));
  for(const signal of ['SIGINT','SIGTERM'])process.once(signal,app.stop);
}
