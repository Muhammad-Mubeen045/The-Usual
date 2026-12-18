// Opt-in, compact playback of in-game coordinates. Never accepts real GPS data.
const prefix='street-v1:';
export function encodeReplay(run,ride){
  const time=Math.round(run?.time);
  if(!Number.isFinite(time)||!run?.frames?.length||time<15000||time>300000)return null;
  const word=v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0');
  let data='',n=0;
  for(let t=0;t<time;t+=500){
    while(n<run.frames.length-1&&run.frames[n+1][0]<=t)n++;
    const [,x,z]=run.frames[n];data+=word(x+100)+word(z-32);
  }
  return prefix+ride+':'+time+':'+data;
}
export function replayInfo(text){
  if(typeof text!=='string'||text.length>2440||!text.startsWith(prefix)||!/^street-v1:[123]:[0-9]{5,6}:[a-f0-9]+$/.test(text))return null;
  const [_,id,ms,data]=text.split(':'),time=Number(ms);
  if(time>300000||time<15000||data.length!==4*Math.ceil(time/500))return null;
  const frames=[];
  for(let i=0;i<data.length;i+=4){
    const x=parseInt(data.slice(i,i+2),16)-100,z=parseInt(data.slice(i+2,i+4),16)+32;
    if(Math.abs(x)>99||z<33||z>231)return null;
    const last=frames.at(-1);
    const angle=last?Math.atan2(x-last[1],z-last[2]):0;
    frames.push([i*125,x,z,angle]);
  }
  return {time,ride:Number(id),frames};
}
export function interpolate(run,elapsed){
  if(!run||elapsed>run.time||!run.frames?.length)return null;
  const frames=run.frames;
  let a=0,b=frames.length-1;
  while(b>a+1){const k=(a+b)>>1;if(frames[k][0]>elapsed)b=k;else a=k;}
  const p=frames[a],q=frames[b],r=Math.min(1,Math.max(0,(elapsed-p[0])/Math.max(1,q[0]-p[0])));
  return [elapsed,p[1]+r*(q[1]-p[1]),p[2]+r*(q[2]-p[2]),q[3]];
}
