import * as T from './three.js';
import {musician} from './musician.js';
import {kits} from './synth.js';

const pi=Math.PI;
function painted(w,h,paint){
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  paint(canvas.getContext('2d'),w,h);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  return map;
}
function skyline(c,w,h){
  let seed=415;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const g=c.createLinearGradient(0,0,0,h);
  ['#0c102d','#322366','#9c437b','#ff986b','#362966'].forEach((color,i)=>g.addColorStop([0,.4,.58,.73,1][i],color));
  c.fillStyle=g;c.fillRect(0,0,w,h);
  for(let i=0;i<1250;i++){
    const x=w*rand(),y=rand()*h*.61;c.fillStyle=i%5?'#ffdcee61':'#fff6db';c.fillRect(x,y,2,2);
  }
  const x=w*.64,y=h*.49,halo=c.createRadialGradient(x,y,20,x,y,130);
  halo.addColorStop(0,'#ffcf87b7');halo.addColorStop(1,'#fe7b7200');
  c.fillStyle=halo;c.fillRect(x-130,y-130,260,260);
  c.fillStyle='#fff4c4';c.beginPath();c.arc(x,y,27,0,2*pi);c.fill();
  for(let row=0;row<3;row++){
    for(let x=0;x<w;){
      const b=12+rand()*44,top=h*(.58+row*.065+rand()*.155);
      c.fillStyle=['#763967','#472952','#201d40'][row];
      c.fillRect(x,top,b,h-top);
      if(rand()<.5)c.fillRect(x+8,top-14,10,14);
      if(rand()<.24){
        c.fillRect(x+4,top-64,2,64);
        c.fillStyle='#ff6e98';c.fillRect(x+3,top-66,4,4);
      }
      for(let j=top+9;j<h*.857;j+=10)for(let k=x+5;k<x+b-4;k+=8){
        if(rand()<.5)continue;
        c.fillStyle=rand()<.6?'#ffbe81':'#a2bcf7';c.fillRect(k,j,4,3);
      }
      x+=b+rand()*5;
    }
  }
  c.fillStyle='#242142';c.fillRect(0,h*.86,w,h*.14);
  for(let j=0;j<1100;j++){
    c.fillStyle=['#ffa16391','#c582c474','#41dcdb5c'][j%3];c.fillRect(rand()*w,h*(.86+rand()*.14),4+rand()*19,2);
  }
}
function round(){
  const g=new T.BoxGeometry(1,1,1,4,4,4),a=g.attributes.position,n=g.attributes.normal;
  for(let i=0;i<a.count;i++){
    const p=new T.Vector3().fromBufferAttribute(a,i),q=p.clone().clampScalar(-.32,.32);
    p.sub(q).normalize();q.addScaledVector(p,.18);
    a.setXYZ(i,q.x,q.y,q.z);n.setXYZ(i,p.x,p.y,p.z);
  }
  return g;
}
// A self-contained, batched concert scene. The world stops drawing while Jam is open.
export function createConcert(canvas,prefs){
  const context=canvas.getContext('webgl2',{antialias:prefs.quality!=='eco',alpha:false});
  if(!context)return null;
  const renderer=new T.WebGLRenderer({canvas,context,antialias:prefs.quality!=='eco',alpha:false});
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(37,1,.06,100);
  const light=new T.DirectionalLight('#ffdab5',2.27),rim=new T.DirectionalLight('#77e2ff',2.26);
  renderer.shadowMap.enabled=prefs.quality!=='eco';
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  light.castShadow=true;
  const size=prefs.quality==='ultra'?2048:1024;
  light.shadow.mapSize.set(size,size);
  Object.assign(light.shadow.camera,{left:-7,right:7,top:5,bottom:-5,near:.2,far:20});
  light.shadow.camera.updateProjectionMatrix();
  light.shadow.bias=-.00023;light.shadow.normalBias=.015;
  const amber=new T.PointLight('#ff8840',4,8),blue=new T.PointLight('#52cfff',4,8);
  amber.position.set(-2.45,2.4,1.8);blue.position.set(2.45,2.4,1.8);
  if(renderer.shadowMap.enabled)scene.add(amber,blue);
  const target=new T.Vector3(),aim=new T.Vector3(),eye=new T.Vector3();
  light.position.set(-3,5,5);rim.position.set(2,3,-3);
  scene.add(light,rim,new T.HemisphereLight('#fff4fa','#ce85c9',1.45));
  scene.background=new T.Color('#211433');
  const geo={box:new T.BoxGeometry(),pole:new T.CylinderGeometry(.5,.5,1,16),ball:new T.SphereGeometry(.5,14,10),round:round(),plane:new T.PlaneGeometry()};
  const lit=new T.MeshStandardMaterial({roughness:.61,metalness:.08}),flat=new T.MeshBasicMaterial(),mats=[lit,flat],textures=[];
  const put=(geo,mat,x,y,z,w,h,d)=>{
    const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(w,h,d);scene.add(m);return m;
  };
  function picture(x,y,z,w,h,tex,opacity=1){
    const m=new T.MeshBasicMaterial({map:tex,transparent:opacity<1,opacity,depthWrite:opacity===1});
    textures.push(tex);mats.push(m);
    return put(geo.plane,m,x,y,z,w,h,1);
  }
  picture(0,6,-13,68,25,painted(2048,768,skyline));
  const batches=new Map(),dummy=new T.Object3D(),color=new T.Color();
  function add(x,y,z,w,h,d,c,litUp=false,k='box',tilt=0){
    const tag=k+litUp;
    if(!batches.has(tag))batches.set(tag,{k,litUp,rows:[]});
    dummy.position.set(x,y,z);dummy.rotation.set(0,0,tilt);dummy.scale.set(w,h,d);dummy.updateMatrix();
    batches.get(tag).rows.push([dummy.matrix.clone(),c]);
  }
  const teal='#4fffe2',peach='#ff9854',lilac='#cb7aff',ink='#171533';
  add(0,-.29,0,16,.57,2.86,ink);
  add(0,-.66,1,20,.19,13,'#241e3c');
  for(let j=-25;j<=25;j++){
    add(j*.314,0,0,.302,.036,2.86,j%2?'#472e4a':'#392744');
    add(j*.314,-.23,1.441,.233,.094,.02,j%3?peach:teal,true);
  }
  for(const y of [-.046,-.452])add(0,y,1.458,16,.028,.03,lilac,true);
  for(let j=0;j<8;j++)add(0,-.56,1.75+j*.55,19,.012,.013,'#704380',true);
  for(const side of [-1,1]){
    const x=side*4.68;
    add(x,1.14,-.55,1.24,2.32,.95,'#11112a');
    for(const y of [.61,1.72]){
      for(const [d,z,c] of [[1.02,-.056,'#70607d'],[.93,-.024,ink],[.34,.008,'#836592']])
        add(x,y,z,d,d,.072,c,false,'ball');
    }
    for(const x of [side*3.78,side*5.8]){
      for(const s of [-1,1])add(x+s*.115,2,-1.37,.047,4,.046,'#37384f');
      for(let j=0;j<13;j++)add(x,.15+j*.31,-1.37,.04,.397,.04,'#636287',false,'box',j%2?.66:-.66);
      add(x,2,-1.325,.042,3.81,.044,side>0?teal:lilac,true);
    }
  }
  for(const y of [3.72,3.96])add(0,y,-1.5,12,.08,.09,ink);
  for(let i=-15;i<=15;i++){
    const y=3.52-.63*Math.cos(i*pi/6);
    add(i*.39,y,-1.72,.089,.128,.089,i%4?'#ffda92':'#ffa479',true,'ball');
    add(i*.39,y+.16,-1.72,.012,.28,.012,ink);
  }
  for(let j=-18;j<=18;j++){
    const x=j*.218;
    add(x,.38,-1.179,.145,.72,.14,ink);
    add(x,.75,-1.172,.14,.026,.152,peach,true);
  }
  for(const {k,litUp,rows} of batches.values()){
    const mesh=new T.InstancedMesh(geo[k],litUp?flat:lit,rows.length);
    mesh.receiveShadow=mesh.castShadow=!litUp;
    rows.forEach(([a,c],i)=>{mesh.setMatrixAt(i,a);mesh.setColorAt(i,color.set(c));});scene.add(mesh);
  }
  batches.clear();
  const eq=new T.InstancedMesh(geo.box,flat,37);eq.frustumCulled=false;scene.add(eq);
  for(let i=0;i<37;i++)eq.setColorAt(i,color.set([teal,lilac,peach][Math.floor(i/5)%3]));
  const beams=[];
  geo.cone=new T.CylinderGeometry(.042,.944,4.7,20,1,true);
  geo.cone.translate(0,-2.35,0);
  for(const x of [-3.6,-2.1,2.1,3.6]){
    const mat=new T.MeshBasicMaterial({color:x<0?'#ce7cff':'#50d5ff',transparent:true,opacity:.111,blending:T.AdditiveBlending,depthWrite:false});
    mats.push(mat);beams.push(put(geo.cone,mat,x,3.91,-.916,1,1,1));
  }
  const shade=painted(128,128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#0a071a');g.addColorStop(1,'#0a071a00');
    c.fillStyle=g;c.fillRect(0,0,128,128);
  });
  const shadows=Array.from({length:6},()=>{
    const plane=picture(0,.03,0,1.82,1.11,shade,.91);plane.rotation.x=-pi/2;return plane;
  });
  const meshes={};
  for(const k of ['round','ball','box','pole']){
    const mesh=new T.InstancedMesh(geo[k],lit,6*144);
    mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(mesh);meshes[k]=mesh;
  }
  let group=[],last=-1,energy=0,width=0,height=0;
  const actors=new Map(),queue=[];
  function arrange(cast){
    if(group.length!==cast.length)last=-1;
    group=cast;
    for(const name of actors.keys())if(!cast.some(p=>p.name===name))actors.delete(name);
    for(const p of cast){
      const key=JSON.stringify([p.look,p.avatar,p.part]);
      if(actors.get(p.name)?.key!==key)actors.set(p.name,{...musician(p),key});
      actors.get(p.name).dance=p.dance;
    }
  }
  function note(name,key,t){
    if(queue.length<144)queue.push({name,key,t});
  }
  function draw(time,phase,focus='',yaw=0){
    if(!group.length)return;
    const w=canvas.clientWidth||480,h=canvas.clientHeight||292;
    if(w!==width||h!==height){
      width=w;height=h;
      renderer.setPixelRatio(Math.min(devicePixelRatio,prefs.quality==='eco'?1:prefs.quality==='ultra'?2.5:1.75));
      renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();
    }
    const motion=prefs.motion;
    const dt=last<0?1:Math.max(.001,time-last);
    energy*=Math.exp(-dt*7);last=time;
    for(let i=queue.length-1;i>=0;i--){
      const hit=queue[i];if(hit.t>time+.009)continue;
      const actor=actors.get(hit.name);
      if(actor&&actor.bank===Math.floor(hit.key/8))actor.strike(hit.key%8,Math.max(hit.t,time-.036));
      queue.splice(i,1);energy=1;
    }
    const beat=motion?phase:0;
    amber.intensity=4+(motion?3*energy:0);blue.intensity=5+(motion?2*energy:0);
    for(const b of beams)b.material.opacity=.083+(motion?energy*.042:0);
    for(let i=0;i<37;i++){
      const a=.04+(motion?.068+energy*.235:.085)*(1+Math.sin(i*2.193+beat*3));
      dummy.position.set((i-18)*.218,.801+a*.5,-1.17);dummy.scale.set(.133,a,.019);dummy.rotation.set(0,0,0);
      dummy.updateMatrix();eq.setMatrixAt(i,dummy.matrix);
    }
    eq.instanceMatrix.needsUpdate=true;
    beams.forEach((b,i)=>b.rotation.z=-(b.position.x*.204)+.221*Math.sin(beat*.757+i*3));
    for(const m of Object.values(meshes))m.count=0;
    const players=group.filter(p=>p.part>=0),floor=group.filter(p=>p.part<0);
    const wide=Math.max(players.length*1.85,floor.length*1.43,2.2);
    const selected=group.find(p=>p.name===focus);
    let targetX=0,targetY=floor.length?.65:1.13,targetZ=floor.length?1:0;
    for(let i=0;i<6;i++){
      const p=group[i],shadow=shadows[i];shadow.visible=!!p;
      if(!p)continue;
      const a=actors.get(p.name),dancer=p.part<0,line=dancer?floor:players;
      const col=line.indexOf(p)-(line.length-1)*.5;
      let x=col*(dancer?1.44:1.9),z=dancer?2.14:Math.abs(col)*.077,y=dancer?-.549:.028;
      if(dancer&&line.length===1&&players.length)x=players.length%2?1.18:0;
      if(p===selected){targetX=x;targetZ=z+.23;targetY=y+1.226;}
      if(selected&&selected.part>=0&&dancer){shadow.visible=false;continue;}
      const hop=a.animate(time,beat,motion,i);
      if(dancer&&motion)x+=.113*Math.sin(beat*pi+i*.12);
      shadow.position.set(x,y+.006,z+.05);
      a.body.position.set(x,y+hop*.45,z);
      a.body.rotation.y=dancer?-.25*Math.sign(x)+.15*Math.sin(beat*pi):-.05*col;
      a.body.updateMatrixWorld(true);
      for(const [part,c,k] of a.parts){
        const mesh=meshes[k];mesh.setMatrixAt(mesh.count,part.matrixWorld);mesh.setColorAt(mesh.count++,c);
      }
    }
    for(const m of Object.values(meshes)){
      m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;
    }
    const detail=selected?.part>=0;
    const span=selected?(detail?2.14:2.84):floor.length?4.02:2.82;
    const framing=selected?(detail?1.95:2):wide+.36;
    const range=Math.max(span,framing/cam.aspect)*1.52+(selected?0:floor.length?1.32:.19);
    const angle=(detail?.224:floor.length?.168:.059)+yaw;
    const tilt=detail?.16:floor.length?.294:.129;
    eye.set(targetX+range*Math.sin(angle),targetY+range*tilt,targetZ+range*Math.cos(angle));
    const ease=motion?1-Math.exp(-dt*9):1;
    cam.position.lerp(eye,ease);aim.lerp(target.set(targetX,targetY,targetZ),ease);cam.lookAt(aim);
    renderer.render(scene,cam);
  }
  function dispose(){
    scene.traverse(n=>{if(n.isInstancedMesh)n.dispose();});
    for(const item of new Set([...Object.values(geo),...mats,...textures]))item.dispose();
    light.shadow.dispose();renderer.dispose();renderer.forceContextLoss();
  }
  return {draw,arrange,note,dispose};
}

// The transport uses audio time, so animation catches up after a slow frame.
export function stageView(ui,me,clock,phase,ready=()=>true){
  const {el,button,prefs}=ui;
  const view=el('div','','concertView'),canvas=el('canvas','','concertFilm');
  canvas.setAttribute('aria-label','Riverlights performance. Drag to turn the camera.');
  const feed=el('span','','cheerBubble'),label=el('span','','cameraLabel');
  const camera=button('Close-up',()=>cycle(1),'changeView');
  const alt=el('div','','audioStage');
  view.append(canvas,alt,label,camera,feed);
  let scene,cast=[],focus='',timer,raf,previous=-Infinity,stopped=false,yaw=0,start;
  try{scene=createConcert(canvas,prefs);}catch{scene=null;}
  alt.hidden=!!scene;canvas.hidden=camera.hidden=!scene;
  function caption(){
    const person=cast.find(a=>a.name===focus);
    label.textContent=person?person.name+'  /  '+(kits[person.part]?.[0]||'Dance floor'):'Riverlights';
    camera.textContent=person?(person===cast.at(-1)?'Wide':'Next view'):'Close-up';
    view.dataset.camera=focus||'wide';
  }
  function cycle(dir){
    const order=['',...cast.map(a=>a.name)];
    focus=order[(Math.max(0,order.indexOf(focus))+dir+order.length)%order.length];yaw=0;caption();
  }
  canvas.onpointerdown=e=>{start=[e.clientX,yaw];canvas.setPointerCapture(e.pointerId);};
  canvas.onpointermove=e=>{
    if(start&&canvas.hasPointerCapture(e.pointerId)){
      const limit=focus?.56:.21;
      yaw=Math.min(limit,Math.max(-limit,start[1]+(start[0]-e.clientX)*.006));
    }
  };
  canvas.onlostpointercapture=()=>{start=null;};
  function arrange(people){
    const first=!cast.length;
    cast=people;
    if(first&&cast.length===1&&cast[0].part>=0)focus=me;
    if(cast.length>1&&view.dataset.size==='1')focus='';
    if(focus&&!cast.some(p=>p.name===focus))focus='';
    view.dataset.size=String(cast.length);
    view.dataset.parts=cast.map(p=>p.part).join(',');
    view.dataset.dances=cast.filter(p=>p.part<0).map(p=>p.dance).join(',');
    if(scene)scene.arrange(cast);
    else alt.textContent='Audio mode · 3D needs WebGL 2\n'+cast.map(a=>a.name+' · '+(kits[a.part]?.[0]||a.dance)).join('\n');
    caption();
  }
  function cheer(name,kind){
    const value={love:'♥',encore:'Encore!',fire:'🔥'}[kind];
    if(!value)return;
    clearTimeout(timer);feed.textContent=name+'   '+value;feed.hidden=false;
    if(prefs.motion)feed.animate([{transform:'translateY(9px)'},{transform:'translateY(0)'}],{duration:220});
    timer=setTimeout(()=>feed.hidden=true,1800);
  }
  function frame(t){
    if(stopped)return;
    raf=requestAnimationFrame(frame);
    if(!ready()||document.hidden||t-previous<(prefs.quality==='eco'?39:21))return;
    previous=t;scene.draw(clock(),phase(),focus,yaw);
  }
  if(scene)raf=requestAnimationFrame(frame);
  return {canvas:scene?canvas:null,view,arrange,cheer,note:(name,k,at)=>scene?.note(name,k,at),dispose(){
    stopped=true;cancelAnimationFrame(raf);clearTimeout(timer);scene?.dispose();
  }};
}
