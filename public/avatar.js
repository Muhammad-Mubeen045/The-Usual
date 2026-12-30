import {nativePhoto} from './media.js';
import {palettes,clamp} from './space.js';
import * as T from './three.js';

export const skin=['#633825','#84472d','#a35b38','#b9754d','#d28b60','#e5a77f','#efbf9e','#f8d5b8'];
export const hair=['#201c24','#432a26','#663931','#9a6139','#dbaf6b','#aea6b6','#584399'];
export const defaults=i=>({tone:[4,2,5,3,6,1][i],hair:0,cut:i%4,beard:i===0?1:0,glasses:0,width:2,chin:2,eyes:2,nose:2,mouth:2,brows:2,build:2,height:2,top:0,extra:0});
import {valid,limits} from './styleData.js';
const bin=(x,offset,step)=>clamp(Math.round(2+(x-offset)/step),0,4);
let ready;
async function load(){
  const [api,{default:data}]=await Promise.all([import('./landmarks.js'),import('./weights.js')]);
  await api.tf.setBackend('cpu');await api.tf.ready();
  for(const [key,net] of [['tiny_face_detector',api.nets.tinyFaceDetector],['face_landmark_68_tiny',api.nets.faceLandmark68TinyNet]]){
    const [cfg,raw]=data[key];
    const buf=Uint8Array.from(atob(raw),v=>v.charCodeAt(0));
    net.loadFromWeightMap(api.tf.io.decodeWeights(buf.buffer,cfg));
  }
  return api;
}
function average(c,x,y,r){
  const sum=[0,0,0],d=c.getImageData(Math.round(x-r),Math.round(y-r),2*r,2*r).data;let n=0;
  for(let i=0;i<d.length;i+=4){if(!d[i+3])continue;n++;for(let j=0;j<3;j++)sum[j]+=d[i+j];}
  return sum.map(s=>s/Math.max(1,n));
}
function nearest(colors,sample){
  const delta=color=>sample.reduce((s,v,i)=>s+(v-parseInt(color.slice(1+2*i,3+2*i),16))**2,0);
  return colors.reduce((best,c,i)=>delta(c)<delta(colors[best])?i:best,0);
}
export async function fromPhoto(file,base){
  if(!file||file.size>10*1024*1024||!/^image\/(jpeg|png|webp)$/.test(file.type))throw Error('Pick a JPEG, PNG or WebP under 10 MB.');
  const pic=await createImageBitmap(file,{imageOrientation:'from-image'});
  const size=Math.min(1,720/Math.max(pic.width,pic.height));
  const canvas=document.createElement('canvas');
  canvas.width=Math.round(pic.width*size);canvas.height=Math.round(pic.height*size);
  const c=canvas.getContext('2d',{willReadFrequently:true});
  c.drawImage(pic,0,0,canvas.width,canvas.height);pic.close();
  try{
    const api=await (ready??=load().catch(e=>{ready=null;throw e;}));
    const found=await api.detectAllFaces(canvas,new api.TinyFaceDetectorOptions({inputSize:416,scoreThreshold:.35})).withFaceLandmarks(true);
    if(found.length!==1)throw Error(found.length?'Use a photo with only you in it.':'No clear face found. Use a well-lit front-facing selfie.');
    const pts=found[0].landmarks.positions;
    const dist=(i,j)=>Math.hypot(pts[i].x-pts[j].x,pts[i].y-pts[j].y);
    const w=dist(0,16),h=dist(27,8),r=Math.max(2,Math.round(.035*w));
    if(w<64||Math.abs(dist(0,30)-dist(16,30))>.29*w)throw Error('Move closer and look straight at the camera.');
    const sample=(i,j)=>average(c,(pts[i].x+pts[j].x)/2,(pts[i].y+pts[j].y)/2,r);
    const a=sample(2,31),b=sample(14,35),cheek=a.map((v,i)=>(v+b[i])/2);
    const t=average(c,pts[27].x,pts[27].y-.34*w,r*2);
    const color=nearest(hair,t);
    const side=average(c,pts[0].x-.05*w,pts[0].y+.28*w,r);
    const dark=side.reduce((s,v,i)=>s+Math.abs(v-hairRGB(color,i)),0)<100;
    const lower=sample(57,8);
    return {...base,tone:nearest(skin,cheek),hair:color,cut:dark?2:0,
      beard:lower[0]<cheek[0]*.62?1:0,width:bin(w/h,1.47,.085),chin:bin(dist(4,12)/w,.75,.04),
      eyes:bin(dist(39,42)/w,.22,.025),mouth:bin(dist(48,54)/w,.38,.032),
      brows:bin(dist(19,37)/w,.13,.02),nose:bin(dist(31,35)/w,.23,.022)};
  }finally{canvas.width=canvas.height=1;}
}
function hairRGB(idx,i){return parseInt(hair[idx].slice(i*2+1,i*2+3),16);}

// The editor and the world use the same joint positions and wardrobe.
export function rig(look,value,performing=false){
  const a=valid(value)?value:defaults(look),body=new T.Group(),parts=[];
  const face=skin[a.tone],h=hair[a.hair],jacket=palettes[look],jeans='#262a40',white='#fff1dd';
  function joint(parent,x,y,z){
    const j=new T.Group();j.position.set(x,y,z);parent.add(j);return j;
  }
  function part(group,x,y,z,w,h,d,color,kind='round'){
    const v=joint(group,x,y,z);v.scale.set(w,h,d);parts.push([v,new T.Color(color),kind]);return v;
  }
  const sphere=(...args)=>part(...args,'ball');
  const top=joint(body,0,.84,0),head=joint(top,0,.89,.025);
  const size=1+(a.height-2)*.044,wide=1+(a.build-2)*.069;body.scale.set(wide,size,wide);
  head.scale.set((1+.045*(a.width-2))/wide,1/size,1/wide);
  part(top,0,.318,0,.528,.65,.321,jacket);
  part(top,0,.01,0,.53,.067,.322,jacket);
  if(a.top===0||a.top===3){
    for(const side of [-1,1]){
      part(top,side*.168,.131,.163,.093,.018,.019,jeans).rotation.z=side*.75;
      sphere(top,side*.14,.603,.123,.248,.141,.146,jacket).rotation.z=side*.53;
    }
  }
  if(a.top===2)part(top,0,-.065,0,.595,.58,.39,jacket);
  if(a.top===0||a.top===3){
    part(top,0,.316,.16,.13,.6,.048,a.top===0?white:jeans);
    part(top,0,.59,-.08,.57,.232,.47,jacket);
    for(const s of [-1,1])part(top,s*.126,.496,.187,.018,.21,.018,white);
  }else for(let n=0;n<3;n++)part(top,0,.53-n*.084,.17,.025,.025,.02,white);
  part(top,0,.671,0,.19,.235,.203,face,'pole');
  sphere(head,0,.061,-.017,.49,.592,.466,face);
  const jaw=.395+.024*(a.chin-2);
  sphere(head,0,-.052,.026,jaw+.028,.384,.402,face);
  if(a.cut!==5){
    sphere(head,0,.262,-.062,.555,.335,.506,h);
    part(head,0,.16,-.143,.497,.349,.226,h);
    for(const s of [-1,1])part(head,s*.215,.141,-.022,.07,.226,.26,h);
    if(a.cut===2||a.cut===4){
      part(head,0,-.055,-.194,.564,.76,.27,h);
      for(const s of [-1,1])part(head,s*.243,-.048,-.022,.11,.724,.25,h);
      if(a.cut===4)sphere(head,0,.291,-.262,.38,.395,.394,h);
    }
    if(a.cut===1){
      part(head,0,.316,-.028,.565,.228,.546,jeans);
      part(head,0,.245,.224,.55,.047,.37,jacket);
    }else if(a.cut===3){
      for(let i=0;i<10;i++)sphere(head,.202*Math.cos(i*2.4),.297+.053*Math.sin(i*4),.172*Math.sin(i*2.4),.206,.226,.212,h);
    }else sphere(head,-.074,.249,.123,.389,.176,.198,h).rotation.z=.235;
  }
  if(a.beard===1||a.beard===2){
    sphere(head,0,-.155,.036,jaw+.01,a.beard===1?.189:.28,.38,h);
    for(const s of [-1,1])sphere(head,s*(jaw*.5-.024),-.077,.064,.081,.22,.262,h);
  }
  if(a.beard>=2)part(head,0,-.072,.232,.171,.034,.024,h);
  part(head,0,-.109,.229,.121+(a.mouth-2)*.017,.017,.018,'#733636');
  sphere(head,0,-.018,.222,.059+(a.nose-2)*.008,.082,.059,face);
  const arms=[],legs=[],knees=[],feet=[],eyes=[],elbows=[];
  for(const s of [-1,1]){
    const ex=s*(.092+.008*(a.eyes-2));
    for(const eye of [sphere(head,ex,.043,.211,.066,.049,.032,white),
      sphere(head,ex,.043,.232,.035,.041,.022,'#211a29'),sphere(head,ex-.006,.051,.242,.009,.009,.008,white)]){
      eye.userData.open=eye.scale.y;eyes.push(eye);
    }
    part(head,ex,.111+.011*(a.brows-2),.213,.097,.019,.023,h).rotation.z=-s*.11;
    sphere(head,s*.236,.009,-.012,.085,.142,.081,face);
    if(a.glasses){
      const col=a.glasses===2?'#16213a':'#483541';
      part(head,s*.105,.05,.249,.184,.123,.017,col);
      if(a.glasses===1)part(head,s*.105,.05,.261,.147,.089,.012,'#dcb897');
      else part(head,s*.12,.078,.263,.074,.01,.012,'#7390ab');
    }
    if(!performing){
      const arm=joint(top,s*.305,.54,0);arms.push(arm);
      part(arm,0,-.119,0,.185,.337,.218,jacket);
      const elbow=joint(arm,0,-.264,0);elbows.push(elbow);
      part(elbow,0,-.107,0,.157,.287,.183,a.top===1?face:jacket);
      part(elbow,0,-.226,.003,.164,.063,.176,a.extra===1&&s===-1?'#dea95b':jeans);
      sphere(elbow,0,-.326,.018,.131,.195,.156,face);
      sphere(elbow,-s*.047,-.306,.075,.052,.106,.068,face);
    }
    const leg=joint(body,s*.136,.83,0);legs.push(leg);
    const trousers=a.top===2?white:jeans;
    part(leg,0,-.156,0,.234,.445,.273,trousers);
    const knee=joint(leg,0,-.351,0);knees.push(knee);
    part(knee,0,-.137,0,.207,.391,.236,trousers);
    const foot=joint(knee,0,-.35,0);feet.push(foot);
    part(foot,0,.003,.054,.224,.169,.383,white);
    part(foot,0,-.083,.054,.234,.075,.397,'#bf9b8b');
    part(foot,0,.038,.132,.224,.043,.091,jacket);
    for(let lace=0;lace<2;lace++)part(foot,0,.085,.105+lace*.044,.129,.013,.02,white);
    if(a.extra===2)sphere(head,s*.248,.045,-.021,.138,.207,.203,jacket);
  }
  if(a.glasses)part(head,0,.063,.253,.07,.022,.026,jeans);
  if(a.extra===3)part(top,0,.314,-.232,.421,.556,.229,'#71413a');
  return {body,top,head,arms,legs,elbows,knees,feet,eyes,parts,size,part,joint,face,jacket,style:a};
}

export function studio({el,p,row,button,show,sheet,prefs,submit,tell,reset}){
  let look=prefs.look,draft=valid(prefs.avatar)?{...prefs.avatar}:defaults(look),angle=0,live=true,serial=0;
  const canvas=el('canvas','','mirror'),status=p('Choose a clear front-facing photo. Your 3D character is created on this device. Only the edited look is saved.');
  const controls=el('div','','custom'),buttons=el('div','','studioButtons'),upload=el('input');
  upload.type='file';upload.accept='image/jpeg,image/png,image/webp';upload.hidden=true;upload.id='selfie';
  const choose=button('Choose photo',async()=>{
    try{
      const task=nativePhoto();
      if(!task){upload.click();return;}
      const chosen=await task;if(live&&chosen)await generate(chosen);
    }catch(e){status.textContent=e.message;}
  },'teal');
  const portrait=el('canvas','','portraitCrop'),crop=el('div','','portraitTools');
  portrait.width=portrait.height=360;portrait.hidden=true;crop.hidden=true;
  let picture=null,scale=1,px=0,py=0,drag;
  const zoom=el('input');zoom.type='range';zoom.min='1';zoom.max='5';zoom.value='1';zoom.step='.05';zoom.setAttribute('aria-label','Zoom photo');
  const surface=portrait.getContext('2d');
  function drawCrop(){
    if(!picture)return;
    scale=Math.max(360/picture.width,360/picture.height)*Number(zoom.value);
    px=clamp(px,360-picture.width*scale,0);py=clamp(py,360-picture.height*scale,0);
    surface.drawImage(picture,px,py,picture.width*scale,picture.height*scale);
  }
  zoom.oninput=()=>{
    if(!picture)return;
    const k=Math.max(360/picture.width,360/picture.height)*Number(zoom.value)/scale;
    px=180-(180-px)*k;py=180-(180-py)*k;drawCrop();
  };
  portrait.onpointerdown=e=>{drag=[e.clientX,e.clientY,px,py];portrait.setPointerCapture(e.pointerId);};
  portrait.onpointermove=e=>{
    if(!drag||!portrait.hasPointerCapture(e.pointerId))return;
    px=drag[2]+(e.clientX-drag[0])*360/portrait.clientWidth;py=drag[3]+(e.clientY-drag[1])*360/portrait.clientHeight;drawCrop();
  };
  function discard(){
    picture?.close();picture=null;crop.hidden=portrait.hidden=true;surface.clearRect(0,0,360,360);
  }
  const retry=button('Make from crop',()=>portrait.toBlob(blob=>generate(blob,true),'image/jpeg',.96),'teal');
  crop.append(portrait,el('small','Drag to centre one face and adjust the zoom.'),zoom,retry,button('Discard photo',()=>{discard();status.textContent='Edit your look or choose another photo.';}));

  const ok=button('Wear this look',async()=>{if(await submit(look,{...draft},share.checked))sheet.close();},'gold');
  const share=el('input');share.type='checkbox';share.checked=prefs.shareStyle===true;share.disabled=!prefs.signedIn;
  const consent=el('label','','shareStyle');consent.append(share,prefs.signedIn?' Share my style with this account’s rooms':' Private on this device · Sign in to share a look');
  let renderer,model,scene,camera,lights=[],geometry,mat;
  try{
    renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
    renderer.setSize(660,372,false);
    scene=new T.Scene();camera=new T.PerspectiveCamera(31,660/372,.02,8);
    camera.position.set(0,1.59,2.45);camera.lookAt(0,1.535,0);
    const light=new T.DirectionalLight('#ffead7',2);light.position.set(2,3,4);
    scene.add(light,new T.HemisphereLight('#fff7ed','#e6c6ff',1.84));
    geometry={ball:new T.SphereGeometry(.5,26,16),round:new T.BoxGeometry(),box:new T.BoxGeometry(),pole:new T.CylinderGeometry(.5,.5,1,18)};
    mat=new T.MeshLambertMaterial({vertexColors:false});
  }catch{canvas.hidden=true;status.textContent='3D preview needs WebGL 2. Your look can still be saved.';}
  function clean(){
    if(model)scene.remove(model);
    for(const m of lights)m.dispose();lights=[];
  }
  function refresh(){
    if(!renderer||!live)return;
    clean();const a=rig(look,draft);
    model=new T.Group();scene.add(model);
    a.arms[0].rotation.z=-.11;a.arms[1].rotation.z=.11;
    a.body.updateMatrixWorld(true);
    for(const [part,color,kind] of a.parts){
      const material=mat.clone();material.color.copy(color);lights.push(material);
      const m=new T.Mesh(geometry[kind],material);m.applyMatrix4(part.matrixWorld);model.add(m);
    }
    model.rotation.y=angle;renderer.render(scene,camera);
  }
  const fields={cut:['Sweep','Cap','Long','Curls','Bun','Shaved'],beard:['Clean','Short','Full','Moustache'],glasses:['None','Frames','Shades'],top:['Hoodie','Shirt','Kurta','Jacket'],extra:['None','Watch','Headphones','Backpack']};
  function rebuild(){
    controls.replaceChildren();
    for(const [key,options] of Object.entries({Jacket:palettes,Skin:skin,Hair:hair})){
      const r=el('div','','tones');r.append(el('span',key));
      const prop=key==='Skin'?'tone':'hair';
      options.forEach((c,i)=>{
        const b=button((key==='Jacket'?look:draft[prop])===i?'✓':'',()=>{if(key==='Jacket')look=i;else draft[prop]=i;rebuild();},'tone');
        b.setAttribute('aria-label',key+' '+(i+1));b.style.background=c;r.append(b);
      });controls.append(r);
    }
    const grid=el('div','','sliders');
    for(const [prop,label] of Object.entries({cut:'Haircut',beard:'Facial hair',glasses:'Glasses',top:'Outfit',extra:'Accessory',height:'Height',build:'Build',width:'Face width',chin:'Jaw',eyes:'Eye spacing',nose:'Nose',mouth:'Smile width',brows:'Brows'})){
      const l=el('label',label),field=el(fields[prop]?'select':'input');
      if(fields[prop])fields[prop].forEach((s,i)=>field.add(new Option(s,i)));
      else{field.type='range';field.min=0;field.max=limits[prop];}
      field.value=draft[prop];field.oninput=()=>{draft[prop]=Number(field.value);controls.querySelector('.codeLook').textContent='Appearance code · '+Object.keys(limits).map(k=>draft[k]).join('');refresh();};l.append(field);grid.append(l);
    }
    controls.append(grid,el('small','Appearance code · '+Object.keys(limits).map(k=>draft[k]).join(''),'codeLook'));refresh();
  }
  const code=el('input');code.inputMode='numeric';code.maxLength=15;code.placeholder='15-digit appearance code';
  const apply=button('Preview code',()=>{
    const value=code.value.trim();
    const a=Object.fromEntries(Object.keys(limits).map((key,i)=>[key,Number(value[i])]));
    if(!/^[0-9]{15}$/.test(value)||!valid(a))return tell('Check the 15 digits and try again.');
    if(choose.disabled)return;
    draft=a;angle=0;rebuild();sheet.scrollTop=0;
    status.textContent='Code loaded. Pick a jacket colour and tap Wear this look.';
  });
  upload.onchange=()=>{const f=upload.files[0];upload.value='';if(f)generate(f);};
  async function generate(f,cropped=false){
    if(!live||!f)return;
    if(!cropped)discard();
    const id=++serial;
    choose.disabled=ok.disabled=retry.disabled=true;
    status.textContent='Creating your character on this device…';sheet.scrollTop=0;
    await new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));
    try{
      const result=await fromPhoto(f,draft);
      if(!live||serial!==id)return;
      discard();draft=result;angle=0;rebuild();status.textContent='Your 3D look is ready. Adjust the hair, colours and face below, then tap Wear this look.';
    }catch(e){
      if(!live)return;
      status.textContent=/^(Pick |Use |Move |No clear)/.test(e.message)?e.message:'Unable to read this picture. Try a different JPG or edit manually.';
      if(!cropped&&f.size<=10*1024*1024&&/^(Use |Move |No clear)/.test(e.message)){
        try{
          const image=await createImageBitmap(f,{imageOrientation:'from-image'});
          if(!live){image.close();return;}
          picture=image;zoom.value='1';scale=Math.max(360/picture.width,360/picture.height);
          px=180-picture.width*scale/2;py=180-picture.height*scale/2;drawCrop();
          crop.hidden=portrait.hidden=false;
        }catch{}
      }
    }finally{choose.disabled=ok.disabled=retry.disabled=false;}
  };
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);};
  canvas.onpointermove=e=>{if(!canvas.hasPointerCapture(e.pointerId)||!model)return;angle+=e.movementX*.024;model.rotation.y=angle;renderer.render(scene,camera);};
  buttons.append(choose,ok);
  const front=el('div','','front');front.append(canvas,buttons);
  sheet.classList.add('studio');
  show('Photo avatar','style',front,upload,status,crop,consent,controls,p('Transfer between practice, a connected profile and Unity. The code contains your style choices except jacket colour.'),code,apply,button('Remove saved character',async()=>{await reset();sheet.close();},'danger'));
  function dispose(){
    sheet.removeEventListener('close',dispose);sheet.removeEventListener('replace',dispose);
    live=false;discard();sheet.classList.remove('studio');clean();mat?.dispose();
    for(const g of Object.values(geometry||{}))g.dispose();
    renderer?.dispose();renderer?.forceContextLoss();
  }
  sheet.addEventListener('close',dispose);sheet.addEventListener('replace',dispose);
  rebuild();
}
