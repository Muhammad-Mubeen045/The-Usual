import * as T from './three.js';
import {palettes} from './space.js';

// All clients use the same launch order, with a colour for each contributor.
// Only three draws, irrespective of the number of lights.
export function lanterns(roof,soft){
  const group=new T.Group();roof.add(group);
  const count=36,body=new T.InstancedMesh(new T.CylinderGeometry(.104,.076,.258,8),new T.MeshBasicMaterial(),count);
  const wick=new T.InstancedMesh(new T.SphereGeometry(.061,8,5),new T.MeshBasicMaterial({color:'#fff8aa'}),count);
  const q=new T.Object3D(),haze=new Float32Array(count*3),color=new T.Color(),gold=new T.Color(1,.5,.09);
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(haze,3));
  const glow=new T.Points(geometry,new T.PointsMaterial({map:soft,color:'#ff8637',size:1.3,opacity:.45,
    blending:T.AdditiveBlending,depthWrite:false,transparent:true}));
  for(const m of [body,wick,glow]){m.frustumCulled=false;group.add(m);}
  return (event,now,motion)=>{
    const t=(now-event?.start)/1000;
    group.visible=t>=0&&t<10;
    if(!group.visible)return;
    const n=event.colors.length;
    body.count=wick.count=n*6;
    for(let i=0;i<body.count;i++){
      const age=motion?t-i*.075:3.7;
      const phi=2.39996*i;
      const scale=Math.min(1,Math.max(0,age*2),10-t);
      const radius=1.93+i%5*.73;
      q.position.set(Math.cos(phi)*radius+age*.126,1.35+age*(.48+i%3*.117),Math.sin(phi)*radius*.59-age*.43);
      q.rotation.set(0,phi,Math.sin(phi+age*2.4)*.14);q.scale.setScalar(scale);
      q.updateMatrix();body.setMatrixAt(i,q.matrix);
      body.setColorAt(i,color.set(palettes[event.colors[i%n]]).lerp(gold,.32));
      q.position.y-=.119*scale;q.updateMatrix();wick.setMatrixAt(i,q.matrix);
      if(scale>.15)q.position.toArray(haze,i*3);else haze[i*3+1]=-100;
    }
    geometry.setDrawRange(0,body.count);geometry.attributes.position.needsUpdate=true;
    body.instanceMatrix.needsUpdate=body.instanceColor.needsUpdate=wick.instanceMatrix.needsUpdate=true;
  };
}
