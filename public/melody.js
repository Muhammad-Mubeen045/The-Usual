// Schedule on the audio clock. Keep only a short buffer of upcoming notes so
// muting, leaving a destination or backgrounding the app stops a performance.
export function sequencer(getAudio,prefs,backing){
  let timer,bus,epoch=0;
  function stop(){
    ++epoch;clearInterval(timer);timer=null;
    bus?.disconnect();bus=null;backing.volume=.25;
  }
  function note(t,part,key,when,output){
    const a=getAudio();if(!a||!prefs.sound||document.hidden||!key)return;
    const hz=t.root*2**([0,0,3,5,7,10][key]/12);
    const strike=(pitch,duration,shape,volume,end)=>{
      const o=a.createOscillator(),gain=a.createGain();
      o.type=shape;o.frequency.setValueAtTime(pitch,when);
      if(end)o.frequency.exponentialRampToValueAtTime(end,when+.105);
      gain.gain.setValueAtTime(.0001,when);gain.gain.exponentialRampToValueAtTime(volume,when+.009);
      gain.gain.exponentialRampToValueAtTime(.0001,when+duration);
      o.connect(gain).connect(output);o.start(when);o.stop(when+duration+.025);
    };
    if(part===0){strike(hz*2,1.2,'sine',.09);strike(hz*4.013,.39,'sine',.025);}
    if(part===1){strike(hz*.5,.73,'triangle',.12);strike(hz,.49,'sine',.04);}
    if(part===2){strike(148+key*45,.245,'sine',.19,43+key*18);strike(850+key*163,.06,'triangle',.035);}
  }
  function tap(t,n,k){
    const a=getAudio();if(a)note(t,n,k,a.currentTime,a.destination);
  }
  function play(t,notes,elapsed=0,steps=80,beat,done){
    stop();const current=epoch;
    const a=getAudio();
    if(a){bus=a.createGain();bus.connect(a.destination);backing.volume=.026;}
    let next=Math.floor(elapsed/250),cursor=-1;
    const start=performance.now()-elapsed;
    const tick=()=>{
      if(current!==epoch)return;
      const time=performance.now()-start,step=Math.floor(time/250);
      if(document.hidden||step>=steps){stop();done?.();return;}
      if(step!==cursor){cursor=step;beat?.(step%8);}
      next=Math.max(step,next);
      while(next<steps&&next*250<time+90){
        const at=next*250;
        if(a&&at>=time-70)notes.forEach((line,i)=>note(t,i,Number(line?.[next%8]),a.currentTime+Math.max(0,at-time)/1000,bus));
        next++;
      }
    };
    tick();if(current===epoch)timer=setInterval(tick,42);
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  window.addEventListener('pagehide',stop);
  return {play,tap,stop};
}
