import * as T from './three.js';
const tau=2*Math.PI;
export function resort(t,{box,cyl,ball,add,shine,bake,texture,soft}){
  const bay=t.id==='tide',ice=t.id==='frost',desert=!bay&&!ice;
  const root=new T.Group();root.position.z=t.z;
  let seed=t.z*17;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const pick=list=>list[Math.floor(random()*list.length)];
  const bright=(x,y,z,s,c)=>add('ball',x,y,z,s,s,s,c,0,0,0,true);
  const cone=(x,y,z,w,h,d,c)=>add('spike',x,y,z,w,h,d,c);
  const wood=ice?'#754341':'#9f5334',gold='#ffd077',ink='#332c48';
  const mesh=(g,m,x,y,z)=>{
    const o=new T.Mesh(g,m);root.add(o);o.position.set(x,y,z);return o;
  };
  const lamp=(x,z,h=2.7)=>{
    cyl(x,h/2,z,.1,h,.1,ink);shine(x,h,z,.34,.56,.34,'#ffe098');
    cone(x,h+.41,z,.67,.32,.67,ink);cyl(x,h-.3,z,.5,.075,.5,wood);
  };
  const skies=bay?['#0a5c9f','#53ced5','#ffdfaa','#ff9e76']:ice?['#081028','#233b75','#6faadc','#ffb59f']:['#180f39','#6c3679','#f8846d','#ffc987'];
  const sky=texture(1536,768,(c,w,h)=>{
    const g=c.createLinearGradient(0,100,0,405);
    [0,.56,.88,1].forEach((v,i)=>g.addColorStop(v,skies[i]));
    c.fillStyle=g;c.fillRect(0,0,w,h);
    for(let j=0;j<1250;j++){
      c.globalAlpha=random()*.94;c.fillStyle='#fff8cc';
      const x=random()*w,y=random()*345;
      if(!bay)c.fillRect(x,y,j%10?1:2,j%10?1:2);
      if(j<100){c.globalAlpha=bay?.2:.064;c.beginPath();c.ellipse(x,315+random()*60,random()*95,random()*3,0,0,tau);c.fill();}
    }
    c.globalAlpha=1;
    for(let j=0;j<4;j++){
      const x=w*(.22+j*.25),y=326+10*(j%2);
      const glow=c.createRadialGradient(x,y,8,x,y,74);glow.addColorStop(0,'#fff1bdab');glow.addColorStop(1,'#ffe4b400');
      c.fillStyle=glow;c.fillRect(x-75,y-75,150,150);c.fillStyle='#fff3ce';c.beginPath();c.arc(x,y,bay?12:7,0,tau);c.fill();
    }
  });
  // A single tiled ground texture keeps footprints, tracks and grains readable at phone resolution.
  const ground=texture(512,512,(c,w,h)=>{
    c.fillStyle=bay?'#f1c18b':ice?'#c6dcff':'#d8814f';c.fillRect(0,0,w,h);
    for(let j=0;j<3800;j++){
      c.fillStyle=j%2?'#ffefce39':'#6147731b';c.fillRect(random()*w,random()*h,random()*5,1+random()*2);
    }
    for(let j=0;j<60;j++){
      const x=random()*416,y=random()*480;c.fillStyle='#fff7dc26';c.beginPath();
      c.ellipse(x+35,y+10,random()*35,random()*3,random()*.18,0,tau);c.fill();
    }
  });
  ground.wrapS=ground.wrapT=T.RepeatWrapping;ground.repeat.set(9,9);
  const floor=mesh(new T.PlaneGeometry(67,67),new T.MeshLambertMaterial({map:ground}),0,.115,0);floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;
  const dunes=desert?'#bf5b4f':ice?'#728eb7':'#1b657c';
  for(let i=0;i<38;i++){
    const a=tau*i/38,d=60+random()*30,x=d*Math.sin(a),z=d*Math.cos(a);
    const h=ice?18+random()*35:desert?6+random()*13:2+random()*7;
    if(ice){
      const w=19+random()*30;
      cone(x,h*.5-2,z,w,h,w,dunes);cone(x,h*.84-1.95,z,w*.331,h*.32,w*.331,'#e7efff');
    }else ball(x,-3,z,30,h*2,27,dunes);
  }
  const glows=[];
  // Warm contact shadows and local pools of light. Two draw calls for the whole stage.
  const pools=[],shadows=[];
  function patch(points,bright){
    const m=new T.MeshBasicMaterial({map:soft,color:bright?'#ffc376':'#291a45',transparent:true,opacity:bright?.76:.8,depthWrite:false,blending:bright?T.AdditiveBlending:T.NormalBlending});
    const geom=new T.PlaneGeometry(),draw=new T.InstancedMesh(geom,m,points.length),d=new T.Object3D();
    points.forEach(([x,z,w,h],i)=>{d.position.set(x,bright?.154:.145,z);d.rotation.set(-Math.PI/2,0,0);d.scale.set(w,h,1);d.updateMatrix();draw.setMatrixAt(i,d.matrix);});
    root.add(draw);
  }
  function pine(x,z,k){
    cyl(x,1.3*k,z,.45*k,2.6*k,.45*k,wood);
    for(let j=0;j<3;j++){
      const d=(3.34-j*.58)*k,y=(2+j*1.34)*k;
      cone(x,y,z,d,3.3*k,d,'#185663');cone(x,y+.44*k,z,d*.86,2.69*k,d*.86,'#ecf4ff');
    }
  }
  function palm(x,z,k){
    cyl(x,k*2.45,z,k*.37,k*5,k*.37,'#955232',0,0,.08);
    for(let i=0;i<9;i++){
      const a=tau*i/9;
      add('ball',x-.4*k+Math.cos(a)*k*1.1,k*(4.97+(i%3)*.22),z+Math.sin(a)*k*1.1,k*3.26,k*.27,k*.78,i%2?'#218870':'#459443',0,-a,.17-(i%3)*.27);
    }
    for(let j=0;j<3;j++)ball(x-j*.29,4.66*k,z+.15*j,.39,.49,.39,'#773c37');
  }
  function tower(x,z,s){
    const c='#b35c40';
    cyl(x,3.8*s,z,4.65,7.6*s,4.65,c);
    for(const y of [.55,6.2,7.3])cyl(x,y*s,z,4.9,.34,4.9,'#f59b59');
    for(let j=0;j<12;j++){
      const a=tau*j/12,dx=Math.cos(a),dz=Math.sin(a);
      box(x+dx*2.1,7.9*s,z+dz*2.1,.65,.94,.65,c,0,-a);
      if(j%2===0)shine(x+dx*2.29,5.2*s,z+dz*2.29,.39,.78,.39,'#ffdc7b');
    }
    cyl(x,8.37*s,z,.11,2*s,.11,wood);box(x+.65,9*s,z,1.4,.64,.075,'#4acbbb');
  }
  const tree=bay?palm:ice?pine:tower;
  for(let j=0;j<4;j++){
    const [x,zz]=t.blocks[5+j],z=zz-t.z;
    if(bay&&j===0){
      for(let n=0;n<5;n++)cyl(x,1.51+2.76*n,z,4.7-n*.47,2.78,4.7-n*.47,n%2?'#d3423c':'#fff2d4');
      cyl(x,13.9,z,4.25,.42,4.25,ink);shine(x,15,z,1.74,2,1.74,'#fff3ab');cone(x,16.4,z,4.6,1.7,4.6,'#b23532');
    }else if(desert)tower(x,z,1.4);
    else{
      box(x,1.71,z,6.58,3.26,5.42,ice?wood:'#219695');
      for(const side of [-1,1]){
        box(x+side*1.88,4.35,z,4.8,.36,6.41,ice?'#edfcff':'#de584a',0,0,-side*.55);
        for(const face of [-1,1])shine(x+side*2,1.87,z+face*2.73,1.27,1.35,.04,'#ffcf78');
      }
      box(x,1.48,z+2.74,1.36,2.83,.1,ink);
      tree(x-3,z-2.56,.91);lamp(x-3,z+3);
    }
  }
  if(ice)for(let i=0;i<108;i++){
    const a=i*tau/108,r=(34.5+random()*9)/Math.max(Math.abs(Math.sin(a)),Math.abs(Math.cos(a)));
    pine(Math.sin(a)*r,Math.cos(a)*r,.7+random()*.94);
  }
  if(bay){
    for(const x of [-31,31])for(let i=-2;i<=2;i++)palm(x,i*11,.81+random()*.65);
    for(let i=0;i<9;i++){
      const x=-40+i*10,z=-43-(i%2)*9;
      ball(x,.12,z,5,1.21,2,wood);cyl(x,2.34,z,.09,5,.09,wood);
      for(let j=0;j<9;j++)box(x+1-j*.107,1+j*.43,z,2.14-j*.21,.44,.09,i%2?'#fffbe0':'#ff7450');
    }
  }
  if(desert)for(const s of [-1,1]){
    for(let j=-1;j<=1;j++){tower(j*24,36*s,.84);tower(s*36,j*24,1.1);}
    for(let i=-7;i<=7;i++){
      if(Math.abs(i)<2)continue;
      box(i*4,2.5,36*s,4.1,5,1.9,'#be5b44');box(i*4,5.47,36*s,2,.96,1.9,'#dc7854');
      box(36*s,2.56,i*4,2,5.1,4.1,'#b05b40');
    }
    box(0,7,36*s,11.4,2,2,'#e68152');
    for(const k of [-1,1])tower(k*5,36*s,1.31);
  }
  // Frames and skyline landmarks vary by destination. All uprights have footprints.
  for(const [xx,zz,w,h] of t.blocks){
    shadows.push([xx,zz-t.z,w*3.62,h*3.56],[xx+.76,zz-t.z-.46,w*3.69,h*2.74]);
  }
  for(const [x,z] of [[-5,4],[5,4],[-9,-9],[8,-11]]){
    if(bay){
      palm(x,z,1.07);
      for(let j=0;j<8;j++){
        const a=tau*j/8;
        add('ball',x+Math.cos(a)*.64,.58,z+Math.sin(a)*.64,1.45,.35,.54,j%2?'#297459':'#64ad5a',0,-a,.48);
        bright(x+Math.cos(a)*.81,.95,z+Math.sin(a)*.81,.22,j%3?'#ff8856':'#ffdd76');
      }
    }else if(ice){
      pine(x,z,1.29);
      for(let j=0;j<14;j++){const a=j*1.15;
        bright(x+Math.cos(a)*(1.95-j*.064),2+j*.25,z+Math.sin(a)*(1.95-j*.064),.157,j%3?'#ffd786':'#fffbe3');}
      ball(x,.22,z,2.43,.67,2.57,'#edfaff');
    }else{
      cyl(x,2.91,z,.83,5.75,.83,'#a84043');cyl(x,.45,z,2.1,.64,2.1,'#dc7942');
      for(const y of [1.1,4.81,5.56])cyl(x,y,z,1.07,.28,1.07,gold);
      ball(x,6,z,1.45,1.52,1.45,'#26aea5');cone(x,6.95,z,.64,1,.64,gold);
      for(let i=0;i<8;i++){
        const a=tau*i/8;
        const u=x+Math.cos(a)*.82,v=z+Math.sin(a)*.82;
        cyl(u,.89,v,.14,.84,.14,ink);bright(u,1.32,v,.33,'#ffda7b');
      }
    }
    pools.push([x,z,5,5]);
  }
  if(desert){
    box(0,5.42,4,10,.46,.75,'#ffb951');box(0,5.92,4,10,.66,.69,'#833547');
    for(let k=-8;k<=8;k++)box(.52*k,5.9,4.36,.34,.34,.04,k%2?'#46bdb1':gold,0,0,.78);
    for(let x=-4;x<=4;x+=8)box(x,4.74,4,2,.56,.65,'#e98441',0,0,x<0?-.82:.82);
  }
  for(const [lw,rw,z,top] of [[-5,5,4,4.86],[-9,8,-10,5.81]]){
    for(let j=0;j<28;j++){
      const k=(j+.5)/28,x=lw+k*(rw-lw),y=top-.91*Math.sin(k*Math.PI),w=(rw-lw)/28;
      box(x,y,z,w*1.12,.034,.05,ink,0,0,-.18*Math.cos(k*Math.PI));
      if(ice||j%2){
        const a=desert?.31:.17;
        cyl(x,y-.11,z,.025,.26,.025,ink);
        bright(x,y-.27,z,a,j%3?'#fff1ad':t.color);
      }else if(bay)add('spike',x,y-.24,z,.33,.5,.12,j%4?'#ff6454':'#fff7c3',Math.PI);
    }
  }
  if(ice){
    for(let k=-4;k<=4;k++){
      const x=k*8.4,y=13.2+Math.abs(k)*.31;
      box(x,y,-29,8.57,.08,.09,ink,0,0,k>0?.037:-.037);
      if(k%2===0)continue;
      cyl(x,y-.67,-29,.09,1.37,.09,ink);
      box(x,y-2.3,-29,2.62,2.27,2.45,'#dc5442');
      shine(x,y-1.96,-29,2.65,1.04,2.5,'#ffdd93');
      box(x,y-1.17,-29,2.7,.22,2.58,'#ffffff');
    }
  }
  // Ground inlays form a trail to each playable object.
  for(const s of t.sites){
    const x=s.x,z=s.z-t.z,c=s.index===3?gold:t.color;
    for(let j=1;j<16;j++)if(s.index!==3){
      const q=j/17;
      add('disc',x*q,.127,11+(z-11)*q,.31,.018,.31,j%3?wood:'#ffebad');
    }
    cyl(x,.23,z,2.6,.2,2.6,wood);cyl(x,.36,z,2.44,.1,2.44,c);
    if(s.index===0){
      for(const p of [-.8,.8])cyl(x+p,1.62,z,.11,2.67,.11,wood);
      box(x,2.87,z,2.13,.21,.22,wood);
      for(let j=0;j<5;j++)cyl(x-.6+j*.3,2-j*.07,z,.147,1.51+j*.13,.147,gold);
    }else if(s.index===1){
      for(let j=0;j<=7;j++)cyl(x-.8+j*.225,1.05+j*.073,z,j%7?.029:.155,1.4+j*.15,.096,j%7?gold:wood);
      box(x,2.26,z,2.21,.19,.24,wood,0,0,.329);
    }else if(s.index===2){
      for(let j=-1;j<=1;j++){
        cyl(x+j*.68,.86,z,.65,.95,.65,'#b34543');cyl(x+j*.68,1.38,z,.7,.13,.7,'#ffd889');
      }
    }else if(s.index===3){
      for(const i of [-1,1]){
        box(x+i*.88,1.1,z,.62,1.66,.72,ink);
        for(let n=0;n<2;n++)add('pole',x+i*.88,.8+n*.63,z+.378,.462,.06,.462,c,Math.PI/2);
      }
      for(let i=-2;i<=2;i++)shine(x+i*.21,1,z,.12,1.13-.24*Math.abs(i),.21,c);
    }else{
      cyl(x,1.11,z,.21,1.61,.21,ink);box(x,2.03,z,2.22,1.16,.16,ink);
      for(let i=0;i<3;i++)shine(x-.45+i*.45,2.05,z+.1,.29,.62,.05,c);
    }
    glows.push([x,z,c]);pools.push([x,z+1.1,5.8,5.8]);
  }
  for(const s of [-1,1]){
    for(let j=0;j<15;j++){
      const x=(j-7)*4.4;lamp(x,s*32,2.24);
      if(!bay&&j%2===0)tree(s*34,x,ice?1:.65);
    }
    for(let j=0;j<=12;j++)lamp(32*s,j*4.76-28.56,2.24);
  }
  for(let i=0;i<210;i++){
    const x=(random()-.5)*64,z=(random()-.5)*64;
    if(Math.abs(x)<3||Math.abs(z-11)<3)continue;
    ball(x,.135,z,.23+random()*.31,.09+random()*.16,.28,pick(ice?['#889ec4','#f4faff']:bay?['#ffeada','#d87967']:['#b55d48','#ffc288']));
  }
  if(bay){
    for(let i=0;i<18;i++){
      const a=-6.21+i*.73;
      box(0,.126,11+a,10.52,.018,.697,i%2?'#c5794c':'#d5905a');
      for(const k of [-1,1])box(4.85*k,.144,11+a,.07,.02,.07,wood);
    }
    for(const k of [-1,1])for(let j=0;j<4;j++)box(k*(1.79+j*.84),.149,11,.51,.02,2.47,j%2?'#1d897b':'#fff1af');
  }else{
    const mat=texture(512,512,(c,w,h)=>{
      c.translate(256,256);
      const colors=ice?['#275785','#cff1ff','#70dce0','#182f60']:['#862139','#ffbf65','#319c97','#441e38'];
      c.fillStyle=colors[0];c.fillRect(-256,-256,512,512);
      for(const r of [245,219,186,155,104,90]){
        c.beginPath();c.arc(0,0,r,0,tau);c.lineWidth=4;c.strokeStyle=colors[1];c.stroke();
      }
      for(let i=0;i<24;i++){
        c.rotate(tau/24);
        for(const [r,d,col] of [[231,9,1],[204,12,2],[134,28,i%2?2:1]]){
          c.save();c.translate(0,r);c.rotate(.7854);c.fillStyle=colors[col];c.fillRect(-d*.71,-d*.71,d*1.42,d*1.42);c.restore();
        }
      }
    });
    const rug=mesh(new T.CircleGeometry(5.48,64),new T.MeshLambertMaterial({map:mat}),0,.132,11);
    rug.rotation.x=-Math.PI/2;
  }
  patch(shadows,false);patch(pools,true);
  bake(root);
  // Instanced beach surf, snowfall or a lantern festival responds to the shared song.
  const sphere=new T.SphereGeometry(.5,8,6),dummy=new T.Object3D(),col=new T.Color();
  const particles=new T.InstancedMesh(desert?new T.BoxGeometry(1,1.4,1):sphere,new T.MeshBasicMaterial(),200);
  particles.frustumCulled=false;root.add(particles);
  const water=mesh(new T.CircleGeometry(113,64),new T.MeshBasicMaterial({color:bay?'#148ca2':ice?'#96bee9':'#ba684d'}),0,.042,0);
  water.rotation.x=-Math.PI/2;
  const tide={value:0};
  if(bay)water.material.onBeforeCompile=shader=>{
    shader.uniforms.tide=tide;
    shader.vertexShader='varying vec2 shore;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nshore=position.xy;');
    shader.fragmentShader='varying vec2 shore;uniform float tide;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float x=shore.x,y=shore.y;
      float ridge=sin(y*2.7+tide*1.92+sin(x*.32+tide))+sin(y*4.39+x*.42-tide*1.44);
      float coast=max(abs(x),abs(y))-33.5;
      float glint=smoothstep(1.32,2.,ridge);
      outgoingLight*=.75+.19*ridge;
      outgoingLight+=vec3(.38,.76,.8)*(.42*glint+.45*(1.-smoothstep(.1,1.,abs(coast+.41*ridge))));
      #include <opaque_fragment>`);
  };
  const pulse=glows.map(([x,z,c])=>{
    const o=mesh(new T.RingGeometry(1.35,1.5,36),new T.MeshBasicMaterial({color:c,transparent:true,side:T.DoubleSide}),x,.15,z);
    o.rotation.x=-Math.PI/2;return o;
  });
  const beads=Array.from({length:200},()=>[random(),random(),random()]);
  const lights=[];
  if(ice){
    for(let j=0;j<3;j++){
      const geom=new T.PlaneGeometry(108,13,44,1),uv=geom.attributes.position;
      const map=texture(256,128,(c,w,h)=>{
        const gradient=c.createLinearGradient(0,0,0,h);
        ['#61f8c100','#7bffe954','#61ffacca','#7effa500'].forEach((v,i)=>gradient.addColorStop([0,.62,.88,1][i],v));
        c.fillStyle=gradient;c.fillRect(0,0,w,h);
        for(let i=0;i<w;i++){c.fillStyle='rgba(24,90,160,'+random()*.26+')';c.fillRect(i,0,1,h);}
      });
      const o=mesh(geom,new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}),0,11+6*j,-34-9*j);
      o.frustumCulled=false;lights.push([o,uv]);
    }
  }
  if(bay){
    const lines=Array.from({length:15},(_,i)=>mesh(new T.RingGeometry(i*1.4+1,i*1.4+1.14,64),new T.MeshBasicMaterial({color:'#71fff4',side:T.DoubleSide,transparent:true}),0,.153,11));
    for(const line of lines)line.rotation.x=-Math.PI/2;
    lights.push(...lines);
  }
  const bursts=new T.InstancedMesh(sphere,new T.MeshBasicMaterial({fog:false}),168);
  bursts.frustumCulled=false;root.add(bursts);
  const lanternGlow=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({map:soft,transparent:true,opacity:.64,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}),200);
  lanternGlow.frustumCulled=false;root.add(lanternGlow);
  function animate(now,motion,notes,show,player,songTime){
    const clock=motion?songTime*.001:1;
    const step=Math.max(0,Math.floor(clock*4)%8);
    bursts.visible=show;
    if(show){
      for(let i=0;i<168;i++){
        const j=Math.floor(i/28),k=i%28;
        const age=(clock*.44+j*.19)%1,phase=Math.floor(clock*.44+j*.19);
        const a=k*tau/28,r=(1-(1-age)**3)*(2.2+j%3);
        const x=13*Math.sin(j*23+phase*2.8)+r*Math.sin(a),y=6.9+(j%3)*2+r*Math.cos(a)-age*age*2.4;
        dummy.position.set(x,y,-7-j*1.45);
        dummy.rotation.set(0,0,-a);dummy.scale.set(.13,.31,.12).multiplyScalar(1-age*.92);dummy.updateMatrix();
        bursts.setMatrixAt(i,dummy.matrix);bursts.setColorAt(i,col.set([t.color,'#ffd983','#ff9ab4'][j%3]));
      }
      bursts.instanceMatrix.needsUpdate=true;bursts.instanceColor.needsUpdate=true;
    }
    lanternGlow.visible=show||desert;
    const sec=motion?now*.001:1;
    for(let i=0;i<5;i++){
      const done=i<3?notes?.[i]:i===3&&notes?.every(Boolean);
      pulse[i].material.color.set(done?'#a0ff9b':i===3?gold:t.color);
      pulse[i].scale.setScalar(1+.08*Math.sin(sec*3+i)+(show?(Number(notes?.[i]?.[step]||0)*.155+.36):0));
    }
    if(ice)lights.forEach(([o,uv],j)=>{
      o.material.opacity=show?.94:.13;
      for(let i=0;i<uv.count;i++){
        const a=uv.getX(i)*.134+sec*.51+j;
        uv.setZ(i,Math.cos(a)*7);uv.setY(i,(i<45?6:-6)+Math.sin(a)*4+Math.sin(a*2)*2);
      }
      uv.needsUpdate=true;
    });
    if(bay)lights.forEach((o,i)=>{
      o.visible=show;o.material.opacity=.37+.27*Math.sin(sec*4-i);o.scale.setScalar(1+.2*Math.sin(sec-i*.15));
    });
    tide.value=motion?sec:0;
    water.material.color.set(show&&bay?'#14f9d8':bay?'#148ca2':ice?'#96bee9':'#ba684d');
    particles.count=motion?(show?200:ice?120:45):30;
    for(let i=0;i<particles.count;i++){
      const [a,b,c]=beads[i];
      let x,z,y,k;
      if(ice){
        x=player.x+(a-.5)*23+Math.sin(sec+b*8);z=player.z-t.z+(b-.5)*23;y=12*(1-(c+sec*.13)%1);k=show?.12:.053;
      }else if(desert){
        x=(a-.5)*47;z=(b-.5)*40;y=.35+20*((c+sec*.043)%1);k=show?.34:.14;
      }else{
        const r=show?4+(c*26+sec*3)%26:35+13*c;
        x=Math.sin(a*tau)*r;z=Math.cos(a*tau)*r+(show?11:0);y=.22+(show?b*6:.16)*(1+Math.sin(sec*3+a*20))*.5;k=show?.15:.43;
      }
      dummy.position.set(x,y,z);dummy.rotation.set(0,a*tau,0);dummy.scale.setScalar(k);dummy.updateMatrix();
      particles.setMatrixAt(i,dummy.matrix);particles.setColorAt(i,col.set(ice?'#e3faff':desert?(i%2?'#ffbd54':'#ff763b'):show?'#72fff4':'#b1fbfc'));
    }
      if(lanternGlow.visible){
        for(let i=0;i<particles.count;i++){
          particles.getMatrixAt(i,dummy.matrix);dummy.matrix.decompose(dummy.position,dummy.quaternion,dummy.scale);
          dummy.scale.multiplyScalar(desert?5.6:4);dummy.rotation.set(0,0,0);dummy.updateMatrix();
          lanternGlow.setMatrixAt(i,dummy.matrix);lanternGlow.setColorAt(i,col.set(ice?'#9ce8ff':desert?'#ff993b':'#55fdf6'));
        }
        lanternGlow.count=particles.count;lanternGlow.instanceMatrix.needsUpdate=true;lanternGlow.instanceColor.needsUpdate=true;
      }
    particles.instanceMatrix.needsUpdate=true;particles.instanceColor.needsUpdate=true;
  }
  return {root,sky,animate,fog:skies[2],sun:ice?1.18:bay?2.28:1.65};
}
