import {sample,keyOK,emptyBar,demoBar,kits,rate,makeWav,maxSeconds} from './synth.js';
import {exportWav} from './media.js';
const dbKey='usual-music-v1';
function recent(op,take){
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open(dbKey,1);
    req.onupgradeneeded=()=>req.result.createObjectStore('takes');
    req.onerror=()=>reject(req.error);
    req.onsuccess=()=>{
      const db=req.result;
      const tx=db.transaction('takes',op==='get'?'readonly':'readwrite');
      const s=tx.objectStore('takes');
      const r=op==='get'?s.get('last'):op==='clear'?s.clear():s.put(take,'last');
      tx.oncomplete=()=>{db.close();resolve(r.result);};
      tx.onabort=()=>{db.close();reject(tx.error);};
    };
  });
}
export const forgetTakes=()=>recent('clear');
export function liveJam(ui){
  const {p,el,button,sheet,state,show,api,tell,prefs,audio,volume,muted}=ui;
  let current=null,latest,loading=recent('get').then(v=>{if(v?.bytes instanceof Uint8Array&&!latest)latest=v;}).catch(()=>{});
  function sync(room){
    document.getElementById('jam').classList.toggle('litJam',!!room?.jam);
    if(!current?.session)return;
    if(!room){current.end();if(state().mode==='jam')sheet.close();return;}
    current.roster(room);
  }
  function receive(v){if(current&&current.session)current.receive(v);}
  async function open(startKit=0,onPlay){
    if(current)return;
    const {room}=state();
    if(room&&(room.reads||room.board||room.game||room.race?.target))return tell('Close the current game before jamming.');
    if(state().me.concert)return tell('Wait for the show to finish.');
    const context=audio();
    if(!context)return tell('This device could not start audio. Reopen the game.');
    const online=!!room;
    if(online){
      show('Join jam','joinJam',el('h3',room.jam?'Your friends are playing':'Start a jam for this room'),
        p('Everyone who joins can hear and save the group’s instrument mix. No voice, text or microphone is recorded.'),
        button('Join and play',()=>start(startKit,true,onPlay),'gold'),button('Cancel',()=>sheet.close()));
    }else start(startKit,false,onPlay);
  }
  function start(startKit,online,onPlay){
    if(current)return;
    const ctx=audio();
    if(!ctx)return tell('Tap Jam again to start audio.');
    ctx.resume().catch(()=>tell('Tap a pad to resume sound.'));
    const session=online?Array.from(crypto.getRandomValues(new Uint8Array(12)),n=>n.toString(16).padStart(2,'0')).join(''):null;
    const who=state().user;
    const buffers=new Map(),mix=ctx.createGain(),compress=ctx.createDynamicsCompressor();
    compress.threshold.value=-13;compress.knee.value=8;compress.ratio.value=5;
    mix.gain.value=.86;mix.connect(compress).connect(ctx.destination);
    let bank=startKit,selection=bank*8,bpm=108,origin=Date.now(),offset=0,cursor=-1,viewStep=-1;
    let recording=null,copying=false,playback,ended=false,joined=!online,overdub=false,metronome=false;
    let bar=emptyBar(),peers=[],lastPaint='',flushId,changeId,serial=0,sendQueue=[],sending=false,loopRevision=0;
    const node=el('div','','desk'),strip=el('div','','jamStrip'),deck=el('div','','padBank');
    const status=el('span','','jamStatus'),members=el('div','','playersJam');
    const instruments=el('div','','instruments'),pads=[],steps=[];
    const stepsRow=el('div','','stepRow'),guide=el('div','','jamHint'),recordLine=el('div','','takeRow');
    const section=el('div','','loopTools'),controls=el('div','','loopTools');
    const label=el('span','','voiceLabel'),light=el('span','','jamLamp'),bpmLabel=el('b');
    const send=(op,data={})=>api('jam',{op,session,...data});
    const info=el('p','','jamInfo');
    const setInfo=text=>{info.textContent=text;};
    const mute=button('',()=>{volume(!prefs.sound);mix.gain.value=prefs.sound?.86:0;paintMute();});
    function paintMute(){mute.textContent=prefs.sound?'Sound on':'Unmute';mute.classList.toggle('warn',!prefs.sound);}
    if(!prefs.sound)mix.gain.value=0;
    paintMute();
    strip.append(light,status,mute);
    const setStatus=text=>{status.textContent=text;};
    setStatus(online?'Connecting…':'Solo studio');
    function hear(key,time=ctx.currentTime,gain=1,monitor=false){
      if(ended||!keyOK(key)||document.hidden||!prefs.sound)return;
      if(!buffers.has(key)){
        const wave=sample(key),buffer=ctx.createBuffer(1,wave.length,rate);
        buffer.copyToChannel(wave,0);buffers.set(key,buffer);
      }
      const src=ctx.createBufferSource(),level=ctx.createGain();
      src.buffer=buffers.get(key);level.gain.value=gain;src.connect(level).connect(mix);
      const at=Math.max(time,ctx.currentTime);
      src.start(at);
      if(recording&&!monitor&&at>=recording.start&&recording.notes.length<26000)recording.notes.push([at-recording.start,key,gain]);
    }
    const now=()=>Date.now()+offset;
    const period=()=>15000/bpm;
    function flash(k){
      if(Math.floor(k/8)!==bank)return;
      const pad=pads[k%8];
      if(prefs.motion)pad.animate([{filter:'brightness(2.2)',transform:'scale(.91)'},{filter:'brightness(1)',transform:'scale(1)'}],{duration:166});
      else{pad.classList.add('ping');setTimeout(()=>pad.classList.remove('ping'),90);}
    }
    function updateMembers(){
      const text=peers.map(p=>p.name+(p.rec?' ● REC':'')).join('    ·    ');
      if(lastPaint===text)return;
      lastPaint=text;members.textContent=text;
    }
    function roster(room){
      if(ended||!online)return;
      const v=room.jam;
      const mine=v?.players.some(p=>p.name===who);
      if(!mine){
        if(joined){
          joined=false;peers=[];updateMembers();finishTake();
          setStatus('Local only');setInfo('Room link closed. Close Jam and rejoin to share again.');
        }
        return;
      }
      if(!joined&&bar.some(notes=>notes.length)){joined=true;modified();}
      joined=true;
      if(Math.abs(room.serverTime-Date.now()-offset)>100)offset=room.serverTime-Date.now();
      if(v.bpm!==bpm||origin!==v.origin){bpm=v.bpm;origin=v.origin;cursor=-1;}
      peers=v.players;updateMembers();paintTempo();
      setStatus('Live · '+peers.length+' playing');
    }
    function receive(v){
      if(ended||!joined||!v||muted.has(v.from)||!peers.some(p=>p.name===v.from)||Math.abs(now()-v.at)>1800)return;
      if(!Array.isArray(v.notes)||v.notes.length>8)return;
      for(const k of v.notes)if(keyOK(k)){hear(k,ctx.currentTime+.012,.83);flash(k);}
      light.dataset.from=v.from;light.dataset.hits=String(+(light.dataset.hits||0)+v.notes.length);
      light.classList.add('pulse');setTimeout(()=>light.classList.remove('pulse'),165);
    }
    async function flush(){
      if(sending||!sendQueue.length||ended)return;
      sending=true;
      const notes=sendQueue.splice(0,8);
      try{await api('notes',{session,seq:++serial,notes});}
      catch(e){if(!ended)setInfo('Some hits stayed local. '+e.message);}
      finally{sending=false;if(sendQueue.length&&!ended)flushId=setTimeout(flush,12);}
    }
    function modified(){
      drawSteps();
      if(!online||!joined)return;
      ++loopRevision;clearTimeout(changeId);
      const transmit=async()=>{
        const rev=loopRevision;
        try{await send('loop',{bar});}catch(e){if(!ended)setInfo('Loop not shared. '+e.message);}
        if(!ended&&rev!==loopRevision){clearTimeout(changeId);changeId=setTimeout(transmit,140);}
      };
      changeId=setTimeout(transmit,135);
    }
    function put(step,key,remove){
      const keys=bar[step],idx=keys.indexOf(key);
      if(idx<0){
        if(keys.length===4)return setInfo('Four notes per step. Clear a note first.');
        keys.push(key);
      }else if(remove)keys.splice(idx,1);
      modified();
    }
    function hit(k){
      if(ended)return;
      if(ctx.state!=='running')ctx.resume().catch(()=>{});
      if(!prefs.sound){volume(true);mix.gain.value=.86;paintMute();}
      if(onPlay&&bank===startKit){onPlay();onPlay=null;unlock();}
      selection=k;hear(k);flash(k);drawSteps();
      if(online&&joined){
        if(sendQueue.length<12)sendQueue.push(k);
        if(!sending&&sendQueue.length===1)flushId=setTimeout(flush,14);
      }
      if(overdub){
        const step=Math.max(0,Math.round((now()-origin)/period()))%16;
        put(step,k,false);
      }
    }
    function drawSteps(){
      label.textContent=kits[Math.floor(selection/8)][1][selection%8]+' · Set steps';
      pads.forEach((b,n)=>b.classList.toggle('selected',selection===bank*8+n));
      steps.forEach((b,i)=>{
        b.classList.toggle('used',bar[i].length>0);b.setAttribute('aria-pressed',String(bar[i].includes(selection)));
      });
    }
    function kit(index){
      bank=index;selection=bank*8;deck.dataset.bank=index;
      [...instruments.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(index===i)));
      pads.forEach((b,n)=>{
        const name=kits[index][1][n];
        b.setAttribute('aria-label','Play '+name);
        b.replaceChildren(el('small',String(n+1).padStart(2,'0')),el('b',name));
      });
      drawSteps();
    }
    for(let i=0;i<8;i++){
      const b=button('',e=>{if(e.detail===0)hit(bank*8+i);});
      const fingers=new Map();
      b.onpointerdown=e=>{
        if(e.button!==0)return;
        e.preventDefault();b.setPointerCapture(e.pointerId);fingers.set(e.pointerId,i);hit(bank*8+i);
      };
      b.onpointermove=e=>{
        if(bank<2||!fingers.has(e.pointerId))return;
        const key=pads.indexOf(document.elementFromPoint(e.clientX,e.clientY)?.closest('button'));
        if(key<0||key===fingers.get(e.pointerId))return;
        fingers.set(e.pointerId,key);hit(bank*8+key);
      };
      b.onlostpointercapture=e=>fingers.delete(e.pointerId);
      pads.push(b);deck.append(b);
    }
    kits.forEach(([name],i)=>instruments.append(button(name,()=>kit(i))));
    for(let i=0;i<16;i++){
      const b=button('',()=>put(i,selection,true));
      b.setAttribute('aria-label','Step '+(i+1));stepsRow.append(b);steps.push(b);
    }
    kit(bank);
    const tick=()=>{
      if(ended||document.hidden)return;
      const time=now()-origin,d=period(),step=Math.floor(time/d);
      const s=step<0?-1:step%16;
      if(s!==viewStep){steps[viewStep]?.classList.remove('beat');steps[s]?.classList.add('beat');viewStep=s;}
      if(cursor<0||cursor<step||cursor>step+2)cursor=Math.max(0,step);
      for(;cursor*d<=time+63;cursor++){
        const pos=cursor%16,delay=cursor*d-time;
        if(delay < -58)continue;
        const at=ctx.currentTime+Math.max(0,delay)*.001;
        if(metronome&&pos%4===0)hear(pos===0?3:4,at,.36,true);
        for(const k of bar[pos])hear(k,at,.78);
        if(joined)for(const other of peers)if(other.name!==who&&!muted.has(other.name))
          for(const k of other.bar?.[pos]||[])hear(k,at,.65);
      }
      if(recording){
        const seconds=ctx.currentTime-recording.start;
        if(seconds>=maxSeconds||recording.notes.length>=26000)finishTake();
        else rec.textContent='Stop '+Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0');
      }
      if(online&&joined&&!ui.connected())setStatus('Reconnecting · local audio');
    };
    function paintTempo(){bpmLabel.textContent=bpm+' BPM';}
    const tempo=async delta=>{
      const target=Math.min(168,Math.max(60,bpm+delta));
      if(online){
        if(!state().room?.host)return setInfo('Only the room host sets the tempo.');
        try{await send('tempo',{bpm:target});}catch(e){setInfo(e.message);}
      }else{bpm=target;origin=now()+160;cursor=-1;paintTempo();}
    };
    paintTempo();
    const click=button('Click',()=>{metronome=!metronome;click.classList.toggle('armed',metronome);});
    const dub=button('Loop taps',()=>{
      overdub=!overdub;dub.classList.toggle('armed',overdub);
      setInfo(overdub?'Hits now repeat on the nearest step.':'Free play. Tap a step to edit the selected pad.');
    });
    controls.append(button('−',()=>tempo(-4)),bpmLabel,button('+',()=>tempo(4)),click);
    section.append(dub,button('Starter beat',()=>{bar=demoBar();modified();}),button('Clear loop',()=>{bar=emptyBar();modified();}));
    function unlock(){
      if(prefs.soundsFound!==63||section.childElementCount>3)return;
      section.append(button('River groove',()=>{
        bar=[[0,8,24,36],[4],[9,32],[10],[1,26,18],[],[4,34],[10],[0,24,43],[4],[8,32],[9,42],[1,28],[10],[4,20],[10,33]];
        modified();
      },'teal'));
    }
    unlock();
    const rec=button('Record',async()=>{
      if(recording)return finishTake();
      if(!prefs.sound)return setInfo('Unmute sound before recording.');
      if(online&&!joined)return setInfo('Wait for the room to connect.');
      if(playback)playback.stop();
      try{await ctx.resume();}catch{return setInfo('Tap a pad to start sound first.');}
      if(ended||recording||document.hidden)return;
      recording={start:ctx.currentTime,notes:[]};rec.classList.add('rolling');
      rec.textContent='Stop 0:00';listen.disabled=download.disabled=true;
      setInfo('Recording instruments on this phone · 2 min max');
      if(online)send('record',{active:true}).catch(()=>{if(recording){finishTake();setInfo('Could not start a room recording. Rejoin Jam.');}});
    },'recordKey');
    const listen=button('Replay',async()=>{
      if(playback){playback.stop();return;}
      if(!latest||recording)return;
      if(!prefs.sound)return setInfo('Turn sound on to listen.');
      try{
        await ctx.resume();
        const data=await ctx.decodeAudioData(latest.bytes.slice().buffer);
        if(ended||recording||playback)return;
        playback=ctx.createBufferSource();playback.buffer=data;playback.connect(ctx.destination);
        playback.onended=()=>{playback=null;listen.textContent='Replay';mix.gain.value=prefs.sound?.86:0;};
        mix.gain.value=0;listen.textContent='Stop replay';playback.start();
      }catch{setInfo('Could not play this take.');}
    });
    const download=button('Save WAV',async()=>{
      if(copying||recording||!latest)return;
      copying=true;download.disabled=true;
      try{setInfo(await exportWav(latest.bytes));}catch(e){setInfo(e.message);}
      finally{copying=false;download.disabled=!!recording;}
    },'saveWav');
    function refresh(){listen.disabled=download.disabled=!latest||!!recording;}
    function finishTake(){
      if(!recording)return;
      const r=recording;recording=null;
      const seconds=Math.min(maxSeconds,Math.max(.14,ctx.currentTime-r.start));
      rec.classList.remove('rolling');rec.textContent='Record';
      if(online&&!ended)send('record',{active:false}).catch(()=>{});
      const hits=r.notes.filter(n=>n[0]<seconds);
      if(!hits.length){setInfo('No notes yet. Tap Record, then play the pads.');refresh();return;}
      latest={bytes:makeWav(hits,seconds),when:Date.now()};
      const take=latest;
      setInfo('Saving take on this device…');refresh();
      recent('put',take).then(()=>{
        if(!ended&&!recording&&take===latest&&!copying)
          setInfo(seconds.toFixed(1)+' s · '+hits.length+(hits.length===1?' note':' notes')+' · Save WAV to keep a copy.');
      }).catch(()=>{
        if(!ended&&take===latest)setInfo('Local save failed. Use Save WAV before closing.');
      });
    }
    recordLine.append(rec,listen,download);
    guide.append(label,el('small','16 steps'));
    const instructions=el('small','Slide across keys to play. Loop taps repeats your hits. Record replaces your last take. Only instruments are saved, never voices.','jamGuide');
    node.append(strip,members,instruments,deck,controls,guide,stepsRow,section,recordLine,info,instructions);
    if(!online)node.append(button('Play with friends',ui.crew,'teal'));
    function end(){
      if(ended)return;
      ended=true;finishTake();clearInterval(timer);clearInterval(lease);clearTimeout(flushId);clearTimeout(changeId);
      sheet.removeEventListener('close',end);sheet.removeEventListener('replace',end);
      document.removeEventListener('visibilitychange',visibility);
      if(playback)playback.stop();mix.disconnect();compress.disconnect();
      if(online&&joined)send('leave').catch(()=>{});
      if(current?.end===end)current=null;
      sheet.classList.remove('jamPage');ui.background(false);
    }
    function visibility(){
      if(document.hidden){finishTake();if(playback)playback.stop();}
      else if(ctx.state!=='running')ctx.resume().catch(()=>{});
    }
    show('Jam studio','jam',node);
    sheet.classList.add('jamPage');ui.background(true);
    sheet.addEventListener('close',end);sheet.addEventListener('replace',end);
    document.addEventListener('visibilitychange',visibility);
    current={end,roster,receive,session};
    const timer=setInterval(tick,24);
    const lease=online?setInterval(()=>{
      if(joined&&!document.hidden&&ui.connected())send('keep').catch(()=>{if(!ended)setStatus('Checking connection…');});
    },12000):null;
    setInfo(online?'Play together. Tap Record to keep your mix.':'Choose a kit, or try Starter beat.');
    refresh();loading.then(()=>{refresh();if(latest&&!ended&&!recording)setInfo('Last take ready. Replay or save it as WAV.');});
    if(online)send('join').then(()=>{
      if(ended){send('leave').catch(()=>{});return;}
      if(!joined&&state().room?.jam)roster(state().room);
    }).catch(e=>{if(!ended){sheet.close();tell(e.message);}});
  }
  return {open,sync,receive};
}
