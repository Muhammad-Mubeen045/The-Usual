import {trips,tune,getTune} from './trips.js';
import {replayInfo,encodeReplay} from './replay.js';
export function contactPanel({seek,listen,api,show,el,row,p,button,tell,state,sheet,challenge}){
  let load=0;
  const run=async(op,name,extra={})=>{
    try{return await api('contacts',{op,name,...extra});}catch(e){tell(e.message);return null;}
  };
  async function list(){
    const ticket=++load,data=await run('list');
    if(!data||load!==ticket)return;
    const input=el('input');input.placeholder='Exact player nickname';input.maxLength=18;
    const add=button('Send friend request',async()=>{if(await run('ask',input.value.toLowerCase().trim()))list();},'gold');
    const children=[input,add,row(button('Refresh',list),button('Privacy controls',privacy))];
    for(const {name,status,online} of data.people){
      if(status==='friend')children.push(button(name+(online?' · Online':' · Offline'),()=>thread(name),online?'teal':''));
      else{
        const line=row(el('span',name));
        if(status==='received')line.append(button('Accept',async()=>{if(await run('accept',name))list();},'teal'));
        line.append(button(status==='sent'?'Cancel':'Decline',async()=>{if(await run('remove',name))list();}));
        if(status==='received')line.append(button('Block',async()=>{if(await run('block',name)){sheet.close();}}));
        children.push(line);
      }
    }
    show('Friends & mail','inbox',...children);
  }
  async function privacy(){
    const ticket=++load,d=await run('privacy');
    if(!d||ticket!==load||!sheet.open)return;
    function option(label,key){
      return row(el('span',label),button(d[key]?'On':'Off',async()=>{
        const data={presence:d.presence,requests:d.requests,[key]:!d[key]};
        if(await run('setPrivacy',undefined,data))privacy();
      },d[key]?'teal':''));
    }
    const blocks=d.blocked.map(name=>row(el('b',name),button('Unblock',()=>show('Unblock '+name+'?','confirm',
      p('They can share rooms with you again unless they have also blocked you. Your old friendship and messages stay deleted.'),
      button('Unblock player',async()=>{if(await run('unblock',name))privacy();},'gold'),button('Cancel',privacy)))));
    show('Privacy controls','privacy',option('Show online to friends','presence'),option('Allow new requests','requests'),
      p('These settings apply to your account. People in a room can always see who joined. Existing friends can still send mail.'),
      el('h3','Blocked players'),...(blocks.length?blocks:[p('No blocked players.')]),button('Friends & mail',list));
  }
  async function thread(name){
    const ticket=++load,data=await run('read',name);if(!data||load!==ticket)return;
    const msgs=el('div','','mail');
    for(const m of data.items){
      const card=el('div','','message');
      const replay=replayInfo(m.text),mix=tune(m.text);
      const t=trips.find(t=>t.sites.some(s=>s.id===m.landmark)),site=t?.sites.find(s=>s.id===m.landmark);
      card.append(el('small',m.mine?'You':name),p(mix?mix.trip.title+' · music postcard':replay?'Street circuit · '+(replay.time/1000).toFixed(1)+' s':m.text??'Sealed until '+new Date(m.opens).toLocaleString()));
      if(site){
        card.lastChild.textContent=m.mine?'Hidden at '+site.title+' · '+m.text:'A letter waits at '+site.title+' in '+t.title+'.';
        if(!m.mine)card.append(button('Find letter',()=>show('Find a letter','seek',
          p('Travel to '+t.title+' and look near '+site.title+'. Only your character’s game position is used.'),
          p(state().room?'Other players in your room can see your character travel. The message stays private to the thread.':'Start a private room for this trip. Nobody joins without an invite.'),
          button(state().room?'Go to '+t.title:'Create room and go',()=>seek(t,site,name,m.id,()=>thread(name)),'gold'),button('Cancel',()=>thread(name)))));
      }
      if(mix)card.append(button('Play postcard',()=>listen(mix),'teal'));
      if(replay)card.append(button('Race this replay',()=>challenge(replay),'gold'));
      if(!m.mine&&m.text)card.append(button('Report',async()=>{if(await run('report',name,{message:m.id}))tell('Report received.');}));
      msgs.append(card);
    }
    const input=el('input');input.placeholder='Write a private message';input.maxLength=200;
    const delay=el('select');
    for(const [label,t] of [['Send now',0],['Open in 1 min',60000],['Tomorrow',86400000],['In a week',604800000],['In 30 days',2592000000],['In a year',31536000000]])delay.add(new Option(label,t));
    const items=[row(button('Friends',list),button('Refresh',()=>thread(name))),msgs,input,row(delay,button('Send',async()=>{
      if(await run('write',name,{text:input.value,delay:Number(delay.value)}))thread(name);
    },'gold'))];
    items.push(button('Hide a letter',()=>{
      const spots=el('select');spots.setAttribute('aria-label','Letter landmark');
      for(const t of trips)for(const s of t.sites)spots.add(new Option(t.title+' · '+s.title,s.id));
      input.placeholder='A note for '+name;
      show('Hide a letter','letter',p('Choose where your friend will find it. They see a clue when the timer ends. The note disappears 30 days after that time.'),spots,input,delay,
        button('Hide for '+name,async()=>{
          if(await run('write',name,{text:input.value,delay:Number(delay.value),landmark:spots.value}))thread(name);
        },'gold'),button('Cancel',()=>thread(name)));
    }));
    if(state().room?.host)items.push(button('Send room invite',async()=>{
      const code=state().room?.code;
      if(code&&await run('write',name,{text:'Meet me on the roof · '+code}))thread(name);
    }));
    for(let ride=1;ride<=3;ride++){
      let shared;try{shared=encodeReplay(JSON.parse(localStorage.getItem('theusual-drive-'+ride)),ride);}catch{}
      if(shared)items.push(button('Send '+['','bike','motorbike','car'][ride]+' ghost · game route and time',async()=>{
        if(await run('write',name,{text:shared}))thread(name);
      }));
    }
    for(const t of trips){
      const mix=getTune(t);
      if(mix)items.push(button('Send '+t.title+' song · notes only',async()=>{
        if(await run('write',name,{text:['song1',t.id,...mix.notes].join(':')}))thread(name);
      }));
    }
    const confirm=op=>show(op==='block'?'Block player?':'Remove friend?','confirm',
      p('This erases your shared mail and sealed notes.'+(op==='block'?' You will also leave your room.':'')),
      button('Confirm',async()=>{if(await run(op,name)){if(op==='block')sheet.close();else list();}},'danger'),button('Cancel',()=>thread(name)));
    items.push(row(button('Unfriend',()=>confirm('remove')),button('Block',()=>confirm('block'),'danger')));
    show(name,'mail',...items);msgs.scrollTop=msgs.scrollHeight;
  }
  list.privacy=privacy;return list;
}
