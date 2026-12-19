import {river,riverUI} from './river.js';
import {trips,tripAt,zone,patterns,emptySong,scoreSong,validTrack,storeTune,getTune} from './trips.js';
import {record,rank,skills} from './challenge.js';
import {unpack} from './space.js';
import {sequencer} from './melody.js';

export function journey(ui){
  const {el,p,row,button,show,sheet,state,go,arrive,send,tell,tone,prefs,audio,backing,stop}=ui;
  const festival=riverUI(ui,atlas,unpack);
  const band=sequencer(audio,prefs,backing),local={},passport=document.getElementById('trips');
  const live=document.getElementById('liveSong');
  const getTrip=()=>tripAt(unpack(state().me.x,state().me.y).z);
  const song=t=>state().room?state().room.songs?.[t.id]||emptySong():local[t.id]??=emptySong();
  const keepsakes=trips.map(t=>!!getTune(t));
  let trail=null;
  function updateTrail(){
    const t=trips.find(t=>t.id===prefs.trail),xp=t&&record(t).xp;
    trail=xp?{color:t.color,level:xp>=8?3:xp>=4?2:1}:null;
  }
  updateTrail();
  let offset=0,playing='',listening=false;
  function sync(room){if(room?.serverTime)offset=room.serverTime-Date.now();}
  function tracks(t){
    const a=song(t);
    return a.notes.filter(validTrack).length;
  }
  function cover(t,action,info){
    const card=button('',action,'travelCard '+t.id);
    const lines=el('span','','legend');
    lines.append(el('small',t.region),el('strong',t.title),el('span',info));
    card.append(lines,el('b','›'));
    card.setAttribute('aria-label',t.title);return card;
  }
  function atlas(){
    const {room,people,me}=state();
    const loc=zone(unpack(me.x,me.y).z);
    const items=[el('small','FOUR TRIPS   /   '+trips.filter(getTune).length+' SHOWS SAVED')];
    items.push(cover(river,()=>loc==='river'?festival.map():arrive('river'),festival.progress()));
    for(const t of trips){
      const names=room?people.filter(a=>a!==me&&zone(unpack(a.x,a.y).z)===t.id).map(a=>a.name):[];
      const info=names.length?'Here · '+names.join(' + '):(loc===t.id?'You are here   ·   ':getTune(t)?'✓   ':'')+t.game;
      items.push(cover(t,()=>loc===t.id?map(t):arrive(t.id),info));
    }
    items.push(button('Passport & recordings',journal,'teal'));
    const line=el('div','','twins');
    line.append(button('Rooftop',()=>arrive('terrace')),button('Old City',()=>arrive('square')));
    items.push(line,p('Visit three instruments to build a song. Play it at the stage to change the sky. Travel solo or meet friends from your private room.'));
    show('Take a trip','atlas',...items);
  }
  function journal(){
    const items=[el('small','MY SKILLS   /   LOCAL TO THIS DEVICE')];
    for(const t of trips){
      const a=record(t),mix=getTune(t);
      items.push(el('h3',t.title),p(t.skill+' · '+rank(a.xp)+'   /   '+(a.xp||0)+' XP     ·     Best '+(a.best||0)+'/100'));
      if(a.xp)items.push(button(prefs.trail===t.id?'Remove light trail':'Wear '+t.title+' trail',()=>{
        prefs.trail=prefs.trail===t.id?'':t.id;ui.save();updateTrail();journal();
        if(prefs.trail&&!prefs.motion)tell('Turn on Extra motion to see your trail.');
      },prefs.trail===t.id?'teal':''));
      if(mix)items.push(button('Listen · '+t.event,()=>listen(mix),'teal'));
      else items.push(p('Complete the stage show to keep a recording.'));
    }
    items.push(p('Finish a course for 1 XP and score 60+ for one extra. Unlock a walking light trail on your first finish. It grows at 4 and 8 XP. Look on the Sky Terrace railing for a souvenir from each show. Your latest recording per destination stays on this device. You can send a copy in Friends & mail.'),button('All trips',atlas));
    show('My passport','journal',...items);
  }
  function path(t,n){
    sheet.close();go(t.sites[n]);
  }
  function map(t=getTrip()){
    if(!t||t!==getTrip())return atlas();
    if(t===river)return festival.map();
    const s=song(t),items=[cover(t,atlas,t.event+'   /   '+tracks(t)+' of 3 parts')];
    const map=el('div','','guide '+t.id);
    for(const site of t.sites){
      const pin=button(site.index<3?(s.notes[site.index]?'✓':site.index+1):site.index===3?'♫':'★',()=>path(t,site.index),'waypoint');
      pin.setAttribute('aria-label','Route to '+site.title);
      pin.style.left=50+site.x*1.32+'%';pin.style.top=50+(site.z-t.z)*1.39+'%';map.append(pin);
    }
    const {me,people,room}=state();
    for(const player of people){
      const a=unpack(player.x,player.y);if(tripAt(a.z)!==t)continue;
      const dot=el('i','','mapDot');dot.style.left=50+a.x*1.32+'%';dot.style.top=50+(a.z-t.z)*1.39+'%';
      dot.style.background=player===me?'#ffe176':'#adf6ff';map.append(dot);
    }
    items.push(map,p('Choose a place to walk there, then tap the gold action button.'));
    for(const site of t.sites){
      const n=site.index,done=s.notes[n];
      const text=n===4?t.game:site.title,b=button(text,()=>path(t,n),'destination');
      b.append(el('small',n===4?'Play':n===3?'Show':done?'✓  '+(s.by[n]||'Saved'):'Record '+(n+1)));
      b.setAttribute('aria-label','Walk to '+text);items.push(b);
    }
    items.push(button('All trips',atlas),button('Passport & recordings',journal));
    if(room)items.push(p('Other players on this trip appear in blue. Everyone in the room contributes to one song.'));
    show(t.title,'guide',...items);
  }
  const stopPreview=()=>{
    if(listening)band.stop();listening=false;
    sheet.removeEventListener('replace',stopPreview);sheet.removeEventListener('close',stopPreview);
  };
  function preview(mix,steps,beat,done){
    stopPreview();listening=true;
    sheet.addEventListener('replace',stopPreview);sheet.addEventListener('close',stopPreview);
    band.play(mix.trip,mix.notes,0,steps,beat,done);
    if(!prefs.sound)tell('Turn on sound to hear the mix.');
  }
  function listen(mix){
    if(state().me.concert)return tell('Wait for the current show to finish.');
    preview(mix,16);if(prefs.sound)tell('Playing '+mix.trip.title+' · 4 seconds');
  }
  function composer(t,slot){
    if(state().me.concert)return tell('You can record again after the show.');
    const s=song(t),revision=s.revision[slot],title=t.spots[slot];
    const original=s.notes[slot],part=(original||patterns[slot]).split('').map(Number);
    const grid=el('div','','pads'),pads=[];
    const repaint=()=>pads.forEach((b,i)=>{
      const on=part[i%8]===5-Math.floor(i/8);
      b.setAttribute('aria-pressed',String(on));b.classList.toggle('hit',on);
    });
    for(let r=5;r>0;r--)for(let k=0;k<8;k++){
      const b=button('',()=>{part[k]=part[k]===r?0:r;if(part[k])band.tap(t,slot,r);repaint();});
      b.setAttribute('aria-label','Beat '+(k+1)+', pitch '+r);pads.push(b);grid.append(b);
    }
    repaint();
    const controls=el('div','','twins');
    const scan=k=>pads.forEach((b,i)=>b.classList.toggle('now',i%8===k));
    controls.append(button('Hear mix',()=>{
      const lines=[...song(t).notes];lines[slot]=part.join('');
      preview({trip:t,notes:lines},16,scan,()=>scan(-1));
    }),button('Clear notes',()=>{part.fill(0);repaint();}));
    const commit=button('Record part',async()=>{
      const notes=part.join('');if(!validTrack(notes))return tell('Tap a square to add a note.');
      const was=state().room;
      if(was){
        commit.disabled=true;
        const ok=await send('compose',{trip:t.id,slot,notes,revision});commit.disabled=false;
        if(!ok||was.code!==state().room?.code||getTrip()!==t)return;
      }else if(!scoreSong(s,'You',slot,notes,revision))return tell('Open this instrument again.');
      if(!sheet.open||state().mode!=='studioMusic')return;
      const parts=[...song(t).notes];parts[slot]=notes;
      const next=parts.findIndex(v=>!v);
      show('Part recorded','recorded',el('h3',title+'   ·   '+parts.filter(Boolean).length+' / 3'),
        p(next<0?'All three parts are in. Head to the stage and play your show.':'Each instrument adds a voice. Find the next one or let a friend take it.'),
        button(next<0?'Walk to stage':'Next instrument',()=>path(t,next<0?3:next),'gold'),button('Trip map',()=>map(t)));
      tone(730,90,true);
    },'gold');
    show(title,'studioMusic',button('Play live · '+['Keys','Strings','Drums'][slot],()=>ui.openJam([2,4,0][slot]),'teal'),el('small',t.title.toUpperCase()+'   /   PART '+(slot+1)+' OF 3'),p('Each column is one beat. Tap higher for a higher note. Tap again for silence.'),grid,controls,
      p(original?'Recording will replace '+(s.by[slot]||'the previous player')+'’s part.':'Try the starting pattern or make your own.'),commit,button('Trip map',()=>map(t)));
  }
  function stage(t){
    if(state().me.concert)return tell('Enjoy the show. Tap the timer to change the view.');
    const s=song(t),ready=tracks(t)===3;
    const items=[el('h3',t.event),p(ready?'Three parts ready. Everyone in this destination sees a 20-second show. The mix is saved locally for each viewer.':'Together or solo, record a part at each instrument. Then bring your friends here.')];
    if(ready)items.push(button('Start the show',async()=>{
      if(state().room){if(!await send('perform',{trip:t.id}))return;}
      else s.show=Date.now();
      if(state().mode==='stage')sheet.close();
    },'gold'));
    for(let k=0;k<3;k++)items.push(button((s.notes[k]?'✓  ':'')+t.spots[k]+(s.by[k]?' · '+s.by[k]:''),()=>path(t,k)));
    if(!ready)items.unshift(button('Find next instrument',()=>path(t,s.notes.findIndex(v=>!v)),'gold'));
    items.push(button('Trip map',()=>map(t)));
    show(t.spots[3],'stage',button('Open Jam studio',()=>ui.openJam(0),'teal'),...items);
  }
  function use(site){
    const t=getTrip();if(!t)return;
    if(t===river)return festival.use(site);
    const k=site?.index;
    if(k===4)return skills(t,ui,()=>map(t));
    if(k===3)return stage(t);
    if(k>=0&&k<3)return composer(t,k);
    return map(t);
  }
  function frame(me){
    if(!me.concert&&!playing&&!live.hidden)live.hidden=true;
    me.keepsakes=keepsakes;me.trail=trail;
    const t=getTrip(),{room}=state(),s=t&&t!==river&&song(t);
    const elapsed=s?.show?Date.now()+(room?offset:0)-s.show:Infinity;
    const active=t&&elapsed>=-500&&elapsed<20000;
    me.musicNotes=s?.notes;me.songTime=Number.isFinite(elapsed)?elapsed:0;
    if(active){
      const key=t.id+s.show;
      if(playing!==key){
        stopPreview();stop();playing=key;me.concert=true;me.cinema=!!prefs.motion;
        const saved=storeTune(t,s.notes);
        if(saved)keepsakes[trips.indexOf(t)]=true;
        band.play(t,s.notes,Math.max(0,elapsed));
        if(!saved)tell('Storage full. Could not save this mix.');
      }
      const title=t.event+'   ·   '+Math.ceil((20000-elapsed)/1000)+'s   /   '+(me.cinema?'Follow me':'Orbit');
      if(live.textContent!==title)live.textContent=title;live.hidden=false;
    }else if(playing||me.concert){
      if(!listening)band.stop();playing='';live.hidden=true;
      if(me.concert&&t&&getTune(t))tell('Recording saved · Souvenir on Sky Terrace');
      me.concert=me.cinema=false;
    }
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden){playing='';live.hidden=true;}});
  live.onclick=()=>{const me=state().me;me.cinema=!me.cinema;};
  passport.onclick=atlas;
  return {atlas,map,use,frame,sync,journal,listen,stop:()=>{band.stop();playing='';}};
}
