// The monitor, overdubs and the WAV writer share exactly the same note samples.
export const rate=24000,maxSeconds=120;
const pitches=['C','D','E','G','A','C²','D²','E²'];
export const kits=[
 ['Drums',['Kick','Snare','Clap','Rim','Hi-hat','Open hat','Low tom','Crash']],
 ['Dhol',['Dha','Dhin','Na','Tin','Ge','Ka','Ta','Tun']],
 ['Keys',pitches],['Bass',pitches],['Strings',pitches],['Flute',pitches]
];
export const keyOK=k=>Number.isInteger(k)&&k>=0&&k<kits.length*8;
export const patternOK=a=>Array.isArray(a)&&a.length===16&&a.every(row=>Array.isArray(row)&&row.length<=4&&new Set(row).size===row.length&&row.every(keyOK));
export const emptyBar=()=>Array.from({length:16},()=>[]);
export const demoBar=()=>[[0,4],[],[4],[8],[1,4],[],[4],[10],[0,4],[],[0,4],[],[1,4],[9],[4],[10]];
const tau=Math.PI*2,cache=new Map();
export function sample(key){
  if(!keyOK(key))throw Error('Unknown instrument');
  if(cache.has(key))return cache.get(key);
  const k=Math.floor(key/8),n=key%8,f=261.6256*2**([0,2,4,7,9,12,14,16][n]/12);
  const secs=k===0?[.48,.34,.32,.19,.12,.49,.63,1.36][n]:[0,.78,1.52,.75,1.15,1.18][k];
  const out=new Float32Array(Math.ceil(rate*secs));
  let seed=159+key*41,last=0,smoothed=0;
  for(let i=0;i<out.length;i++){
    const t=i/rate,w=tau*t,x=w*f,env=d=>Math.exp(-t*d);
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const noise=seed/2147483648-1,high=(noise-last)*.5;last=noise;smoothed+=.34*(noise-smoothed);
    const sweep=(base,depth,d)=>Math.sin(w*base+tau*depth/d*(1-env(d)));
    let v=0;
    if(k===0){
      if(n===0)v=.87*sweep(61,173,34)*env(11)+.43*sweep(122,346,34)*env(22)+noise*env(180)*.3;
      if(n===1)v=(.71*noise+.28*high)*env(17)+.55*sweep(194,72,52)*env(31);
      if(n===2)v=(noise-smoothed)*(.52*env(11)+.55*Math.exp(-Math.abs(t-.014)*160)+.54*Math.exp(-Math.abs(t-.027)*170));
      if(n===3)v=(.6*Math.sin(w*523)+.31*Math.sin(w*1328)+.4*noise)*env(47);
      if([4,5,7].includes(n))v=(high*.67+.09*Math.sin(w*5461)+.07*Math.sin(w*3429))*(n===4?env(64):n===5?env(13):env(4.9));
      if(n===6)v=.88*sweep(117,93,25)*env(9)+.25*Math.sin(w*186)*env(17);
    }else if(k===1){
      const a=[106,134,420,325,86,236,381,267][n];
      v=(sweep(a,n===4?113:31,n===4?11:48)*.78+.42*sweep(a*2.04,43,28)+.25*Math.sin(w*a*3.18))*env([9,11,27,12,8,42,28,9][n]);
      v+=(noise*.42+high*.27)*env(77)+Math.sin(w*468)*env(36)*.24;
    }else if(k===2){
      v=(.71*Math.sin(x)+.16*Math.sin(2.003*x)*env(2)+.14*Math.sin(3.013*x)*env(4)+.1*Math.sin(4.035*x)*env(6))*env(3.4);
    }else if(k===3){
      v=(.8*Math.sin(x*.25)+.34*Math.sin(x*.5)+.19*Math.sin(x*.75)*env(6))*env(6.3);
    }else if(k===4){
      const pluck=x*.5+.007*Math.sin(w*4.7);
      v=(Math.sin(pluck)*.68+Math.sin(pluck*2.006)*.34+Math.sin(pluck*3.011)*.22+Math.sin(pluck*4.02)*.15+noise*env(135)*.3)*env(5);
    }else{
      const phase=x+.23*Math.sin(w*5.5)*Math.min(1,t*4);
      v=(Math.sin(phase)*.7+Math.sin(phase*2)*.11+smoothed*.071)*Math.min(1,t*20)*env(1.9)*Math.min(1,(secs-t)*4.2);
    }
    out[i]=v*.43*Math.min(1,t*(k<2?2100:450))*Math.min(1,(secs-t)*110);
  }
  cache.set(key,out);return out;
}
export function makeWav(hits,seconds){
  const count=Math.max(1,Math.min(Math.ceil(seconds*rate),maxSeconds*rate));
  const mix=new Float32Array(count);
  for(const [time,key,volume] of hits){
    const start=Math.round(time*rate),v=sample(key);
    for(let j=Math.max(0,-start);j<v.length&&start+j<count;j++)mix[start+j]+=v[j]*volume;
  }
  const data=new Uint8Array(44+count*2),w=new DataView(data.buffer);
  const word=(pos,a)=>{for(let i=0;i<a.length;i++)w.setUint8(pos+i,a.charCodeAt(i));};
  const put=(i,n)=>w.setUint32(i,n,true),small=(i,n)=>w.setUint16(i,n,true);
  word(0,'RIFF');put(4,data.length-8);word(8,'WAVEfmt ');put(16,16);small(20,1);small(22,1);
  put(24,rate);put(28,rate*2);small(32,2);small(34,16);word(36,'data');put(40,count*2);
  for(let i=0;i<count;i++)w.setInt16(44+i*2,Math.round(32760*Math.tanh(mix[i]*1.24)*Math.min(1,(count-i)/160)),true);
  return data;
}
