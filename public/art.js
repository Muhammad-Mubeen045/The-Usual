import {palettes} from './space.js';

// Small card-table portraits. The rooftop itself is rendered in roof3d.js.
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
function person(p,t,self){
  const color=palettes[p.look],skin=['#e9a278','#d68d64','#ac644f','#e1a375','#b97753','#ffd1a0'][p.look];
  const long=p.look%3===2, cap=p.look%3===1;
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
export function paintFace(canvas,look) {
  c=canvas.getContext('2d');
  c.save();c.translate(50,173);c.scale(2.3,2.3);
  person({x:0,y:0,look,name:'',waving:0},200,false);
  c.restore();
}
