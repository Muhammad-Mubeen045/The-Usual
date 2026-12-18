import * as T from './three.js';
import {clamp} from './space.js';

export function apartment({button,el,p,row,show,prefs,save,sheet,tell,scene}){
  const canvas=el('canvas','','flat'),hint=p('Drag a piece of furniture to move it. Tap a finish to change the walls, then save.');
  if(!scene.snapshot)return tell('Your apartment needs WebGL 2.');
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true});
  renderer.setSize(700,650,false);
  const world=new T.Scene(),camera=new T.OrthographicCamera(-7,7,6.5,-6.5,.1,72);
  camera.position.set(9,11,12);camera.lookAt(0,1,0);
  const ray=new T.Raycaster(),floor=new T.Plane(new T.Vector3(0,1,0),0),cursor=new T.Vector3();
  const light=new T.DirectionalLight('#ffe4b5',2.25);light.position.set(3,9,5);
  world.add(light,new T.HemisphereLight('#fff9ff','#b8caff',1.73));
  const meshes=[],furniture=[],cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(.5,18,10);
  function part(group,x,y,z,w,h,d,color,round=false){
    const m=new T.Mesh(round?sphere:cube,new T.MeshLambertMaterial({color}));m.position.set(x,y,z);m.scale.set(w,h,d);group.add(m);meshes.push(m);return m;
  }
  const finishes=['#8a5956','#496b74','#78638b','#c78652','#425742'];
  let finish=prefs.flat?.finish||0;
  for(let i=0;i<20;i++)part(world,0,-.19,i*.4-3.8,9,.37,.39,i%2?'#86534a':'#986347');
  const walls=[part(world,0,1.84,-4,9,3.7,.2,finishes[finish]),part(world,-4.45,1.84,0,.19,3.7,8,finishes[finish])];
  part(world,-.2,2,-3.83,4.1,2.66,.1,'#efb879');
  for(let i=-1;i<=1;i++)part(world,-.2+i*1.28,2,-3.75,1.2,2.46,.11,'#6e537c');
  for(let i=-7;i<=7;i++){
    const h=.34+.8*Math.abs(Math.sin(i*5));
    part(world,-.2+i*.25,.81+h/2,-3.63,.23,h,.05,'#29243b');
    part(world,-.2+i*.25,.74+h,-3.58,.09,.09,.05,'#ffe69c');
  }
  part(world,.93,2.77,-3.58,.56,.56,.12,'#ffe579',true);
  part(world,-4.31,2.1,-.92,.14,2.26,3.41,'#472438');
  const art=part(world,-4.21,2.1,-.92,.04,2.09,3.2,'#ffca8b');
  let image,disposed=false;
  function draw(){if(!disposed)renderer.render(world,camera);}
  try{
    const src=JSON.parse(localStorage.getItem('theusual-album')||'[]')[0]?.src;
    if(/^data:image\/jpeg;base64,/.test(src)){
      image=new T.TextureLoader().load(src,draw);image.colorSpace=T.SRGBColorSpace;art.material.map=image;art.material.color.set('#ffffff');
    }
  }catch{}
  part(world,.4,.015,.28,4.8,.032,3.92,'#b65946');part(world,.4,.037,.28,4.41,.024,3.56,'#e3ab71');
  const defaults=[[-2,1.2],[.2,.42],[2.8,-2.7],[3,2.61],[-2.6,-2.82]];
  for(const [i,[x,z]] of defaults.entries()){
    const g=new T.Group();world.add(g);furniture.push(g);
    const [u,v]=prefs.flat?.items?.[i]||[x,z];g.position.set(u,.08,v);
    const add=(...a)=>part(g,...a);
    if(i===0){
      add(0,.39,0,1.48,.74,3.16,'#32695f');add(-.69,.87,0,.3,1.52,3.2,'#2f6153');
      for(let j=-1;j<2;j++){
        add(.16,.81,j*1.03,1.17,.22,.97,'#509483');add(-.36,1.22,j, .31,.64,.69,j?'#e5a269':'#fed39c');
      }
    }else if(i===1){
      add(0,.31,0,.35,.58,.41,'#553137');add(0,.65,0,1.14,.16,1.9,'#a86a42');
      add(.17,.8,.16,.24,.22,.27,'#fcf2d5');add(-.12,.76,-.41,.35,.06,.55,'#70384c');
    }else if(i===2){
      add(0,.51,0,2.4,1,1,'#6c3332');add(0,1.84,0,2.32,1.46,.12,'#1e1828');add(0,1.84,.074,2.14,1.28,.03,'#364562');
    }else if(i===3){
      add(0,.12,0,.74,.18,.74,'#352638');add(0,1,0,.085,2,.085,'#3b2836');add(0,2,0,.9,.96,.9,'#ffda71',true);
    }else{
      add(0,.4,0,.81,.8,.81,'#b46745');for(let j=0;j<8;j++)add(Math.cos(j)*.31,1.27,Math.sin(j)*.3,.46,1.23,.49,j%2?'#42774f':'#608755',true);
    }
  }
  function aim(e){
    const r=canvas.getBoundingClientRect();ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},camera);
    ray.ray.intersectPlane(floor,cursor);
  }
  let grab,offset;
  canvas.onpointerdown=e=>{
    aim(e);const hit=ray.intersectObjects(furniture,true)[0];if(!hit)return;
    grab=hit.object.parent;offset=grab.position.clone().sub(cursor);canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove=e=>{
    if(!grab)return;aim(e);const i=furniture.indexOf(grab),w=[.87,.61,1.26,.49,.6][i],d=[1.64,1.01,.54,.49,.6][i];
    grab.position.set(clamp(cursor.x+offset.x,-4.3+w,4.43-w),.08,clamp(cursor.z+offset.z,-3.83+d,3.94-d));draw();
  };
  canvas.onpointerup=canvas.onlostpointercapture=canvas.onpointercancel=()=>grab=null;
  const swatches=row(...finishes.map((color,i)=>{
    const b=button('',()=>{finish=i;walls.forEach(a=>a.material.color.set(color));draw();},'circle');
    b.setAttribute('aria-label','Finish '+(i+1));b.style.background=color;return b;
  }));
  show('My apartment','flat',canvas,swatches,hint,button('Save furniture',()=>{
    prefs.flat={finish,items:furniture.map(g=>[g.position.x,g.position.z])};save();tell('Apartment saved on this device.');
  },'gold'),p('Your latest in-game photo hangs on the left wall.'));
  draw();sheet.addEventListener('close',()=>{
    disposed=true;meshes.forEach(m=>m.material.dispose());image?.dispose();cube.dispose();sphere.dispose();renderer.dispose();renderer.forceContextLoss();
  },{once:true});
}
