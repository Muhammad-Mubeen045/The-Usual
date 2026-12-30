import * as T from './three.js';

// Fixed seed keeps the same clouds and timber across visits. One packed texture
// stores wood grain, broad cloud noise, and the wet surface mask.
function noiseMap(){
  let seed=802;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const grid=Float32Array.from({length:65536},random);
  const f=(x,y)=>grid[(x&255)+((y&255)<<8)];
  function noise(u,v,size){
    u*=size;v*=size;
    const x=Math.floor(u),y=Math.floor(v),i=(x+1)%size,j=(y+1)%size;
    const a=u-x,b=v-y;
    return (f(x,y)*(1-a)+f(i,y)*a)*(1-b)+(f(x,j)*(1-a)+f(i,j)*a)*b;
  }
  const data=new Uint8Array(512*512*4);
  for(let y=0,i=0;y<512;y++)for(let x=0;x<512;x++){
    const u=x/512,v=y/512;
    const n=noise(u,v,4)*.44+noise(u,v,8)*.26+noise(u,v,16)*.16+noise(u,v,32)*.09+noise(u,v,64)*.05;
    const warp=Math.sin(6.283185*u)*2.7+n*17;
    const grain=Math.sin(6.283185*v*57+warp+Math.sin(6.283185*v*15));
    data[i++]=175+grain*22+noise(u,(v*16)%1,16)*25+random()*29;
    data[i++]=n*255;data[i++]=random()*255;data[i++]=255;
  }
  const tex=new T.DataTexture(data,512,512);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.generateMipmaps=true;
  tex.minFilter=T.LinearMipMapLinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true;
  return tex;
}

export function atmosphere({scene,roof,sun,rim,hemi,renderer,soft}){
  const grain=noiseMap(),clock={value:0},wet={value:0},dusk={value:1},night={value:0};
  const toSun=new T.Vector3(),noise={value:grain};
  const uniforms={clock,wet,dusk,night,noiseTex:noise,sunDir:{value:toSun}};
  const dome=new T.Mesh(new T.SphereGeometry(132,48,28),new T.ShaderMaterial({
    uniforms,side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 ray;
    void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 ray;
    uniform sampler2D noiseTex;
    uniform float clock,wet,dusk,night;
    uniform vec3 sunDir;
    void main(){
      vec3 v=normalize(ray);
      float y=max(v.y,0.),d=length(v-sunDir);
      float t=smoothstep(0.,.62,pow(y,.67));
      vec3 horizon=mix(mix(vec3(.62,.82,1.),vec3(1.,.40,.16),dusk),vec3(.058,.031,.117),night);
      vec3 zenith=mix(mix(vec3(.052,.32,.67),vec3(.055,.048,.16),dusk),vec3(.004,.009,.047),night);
      vec3 sky=mix(horizon,zenith,t);
      vec2 p=v.xz/(.17+y)*vec2(.117,.196)+vec2(clock*.002,0.);
      float n=texture2D(noiseTex,p).g*.79+texture2D(noiseTex,p*3.6).g*.21;
      float cloud=smoothstep(.52-.18*wet,.70-.16*wet,n)*smoothstep(0.,.085,y);
      vec3 light=mix(vec3(1.,.68,.31),vec3(.7,.84,1.),night);
      sky+=light*(.52*exp(-5.2*d)+.55*exp(-29.*d));
      float star=texture2D(noiseTex,v.xy*.62+v.z*.34).b;
      sky+=night*smoothstep(.83,.95,star)*smoothstep(.03,.4,y)*.63;
      sky+=light*(1.-smoothstep(.031,.035,d))*1.7;
      sky=mix(sky,mix(vec3(.88,.9,.98),mix(vec3(.92,.34,.19),vec3(.029,.025,.085),night),dusk+night),cloud*.64);
      sky=mix(sky,mix(vec3(.39,.43,.54),vec3(.063,.092,.137),t+cloud*.29)*(1.-night*.78),wet*.95);
      gl_FragColor=vec4(sky,1.);
      #include <colorspace_fragment>
    }`
  }));
  dome.renderOrder=-10;scene.add(dome,sun.target);
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  sun.castShadow=true;sun.shadow.bias=-.00023;sun.shadow.normalBias=.022;
  const sc=sun.shadow.camera;Object.assign(sc,{left:-18,right:18,top:18,bottom:-18,near:1,far:84});sc.updateProjectionMatrix();
  const lamp=new T.PointLight('#ffca86',8,10,2);
  lamp.position.set(0,4.3,5.4);scene.add(lamp);

  // Point sprites keep all the little lamps in one pass per wire.
  function bulbs(positions){
    const a=new T.BufferGeometry().setFromPoints(positions);
    const m=new T.Points(a,new T.PointsMaterial({map:soft,color:'#ff9641',size:.97,transparent:true,
      opacity:.38,blending:T.AdditiveBlending,depthWrite:false}));
    roof.add(m);return m;
  }
  const boards=new T.MeshStandardMaterial({color:0xffffff,roughness:.64,metalness:.02});
  boards.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader='varying vec3 plank;\n'+shader.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\nplank=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;');
    shader.fragmentShader='varying vec3 plank;uniform float wet,clock,night;uniform sampler2D noiseTex;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec2 timberUV=plank.xz*vec2(.19,.41);
        vec3 grain=texture2D(noiseTex,timberUV).rgb;
        float puddle=wet*smoothstep(.31,.68,grain.g);
        diffuseColor.rgb*=mix(.29,1.18,grain.r)*(1.-.36*puddle);
      `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        roughnessFactor=mix(.82,.29,puddle);
      `).replace('#include <opaque_fragment>',`// Reflect the hanging bulbs about the deck plane.
        vec3 sight=normalize(plank-cameraPosition);
        vec2 q=plank.xz+sight.xz*3.95/max(.08,-sight.y);
        q+=.095*vec2(grain.r,texture2D(noiseTex,timberUV*3.+clock*.04).r);
        float dx=abs(fract(q.x*1.2+.5)-.5);
        float dz=min(abs(q.y+3.4),min(abs(q.y+10.),abs(q.y-10.8)));
        float streak=exp(-.95*dz-11.*dx)*step(abs(q.x),15.);
        outgoingLight+=puddle*(vec3(.086,.12,.21)*pow(1.+sight.y,2.)+vec3(1.,.52,.19)*streak);
        #include <opaque_fragment>`);
  };
  let high=true,first=true,mode='sunset',storm=false;
  const fog=new T.Color(),direct=new T.Color(),ambient=new T.Color();
  function quality(value){
    high=value!=='eco';
    const size=value==='ultra'?2048:1024;
    renderer.shadowMap.enabled=high;
    if(size!==sun.shadow.mapSize.x||!high){
      sun.shadow.map?.dispose();sun.shadow.map=null;sun.shadow.mapSize.set(size,size);
    }
  }
  function weather(hour,rain){
    const h=new Date().getHours();
    mode=hour==='clock'?(h<6||h>=19?'night':h<16?'day':'sunset'):hour;
    storm=rain;
  }
  const splashes=new T.InstancedMesh(new T.RingGeometry(.85,1,16),new T.MeshBasicMaterial({
    color:'#b0ccec',transparent:true,opacity:.33,depthWrite:false}),78);
  const tmp=new T.Object3D();roof.add(splashes);
  function tick(dt,motion,pos,cam,stage,inDistrict){
    if(motion)clock.value+=dt;
    dome.position.copy(cam.position);dome.visible=!stage;
    const k=first||!motion||stage?1:1-Math.exp(-dt*2.1);
    first=!!stage;
    night.value+=((!stage&&mode==='night'?1:0)-night.value)*k;
    dusk.value+=((!stage&&mode==='sunset'?1:0)-dusk.value)*k;
    wet.value+=((storm&&!stage?1:0)-wet.value)*k;
    const n=night.value,w=wet.value,s=dusk.value;
    toSun.set(.109-.35*(1-s-n),.91-.848*s-.86*n,-1).normalize();
    const x=inDistrict?Math.round(pos.x*.2)*5:0,z=inDistrict?Math.round(pos.z*.2)*5:0;
    sun.target.position.set(x,0,z);sun.position.set(x+toSun.x*37,37*Math.max(.51,toSun.y),z+toSun.z*37);
    lamp.intensity=inDistrict||!high?0:7+10*s+17*n;
    sun.color.set('#fff5e2').lerp(direct.set('#ffb56d'),s).lerp(direct.set('#a7cdff'),n).lerp(direct.set('#c3dafa'),w);
    hemi.color.set('#fff8f1').lerp(ambient.set('#efdeec'),s).lerp(ambient.set('#9db8f9'),n);
    hemi.groundColor.set('#dfac91').lerp(ambient.set('#866991'),n);
    hemi.intensity=1.68-.38*s-.81*n;rim.intensity=stage?1.18:.58+.23*n;
    if(!stage){
      sun.intensity=(3.38+.42*s-2.44*n)*(1-.71*w);
      scene.fog.color.set('#c3ddee').lerp(fog.set('#ff977b'),s).lerp(fog.set('#393258'),n).lerp(fog.set(n>.5?'#373f5b':'#7e99ab'),w);
      scene.fog.density=.014+.016*w;
    }
    splashes.visible=high&&motion&&w>.25&&!inDistrict;
    if(splashes.visible){
      for(let i=0;i<splashes.count;i++){
        const phase=(clock.value*1.76+i*.617)%1;
        tmp.position.set((i*11.83)%28-14,.011,(i*6.79)%16-4.8);
        tmp.rotation.set(-Math.PI/2,0,0);tmp.scale.setScalar(.13*phase);
        tmp.updateMatrix();splashes.setMatrixAt(i,tmp.matrix);
      }
      splashes.instanceMatrix.needsUpdate=true;
    }
    return w;
  }
  return {boards,bulbs,weather,tick,quality};
}
