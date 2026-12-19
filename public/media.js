// A single-use job on the exact-origin message port provided by our Android shell.
// The web build uses ordinary input and download controls.
let port=null,job=null;
if(typeof window!=='undefined')window.addEventListener('message',e=>{
  if(port||e.data!=='usual-media-v1'||!e.ports?.[0]||e.source&&e.source!==window)return;
  port=e.ports[0];
  port.onmessage=({data})=>{
    if(!job||typeof data!=='string')return;
    try{
      if(data.startsWith('error:'))throw Error(data.slice(6));
      if(data==='cancel')return finish(null);
      if(data==='saved'&&job.wav)return finish(true);
      if(data==='ready'&&job.wav){
        if(job.pos>=job.wav.length){port.postMessage('finish');return;}
        const chunk=job.wav.subarray(job.pos,job.pos+24576);
        job.pos+=chunk.length;
        port.postMessage('pcm:'+btoa(String.fromCharCode(...chunk)));
      }else if(data.startsWith('jpg:')&&!job.wav){
        if(job.jpg.length>7e6)throw Error('Please use a smaller photo.');
        job.jpg+=data.slice(4);
      }else if(data==='done'&&!job.wav){
        const raw=atob(job.jpg),bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));
        finish(new File([bytes],'portrait.jpg',{type:'image/jpeg'}));
      }
    }catch(err){finish(null,err);}
  };
  port.start();
});
function finish(value,err){
  const task=job;job=null;
  if(!task)return;
  clearTimeout(task.timeout);if(err)task.reject(err);else task.resolve(value);
}
function request(wav){
  if(job)return Promise.reject(Error('Finish the open picker first.'));
  return new Promise((resolve,reject)=>{
    job={pos:0,wav,resolve,reject,jpg:'',timeout:setTimeout(()=>finish(null,Error('Picker timed out. Please retry.')),300000)};
    try{port.postMessage(wav?'wav:'+wav.length:'photo');}catch(e){finish(null,e);}
  });
}
export const nativePhoto=()=>port?request(null):null;
export async function exportWav(bytes){
  if(port)return await request(bytes)?'Saved to the selected folder.':'Save cancelled. Your take is still here.';
  if(location.hostname==='appassets.androidplatform.net')throw Error('Android file picker unavailable. Reopen the game and try again.');
  const url=URL.createObjectURL(new Blob([bytes],{type:'audio/wav'}));
  const link=document.createElement('a');link.href=url;link.download='The-Usual-'+Date.now()+'.wav';
  document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),90000);
  return 'WAV download requested. Check your Downloads folder.';
}
