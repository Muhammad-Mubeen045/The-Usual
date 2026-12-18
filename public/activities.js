import {clamp} from './space.js';

export function activities({button,show,el,row,p,tone,earn}){
  function start(title,instructions){
    const canvas=el('canvas','','activity'),score=el('b'),controls=el('div','','twins');
    canvas.width=720;canvas.height=864;
    const c=canvas.getContext('2d');c.scale(2,2);
    const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
    const dot=(x,y,r,col)=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=col;c.fill();};
    const line=(pts,col,width=2)=>{c.beginPath();c.moveTo(...pts[0]);for(const q of pts.slice(1))c.lineTo(...q);c.lineWidth=width;c.strokeStyle=col;c.stroke();};
    const text=(txt,x,y,col='#fff1cf',size=16)=>{c.font='bold '+size+'px sans-serif';c.textAlign='center';c.fillStyle=col;c.fillText(txt,x,y);};
    function point(e){const r=canvas.getBoundingClientRect();return [(e.clientX-r.left)*360/r.width,(e.clientY-r.top)*432/r.height];}
    let prev=performance.now();
    function animate(draw){
      function frame(t){
        if(!canvas.closest('dialog[open]'))return;
        const dt=clamp((t-prev)/1000,0,.045);prev=t;draw(t/1000,dt);requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    }
    show(title,'activity',score,canvas,controls,p(instructions));
    return {canvas,c,score,controls,rect,line,dot,text,point,animate};
  }
  function sport(kind){
    const hoops=kind==='Hoops',cricket=kind==='Cricket',fish=kind==='Fishing',bad=kind==='Badminton';
    const ui=start(kind,fish?'Hold to reel. Release when the needle approaches the red zone. Keep tension in green until the bar fills.':
      cricket?'Tap as the delivery reaches the gold line. A perfect hit scores six. Six balls per over.':
      bad?'Tap as the shuttle passes through the ring. The rally gets faster with every return.':
      hoops?'Swipe up from the ball. Aim at the moving hoop and release near the gold line.':'Swipe from the ball into the goal. Aim past the moving keeper.');
    const {canvas,c,score,controls,rect,line,dot,text,point,animate}=ui;
    let total=0,tries=0,done=false,aim=null,fly=null,timer=0,held=false,gain=0,tension=.28,speed=1,comment='',flash=0;
    const target=t=>180+Math.sin(t*1.65)*84;
    function finish(label){
      done=true;score.textContent=label;if(total)earn(kind,total);
      controls.append(button('Play again',()=>sport(kind),'gold'),button('Other sports',sports));
    }
    function hit(points){
      total+=points;tries++;tone(points?800:215,130,true);timer=-.45;flash=.62;
      comment=points?'+'+points:'Miss';
      if(bad&&!points)finish('Rally · '+total+' returns');
      else if(!bad&&tries===(cricket?6:5))finish(kind+' · '+total+' points');
    }
    canvas.onpointerdown=e=>{
      if(done||fly||timer<0)return;
      canvas.setPointerCapture(e.pointerId);
      if(fish){held=true;return;}
      if(cricket||bad){
        const diff=Math.abs(timer*speed-1);
        hit(bad?Number(diff<.14):diff<.05?6:diff<.11?4:diff<.19?1:0);
        speed=bad?Math.min(2.8,speed+.135):.83+Math.random()*.58;return;
      }
      const [x,y]=point(e);
      if(Math.hypot(x-180,y-365)<65)aim=[x,y];
    };
    canvas.onpointermove=e=>{if(aim)aim=point(e);};
    canvas.onpointercancel=()=>{held=false;aim=null;};
    canvas.onlostpointercapture=()=>{held=false;};
    canvas.onpointerup=e=>{
      held=false;if(!aim)return;const [x,y]=point(e);aim=null;
      if(y<295)fly={x,y,age:0};
    };
    animate((t,dt)=>{
      if(done){rect(0,0,360,432,'#191c32');text(score.textContent,180,202,'#ffd381',19);text('Round complete',180,237);return;}
      timer+=dt;flash-=dt;
      const gradient=c.createLinearGradient(0,0,0,432);gradient.addColorStop(0,fish?'#19436a':hoops?'#662e42':'#164242');gradient.addColorStop(1,fish?'#2b8291':hoops?'#cb7451':'#3a8659');rect(0,0,360,432,gradient);
      if(fish){
        tension=clamp(tension+(held?.52:-.46)*dt+.135*Math.sin(t*5)*dt,0,1);
        if(tension>=.32&&tension<=.72)gain+=dt*.23;else gain=Math.max(0,gain-dt*.08);
        const x=180+Math.sin(t*2)*96,y=316-gain*180+Math.sin(t*4)*11;
        for(let i=0;i<26;i++){const u=23+(i*37)%291,v=95+(i*49)%275;line([[u,v],[u+14+Math.sin(t+i)*8,v]],'#b7e9f342');}
        line([[180,78],[x,y]],'#fff4ce');
        c.beginPath();c.ellipse(x,y,30,15,0,0,7);c.fillStyle='#ffd473';c.fill();
        line([[x+24,y],[x+38,y-9],[x+38,y+9],[x+24,y]],'#ff9264',4);dot(x-16,y-3,3,'#222237');
        rect(26,34,308,15,'#cc5557');rect(125,34,123,15,'#62dc98');rect(26+308*tension,28,5,27,'white');
        rect(28,390,304,8,'#18233e');rect(28,390,gain*304,8,'#ffd27c');
        score.textContent='Line tension · '+Math.round(tension*100)+'%';text(held?'Reeling…':'Hold to reel',180,373);
        if(tension>=1){finish('Line snapped');}else if(gain>=1){total=1;finish('Catch · '+(1.4+Math.random()*5).toFixed(1)+' kg');}
        return;
      }
      score.textContent=(bad?'Rally ':cricket?'Runs ':'Score ')+total+(bad?'':' · '+tries+'/'+(cricket?6:5));
      for(let i=0;i<7;i++)rect(0,16+i*66,360,32,'#f4d4960a');
      if(cricket||bad){
        const y=55+Math.max(0,timer*speed)*265;
        if(cricket){
          rect(91,32,178,374,'#c59b69');rect(103,48,154,336,'#cfac78');
          for(let i=-1;i<=1;i++)rect(176+i*14,355,7,49,'#ffe6b8');
        }else{
          for(let i=0;i<10;i++)rect(10,132+5*i,340,1,'#ddeaf380');
          rect(10,126,340,5,'white');dot(180,320,33,'#ffdb74');dot(180,320,28,'#2c705f');
        }
        rect(70,317,220,6,'#ffdb6a');dot(180,y,9+Math.max(0,timer)*6,bad?'#fffceb':'#a81f33');
        if(tries===0)text('Tap on the gold line',180,22);
        if(timer*speed>1.24)hit(0);
      }else{
        const x=target(t);
        if(hoops){
          line([[0,101],[360,101]],'#ffc575',2);rect(x-45,44,90,51,'#fff2cc');rect(x-25,64,50,25,'#893e43');
          for(let i=-2;i<=2;i++)line([[x+i*13,101],[x+i*8,135]],'#e5ddcb',2);
          rect(x-32,97,64,7,'#ed482d');
        }else{
          line([[40,167],[40,42],[320,42],[320,167],[40,167]],'white',5);
          for(let i=1;i<14;i++)rect(40+i*20,43,1,124,'#ffffff64');
          for(let i=1;i<6;i++)rect(42,43+i*20,276,1,'#ffffff64');
          dot(x,93,15,'#ffca89');rect(x-15,108,30,49,'#f0a230');rect(x-42,114,84,10,'#ffb440');
        }
        if(aim)line([[180,365],aim],'#ffdfa1',3);
        let u=180,v=365,r=24;
        if(fly){
          const a=Math.min(1,(fly.age+=dt)/.47);
          u+=(fly.x-u)*a;v+=(fly.y-v)*a-(hoops?93:34)*Math.sin(a*Math.PI);r-=a*14;
          if(a>=1){
            const good=hoops?Math.abs(u-x)<34&&Math.abs(v-101)<33:u>42&&u<318&&v>40&&v<165&&Math.abs(u-x)>42;
            fly=null;hit(good?(hoops?2:1):0);
          }
        }
        dot(u,v,r,hoops?'#ff9b41':'#fff9eb');dot(u,v,r*.34,hoops?'#c35428':'#22213b');
      }
      if(flash>0)text(comment,180,220,'#fff0af',34);
    });
  }
  function pool(){
    const {canvas,score,controls,rect,line,dot,point,animate}=start('Pocket pool','Drag from the white ball towards your target. Longer drags hit harder. Sink all six balls in twelve shots. A scratch costs one extra shot.');
    const balls=[[180,337],[180,146],[169,127],[191,127],[158,108],[180,108],[202,108]].map(([x,y],i)=>({x,y,i,vx:0,vy:0}));
    const holes=[26,216,406].flatMap(y=>[27,333].map(x=>({x,y})));
    let aim,moving=false,shots=0,total=0,over=false;
    const cue=balls[0];
    canvas.onpointerdown=e=>{const [x,y]=point(e);if(!moving&&!over&&Math.hypot(x-cue.x,y-cue.y)<48){canvas.setPointerCapture(e.pointerId);aim=[x,y];}};
    canvas.onpointermove=e=>{if(aim)aim=point(e);};
    canvas.onpointercancel=()=>aim=null;
    canvas.onpointerup=e=>{
      if(!aim)return;aim=null;
      const [x,y]=point(e),dx=x-cue.x,dy=y-cue.y,d=Math.hypot(dx,dy);
      if(d<8)return;const speed=Math.min(690,d*3.3);cue.vx=dx/d*speed;cue.vy=dy/d*speed;shots++;moving=true;
    };
    function step(dt){
      for(const b of balls)if(!b.gone){
        b.x+=b.vx*dt;b.y+=b.vy*dt;
        const decay=Math.exp(-1.24*dt);b.vx*=decay;b.vy*=decay;
        if(Math.hypot(b.vx,b.vy)<6)b.vx=b.vy=0;
        if(holes.some(v=>Math.hypot(b.x-v.x,b.y-v.y)<18)){
          b.gone=true;if(b.i)total++;else shots++;tone(780,120);continue;
        }
        if(b.x<35||b.x>325){b.x=clamp(b.x,35,325);b.vx*=-.9;}
        if(b.y<35||b.y>397){b.y=clamp(b.y,35,397);b.vy*=-.9;}
        for(const a of balls)if(a.i>b.i&&!a.gone){
          const dx=a.x-b.x,dy=a.y-b.y,d=Math.hypot(dx,dy)||.01;
          if(d>=20)continue;
          const nx=dx/d,ny=dy/d,rel=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;
          const offset=(20-d)*.5;
          b.x-=offset*nx;b.y-=offset*ny;a.x+=offset*nx;a.y+=offset*ny;
          if(rel>0){b.vx-=rel*nx;b.vy-=rel*ny;a.vx+=rel*nx;a.vy+=rel*ny;}
        }
      }
    }
    animate((t,dt)=>{
      if(moving){
        for(let k=0;k<6;k++)step(dt/6);
        moving=balls.some(b=>!b.gone&&(b.vx||b.vy));
        if(!moving&&cue.gone){
          for(let x=180;x<330;x+=22)if(!balls.some(b=>!b.gone&&Math.hypot(x-b.x,337-b.y)<21)){Object.assign(cue,{x,y:337,gone:false,vx:0,vy:0});break;}
        }
        if(!moving&&(shots>=12||total===6)){
          over=true;if(total)earn('Pool',total);
          controls.append(button('Rack again',pool,'gold'));
        }
      }
      score.textContent=(over?'Finished · ':'')+total+' sunk · '+shots+' shots';
      rect(0,0,360,432,'#713928');rect(12,12,336,408,'#104839');rect(25,25,310,382,'#237660');
      for(const v of holes)dot(v.x,v.y,16,'#12192a');
      for(const b of balls)if(!b.gone){
        dot(b.x,b.y+3,11,'#153a3588');dot(b.x,b.y,10,['#fff6de','#d85838','#ffd552','#bd728e','#407dd9','#362c45','#79d6bd'][b.i]);dot(b.x-3,b.y-3,3,'#fff8');
      }
      if(aim)line([[cue.x,cue.y],aim],'#ffebae');
    });
  }
  function sports(){show('Sports ground','sports',...['Cricket','Penalty kicks','Hoops','Badminton','Fishing'].map(name=>button(name,()=>sport(name))),button('Pocket pool',pool));}
  return {sports,pool,sport};
}
