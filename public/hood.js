import {tripAt} from './trips.js';
// District coordinates share the room packet convention. The unused gap
// between floors prevents a walk or a tap from switching scenes.
export const inTown=z=>z>=22;
export const places=[
  ['home','My apartment','Decorate',-19,115,'#ce7955'],
  ['chai','Chai stop','Order chai',-6,115,'#479484'],
  ['lounge','Game lounge','Pick a table',7,115,'#af5d76'],
  ['style','Studio','Avatar',20,115,'#7863a7'],
  ['garage','Motor club','Drive',31,144,'#477ba5'],
  ['cinema','Cinema','Screening',-32,145,'#93435b'],
  ['pitch','Sports ground','Play sports',-54,76,'#378569'],
  ['lake','Canal park','Fish',56,67,'#338996'],
  ['fair','Festival','Join party',-57,186,'#b96746'],
  ['course','Time trial','Race',52,188,'#d29345'],
  ['vault','Clock garden','Time capsule',0,209,'#906986'],
  ['roof','Rooftop lift','Go up',0,151,'#e8b667']
].map(([id,title,action,x,z,col],i)=>({id,title,action,x,z,col,y:3.6,dx:x,dz:z+(i<6?5.7:2),r:i<6?8:6}));
export const blocks=[
  ...places.slice(0,6).map(s=>[s.x,s.z,5.94,4.46]),
  [56,54,25,12],[-57,182,9,3],[0,208,1,1],[0,151,2,1],
  ...[-1,1].flatMap(sign=>[[-38*sign,114,6,5],[57*sign,114,8,5],[74*sign,142,6,6],[25*sign,193,5,5],[76*sign,196,6,6]])
];
export const raceTrack=[[52,190],[66,166],[83,155],[83,97],[26,96],[0,96],[-53,96],[-83,96],[-83,165],[-13,166],[37,166],[52,190]];
export function walkable(x,z){
  const trip=tripAt(z),limit=trip?.limit??(trip?32:99),center=trip?.z??132;
  x=Math.max(-limit,Math.min(limit,x));z=Math.max(center-limit,Math.min(center+limit,z));
  for(const [u,v,w,d] of trip?.blocks??blocks){
    const dx=x-u,dz=z-v,ax=w-Math.abs(dx),az=d-Math.abs(dz);
    if(ax<=0||az<=0)continue;
    if(ax<az)x=u+(dx<0?-w:w);else z=v+(dz<0?-d:d);
  }
  return {x,z};
}
function clear(a,b){
  const trip=tripAt(a.z);
  // Parametric segment vs each building footprint.
  for(const [x,z,w,h] of trip?.blocks??blocks){
    let start=0,end=1;
    const x1=a.x-x,z1=a.z-z,vx=b.x-a.x,vz=b.z-a.z;
    if(Math.abs(vx)<1e-8){if(Math.abs(x1)>=w-.002)continue;}
    else{
      const l=(-w+.002-x1)/vx,r=(w-.002-x1)/vx;
      start=Math.max(start,Math.min(l,r));end=Math.min(end,Math.max(l,r));
      if(start>=end)continue;
    }
    if(Math.abs(vz)<1e-8){if(Math.abs(z1)>=h-.002)continue;}
    else{
      const l=(-h+.002-z1)/vz,r=(h-.002-z1)/vz;
      start=Math.max(start,Math.min(l,r));end=Math.min(end,Math.max(l,r));
    }
    if(start<end)return false;
  }
  return true;
}
const vertices=blocks=>blocks.flatMap(([x,z,w,h])=>[-1,1].flatMap(s=>[-1,1].map(t=>({x:x+s*(w+.24),z:z+t*(h+.24)}))));
const cache=new Map();
const length=(a,b)=>clear(a,b)?Math.hypot(a.x-b.x,a.z-b.z):Infinity;
export function plan(a,b){
  const trip=tripAt(a.z);
  if(trip!==tripAt(b.z))return [];
  b=walkable(b.x,b.z);
  if(clear(a,b))return [b];
  if(!cache.has(trip)){
    const verts=vertices(trip?.blocks??blocks);
    cache.set(trip,{verts,graph:verts.map(u=>verts.map(v=>length(u,v)))});
  }
  const {verts,graph}=cache.get(trip);
  const pts=[...verts,b],n=verts.length,prev=pts.map(()=>-1),cost=pts.map(v=>length(a,v)),used=new Set();
  for(let i=0;i<=n;i++){
    let k=-1,m=Infinity;
    for(let j=0;j<=n;j++)if(!used.has(j)&&cost[j]<m){k=j;m=cost[j];}
    if(k<0)return [];
    if(k===n)break;
    used.add(k);
    for(let j=0;j<=n;j++){
      const candidate=m+(j===n?length(pts[k],b):graph[k][j]);
      if(candidate<cost[j]){prev[j]=k;cost[j]=candidate;}
    }
  }
  const result=[];for(let i=n;i>=0;i=prev[i])result.unshift(pts[i]);return result;
}
export const arrivals=[
  ...places.map(s=>({id:s.id,x:s.dx,z:s.dz})),
  {id:'square',x:0,z:129},{id:'terrace',x:0,z:2.5}
];
