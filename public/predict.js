import {dealReads,chooseRead,readView,advanceRead,questions} from './instinct.js';
export function prediction({show,sheet,el,p,button,state,send,tell,tone}){
  let local=null,live=null,page='',pending=false;
  function present(head,...content){
    page=head;show('Read the Room','read',...content);
  }
  function menu(){
    const {room}=state();
    if(room?.reads)return render(room.reads);
    const actions=[];
    if(room){
      if(room.host)actions.push(button('Start with friends',()=>send('read'),'gold'));
      else actions.push(p('The host can start the game for your group.'));
    }else{
      if(local)actions.push(button('Resume on this phone',pass,'teal'));
      const names=Array.from({length:6},(_,i)=>'Player '+(i+1));
      const n=el('select');n.setAttribute('aria-label','People playing');
      for(let i=2;i<=6;i++)n.add(new Option(i+' players',i));
      actions.push(n,button('Pass one phone',()=>{
        local=dealReads(names.slice(0,Number(n.value)),n=>Math.floor(Math.random()*n),'local');pass();
      },'gold'));
    }
    present('menu',el('small','2–6 friends   /   One turn in the spotlight each'),p('One of you answers for yourself. Everyone else guesses your choice in secret. Each match earns the guesser one point. See all answers together.'),...actions);
  }
  function pass(){
    const seat=local.answers.indexOf(null);
    if(seat<0)return render(readView(local,local.names[0]));
    const name=local.names[seat];
    present('handoff',el('h3','Pass to '+name),p('Keep the next screen to yourself.'),button('I’m '+name,()=>render(readView(local,name),name),'gold'));
  }
  function render(g,player){
    const {room,user}=state(),name=player||user,star=g.names[g.index],q=questions[g.q],isMe=star===name;
    const token={index:g.index,id:g.id};
    const items=[el('small','ROUND '+(g.index+1)+' / '+g.names.length+'    •    '+star+' in the spotlight'),el('h3',q[0])];
    if(g.reveal){
      tone(784,100,true);
      const last=g.index===g.names.length-1;
      items.push(el('b',star+' chose “'+q[1+g.answers[g.index]]+'”','matchWin'));
      g.names.forEach((n,i)=>{
        if(i!==g.index)items.push(p(n+'   ·   '+q[1+g.answers[i]]+(g.answers[i]===g.answers[g.index]?'  ✓ +1':'')));
      });
      const leaders=g.names.filter((_,i)=>g.points[i]===Math.max(...g.points));
      items.push(el('h3',last?'Best read   ·   '+leaders.join(' + '):'Score'),p(g.names.map((n,i)=>n+' '+g.points[i]).join('   /   ')));
      if(!room||room.host){
        if(last)items.push(button('Finish game',()=>{if(room)return send('end');local=null;sheet.close();},'gold'));
        else items.push(button('Next round',()=>{if(room)return send('advance',token);if(advanceRead(local,token))pass();},'gold'));
      }else items.push(p('Waiting for the host.'));
    }else if(g.own!==null){
      items.push(p('Answer locked. Waiting for '+g.names.filter((_,i)=>!g.ready[i]).join(', ')+'.'));
    }else{
      items.push(p(isMe?'Choose for yourself.':'Which answer will '+star+' choose?'));
      q.slice(1).forEach((title,pick)=>items.push(button(title,async()=>{
        if(pending)return;
        if(room){pending=true;try{await send('predict',{...token,pick});}finally{pending=false;}}
        else if(chooseRead(local,name,{...token,pick}))pass();
      },'readPick')));
    }
    if(room?.host)items.push(button('End for everyone',()=>send('end')));
    present('round',...items);
  }
  function sync(g){
    const prev=live;live=g;
    if(!g){if(prev&&page&&sheet.open&&state().mode==='read')sheet.close();return;}
    if(!prev||prev.id!==g.id){
      if(!sheet.open||['read','crew','games'].includes(state().mode))render(g);
      else tell('Read the Room has started. Join from Games.');
    }else if(sheet.open&&state().mode==='read'&&(g.index!==prev.index||g.ready.join()!==prev.ready.join()))render(g);
  }
  return {menu,sync};
}
