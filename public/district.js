import * as T from './three.js';
import {places,blocks,raceTrack} from './hood.js';

// Instanced streets and architecture. Build once on the first lift ride.
export function buildDistrict({add,box,ball,cyl,shine,bake,plane,texture}){
  const pi=Math.PI;
  let seed=463;const f=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const sign=(x,y,z,name,col,w=6.9,h=1.23)=>{
    const art=texture(768,144,(c,W,H)=>{
      c.fillStyle='#1c2136';c.fillRect(0,0,W,H);c.strokeStyle=col;c.lineWidth=9;c.strokeRect(6,6,W-12,H-12);
      c.fillStyle='#ffe4a7';c.textAlign='center';c.font='bold 72px sans-serif';c.fillText(name.toUpperCase(),384,99,710);
    });
    plane(x,y,z,w,h,art);
  };
  box(0,-.3,132,205,.57,205,'#436954');
  for(let i=-8;i<=8;i++)for(let j=-8;j<=8;j++)box(i*12,-.04,132+j*12,11.99,.066,11.99,(i+j)%2?'#577852':'#55754f');
  // Street grid and crossing markings
  for(const z of [96,132,166]){
    box(0,.008,z,199,.055,10,'#403c4b');
    for(let x=-99;x<=99;x+=5)box(x,.052,z,2.45,.01,.093,'#ffe1a2');
    for(const j of [-1,1])box(0,.045,z+j*5.46,199,.12,1.03,'#a88679');
  }
  for(const x of [-83,-44,0,44,83]){
    box(x,.074,132,9,.059,199,'#424150');
    for(let z=35;z<229;z+=5)box(x,.111,z,.105,.01,2.42,'#ffca72');
    for(const z of [90,102,126,138,160,172])for(let i=-4;i<5;i++)box(x+.92*i,.111,z,.48,.01,1.75,'#fbe2bc');
  }
  for(const s of [-1,1])for(let i=-10;i<=10;i++){
    const h=4+f()*17;
    box(i*10,h/2,132+s*106,10,h,9,'#554359');
    box(s*106,h/2,132+i*10,9,h,10,'#503850');
    for(let j=0;j<4;j++)for(let y=2;y<h;y+=3.2){
      if(f()<.45)continue;
      shine(i*10-3+j*2,y,132+s*101.42,1,1.4,.08,'#ffbb6a');
      shine(s*101.42,y,132+i*10-3+j*2,.08,1.4,1,'#f8b76a');
    }
  }
  function tree(x,z,size=1){
    cyl(x,1.44*size,z,.4*size,2.9*size,.4*size,'#573833');
    for(let j=0;j<4;j++)ball(x+Math.cos(j*2)*.75*size,(3.4+j*.29)*size,z+Math.sin(j*2)*.75*size,2.22*size,2.5*size,2.24*size,['#246254','#477444','#467b5b','#73914b'][j]);
    cyl(x,.04,z,2.3*size,.07,2.3*size,'#38523c');
  }
  function lamp(x,z){
    cyl(x,1.86,z,.1,3.72,.1,'#25283a');
    cyl(x,.38,z,.31,.76,.31,'#363245');
    box(x,3.9,z,.41,.77,.41,'#ffb15b');
    shine(x,3.94,z,.44,.57,.44,'#ffe29b');
    add('spike',x,4.44,z,.89,.5,.89,'#2d253a');
  }
  for(const z of [89,125,139,173])for(let x=-92;x<96;x+=14){
    if(Math.abs(x)<5||Math.abs(Math.abs(x)-44)<6)continue;
    lamp(x,z);tree(x+4,z,.78+f()*.33);
  }
  for(let i=0;i<78;i++)tree(f()*190-95,i%2?37+f()*5:218+f()*10,.8+f());
  for(const [x,z,w,d] of blocks.slice(10)){
    const h=5+f()*7;
    box(x,h/2,z,w*2-.9,h,d*2-.9,'#b0795d');
    for(let y=1.72;y<h;y+=2.85)for(let j=-2;j<=2;j++){
      box(x+j*1.65,y,z+d-.43,1.11,1.61,.16,'#5e393e');
      shine(x+j*1.65,y,z+d-.32,.86,1.25,.08,j%2?'#ffbb6d':'#705562');
    }
    box(x,h,z,w*2,.34,d*2,'#e4a469');
  }
  for(const [i,s] of places.slice(0,6).entries()){
    const {x,z,col}=s,front=z+4,high=i%2?7.3:10.4;
    box(x,.027,z+4.8,12.85,.105,5.7,'#b38a72');
    box(x,high/2,z,11.02,high,7.86,col);
    for(let y=4.1;y<high+.4;y+=3.1){
      box(x,y,z,11.45,.265,8.43,'#f4bc83');
      if(y+2>high)continue;
      for(let j=-2;j<=2;j++){
        const u=x+2.08*j;
        box(u,y+1.45,front,1.58,1.88,.18,'#63394a');
        shine(u,y+1.45,front+.106,1.28,1.62,.083,j%3?'#ffbf74':'#665070');
        ball(u,y+2.17,front+.04,1.6,1.25,.21,'#ffa867');
        box(u,y+1.58,front+.19,.07,1.88,.06,'#61334c');
        box(u,y+1.41,front+.19,1.49,.055,.06,'#61334c');
      }
    }
    box(x,high+.21,z,11.51,.49,8.34,'#552f42');
    cyl(x-3,high+1.22,z,1.95,1.85,1.95,'#483244');
    box(x+3,high+1.17,z,3.9,1.98,4,'#c58262');
    for(const side of [-1,1]){
      box(x+3.27*side,1.78,front,3.19,2.62,.12,'#242636');
      for(let n=-1;n<=1;n++)shine(x+3.27*side+n,1.7,front+.08,.88,2.08,.055,i===1?'#ffbd66':'#725065');
      for(const dx of [1.44,5.13])cyl(x+dx*side,1.87,front+.22,.35,3.74,.35,'#edbb8a');
    }
    box(x,1.55,front+.09,2.34,3.1,.13,'#362234');
    for(const side of [-1,1])shine(x+side*.5,1.89,front+.17,.82,1.86,.06,'#ef9455');
    for(let j=-8;j<=8;j++){
      const u=x+.644*j;
      box(u,3.28,front+.86,.65,.16,1.9,j%2?col:'#ffdb9c',.19);
      box(u,3.02,front+1.76,.65,.32,.115,j%2?col:'#ffdb9c');
      if(j%2===0)add('ball',u,2.76,front+1.81,.114,.157,.114,'#ffe59a',0,0,0,true);
    }
    sign(x,4.04,front+.48,s.title,col);
    if(i===1||i===5)for(const k of [-3.39,3.39]){
      cyl(x+k,.527,z+6,.138,.92,.138,'#432936');
      cyl(x+k,1,z+6,1.31,.13,1.31,'#c66b43');
      for(const d of [-1,1]){
        cyl(x+k+d*.23,1.18,z+6,.135,.21,.135,'#fae2bd');
        cyl(x+k+d*.23,1.29,z+6,.115,.01,.115,'#9f5435');
      }
    }
  }
  for(let i=0;i<38;i++){
    const x=-26+i*1.4,y=5.45-.81*Math.cos(x*.32);
    box(x,y,122,1.49,.056,.055,'#342238',0,0,.25*Math.sin(x*.32));
    add('spike',x,y-.423,122,.62,.79,.06,['#f77d42','#52ccb8','#f9c150','#b494ed'][i%4],0,0,pi);
    add('ball',x+.46,y-.19,122,.17,.19,.17,'#ffecb8',0,0,0,true);
  }
  // Canal, fishing steps and pavilion
  box(56,.06,54,50,.18,24,'#268396');
  for(let i=0;i<85;i++)box(33+f()*46,.159,43+f()*21,.3+f()*2,.02,.066,'#77bcb2');
  for(let i=0;i<12;i++)box(56,.145,66.3+i*.42,6,.22,.41,'#9d6749');
  for(const d of [-1,1])for(const a of [66,70])cyl(56+d*2.93,.59,a,.22,1.19,.22,'#834638');
  for(const d of [-1,1])for(let i=0;i<7;i++)tree(56+d*28,45+i*5);
  // Sports field and wickets
  for(let i=0;i<10;i++)box(-72+i*4,.032,73,4,.084,29,i%2?'#488552':'#569455');
  for(const d of [-1,1]){
    for(const side of [-1,1])box(-54+side*3.2,1.33,73+d*13,.14,2.66,.14,'#fff0d0');
    box(-54,2.66,73+d*13,6.56,.14,.14,'#fff0d0');
    box(-54,.087,73+d*13,38,.02,.141,'#f9edc9');
    box(-54+d*19,.087,73,.141,.02,26,'#f9edc9');
    for(let k=-1;k<=1;k++)cyl(-65+k*.17,.52,73+d*7,.076,1,.076,'#eab17b');
  }
  box(-65,.092,73,2.6,.04,16,'#cfa56d');
  // Festival stage and personal time capsule monument
  box(-57,.55,182,18,1.1,6,'#704254');box(-57,3,180,17,5.6,.25,'#3d2948');
  for(let i=-8;i<=8;i++)shine(-57+i,3,180.18,.22,2+Math.abs(i)*.41,.19,i%2?'#fc9068':'#71d7bb');
  sign(-57,4,180.4,'Basant nights','#f5957d',10,1.8);
  cyl(0,2.46,208,1.26,5,1.26,'#7d4852');
  cyl(0,5.38,208,3,.28,3,'#ffce85',pi/2);
  box(0,5.78,208.17,.071,.9,.04,'#311e35');box(.42,5.38,208.17,.93,.076,.04,'#311e35');
  box(0,1.9,151,4,3.81,2,'#93553f');sign(0,2.4,152.08,'Roof lift','#ffdd8a',3.8,.84);
  for(let i=0;i<raceTrack.length-1;i++){
    const [x,z]=raceTrack[i],[u,v]=raceTrack[i+1],d=Math.hypot(x-u,z-v);
    if(z>173||v>173)box((x+u)/2,.021,(z+v)/2,6,.065,d,'#91614f',0,Math.atan2(x-u,z-v));
    for(const s of [-1,1]){
      cyl(x+3*s,2,z,.14,4,.14,'#ffe8ab');
      box(x+3*s,3.55,z,1.21,.81,.09,'#e76745');
    }
  }
  sign(52,4,190,'Time trial','#ffcd62',6,1.09);
  bake();
}
