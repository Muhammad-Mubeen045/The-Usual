import {createScene,paintFace} from './art.js';
import {deal,view,move,computer,ranks,suits,rankOf} from './bluff.js';
import {seats,bound,clamp,palettes} from './space.js';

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
let audio;
function tone(freq=480,ms=60,strong=false){
  if(strong&&prefs.haptics&&navigator.userActivation?.hasBeenActive)navigator.vibrate?.(18);
  if(!prefs.sound||!audio||document.hidden)return;
  const osc=audio.createOscillator(),vol=audio.createGain(),t=audio.currentTime;
  osc.connect(vol).connect(audio.destination);osc.frequency.value=freq;
  osc.frequency.exponentialRampToValueAtTime(freq*.75,t+ms/1000);
  vol.gain.setValueAtTime(.052,t);vol.gain.exponentialRampToValueAtTime(.0001,t+ms/1000);
  osc.start(t);osc.stop(t+ms/1000);
}
window.addEventListener('pointerdown',()=>{
  if(window.AudioContext&&!audio)audio=new AudioContext();
  if(audio?.state==='suspended')audio.resume().catch(()=>{});
},{passive:true});
$('sound').onclick=()=>{prefs.sound=!prefs.sound;save();tone();tell(prefs.sound?'Sound on':'Sound off');};

const canvas=$('world'),scene=createScene(canvas);
const resize=()=>scene.resize(prefs.quality);
window.addEventListener('resize',resize);resize();
let user='',room=null,channel,connection=false,syncing=false;
let people=[],me,goal,dir={x:0,y:0},lastWalk=0,walkingSent=false;
let localGame=null,game=null,botTimer,practiceSize=3,practiceChat=[],lastMessage='';
const aliases=['You','Zain','Sana','Daniyal','Iqra','Hamza'];
function spawn(p){
  const [x,y]=seats[p.seat];
  return {x,y,tx:x,ty:y,waving:0,facing:x>660?-1:1,look:p.seat,...p};
}
function practice(){
  room=null;localGame=null;game=null;goal=null;lastMessage='';
  clearTimeout(botTimer);if(board.open)board.close();
  const order=[[],[],[0,3],[0,2,4],[0,2,3,4],[0,1,2,4,5],[0,1,2,3,4,5]][practiceSize];
  people=aliases.slice(0,practiceSize).map((name,i)=>spawn({name,seat:order[i],look:i}));
  me=people[0];me.look=prefs.look;updateHud();
}
function updateHud(){
  $('roofname').textContent=room?'Friends’ roof':'My rooftop';
  $('connection').textContent=(room?(connection?'Live':'Reconnecting'):'Practice')+' · '+people.length+' here';
  $('rooms').classList.toggle('live',!!room&&connection);
  $('play').replaceChildren(icon('play'),game?'Back to table':room&&!room.host?'View table':'Play Bluff');
}
practice();
function wave(p){p.waving=performance.now()+1700;}
function speak(p,text){
  if(!p)return;
  p.bubble=text;p.until=performance.now()+3800;
}
$('wave').onclick=()=>{
  tone(620,115,true);wave(me);
  if(room)send('wave');
  else setTimeout(()=>{if(!room&&people[1])wave(people[1]);},550);
};
let prev=0,stickId;
function frame(now){
  requestAnimationFrame(frame);
  if(board.open || (sheet.open&&prev) || now-prev< (prefs.quality==='eco'?31:14))return;
  const dt=Math.min(.05,(now-prev)/1000);prev=now;
  for(const a of people){
    let dx=0,dy=0;
    if(a===me){
      dx=dir.x;dy=dir.y;
      if(goal){
        dx=goal.x-a.x;dy=goal.y-a.y;
        if(Math.hypot(dx,dy)<7){goal=null;dx=dy=0;}
        else if(!goal.via&&Math.abs(dx)>180&&Math.abs(a.y-628)<118&&Math.abs(goal.y-628)<120){
          goal={x:600,y:a.y>628?767:490,via:goal};
        }
      }
    }else if(room){dx=a.tx-a.x;dy=a.ty-a.y;}
    const mag=Math.hypot(dx,dy),limit=a===me?dt*230:Math.min(mag,dt*315);
    a.walking=mag>(a===me ? .1 : 2);
    if(a.walking){
      if(Math.abs(dx)>.2)a.facing=dx>0?1:-1;
      const px=a.x,py=a.y;
      Object.assign(a,bound(a.x+limit*dx/mag,a.y+limit*dy/mag));
      if(a===me&&goal&&Math.hypot(a.x-goal.x,a.y-goal.y)<9)goal=goal.via||null;
      if(a===me&&goal&&a.x===px&&a.y===py)goal=null;
    }
  }
  if(room&&connection&&!syncing&&((me.walking&&now-lastWalk>130)||(!me.walking&&walkingSent))){
    lastWalk=now;walkingSent=me.walking;syncing=true;
    api('walk',{x:me.x,y:me.y}).catch(()=>{}).finally(()=>syncing=false);
  }
  scene.render([...people].sort((a,b)=>a.y-b.y),me,now,prefs.motion);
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
canvas.onpointerdown=e=>{
  const dest=scene.point(e.clientX,e.clientY);
  if(Math.hypot((dest.x-600)/170,(dest.y-605)/87)<1){openTable();return;}
  if(dest.y<410)return;
  goal=bound(dest.x,dest.y);
  if((goal.x-600)*(me.x-600)<0&&Math.abs(me.y-628)<116&&Math.abs(goal.y-628)<115){
    goal={x:600,y:me.y<628?483:768,via:goal};
  }
};
const arrows={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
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
    if(room){practice();if(sheet.open)sheet.close();tell('You’re back on your practice roof.');}
    return;
  }
  if(!old){practice();practiceChat=[];}
  room=next;
  people=next.players.map(p=>{
    const prior=old&&people.find(a=>a.name===p.name);
    const a=prior||spawn(p);
    a.tx=p.x;a.ty=p.y;a.look=p.look;
    if(prior&&p.wave!==a.wave)wave(a);
    a.wave=p.wave;
    return a;
  });
  me=people.find(p=>p.name===user);
  if(!me){practice();return;}
  if(!old&&me.look!==prefs.look)send('look',{look:prefs.look});
  const m=next.chat.at(-1);
  if(m&&m.id!==lastMessage){
    lastMessage=m.id;speak(people.find(a=>a.name===m.name),m.text);
    if(board.open&&!sheet.open)tell(m.name+' · '+m.text.slice(0,50));
  }
  if(mode==='chat'&&sheet.open)fillChat();
  if(mode==='crew'&&sheet.open&&(!old||old.code!==next.code||old.players.length!==people.length||!!old.game!==!!next.game))crew();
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
  channel?.close();channel=null;connection=false;user='';practiceChat=[];practice();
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
    p(reset?'Provide your saved recovery code and choose a new passphrase.':signup?'Use a nickname. You’ll get a recovery code when you sign up.':'Enter a private rooftop with up to five friends.'),
    f,button(signup||reset?'I have an account':'Create account',()=>login(!signup&&!reset)),...(!signup&&!reset?[button('Forgot passphrase?',()=>login(false,true))]:[]),privacy());
}
function crew(){
  if(!user){login();return;}
  const bits=[p('Signed in as '+user)];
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
        if(room.host)r.append(button('Remove',()=>send('remove',{name:a.name})));
        r.append(button('Block',()=>show('Block '+a.name+'?','confirm',
          p('You will leave this room. You cannot join each other’s rooms after blocking.'),
          button('Block and leave',()=>send('block',{name:a.name}),'danger'),button('Cancel',crew))));
      }bits.push(r);
    }
    if(room.host&&game)bits.push(button('End round for everyone',async()=>{if(await send('end'))crew();}));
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
  const chat=room?room.chat:practiceChat;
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
  const colors=row();
  palettes.forEach((col,i)=>{
    const b=button(i===prefs.look?'✓':'',async()=>{
      if(room&&!await send('look',{look:i}))return;
      prefs.look=me.look=i;save();sheet.close();tone();
    },'swatch');
    b.style.background=col;b.setAttribute('aria-label','Outfit '+(i+1));colors.append(b);
  });
  show('Your style','style',p('Choose your rooftop character and jacket.'),colors,
    p('Selfie portraits stay in the local game collection.'),button('Local portrait studio',()=>arcade('new-player')));
}
$('look').onclick=look;
function settings(){
  const options=[['Sound effects','sound'],['Vibration when supported','haptics'],['Extra motion','motion']].map(([title,key])=>{
    const toggle=button(prefs[key]?'On':'Off',()=>{prefs[key]=!prefs[key];save();settings();},prefs[key]?'teal':'');
    return row(el('span',title),toggle);
  });
  options.push(row(el('span','Graphics'),button(prefs.quality==='high'?'High':'Battery saver',()=>{
    prefs.quality=prefs.quality==='high'?'eco':'high';save();resize();settings();
  })),button(user?'Account · '+user:'Sign in or create account',crew));
  if(user)options.push(button('Delete account',()=>{
    const [label,pass]=field('Confirm your passphrase','password','Passphrase','current-password');
    show('Delete account?','delete',p('Permanently delete your profile, session and blocks. You will also leave any active table.'),
      label,button('Permanently delete',async()=>{if(await send('delete',{password:pass.value})){signOut();tell('Account deleted.');}},'danger'),button('Cancel',settings));
  },'danger'));
  options.push(button('Clear local data',()=>show('Clear saved items?','erase',
    p('Removes this device’s saved photos, portraits, practice chat, setups and preferences.'),
    button('Clear this device',()=>{for(const k of Object.keys(localStorage))if(k.startsWith('theusual-')||k==='usual-prefs')localStorage.removeItem(k);location.reload();},'danger'),
    button('Cancel',settings))),privacy(),el('small','THE USUAL    /    0.1 · Private playtest'));
  show('Settings','settings',...options);
}
$('settings').onclick=settings;
function arcade(id){
  if(room){tell('Leave the live rooftop to open local games.');return;}
  location.href='/arcade.html#'+id;
}
$('games').onclick=()=>{
  const options=[button(room?'Bluff · Live table':'Bluff · Play with bots',()=>{sheet.close();openTable();},'gold')];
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
$('play').onclick=openTable;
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
