import * as T from './three.js';
import {rig} from './avatar.js';

const V=T.Vector3,up=new V(0,1,0),pi=Math.PI;
const gold='#ffc879',chrome='#b8c3de',black='#141529',ivory='#fff1d4',wood='#ae502e';
const sin=Math.sin,cos=Math.cos;
const v=(x,y,z)=>new V(x,y,z);
const vec=new V(),axis=new V(),bend=new V(),elbow=new V();
function span(mesh,a,b){
  mesh.position.lerpVectors(a,b,.5);
  mesh.scale.y=vec.subVectors(b,a).length()+.01;
  mesh.quaternion.setFromUnitVectors(up,vec.normalize());
}

// Two links with a pole outside the ribcage prevent the elbows flipping on cross-body hits.
export function solveElbow(shoulder,wrist,side,out){
  axis.subVectors(wrist,shoulder);
  const d=axis.length();axis.normalize();
  bend.set(side*.68,-1,-.52);
  bend.addScaledVector(axis,-bend.dot(axis)).normalize();
  const length=Math.max(.332,d*.505);
  return out.lerpVectors(shoulder,wrist,.5).addScaledVector(bend,Math.sqrt(Math.max(0,length*length-d*d*.25)));
}
function makeArm(r,parent,side,stick){
  const {joint,part,jacket,face,style}=r;
  const shoulder=v(side*.302,1.39,0),wrist=v(0,0,0);
  const sleeve=part(parent,0,0,0,.185,1,.19,jacket);
  const hinge=part(parent,0,0,0,.16,.16,.16,jacket,'ball');
  const fore=part(parent,0,0,0,.142,1,.15,style.top===1?face:jacket);
  const cuff=part(parent,0,0,0,.146,.071,.15,style.extra===1&&side<0?gold:black,'pole');
  const hand=joint(parent,0,0,0);
  part(hand,0,0,0,.144,.107,.128,face);
  part(hand,-side*.064,.015,.033,.048,.064,.083,face);
  const fingers=[];
  for(let j=0;j<4;j++){
    const knuckle=joint(hand,(j-1.5)*.031,0,.046);
    part(knuckle,0,0,.031,.032,.051,.086-j*.005,face);
    fingers.push(knuckle);
  }
  const rod=stick&&part(parent,0,0,0,.023,1,.023,ivory,'pole');
  const tip=stick&&part(parent,0,0,0,.043,.05,.043,gold,'ball');
  const end=new V(),grip=new V();
  return function reach(x,y,z,rx=0,ry=0,rz=0,press=0,index=1,point){
    wrist.set(x,y,z);solveElbow(shoulder,wrist,side,elbow);
    span(sleeve,shoulder,elbow);hinge.position.copy(elbow);
    span(fore,elbow,wrist);cuff.position.lerpVectors(elbow,wrist,.78);cuff.quaternion.copy(fore.quaternion);
    hand.position.copy(wrist);hand.rotation.set(rx,ry,rz);
    for(let i=0;i<4;i++)fingers[i].rotation.x=stick?1.42:.1+(i===index?press:.16);
    if(rod&&point){
      end.copy(point);grip.lerpVectors(wrist,end,-.23);
      span(rod,grip,end);tip.position.copy(end);
    }
  };
}
function instrument(r,root,bank){
  const {joint,part}=r;
  const box=(...a)=>part(root,...a,'box'),tube=(...a)=>part(root,...a,'pole');
  const rail=(a,b,w,c)=>span(tube(0,0,0,w,1,w,c),a,b);
  const targets=[],keys=[],plates=[];
  const sticks=bank===0||bank===1;
  const hands=[-1,1].map(s=>makeArm(r,root,s,sticks));
  if(bank===0){
    const front=(y,z,d,h,c)=>{tube(0,y,z,d,h,d,c).rotation.x=pi/2;};
    front(.353,.51,.69,.52,'#a42f4d');front(.353,.765,.701,.041,chrome);front(.353,.79,.644,.014,black);
    front(.353,.81,.239,.014,ivory);front(.353,.824,.145,.014,black);
    for(const s of [-1,1])rail(v(s*.26,.36,.6),v(s*.42,.025,.72),.04,chrome);
    // Each pad has its own playable surface, including the two hats.
    [[-.18,.88,.63],[.423,.901,.378],[.18,.87,.65],[-.444,.82,.33],
     [-.634,1.16,.515],[-.634,1.215,.515],[.57,.754,.69],[.625,1.318,.486]].forEach(([x,y,z],n)=>{
      const cym=n===4||n===5||n===7,d=cym?.43:.354;
      targets.push(v(x,y+.025,z));
      if(cym){
        tube(x,y/2,z,.024,y+.09,.024,chrome);
        const plate=tube(x,y,z,d,.026,d,gold);
        tube(x,y+.025,z,.106,.046,.106,wood);
        plates[n]=plate;
      }else{
        tube(x,y/2,z,.032,y,.032,chrome);tube(x,y-.111,z,d,.22,d,'#b83650');
        for(const h of [y-.198,y])tube(x,h,z,d+.025,.025,d+.025,chrome);
        tube(x,y+.014,z,d-.029,.01,d-.029,ivory);
        for(const dx of [-1,1])tube(x+dx*.111,y-.1,z+.135,.027,.165,.027,chrome);
      }
    });
  }
  if(bank===1){
    const y=.918,z=.394;
    for(const s of [-1,1])rail(v(-s*.221,1.48,.057),v(s*.284,y+.11,z),.041,'#683236');
    const ring=(x,d,h,c)=>{tube(x,y,z,d,h,d,c).rotation.z=pi/2;};
    ring(0,.526,.794,wood);
    for(const s of [-1,1]){
      ring(s*.366,.558,.062,gold);ring(s*.41,.534,.043,ivory);
      ring(s*.436,.205,.014,'#492432');ring(s*.24,.542,.036,'#ee6650');
      for(let i=0;i<10;i++){
        const a=i*pi/5;
        rail(v(s*.35,y+.27*sin(a),z+.27*cos(a)),v(0,y+.27*sin(a+s*.32),z+.27*cos(a+s*.32)),.014,ivory);
      }
      for(let i=0;i<3;i++)part(root,s*.29,.639,.41+i*.055,.049,.16+i*.024,.056,['#fa405b',gold,'#4be4d4'][i],'ball');
    }
  }
  if(bank===2){
    for(const s of [-1,1])rail(v(-s*.386,.021,.486),v(s*.4,.955,.486),.052,black);
    box(0,.974,.51,1.244,.141,.431,black);
    box(0,.981,.734,1.244,.029,.021,'#50ffe4');
    for(let j=0;j<8;j++){
      keys.push(box((j-3.5)*.142,1.066,.505,.137,.057,.315,ivory));
      if([0,1,3,4,5].includes(j))box((j-3)*.142,1.12,.594,.076,.067,.153,black);
    }
    for(let j=0;j<9;j++)box(-.43+j*.054,1.05,.691,.033,.022,.037,j%3?gold:'#ed526f');
  }
  if(bank===3||bank===4){
    const bass=bank===3,g=joint(root,-.201,1.014,.291);g.rotation.z=.302;
    rail(v(.185,1.502,.109),v(-.33,.967,.244),.043,'#452432');
    const fill=bass?'#307893':'#c06034';
    for(const [x,y,w,h] of [[-.095,0,.428,.533],[.135,.02,.358,.427]]){
      part(g,x,y,0,w,h,.199,fill,'ball');
      part(g,x,y,.045,w*.944,h*.913,.132,bass?'#248b96':'#f1a955','ball');
    }
    part(g,.57,0,0,.896,.129,.069,wood,'box');
    part(g,.575,0,.066,.826,.117,.029,black,'box');
    part(g,1.008,0,.026,.197,.164,.088,fill);
    if(!bass){
      for(const [d,c] of [[.198,wood],[.158,black]])part(g,.045,0,.11,d,.012,d,c,'pole').rotation.x=pi/2;
    }else for(const x of [-.037,.068])part(g,x,0,.111,.055,.2,.02,black);
    part(g,-.148,0,.114,.048,.151,.032,black);
    for(let j=0;j<12;j++)part(g,.215+.061*j,0,.087,.008,.121,.013,chrome,'box');
    for(let j=0;j<4;j++){
      part(g,.432,.026*(j-1.5),.129,1.16,.006,.006,ivory,'box');
      part(g,.951+.09*(j%2),j<2?.095:-.095,.039,.043,.057,.051,chrome);
    }
  }
  const flute=[];
  if(bank===5){
    const mouthY=1.73-.109/r.size,mouthZ=.025+.265/r.body.scale.z;
    const pipe=(x,d,w,c)=>{const m=tube(x,mouthY,mouthZ,d,w,d,c);m.rotation.z=pi/2;};
    pipe(-.312,.063,.959,gold);
    for(const x of [-.774,-.719,-.435,-.04,.12])pipe(x,.072,.02,wood);
    for(let i=0;i<6;i++)flute.push(part(root,-.183-i*.092,mouthY+.028,mouthZ+.007,.039,.023,.035,black,'ball'));
  }
  // Local tap or scheduled loop. Articulation is relative to audio time, independent of frame rate.
  const hits=[{n:bank===2?2:0,t:-5},{n:bank===2?5:1,t:-5}];
  let last=0;
  function strike(n,t){
    let hand=n%2;
    if(bank===0)hand=Number(targets[n].x>0);
    if(bank===1)hand=Number([1,2,3,6].includes(n));
    if(bank===2)hand=Number(n>=4);
    hits[hand]={n,t};last=hand;
  }
  function update(t,beat,amount){
    const latest=hits[last],age=t-latest.t;
    const pulse=age<0?0:Math.exp(-age*8);
    if(bank===0)plates.forEach((plate,i)=>plate.rotation.z=i===latest.n?.24*sin(age*58)*pulse:0);
    if(bank===2)keys.forEach((key,i)=>{
      const h=hits[Number(i>=4)];
      key.position.y=1.066-(h.n===i&&t>=h.t?.032*Math.exp(-(t-h.t)*11):0);
    });
    for(let j=0;j<2;j++){
      const side=j?1:-1,reach=hands[j],hit=hits[j],elapsed=t-hit.t;
      const power=elapsed<0?0:Math.exp(-elapsed*9);
      const lift=(1-Math.min(1,Math.max(0,elapsed)*22))*.013;
      if(bank===0||bank===1){
        const target=bank===0?targets[hit.n]:v(side*.451,.943+(hit.n%3)*.052,.38+.03*(hit.n%2));
        const angle=.89*(1-power)+.21*sin(elapsed*24)*power;
        const point=target.clone();
        // Rotate a fixed length stick about the moving wrist. Its tip reaches the pad at impact.
        const grip=v(bank===0?target.x*.66:side*.58,Math.max(target.y+.08,1.115),bank===0?.297:.26);
        const direction=target.clone().sub(grip).normalize().multiplyScalar(bank===0?.375:.246);
        const {x,y,z}=grip.copy(target).sub(direction);
        const rebound=.083*(1-power);
        point.set(target.x,y+rebound+direction.y*cos(angle)+direction.z*sin(angle),
          z+direction.z*cos(angle)-direction.y*sin(angle));
        reach(x,y+rebound,z,-.35,side*.18,side*.15,0,0,point);
      }else if(bank===2){
        const n=hit.n,w=(n-3.5)*.142,down=power*.114;
        reach(w+side*.024,1.25-down-lift,.365,.37+power*.116,-side*.12,.075*side,.53*power,n%4);
      }else if(bank===3||bank===4){
        const note=latest.n;
        if(j){
          const f=.503+note*.050;
          reach(-.201+f*cos(.302),.979+f*sin(.302),.388,-.23,-1.4,-.12,.72,3-note%4);
        }else reach(-.208,1.035-.131*sin(age*23)*pulse+.047*pulse+(bank===3?.018:.042)*sin(beat),.467,.32,.54,-.45-.3*pulse,.7*pulse);
      }else if(bank===5){
        const i=latest.n%6;
        const at=j?-.203:-.563;
        const finger=i<3?j===1:j===0;
        reach(at,1.71-.109/r.size+.037*(finger?pulse:0),.07+.265/r.body.scale.z,-.84,pi,0,finger?1.07*pulse:0,i%4);
        if(!j)flute.forEach((hole,k)=>hole.scale.y=.023+(i===k?.042*pulse:0));
      }else{
        const q=sin(beat),b=cos(beat);
        switch(r.dance){
          case 'clap':reach(side*(.079+.223*(1-cos(beat))*.5),1.36+.035*b,.461,-.45,-side*.96);break;
          case 'bhangra':reach(side*(.56+.116*q),1.81+side*.19*b,.102,-1.24,0,side*.4);break;
          case 'bounce':reach(side*.37,1.28+side*.268*b,.316,-.53);break;
          default:reach(side*(.38+.085*b),.91+side*.109*q,.18,-.21);
        }
      }
    }
    return pulse*amount;
  }
  return {strike,update};
}

export function musician(person){
  const r=rig(person.look,person.avatar,true),bank=person.part;
  r.bank=bank;
  // Shoulder, hand and instrument coordinates share one local frame.
  const anchored=bank===0||bank===2;
  const root=anchored?r.body:r.joint(r.top,0,-.84,0);
  const model=instrument(r,root,bank);
  r.dance=person.dance;
  r.strike=model.strike;
  r.animate=(time,phase,motion,index)=>{
    const beat=phase*2*pi+index*.054,amt=motion?1:0;
    const pulse=model.update(time,beat,amt);
    const dancer=bank<0,strong=dancer&&r.dance!=='sway',step=sin(beat/2)*amt,hop=(1-cos(beat))*.5*amt;
    const bob=dancer?hop*(strong?.124:.047):anchored?0:hop*.016;
    r.top.position.y=.84+bob*.55;
    r.top.rotation.set(anchored?0:step*.025,step*(strong?.27:.048),step*(dancer?.142:anchored?0:.038));
    r.head.rotation.set((bank===5?0:.082+pulse*.095+hop*.054),bank===5?0:-.101*step,step*.038);
    for(let i=0;i<2;i++){
      const s=i?1:-1;
      r.legs[i].rotation.z=s*(.08+(strong?.132*hop:0));
      const bend=dancer&&motion?.08+hop*.24:0;
      r.legs[i].rotation.x=(strong?s*step*.265:0)-bend*.5;
      r.knees[i].rotation.x=bend;r.feet[i].rotation.x=-bend*.5;
    }
    for(const eye of r.eyes)eye.scale.y=eye.userData.open*(motion?Math.min(1,.08+Math.abs((time+index*.63)%4.8-2)*15):1);
    return bob;
  };
  return r;
}
