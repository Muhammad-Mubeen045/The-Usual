import * as T from './three.js';
const tau=Math.PI*2;
export function riverArt(t,{add,box,shine,cyl,ball,bake,texture}){
  const root=new T.Group();root.position.z=t.z;
  let seed=48;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const colors=['#ff8578','#ffbe62','#83e7ff','#c7a0ff','#71f7cf','#ff87b8','#ffda93','#ca94ff','#50efff'];
  const ink='#241f44',gold='#ffcc80',bright=(x,y,z,size,c)=>add('ball',x,y,z,size,size,size,c,0,0,0,true);
  const sky=texture(2048,1024,(c,w,h)=>{
    const g=c.createLinearGradient(0,142,0,532);
    ['#100e32','#262460','#633d8e','#e88e96'].forEach((col,i)=>g.addColorStop([0,.56,.86,1][i],col));
    c.fillStyle=g;c.fillRect(0,0,w,h);
    for(let i=0;i<2100;i++){c.fillStyle=i%7?'#ffffff80':'#ffddb8';c.fillRect(rand()*w,rand()*470,1.8,1.8);}
    for(let i=0;i<4;i++){
      const x=180+i*512,y=423;
      const glow=c.createRadialGradient(x,y,13,x,y,96);
      glow.addColorStop(0,'#ffeacc88');glow.addColorStop(1,'#ff959000');
      c.fillStyle=glow;c.fillRect(x-96,y-96,192,192);c.beginPath();c.arc(x,y,13,0,tau);c.fillStyle='#fff4cc';c.fill();
    }
  });
  box(0,-.6,0,246,1.2,246,'#333250');
  box(0,-1.1,0,600,.6,600,'#196488');
  // Reflections on the water and apartment blocks along both banks.
  for(const sign of [-1,1]){
    for(let i=0;i<230;i++)shine((rand()-.5)*310,-.77,sign*(124+rand()*32),1+rand()*7,.014,.13,i%6?'#569eb7':gold);
    for(let i=-15;i<=15;i++){
      const x=i*11,h=7+rand()*41,z=sign*(158+rand()*14);
      box(x,h/2,z,10,h,12,i%2?'#453165':'#222948');
      for(let j=0;j<12;j++)shine(x+rand()*8-4,h*rand(),z-6.03*sign,1.5,.65,.1,j%2?gold:'#aba2ff');
      const y=9+rand()*28;box(sign*138,y/2,x,14,y,10,ink);
      for(let j=0;j<6;j++)shine(sign*130.9,y*rand(),x,.2,.4,7,j%3?'#d282be':'#74e6ed');
    }
    for(const v of [-1,1]){
      if(v===1){
        box(sign*121,.5,0,.4,1,242,ink);box(0,.5,sign*121,242,1,.4,ink);
      shine(sign*121,1,0,.5,.12,242,colors[2]);shine(0,1,sign*121,242,.12,.5,gold);
      }
      for(let i=0;i<8;i++){
        const x=sign*(6+i*12);
        cyl(x,2.9,v*13-6,.12,5.8,.12,ink);
        for(let j=0;j<9;j++){
          const u=j/9;
          bright(x+sign*12*u,5.8-Math.sin(u*Math.PI)*1.4,v*13-6,.31,j%3?gold:colors[0]);
        }
      }
    }
  }
  for(const v of [-92,-54,13.6,72,98]){
    box(0,.008,v,239,.015,6,'#635076');
    for(const d of [-3,3])shine(0,.029,v+d,238,.012,.08,'#cf86b3');
  }
  for(const v of [-88,-33,0,34,82]){
    box(v,.019,0,6,.02,240,'#55446c');
    for(let j=-30;j<30;j++)for(const k of [-1,1])shine(v+k*2.8,.04,j*4,.085,.008,2.2,'#ffb08a');
  }
  for(const [i,[x,z]] of t.stands.entries()){
    const c=colors[i%6];
    box(x,1.7,z,10,3.4,5.5,ink);box(x,2,z+2.8,8,1.65,.3,'#a85356');
    for(let j=-4;j<=4;j++)box(x+j,3.32,z+3,1,.32,1.4,j%2?c:'#fff3d3',.29);
    for(let j=-3;j<=3;j++)bright(x+j,2.34,z+3,.32,gold);
    for(const sign of [-1,1]){
      cyl(x+sign*5,2,z,.4,4,.4,'#524056');
      for(let j=0;j<3;j++)ball(x+sign*5,4+j*.93,z,3.2-j*.68,2.5,3.2-j*.68,['#265365','#277272','#339288'][j]);
    }
    shine(x,3.6,z,10.4,.14,6,c);
  }
  function signboard(x,y,z,text,c){
    const tex=texture(512,96,(ctx,w,h)=>{
      ctx.fillStyle='#1b1639';ctx.fillRect(0,0,w,h);
      ctx.fillStyle=c;ctx.font='bold 45px sans-serif';ctx.textAlign='center';
      ctx.fillText(text.toUpperCase(),w/2,65,470);
    });
    const mesh=new T.Mesh(new T.PlaneGeometry(4.85,.91),new T.MeshBasicMaterial({map:tex}));
    mesh.position.set(x,y,z);root.add(mesh);
  }
  for(const {x,z:world,index:i,title} of t.sites){
    const z=world-t.z,c=colors[i];
    box(x,.23,z,5.1,.46,2.7,ink);shine(x,.34,z+1.39,5,.095,.11,c);
    for(const d of [-2.38,2.38]){
      cyl(x+d,1.72,z-.85,.18,3.45,.18,ink);
      box(x+d,1.1,z+.5,.66,1.4,.66,'#17132d');
      for(const h of [.8,1.41])add('disc',x+d,h,z+.85,.44,.08,.44,c,Math.PI/2,0,0,true);
    }
    signboard(x,3.38,z-.77,i===6?'Riverlights':title,c);
    shine(x,3.88,z-.77,4.9,.085,.22,c);
    if(i<2||i===7){
      for(let j=-1;j<=1;j++){
        const h=j===0?1.45:.99;
        cyl(x+j*1.18,h/2+.46,z,1.05,h,1.05,c);
        for(let n=0;n<=2;n++)cyl(x+j*1.18,.46+h*n/2,z,1.09,.08,1.09,n===2?'#ffefbd':ink);
      }
    }else if(i===2||i===4||i===5){
      for(let j=0;j<12;j++){
        const h=i===2?.76:.9+Math.sin(j*.43)*.62;
        box(x+(j-5.5)*.31,.5+h/2,z,.29,h,1.4,'#fdf1dd');
        shine(x+(j-5.5)*.31,.55+h,z,.28,.08,1.35,j%3?c:ink);
      }
    }else{
      for(let j=-8;j<=8;j++){
        const h=1+Math.cos(j*.8)*.55;
        for(let k=0;k<h*5;k++)shine(x+j*.23,.56+k*.2,z-.54,.185,.15,.16,k>5?gold:c);
      }
      box(x,1,z+.58,3.25,.72,1.12,'#2a2441');
      for(const d of [-.88,.88]){
        cyl(x+d,1.39,z+.6,.9,.12,.9,'#131427');cyl(x+d,1.46,z+.6,.36,.04,.36,c);
      }
    }
  }
  // The tower, lights and wheel frame the first view from the stage.
  box(8,4,-23,5.4,8,3.7,ink);
  for(let j=0;j<10;j++){
    const y=.4+j*.8;
    shine(8,y,-21.1,4.7,.28,.12,colors[j%5]);
  }
  add('spike',8,10,-23,6,4,5,'#a74d70');
  bright(8,12,-23,.63,gold);
  for(let i=0;i<34;i++){
    const x=i*1.58-26,h=6+rand()*8;
    // Festival floats suspended over the street, leaving the path open below.
    const size=.45+rand()*.75;
    add('ball',x,h,-10-rand()*14,size,size*1.27,size,colors[i%6],0,0,0,true);
  }
  for(let j=0;j<4;j++){
    for(let i=-27;i<=27;i++){
      const x=i*.52,u=(i+27)/54;
      bright(x,6.5+j*1.1-2.3*Math.sin(Math.PI*u),3-j*6,.19,i%4?gold:colors[j]);
    }
  }
  // Welcome stage inlay.
  for(let j=0;j<96;j++){
    const a=tau*j/96;
    box(4.7*Math.cos(a),.065,12+4.7*Math.sin(a),.11,.018,.26,j%3?gold:'#fc907d',0,-a,0,true);
  }
  // Move long reflections independently from the bank geometry.
  const current={value:0};
  const waterMat=new T.ShaderMaterial({
    uniforms:{current},vertexShader:`varying vec2 bank;
      void main(){bank=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 bank;uniform float current;
      void main(){
        float x=bank.x,y=bank.y;
        float a=sin(y*3.+x*.22+current*2.)+sin(y*5.7+sin(x*.6+current)-current);
        float light=pow(max(0.,cos(x*.48+.36*a)),8.);
        vec3 c=mix(vec3(.014,.067,.17),vec3(.1,.3,.48),.48+.22*a);
        c+=light*mix(vec3(.43,.21,.09),vec3(.05,.36,.54),.5+.5*sin(x*.113))*(.71+.28*a);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  });
  const surface=new T.Mesh(new T.PlaneGeometry(415,415),waterMat);
  surface.rotation.x=-Math.PI/2;surface.position.y=-.787;root.add(surface);
  const wheels=[];
  for(const [x,z,r] of [[-9,-30,9],[-74,67,15]]){
    cyl(x,r*.6,z,1.24,r*1.2,1.24,ink);
    bake(root);
    const wheel=new T.Group();root.add(wheel);wheel.position.set(x,r+1.6,z+.25);
    for(let j=0;j<24;j++){
      const a=tau*j/24,u=Math.cos(a)*r,v=Math.sin(a)*r;
      box(u/2,v/2,0,r,.09,.08,'#ffe7ca',0,0,a,true);
      add('round',u,v,0,1.45,1.1,.76,colors[j%6],0,0,a,true);
      for(let k=1;k<5;k++)bright(Math.cos(a+tau*k/120)*r,Math.sin(a+tau*k/120)*r,0,.23,gold);
    }
    // Bake the static environment first, then rotate each wheel as one group.
    wheels.push(wheel);
    bake(wheel);
  }
  function animate(now,motion){
    current.value=motion?now*.001:0;
    for(const wheel of wheels)wheel.rotation.z=motion?now*.0001:0;
  }
  return {root,sky,animate,fog:'#60477e',sun:1.4};
}
