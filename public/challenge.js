// New courses use one shared UTC date seed. Scores are personal and unranked.
export function dayKey(){return new Date().toISOString().slice(0,10);}
export function rng(text){
  let n=31;for(const c of text)n=Math.imul(n,31)+c.charCodeAt(0)|0;
  return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
}
export function record(t){
  try{return JSON.parse(localStorage.getItem('theusual-skill-'+t.id))||{};}catch{return {};}
}
export const rank=n=>n>=8?'Expert':n>=4?'Adept':n?'Rookie':'Unplayed';
export function progress(t,score,day){
  const a=record(t);
  const next={best:Math.max(a.best||0,score),day,today:Math.max(a.day===day?a.today||0:0,score),sessions:(a.sessions||0)+1,xp:(a.xp||0)+1+(score>=60?1:0)};
  try{localStorage.setItem('theusual-skill-'+t.id,JSON.stringify(next));return next;}catch{return null;}
}
// All edges must be drawn once. Every supplied graph is a continuous Euler trail.
export const charts=[
  [[0,1,2,3,4,0,5,2],[0,4,3,2,1,0,5,2]],
  [[0,1,5,2,3,5,4,0,2],[0,4,5,3,2,5,1,0,2]],
  [[3,4,0,5,1,2,5,3,1,0,2],[3,5,2,1,5,0,4,3,1,0,2]]
];
export function links(trail){
  return trail.slice(1).map((v,i)=>[trail[i],v].sort().join('-'));
}
export function connect(track,index,edges){
  if(!track.length)return [index];
  const edge=links([track.at(-1),index])[0];
  return edges.includes(edge)&&!links(track).includes(edge)?[...track,index]:null;
}
export function skills(t,{el,show,p,button,row,sheet,tone,tell},back){
  const bay=t.id==='tide',ski=t.id==='frost',day=dayKey(),random=rng(day+t.id);
  const board=el('canvas','','trailGame'),w=340,h=348;
  board.width=w*2;board.height=h*2;
  const c=board.getContext('2d');c.scale(2,2);
  const tint=t.color,stat=el('b'),note=p(''),foot=el('div','','twins');
  const old=record(t);
  const help=bay?'Drag from the stone towards the rings. Follow the preview, allow for wind, then release. Five throws.':ski?'Drag left or right to steer through 15 flag gates. Follow the opening between the flags.':'Join the stars using every line once. Tap or trace. A star may be used again. Start on an odd number of paths.';
  show(t.game,'skill',stat,board,note,foot);
  board.setAttribute('aria-label',help);
  const rect=(x,y,a,b,col)=>{c.fillStyle=col;c.fillRect(x,y,a,b);};
  const dot=(x,y,r,col)=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=col;c.fill();};
  const line=(x,y,u,v,col,size=2)=>{c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.lineWidth=size;c.strokeStyle=col;c.stroke();};
  const text=(v,x,y,s=16,col='white')=>{c.fillStyle=col;c.font='bold '+s+'px system-ui';c.textAlign='center';c.fillText(v,x,y);};
  const pos=e=>{const b=board.getBoundingClientRect();return [(e.clientX-b.left)*w/b.width,(e.clientY-b.top)*h/b.height];};
  let ended=false,id=0,timer=0,running=false,paused=false,score=0,stamp=0;
  function clean(){ended=true;cancelAnimationFrame(id);clearTimeout(timer);sheet.removeEventListener('close',clean);sheet.removeEventListener('replace',clean);document.removeEventListener('visibilitychange',blur);}
  sheet.addEventListener('close',clean);sheet.addEventListener('replace',clean);
  function finish(total){
    if(ended)return;
    clean();tone(990,160,true);
    const saved=progress(t,total,day);
    const details=saved?rank(saved.xp)+'   ·   '+t.skill+'   /   '+saved.xp+' XP   ·   Personal best '+saved.best:'Device storage full. Score not saved.';
    show(t.game,'result',el('small','DAILY COURSE   /   '+day),el('h2',total+' / 100'),p(details),p('Open Trips → Passport to equip your light trail.'),button('Play again',()=>skills(t,{el,show,p,button,row,sheet,tone,tell},back),'gold'),button('Back to '+t.title,back));
  }
  const start=button('Start challenge',()=>{running=true;note.textContent=help;foot.replaceChildren();if(ski){stamp=performance.now();id=requestAnimationFrame(run);foot.append(pause);}else if(!bay)chart();},'gold');
  foot.append(start,button('Trip map',back));note.textContent=help;
  stat.textContent=t.skill+' · '+rank(old.xp)+'   /   Today '+(day===old.day?old.today:0);
  // Stone skipping. The release vector sets both heading and throw distance.
  let count=0,wind=0,tx,ty,aim=null,flight=false;
  function target(){tx=65+random()*210;ty=57+random()*115;wind=Math.round(random()*54-27);}
  const land=(x,y)=>[Math.min(329,Math.max(11,x+wind)),Math.max(24,Math.min(260,y))];
  function ocean(q=0){
    rect(0,0,w,h,'#135673');
    for(let i=0;i<70;i++)rect((i*53)%340,(i*73)%344,16+i%11,2,'#62dbe644');
    [45,32,19,8].forEach((r,i)=>dot(tx,ty,r,['#75dbce','#144662','#ffdc84','#e26150'][i]));
    text('WIND  '+(wind>0?'→ ':wind<0?'← ':'· ')+Math.abs(wind),170,27,13);
    dot(170,310,27,'#073552');dot(170,310,14,'#eae3d2');
    if(!aim)return;
    const [u,v]=land(...aim);
    if(!flight){
      line(170,310,...aim,'#ffffff5a');
      for(let j=1;j<=8;j++)dot(170+(aim[0]-170)*j/8,310+(aim[1]-310)*j/8,2.4,'#fff');
    }else{
      const x=170+(u-170)*q,y=310+(v-310)*q;
      for(let k=1;k<=4&&k<=q*4;k++){const a=k/4;dot(170+(u-170)*a,310+(v-310)*a,7+12*(q-a),'#9dfffa9a');}
      dot(x,y,6,'#0622356b');dot(x,y-23*Math.abs(Math.sin(q*4*Math.PI)),7,'white');
    }
  }
  function toss(){
    if(!aim||flight||ended)return;
    flight=true;const start=performance.now();
    const frame=now=>{
      if(ended)return;
      const q=Math.min(1,(now-start)/730);ocean(q);
      if(q<1){id=requestAnimationFrame(frame);return;}
      const [x,y]=land(...aim),d=Math.hypot(x-tx,y-ty),points=d<=8?20:d<=19?16:d<=32?11:d<=45?6:0;
      score+=points;count++;tone(points?810:180,95,true);text('+'+points,x,y-18,19);
      stat.textContent=count+' / 5 throws   ·   '+score+' points';
      timer=setTimeout(()=>{if(count===5)return finish(score);flight=false;aim=null;target();ocean();},550);
    };id=requestAnimationFrame(frame);
  }
  // Slalom uses elapsed play time and normalized controls instead of frame count.
  let rider=170,steer=170,dist=0,passed=0,hits=0;
  const gates=[];let cx=170;
  for(let k=0;k<15;k++){cx=Math.max(62,Math.min(278,cx+(random()-.5)*215));gates.push(cx);}
  function slope(){
    rect(0,0,w,h,'#c5e4fe');
    for(let k=0;k<9;k++){
      const y=(k*49+dist)%434-44;
      line(0,y,340,y-20,'#aec9ef',1.4);
      for(const x of [18,322]){dot(x,y,11,'#4c8c96');dot(x-3,y-4,8,'#fff');}
    }
    for(let i=0;i<15;i++){
      const y=dist-i*154-18;if(y<0||y>360)continue;
      rect(gates[i]-44,y-2,88,5,'#57bbb5');
      for(const a of [-44,44]){
        const x=gates[i]+a;rect(x-2,y-22,4,24,'#363456');rect(x,y-22,14,10,'#e04055');
      }
    }
    for(const a of [-7,7])line(rider+a,248,rider+a,287,'#0e3957',5);
    dot(rider,269,13,'#ff6346');dot(rider,261,9,'#332850');
  }
  function run(now){
    if(ended||paused)return;
    const dt=Math.max(0,Math.min(.08,(now-stamp)/1000));stamp=now;dist+=dt*(131+passed*6);
    rider+=Math.max(-420*dt,Math.min(420*dt,steer-rider));
    if(dist>=287+passed*154){
      if(Math.abs(gates[passed]-rider)<=44){hits++;tone(660+hits*16,55);}else tone(166,80,true);
      passed++;if(passed===15)return finish(Math.round(hits*100/15));
    }
    slope();stat.textContent='Flags '+passed+' / 15   ·   '+hits+' clean';id=requestAnimationFrame(run);
  }
  function blur(){if(document.hidden&&ski&&running&&!paused)pause.click();}
  const pause=button('Pause',()=>{paused=!paused;pause.textContent=paused?'Resume':'Pause';cancelAnimationFrame(id);if(!paused){stamp=performance.now();id=requestAnimationFrame(run);}});
  document.addEventListener('visibilitychange',blur);
  // A three-page constellation book. Undo is free, hints cost four points.
  const stars=Array.from({length:5},(_,i)=>[170+125*Math.sin(i*Math.PI*.4),178-125*Math.cos(i*Math.PI*.4)]).concat([[170,179]]);
  const pages=charts.map(opts=>opts[random()<.5?0:1]);let page=0,path=[],hint=-1,hints=0,locked=false;
  const specks=Array.from({length:110},()=>[random()*340,random()*348,random()+.15]);
  function cosmos(){
    rect(0,0,w,h,'#202043');specks.forEach(([x,y,r])=>dot(x,y,r,'#ffd89899'));
    const used=links(path);
    for(const edge of links(pages[page])){
      const [a,b]=edge.split('-'),done=used.includes(edge);
      line(...stars[a],...stars[b],done?'#ffcf73':'#77769b',done?5:3);
    }
    stars.forEach(([x,y],i)=>{const focus=hint===i||path.at(-1)===i;
      dot(x,y,focus?22:17,focus?'#e18d589a':'#958ae855');dot(x,y,9,focus?'#ffe07e':'#fbf6ff');});
    if(running)stat.textContent='Sky '+(page+1)+' / 3    ·    '+used.length+' / '+(pages[page].length-1)+' lines';
  }
  function chart(){
    cosmos();
    foot.replaceChildren(button('Undo',()=>{if(!locked){hint=-1;path.pop();cosmos();}}),button('Hint  −4',()=>{
      if(locked)return;
      const answer=pages[page];path=path.every((v,i)=>answer[i]===v)?path:[];
      hint=answer[path.length];hints++;cosmos();
    }));
  }
  function trace(x,y){
    if(locked)return;
    const n=stars.findIndex(([a,b])=>Math.hypot(a-x,b-y)<23);
    if(n<0||n===path.at(-1))return;
    const next=connect(path,n,links(pages[page]));
    if(!next){tell('Follow an unused line. Undo to go back.');return;}
    hint=-1;path=next;tone(340+n*91,82);cosmos();
    if(path.length===pages[page].length){
      locked=true;timer=setTimeout(()=>{if(page===2)return finish(Math.max(0,100-4*hints));page++;path=[];locked=false;chart();},565);
    }
  }
  let pointer=null;
  const move=e=>{
    if(!running||ended||paused||flight||pointer!==e.pointerId)return;
    const [x,y]=pos(e);
    if(bay){aim=[x,y];ocean();}else if(ski)steer=Math.min(303,Math.max(37,x));else trace(x,y);
  };
  board.onpointerdown=e=>{
    if(!running||ended||flight||pointer!==null)return;
    pointer=e.pointerId;board.setPointerCapture(pointer);move(e);
  };
  board.onpointermove=move;
  board.onpointerup=e=>{if(pointer!==e.pointerId)return;move(e);pointer=null;if(bay)toss();};
  board.onpointercancel=()=>{pointer=null;if(bay&&!flight){aim=null;ocean();}};
  if(bay){target();ocean();}else if(ski)slope();else cosmos();
}
