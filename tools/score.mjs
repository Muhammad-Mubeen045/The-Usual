// "Market lights" — an original sixteen-bar instrumental loop. Render once
// during packaging to avoid synthesizer overhead on the phone.
import {writeFileSync,existsSync,statSync,renameSync} from 'node:fs';
const file=new URL('../public/market.wav',import.meta.url);
const rate=24000,beat=60/88,count=Math.round(rate*beat*64),tau=2*Math.PI;
if(!existsSync(file)||statSync(file).mtimeMs<statSync(new URL(import.meta.url)).mtimeMs){
  const bus=[new Float32Array(count),new Float32Array(count)];
  let seed=95;
  const noise=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/2147483648)-1;
  function voice(pos,key,length,amp,pan,style){
    const start=Math.round(pos*beat*rate),end=Math.round(rate*length);
    const pitch=tau*440*2**((key-69)/12),l=Math.cos(pan*1.5708),r=Math.sin(pan*1.5708);
    let last=0;
    for(let j=0;j<end;j++){
      const t=j/rate,u=j/end,s=pitch*t,i=(start+j)%count;
      let x=0;
      if(style==='bass')x=Math.sin(s+.21*Math.sin(s))*Math.exp(-3*u);
      if(style==='pad')x=(Math.sin(s)+.42*Math.sin(s*1.003)+.14*Math.sin(s*2.001))*Math.sin(Math.PI*u)**2;
      if(style==='pluck')x=(Math.sin(s)+Math.sin(s*2.004)*.44+Math.sin(s*3)*.24*Math.exp(-5*t)+.17*Math.sin(s*5.01)*Math.exp(-7*t))*Math.exp(-4.9*u);
      if(style==='drum')x=Math.sin(s+11*(1-Math.exp(-32*t)))*Math.exp(-6*u);
      if(style==='brush'){const n=noise();x=(n-last)*Math.exp(-7*u);last=n;}
      x*=Math.min(1,j/110,(end-j)/350)*amp;
      bus[0][i]+=x*l;bus[1][i]+=x*r;
    }
  }
  const changes=[[38,57,60,64,65],[34,58,62,65,69],[41,57,60,64,67],[36,55,60,62,64]];
  const lead=[[0,69],[.75,72],[1.5,74],[3,76],[4.5,74],[5,72],[6,69],[8,67],[8.5,69],[9.5,72],[11.5,69],[13,67],[13.75,64],[14,62]];
  for(let bar=0;bar<16;bar++){
    const at=bar*4,[root,...notes]=changes[bar%4];
    notes.forEach((n,i)=>voice(at,n,beat*5.5,.041,.15+.216*i,'pad'));
    for(const t of [0,2.54])voice(at+t,root+(t?12:0),1.74,.17,.5,'bass');
    for(const t of [0,.54,1.5,2,2.54,3.5])voice(at+t,notes[(Math.floor(t*2)+bar)%4],1.47,.085,.24+.47*(t%1),'pluck');
    if(bar>=2&&bar<15){
      for(const t of [0,2,2.75])voice(at+t,36,.42,.175,.5,'drum');
      for(const t of [1,3]){voice(at+t,51,.27,.12,.4,'drum');voice(at+t,60,.24,.038,.63,'brush');}
      for(let i=0;i<8;i++)voice(at+i*.5+.034*(i%2),60,.14,i%2?.023:.012,.19+.64*(i%2),'brush');
    }
  }
  for(const [i,root] of [0,12,0].entries())for(const [t,n] of lead){
    voice(8+i*16+t,n+root,1.94,.138,.55,'pluck');
    voice(8+i*16+t+.75,n+root,1.82,.036,.23,'pluck');
  }
  const wav=Buffer.alloc(44+4*count);
  wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);
  wav.writeUInt16LE(1,20);wav.writeUInt16LE(2,22);wav.writeUInt32LE(rate,24);wav.writeUInt32LE(rate*4,28);
  wav.writeUInt16LE(4,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(4*count,40);
  for(let i=0;i<count;i++)for(let k=0;k<2;k++){
    const channel=bus[k],a=channel[i]+.163*bus[1-k][(i+count-6177)%count]+.08*channel[(i+count-12951)%count];
    wav.writeInt16LE(Math.round(32400*Math.tanh(a*1.4)),44+4*i+2*k);
  }
  const tmp=new URL('../market-'+process.pid+'.tmp',import.meta.url);
  writeFileSync(tmp,wav);renameSync(tmp,file);
}
