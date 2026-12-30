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
      if(data==='saved'&&job.bytes)return finish(true);
      if(data==='ready'&&job.bytes){
        if(job.pos>=job.bytes.length){port.postMessage('finish');return;}
        const chunk=job.bytes.subarray(job.pos,job.pos+24576);
        job.pos+=chunk.length;
        port.postMessage('pcm:'+btoa(String.fromCharCode(...chunk)));
      }else if(data.startsWith('jpg:')&&!job.bytes){
        if(job.jpg.length>7e6)throw Error('Please use a smaller photo.');
        job.jpg+=data.slice(4);
      }else if(data==='done'&&!job.bytes){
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
function request(bytes,type='wav'){
  if(job)return Promise.reject(Error('Finish the open picker first.'));
  return new Promise((resolve,reject)=>{
    job={pos:0,bytes,resolve,reject,jpg:'',timeout:setTimeout(()=>finish(null,Error('Picker timed out. Please retry.')),300000)};
    try{port.postMessage(bytes?type+':'+bytes.length:'photo');}catch(e){finish(null,e);}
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

// Record only the rendered stage and the instrument bus. No screen, camera,
// microphone or chat capture. Hold one short, unsaved clip in memory.
export function filmStage(canvas,context,bus,done){
  if(!canvas?.captureStream||!globalThis.MediaRecorder?.isTypeSupported?.('video/webm;codecs=vp8,opus'))return null;
  let recorder,sink,stream,timer;
  const chunks=[];
  let bytes=0,failed=false,closed=false;
  function finish(){
    if(closed)return;
    closed=true;clearTimeout(timer);
    // Closing Jam disconnects the master before the asynchronous stop event.
    if(sink)try{bus.disconnect(sink);}catch(e){if(e.name!=='InvalidAccessError')throw e;}
    stream?.getTracks().forEach(t=>t.stop());
    done(!failed&&bytes>45&&bytes<=8388608?new Blob(chunks,{type:'video/webm'}):null);
  }
  function stop(){
    if(!closed&&recorder?.state==='recording')recorder.stop();
  }
  try{
    stream=canvas.captureStream(24);
    sink=context.createMediaStreamDestination();
    bus.connect(sink);
    stream.addTrack(sink.stream.getAudioTracks()[0]);
    recorder=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8,opus',videoBitsPerSecond:1600000,audioBitsPerSecond:96000});
    recorder.ondataavailable=e=>{
      bytes+=e.data.size;
      if(bytes>8388608){failed=true;stop();}else chunks.push(e.data);
    };
    recorder.onerror=()=>{failed=true;finish();};
    recorder.onstop=finish;
    recorder.start(500);
    timer=setTimeout(stop,15000);
    return {stop};
  }catch{failed=true;finish();return null;}
}

export async function exportFilm(blob){
  if(port)return await request(new Uint8Array(await blob.arrayBuffer()),'vid')?'Video saved.':'Save cancelled.';
  if(location.hostname==='appassets.androidplatform.net')throw Error('Reopen the game to use the Android picker.');
  const url=URL.createObjectURL(blob),link=document.createElement('a');
  link.href=url;link.download='The-Usual-stage-'+Date.now()+'.webm';
  document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),90000);
  return 'Video download requested.';
}
