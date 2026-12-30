import {clamp,unpack} from './space.js';
const delta=a=>Math.atan2(Math.sin(a),Math.cos(a));
const mix=(a,b,k)=>a+(b-a)*k;

// Distance advances the stride, wall time blends the pose. Remote corrections
// and fast travel must never launch a character into a sprint or a full spin.
export function stepActor(a,p,people,x,y,z,dir,now,dt,motion,board,drive,i){
  const dist=Math.hypot(x-a.lastX,z-a.lastZ);
  a.lastX=x;a.lastZ=z;
  const reset=!motion||board||!(dist<3);
  const k=reset?1:1-Math.exp(-dt*12);
  const run=motion&&!reset&&!drive&&p.walking?Math.min(1,dist/(dt*3.5)):0;
  a.pace=mix(a.pace||0,run,k);
  a.phase=((a.phase||0)+(run?Math.min(.58,dist)*3.06:0))%(Math.PI*2);
  const turn=reset||a.yaw===null?0:delta(dir-a.yaw);
  a.yaw=reset||a.yaw===null?dir:a.yaw+turn*(1-Math.exp(-dt*16));
  const t=now*.001+i*1.673,swing=Math.sin(a.phase)*a.pace;
  const breath=motion?Math.sin(t*2.92):0;
  a.body.position.set(x,y+Math.abs(swing)*.044,z);a.body.rotation.y=a.yaw;
  a.top.position.y=.84+.011*breath;
  a.top.rotation.set(.13*a.pace,.11*swing,-.034*swing-clamp(turn,-1,1)*a.pace*.12);
  let gaze=.075*breath,best=6.4;
  if(motion&&!board&&!drive&&a.pace<.2)for(const b of people){
    if(p===b)continue;
    const q=unpack(b.x,b.y);
    const angle=delta(Math.atan2(q.x-x,q.z-z)-a.yaw),distance=Math.hypot(q.x-x,q.z-z);
    if(Math.abs(angle)>1.75||distance>6.4)continue;
    const score=distance-(b.waving>now||b.until>now?5:0);
    if(score<best){gaze=clamp(angle,-.72,.72);best=score;}
  }
  a.head.rotation.y=mix(a.head.rotation.y,gaze*(1-a.pace)+clamp(turn,-.4,.4),reset?1:1-Math.exp(-dt*6));
  a.head.rotation.x=.029*breath-.076*a.pace;
  const blink=motion?Math.min(1,Math.abs(t%4.29-3.3)*16+.06):1;
  for(const eye of a.eyes)eye.scale.y=eye.userData.open*blink;
  a.wave=mix(a.wave||0,p.waving>now?1:0,k);
  for(let j=0;j<2;j++){
    const sign=j?1:-1,phase=a.phase+j*Math.PI,heel=Math.max(0,-Math.cos(phase))*a.pace;
    const knee=heel*.69+.043*a.pace;
    a.legs[j].rotation.x=Math.sin(phase)*a.pace*.56-knee*.54;
    a.knees[j].rotation.x=knee;
    a.feet[j].rotation.x=-.73*(a.legs[j].rotation.x+knee)+.16*heel;
    a.arms[j].rotation.set(swing*sign*.47,0,sign*(.105+.033*a.pace));
    a.elbows[j].rotation.set(-.13-.38*a.pace,0,0);
  }
  if(a.wave>.001){
    a.arms[1].rotation.z=mix(.105,2.16,a.wave);
    a.elbows[1].rotation.z=a.wave*(.67+(motion?.45*Math.sin(t*13):0));
  }
}
