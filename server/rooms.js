import {patternOK,keyOK,emptyBar,kits} from '../public/synth.js';
import {landing,tripAt,zone,tripStops,scoreSong,validTrack,emptySong} from '../public/trips.js';
import {dealReads,chooseRead,readView,advanceRead} from '../public/instinct.js';
import {Chess} from 'chess.js';
import {create,take,publicBoard} from '../public/play.js';
import {arrivals,inTown} from '../public/hood.js';
import {valid} from '../public/styleData.js';
import {randomInt,randomUUID} from 'node:crypto';
import {fail} from './accounts.js';
import {deal,move,view} from '../public/bluff.js';
import {pack,bound,seats,unpack,route,nextDrop,drops} from '../public/space.js';

const partOK=n=>Number.isInteger(n)&&n>=-1&&n<kits.length; // -1 is the floor
const alphabet='23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const code=()=>Array.from({length:8},()=>alphabet[randomInt(alphabet.length)]).join('');
export function rooms(auth,notify,dispatch=()=>{}) {
  const invited=new Map(), membership=new Map();
  function rotate(room) {
    invited.delete(room.code);
    do {room.code=code();} while(invited.has(room.code));
    room.until=Date.now()+30*60000;
    invited.set(room.code,room);
  }
  function send(r) { for(const p of r.players) notify(p.id); }
  function jamView(r,me){
    const playing=r.players.filter(p=>p.band);
    if(!playing.length)return null;
    return {bpm:r.bpm,origin:r.beat,players:playing.map(p=>({name:p.name,rec:p.band.rec,part:p.band.part,...(me.band?{bar:p.band.bar,dance:p.band.dance,cheer:p.band.cheer}:{})}))};
  }
  function hits(u,b){
    const r=membership.get(u.id),p=r?.players.find(v=>v.id===u.id);
    if(!p?.band||p.band.part<0||b.session!==p.band.session)fail(403,'Join the jam first.');
    const now=Date.now();
    if(!Number.isSafeInteger(b.seq)||b.seq<=p.band.seq||!Array.isArray(b.notes)||!b.notes.length||b.notes.length>8||!b.notes.every(keyOK))
      fail(409,'Invalid or out-of-order notes.');
    const credit=Math.min(24,p.band.credit+Math.max(0,now-p.band.when)*.024);
    if(credit<b.notes.length)fail(429,'Play a little slower.');
    p.band.credit=credit-b.notes.length;p.band.seq=b.seq;p.band.when=now;p.last=now;
    for(const v of r.players)if(v!==p&&v.band)dispatch(v.id,{from:p.name,notes:b.notes,at:now});
  }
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
    const leaving=r.players.find(p=>p.id===id).name;
    r.players=r.players.filter(p=>p.id!==id);
    r.chat=r.chat.filter(m=>m.uid!==id);
    if(r.race){r.race=null;r.notice='Kite Run ended when a player left.';}
    if(r.reads){r.reads=null;r.notice='Prediction game ended when someone left.';}
    for(const song of Object.values(r.songs))song.by=song.by.map(n=>n===leaving?'':n);
    if(r.board){r.board=null;r.notice='Board closed when a player left.';}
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
    const offer=me.offer?.until>Date.now()&&r.players.some(v=>v.id===me.offer.source)?{id:me.offer.id,from:me.offer.from}:null;
    return {
      lanterns:r.lanterns?.at+10000>Date.now()?r.lanterns:null,
      host,offer,jam:jamView(r,me),reads:readView(r.reads,me.name),songs:r.songs,serverTime:Date.now(), code:host?r.code:null, until:host?r.until:null,
      players:r.players.map(({name,x,y,seat,look,wave,avatar,ride,pose,posed,lastTrip})=>({name,x,y,seat,look,wave,avatar,ride,pose,posed,lastTrip})),
      chat:r.chat.map(({id,name,text})=>({id,name,text})),notice:r.notice,
      board:publicBoard(r.board,me.name),race:r.race||null,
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
        const room={songs:{},players:[],chat:[],notice:'',game:null,banned:new Set()};
        rotate(room);return enter(room,u);
      }
      const room=typeof b.code==='string' && invited.get(b.code.toUpperCase());
      if(!room || room.until<Date.now() || room.banned.has(u.id) ||
          room.players.some(p=>auth.blocked(u.id,p.id)))fail(404,'Invite unavailable. Ask the host for a new code.');
      if(room.players.length>=6)fail(409,'All six seats are taken.');
      if(room.race?.target)fail(409,'Join after Kite Run.');
      room.race=null;
      if(room.game?.winners.length)room.game=null;
      if(room.board?.result)room.board=null;
      if(room.reads||room.board||room.game)fail(409,'The table is playing. Join between rounds.');
      return enter(room,u);
    }
    if(!r)fail(403,'Join a rooftop first.');
    const p=r.players.find(p=>p.id===u.id);
    p.last=Date.now();
    if(['start','rotate','remove','end','race','board','read','advance'].includes(action)&&p!==r.players[0])
      fail(403,'Only the host can do that.');
    if(r.reads&&['start','board','race'].includes(action))fail(409,'Close the prediction game first.');
    if(['read','race','start','board','perform'].includes(action)&&r.players.some(v=>v.band))
      fail(409,'Let the musicians close Jam first.');
    switch(action) {
      case 'jam':{
        if(typeof b.session!=='string'||!/^([a-f0-9]{24})$/.test(b.session))fail(400,'Invalid session.');
        if(b.op==='join'){
          if(r.game||r.board||r.reads||r.race?.target)fail(409,'Finish your current game first.');
          const part=b.part===undefined?0:b.part;
          if(!partOK(part))fail(400,'Unknown part.');
          if(!r.players.some(v=>v.band)){r.beat=Date.now();r.bpm=108;}
          p.band={part,dance:'sway',cheer:null,keep:Date.now(),session:b.session,seq:0,when:Date.now(),credit:24,rec:false,bar:emptyBar()};
        }else{
          if(!p.band||p.band.session!==b.session)fail(409,'Jam closed.');
          if(b.op==='keep'){p.band.keep=Date.now();return;}
          if(b.op==='leave')delete p.band;
          else if(b.op==='part'&&partOK(b.part)){
            p.band.part=b.part;
            if(b.part<0)p.band.bar=emptyBar();
          }else if(b.op==='dance'&&p.band.part===-1&&['sway','bhangra','clap','bounce'].includes(b.dance)){
            p.band.dance=b.dance;
          }else if(b.op==='cheer'&&['love','encore','fire'].includes(b.cheer)){
            const now=Date.now();
            if(p.cheered&&now-p.cheered<1200)fail(429,'Wait a beat.');
            p.cheered=now;p.band.cheer={kind:b.cheer,at:now};
          }else if(b.op==='record'&&typeof b.active==='boolean')p.band.rec=b.active;
          else if(b.op==='loop'&&p.band.part>=0&&patternOK(b.bar))p.band.bar=b.bar.map(a=>[...a]);
          else if(b.op==='tempo'&&p===r.players[0]&&Number.isInteger(b.bpm)&&b.bpm>=60&&b.bpm<=168){
            r.bpm=b.bpm;r.beat=Date.now()+350;
          }else fail(400,'Invalid jam setting.');
        }
        break;
      }
      case 'read':{
        if(r.reads||r.board||r.game||r.race?.target||r.players.length<2)fail(409,'Need two friends and an open table.');
        r.reads=dealReads(r.players.map(v=>v.name),randomInt,randomUUID());break;
      }
      case 'predict':if(!chooseRead(r.reads,p.name,b))fail(409,'That answer is locked.');break;
      case 'advance':if(!advanceRead(r.reads,b))fail(409,'Wait for everyone to answer.');break;
      case 'compose':case 'perform':{
        const loc=unpack(p.x,p.y),trip=tripAt(loc.z);
        if(!trip||trip.id==='river'||trip.id!==b.trip||r.game||r.board||r.reads)fail(409,'Visit the instrument between rounds.');
        const slot=action==='compose'?b.slot:3;
        const site=trip.sites[slot];
        if(!Number.isInteger(slot)||slot<0||slot>3||Math.hypot(loc.x-site.x,loc.z-site.z)>4.9)fail(409,'Move closer to this station.');
        const song=r.songs[trip.id]??emptySong();
        if(Date.now()-song.show<20000)fail(409,'Let the show finish first.');
        if(action==='compose'){
          if(!scoreSong(song,p.name,slot,b.notes,b.revision))fail(409,'Reopen this instrument to load the latest part.');
        }else{
          if(!song.notes.every(validTrack))fail(409,'Record all three parts first.');
          song.show=Date.now();
        }
        r.songs[trip.id]=song;break;
      }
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
        if(b.avatar!=null&&!valid(b.avatar))fail(400,'Invalid character choices.');
        p.avatar=b.avatar??null;p.look=b.look;break;
      case 'board':{
        if(r.game||r.race?.target||r.board)fail(409,'Close the current game first.');
        try{r.board=create(b.kind,r.players.map(p=>p.name),randomInt);r.board.round=randomUUID();}
        catch{fail(400,'Chess needs two players. Ludo and dominoes need two to four.');}
        break;
      }
      case 'piece':{
        try{take(r.board,p.name,b,randomInt,Chess);}catch{fail(409,'That move is unavailable. Check the turn and try again.');}
        break;
      }
      case 'travel':{
        const stop=[...arrivals,...tripStops].find(s=>s.id===b.stop);
        if(!stop||r.reads||r.board||r.race?.target||r.game&&!r.game.winners.length)fail(409,'Travel after the round ends.');
        Object.assign(p,pack(landing(stop,p.seat),stop.z));p.ride=0;p.lastTrip=(p.lastTrip||0)+1;break;
      }
      case 'offer':{
        const target=r.players.find(v=>v.name===b.name);
        if(!target||p===target||Math.hypot((target.x-p.x)/83,(target.y-p.y)/63)>5.5)fail(409,'Move closer first.');
        if(target.offer?.until>Date.now()||Date.now()-(p.offered||0)<10000)fail(409,'Wait before offering again.');
        p.offered=Date.now();target.offer={source:u.id,id:randomUUID(),from:p.name,until:Date.now()+18000};break;
      }
      case 'respond':{
        const other=r.players.find(v=>v.id===p.offer?.source);
        if(!other||!p.offer||p.offer.id!==b.id||p.offer.until<Date.now()||Math.hypot((other.x-p.x)/83,(other.y-p.y)/63)>5.5)fail(409,'Invitation has expired.');
        if(b.yes===true)for(const a of [p,other]){a.pose='salute';a.posed=Date.now();}
        delete p.offer;break;
      }
      case 'pose':{
        if(!['dance','clap','chai','sit','jump','wave','salute','celebrate'].includes(b.pose))fail(400,'Unknown pose.');
        p.pose=b.pose;p.posed=Date.now();break;
      }
      case 'ride':{
        if(!Number.isInteger(b.ride)||b.ride<0||b.ride>3||zone(unpack(p.x,p.y).z)!=='square')fail(400,'Use the garage in town.');
        p.ride=b.ride;break;
      }
      case 'walk':{
        if(![b.x,b.y].every(Number.isFinite))fail(400,'Invalid position.');
        const allowed=bound(b.x,b.y);
        if(zone(unpack(p.x,p.y).z)!==zone(unpack(allowed.x,allowed.y).z))fail(409,'Use the map to switch locations.');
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
      case 'wave':{
        const now=Date.now();
        p.wave=now;
        const together=r.players.filter(v=>v.wave&&v.wave>=now-2800&&!inTown(unpack(v.x,v.y).z));
        if(together.length>=2&&together.includes(p)&&!r.race){
          if(!r.lanterns||now-r.lanterns.at>12000)
            r.lanterns={at:now,colors:together.map(v=>v.look)};
          else if(now-r.lanterns.at<1700&&together.length>r.lanterns.colors.length)
            r.lanterns.colors=together.map(v=>v.look);
        }
        break;
      }
      case 'race':{
        if(r.players.some(a=>inTown(unpack(a.x,a.y).z)))fail(409,'Meet on the rooftop for Kite Run.');
        if(r.players.length<2||r.board||r.game||r.race?.target)fail(409,'Need two players and a free roof.');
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
        if(r.players.length<2||r.board||r.game&&!r.game.winners.length)fail(409,'Need two players and a free table.');
        r.round=randomUUID();r.notice='';
        r.game=deal(r.players.map(p=>p.name),randomInt);break;
      case 'end':r.reads=null;r.notice=r.race?'Host ended Kite Run.':'Host closed the table.';r.race=null;r.game=null;r.board=null;break;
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
      if(p.band&&Date.now()-p.band.keep>45000){delete p.band;send(r);}
      if(connected.has(id))p.last=Date.now();
      else if(Date.now()-p.last>60000)leave(id);
    }
  }
  function touch(id){
    const p=membership.get(id)?.players.find(p=>p.id===id);
    if(p)p.last=Date.now();
  }
  function position(id){
    const p=membership.get(id)?.players.find(a=>a.id===id);
    return p?{x:p.x,y:p.y}:null;
  }
  return {act,state,leave,tick,touch,position,hits};
}
