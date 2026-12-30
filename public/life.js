import {activities} from './activities.js';
import {apartment} from './apartment.js';
export function createLife(ui){
  const {button,show,el,p,row,sheet,scene,prefs,save,tell,pose,tone,garage,look,arcade,townMap,contacts,crew,state}=ui;
  const grid=actions=>{const g=el('div','','twins');for(const [name,fn] of Object.entries(actions))g.append(button(name,fn));return g;};
  const read=(key,fallback=[])=>{try{return JSON.parse(localStorage.getItem('theusual-'+key))??fallback;}catch{return fallback;}};
  const store=(key,value)=>{try{localStorage.setItem('theusual-'+key,JSON.stringify(value));return true;}catch{tell('Storage full. Remove a photo and try again.');return false;}};
  function earn(name,points){
    const records=read('scores',{});
    records[name]={best:Math.max(records[name]?.best||0,points),games:(records[name]?.games||0)+1};
    store('scores',records);
  }
  const games=activities({...ui,earn});
  function achievements(){
    const data=Object.entries(read('scores',{})),total=data.reduce((n,[,a])=>n+a.games,0);
    const records=data.map(([key,a])=>row(el('b',key),el('small',a.games+' rounds · Best '+a.best)));
    for(const [i,label] of ['Bicycle','Motorbike','City car'].entries()){
      const replay=read('drive-'+(i+1),null);if(replay)records.push(row(el('b',label),p((replay.time/1000).toFixed(1)+' s')));
    }
    if(prefs.best)records.push(row(el('b','Kite Run'),p(prefs.best+' s')));
    show('Trophy shelf','stats',el('h3','Level '+(1+Math.floor(total/4))+' · '+total+' scoring rounds'),...records,p('Earn a level every four scoring rounds in the sports activities. Records stay on this phone.'));
  }
  function gestures(){
    const {me,people,room}=state();
    const go=kind=>{sheet.close();pose(kind);};
    const actions={};for(const name of ['Wave','Dance','Celebrate','Jump','Clap','Salute','Sit','Chai'])actions[name]=()=>go(name.toLowerCase());
    const rows=[];
    for(const a of people.filter(other=>other!==me)){
      if(Math.hypot((a.x-me.x)/83,(a.y-me.y)/63)>5.5)continue;
      rows.push(row(el('b',a.name),button('High five',async()=>{
        if(room){if(await ui.send('offer',{name:a.name}))tell('Waiting for '+a.name+' to accept.');}
        else{pose('salute',a);go('salute');}
      })));
    }
    actions.Wave=()=>{sheet.close();document.getElementById('wave').click();};
    show('Actions','actions',grid(actions),p('On the roof, wave within two seconds of a friend. Each person adds six lanterns in their jacket colour.'),el('h3','Nearby friends'),...(rows.length?rows:[p('Walk closer to a friend for a high five.')]));
  }
  function atmosphere(){
    const set=(time,wet)=>{prefs.hour=time;prefs.wet=wet;save();scene.weather?.(time,wet);sheet.close();};
    show('Sky & weather','sky',grid({'Day':()=>set('day',false),'Sunset':()=>set('sunset',false),'Night':()=>set('night',false),'Local time':()=>set('clock',false),'Rain':()=>set(prefs.hour||'sunset',true),'Clear':()=>set(prefs.hour||'sunset',false)}),p('Choose how the streets and rooftops look on your device.'));
  }
  scene.weather?.(prefs.hour||'sunset',!!prefs.wet);
  setInterval(()=>{if(prefs.hour==='clock')scene.weather?.('clock',!!prefs.wet);},60000);
  function gallery(start=0){
    const items=read('album');
    if(!items.length)return show('My album','album',p('Take a picture of your character. The latest picture also appears in your apartment.'),button('Open camera',camera,'gold'));
    const k=start%items.length,entry=items[k],pic=el('img','','memory');
    pic.alt='In-game photograph';pic.src=entry.src;
    const note=el('input');note.maxLength=80;note.value=entry.note||'';note.placeholder='Caption this moment';
    show('My album · '+(k+1)+'/'+items.length,'album',pic,el('small',new Date(entry.when).toLocaleString()),note,
      grid({'Save caption':()=>{entry.note=note.value;if(store('album',items))tell('Caption saved.');},'Next photo':()=>gallery(k+1),'Use on wall':()=>{
        if(store('photo',{src:entry.src,mode:'fit',zoom:1,rotation:0,x:0,y:0})){scene.readPhoto?.();tell('Framed locally on the rooftop.');}
      },'Remove':()=>{items.splice(k,1);store('album',items);gallery();}}),button('Camera',camera));
  }
  function camera(){
    if(!scene.snapshot)return tell('Camera needs WebGL 2.');
    function snap(delay){
      sheet.close();
      const {me}=state();me.angle=scene.yaw;
      if(delay)pose('celebrate');
      setTimeout(()=>{
        if(sheet.open||document.hidden)return;
        const items=read('album');
        if(items.length>=8)return tell('Eight frames saved. Remove one from your album first.');
        try{
          items.unshift({src:scene.snapshot(),when:Date.now()});
          if(store('album',items)){tone(944,60,true);gallery();}
        }catch{tell('Camera unavailable on this device.');}
      },delay?2300:290);
    }
    show('Camera','camera',p('Only the 3D scene is captured. Keep up to eight pictures on this device. Ask friends before saving a group photo.'),button('Take a photo',()=>snap(false),'gold'),button('Pose together · 2 s',()=>snap(true)),button('View album',()=>gallery()));
  }
  function vault(){
    const notes=read('capsules'),now=Date.now(),input=el('input');input.maxLength=160;input.placeholder='A note for your future self';
    const select=el('select');
    for(const [label,val] of [['In a minute',1],['Tomorrow',1440],['Next week',10080],['In six months',259200],['Next year',525600]])select.add(new Option(label,val));
    show('Time capsules','vault',input,row(select,button('Seal',()=>{
      if(!input.value.trim())return tell('Write your note first.');
      if(notes.length>=15)return tell('Remove an old capsule first.');
      notes.push({text:input.value,opens:Date.now()+Number(select.value)*60000});store('capsules',notes);vault();
    },'gold')),button('Check capsules',vault),...notes.map((n,i)=>row(p(n.opens>now?'Opens '+new Date(n.opens).toLocaleString():n.text),button('Delete',()=>{notes.splice(i,1);store('capsules',notes);vault();}))),
    p('Personal notes use this phone’s clock. For a shared time capsule use the delivery timer in Friends & mail.'),button('Friends & mail',()=>state().user?contacts():crew()));
  }
  function screening(){
    const frames=read('album');if(!frames.length)return show('Cinema','cinema',p('Use the camera to capture your first scene. Then play your photos here as a private slideshow.'),button('Camera',camera,'gold'));
    let i=0;const pic=el('img','','memory'),title=el('b');
    const advance=()=>{pic.src=frames[i].src;title.textContent=frames[i].note||new Date(frames[i].when).toLocaleString();i=(i+1)%frames.length;};
    advance();show('Cinema · My night','cinema',pic,title,button('Next',advance));
    const timer=setInterval(()=>{if(!pic.closest('dialog[open]'))clearInterval(timer);else advance();},2800);
  }
  function chai(){
    show('Chai stop','chai',p('Pick an order for your character.'),...['Doodh patti','Kashmiri chai','Karak chai'].map(drink=>button(drink,()=>{
      sheet.close();const {me,room}=state();pose('chai');me.bubble=drink+' ☕';me.until=performance.now()+3900;
      if(room)ui.send('chat',{text:'Ordered '+drink+' ☕'});
    })),p('Your order is announced in room chat. No purchases.'));
  }
  function party(){
    const prompts=['Who would get lost on the way back from the chai stall?','Who looks innocent but always bluffs?','Who would plan a trip and sleep through the alarm?','Who would secretly practise all night to win a rematch?','Who has the best excuse for being late?','Who would spend their last coins on chai for everyone?'];
    const {people,room}=state();let q=prompts[Math.floor(Math.random()*prompts.length)];
    show('Festival stage','party',button('Dance',()=>{sheet.close();pose('dance');},'gold'),el('h3','Most likely to…'),p(q),
      room?button('Ask in room chat',async()=>{if(await ui.send('chat',{text:q}))sheet.close();}):button('Pick a player',()=>tell(people[Math.floor(Math.random()*people.length)].name+' goes first.')),
      button('Another question',party),button('Truth or Dare · local',()=>arcade('party-open')));
  }
  function place(id){
    const options={home:()=>apartment(ui),pitch:games.sports,chai,fair:party,cinema:screening,vault,lake:()=>games.sport('Fishing')};options[id]?.();
  }
  function phone(){
    const {user,town,room,trial}=state();
    const options={'Trips':ui.trips,'Camera':camera,'Album':()=>gallery(),'Actions':gestures,'Avatar':look,'Contacts':()=>user?contacts():crew(),'Map':ui.guide,
      'My home':()=>place('home'),'Weather':atmosphere,'Time capsule':vault,'Records':achievements,'Cinema':screening,'Sports':games.sports};
    if(town&&!trial)options['Motor club']=garage;
    show('My phone','phone',el('small',(room?'Private room':'Practice')+' · '+(town?'Old City':'Rooftop')),grid(options));
  }
  return {place,phone,games,gestures};
}
