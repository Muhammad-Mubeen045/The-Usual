import {kits,sample,rate} from './synth.js';
const z=1100;
const venues=[
  ['Railway drums',-32,12],['Dhol bazaar',32,10],['Glass piano',0,-90],
  ['Bass harbour',-89,-54],['String garden',82,-54],['Flute pavilion',0,94],
  ['Main stage',0,10],['Echo wheel',-74,68],['Pulse pier',79,68]
];
const sites=venues.map(([title,x,v],index)=>({title,x,z:z+v,dx:x,dz:z+v+3.6,r:5.5,y:2.5,
  id:'river'+index,index,action:index<6?'Play '+kits[index][0]:['Jam studio','Echo game','Pulse game'][index-6]}));
// The same building footprints are used by auto-walk, the server and renderer.
const stands=[-1,1].flatMap(sign=>[[-46*sign,-73],[50*sign,42],[98*sign,9],[42*sign,95],[22*sign,-36]]);
export const river={id:'river',title:'Riverlights',limit:120,x:0,z,bg:'#352948',game:'two rhythm games',color:'#ff9684',
  region:'RAVI RIVER   /   NIGHT FESTIVAL',sites,stands,
  blocks:[...sites.map(s=>[s.x,s.z,2.9,1.8]),...stands.map(([x,y])=>[x,z+y,6,3.5]),[-9,z-30,2.4,2.4],[8,z-23,3.6,2.4]]};
export function riverUI(ui,atlas,unpack){
  const {show,sheet,p,button,el,prefs,save,go,state,audio,tell}=ui;
  const found=i=>!!(prefs.soundsFound&(1<<i));
  const count=()=>kits.reduce((a,_,i)=>a+Number(found(i)),0);
  const progress=()=>count()===6?'River groove unlocked':'Sound hunt   ·   '+count()+' / 6';
  function map(){
    const chart=el('div','','riverMap'),list=el('div','','riverList');
    const here=state().me;
    function pin(node,x,y){
      node.style.left=50+x/2.45+'%';node.style.top=50+y/2.45+'%';chart.append(node);
    }
    const pos=unpack(here.x,here.y),x=pos.x,y=pos.z-z;
    for(const s of sites){
      const i=s.index,near=Math.hypot(s.x-x,s.z-z-y)<=s.r;
      const visit=()=>{if(near)return use(s);sheet.close();go(s);};
      const mark=button(String(i+1),visit,i>=6?'special':found(i)?'found':'');
      mark.setAttribute('aria-label','Go to '+s.title);
      pin(mark,s.x,s.z-z);
      list.append(button((i+1)+'  '+s.title+(i<6&&found(i)?' ✓':''),visit,near?'teal':''));
    }
    pin(el('i'),x,y);
    show('Riverlights','riverMap',el('h3',progress()),p('Pick a stop to walk there. Use the gold action button when you arrive. Play all six instruments here to unlock a beat in Jam.'),chart,list,
      el('small','Echo wheel · '+(prefs.echoBest||0)+' notes     /     Pulse pier · '+(prefs.pulseBest||0)+'%'),button('All trips',atlas));
  }
  function use(site){
    if(!site)return map();
    const i=site.index;
    if(i===6)return ui.openJam(0);
    if(i>6)return challenge(i===7);
    ui.openJam(i,()=>{
      if(found(i))return;
      prefs.soundsFound=(prefs.soundsFound||0)|(1<<i);save();tell(progress());
    });
  }
  function challenge(echo){
    const ctx=audio();
    if(!ctx||!prefs.sound)return tell('Turn on sound to play.');
    const msg=el('h3',echo?'Copy the drum sequence.':'Tap with the pulse after the count-in.');
    const bank=el('div','','echoBank'),pads=[];
    let running=false,disposed=false,idx=0,sequence=[],timer,beats=[],score=0;
    const active=new Set();
    function play(i,at=ctx.currentTime){
      const a=sample([0,1,2,6][i]),b=ctx.createBuffer(1,a.length,rate);
      b.copyToChannel(a,0);
      const src=ctx.createBufferSource();src.buffer=b;src.connect(ctx.destination);active.add(src);
      src.onended=()=>active.delete(src);src.start(at);
      setTimeout(()=>{
        if(disposed)return;
        const pad=pads[echo?i:0];pad.classList.add('ping');setTimeout(()=>pad.classList.remove('ping'),145);
      },Math.max(0,1000*(at-ctx.currentTime)));
    }
    function finish(value){
      running=false;clearInterval(timer);
      const key=echo?'echoBest':'pulseBest',unit=echo?' notes':'%';
      prefs[key]=Math.max(prefs[key]||0,value);save();
      msg.textContent='Score '+value+unit+' · Best '+prefs[key]+unit;start.disabled=false;start.textContent='Try again';
    }
    function listen(){
      running=false;idx=0;sequence.push(Math.floor(Math.random()*4));msg.textContent='Listen · '+sequence.length+' notes';
      const gap=Math.max(.32,.62-sequence.length*.025);
      sequence.forEach((v,n)=>play(v,ctx.currentTime+.52+n*gap));
      timer=setTimeout(()=>{running=true;msg.textContent='Your turn';},(sequence.length*gap+.45)*1000);
    }
    function hit(i){
      if(!running)return;
      if(echo){
        play(i);if(i!==sequence[idx])return finish(Math.max(0,sequence.length-1));
        if(++idx===sequence.length){if(idx>=12)return finish(12);listen();}
        else msg.textContent=idx+' / '+sequence.length;
      }else{
        const n=Math.round((ctx.currentTime-beats[0])/.5);
        if(n<0||n>=12||beats[n]===null)return;
        const delta=ctx.currentTime-beats[n];beats[n]=null;
        play(1);score+=Math.max(0,1-Math.abs(delta)/.2);
        msg.textContent=Math.abs(delta)<.055?'On beat':Math.round(Math.abs(delta)*1000)+' ms '+(delta<0?'early':'late');
      }
    }
    for(const [i,name] of (echo?['Kick','Snare','Clap','Tom']:['Tap on the beat']).entries()){
      const b=button(name,e=>{if(!e.detail)hit(i);});b.onpointerdown=e=>{e.preventDefault();hit(i);};
      pads.push(b);bank.append(b);
    }
    const start=button('Start',()=>{
      ctx.resume().catch(()=>{});start.disabled=true;
      if(echo){sequence=[0,1].map(()=>Math.floor(Math.random()*4));return listen();}
      const t=ctx.currentTime+.36;
      msg.textContent='Four claps, then 12 kicks. Tap on the kicks.';
      for(let i=0;i<16;i++)play(i<4?2:0,t+i*.5);
      beats=Array.from({length:12},(_,i)=>t+2+i*.5);
      score=0;running=true;timer=setTimeout(()=>finish(Math.round(score*100/12)),8500);
    },'gold');
    show(echo?'Echo wheel':'Pulse pier','riverSkill',msg,bank,start,button('Festival map',map));
    function dispose(){
      disposed=true;clearInterval(timer);for(const src of active)src.stop();
      sheet.removeEventListener('replace',dispose);sheet.removeEventListener('close',dispose);
    }
    sheet.addEventListener('replace',dispose);sheet.addEventListener('close',dispose);
  }
  return {progress,map,use};
}
