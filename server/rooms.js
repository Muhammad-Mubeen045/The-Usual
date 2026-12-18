import {randomInt,randomUUID} from 'node:crypto';
import {fail} from './accounts.js';
import {deal,move,view} from '../public/bluff.js';
import {bound,seats,unpack,route,nextDrop,drops} from '../public/space.js';

const alphabet='23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const code=()=>Array.from({length:8},()=>alphabet[randomInt(alphabet.length)]).join('');
export function rooms(auth,notify) {
  const invited=new Map(), membership=new Map();
  function rotate(room) {
    invited.delete(room.code);
    do {room.code=code();} while(invited.has(room.code));
    room.until=Date.now()+30*60000;
    invited.set(room.code,room);
  }
  function send(r) { for(const p of r.players) notify(p.id); }
  function enter(r,u) {
    const seat=seats.findIndex((_,i)=>!r.players.some(p=>p.seat===i));
    const [x,y]=seats[seat];
    r.players.push({...u,x,y,seat,last:Date.now(),look:seat,wave:0});
    membership.set(u.id,r);
    send(r);
  }
  function leave(id) {
    const r=membership.get(id);
    if(!r) return;
    membership.delete(id);
    const host=r.players[0].id===id;
    r.players=r.players.filter(p=>p.id!==id);
    r.chat=r.chat.filter(m=>m.uid!==id);
    if(r.race){r.race=null;r.notice='Kite Run ended when a player left.';}
    if(r.game) {r.game=null;r.notice='A seat opened. The host can deal again.';}
    if(!r.players.length) invited.delete(r.code);
    else if(host) rotate(r);
    notify(id);send(r);
  }
  function state(id) {
    const r=membership.get(id);
    if(!r)return null;
    const me=r.players.find(p=>p.id===id);
    const host=r.players[0]===me;
    return {
      host, code:host?r.code:null, until:host?r.until:null,
      players:r.players.map(({name,x,y,seat,look,wave})=>({name,x,y,seat,look,wave})),
      chat:r.chat.map(({id,name,text})=>({id,name,text})),notice:r.notice,
      race:r.race||null,
      game:r.game?{...view(r.game,me.name),round:r.round}:null
    };
  }
  function act(u,action,b) {
    const r=membership.get(u.id);
    if(action==='leave')return leave(u.id);
    if(action==='create'||action==='join'){
      if(r)fail(409,'Leave this rooftop first.');
      if(action==='create'){
        if(invited.size>=256)fail(503,'All rooftops are occupied.');
        const room={players:[],chat:[],notice:'',game:null,banned:new Set()};
        rotate(room);return enter(room,u);
      }
      const room=typeof b.code==='string' && invited.get(b.code.toUpperCase());
      if(!room || room.until<Date.now() || room.banned.has(u.id) ||
          room.players.some(p=>auth.blocked(u.id,p.id)))fail(404,'Invite unavailable. Ask the host for a new code.');
      if(room.players.length>=6)fail(409,'All six seats are taken.');
      if(room.race?.target)fail(409,'Join after Kite Run.');
      room.race=null;
      if(room.game?.winners.length)room.game=null;
      if(room.game)fail(409,'The table is playing. Join between rounds.');
      return enter(room,u);
    }
    if(!r)fail(403,'Join a rooftop first.');
    const p=r.players.find(p=>p.id===u.id);
    p.last=Date.now();
    if(['start','rotate','remove','end','race'].includes(action)&&p!==r.players[0])
      fail(403,'Only the host can do that.');
    switch(action) {
      case 'rotate':rotate(r);break;
      case 'remove':case 'block':{
        const other=r.players.find(p=>p.name===b.name);
        if(!other||other===p)fail(400,'Select another player.');
        if(action==='block') {auth.block(p.id,other.id);return leave(p.id);}
        r.banned.add(other.id);rotate(r);return leave(other.id);
      }
      case 'report':{
        const m=r.chat.find(m=>m.id===b.id);
        if(!m||m.uid===p.id)fail(400,'Message unavailable.');
        auth.report(p.id,m.uid,m.text);return;
      }
      case 'chat':{
        if(typeof b.text!=='string'||!b.text.trim()||b.text.length>200)fail(400,'Write 1–200 characters.');
        const text=b.text.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,' ').trim();
        if(!text)fail(400,'Message empty.');
        r.chat.push({id:randomUUID(),uid:u.id,name:u.name,text});
        r.chat=r.chat.slice(-30);break;
      }
      case 'look':
        if(!Number.isInteger(b.look)||b.look<0||b.look>5)fail(400,'Select a jacket.');
        p.look=b.look;break;
      case 'walk':{
        if(![b.x,b.y].every(Number.isFinite))fail(400,'Invalid position.');
        const allowed=bound(b.x,b.y);
        if(r.race?.target){
          // Debit metres along an unobstructed path. Never accept a client score,
          // target or clock. Allow packets to arrive in small bursts.
          const at=unpack(p.x,p.y),dest=unpack(allowed.x,allowed.y);
          const credit=Math.min(6,p.credit+Math.max(0,p.last-p.movedAt)*.005);
          if(Math.hypot(at.x-dest.x,at.z-dest.z)>credit)fail(409,'Movement out of range.');
          const path=route(at,dest);
          let cursor=at,cost=0;
          for(const stop of path){cost+=Math.hypot(stop.x-cursor.x,stop.z-cursor.z);cursor=stop;}
          if(!path.length||cost>credit)fail(409,'Movement out of range.');
          p.credit=credit-cost;p.movedAt=p.last;
          const {target,scores}=r.race;
          if(Math.hypot(dest.x-target.x,dest.z-target.z)<=1.25){
            const entry=scores.find(s=>s.name===p.name);entry.points++;
            r.race.last=p.name;
            r.race.target=++r.race.caught===5?null:nextDrop(target,randomInt);
          }
        }
        Object.assign(p,allowed);break;
      }
      case 'wave':p.wave=Date.now();break;
      case 'race':{
        if(r.players.length<2||r.game||r.race?.target)fail(409,'Need two players and a free roof.');
        r.notice='';
        for(const a of r.players){a.credit=1.5;a.movedAt=p.last;}
        const options=drops.filter(d=>r.players.every(a=>{
          const v=unpack(a.x,a.y);return Math.hypot(v.x-d.x,v.z-d.z)>3;
        }));
        r.race={id:randomUUID(),target:options[randomInt(options.length)],caught:0,
          scores:r.players.map(a=>({name:a.name,points:0}))};
        break;
      }
      case 'start':
        if(r.race?.target)fail(409,'Finish Kite Run first.');
        r.race=null;
        if(r.players.length<2||r.game&&!r.game.winners.length)fail(409,'Need two players and a free table.');
        r.round=randomUUID();r.notice='';
        r.game=deal(r.players.map(p=>p.name),randomInt);break;
      case 'end':r.notice=r.race?'Host ended Kite Run.':'Host closed the table.';r.race=null;r.game=null;break;
      case 'move':
        if(!r.game||r.round!==b.round)fail(409,'That round has ended.');
        try {move(r.game,u.name,b);}catch(err){fail(409,err.message);}
        break;
      default: fail(404,'Unknown action.');
    }
    send(r);
  }
  function tick(connected) {
    for(const [id,r] of membership){
      const p=r.players.find(p=>p.id===id);
      if(connected.has(id))p.last=Date.now();
      else if(Date.now()-p.last>60000)leave(id);
    }
  }
  function touch(id){
    const p=membership.get(id)?.players.find(p=>p.id===id);
    if(p)p.last=Date.now();
  }
  return {act,state,leave,tick,touch};
}
