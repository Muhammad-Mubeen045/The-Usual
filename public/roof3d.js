import {lanterns} from './lanterns.js';
import {stepActor} from './kinetics.js';
import {atmosphere} from './dusk.js';
import {tripAt,trips,zone} from './trips.js';
import {river} from './river.js';
import {riverArt} from './riverArt.js';
import {resort} from './resorts.js';
import {places,inTown,blocks} from './hood.js';
import {buildDistrict} from './district.js';
import {rig} from './avatar.js';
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
  const city=new T.Group(),hood=new T.Group(),roof=new T.Group();roof.add(city);scene.add(roof,hood);
  let neighbourhood=false,inDistrict=false;
  let seed=346;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  scene.background=new T.Color('#ee9a79');scene.fog=new T.FogExp2('#d88e93',.014);
  const hemi=new T.HemisphereLight('#fff3ed','#cea6da',1.68);scene.add(hemi);
  const sun=new T.DirectionalLight('#ffd292',2.04);sun.position.set(-6,10,7);scene.add(sun);
  const rim=new T.DirectionalLight('#b2cfff',.91);rim.position.set(1,4,-6);scene.add(rim);
  const geo={box:new T.BoxGeometry(),round:roundGeo(),ball:new T.SphereGeometry(.5,12,8),
    pole:new T.CylinderGeometry(.5,.5,1,12),disc:new T.CylinderGeometry(.5,.5,1,48),
    spike:new T.ConeGeometry(.5,1,8),plane:new T.PlaneGeometry(),circle:new T.CircleGeometry(.5,64)};
  // Curved, tapering leaves share one mesh and a single wind clock.
  const leaf=geo.leaf=new T.PlaneGeometry(1,1,2,7),leafPos=leaf.attributes.position;
  for(let i=0;i<leafPos.count;i++){
    const h=leafPos.getY(i)+.5,x=leafPos.getX(i);
    leafPos.setXYZ(i,x*(.06+.94*Math.sin(Math.PI*h)),h-.5,.39*h*h-.1*Math.abs(x));
  }
  leaf.computeVertexNormals();
  const breeze={value:0};
  const foliage=new T.MeshStandardMaterial({roughness:.68,side:T.DoubleSide});
  foliage.onBeforeCompile=shader=>{
    shader.uniforms.breeze=breeze;
    shader.vertexShader='uniform float breeze;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ntransformed.x+=.19*pow(position.y+.5,2.)*sin(instanceMatrix[3].x+instanceMatrix[3].z+breeze);');
  };
  const batch=new Map(),dummy=new T.Object3D(),scratch=new T.Color();
  let skyline=true;
  const lit=new T.MeshStandardMaterial({roughness:.81}),far=new T.MeshLambertMaterial(),flat=new T.MeshBasicMaterial();
  function add(shape,x,y,z,w,h,d,color,rx=0,ry=0,rz=0,bright=false){
    const k=shape+bright;
    if(!batch.has(k))batch.set(k,{shape,bright,items:[]});
    dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz);dummy.scale.set(w,h,d);dummy.updateMatrix();
    batch.get(k).items.push([dummy.matrix.clone(),color]);
  }
  const box=(...v)=>add('box',...v),cyl=(...v)=>add('pole',...v),ball=(...v)=>add('ball',...v);
  const shine=(x,y,z,w,h,d,c)=>box(x,y,z,w,h,d,c,0,0,0,true);
  function bake(parent){
    for(const {shape,bright,items} of batch.values()){
      const obj=new T.InstancedMesh(geo[shape],bright?flat:shape==='deck'?air.boards:shape==='leaf'?foliage:skyline?far:lit,items.length);
      obj.castShadow=!skyline&&!bright&&shape!=='deck';
      obj.receiveShadow=!skyline&&!bright;
      items.forEach(([m,col],i)=>{obj.setMatrixAt(i,m);obj.setColorAt(i,scratch.set(col));});
      (parent||(neighbourhood?hood:city)).add(obj);
    }
    batch.clear();
  }
  const plane=(x,y,z,w,h,map,rx=0,ry=0,disc=false)=>{
    const mesh=new T.Mesh(disc?geo.circle:geo.plane,disc?new T.MeshStandardMaterial({map,roughness:.91}):new T.MeshBasicMaterial({map,side:T.DoubleSide}));
    mesh.receiveShadow=disc;mesh.position.set(x,y,z);mesh.rotation.set(rx,ry,0);mesh.scale.set(w,h,1);(neighbourhood?hood:roof).add(mesh);return mesh;
  };
  const skyTex=null;
  const sky=new T.Mesh(new T.SphereGeometry(128,64,32),new T.MeshBasicMaterial({map:skyTex,side:T.BackSide,fog:false}));
  sky.rotation.y=PI;scene.add(sky);
  const soft=texture(128,128,p=>{let g=p.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'white');g.addColorStop(.36,'#ffffff99');g.addColorStop(1,'#ffffff00');p.fillStyle=g;p.fillRect(0,0,128,128);});
  const air=atmosphere({scene,roof,sun,rim,hemi,renderer,soft});
  geo.deck=geo.box;
  const lift=lanterns(roof,soft);
  const pools=[],shadows=[];
  const halo=(x,y,z,w,h)=>pools.push([x,y,z,w,h]);
  const shade=(x,y,z,w,h)=>shadows.push([x,y,z,w,h]);
  function patches(list,light){
    const mat=new T.MeshBasicMaterial({map:soft,color:light?'#ffb148':'#190f27',transparent:true,opacity:light?.44:.78,depthWrite:false,blending:light?T.AdditiveBlending:T.NormalBlending});
    const obj=new T.InstancedMesh(geo.plane,mat,list.length);
    list.forEach(([x,y,z,w,h],i)=>{dummy.position.set(x,y,z);dummy.scale.set(w,h,1);dummy.rotation.set(-PI/2,0,0);dummy.updateMatrix();obj.setMatrixAt(i,dummy.matrix);});roof.add(obj);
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
      if(row===0){
        box(x,top,z,w+.13,.13,w+.13,'#73515e');
        box(x,top-1.24,z,w+.08,.09,w+.08,'#6c515d');
        if(j%3===1){
          const h=1.3+(j%4)*.18;
          cyl(x+.73,top+h*.5,z,.039,h,.039,'#281f34');
          for(let k=0;k<3;k++)box(x+.73,top+h-.12*k,z,.53-k*.11,.022,.026,'#261a2c',0,side);
        }
      }
      if(random()<.65){cyl(x,top+.48,z,.8,.95,.8,'#352b42');box(x,top+1,z,.85,.1,.85,'#483445');}
      for(let i=0;i<12;i++){
        let a=(i%4-1.5)*w*.21;
        if(random()<.34)continue;
        shine(x+a*dx-dz*(w/2+.02),top-.65-Math.floor(i/4)*1.36,z+a*dz+dx*(w/2+.02),s%2?.04:.36,.43,s%2?.36:.04,random()<.67?['#ffd49c','#dd9881','#ffc787'][i%3]:'#bd8b75');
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
  skyline=false;
  // Continuous traversable ramp to the upper deck. Height is shared with ray picking.
  box(0,-.31,0,30,.54,24,'#261c35');
  for(let i=0;i<34;i++){
    const z=11.75-i*.5;
    add('deck',0,-.04,z,30,.08,.487,['#98694e','#ad7959','#a07152'][i%3]);
    for(let x=-14+(i%3)*2;x<15;x+=6)box(x,.002,z,.013,.004,.48,'#422e40');
  }
  box(0,.5,-9.5,30,1.12,5,'#463045');
  for(let i=0;i<10;i++)add('deck',0,1.06,-7.25-i*.5,30,.08,.49,'#b98465');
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
      add('leaf',x+Math.cos(a)*r*s,y+1.08*s,z+Math.sin(a)*r*s,.29*s,l*s,.62*s,
        ['#23745a','#4c9761','#285a45','#89ac56'][j%4],.21+random()*.46,PI/2-a,0);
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
    const lights=[];let prevY=6.3;
    for(let i=1;i<=36;i++){
      const x=-15+i*30/36, y=4.19+2.11*(x/15)**2;
      box(x-15/36,(prevY+y)/2,z,.86,.027,.027,'#251a2c',0,0,Math.atan2(y-prevY,30/36));prevY=y;
      cyl(x,y-.077,z,.07,.18,.07,'#4f3034');
      add('ball',x,y-.218,z,.153,.191,.153,'#fff3af',0,0,0,true);
      lights.push(new V(x,y-.218,z));
      if(i%3===0)halo(x,height(z)+.02,z,4.4,3);
    }
    bake();strands.push({z,pieces:[...city.children.slice(start),air.bulbs(lights)]});
  }
  bake();patches(pools,true);patches(shadows,false);
  // A miniature lookout for each show the player has heard. They stand on
  // the far rail so the walking and Kite Run paths remain unobstructed.
  const souvenirs=trips.map((trip,i)=>{
    const group=new T.Group(),x=(i-1)*3.46,z=-11.81,y=2.26;
    roof.add(group);
    cyl(x,y,z,1.09,.13,1.09,trip.color);
    if(i===0){
      for(let j=0;j<4;j++)cyl(x,y+.16+j*.207,z,.47-j*.044,.217,.47-j*.044,j%2?'#e05e4b':'#fff5ce');
      shine(x,y+1.04,z,.29,.28,.29,'#ffe492');
      add('spike',x,y+1.27,z,.59,.25,.59,'#d74e38');
    }else if(i===1){
      for(let j=0;j<3;j++){
        const d=1-j*.22;
        add('spike',x,y+.44+j*.35,z,d,.79,d,'#3c9290');
        add('spike',x,y+.58+j*.35,z,d*.78,.59,d*.78,'#d5f9ff');
      }
    }else{
      box(x,y+.65,z,.51,.92,.51,'#ffaf57',0,0,0,true);
      for(const k of [-1,1]){
        box(x,y+.64+k*.48,z,.66,.13,.66,'#ae5347');
        for(const j of [-1,1])box(x+.253*j,y+.66,z+k*.253,.049,1,.049,'#8c4242');
      }
      add('spike',x,y+1.31,z,.78,.32,.78,'#e07544');
    }
    bake(group);group.visible=false;return group;
  });
  const trail=new T.InstancedMesh(geo.ball,new T.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.9}),42);
  scene.add(trail);trail.frustumCulled=false;trail.count=0;
  let footsteps=[],lastStep=0,lastLand='';
  function track(me,now,pos,motion,board){
    const land=zone(pos.z);
    if(!motion||board||me.ride||!me.trail||me.concert||lastLand!==land){
      trail.count=0;footsteps.length=0;lastLand=land;return;
    }
    if(me.walking&&now-lastStep>65){
      lastStep=now;
      footsteps.push({x:pos.x,z:pos.z,time:now});
    }
    const span=me.trail.level===3?1240:me.trail.level===2?900:625;
    footsteps=footsteps.filter(s=>now-s.time<span);
    trail.count=0;trail.material.color.set(me.trail.color);
    for(const v of footsteps){
      const f=(now-v.time)/span;
      for(const sign of [-1,1]){
        dummy.position.set(v.x+sign*(.13+.17*f)*Math.cos(f*3),height(v.z)+(inTown(v.z)?.2:.083)+f*.53,v.z+.18*sign*Math.sin(f*4));
        dummy.scale.setScalar((.081+.026*me.trail.level)*(1-f));dummy.rotation.set(0,0,0);dummy.updateMatrix();trail.setMatrixAt(trail.count++,dummy.matrix);
      }
    }
    if(trail.count)trail.instanceMatrix.needsUpdate=true;
  }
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
  const allSites=[...sites,...places,...river.sites,...trips.flatMap(t=>t.sites)];
  const placeTags=allSites.map(s=>{
    const node=tag('place');node.onclick=()=>canvas.dispatchEvent(new CustomEvent('visit',{detail:s.id}));return node;
  });
  const actors=[];
  const shadowMat=new T.MeshBasicMaterial({map:soft,color:'#1b142a',transparent:true,opacity:.75,depthWrite:false});
  const cloth=new T.MeshStandardMaterial({roughness:.86});
  // Animate local skeletons, then upload their parts in batches across all six seats.
  const bodyMeshes={};
  for(const k of ['round','box','ball','pole']){
    const mesh=new T.InstancedMesh(geo[k],cloth,6*96);
    mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(mesh);bodyMeshes[k]=mesh;
  }
  function actor(look,avatar){
    const built=rig(look,avatar);
    const shadow=new T.Mesh(geo.plane,shadowMat);shadow.rotation.x=-PI/2;shadow.scale.set(1.6,1.03,1);scene.add(shadow);
    return {look,...built,key:JSON.stringify(avatar),shadow,name:tag('person'),yaw:null};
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
  const next=new V(),focus=new V(),smoothCam=new V(),smoothAim=new V();
  let follow=false;
  const rides=[],materials=new Map();
  function vehicle(index,kind){
    let item=rides[index];
    if(item?.kind===kind)return item;
    if(item)scene.remove(item);
    const g=rides[index]=new T.Group();g.kind=kind;scene.add(g);
    const part=(key,col,x,y,z,w,h,d,rz=0,rx=0)=>{
      const id=col+(index===6?'ghost':'');
      if(!materials.has(id))materials.set(id,new T.MeshLambertMaterial({color:index===6?'#75ffcf':col,transparent:index===6,opacity:index===6?.4:1}));
      const obj=new T.Mesh(geo[key],materials.get(id));obj.castShadow=obj.receiveShadow=index!==6;obj.position.set(x,y,z);obj.rotation.set(rx,0,rz);obj.scale.set(w,h,d);g.add(obj);return obj;
    };
    const metal='#2b2532',blue='#31aba8',red='#c85232',gold='#ffda75';
    const wheel=(x,z,r,w)=>{
      part('pole',metal,x,r,z,2*r,w,2*r,PI/2);
      part('pole','#ccbca3',x,r,z,r*1.28,w+.04,r*1.28,PI/2);
      part('pole',metal,x,r,z,r*.65,w+.062,r*.65,PI/2);
    };
    if(kind===3){
      part('round',red,0,.58,0,1.68,.72,3.24);
      part('round','#29364a',0,1.1,-.19,1.43,.861,1.86);
      part('round',red,0,1.548,-.19,1.48,.135,1.82);
      part('round',metal,0,.46,1.58,1.31,.218,.12);
      for(const i of [-1,1]){
        for(const j of [-1,1]){
          wheel(.8*i,.99*j,.343,.2);
          part('box',j>0?gold:'#ff5942',.53*i,.715,1.613*j,.37,.18,.047);
        }
        part('box',red,.719*i,1.193,-.18,.068,.723,.118);
        part('round',metal,.81*i,1.11,.62,.24,.157,.197);
      }
    }else{
      const cycle=kind===1,w=cycle?.085:.187;
      for(const i of [-1,1])wheel(0,i*.727,.347,w);
      part('pole',blue,0,.58,.098,.1,1.32,.1,0,1.11);
      part('pole',blue,0,.8,.622,.084,.913,.084,0,-.25);
      part('pole',metal,0,.72,-.18,.077,.674,.077);
      part('round',metal,0,.94,-.173,.322,.159,.48);
      part('pole',metal,0,1.221,.51,.067,.735,.067,PI/2);
      if(!cycle){
        part('round',red,0,.774,.158,.465,.477,.653);
        part('round',metal,0,.474,0,.431,.352,.603);
        part('ball',gold,0,1.056,.766,.269,.269,.116);
      }
    }
    return g;
  }
  const gate=new T.Mesh(new T.RingGeometry(3.78,4,36),new T.MeshBasicMaterial({color:'#ffda67',side:T.DoubleSide}));
  gate.rotation.x=-PI/2;scene.add(gate);
  const rainPoints=new T.BufferGeometry(),rainPos=new Float32Array(6*690);
  for(let j=0;j<rainPos.length;j+=6){
    rainPos[j]=(random()-.5)*21;rainPos[j+1]=(random()-.5)*21;rainPos[j+2]=(random()-.5)*21;
  }
  rainPoints.setAttribute('position',new T.BufferAttribute(rainPos,3));
  const rain=new T.LineSegments(rainPoints,new T.LineBasicMaterial({color:'#c8e2ff',transparent:true,opacity:.33,depthWrite:false}));
  rain.frustumCulled=false;scene.add(rain);
  const resortCache=new Map();
  let activeTrip,stage;
  let climate='sunset',clouds=false;
  function weather(hour,wet){
    climate=hour;clouds=wet;
    air.weather(hour,wet);
    sky.visible=!!stage;
    if(sky.material.map!==(stage?.sky||skyTex)){
      sky.material.map=stage?.sky||skyTex;sky.material.needsUpdate=true;
    }
    if(stage){
      scene.fog.color.set(stage.fog);scene.fog.density=.011;
      sun.intensity=stage.sun;rim.intensity=1.18;
      sky.material.color.set('#ffffff');rain.visible=false;
    }
  }
  weather('sunset',false);
  function snapshot(){
    renderer.render(scene,cam);
    const out=document.createElement('canvas'),scale=Math.min(1,1200/Math.max(canvas.width,canvas.height));
    out.width=canvas.width*scale;out.height=canvas.height*scale;
    out.getContext('2d').drawImage(canvas,0,0,out.width,out.height);
    return out.toDataURL('image/jpeg',.86);
  }

  let lastTime=0;
  function render(people,me,now,motion,board,target){
    const dt=Math.min(.12,Math.max(.001,(now-lastTime)*.001));lastTime=now;
    for(const r of rides)if(r)r.visible=false;
    gate.visible=!!me.gate;
    if(me.gate)gate.position.set(me.gate.x,.146,me.gate.z);
    if(me.ghost&&me.ride&&!board){
      const [,x,z,yaw]=me.ghost,g=vehicle(6,me.ride);g.visible=true;g.position.set(x,.14,z);g.rotation.y=yaw;
    }
    const pos=unpack(me.x,me.y),sin=Math.sin(yaw),cos=Math.cos(yaw);
    inDistrict=inTown(pos.z)&&!board;
    track(me,now,pos,motion,board);
    lift(board?null:me.lanterns,now,motion);
    souvenirs.forEach((g,i)=>{g.visible=!!me.keepsakes?.[i];});
    const trip=inDistrict?tripAt(pos.z):undefined;
    if(trip!==activeTrip){
      if(stage)stage.root.visible=false;
      activeTrip=trip;
      if(trip&&!resortCache.has(trip)){
        const model=(trip===river?riverArt:resort)(trip,{box,cyl,ball,add,shine,bake,texture,soft});
        scene.add(model.root);resortCache.set(trip,model);
      }
      stage=resortCache.get(trip);
      if(stage)stage.root.visible=true;
      weather(climate,clouds);
    }
    const show=!!(stage&&me.concert);
    if(stage){
      sky.material.color.set(show?(trip.id==='tide'?'#5240a2':'#7864ca'):'#ffffff');
      scene.fog.color.set(show?'#313769':stage.fog);
      sun.intensity=show?1.13:stage.sun;
      stage.animate(now,motion,me.musicNotes,show,pos,me.songTime);
    }
    if(inDistrict&&!trip&&!neighbourhood){
      neighbourhood=true;buildDistrict({add,box,ball,cyl,shine,bake,plane,texture});
    }
    roof.visible=!inDistrict;hood.visible=inDistrict&&!trip;
    const dist=radius*(cam.aspect<.7?1.08:1);
    if(board){
      cam.position.set(0,4.6,cam.aspect<.7?3.25:2.4);focus.set(0,.83,0);
    }else if(show&&me.cinema){
      const a=motion?.65*Math.sin(me.songTime*.00032):0;
      cam.position.set(Math.sin(a)*10.5,2.86+.71*Math.cos(a*3),trip.z+12.5+Math.cos(a)*10.5);
      focus.set(0,2.42,trip.z+12.5);
    }else if(skyView){
      cam.position.set(pos.x,3.3,pos.z);focus.set(pos.x-sin*10,4.3,pos.z-cos*10);
    }else{
      focus.set(pos.x-sin*1.44,height(pos.z)+1.36,pos.z-cos*1.44);
      next.set(sin*Math.cos(pitch),Math.sin(pitch),cos*Math.cos(pitch)).multiplyScalar(dist);
      cam.position.copy(focus).add(next);
      // Keep the camera above furniture and railings when looking down the ramp.
      cam.position.y=Math.max(cam.position.y,height(cam.position.z)+1.72);
    }
    if(inDistrict&&!(show&&me.cinema)){
      // Raise the camera above any intervening building.
      for(const [x,z,w,h] of trip?.blocks??blocks){
        if(z===54)continue;
        for(let step=1;step<=14;step++){
          const f=step/14;
          if(Math.abs(pos.x+(cam.position.x-pos.x)*f-x)<w-.22&&Math.abs(pos.z+(cam.position.z-pos.z)*f-z)<h-.22){
            cam.position.set(pos.x+sin*.65,Math.max(11,dist),pos.z+cos*.65);
            focus.set(pos.x,1,pos.z);break;
          }
        }
      }
    }
    const free=!show&&!skyView&&!board&&motion;
    if(free&&follow&&smoothCam.distanceToSquared(cam.position)<10){
      const blend=1-Math.exp(-dt*18);
      smoothCam.lerp(cam.position,blend);smoothAim.lerp(focus,blend);
      cam.position.copy(smoothCam);focus.copy(smoothAim);
    }else {smoothCam.copy(cam.position);smoothAim.copy(focus);}
    follow=free;
    cam.lookAt(focus);cam.updateMatrixWorld();sky.position.copy(cam.position);
    if(motion)breeze.value+=dt*(clouds?3.4:1.43);
    const rainAmount=air.tick(dt,motion,pos,cam,stage,inDistrict);
    rain.visible=!stage&&rainAmount>.04;
    if(rain.visible){
      rain.material.opacity=.39*rainAmount;rain.position.copy(cam.position);
      for(let j=0;j<rainPos.length;j+=6){
        if(motion){
          rainPos[j+1]-=dt*9.2;rainPos[j]-=dt*1.27;
          if(rainPos[j+1]<-10.5){rainPos[j+1]+=21;rainPos[j]+=2.9;}
        }
        rainPos[j+3]=rainPos[j]+.024;rainPos[j+4]=rainPos[j+1]+.174;rainPos[j+5]=rainPos[j+2];
      }
      rainPoints.attributes.position.needsUpdate=true;
    }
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
    for(let i=0;i<allSites.length;i++){
      const s=allSites[i],d=Math.hypot(s.x-pos.x,s.z-pos.z);
      if(trip&&s.index!==undefined){
        label(placeTags[i],s.x,s.y+1.44,s.z,!show&&trip.sites.includes(s)&&d>4.4&&d<34?(me.musicNotes?.[s.index]?'✓ ':'')+s.title:'');
      }else if(!board)label(placeTags[i],s.x,height(s.z)+s.y+.52,s.z,inDistrict===inTown(s.z)&&!target&&!skyView&&d>(inDistrict?17:3.7)&&d<(inDistrict?44:15)&&!behindWall(s.x,s.z,s.y+.52)?s.title:'');
    }
    for(const m of Object.values(bodyMeshes))m.count=0;
    for(let i=0;i<6;i++){
      let a=actors[i];const p=people[i];
      if(!p||skyView&&p===me||!board&&zone(unpack(p.x,p.y).z)!==zone(pos.z)){
        if(a){a.name.hidden=true;a.shadow.visible=false;}continue;
      }
      if(!a||a.look!==p.look||a.key!==JSON.stringify(p.avatar)){
        if(a){scene.remove(a.shadow);a.name.remove();}
        a=actors[i]=actor(p.look,p.avatar);
      }
      let {x,z}=unpack(p.x,p.y);
      if(board){const angle=(p.seat-me.seat)*PI/3;x=-Math.sin(angle)*2.4;z=Math.cos(angle)*2.4;}
      const drive=inDistrict&&p.ride;
      const t=now*.009+i;
      const y=height(z)+(inDistrict?.12:0),dir=board?Math.atan2(-x,-z):p.angle??(p===me?0:Math.atan2(-x,-z));
      stepActor(a,p,people,x,y,z,dir,now,dt,motion,board,drive,i);
      a.shadow.visible=true;a.shadow.position.set(x,y+.036,z);a.shadow.rotation.x=z<-5&&z>-7?-PI/2+Math.atan(.55):-PI/2;
      if(board&&p.throwEnd>now){
        const toss=clamp(1-(p.throwEnd-now)/415,0,1);
        a.arms[0].rotation.x=-1.58*Math.sin(toss*PI);
        a.elbows[0].rotation.x=-.82*Math.sin(Math.min(1,toss*1.64)*PI);
      }
      const kind=!board&&now<p.poseUntil?p.pose:show&&!p.walking?'dance':'';

      if(drive){
        const g=vehicle(i,p.ride);g.visible=true;g.position.set(x,y,z);g.rotation.y=a.yaw;
        if(drive===3)a.body.position.y-=.6;
        else{
          a.body.position.y+=.155;
          a.arms[0].rotation.x=a.arms[1].rotation.x=-1.01;
          a.legs[0].rotation.x=-.63+(p.walking?.29*Math.sin(t):0);
          a.legs[1].rotation.x=-.63-(p.walking?.29*Math.sin(t):0);
          a.top.rotation.x=.17;
        }
      }else if(kind==='sit'){
        a.legs[0].rotation.x=a.legs[1].rotation.x=-PI/2;a.knees[0].rotation.x=a.knees[1].rotation.x=1.46;a.body.position.y-=.31;a.top.rotation.x=-.13;
      }else if(kind==='dance'||kind==='celebrate'){
        const beat=motion?Math.sin(t*1.22):.42;
        a.top.rotation.z=beat*.27;a.arms[0].rotation.z=-1.9+beat*.56;a.arms[1].rotation.z=1.9+beat*.56;
        a.body.position.y+=Math.abs(beat)*.158;
      }else if(kind==='jump'&&motion){
        a.body.position.y+=.78*Math.sin(PI*(p.poseUntil-now)/700);a.arms[0].rotation.z=-2.5;a.arms[1].rotation.z=2.5;
      }else if(kind==='clap'){
        for(let j=0;j<2;j++){a.arms[j].rotation.x=-1.26;a.arms[j].rotation.z=(j?-1:1)*(.32+(motion?.22*Math.sin(t*2):.18));}
      }else if(kind==='salute'||kind==='chai'){a.arms[1].rotation.x=-2.25;a.arms[1].rotation.z=-.31;}
      else if(kind==='wave')a.arms[1].rotation.z=2.4+(motion?.4*Math.sin(t):0);
      a.body.updateMatrixWorld(true);
      if(drive!==3)for(const [part,color,kind] of a.parts){
        const m=bodyMeshes[kind];m.setMatrixAt(m.count,part.matrixWorld);m.setColorAt(m.count++,color);
      }
      const style='person'+(p===me?' mine':'')+(p.until>now?' speech':'');
      if(a.name.className!==style)a.name.className=style;
      if(show&&me.cinema)a.name.hidden=true;else if(!board)label(a.name,x,y+2.26*a.size,z,behindWall(x,z,y+2.26)?'':p.until>now?p.bubble:p.name);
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
    if(inDistrict){
      if(activeTrip){
        const limit=activeTrip.limit||32;
        if(pick.ray.intersectPlane(surfaces[0],v))return {x:clamp(v.x,-limit,limit),z:clamp(v.z,activeTrip.z-limit,activeTrip.z+limit)};
        return null;
      }
      if(pick.ray.intersectPlane(surfaces[0],v))return {x:v.x,z:clamp(v.z,33,231)};
      return null;
    }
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
  return {render,point,weather,snapshot,readPhoto,get yaw(){return yaw;},get sky(){return skyView;},
    reset(){follow=false;yaw=0;pitch=.304;radius=8.72;skyView=false;},
    skyline(){skyView=!skyView;yaw=0;},
    rotate(dx,dy){yaw-=dx*.008;pitch=clamp(pitch+dy*.005,.15,1.2);},
    zoom(scale){radius=clamp(radius*scale,4.1,15.5);},
    resize(quality){
      air.quality(quality);
      const maxPixels=quality==='ultra'?3100000:quality==='eco'?700000:1700000;
      renderer.setPixelRatio(Math.min(devicePixelRatio,quality==='eco'?1:quality==='ultra'?2.5:1.8,Math.sqrt(maxPixels/(innerWidth*innerHeight))));
      renderer.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;
      cam.fov=cam.aspect<.7?61:53;cam.updateProjectionMatrix();
    }};
}

// A navigable full-roof plan on devices where hardware WebGL2 is unavailable.
export function mapView(canvas){
  const c=canvas.getContext('2d');let scale,sky=false,district=false,trip;
  return {yaw:0,get sky(){return sky;},reset(){sky=false;},rotate(){},zoom(){},skyline(){sky=!sky;},
    resize(){canvas.width=innerWidth;canvas.height=innerHeight;scale=Math.min(innerWidth/32,innerHeight/32);},
    point(x,y){return {x:(x-innerWidth/2)/scale,z:(y-innerHeight/2)/scale+(trip?.z??(district?132:0))};},
    render(people,me,now,motion,board,target){
      c.fillStyle='#17162d';c.fillRect(0,0,innerWidth,innerHeight);
      const loc=unpack(me.x,me.y);
      trip=tripAt(loc.z);district=inTown(loc.z);scale=Math.min(innerWidth,innerHeight)/(trip===river?280:trip?77:district?215:32);
      c.save();c.translate(innerWidth/2,innerHeight/2);c.scale(scale,scale);
      if(trip){
        c.translate(0,-trip.z);c.fillStyle=trip.bg;const l=trip.limit||32;c.fillRect(-l,trip.z-l,2*l,2*l);
        c.font='bold 2px sans-serif';c.textAlign='center';
        for(const s of trip.sites){c.fillStyle=trip.color;c.fillRect(s.x-1,s.z-1,2,2);c.fillStyle='white';c.fillText(s.title,s.x,s.z-2);}
      }else if(district){c.translate(0,-132);c.fillStyle='#365343';c.fillRect(-100,32,200,200);
        c.font='bold 4px sans-serif';c.fillStyle='white';c.textAlign='center';for(const s of places)c.fillText(s.title,s.x,s.z);}

      c.fillStyle='#774e47';c.fillRect(-15,-12,30,24);
      c.fillStyle='#975658';c.fillRect(-15,-12,30,5);
      c.fillStyle='#342235';for(const [x,z,w,h] of rects)c.fillRect(x-w,z-h,w*2,h*2);
      c.textAlign='center';c.font='bold .82px sans-serif';c.fillStyle='white';
      for(const s of sites)c.fillText(s.title,s.x,s.z);
      for(const a of people){
        const {x,z}=unpack(a.x,a.y);if(zone(z)!==zone(loc.z))continue;c.fillStyle=palettes[a.look];c.beginPath();c.arc(x,z,trip?1.05:district?2.45:.52,0,TAU);c.fill();
        if(trip)c.font='bold 2px sans-serif';c.fillText(a.until>now?a.bubble:a.name,x,z-.65);
      }
      if(target){c.fillStyle='#ffcd58';c.font='2.5px sans-serif';c.fillText('◆',target.x,target.z+.75);}
      c.restore();c.fillStyle='white';c.textAlign='center';c.fillText('Map mode · WebGL 2 unavailable',innerWidth/2,83);
    }};
}
