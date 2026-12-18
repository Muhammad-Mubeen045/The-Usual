import {inTown,walkable,plan} from './hood.js';
// Navigation uses metres, with positive Z toward the front stairs. Preserve existing
// room packet coordinates so a Unity and a browser player can share a table.
export const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
export const palettes=['#ff885c','#6fcfb2','#b69afd','#e3b14a','#87b8ff','#e681ab'];
export const unpack=(x,y)=>({x:(x-600)/83,z:(y-628)/63});
export const pack=(x,z)=>({x:600+83*x,y:628+63*z});
export const seats=Array.from({length:6},(_,i)=>{
  const q=pack(-2.5*Math.sin(i*Math.PI/3),2.5*Math.cos(i*Math.PI/3));
  return [Math.round(q.x),Math.round(q.y)];
});
export const height=z=>clamp((-5-z)*.55,0,1.1);
export const sites=[
  {title:'Card circle',action:'Play Bluff',x:0,z:0,y:1.08,dx:0,dz:2.5,r:3.4,id:'bluff'},
  {title:'Carrom club',action:'Carrom',x:-8,z:-2,y:1,dx:-8,dz:.2,r:2.85,id:'carrom-open'},
  {title:'Ping-pong',action:'Table tennis',x:8,z:-2,y:1,dx:8,dz:.4,r:3.1,id:'tennis-open'},
  {title:'Chai corner',action:'Truth or Dare',x:-9,z:6.4,y:.9,dx:-7.1,dz:6.4,r:3.3,id:'party-open'},
  {title:'Photo wall',action:'Photo wall',x:9,z:5,y:2.25,dx:9,dz:7.4,r:3.5,id:'open-wall'},
  {title:'Sky terrace',action:'Watch the sky',x:0,z:-10.9,y:1.2,dx:0,dz:-9.7,r:3.25,id:'sky'}
];
// Half widths include clearance for a walking avatar.
export const rects=[[-8,-2,1.46,1.46],[8,-2,1.22,1.85],[-9,6.4,1.45,1.03],
 [-11.1,6.4,.92,2.8],[-9,8.64,2.38,.85],[9,5,2.77,.64],
 [-8.9,-9,2.67,.9],[8.9,-9,2.67,.9],[-12.3,-3.3,.84,.84],[12.3,-3.3,.84,.84],
 [-5.65,8.8,.76,.76],[5.65,8.8,.76,.76]];
export function constrain(x,z){
  if(inTown(z))return walkable(x,z);
  x=clamp(x,-14.5,14.5);z=clamp(z,-11.5,11.5);
  if(Math.hypot(x,z)<1.83){
    const t=Math.atan2(z,x);x=Math.cos(t)*1.83;z=Math.sin(t)*1.83;
  }
  // Adjacent cushions overlap at the L-shaped corner. Resolve both contacts.
  for(let pass=0;pass<2;pass++)for(const [cx,cz,w,h] of rects){
    const dx=x-cx,dz=z-cz;
    if(Math.abs(dx)>=w||Math.abs(dz)>=h) continue;
    if(w-Math.abs(dx)<h-Math.abs(dz))x=cx+(dx<0?-w:w);
    else z=cz+(dz<0?-h:h);
  }
  return {x,z};
}
export function bound(x,y){
  const a=unpack(x,y),b=constrain(a.x,a.z);
  return pack(b.x,b.z);
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function visible(a,b){
  const n=Math.max(1,Math.ceil(distance(a,b)/.1));
  for(let i=1;i<n;i++){
    const x=a.x+(b.x-a.x)*i/n,z=a.z+(b.z-a.z)*i/n;
    if(x*x+z*z<1.829**2 || rects.some(([cx,cz,w,h])=>Math.abs(x-cx)<w-.001&&Math.abs(z-cz)<h-.001))return false;
  }
  return true;
}
// Visibility graph around furniture. Cache static edges for repeated taps.
const corners=rects.flatMap(([x,z,w,h])=>[-1,1].flatMap(i=>[-1,1].map(j=>({x:x+i*(w+.09),z:z+j*(h+.09)}))))
  .concat(Array.from({length:12},(_,i)=>({x:2*Math.cos(i*Math.PI/6),z:2*Math.sin(i*Math.PI/6)})))
  .filter(a=>distance(a,constrain(a.x,a.z))<.001);
let edges;
export function route(a,b){
  if(inTown(a.z)!==inTown(b.z))return [];
  if(inTown(a.z))return plan(a,b);
  b=constrain(b.x,b.z);
  if(visible(a,b))return [b];
  if(!edges)edges=corners.map((u,i)=>corners.map((v,j)=>i===j||!visible(u,v)?Infinity:distance(u,v)));
  const points=[...corners,b],last=points.length-1;
  const cost=points.map(p=>visible(a,p)?distance(a,p):Infinity),prev=points.map(()=>-1),used=new Set();
  for(let k=0;k<points.length;k++){
    let i=-1,min=Infinity;
    for(let j=0;j<=last;j++)if(!used.has(j)&&cost[j]<min){min=cost[j];i=j;}
    if(i<0)return [];
    if(i===last)break;
    used.add(i);
    for(let j=0;j<=last;j++){
      if(used.has(j))continue;
      const d=j===last?(visible(points[i],b)?distance(points[i],b):Infinity):edges[i][j];
      if(cost[i]+d<cost[j]){cost[j]=cost[i]+d;prev[j]=i;}
    }
  }
  const path=[];for(let i=last;i!==-1;i=prev[i])path.unshift(points[i]);
  return path;
}

// One shared paper kite at a time. Every new drop is away from the last one.
export const drops=[[0,-9.4],[-5.1,-4.2],[5.1,-4.2],[12.7,1.3],[-12.7,1.3],
  [-3.4,7.6],[3.4,7.6],[11.4,9.8],[-9.5,-6.9],[9.5,-6.9],[-5.4,1.3],[5.4,1.3]].map(([x,z])=>({x,z}));
export function nextDrop(previous,random){
  const options=drops.filter(p=>distance(p,previous)>9);
  return options[random(options.length)];
}
