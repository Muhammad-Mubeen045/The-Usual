import {replayInfo,encodeReplay} from './replay.js';
export function contactPanel({api,show,el,row,p,button,tell,state,sheet,challenge}){
  let load=0;
  const run=async(op,name,extra={})=>{
    try{return await api('contacts',{op,name,...extra});}catch(e){tell(e.message);return null;}
  };
  async function list(){
    const ticket=++load,data=await run('list');
    if(!data||load!==ticket)return;
    const input=el('input');input.placeholder='Exact player nickname';input.maxLength=18;
    const add=button('Send friend request',async()=>{if(await run('ask',input.value.toLowerCase().trim()))list();},'gold');
    const children=[input,add,button('Refresh',list)];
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
  async function thread(name){
    const ticket=++load,data=await run('read',name);if(!data||load!==ticket)return;
    const msgs=el('div','','mail');
    for(const m of data.items){
      const card=el('div','','message');
      const replay=replayInfo(m.text);
      card.append(el('small',m.mine?'You':name),p(replay?'Street circuit · '+(replay.time/1000).toFixed(1)+' s':m.text??'Sealed until '+new Date(m.opens).toLocaleString()));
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
    const confirm=op=>show(op==='block'?'Block player?':'Remove friend?','confirm',
      p('This erases your shared mail and sealed notes.'+(op==='block'?' You will also leave your room.':'')),
      button('Confirm',async()=>{if(await run(op,name)){if(op==='block')sheet.close();else list();}},'danger'),button('Cancel',()=>thread(name)));
    items.push(row(button('Unfriend',()=>confirm('remove')),button('Block',()=>confirm('block'),'danger')));
    show(name,'mail',...items);msgs.scrollTop=msgs.scrollHeight;
  }
  return list;
}
