import {liveJam,forgetTakes} from './jam.js';
import {river} from './river.js';
import {landing,tripAt,zone,tripStops,trips} from './trips.js';
import {journey} from './journey.js';
import {prediction} from './predict.js';
import {interpolate} from './replay.js';
import {contactPanel} from './social.js';
import {makeBoards} from './boards.js';
import {places,arrivals,inTown,raceTrack} from './hood.js';
import {createLife} from './life.js';
import {studio} from './avatar.js';
import {makeWorld,mapView} from './roof3d.js';
import {paintFace} from './art.js';
import {deal,view,move,computer,ranks,suits,rankOf} from './bluff.js';
import {seats,clamp,palettes,pack,unpack,sites,route,constrain,nextDrop,rects} from './space.js';

const $=id=>document.getElementById(id);
const sheet=$('sheet'), panel=$('panel'), board=$('table');
const icons={
 games:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 chat:'M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-8l-6 4v-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2 M8 9h8 M8 13h5',
 crew:'M15 21v-2a6 5 0 0 0-12 0v2 M9 4a4 4 0 1 1 0 8 4 4 0 0 1 0-8 M16 5a3.5 3.5 0 0 1 0 7 M17 15q5 0 5 6',
 look:'M8 3 2 7l3 5 2-1v10h10V11l2 1 3-5-6-4c0 5-8 5-8 0Z',
 settings:'M4 6h3m4 0h9 M4 12h10m4 0h2 M4 18h4m4 0h8 M7 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0 M14 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0 M8 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
 sound:'M3 9h4l5-5v16l-5-5H3Z M16 8q4 4 0 8 M19 5q7 7 0 14',
 muted:'M3 9h4l5-5v16l-5-5H3Z M16 9l6 6 M22 9l-6 6',
 wave:'M6 14 4 9q0-3 2-1l3 4-2-8q1-2 2 0l3 7-1-9q2-1 2 1l2 8 1-7q2-1 2 1v10q-3 10-12 5l-4-5q0-3 4-1 M20 3q3 3 2 7',
 play:'M5 8h11v13H5z M8 5l10-2 3 14-2 1 M10 12l2 3-2 2-2-2z'
};
function icon(key){
  const s=document.createElementNS('http://www.w3.org/2000/svg','svg');
  s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');
  const p=document.createElementNS(s.namespaceURI,'path');p.setAttribute('d',icons[key]);s.append(p);return s;
}
for(const id of ['games','crew','look','chat','settings','wave','talk'])$(id).prepend(icon(id==='talk'?'chat':id));
const el=(tag,text='',cls='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=text;return n;};
const button=(label,fn,cls='')=>{const b=el('button',label,cls);b.type='button';b.onclick=fn;return b;};
const row=(...nodes)=>{const r=el('div','','row');r.append(...nodes);return r;};
const p=text=>el('p',text);
let mode='',timer;
function tell(s) {
  const n=$('toast');(sheet.open?sheet:board.open?board:document.body).append(n);
  n.textContent=s;n.hidden=false;clearTimeout(timer);timer=setTimeout(()=>n.hidden=true,3350);
}
function show(title,key,...children){
  stopRain();
  if(sheet.open)sheet.dispatchEvent(new Event('replace'));
  mode=key;sheet.querySelector('h2').textContent=title;
  panel.replaceChildren(...children);
  if(!sheet.open)sheet.showModal();
  sheet.scrollTop=0;
}
sheet.querySelector('.close').onclick=()=>sheet.close();
sheet.addEventListener('close',()=>{mode='';});
const prefs={sound:true,haptics:true,motion:!matchMedia('(prefers-reduced-motion: reduce)').matches,quality:'high',look:0};
try{Object.assign(prefs,JSON.parse(localStorage.getItem('usual-prefs')||'{}'));}catch{}
function save(){
  try{localStorage.setItem('usual-prefs',JSON.stringify(prefs));}catch{}
  $('sound').replaceChildren(icon(prefs.sound?'sound':'muted'));
}
save();
let audio,studioActive=false,noiseBuffer,drizzle,wetSound=false,nextStep=0;
// Local Foley stays outside the concert recorder's audio bus.
function surfaceSounds(now){
  if(!audio||studioActive||!prefs.sound||document.hidden||sheet.open||board.open)return;
  const pos=position(me);
  const wet=!!prefs.wet&&!tripAt(pos.z);
  if(!wet&&!me.walking&&!wetSound)return;
  if(!noiseBuffer){
    noiseBuffer=audio.createBuffer(1,24000,24000);
    const samples=noiseBuffer.getChannelData(0);
    for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
  }
  const at=audio.currentTime;
  if(wet!==wetSound){
    wetSound=wet;
    if(wet){
      const src=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain();
      src.buffer=noiseBuffer;src.loop=true;filter.type='lowpass';filter.frequency.value=2900;
      gain.gain.value=0;gain.gain.setTargetAtTime(.036,at,.28);
      src.connect(filter).connect(gain).connect(audio.destination);src.start();drizzle={src,gain};
    }else stopRain();
  }
  if(me.walking&&!me.ride&&now>nextStep){
    const src=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain();
    src.buffer=noiseBuffer;filter.type='lowpass';filter.frequency.value=wet?980:inTown(pos.z)?610:360;
    gain.gain.setValueAtTime(.15,at);gain.gain.exponentialRampToValueAtTime(.0001,at+.112);
    src.connect(filter).connect(gain).connect(audio.destination);src.start(at,Math.random()*.8,.12);
    nextStep=now+(inTown(pos.z)?205:239);
  }
}
function stopRain(){
  if(!drizzle)return;
  const at=audio.currentTime;
  drizzle.gain.gain.setTargetAtTime(0,at,.04);
  drizzle.src.stop(at+.24);drizzle=null;wetSound=false;
}
window.addEventListener('pagehide',stopRain);
const playerMusic=new Audio();
playerMusic.preload='none';playerMusic.loop=true;playerMusic.volume=.25;
function music(){
  if(studioActive||!prefs.sound||document.hidden)stopRain();
  if(studioActive||!prefs.music||!prefs.sound||document.hidden){playerMusic.pause();return;}
  if(!playerMusic.src)playerMusic.src='/market.wav';
  if(playerMusic.paused)playerMusic.play().catch(()=>{});
}
document.addEventListener('visibilitychange',music);
window.addEventListener('pagehide',()=>playerMusic.pause());

function tone(freq=480,ms=60,strong=false){
  if(strong&&prefs.haptics&&navigator.userActivation?.hasBeenActive)navigator.vibrate?.(18);
  if(!prefs.sound||!audio||document.hidden)return;
  const osc=audio.createOscillator(),vol=audio.createGain(),t=audio.currentTime;
  osc.connect(vol).connect(audio.destination);osc.frequency.value=freq;
  osc.frequency.exponentialRampToValueAtTime(freq*.75,t+ms/1000);
  vol.gain.setValueAtTime(.052,t);vol.gain.exponentialRampToValueAtTime(.0001,t+ms/1000);
  osc.start(t);osc.stop(t+ms/1000);
}
function wakeAudio(){
  if(window.AudioContext&&!audio)audio=new AudioContext({latencyHint:'interactive'});
  if(audio?.state==='suspended')audio.resume().catch(()=>{});
  return audio;
}
window.addEventListener('pointerdown',()=>{
  if(prefs.music&&playerMusic.paused)music();
  wakeAudio();
},{passive:true,capture:true});
$('sound').onclick=()=>{prefs.sound=!prefs.sound;travel.stop();save();music();tone();tell(prefs.sound?'Sound on':'Sound off');};

let solo=null;
let canvas=$('world'),scene,near,inSky;
try{
  const context=canvas.getContext('webgl2',{alpha:false,antialias:true});
  if(context)scene=makeWorld(canvas,context);
}catch{
  const replacement=canvas.cloneNode();canvas.replaceWith(replacement);canvas=replacement;
}
if(!scene)scene=mapView(canvas);
else document.body.classList.add('is3d');
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();tell('Graphics interrupted. Restoring the roof…');});
const resize=()=>scene.resize(prefs.quality);
window.addEventListener('resize',resize);resize();
let trial=null,ghost=null,letter=null;
let user='',room=null,channel,connection=false,syncing=false;
let people=[],me,goal,dir={x:0,y:0},lastWalk=0,walkingSent=false;
let localGame=null,game=null,botTimer,practiceSize=3,practiceChat=[],lastMessage='';
const muted=new Set();
const aliases=['You','Zain','Sana','Daniyal','Iqra','Hamza'];
function spawn(p){
  const [x,y]=seats[p.seat];
  return {x,y,tx:x,ty:y,waving:0,facing:x>660?-1:1,look:p.seat,...p};
}
function practice(){
  letter=null;$('findLetter').hidden=true;muted.clear();trial=ghost=solo=null;room=null;localGame=null;game=null;goal=null;lastMessage='';
  clearTimeout(botTimer);if(board.open)board.close();
  const order=[[],[],[0,3],[0,2,4],[0,2,3,4],[0,1,2,4,5],[0,1,2,3,4,5]][practiceSize];
  people=aliases.slice(0,practiceSize).map((name,i)=>spawn({name,seat:order[i],look:i}));
  me=people[0];me.avatar=prefs.avatar;me.look=prefs.look;scene.reset();updateHud();
}
function updateHud(){
  const place=position(me).z,trip=tripAt(place);
  const count=people.filter(v=>zone(position(v).z)===zone(place)).length;
  $('roofname').textContent=trip?trip.title:inTown(place)?'Lahore · Old City':room?'Friends’ roof':'My rooftop';
  $('connection').textContent=(room?(connection?'Live':'Reconnecting'):'Practice')+' · '+count+' here';
  $('rooms').classList.toggle('live',!!room&&connection);
  near=closest();inSky=scene.sky;
  const action=trial?'Circuit':(solo||room?.race?.target)?'Kite Run':inSky?'Back to roof':!near?'Explore':near.id!=='bluff'?near.action:game?'Back to table':room&&!room.host?'View table':'Play Bluff';
  $('play').replaceChildren(icon('play'),action);
}
practice();
try{
  const saved=sessionStorage.getItem('roof-return');
  sessionStorage.removeItem('roof-return');
  if(saved){
    const site=sites.find(s=>s.id===saved);
    if(!site&&arrivals.some(s=>s.id===saved))setTimeout(()=>arrive(saved),0);
    if(site){Object.assign(me,pack(site.dx,site.dz),{angle:Math.PI});updateHud();}
  }
}catch{}
function launchLights(colors,age){
  me.lanterns={colors,start:performance.now()-age};
  if(age<1500&&!town()){
    tell('Lanterns for '+colors.length+' · Wave together to light the roof');
    tone(784,180,true);setTimeout(()=>tone(988,210),180);setTimeout(()=>tone(1175,240),360);
  }
}
function wave(p){p.waving=performance.now()+1700;}
function speak(p,text){
  if(!p)return;
  p.bubble=text;p.until=performance.now()+3800;
}
$('wave').onclick=()=>{
  tone(620,115,true);wave(me);
  if(room)send('wave');
  else {
    const original=me;
    setTimeout(()=>{
      if(room||!people[1]||me!==original)return;
      wave(people[1]);
      if(!town()&&!solo&&!(me.lanterns?.start+12000>performance.now()))
        launchLights([me.look,people[1].look],0);
    },550);
  }
};
let prev=0,stickId;
function launchKites(){
  if(room){if(room.host)send('race');else tell('The host starts Kite Run.');return;}
  const start=position(me);
  solo={target:nextDrop(start,n=>Math.floor(Math.random()*n)),caught:0,started:performance.now()};
  beginRun();
}
function beginRun(){
  goal=null;stop();scene.reset();scene.rotate(0,71);scene.zoom(1.29);
  if(sheet.open&&!['recovery','login','signup'].includes(mode))sheet.close();
  updateHud();
}
function endRun(){
  if(room){
    if(room.host)send('end');else tell('Catch the gold kite. The host can end the run.');
  }else{solo=null;goal=null;scene.reset();updateHud();}
}
function raceMenu(){
  const current=room?.race||solo;
  if(current?.target){
    const scores=current.scores?.map(a=>a.name+' · '+a.points).join('     ')||'Solo time trial';
    const items=[p(scores),p('Move within 1.25 m of the kite. Follow the compass or tap the ground to run.'),
      button('Resume',()=>sheet.close(),'gold')];
    if(!room||room.host)items.push(button('End run',()=>{sheet.close();endRun();}));
    return show('Kite Run','kites',...items);
  }
  const items=[p(room?'Race to each gold kite. The first person there gets a point. Most points after five catches wins.':'Chase five gold kites across the deck. Follow the arrow, walk with the joystick or tap the floor. Beat your best time.')];
  if(!room||room.host)items.push(button(room?'Start for everyone':'Start solo run',launchKites,'gold'));
  else items.push(p('The host can start the race.'));
  if(!room&&prefs.best)items.push(p('Best on this device · '+prefs.best+' s'));
  show('Kite Run','kites',...items);
}
function chase(now){
  const a=position(me);
  if(solo&&Math.hypot(a.x-solo.target.x,a.z-solo.target.z)<=1.25){
    tone(840+solo.caught*80,135,true);wave(me);
    if(++solo.caught===5){
      const time=Number(((now-solo.started)/1000).toFixed(1));
      if(!prefs.best||time<prefs.best){prefs.best=time;save();}
      endRun();$('compass').hidden=true;
      show('Five caught!','result',p(time+' seconds   ·   Personal best '+prefs.best+' s'),
        button('Run again',launchKites,'gold'),button('Back to the roof',()=>sheet.close()));return;
    }
    solo.target=nextDrop(solo.target,n=>Math.floor(Math.random()*n));
  }
  const run=room?.race||solo,compass=$('compass');
  if(compass.hidden!==!run?.target)compass.hidden=!run?.target;
  if(!run?.target)return;
  const dx=run.target.x-a.x,dz=run.target.z-a.z;
  const dir=Math.atan2(dx,-dz)+scene.yaw;
  $('needle').style.transform='rotate('+dir+'rad)';
  $('progress').textContent='Kite '+(run.caught+1)+'/5 · '+Math.ceil(Math.hypot(dx,dz))+' m';
  $('score').textContent=room?'You · '+run.scores.find(s=>s.name===me.name).points:((now-run.started)/1000).toFixed(1)+' s';
}
function position(a){return unpack(a.x,a.y);}
function go(s){
  if(trial)return;
  if(zone(position(me).z)!==zone(s.z))return arrive(tripAt(s.z)?.id||(inTown(s.z)?s.id:'terrace'));
  if(solo||room?.race?.target)return;
  scene.reset();
  goal=route(position(me),{x:s.dx,z:s.dz});
  if(!goal.length){goal=null;tell('Try another spot.');return;}
  goal.station=s.id;updateHud();
  $('banner').hidden=false;$('banner').textContent='Walking to '+s.title;
}
function use(s){
  if(trial)return stopChoice();
  if(tripAt(position(me).z))return travel.use(s);
  if(town())return s?street(s):townMap();
  if(solo||room?.race?.target)return raceMenu();
  if(!s)return map();
  if(s.id==='sky'&&!document.body.classList.contains('is3d'))return tell('Sky view needs WebGL 2.');
  if(s.id==='bluff')openTable();
  else if(s.id==='sky'){scene.skyline();updateHud();}
  else arcade(s.id);
}
function map(){
  if(solo||room?.race?.target)return raceMenu();
  const a=position(me);
  const choices=sites.map(s=>{
    const d=Math.hypot(s.x-a.x,s.z-a.z);
    const b=button(s.title,()=>{sheet.close();go(s);},'destination');
    b.append(el('small',Math.round(d)+' m   ›'));return b;
  });
  const plan=el('div','','plan');
  for(const [x,z,w,h] of rects){
    const furniture=el('i');
    Object.assign(furniture.style,{left:((x-w+15)/30*100)+'%',top:((z-h+12)/24*100)+'%',width:w/15*100+'%',height:h/12*100+'%'});
    plan.append(furniture);
  }
  sites.forEach((s,i)=>{
    const dot=button(s.title,choices[i].onclick);
    dot.style.left=(s.x+15)/30*100+'%';dot.style.top=clamp((s.z+12)/24*100,11,89)+'%';
    plan.append(dot);
  });
  for(const person of people){
    const pos=position(person),pin=el('span');
    pin.style.left=(pos.x+15)/30*100+'%';pin.style.top=(pos.z+12)/24*100+'%';
    pin.style.background=person===me?'#ffe189':palettes[person.look];pin.title=person.name;plan.append(pin);
  }
  show('Explore the roof','map',button('Explore neighbourhood',townMap,'gold'),button('Riverlights · Music festival',()=>arrive('river'),'teal'),plan,p('You are the gold dot. Tap a place to walk there. Drag the view to look around and pinch to zoom.'),...choices);
}
canvas.addEventListener('visit',e=>{const s=[...sites,...places,...river.sites,...trips.flatMap(t=>t.sites)].find(v=>v.id===e.detail);if(s)go(s);});
const town=()=>inTown(position(me).z);
function pose(kind,person=me){
  person.pose=kind;person.poseUntil=performance.now()+(kind==='jump'?700:kind==='sit'?45000:4800);
  if(person===me&&room)send('pose',{pose:kind});
  if(person===me)tone(600,70,true);
}
async function arrive(id){
  if(solo||room?.race?.target)return tell('Finish Kite Run first.');
  const stopAt=[...arrivals,...tripStops].find(s=>s.id===id);if(!stopAt)return;
  if(room&&!await send('travel',{stop:id}))return;
  letter=null;$('findLetter').hidden=true;stop();goal=null;stopTrial();scene.reset();
  if(sheet.open)sheet.close();
  Object.assign(me,pack(landing(stopAt,room?me.seat:0),stopAt.z),{angle:0,ride:0,poseUntil:0});
  if(!room)people.slice(1).forEach((bot,i)=>{
    const [x,y]=seats[bot.seat],a=constrain(stopAt.x+(i%2?-1:1)*(2+i*.45),stopAt.z-1.5-Math.floor(i/2));
    Object.assign(bot,id==='terrace'?{x,y}:pack(a.x,a.z),{angle:i%2?.65:-.65});
  });
  updateHud();tone(688,100,true);
  const trip=tripAt(stopAt.z);
  if(trip){scene.rotate(0,-21);tell('Map · Instruments and '+trip.game);}
  return true;
}
function townMap(){
  if(solo||room?.race?.target)return raceMenu();
  const plan=el('div','','townMap'),options=el('div','','twins');
  const roads=[-83,-44,0,44,83];
  for(const x of roads){const line=el('i');line.style.left=(50+x/2)+'%';plan.append(line);}
  for(const z of [96,132,166]){const line=el('i','','across');line.style.top=(z-32)/2+'%';plan.append(line);}
  for(const [i,s] of places.entries()){
    const id=s.id==='roof'?'terrace':s.id;
    const b=button((i+1)+'  '+s.title,()=>arrive(id));b.dataset.stop=id;options.append(b);
    const mark=button(i+1,()=>arrive(id));mark.title=s.title;
    mark.style.left=(50+s.x/2)+'%';mark.style.top=(s.z-32)/2+'%';plan.append(mark);
  }
  for(const a of people){
    const pos=position(a);if(zone(pos.z)!=="square")continue;
    const dot=el('span');dot.style.left=(50+pos.x/2)+'%';dot.style.top=(pos.z-32)/2+'%';
    dot.style.background=a===me?'#ffdb69':palettes[a.look];plan.append(dot);
  }
  show('The neighbourhood','town',button(town()?'Return to rooftop':'Visit Market Square',()=>arrive(town()?'terrace':'square'),'gold'),button('Riverlights · Music festival',()=>arrive('river'),'teal'),plan,
    p('Tap a number for a quick ride. On the street, tap a sign to walk to it.'),options);
}
async function ride(n){
  if(room&&!await send('ride',{ride:n}))return;
  me.ride=n;me.poseUntil=0;if(sheet.open)sheet.close();updateHud();
}
function garage(){
  show('Motor club','garage',p('Drive with the joystick or tap a street. Head to Time trial to race your best run.'),...['Walk','Bicycle','Motorbike','City car'].map((s,i)=>button(s,()=>ride(i),(me.ride||0)===i?'gold':'')),
    button('Go to time trial',()=>arrive('course')));
}
async function startTrial(){
  if(!me.ride)await ride(2);
  if(!me.ride)return;
  if(sheet.open)sheet.close();scene.reset();goal=null;
  trial={start:performance.now(),index:1,frames:[],ride:me.ride};
  try{ghost=JSON.parse(localStorage.getItem('theusual-drive-'+me.ride));}catch{ghost=null;}
}
function stopTrial(){trial=ghost=null;me.ghost=null;me.gate=null;$('compass').hidden=true;}
function driving(now){
  if(!trial){me.gate=me.ghost=null;return;}
  const a=position(me),elapsed=now-trial.start;
  if(elapsed>300000||!town()){stopTrial();tell('Time trial ended.');return;}
  if(!trial.frames.length||elapsed-trial.frames.at(-1)[0]>100)trial.frames.push([Math.round(elapsed),+a.x.toFixed(2),+a.z.toFixed(2),+(me.angle||0).toFixed(2)]);
  me.ghost=interpolate(ghost,elapsed);
  const [x,z]=raceTrack[trial.index];me.gate={x,z};
  const dx=x-a.x,dz=z-a.z,d=Math.hypot(dx,dz);
  $('compass').hidden=false;$('needle').style.transform='rotate('+(Math.atan2(dx,-dz)+scene.yaw)+'rad)';
  $('progress').textContent='Gate '+trial.index+'/'+(raceTrack.length-1)+' · '+Math.ceil(d)+' m';
  $('score').textContent=(elapsed/1000).toFixed(1)+' s';
  if(d<4.5){
    tone(880,160,true);
    if(++trial.index===raceTrack.length){
      let record=null;try{record=JSON.parse(localStorage.getItem('theusual-drive-'+trial.ride));}catch{}
      const best=(!record||elapsed<record.time),beat=trial.challenge?(elapsed<ghost.time?' · Beat the ghost!':' · Ghost won'):'';

      if(best)try{localStorage.setItem('theusual-drive-'+trial.ride,JSON.stringify({time:elapsed,frames:trial.frames}));}catch{tell('Storage full. Replay not saved.');}
      stopTrial();show('Finish line','finish',p((elapsed/1000).toFixed(1)+' seconds'+beat+(best?' · New record':'')),button('Race again',startTrial,'gold'));
    }
  }
}
function street(s){
  if(s.id==='roof')return arrive('terrace');
  if(s.id==='style')return look();
  if(s.id==='garage')return garage();
  if(s.id==='course')return show('Street circuit','course',p('Follow the arrow through eleven gates. Your fastest run for each vehicle becomes a ghost you can race.'),button('Start time trial',startTrial,'gold'),button('Choose vehicle',garage));
  if(s.id==='lounge')return $('games').click();
  life.place(s.id);
}
function stopChoice(){
  if(trial)return show('Time trial','drive',button('Continue',()=>sheet.close(),'gold'),button('Quit race',()=>{stopTrial();sheet.close();updateHud();}));
  if(tripAt(position(me).z))travel.map();else if(town())townMap();else map();
}
$('town').onclick=()=>trial?stopChoice():townMap();
$('actions').onclick=()=>life.phone();
$('explore').onclick=()=>stopChoice();

$('reset').onclick=()=>{scene.reset();updateHud();};
function closest(){
  const a=position(me);
  if(goal?.station)return undefined;
  return (tripAt(a.z)?.sites??(inTown(a.z)?places:sites)).find(s=>Math.hypot(s.x-a.x,s.z-a.z)<=s.r);
}
function frame(now){
  requestAnimationFrame(frame);
  if((sheet.open&&prev)||document.hidden||now-prev<(prefs.quality==='eco'?32:14))return;
  const dt=Math.min(.12,(now-prev)/1000);prev=now;
  travel.frame(me);
  if(letter){
    const d=Math.hypot(position(me).x-letter.site.x,position(me).z-letter.site.z);
    const title=d<4.4?'Open letter from '+letter.name:'Find · '+letter.site.title+'   '+Math.ceil(d)+' m';
    if($('findLetter').textContent!==title)$('findLetter').textContent=title;
    $('findLetter').hidden=!!me.concert;
  }
  for(const a of people){
    const at=position(a);
    let dx=0,dz=0;
    if(a===me&&!board.open){
      const c=Math.cos(scene.yaw),s=Math.sin(scene.yaw);
      dx=dir.x*c+dir.y*s;dz=dir.y*c-dir.x*s;
      if(goal?.length){dx=goal[0].x-at.x;dz=goal[0].z-at.z;}
    }else if(a!==me&&room){
      const b=unpack(a.tx,a.ty);dx=b.x-at.x;dz=b.z-at.z;
    }
    const mag=Math.hypot(dx,dz),direct=a===me&&!goal;
    const speed=tripAt(at.z)===river?11:inTown(at.z)?[6.4,10.6,16.5,19.5][a.ride||0]:4.35;
    const step=direct?dt*speed*Math.min(mag,1):Math.min(mag,dt*(a===me?speed:Math.max(6,speed*1.3)));
    a.walking=mag>(direct?.084:.001);
    if(a.walking){
      if(a===me&&scene.sky)scene.reset();
      if(a.pose==='sit')a.poseUntil=0;
      a.angle=Math.atan2(dx,dz);a.facing=dx>0?1:-1;
      const next=constrain(at.x+dx*step/mag,at.z+dz*step/mag);
      Object.assign(a,pack(next.x,next.z));
      if(a===me&&goal&&mag>.1&&Math.hypot(next.x-at.x,next.z-at.z)<.0001)goal=null;
      if(!direct&&a!==me&&Math.hypot(next.x-at.x,next.z-at.z)<.001)Object.assign(a,{x:a.tx,y:a.ty});
    }
    if(a===me&&goal&&(mag<=step+.005||!a.walking)){
      goal.shift();if(!goal.length)goal=null;
    }
  }
  if(!goal&&!$('banner').hidden)$('banner').hidden=true;
  if(me.cinema&&me.walking)me.cinema=false;
  if(near!==closest()||scene.sky!==inSky)updateHud();
  if(room&&connection&&!syncing&&((me.walking&&now-lastWalk>130)||(!me.walking&&walkingSent))){
    lastWalk=now;walkingSent=me.walking;syncing=true;
    api('walk',{x:me.x,y:me.y}).catch(()=>{
      if(room?.race?.target&&Number.isFinite(me.tx)){Object.assign(me,{x:me.tx,y:me.ty});goal=null;}
    }).finally(()=>syncing=false);
  }
  if(!trial)chase(now);driving(now);
  surfaceSounds(now);
  scene.render(people,me,now,prefs.motion,board.open,room?.race?.target||solo?.target);
}
requestAnimationFrame(frame);
const stick=$('stick');
function tilt(e){
  if(e.pointerId!==stickId)return;
  const r=stick.getBoundingClientRect();
  const x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
  const d=Math.max(Math.hypot(x,y),r.width*.32);
  dir={x:x/d,y:y/d};goal=null;
  stick.firstElementChild.style.transform='translate('+dir.x*60+'%,'+dir.y*60+'%)';
}
function stop(){
  stickId=null;dir={x:0,y:0};stick.firstElementChild.style.transform='';
}
stick.onpointerdown=e=>{stickId=e.pointerId;stick.setPointerCapture(stickId);tilt(e);};
stick.onpointermove=tilt;
stick.onlostpointercapture=stick.onpointercancel=stick.onpointerup=stop;
window.addEventListener('blur',stop);
const touches=new Map();
let dragged=false;
function pinch(){
  const [a,b]=touches.values();return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y));
}
canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId);
  dragged=touches.size>0;
  touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
};
canvas.onpointermove=e=>{
  const pt=touches.get(e.pointerId);if(!pt)return;
  const dx=e.clientX-pt.x,dy=e.clientY-pt.y;
  if(!dragged&&Math.hypot(dx,dy)<5)return;
  dragged=true;
  const multi=touches.size>1,dist=multi?pinch():0;
  pt.x=e.clientX;pt.y=e.clientY;
  if(multi)scene.zoom(dist/pinch());else scene.rotate(dx,dy);
};
canvas.onpointercancel=canvas.onlostpointercapture=e=>touches.delete(e.pointerId);
canvas.onpointerup=e=>{
  if(!touches.delete(e.pointerId)||dragged)return;
  const dest=scene.point(e.clientX,e.clientY);
  if(dest?.site&&(solo||room?.race?.target))return;
  if(dest?.site){if(near===dest.site)use(near);else go(dest.site);return;}
  if(dest){goal=route(position(me),dest);if(!goal.length)goal=null;}
};
canvas.onwheel=e=>{e.preventDefault();scene.zoom(Math.exp(clamp(e.deltaY,-150,150)*.0016));};
window.addEventListener('blur',()=>{touches.clear();goal=null;});
const arrows={w:[0,-1],a:[-1,0],s:[0,1],d:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
window.addEventListener('keydown',e=>{
  if(sheet.open||board.open||!arrows[e.key])return;
  const [x,y]=arrows[e.key];goal=null;dir={x,y};
});
window.addEventListener('keyup',e=>{if(arrows[e.key])stop();});
const bundled=location.hostname==='appassets.androidplatform.net';
async function api(action,body){
  const opts=body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)};
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),12000);
  let resp,data;
  try{
    resp=await fetch('/api/'+action,{...opts,signal:controller.signal});
    data=await resp.json();
  }catch{throw Error('Cannot reach the rooftop server. Check the connection.');}
  finally{clearTimeout(timeout);}
  if(!resp.ok){
    if(resp.status===401&&user&&action!=='delete')signOut();
    throw Error(data.error||'Please try again.');
  }
  return data;
}
async function send(action,body={}){
  try{await api(action,body);return true;}
  catch(e){tell(e.message);return false;}
}
function syncRoom(next){
  const old=room;
  if(!next){
    jam.sync(null);reads.sync(null);boards.sync(null);
    if(room){practice();if(sheet.open)sheet.close();tell('You’re back on your practice roof.');}
    return;
  }
  if(!old){practice();practiceChat=[];}
  room=next;travel.sync(next);
  people=next.players.map(p=>{
    const prior=old&&people.find(a=>a.name===p.name);
    const a=prior||spawn(p);
    if(p.name!==user&&(a.lastTrip!==p.lastTrip||inTown(position(a).z)!==inTown(unpack(p.x,p.y).z)))Object.assign(a,{x:p.x,y:p.y});
    if(prior&&a.posed!==p.posed&&p.pose){a.pose=p.pose;a.poseUntil=performance.now()+(p.pose==='sit'?45000:p.pose==='jump'?700:4800);}
    a.lastTrip=p.lastTrip;a.posed=p.posed;a.ride=p.ride||0;
    a.tx=p.x;a.ty=p.y;a.look=p.look;a.avatar=p.name===user?prefs.avatar:p.avatar;
    if(prior&&p.wave!==a.wave)wave(a);
    a.wave=p.wave;
    return a;
  });
  me=people.find(p=>p.name===user);
  if(!me){practice();return;}
  if(next.lanterns&&next.lanterns.at!==old?.lanterns?.at)
    launchLights(next.lanterns.colors,next.serverTime-next.lanterns.at);
  else if(next.lanterns&&me.lanterns)me.lanterns.colors=next.lanterns.colors;
  jam.sync(next);
  if(next.race?.target&&old?.race?.id!==next.race.id){beginRun();tell('Kite Run · Catch five gold kites!');}
  if(next.race&&old?.race?.id===next.race.id&&old.race.caught<next.race.caught){
    const winner=people.find(p=>p.name===next.race.last);
    if(winner){wave(winner);tone(910,125,true);speak(winner,'Caught it!');}
  }
  if(old?.race?.target&&!next.race?.target){
    scene.reset();goal=null;
    if(next.race?.caught===5){
      const standings=[...next.race.scores].sort((a,b)=>b.points-a.points);
      const result=standings.map(a=>a.name+' · '+a.points).join('     ');
      if(!sheet.open||mode==='kites')show('Kite Run results','result',p(result),button('Back to roof',()=>sheet.close(),'gold'));
      else tell(result);
    }else{if(mode==='kites')sheet.close();tell(next.notice||'Kite Run ended.');}
  }
  if(next.offer&&next.offer.id!==old?.offer?.id&&(sheet.open||board.open)){
    send('respond',{id:next.offer.id,yes:false});
  }else if(next.offer&&next.offer.id!==old?.offer?.id){
    const id=next.offer.id;
    show('High five?','offer',p(next.offer.from+' is offering a high five.'),button('Accept',async()=>{if(await send('respond',{id,yes:true}))sheet.close();},'gold'),button('Pass',()=>{send('respond',{id,yes:false});sheet.close();}));
  }
  if(old?.offer&&!next.offer&&mode==='offer')sheet.close();
  reads.sync(next.reads);boards.sync(next.board);
  if(!old)send('look',{look:prefs.look,avatar:prefs.shareStyle&&prefs.styleOwner===user?prefs.avatar:null});
  const m=next.chat.at(-1);
  if(m&&m.id!==lastMessage&&!muted.has(m.name)){
    lastMessage=m.id;speak(people.find(a=>a.name===m.name),m.text);
    if(board.open&&!sheet.open)tell(m.name+' · '+m.text.slice(0,50));
  }
  if(mode==='chat'&&sheet.open)fillChat();
  if(mode==='crew'&&sheet.open&&(!old||next.players.some((p,i)=>p.lastTrip!==old.players[i]?.lastTrip)||old.code!==next.code||old.players.length!==people.length||!!old.game!==!!next.game))crew();
  if(next.game){
    const fresh=next.game.round!==game?.round;
    if(fresh||game.seq!==next.game.seq){
      game=next.game;
      if(fresh){if(sheet.open)sheet.close();displayTable();}
      else if(board.open)renderTable();
    }
  }else if(game){game=null;board.close();tell(next.notice||'Table closed.');}
  updateHud();
}
function signOut(){
  channel?.close();channel=null;connection=false;user='';prefs.styleOwner='';prefs.shareStyle=false;save();practiceChat=[];practice();
  if(sheet.open)sheet.close();
}
function connected(data){
  user=data.name;
  channel?.close();
  if(!user)return;
  syncRoom(data.room);
  const stream=channel=new EventSource('/api/events');
  stream.addEventListener('replaced',()=>{
    if(stream!==channel)return;
    signOut();tell('This account is now playing in another window.');
  });
  stream.onopen=()=>{connection=true;updateHud();};
  stream.onmessage=e=>{if(channel===stream)syncRoom(JSON.parse(e.data));};
  stream.addEventListener('notes',e=>{if(channel===stream)jam.receive(JSON.parse(e.data));});
  stream.onerror=async()=>{
    if(channel!==stream)return;
    connection=false;updateHud();
    try{
      const status=await api('session');
      if(channel!==stream)return;
      if(status.name!==user){signOut();tell('Session ended. Please sign in again.');}
      else if(stream.readyState===EventSource.CLOSED)setTimeout(()=>{if(stream===channel)connected(status);},3000);
    }catch{}
  };
}
if(!bundled)api('session').then(data=>{if(data.name&&!user)connected(data);}).catch(e=>tell(e.message));
function field(title,type,place,complete){
  const label=el('label',title),input=el('input');
  input.type=type;input.placeholder=place;input.required=true;input.autocomplete=complete;
  label.append(input);return [label,input];
}
function showRecovery(code){
  const secret=el('div',code,'inset secret');
  show('Save your recovery code','recovery',
    p('Save this code in your password manager. It can reset your passphrase. Never send it to someone else.'),
    secret,p('Shown once. A reset replaces the code and signs out other devices.'),
    button('I’ve saved it',crew,'gold'));
}
function login(signup=false,reset=false){
  if(bundled){
    show('Private rooms','account',p('Play here offline, or connect to a laptop running The Usual over USB.'),
      p('On your laptop, start the server and run adb reverse tcp:8787 tcp:8787.'),
      button('Connect to laptop',()=>location.assign('http://127.0.0.1:8787/'),'gold'),button('Keep practising',()=>sheet.close()));
    return;
  }
  const f=el('form'),[a,name]=field('Player name','text','e.g. chai_club','username'),
  [b,pass]=field('Passphrase','password','15–128 characters',signup?'new-password':'current-password');
  name.minLength=3;name.maxLength=18;name.pattern='[A-Za-z0-9_]{3,18}';name.autocapitalize='none';
  pass.minLength=15;pass.maxLength=128;
  const submit=el('button',reset?'Reset passphrase':signup?'Create account':'Sign in','gold');
  const [codeLabel,code]=field('Recovery code','text','Your saved code','off');
  if(reset){
    pass.autocomplete='new-password';
    f.append(codeLabel);
  }
  f.append(a,b,submit);
  f.onsubmit=async e=>{
    e.preventDefault();submit.disabled=true;
    try{const data=await api(reset?'recover':signup?'signup':'login',{name:name.value.trim(),password:pass.value,code:reset?code.value.trim():undefined});
      pass.value=code.value='';connected(data);if(data.recovery)showRecovery(data.recovery);else crew();
    }catch(e){tell(e.message);}finally{submit.disabled=false;}
  };
  show(reset?'Recover account':signup?'Create account':'Sign in','account',
    p(reset?'Provide your saved recovery code and choose a new passphrase.':signup?'Use a nickname and save your recovery code. By joining you agree to keep chat safe. No threats, sexual content, bullying, spam or sharing private details. Report or block abuse.':'Enter a private rooftop with up to five friends.'),
    f,button(signup||reset?'I have an account':'Create account',()=>login(!signup&&!reset)),...(!signup&&!reset?[button('Forgot passphrase?',()=>login(false,true))]:[]),privacy());
}
function crew(){
  if(!user){login();return;}
  const bits=[p('Signed in as '+user),button('Friends & mail',contacts,'teal')];
  if(!room){
    const pair=field('Invite from a friend','text','8-character code','off'), code=pair[1];
    code.maxLength=8;code.autocapitalize='characters';
    bits.push(button('Create private roof',async()=>{if(await send('create'))crew();},'gold'),
      pair[0],button('Join roof',async()=>{if(await send('join',{code:code.value.trim()}))crew();}));
  }else{
    if(room.host){
      bits.push(row(el('span',room.code,'invite'),button('New code',()=>send('rotate'))),
        p('Share privately. Expires '+new Date(room.until).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})+'.'));
    }
    for(const a of people){
      const dot=el('div','','dot');dot.style.background=palettes[a.look];
      const r=row(dot,el('span',a.name+(a===people[0]?' · Host':'')));r.classList.add('who');
      if(a!==me){
        r.append(button(muted.has(a.name)?'Unmute':'Mute',()=>{
          if(muted.has(a.name))muted.delete(a.name);else{muted.add(a.name);a.until=0;}
          crew();tell(muted.has(a.name)?'Chat and Jam muted for this visit.':'Chat and Jam unmuted.');
        }));
        if(room.host)r.append(button('Remove',()=>send('remove',{name:a.name})));
        r.append(button('Block',()=>show('Block '+a.name+'?','confirm',
          p('You will leave this room. You cannot join each other’s rooms after blocking.'),
          button('Block and leave',()=>send('block',{name:a.name}),'danger'),button('Cancel',crew))));
      }bits.push(r);
      const apart=zone(position(a).z);
      if(a!==me&&apart!==zone(position(me).z)&&!room.board&&!room.reads&&!game&&!room.race?.target)
        bits.push(button('Meet '+a.name+' · '+(tripAt(position(a).z)?.title??(apart==='square'?'Old City':'Rooftop')),()=>arrive(apart),'teal'));
    }
    if(room.host&&(game||room.board||room.reads))bits.push(button('End round for everyone',async()=>{if(await send('end'))crew();}));
    bits.push(button('Leave rooftop',()=>send('leave'),'danger'));
  }
  bits.push(button('Sign out',async()=>{if(await send('logout'))signOut();}));
  show(room?'Rooftop · '+people.length+'/6':'Friends','crew',...bits);
}
$('rooms').onclick=$('crew').onclick=crew;
function privacy(){
  const link=el('a','Privacy & local data');link.href='/privacy.html';return link;
}
function fillChat(){
  const m=$('messages');if(!m)return;
  m.replaceChildren();
  const chat=room?room.chat.filter(v=>!muted.has(v.name)):practiceChat;
  if(!chat.length)m.append(p(room?'Say hello to the roof.':'Try a speech bubble. Only you can see it.'));
  for(const msg of chat){
    const line=el('div','','message'),who=row(el('b',msg.name,'teal'));
    if(room&&msg.name!==user)who.append(button('Report',()=>show('Report message?','report',
      p('The selected message will be saved for review for up to 30 days.'),
      button('Send report',async()=>{if(await send('report',{id:msg.id})){chatPanel();tell('Report recorded.');}}),button('Cancel',chatPanel))));
    line.append(who,p(msg.text));m.append(line);
  }
  m.scrollTop=m.scrollHeight;
}
function chatPanel(){
  const m=el('div','','stack');m.id='messages';
  const f=el('form','','row composer'),input=el('input'),submit=el('button','Send','gold');
  input.placeholder='Message the roof';input.maxLength=200;input.required=true;input.setAttribute('aria-label','Message');
  f.append(input,submit);
  f.onsubmit=async e=>{
    e.preventDefault();const text=input.value.trim();if(!text)return;
    if(room){if(!await send('chat',{text}))return;}
    else{practiceChat.push({name:'You',text});practiceChat=practiceChat.slice(-20);speak(me,text);fillChat();}
    input.value='';input.focus();
  };
  show(room?'Rooftop chat':'Practice chat','chat',m,f);fillChat();input.focus();
}
$('chat').onclick=$('talk').onclick=chatPanel;
function look(){
  const submit=async(look,avatar,shareStyle)=>{
    shareStyle=!!user&&shareStyle;
    if(room&&!await send('look',{look,avatar:shareStyle?avatar:null}))return false;
    Object.assign(prefs,{look,avatar,shareStyle,styleOwner:shareStyle?user:''});save();Object.assign(me,{look,avatar,angle:scene.yaw});tone(750,135,true);return true;
  };
  studio({el,p,row,button,show,sheet,prefs:{...prefs,signedIn:!!user,shareStyle:prefs.shareStyle&&prefs.styleOwner===user},submit,tell,reset:()=>submit(0,null,false)});
}
$('look').onclick=look;
function settings(){
  const options=[['Sound effects','sound'],['Music · Market lights','music'],['Vibration when supported','haptics'],['Extra motion','motion']].map(([title,key])=>{
    const toggle=button(prefs[key]?'On':'Off',()=>{prefs[key]=!prefs[key];if(key==='sound')travel.stop();save();music();settings();},prefs[key]?'teal':'');
    return row(el('span',title),toggle);
  });
  options.push(row(el('span','Graphics'),button(({high:'High',ultra:'Ultra',eco:'Battery saver'})[prefs.quality],()=>{
    prefs.quality=({high:'ultra',ultra:'eco',eco:'high'})[prefs.quality]||'high';save();resize();settings();
  })),button(user?'Account · '+user:'Sign in or create account',crew));
  if(user)options.push(button('Privacy controls',contacts.privacy),button('Delete account',()=>{
    const [label,pass]=field('Confirm your passphrase','password','Passphrase','current-password');
    show('Delete account?','delete',p('Permanently delete your profile, session, friends, mail, reports and blocks. You will also leave any active table.'),
      label,button('Permanently delete',async()=>{if(await send('delete',{password:pass.value})){signOut();tell('Account deleted.');}},'danger'),button('Cancel',settings));
  },'danger'));
  options.push(button('Clear local data',()=>show('Clear saved items?','erase',
    p('Removes local photos, your saved avatar, capsules, last Jam take, songs, skill records, replays, decorations and preferences for this profile.'),
    button('Clear this device',async()=>{try{await forgetTakes();}catch{return tell('Could not clear music storage. Please retry.');}for(const k of Object.keys(localStorage))if(k.startsWith('theusual-')||k==='usual-prefs')localStorage.removeItem(k);location.reload();},'danger'),
    button('Cancel',settings))),privacy(),el('small','THE USUAL    /    0.7 · Dusk playtest'));
  show('Settings','settings',...options);
}
$('settings').onclick=settings;
function arcade(id){
  if(solo||trial)return tell('Finish the run to open local games.');
  if(room){tell('Leave the live rooftop to open local games.');return;}
  try{sessionStorage.setItem('roof-return',near?.id||(town()?'square':'bluff'));}catch{}
  location.href='/arcade.html#'+id;
}
$('games').onclick=()=>{
  if(trial)return stopChoice();
  if(solo||room?.race?.target)return raceMenu();
  if(room?.reads)return reads.menu();
  if(room?.board){sheet.close();return setTimeout(()=>boards.menu(room.board.kind),20);}
  const options=[button(room?'Bluff · Live table':'Bluff · Play with bots',()=>{sheet.close();openTable();},'gold')];
  if(!town()&&(!game||!room))options.push(button(room?'Kite Run · Live race':'Kite Run · Solo time trial',raceMenu,'teal'));
  options.push(button('Jam studio',()=>jam.open(),'gold'),button('Read the Room · 2–6 friends',reads.menu,'teal'),button('Travel games & music',travel.atlas));
  const tables=el('div','','twins');
  for(const [id,name] of [['chess','Chess'],['ludo','Ludo'],['domino','Dominoes']])tables.append(button(name,()=>boards.menu(id)));
  options.push(el('h3',room?'Private tables':'Pass and play'),tables);
  options.push(row(button('Sports ground',life.games.sports),button('Pocket pool',life.games.pool)));
  if(room)options.push(p('Other games are on your practice roof. Leave this room to play them.'));
  else{
    const select=el('select');select.setAttribute('aria-label','Seats');
    for(let i=2;i<=6;i++)select.add(new Option(i+' seats',i,false,i===practiceSize));
    select.onchange=()=>{practiceSize=Number(select.value);practice();};
    options.push(row(el('span','Practice seats'),select),el('h3','Local games · share one phone'));
    const grid=el('div','','game-grid');
    for(const [name,id] of Object.entries({'Thulla':'thulla-open','High Cut':'high','Night Shift':'shift','Pass Bluff':'bluff','Carrom':'carrom-open','Table Tennis':'tennis-open','Photo Challenger':'hunt-open','Edge Shot':'practice','Truth or Dare':'party-open','Photo wall':'open-wall'}))
      grid.append(button(name,()=>arcade(id)));
    options.push(grid);
  }
  show('Game night','games',...options);
};
function newPractice(){
  clearTimeout(botTimer);localGame=deal(people.map(p=>p.name),n=>Math.floor(Math.random()*n));
  game=view(localGame,'You');updateHud();displayTable();
}
function openTable(){
  if(game)return displayTable();
  if(!room)return newPractice();
  if(!room.host)return tell('The host can start a round of Bluff.');
  if(people.length<2){crew();tell('Invite at least one friend to start.');return;}
  send('start');
}
$('play').onclick=()=>use(near);
function displayTable(){
  stop();goal=null;if(!board.open)board.showModal();
  renderTable(true);scheduleBot();
}
$('back').onclick=()=>board.close();
board.onclose=()=>{clearTimeout(botTimer);updateHud();};
$('rules').onclick=()=>show('How to play Bluff','rules',
  p('Play any card face down. The table claims the next rank, from 2 up to Ace and back to 2. It can be a lie.'),
  p('The next player can accept or call. On a lie, the person who played the card takes the pile. On a truthful claim, the caller takes it.'),
  p('Empty your hand and survive the last claim. After 52 claims, fewest cards wins.'),
  button('Got it',()=>sheet.close(),'gold'));
function card(n){
  if(n===undefined)return el('div','✦','card back');
  const suit=Math.floor(n/13);
  const b=el('button',ranks[rankOf(n)],'card'+(suit%2?' red':''));
  b.append(el('i',suits[suit]),el('span',suits[suit]));return b;
}
function animateThrow(from,own){
  if(!prefs.motion)return;
  const target=$('pile').getBoundingClientRect();
  const dx=target.left+target.width/2-from.x,dy=target.top+target.height/2-from.y;
  const flying=card();flying.classList.add('throw');
  flying.style.left=from.x-29+'px';flying.style.top=from.y-42+'px';board.append(flying);
  const anim=flying.animate([{transform:'rotate(-14deg)'},{transform:'translate('+dx*.48+'px,'+(dy*.5-45)+'px) rotate(14deg) scale(1.18)'},{transform:'translate('+dx+'px,'+dy+'px) rotate(0)'}],{duration:355,easing:'ease-out'});
  anim.onfinish=()=>flying.remove();
  if(own){
    me.throwEnd=performance.now()+415;
    const wrist=el('div','','wrist');board.append(wrist);
    wrist.style.left=from.x-12+'px';wrist.style.top=from.y+8+'px';
    wrist.animate([{transform:'translate(15px,80px) rotate(-24deg)',opacity:0},{transform:'translate(0,-26px) rotate(-9deg)',opacity:1,offset:.42},{transform:'translate(28px,95px) rotate(15deg)',opacity:0}],{duration:340}).onfinish=()=>wrist.remove();
  }
}
let pending=false;
async function play(action,n,from){
  if(pending||!game||game.names[game.turn]!==me.name||game.winners.length)return;
  const input={action,seq:game.seq,card:n,round:game.round};
  pending=true;
  try{
    if(room){if(!connection)return tell('Reconnecting. Try again shortly.');if(!await send('move',input))return;}
    else{
      move(localGame,'You',input);game=view(localGame,'You');renderTable();scheduleBot();
    }
    if(from)animateThrow(from,true);
  }finally{pending=false;}
}
function gesture(b,n){
  let start,dragging=false;
  b.onpointerdown=e=>{
    if(start||b.disabled||!e.isPrimary)return;
    b.setPointerCapture(e.pointerId);start={x:e.clientX,y:e.clientY};dragging=false;
  };
  b.onpointermove=e=>{
    if(!start||!e.isPrimary)return;
    const x=e.clientX-start.x,y=e.clientY-start.y;
    if(Math.hypot(x,y)<6&&!dragging)return;
    dragging=true;b.classList.add('drag');$('felt').classList.toggle('ready',y<-40);
    b.style.transform='translate('+x+'px,'+y+'px) rotate('+clamp(x/4,-23,23)+'deg) scale(1.12)';
  };
  function reset(){start=null;b.classList.remove('drag');b.style.transform='';$('felt').classList.remove('ready');}
  b.onpointercancel=reset;b.onlostpointercapture=reset;
  b.onpointerup=e=>{
    if(!start||!e.isPrimary)return;
    const valid=!dragging||e.clientY-start.y<-40;reset();
    if(valid)play('play',n,{x:e.clientX,y:e.clientY});
  };
  b.onclick=e=>{if(e.detail===0){const r=b.getBoundingClientRect();play('play',n,{x:r.left+r.width/2,y:r.top});}};
}
function scheduleBot(){
  clearTimeout(botTimer);
  if(!board.open||!localGame||room||game.winners.length||game.turn===0)return;
  botTimer=setTimeout(()=>{
    const name=localGame.names[localGame.turn];
    move(localGame,name,computer(view(localGame,name)));
    game=view(localGame,'You');renderTable();scheduleBot();
  },game.event.kind==='call'?1850:1190);
}
function renderTable(opening=false){
  const g=game;
  const mine=g.names[g.turn]===me.name,done=g.winners.length>0;
  $('track').textContent=(room?'Live':'Practice')+' · '+g.names.length+' seats · '+g.steps+'/52 claims';
  const opponents=$('opponents');opponents.replaceChildren();
  let from;
  g.names.forEach((name,i)=>{
    if(name===me.name)return;
    const seat=el('div','','seat'+(g.turn===i&&!done?' active':''));
    const dot=el('canvas','','avatar');dot.width=100;dot.height=100;
    const actor=people.find(p=>p.name===name);paintFace(dot,actor?.look||0);
    seat.append(dot,el('b',name),el('small',g.counts[i]+' cards'));opponents.append(seat);
    if(name===g.event.actor)from=seat;
  });
  if(!opening&&from&&g.event.kind==='play'){
    const r=from.getBoundingClientRect();animateThrow({x:r.left+r.width/2,y:r.bottom},false);
  }
  $('line').textContent=done?g.winners.join(' & ')+(g.winners.length>1?' tie!':' wins!'):g.claim?g.names[g.claim.seat]+(g.names[g.claim.seat]==='You'?' claim ':' claims ')+ranks[g.rank]:'Next claim · '+ranks[g.rank];
  const pile=card(g.event.card);pile.disabled=true;
  if(g.event.kind==='call'&&prefs.motion)pile.animate([{transform:'rotateY(90deg)'},{transform:'rotateY(0)'}],{duration:370});
  $('pile').replaceChildren(pile);
  $('event').textContent=g.event.message+' · Pile '+g.pile;
  const actions=$('decision');actions.replaceChildren();
  if(done){
    if(!room||room.host)actions.append(button('Deal again',()=>room?send('start'):newPractice(),'gold'));
    actions.append(button('Roof',()=>board.close()));
  }else if(mine&&g.claim)actions.append(button('Call bluff',()=>play('call'),'gold'),button('Accept',()=>play('accept')));
  $('turn').textContent=done?'Round over':!mine?g.names[g.turn]+' is deciding…':g.claim?'Your call · Do you believe it?':'Your turn · Flick up or tap a card';
  const hand=$('hand');hand.replaceChildren();
  g.hand.forEach((n,i)=>{
    const b=card(n),offset=i-(g.hand.length-1)/2;
    b.disabled=!mine||!!g.claim||done;b.style.setProperty('--tilt',clamp(offset*2.6,-10,10)+'deg');
    b.style.setProperty('--lift',Math.min(10,offset*offset*1.35)+'px');
    if(!b.disabled)gesture(b,n);
    hand.append(b);
    if(opening&&prefs.motion)b.animate([{transform:'translateY(-130px) scale(.4)',opacity:.1},{opacity:1}],{duration:255,delay:Math.min(i,12)*40,fill:'backwards'});
  });
  fitHand();tone(done?880:g.event.kind==='call'?245:530,done?245:85,mine&&!opening);
}
function fitHand(){
  const hand=$('hand'),w=hand.firstChild?.offsetWidth||60,n=hand.childElementCount;
  const step=Math.min(w+4,(hand.clientWidth-17-w)/Math.max(n-1,1));
  hand.style.setProperty('--overlap',Math.max(23,step)-w+'px');
  hand.classList.toggle('crowded',step<23);
}
window.addEventListener('resize',fitHand);

const boards=makeBoards({show,el,button,p,row,sheet,send,state:()=>({room,user}),tell,tone});
const sharedUI={el,p,row,button,show,sheet,send,tell,tone,state:()=>({room,people,me,user,mode})};
const reads=prediction(sharedUI);
const jam=liveJam({...sharedUI,prefs,api,crew,audio:wakeAudio,muted,connected:()=>connection,
  volume:on=>{prefs.sound=on;save();},background:on=>{studioActive=on;music();if(on)travel.stop();}});
$('jam').onclick=()=>jam.open();
const travel=journey({...sharedUI,openJam:(k,onPlay)=>jam.open(k,onPlay),go,arrive,stop,prefs,save,audio:()=>audio,backing:playerMusic});
async function seek(t,site,name,message,refresh){
  if(trial||game||room?.board||room?.reads||room?.race?.target||solo)return tell('End the current game first.');
  if(!room){
    if(!await send('create'))return;
    if(!room){
      try{const status=await api('session');if(status.name===user&&status.room)syncRoom(status.room);}catch{}
    }
    if(!room)return tell('Reconnect and open this letter again.');
  }
  if(!await arrive(t.id))return;
  letter={site,name,message,refresh};
  $('findLetter').hidden=false;
  tell('Follow the distance. Tap the clue for directions.');
}
$('findLetter').onclick=async()=>{
  if(!letter||!room)return;
  const current=letter,{site,name,message,refresh}=current;
  if(Math.hypot(position(me).x-site.x,position(me).z-site.z)>=4.4)return go(site);
  try{
    const result=await api('contacts',{op:'find',name,message});
    if(current!==letter)return;
    const found=result.items.find(v=>v.id===message);
    $('findLetter').hidden=true;letter=null;
    if(!found)return tell('Refresh your messages.');
    tone(890,170,true);
    show('A letter from '+name,'found',el('small',site.title),p(found.text),button('Open conversation',refresh,'gold'),button('Keep exploring',()=>sheet.close()));
  }catch(e){tell(e.message);}
};
const contacts=contactPanel({seek,listen:travel.listen,api,show,el,row,p,button,tell,sheet,challenge:async replay=>{
  if(trial||room?.reads||room?.board||room?.race?.target||game)return tell('End the current round first.');
  await arrive('course');
  if(!town()||Math.hypot(position(me).x-52,position(me).z-190)>5)return;
  await ride(replay.ride);if(me.ride!==replay.ride)return;
  await startTrial();if(trial){ghost=replay;trial.challenge=true;}
},state:()=>({room})});
const life=createLife({contacts,crew,el,button,p,row,show,sheet,scene,save,prefs,tone,tell,pose,garage,look,arcade,townMap,send,api,arrive,voice:null,
  trips:travel.atlas,guide:()=>tripAt(position(me).z)?travel.map():townMap(),state:()=>({room,user,me,people,town:zone(position(me).z)==='square',trial,solo})});
