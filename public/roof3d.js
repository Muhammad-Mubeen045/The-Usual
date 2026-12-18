import * as T from './three.js';
import {clamp,sites,height,unpack,palettes,rects} from './space.js';

const V=T.Vector3, PI=Math.PI,TAU=2*PI;
function texture(w,h,draw){
  const surface=document.createElement('canvas');surface.width=w;surface.height=h;
  const ctx=surface.getContext('2d');draw(ctx,w,h);
  const tex=new T.CanvasTexture(surface);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
}
function diskPattern(felt){
  return texture(768,768,(p,w,h)=>{
    p.translate(w/2,h/2);
    const ring=(r,f,s=0)=>{
      p.beginPath();p.arc(0,0,r,0,TAU);
      if(s){p.strokeStyle=f;p.lineWidth=s;p.stroke();}else{p.fillStyle=f;p.fill();}
    };
    ring(384,felt?'#13655c':'#80383e');
    if(!felt){
      for(const [r,c] of [[372,'#eab878'],[365,'#32283b'],[346,'#994644'],[307,'#3c3240'],[287,'#a44b43'],[275,'#6d3142']])ring(r,c);
      for(let i=0;i<64;i++){
        p.save();p.rotate(TAU*i/64);p.translate(325,0);p.rotate(PI/4);p.fillStyle=i%2?'#ffbd77':'#87abb0';p.fillRect(-13,-13,26,26);p.fillStyle='#923a34';p.fillRect(-6,-6,12,12);p.restore();
      }
    }else{
      for(const r of [376,350,343,119,111])ring(r,'#e4ad66',r===350?5:2);
      p.fillStyle='#ffda95';p.textAlign='center';
      p.font='bold italic 41px Georgia, serif';p.fillText('The Usual',0,202);
      p.font='bold 15px sans-serif';p.fillText('L A H O R E',0,233);
    }
    for(let i=0;i<50;i++){p.rotate(TAU/50);p.fillStyle='#f6c485';p.fillRect(0,felt?358:281,4,8);}
  });
}
function roundGeo(){
  const g=new T.BoxGeometry(1,1,1,5,5,5),a=g.attributes.position,n=g.attributes.normal;
  for(let i=0;i<a.count;i++){
    const u=new V().fromBufferAttribute(a,i),base=u.clone().clampScalar(-.31,.31);
    const normal=u.sub(base).normalize();
    base.addScaledVector(normal,.19);
    a.setXYZ(i,...base.toArray());n.setXYZ(i,...normal.toArray());
  }
  return g;
}
export function makeWorld(canvas,context){
  const renderer=new T.WebGLRenderer({canvas,context,alpha:false,antialias:true,powerPreference:'high-performance'});
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(63,1,.05,170),pick=new T.Raycaster();
  const city=new T.Group();scene.add(city);
  let seed=346;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  scene.background=new T.Color('#ee9a79');scene.fog=new T.FogExp2('#d88e93',.014);
  scene.add(new T.HemisphereLight('#fff3ed','#cea6da',1.68));
  const sun=new T.DirectionalLight('#ffd292',2.04);sun.position.set(-6,10,7);scene.add(sun);
  const rim=new T.DirectionalLight('#b2cfff',.91);rim.position.set(1,4,-6);scene.add(rim);
  const geo={box:new T.BoxGeometry(),round:roundGeo(),ball:new T.SphereGeometry(.5,12,8),
    pole:new T.CylinderGeometry(.5,.5,1,12),disc:new T.CylinderGeometry(.5,.5,1,48),
    spike:new T.ConeGeometry(.5,1,8),plane:new T.PlaneGeometry(),circle:new T.CircleGeometry(.5,64)};
  const batch=new Map(),dummy=new T.Object3D(),scratch=new T.Color();
  const lit=new T.MeshLambertMaterial(),flat=new T.MeshBasicMaterial();
  function add(shape,x,y,z,w,h,d,color,rx=0,ry=0,rz=0,bright=false){
    const k=shape+bright;
    if(!batch.has(k))batch.set(k,{shape,bright,items:[]});
    dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz);dummy.scale.set(w,h,d);dummy.updateMatrix();
    batch.get(k).items.push([dummy.matrix.clone(),color]);
  }
  const box=(...v)=>add('box',...v),cyl=(...v)=>add('pole',...v),ball=(...v)=>add('ball',...v);
  const shine=(x,y,z,w,h,d,c)=>box(x,y,z,w,h,d,c,0,0,0,true);
  function bake(){
    for(const {shape,bright,items} of batch.values()){
      const obj=new T.InstancedMesh(geo[shape],bright?flat:lit,items.length);
      items.forEach(([m,col],i)=>{obj.setMatrixAt(i,m);obj.setColorAt(i,scratch.set(col));});
      city.add(obj);
    }
    batch.clear();
  }
  const plane=(x,y,z,w,h,map,rx=0,ry=0,disc=false)=>{
    const mesh=new T.Mesh(disc?geo.circle:geo.plane,new T.MeshBasicMaterial({map,side:T.DoubleSide}));
    mesh.position.set(x,y,z);mesh.rotation.set(rx,ry,0);mesh.scale.set(w,h,1);scene.add(mesh);return mesh;
  };
  const skyTex=texture(2048,1024,(p,w,h)=>{
    const sky=p.createLinearGradient(0,180,0,548);
    [[0,'#121832'],[.33,'#373562'],[.57,'#8a5b8b'],[.79,'#e78178'],[.92,'#ffb071'],[1,'#fdda9e']].forEach(([i,col])=>sky.addColorStop(i,col));
    p.fillStyle=sky;p.fillRect(0,0,w,h);
    for(let i=0;i<920;i++){p.fillStyle='rgba(255,239,195,'+random()*.85+')';p.fillRect(random()*w,random()*376,1.5,1.5);}
    for(let i=0;i<140;i++){p.fillStyle='#fff8bd14';p.beginPath();p.ellipse(random()*w,410+random()*110,random()*87,random()*2,0,0,TAU);p.fill();}
    const x=w*.275,y=485;
    const g=p.createRadialGradient(x,y,10,x,y,116);g.addColorStop(0,'#ffe79aa8');g.addColorStop(1,'#ff966200');
    p.fillStyle=g;p.fillRect(x-116,y-116,232,232);p.fillStyle='#fff1be';p.beginPath();p.arc(x,y,12,0,TAU);p.fill();
  });
  const sky=new T.Mesh(new T.SphereGeometry(128,64,32),new T.MeshBasicMaterial({map:skyTex,side:T.BackSide,fog:false}));
  sky.rotation.y=PI;scene.add(sky);
  const soft=texture(128,128,p=>{let g=p.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'white');g.addColorStop(.36,'#ffffff99');g.addColorStop(1,'#ffffff00');p.fillStyle=g;p.fillRect(0,0,128,128);});
  const pools=[],shadows=[];
  const halo=(x,y,z,w,h)=>pools.push([x,y,z,w,h]);
  const shade=(x,y,z,w,h)=>shadows.push([x,y,z,w,h]);
  function patches(list,light){
    const mat=new T.MeshBasicMaterial({map:soft,color:light?'#ffb148':'#190f27',transparent:true,opacity:light?.44:.78,depthWrite:false,blending:light?T.AdditiveBlending:T.NormalBlending});
    const obj=new T.InstancedMesh(geo.plane,mat,list.length);
    list.forEach(([x,y,z,w,h],i)=>{dummy.position.set(x,y,z);dummy.scale.set(w,h,1);dummy.rotation.set(-PI/2,0,0);dummy.updateMatrix();obj.setMatrixAt(i,dummy.matrix);});scene.add(obj);
  }
  // Four-sided skyline, window lights, roof tanks and domes.
  for(let s=0;s<4;s++)for(let row=0;row<3;row++){
    const side=s*PI/2,dx=Math.cos(side),dz=Math.sin(side);
    for(let j=-10;j<=10;j++){
      const d=22+row*14+random()*3,v=j*(3+row*1.4)+random();
      const x=dx*v+dz*d,z=dz*v-dx*d;
      const top=-1.6+random()*4.3+row*1.28;
      const w=2.65+random()*1.4+row;
      box(x,top-6,z,w,12,w,'#'+['352a45','493555','53395b'][row]);
      if(random()<.65){cyl(x,top+.48,z,.8,.95,.8,'#352b42');box(x,top+1,z,.85,.1,.85,'#483445');}
      for(let i=0;i<12;i++){
        let a=(i%4-1.5)*w*.21;
        if(random()<.34)continue;
        shine(x+a*dx-dz*(w/2+.02),top-.65-Math.floor(i/4)*1.36,z+a*dz+dx*(w/2+.02),s%2?.04:.36,.43,s%2?.36:.04,random()<.67?'#ffc787':'#f4a763');
      }
    }
  }
  for(const [x,z] of [[-5,-26],[28,12],[-29,14]]){
    box(x,1,z,8,5,3,'#7a4554');
    for(const i of [-1,0,1]){
      const h=i===0?2.6:1.7;
      ball(x+i*2.28,3.8,z,2.5,h,2.5,'#985566');
      cyl(x+i*2.28,4.8,z,.07,2.6,.07,'#e8a16a');
      add('spike',x+i*2.28,4.6,z,1.8,1.8,1.8,'#a86a68');
    }
    for(const i of [-4.1,4.1]){
      cyl(x+i,3.25,z,.57,9,.57,'#874d51');
      for(let j=0;j<3;j++)cyl(x+i,5+j*1.17,z,.86,.17,.86,'#f9aa6d',0,0,0,true);
      ball(x+i,8,z,.79,1.08,.79,'#945455');cyl(x+i,8.68,z,.059,.91,.059,'#d29b69');
    }
    for(let j=-5;j<=5;j++)shine(x+j*.62,2.73,z+1.51,.23,.75,.04,'#ffbc68');
  }
  bake();
  // Continuous traversable ramp to the upper deck. Height is shared with ray picking.
  box(0,-.31,0,30,.54,24,'#261c35');
  for(let i=0;i<34;i++){
    const z=11.75-i*.5;
    box(0,-.04,z,30,.08,.487,['#71494a','#7a5351','#794e50'][i%3]);
    for(let x=-14+(i%3)*2;x<15;x+=6)box(x,.002,z,.013,.004,.48,'#422e40');
  }
  box(0,.5,-9.5,30,1.12,5,'#463045');
  for(let i=0;i<10;i++)box(0,1.06,-7.25-i*.5,30,.08,.49,'#925d54');
  box(0,.508,-6,30,.09,Math.hypot(2,1.1),'#795153',Math.atan(.55));
  for(let i=0;i<9;i++){const z=-5-i*.25;box(0,height(z)+.006,z,30,.012,.032,i%4?'#483345':'#e3ad68',Math.atan(.55));}
  function lamp(x,z,h=.78){
    const y=height(z);
    box(x,y+h/2,z,.34,h,.34,'#33243c');
    shine(x,y+h+.18,z,.298,.35,.298,'#ffcd75');
    box(x,y+h+.39,z,.43,.08,.43,'#382b3b');halo(x,y+.018,z,3.2,3.2);
  }
  for(let side of [-1,1]){
    for(let i=-14;i<=14;i+=2){
      const z=side*11.96,h=height(z);
      box(i,h+.54,z,.085,1.08,.08,'#2e2737');
      for(let j of [.27,.62,1.04])box(i,h+j,z,2.01,j>1?.083:.035,.066,'#372938');
      if(!(i%4))lamp(i,z);
    }
    for(const i of [-11,-9,-8,-6,-4,-3,-1,1,3,5,7,9,11]){
      const h=height(i);box(side*14.96,h+.54,i,.085,1.07,.08,'#2e2737');
      for(let j of [.27,.62,1.04])box(side*14.96,h+j,i,.07,.065,i===-6?2.29:2.01,'#372938',i===-6?Math.atan(.55):0);
      if(i%4===1)lamp(side*14.95,i);
    }
  }
  function plant(x,z,s){
    const y=height(z);
    shade(x,y+.009,z,2,1.6);
    cyl(x,y+.34*s,z,.78*s,.68*s,.78*s,'#b8684e');cyl(x,y+.64*s,z,.88*s,.17*s,.88*s,'#f39467');
    cyl(x,y+.73*s,z,.69*s,.03*s,.69*s,'#53363b');
    for(let j=0;j<14;j++){
      const a=j*2.4,l=.85+random()*.65,r=.28+random()*.14;
      ball(x+Math.cos(a)*r*s,y+1.05*s,z+Math.sin(a)*r*s,.25*s,l*s,.27*s,['#17634c','#349268','#1b4e47'][j%3],0,-a,-.4-random()*.65);
    }
  }
  for(const [x,z] of rects.slice(8))plant(x,z,1.24);
  for(const side of [-1,1]){
    for(const i of [-11,-5,5,11])plant(i,side*12,.88);
    for(const z of [-8,0,8])plant(side*15,z,.8);
  }
  function sofa(x,z,rot,w){
    const y=height(z);
    const part=(u,v,b,a,h,d,c)=>add('round',x+Math.cos(rot)*u+Math.sin(rot)*b,y+v,z-Math.sin(rot)*u+Math.cos(rot)*b,a,h,d,c,0,rot);
    part(0,.31,0,w,.48,1,'#663940');part(0,.83,-.45,w,1.08,.22,'#b15648');
    for(let i=-1;i<=1;i++){
      part(i*w*.3,.605,.02,w*.295,.22,.86,'#e48c5f');
      part(i*w*.3,.998,-.26,w*.283,.67,.31,i?'#d37350':'#3d8572');
    }
    for(let s of [-1,1])part(s*(w/2-.09),.6,0,.23,.8,1.11,'#c05c4e');
    shade(x,y+.008,z,w+1.5,w*.75);
  }
  sofa(-8.9,-9,0,4.36);sofa(8.9,-9,0,4.36);
  sofa(-11.1,6.4,PI/2,4.5);sofa(-9,8.64,PI,3.8);
  function legs(x,z,w,d,h){
    for(const i of [-1,1])for(const j of [-1,1])box(x+i*w*.41,h/2,z+j*d*.41,.12,h,.12,'#412134');
    shade(x,.01,z,w*1.78,d*1.8);
  }
  legs(-9,6.4,2,1,.52);add('round',-9,.53,6.4,2.1,.18,1.15,'#d18a52');
  function tea(x,y,z){
    cyl(x,y+.114,z,.177,.228,.177,'#faecd2');cyl(x,y+.231,z,.147,.009,.147,'#984a28');
    ball(x+.097,y+.126,z,.095,.14,.05,'#dfbf93');
  }
  for(let i=0;i<4;i++)tea(-9.65+i*.4,.62,6.4+i%2*.21);
  legs(-8,-2,2,2,.9);box(-8,.878,-2,2.12,.185,2.12,'#733838');box(-8,.98,-2,1.94,.044,1.94,'#e9b66b');
  for(let x of [-.86,.86])for(let z of [-.86,.86])cyl(-8+x,1.006,-2+z,.166,.012,.166,'#241c26');
  for(let j=0;j<7;j++)cyl(-8+(j?Math.sin(j*PI/3)*.128:0),1.018,-2+(j?Math.cos(j*PI/3)*.128:0),.115,.03,.115,j?j%2?'#382439':'#ffefc4':'#d83e37');
  legs(8,-2,1.66,2.88,.8);box(8,.831,-2,1.69,.12,2.91,'#205576');
  for(let i of [-.79,.79])box(8+i,.895,-2,.022,.01,2.88,'#fbeba4');
  box(8,1.01,-2,1.8,.22,.023,'#192335');box(8,1.13,-2,1.82,.025,.035,'#fffbd9');
  ball(7.6,.962,-1.46,.14,.14,.14,'#fffadf');
  bake();const wallStart=city.children.length;
  // Photo is decoded locally. It never enters the live room payload.
  for(const x of [7,11])box(x,1.54,5,.18,3.1,.19,'#46263c');
  box(9,2.05,5,4.9,2.96,.27,'#81483e');shine(9,2.05,5.146,4.68,2.75,.04,'#ffce81');
  bake();const wallPieces=city.children.slice(wallStart);
  const wallPicture=plane(9,2.05,5.18,4.54,2.61,texture(64,64,p=>{p.fillStyle='#34314c';p.fillRect(0,0,64,64);}));
  const readPhoto=()=>{
    let saved;
    try{saved=JSON.parse(localStorage.getItem('theusual-photo'));}catch{}
    const pic=new Image();
    pic.onload=()=>{
      const map=texture(1024,588,(p,w,h)=>{
        p.fillStyle='#16152a';p.fillRect(0,0,w,h);
        const rot=saved?.rotation||0,odd=rot%180!==0;
        const factor=(saved?.mode==='fit'?Math.min:Math.max)(w/(odd?pic.height:pic.width),h/(odd?pic.width:pic.height))*(saved?.zoom||1);
        p.translate(w*(.5+(saved?.x||0)),h*(.5+(saved?.y||0)));p.rotate(rot*PI/180);p.scale(factor,factor);
        p.drawImage(pic,-pic.width/2,-pic.height/2);
      });
      wallPicture.material.map.dispose();wallPicture.material.map=map;
    };
    pic.src=/^data:image\/(jpeg|png|webp);base64,/.test(saved?.src)?saved.src:'/roof.webp';
  };
  readPhoto();window.addEventListener('pageshow',e=>{if(e.persisted)readPhoto();});
  bake();
  plane(0,.014,0,6,6,diskPattern(false),-PI/2,0,true);
  shade(0,.023,0,4.8,4.8);
  for(const [y,d,h,c] of [[.13,1.9,.2,'#522739'],[.41,1.2,.57,'#874536'],[.7,2.83,.17,'#572939'],[.805,3.02,.07,'#ffbd69'],[.92,3.1,.18,'#994433'],[1.02,2.94,.03,'#f2b15b']])add('disc',0,y,0,d,h,d,c);
  plane(0,1.04,0,2.84,2.84,diskPattern(true),-PI/2,0,true);
  for(let i=0;i<6;i++){
    const a=TAU*i/6+.41;
    if(i%2===0)tea(Math.sin(a)*1.21,1.046,Math.cos(a)*1.21);
    const x=Math.sin(a)*.69,z=Math.cos(a)*.69;
    box(x,1.05,z,.17,.017,.24,'#ffe5b9',0,a);box(x,1.06,z,.143,.005,.216,'#883f59',0,a);
  }
  // Suspended lamps. Each row is instanced into the same four draw calls.
  bake();const strands=[];
  for(const z of [-10,-3.4,10.8]){
    for(const x of [-14.94,14.94])cyl(x,3.15,z,.084,6.3,.084,'#282236');
    bake();const start=city.children.length;
    let prevY=6.3;
    for(let i=1;i<=36;i++){
      const x=-15+i*30/36, y=4.19+2.11*(x/15)**2;
      box(x-15/36,(prevY+y)/2,z,.86,.027,.027,'#251a2c',0,0,Math.atan2(y-prevY,30/36));prevY=y;
      cyl(x,y-.077,z,.07,.18,.07,'#4f3034');
      add('ball',x,y-.218,z,.153,.191,.153,'#fff3af',0,0,0,true);
      if(i%3===0)halo(x,height(z)+.02,z,4.4,3);
    }
    bake();strands.push({z,pieces:city.children.slice(start)});
  }
  bake();patches(pools,true);patches(shadows,false);
  const tags=document.getElementById('tags'),proj=new V();
  function tag(cls){
    const node=document.createElement('span');node.className=cls;tags.append(node);return node;
  }
  function label(node,x,y,z,text){
    proj.set(x,y,z).project(cam);
    node.hidden=!text||Math.abs(proj.x)>1||Math.abs(proj.y)>.96||Math.abs(proj.z)>1;
    if(node.hidden)return;
    if(node.textContent!==text)node.textContent=text;
    node.style.transform='translate(-50%,-100%) translate('+Math.round(innerWidth*(.5+.5*proj.x))+'px,'+Math.round(innerHeight*(.5-.5*proj.y))+'px)';
  }
  const placeTags=sites.map(s=>{
    const node=tag('place');node.onclick=()=>canvas.dispatchEvent(new CustomEvent('visit',{detail:s.id}));return node;
  });
  const actors=[],skin=['#d5885e','#b8724a','#eba677','#bf7958','#f0a87b','#aa6547'];
  const shadowMat=new T.MeshBasicMaterial({map:soft,color:'#1b142a',transparent:true,opacity:.75,depthWrite:false});
  const cloth=new T.MeshLambertMaterial();
  // Animate local skeletons, then upload their parts in batches across all six seats.
  const bodyMeshes={};
  for(const k of ['round','box','ball','pole']){
    const mesh=new T.InstancedMesh(geo[k],cloth,6*48);
    mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(mesh);bodyMeshes[k]=mesh;
  }
  function actor(look){
    const body=new T.Group(),parts=[],hair='#251e2a',jeans='#2a3048',shoe='#fff5df',c=palettes[look],face=skin[look];
    function joint(parent,x,y,z){
      const j=new T.Group();j.position.set(x,y,z);parent.add(j);return j;
    }
    const part=(group,x,y,z,w,h,d,color,kind='round')=>{
      const v=joint(group,x,y,z);v.scale.set(w,h,d);parts.push([v,new T.Color(color),kind]);return v;
    };
    const top=joint(body,0,.84,0),head=joint(top,0,.88,.012);
    part(top,0,.3,0,.615,.72,.391,c);
    part(top,0,.03,0,.57,.09,.4,jeans);
    part(top,0,.36,.2,.2,.54,.02,shoe,'box');
    part(top,0,.635,-.071,.641,.218,.512,c);
    part(top,0,.641,0,.226,.23,.235,face,'pole');
    part(head,0,.069,0,.494,.552,.452,face);
    part(head,0,.31,-.028,.55,.215,.506,hair);
    part(head,0,.197,-.141,.527,.305,.232,hair);
    part(head,-.133,.225,.182,.309,.157,.127,hair).rotation.z=.17;
    if(look%3===2){
      part(head,0,.008,-.19,.609,.75,.343,hair);part(head,0,.364,-.25,.354,.366,.432,hair,'ball');
    }else if(look%3===1){
      part(head,0,.35,0,.563,.245,.58,jeans);
      part(head,0,.275,.263,.547,.055,.349,c);
    }else part(head,0,-.153,.059,.481,.143,.363,'#603735');
    part(head,0,-.106,.239,.103,.018,.012,'#582d37');
    part(head,0,-.013,.229,.064,.075,.05,face);
    const arms=[],legs=[];
    for(const s of [-1,1]){
      part(head,s*.106,.04,.229,.045,.061,.016,hair);
      part(head,s*.107,.108,.23,.104,.023,.016,hair).rotation.z=-s*.09;
      part(head,s*.249,.024,0,.062,.146,.098,face);
      const a=joint(top,s*.347,.539,0);arms.push(a);
      part(a,0,-.17,0,.2,.504,.282,c);
      part(a,0,-.447,.018,.162,.133,.196,jeans);
      part(a,0,-.56,.036,.171,.218,.178,face);
      const l=joint(body,s*.149,.83,0);legs.push(l);
      part(l,0,-.346,0,.257,.695,.3,jeans);
      part(l,0,-.68,.063,.268,.177,.422,shoe);
      part(l,0,-.784,.063,.276,.078,.433,'#cdac9f');
    }
    const shadow=new T.Mesh(geo.plane,shadowMat);shadow.rotation.x=-PI/2;shadow.scale.set(1.6,1.03,1);scene.add(shadow);
    return {look,body,top,head,arms,legs,parts,shadow,name:tag('person'),yaw:null};
  }
  // Four paper panels folded about a raised spine, with a trailing ribbon.
  const kite=new T.Group(),paper=new T.BufferGeometry();
  const tips=[[0,.79,0],[.62,.19,0],[0,-.77,0],[-.62,.19,0]],verts=[],colors=[];
  for(let i=0;i<4;i++){
    verts.push(...tips[i],...tips[(i+1)%4],0,.11,.19);
    const color=new T.Color(['#fff1af','#ffb211','#ff6c32','#ffdf32'][i]);
    for(let j=0;j<3;j++)colors.push(...color.toArray());
  }
  paper.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  paper.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  kite.add(new T.Mesh(paper,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true})));
  const gold=new T.MeshBasicMaterial({color:'#ffdc63'});
  for(let i=0;i<5;i++){
    const ribbon=new T.Mesh(geo.box,gold);ribbon.scale.set(.071,.168,.022);
    ribbon.position.set(Math.sin(i*.78)*.11,-.817-i*.14,0);ribbon.rotation.z=.48*Math.cos(i*.78);kite.add(ribbon);
  }
  scene.add(kite);
  const circle=new T.Mesh(new T.RingGeometry(1.1,1.18,44),gold);scene.add(circle);
  let yaw=0,pitch=.304,radius=8.72,skyView=false;
  const next=new V(),focus=new V();
  function render(people,me,now,motion,board,target){
    const pos=unpack(me.x,me.y),sin=Math.sin(yaw),cos=Math.cos(yaw);
    const dist=radius*(cam.aspect<.7?1.08:1);
    if(board){
      cam.position.set(0,4.6,cam.aspect<.7?3.25:2.4);focus.set(0,.83,0);
    }else if(skyView){
      cam.position.set(pos.x,3.3,pos.z);focus.set(pos.x-sin*10,4.3,pos.z-cos*10);
    }else{
      focus.set(pos.x-sin*1.44,height(pos.z)+1.36,pos.z-cos*1.44);
      next.set(sin*Math.cos(pitch),Math.sin(pitch),cos*Math.cos(pitch)).multiplyScalar(dist);
      cam.position.copy(focus).add(next);
      // Keep the camera above furniture and railings when looking down the ramp.
      cam.position.y=Math.max(cam.position.y,height(cam.position.z)+1.72);
    }
    cam.lookAt(focus);cam.updateMatrixWorld();sky.position.copy(cam.position);
    // Cut away only the wall when the camera is behind it and the player is in front.
    const ratio=(5-cam.position.z)/(pos.z-cam.position.z);
    const crossX=cam.position.x+(pos.x-cam.position.x)*ratio;
    const crossY=cam.position.y+(height(pos.z)+.82-cam.position.y)*ratio;
    const cut=ratio>=0&&ratio<1&&Math.abs(crossX-9)<2.94&&crossY<3.86;
    for(const item of wallPieces)item.visible=!cut;
    wallPicture.visible=!cut;
    for(const strand of strands){
      const fraction=(strand.z-cam.position.z)/(pos.z-cam.position.z);
      const between=fraction>=0&&fraction<1;
      const lineX=cam.position.x+(pos.x-cam.position.x)*fraction;
      const lineY=cam.position.y+(height(pos.z)+2.38-cam.position.y)*fraction;
      const obscures=between&&lineY>3.68+2.11*(lineX/15)**2;
      for(const m of strand.pieces)m.visible=!obscures;
    }
    function behindWall(x,z,y){
      const f=(5-cam.position.z)/(z-cam.position.z);
      return !cut&&f>=0&&f<1&&Math.abs(cam.position.x+(x-cam.position.x)*f-9)<2.65&&cam.position.y+(y-cam.position.y)*f<3.8;
    }
    kite.visible=circle.visible=!!target;
    if(target){
      const {x,z}=target,y=height(z),t=motion?now*.003:0;
      kite.position.set(x,y+1.84+Math.sin(t)*.16,z);
      kite.rotation.set(-.25,yaw,Math.sin(t*.94)*.26,'YXZ');
      circle.position.set(x,y+.047,z);
      circle.rotation.x=-PI/2+(z<-5&&z>-7?Math.atan(.55):0);
    }
    tags.hidden=board;
    for(let i=0;i<sites.length;i++){
      const s=sites[i],d=Math.hypot(s.x-pos.x,s.z-pos.z);
      if(!board)label(placeTags[i],s.x,height(s.z)+s.y+.52,s.z,!target&&!skyView&&d>3.7&&d<15&&!behindWall(s.x,s.z,s.y+.52)?s.title:'');
    }
    for(const m of Object.values(bodyMeshes))m.count=0;
    for(let i=0;i<6;i++){
      let a=actors[i];const p=people[i];
      if(!p||skyView&&p===me){
        if(a){a.name.hidden=true;a.shadow.visible=false;}continue;
      }
      if(!a||a.look!==p.look){
        if(a){scene.remove(a.shadow);a.name.remove();}
        a=actors[i]=actor(p.look);
      }
      let {x,z}=unpack(p.x,p.y);
      if(board){const angle=(p.seat-me.seat)*PI/3;x=-Math.sin(angle)*2.4;z=Math.cos(angle)*2.4;}
      const moving=p.walking&&motion&&!board,t=now*.009+i;
      const y=height(z),dir=board?Math.atan2(-x,-z):p.angle??(p===me?0:Math.atan2(-x,-z));
      a.yaw=a.yaw===null||!motion||board?dir:a.yaw+Math.atan2(Math.sin(dir-a.yaw),Math.cos(dir-a.yaw))*.31;
      a.body.position.set(x,y+(moving?Math.abs(Math.sin(t))*.065:0),z);a.body.rotation.y=a.yaw;
      a.shadow.visible=true;a.shadow.position.set(x,y+.036,z);a.shadow.rotation.x=z<-5&&z>-7?-PI/2+Math.atan(.55):-PI/2;
      a.top.position.y=.84+(motion?.012*Math.sin(t*.31):0);
      a.top.rotation.x=moving?.11:0;a.head.rotation.y=motion?.094*Math.sin(t*.29):0;
      const stride=moving?Math.sin(t)*.54:0;
      a.legs[0].rotation.x=stride;a.legs[1].rotation.x=-stride;
      const wave=p.waving>now;
      a.arms[0].rotation.x=-stride;a.arms[1].rotation.x=stride;
      a.arms[0].rotation.z=-.105;a.arms[1].rotation.z=wave?2.48+(motion?.41*Math.sin(t*1.62):0):.105;
      if(board&&p.throwEnd>now)a.arms[0].rotation.x=-1.76*Math.sin((p.throwEnd-now)*PI/415);
      a.body.updateMatrixWorld(true);
      for(const [part,color,kind] of a.parts){
        const m=bodyMeshes[kind];m.setMatrixAt(m.count,part.matrixWorld);m.setColorAt(m.count++,color);
      }
      const style='person'+(p===me?' mine':'')+(p.until>now?' speech':'');
      if(a.name.className!==style)a.name.className=style;
      if(!board)label(a.name,x,y+2.26,z,behindWall(x,z,y+2.26)?'':p.until>now?p.bubble:p.name);
    }
    for(const m of Object.values(bodyMeshes)){
      m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;
    }
    renderer.render(scene,cam);
  }
  const surfaces=[new T.Plane(new V(0,1,0),0),new T.Plane(new V(0,1,.55),2.75).normalize(),new T.Plane(new V(0,1,0),-1.1)];
  function point(x,y){
    if(skyView)return null;
    pick.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},cam);
    const v=new V(),hits=[];
    for(const s of sites){
      const w=s.id==='open-wall'?2.52:1.18,d=s.id==='open-wall'?.18:1.16;
      const area=new T.Box3(new V(s.x-w,height(s.z),s.z-d),new V(s.x+w,height(s.z)+s.y+.26,s.z+d));
      if(pick.ray.intersectBox(area,v))hits.push({site:s,dist:cam.position.distanceTo(v)});
    }
    surfaces.forEach((plane,i)=>{
      if(!pick.ray.intersectPlane(plane,v)||Math.abs(v.x)>15||Math.abs(v.z)>12)return;
      if((v.z>=-5?0:v.z<=-7?2:1)===i)hits.push({x:v.x,z:v.z,dist:cam.position.distanceTo(v)});
    });
    return hits.sort((a,b)=>a.dist-b.dist)[0];
  }
  return {render,point,get yaw(){return yaw;},get sky(){return skyView;},
    reset(){yaw=0;pitch=.304;radius=8.72;skyView=false;},
    skyline(){skyView=!skyView;yaw=0;},
    rotate(dx,dy){yaw-=dx*.008;pitch=clamp(pitch+dy*.005,.15,1.2);},
    zoom(scale){radius=clamp(radius*scale,4.1,15.5);},
    resize(quality){
      renderer.setPixelRatio(Math.min(devicePixelRatio,quality==='eco'?1:1.8));
      renderer.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;
      cam.fov=cam.aspect<.7?61:53;cam.updateProjectionMatrix();
    }};
}

// A navigable full-roof plan on devices where hardware WebGL2 is unavailable.
export function mapView(canvas){
  const c=canvas.getContext('2d');let scale,sky=false;
  return {yaw:0,get sky(){return sky;},reset(){sky=false;},rotate(){},zoom(){},skyline(){sky=!sky;},
    resize(){canvas.width=innerWidth;canvas.height=innerHeight;scale=Math.min(innerWidth/32,innerHeight/32);},
    point(x,y){return {x:(x-innerWidth/2)/scale,z:(y-innerHeight/2)/scale};},
    render(people,me,now,motion,board,target){
      c.fillStyle='#17162d';c.fillRect(0,0,innerWidth,innerHeight);
      c.save();c.translate(innerWidth/2,innerHeight/2);c.scale(scale,scale);
      c.fillStyle='#774e47';c.fillRect(-15,-12,30,24);
      c.fillStyle='#975658';c.fillRect(-15,-12,30,5);
      c.fillStyle='#342235';for(const [x,z,w,h] of rects)c.fillRect(x-w,z-h,w*2,h*2);
      c.textAlign='center';c.font='bold .82px sans-serif';c.fillStyle='white';
      for(const s of sites)c.fillText(s.title,s.x,s.z);
      for(const a of people){
        const {x,z}=unpack(a.x,a.y);c.fillStyle=palettes[a.look];c.beginPath();c.arc(x,z,.52,0,TAU);c.fill();
        c.fillText(a.until>now?a.bubble:a.name,x,z-.65);
      }
      if(target){c.fillStyle='#ffcd58';c.font='2.5px sans-serif';c.fillText('◆',target.x,target.z+.75);}
      c.restore();c.fillStyle='white';c.textAlign='center';c.fillText('Map mode · WebGL 2 unavailable',innerWidth/2,83);
    }};
}
