import {clamp,palettes} from './space.js';

// The roof uses world coordinates. Bake the skyline, tiled floor and lights once.
let c;
const tau=2*Math.PI;
function box(x,y,w,h,fill,r=0){
  c.fillStyle=fill;
  if(!r){c.fillRect(x,y,w,h);return}
  c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
}
function oval(x,y,w,h,fill) {
  c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fillStyle=fill;c.fill();
}
function path(points,color,line=0){
  c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
  if(line){c.lineWidth=line;c.strokeStyle=color;c.stroke();}
  else{c.closePath();c.fillStyle=color;c.fill();}
}
function grad(y,h,...cols){
  const g=c.createLinearGradient(0,y,0,y+h);
  cols.forEach((col,i)=>g.addColorStop(i/(cols.length-1),col));return g;
}
function glow(x,y,r,col){
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'transparent');
  oval(x,y,r,r,g);
}
function label(s,x,y,font,col){
  c.fillStyle=col;c.font=font;c.textAlign='center';c.textBaseline='middle';c.fillText(s,x,y);
}
function lamp(x,y,r){
  glow(x,y,r*8,'#ff954c55');glow(x,y,r*3,'#ffb35a99');
  oval(x,y,r,r*1.25,'#fff2ba');
}
function bush(x,y,size) {
  c.save();c.translate(x,y);c.scale(size,size);
  oval(0,2,42,10,'#150f2580');
  path([[-28,-52],[28,-52],[21,0],[-21,0]],grad(-52,52,'#9a5850','#3a273b'));
  box(-31,-56,62,10,'#ba6852',4);
  for(let i=0;i<17;i++){
    c.save();c.translate(0,-48);
    c.rotate(Math.sin(i*18)*1.18);c.scale(.75, .63+.36*Math.cos(i*17));
    c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-33,-74,0,-120);
    c.quadraticCurveTo(28,-73,0,0);c.fillStyle=['#0f313b','#215254','#356d63','#132e3c'][i%4];c.fill();
    path([[0,-13],[0,-100]],'#78a77a55',1.5);c.restore();
  }
  c.restore();
}
function skyline(){
  let seed=319;
  const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  box(0,0,1200,460,grad(0,391,'#0b112d','#282458','#674571','#e88373','#ffbe78'));
  glow(690,350,212,'#ffb45299');
  for(let i=0;i<210;i++)oval(rng()*1200,rng()*274,rng()*1.5,.85,'#fff5cda8');
  glow(709,210,80,'#ffd17966');oval(709,210,28,28,'#fff2c4');
  for(let i=0;i<28;i++)oval(rng()*1200,238+rng()*98,30+rng()*97,1+rng()*3,'#e9a89e38');
  for(let i=0;i<3;i++){
    for(let x=-12;x<1200;){
      const w=13+rng()*39,y=322+i*36-rng()*(i===0?54:62);
      const fill=['#83526b','#4d385c','#292946'][i];
      box(x,y,w,440-y,fill);
      if(rng()>.45)box(x+4,y-7,9,11,fill);
      if(rng()>.77)box(x+w/2,y-32,1,34,fill);
      for(let j=x+4;j<x+w-4;j+=8)for(let k=y+6;k<414;k+=10)
        if(rng()>.52)box(j,k,3+rng()*2,3,rng()>.3?'#ffbb72ad':'#ffe9bb');
      x+=w-1;
    }
    if(i===0){
      const ink='#513454';
      for(const [x,y,s] of [[496,298,1],[451,306,.68],[541,306,.68]]){
        c.save();c.translate(x,y);c.scale(s,s);
        box(-33,0,66,58,ink);oval(0,-6,31,21,ink);
        path([[-27,-16],[0,-37],[27,-16]],ink);box(-1,-48,2,25,ink);oval(0,-39,3,3,ink);
        for(let j=-2;j<=2;j++)box(j*11-2,6,4,9,'#ffbb75',2);
        c.restore();
      }
      for(const x of [404,577]){
        box(x-5,243,10,104,ink);box(x-8,249,16,4,ink);box(x-8,280,16,4,ink);
        oval(x,238,6,8,ink);box(x-1,221,2,15,ink);
      }
    }
  }
  for(let i=0;i<94;i++) {
    const x=rng()*1200,y=360+rng()*44;
    glow(x,y,11,'#ffac4455');oval(x,y,2,1.8,'#ffcd7d');
  }
  box(0,423,1200,637,grad(423,637,'#40354c','#493849','#352b41','#171c35'));
  for(let h=424,i=0;h<1060;i++){
    const d=23+i*3;
    box(0,h,1200,1.8,'#190f2766');box(0,h+2,1200,.9,'#c39aa82b');
    for(let j=-10;j<=10;j++){
      const x=600+(j+(i%2)*.5)*(81+i*4);
      path([[x,h],[x+(x-600)*.03,h+d]],'#1e102448',1);
      for(let k=0;k<6;k++)box(x+rng()*50,h+4+rng()*(d-5),rng()*30,.6,'#ffdcc210');
    }
    h+=d;
  }
  box(0,391,1200,58,grad(391,58,'#503c53','#211e35'));
  for(let i=0;i<45;i++)box(i*27,395,1,54,'#150f223d');
  box(0,390,1200,7,'#835052');box(0,387,1200,3,'#ffc581');
  for(let i=0;i<1200;i+=68){
    box(i,344,5,45,'#1f1b33');box(i,344,1,45,'#d38a6b');
    box(i-2,341,9,7,'#211c2e');
  }
  box(0,341,1200,5,'#322439');
  for(let i=0;i<1200;i+=105){
    box(i,408,19,7,'#ffcc84',3);glow(i+9,416,57,'#ec93535e');
  }
  // Glowing hand-lettered sign on the parapet.
  box(492,362,216,75,'#101b2b',14);
  box(496,366,208,67,'#4e3747',11);box(498,368,204,63,'#192134',10);
  c.shadowColor='#ff9961';c.shadowBlur=17;
  label('The Usual',600,398,'italic bold 39px Georgia, serif','#ffc583');
  label('The Usual',600,398,'italic bold 39px Georgia, serif','#ffe8ba');
  c.shadowBlur=0;
  for(let x of [188,1012]){
    c.save();c.translate(x,557);c.rotate(x<500?-.20:.2);
    box(-67,-59,134,133,'#271b30',22);box(-67,-84,134,131,'#ad664f',22);
    box(-53,-73,106,91,'#d8946b',15);box(-48,-81,96,33,'#d07f5e',12);
    box(-30,-65,52,48,'#264c56',9);c.restore();
  }
  for(const [x,y,s] of [[300,469,.94],[885,469,.8],[958,810,1.32],[202,790,1.26],[110,908,1.4],[1078,912,1.5]])bush(x,y,s);
  for(const x of [386,814,64,1136]){
    oval(x,468,39,11,'#1c132ad9');box(x-17,411,34,51,'#271e33',4);
    box(x-13,415,26,40,grad(415,40,'#fe9751','#ffda85'),3);
    box(x-21,404,42,8,'#22192d',3);box(x-2,413,4,45,'#944535');
    glow(x,444,82,'#ff95575e');
  }
  for(let i=0;i<2;i++){
    const pts=[];
    for(let x=0;x<=1200;x+=4){
      const y=69+Math.sin((x+(i?195:10))*.008)*(i?78:57)+i*4;
      pts.push([x,y]);
    }
    path(pts,'#18162d',3);
    for(let j=4;j<pts.length;j+=14){
      const [x,y]=pts[j];box(x-3,y-1,6,12,'#342837');lamp(x,y+14,4.6);
    }
  }
  // Woven rug.
  oval(600,667,283,152,'#1c12278c');
  for(const [w,h,col] of [[273,143,'#77414a'],[262,137,'#cb825e'],[259,134,'#723447'],[237,123,'#b16a58'],[234,120,'#602f42']])oval(600,659,w,h,col);
  for(let i=0;i<61;i++){
    const a=tau*i/61,x=600+247*Math.cos(a),y=659+128*Math.sin(a);
    path([[x-6,y],[x,y-4],[x+6,y],[x,y+4]],'#dd9965');
  }
}
function table(){
  oval(600,664,182,81,'#120e20a8');
  for(const x of [496,687])box(x,628,17,73,'#281929',5);
  oval(600,623,178,93,'#27182b');
  for(const [w,h,col] of [[178,93,'#844238'],[176,91,'#c78655'],[165,84,'#653435'],[159,80,'#102937'],[156,78,grad(512,170,'#185550','#1a6960','#134148')],[136,66,'#dbb46c'],[134,65,'#19534e']])oval(600,604,w,h,col);
  c.save();c.translate(600,600);c.scale(1,.68);
  label('♠',0,3,'bold 68px serif','#ffe19940');
  for(let i=0;i<3;i++){
    c.save();c.translate(-67+i*13,-7);c.rotate(-.18+i*.19);
    box(-13,-21,26,42,'#fff4d5',3);box(-10,-18,20,36,i===2?'#cc5648':'#243250',2);
    label('✦',0,1,'bold 15px sans-serif','#ffffd6');c.restore();
  }
  c.restore();
  for(const x of [684,706]){
    oval(x,612,12,6,'#0d3135');box(x-8,592,16,18,'#ede3ba',3);
    oval(x,592,8,4,'#ffdfae');oval(x,592,6,3,'#7f4032');
  }
}
function person(p,t,self){
  const color=palettes[p.look],skin=['#e9a278','#d68d64','#ac644f','#e1a375','#b97753','#ffd1a0'][p.look];
  const long=p.look===1||p.look===5, cap=p.look===4||p.look===0;
  const swing=p.walking?Math.sin(t*.016)*11:0;
  const wave=t<p.waving, bob=Math.abs(swing)*.34+Math.sin(t*.003+p.look)*1.4;
  c.save();c.translate(p.x,p.y);
  const scale=.88+(p.y-455)*.00057;
  c.scale(scale,scale);
  oval(0,0,35,10,'#130e22a3');
  if(self){
    c.strokeStyle='#ffdc9e';c.lineWidth=2.2;
    c.beginPath();c.ellipse(0,-1,36+Math.sin(t/300),11,0,0,tau);c.stroke();
  }
  c.save();c.scale(p.facing||1,1);
  for(const side of [-1,1]){
    const x=side*(10+swing*.7),y=-6-Math.max(0,swing*side);
    c.lineCap='round';
    path([[side*9,-37-bob],[x,y]],'#151a33',15);
    box(x-6,y-5,17,9,'#fff0cf',4);box(x-6,y,18,4,'#e4bb99',2);
  }
  c.translate(0,-bob);
  if(long)box(-25,-104,48,68,'#25192c',17);
  box(-19,-71,38,42,grad(-71,44,color,'#342942'),9);
  box(-6,-67,12,32,'#fff0db',3);
  box(-19,-70,12,28,color,4);box(7,-70,12,28,color,4);
  path([[-6,-64],[-3,-52]],'#f9d795',1);path([[7,-64],[4,-52]],'#f9d795',1);
  for(const side of [-1,1]){
    c.save();c.translate(side*17,-62);
    c.rotate(side===1&&wave?-2.48+Math.sin(t/85)*.36:-side*.21+swing*.053*side);
    box(-6,-6,13,31,color,6);box(-6,17,13,7,'#28203c4b',3);
    box(-5,23,11,11,skin,5);c.restore();
  }
  c.translate(1,Math.sin(t*.003)*1.1);
  box(-22,-110,44,44,'#20172c',14);
  box(-23,-89,46,13,skin,6);
  box(-18,-102,37,39,skin,13);
  box(-10,-69,22,4,'#80423242',2);
  box(-21,-106,42,16,'#221829',7);box(-20,-93,7,12,'#221829',2);
  if(cap){
    box(-23,-113,45,18,'#161f36',10);box(-20,-101,51,7,'#202943',3);
    box(-6,-110,10,6,color,2);
  }else if(long){
    c.save();c.rotate(.15);box(-34,-106,18,46,'#301d30',10);c.restore();
    box(13,-102,10,33,'#2d1f2a',6);
  }else{
    for(let j=0;j<5;j++)oval(-15+j*8,-106+Math.sin(j*3)*3,8,8,'#221829');
  }
  const blink=(t+731*p.look)%3600<105;
  for(const x of [-7,10]){
    box(x-2,-84,4,blink?1:6,'#26182b',2);
    if(!blink)box(x,-83,1.3,1.4,'#fff6d8');
    box(x-4,-89,8,2,'#4c2d30',1);
    if(p.look===2||p.look===5){
      c.strokeStyle='#231a2f';c.lineWidth=2;c.strokeRect(x-6,-86,12,10);
      box(-1,-83,5,2,'#231a2f');
    }
  }
  path([[-3,-73],[2,-71],[6,-73]],'#70353a',1.7);
  c.restore();
  const tag=self?'YOU':p.name;
  const w=Math.max(47,Math.min(161,tag.length*8+20));
  box(-w/2,-147,w,24,self?'#ffcf87':'#171627e8',12);
  label(tag,0,-134,'bold 13px sans-serif',self?'#382133':'#fff3e2');
  if(p.bubble&&t<p.until){
    const words=Array.from(p.bubble), s=words.slice(0,21).join('')+(words.length>21?'…':'');
    const width=Math.min(222,Math.max(59,s.length*9+20));
    box(-width/2,-187,width,33,'#fff4df',13);
    label(s,0,-170,'bold 14px sans-serif','#302032');
  }
  c.restore();
}
export function createScene(canvas) {
  const ctx=canvas.getContext('2d',{alpha:false});
  const backdrop=document.createElement('canvas');
  let w,h,sx,sy,left=0,top=0;
  function resize(quality){
    w=canvas.clientWidth;h=canvas.clientHeight;
    const ratio=Math.min(devicePixelRatio||1,quality==='eco'?1:2);
    canvas.width=w*ratio;canvas.height=h*ratio;
    ctx.setTransform(ratio,0,0,ratio,0,0);
    sy=h/1060;sx=Math.max(w/1200,Math.min(h/1060,w/574));
    if(w/h<.54)sy=sx*1.09;
    top=1060*sy-h;
    const d=quality==='eco'?1:1.65;
    backdrop.width=1200*d;backdrop.height=1060*d;
    c=backdrop.getContext('2d');c.scale(d,d);skyline();
  }
  function render(people,me,t,motion){
    c=ctx;
    left=clamp(me.x*sx-w/2,0,1200*sx-w);
    const offset=clamp(me.y*sy-h*.68,Math.min(0,top),Math.max(0,top));
    topNow=offset;
    c.save();c.translate(-left,-offset);c.scale(sx,sy);
    c.drawImage(backdrop,0,0,1200,1060);
    if(motion)for(let i=0;i<17;i++){
      const x=100+(i*171+t*.009)%1000,y=300+Math.cos(i*2+t*.0009)*66+i*23;
      oval(x,y,1.5,1.5,'#ffde9eaa');
    }
    if(motion)for(let i=0;i<4;i++){
      const x=(t*.013+i*21)%1300-20,y=235+Math.cos(t*.003+i)*4+i*2;
      path([[x-6,y-3],[x,y],[x+6,y-3]],'#3c2646',1.6);
    }
    for(const p of people)if(p.y<609)person(p,t,p===me);
    table();
    for(const p of people)if(p.y>=609)person(p,t,p===me);
    c.restore();
  }
  let topNow=0;
  return {resize,render,point:(x,y)=>({x:(x+left)/sx,y:(y+topNow)/sy})};
}

export function paintFace(canvas,look) {
  c=canvas.getContext('2d');
  c.save();c.translate(50,200);c.scale(1.72,1.72);
  person({x:0,y:0,look,name:'',waving:0},200,false);
  c.restore();
}
