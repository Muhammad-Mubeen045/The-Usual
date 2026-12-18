import {Chess} from './chess.js';
import {create,take,publicBoard,chessState,titles,square,squares,safe,progress,fits,colorOf} from './play.js';

export function makeBoards({show,el,button,p,row,sheet,send,state,tell,tone}){
  let local=null,selected='',live=null,shown=false,choice='q',pending=false;
  const random=n=>Math.floor(Math.random()*n);
  sheet.addEventListener('close',()=>{shown=false;selected='';});
  function menu(kind){
    const {room}=state();
    if(room){
      if(live)return render(live);
      if(!room.host)return tell('Ask the host to start a board game.');
      return send('board',{kind});
    }
    const seats=[];
    for(let n=2;n<=(kind==='chess'?2:4);n++)seats.push(button(n+' players',()=>{
      local=create(kind,Array.from({length:n},(_,i)=>'Player '+(1+i)),random);
      selected='';render(publicBoard(local,local.names[0]));
    },'gold'));
    if(local?.kind===kind&&!local.result)seats.unshift(button('Continue round',()=>render(publicBoard(local,local.names[local.turn]))));
    show(titles[kind],'boards',p('Pass one phone between players, or start a private room in Friends.'),...seats);
  }
  function render(g){
    if(!g)return;
    shown=true;
    const {room,user}=state(),mine=!g.result&&(!room||user===g.names[g.turn]),items=[];
    const play=async action=>{
      if(!mine||pending)return;
      selected='';tone(550,80,true);
      const msg={...action,round:g.round,seq:g.seq};
      if(room){pending=true;try{await send('piece',msg);}finally{pending=false;}return;}
      try{take(local,g.names[g.turn],msg,random,Chess);}catch{return tell('Choose a legal move.');}
      const redraw=()=>render(publicBoard(local,local.names[local.turn]));
      if(g.kind==='domino'&&local.turn!==g.turn&&!local.result){
        show('Pass the phone','board',button('Show '+local.names[local.turn]+'’s tiles',redraw,'gold'));return;
      }
      redraw();
    };
    items.push(el('b',g.result||g.names[g.turn]+(mine?' · Your turn':' · Thinking…')),el('small',g.note||'First move'));
    if(g.kind==='chess'){
      const chess=chessState(g,Chess),grid=el('div','','chessGrid');
      const symbols={k:'♚',q:'♛',b:'♝',r:'♜',n:'♞',p:'♟'};
      const options=selected?chess.moves({square:selected,verbose:true}):[];
      for(let i=0;i<64;i++){
        const rank=8-Math.floor(i/8),file=i%8,key='abcdefgh'[file]+rank,piece=chess.get(key);
        const legal=options.some(m=>m.to===key);
        const b=button(piece?(piece.type==='p'&&piece.color==='w'?'♙':symbols[piece.type]+'︎'):'',()=>{
          if(!mine)return;
          if(legal)return play({move:selected+key+choice});
          selected=piece?.color===chess.turn()&&key!==selected?key:'';render(g);
        },(rank+file)%2?'light':'dark');
        b.setAttribute('aria-label',key);if(piece?.color==='w')b.classList.add('ivory');
        if(key===selected||legal)b.classList.add(key===selected?'chosen':'legal');
        grid.append(b);
      }
      const promote=el('select');for(const [k,v] of Object.entries({q:'Queen',b:'Bishop',n:'Knight',r:'Rook'}))promote.add(new Option(v,k,false,k===choice));
      promote.onchange=()=>choice=promote.value;items.push(grid,row(el('span','Promote to'),promote));
    }else if(g.kind==='ludo'){
      const grid=el('div','','ludoGrid'),colors=['#fc8562','#70c7a4','#eeca6e','#91adff'];
      const spot=(x,y,cls,txt='')=>{const a=el('span',txt,cls);a.style.gridArea=(x+1)+' / '+(y+1);grid.append(a);return a;};
      squares.forEach(([x,y],k)=>spot(x,y,'track',safe(k)?'✦':''));
      const loc=new Map();
      for(let j=0;j<g.names.length;j++){
        const c=colorOf(j,g.names.length),col=colors[c];
        const rotate=(x,y)=>{for(let r=0;r<c;r++)[x,y]=[y,14-x];return [x,y];};
        for(let v=1;v<7;v++)spot(...rotate(7,v),'track').style.background=col;
        for(let k=0;k<4;k++){
          const d=g.men[j][k],pt=d<0?rotate(1+3*(k>>1),1+3*(k%2)):d<=50?squares[square(j,d,g.names.length)]:rotate(7,d-50);
          const key=pt.join(),pos=loc.get(key)||0;loc.set(key,pos+1);
          const dot=spot(...pt,'pawn',String(k+1));dot.style.background=col;dot.style.transform='translate('+(pos%2*32)+'%,'+(Math.floor(pos/2)*28)+'%)';
        }
      }
      items.push(grid);
      const controls=row();const color=colors[colorOf(g.turn,g.names.length)];
      if(!g.die){const b=button('Roll dice',()=>play({roll:true}),'gold');b.disabled=!mine;b.style.background=color;controls.append(b);}
      else{controls.append(el('b','Roll '+g.die));g.men[g.turn].forEach((d,k)=>{
        const b=button(String(k+1),()=>play({token:k}),'gold');b.style.background=color;b.disabled=!mine||progress(d,g.die)<0;controls.append(b);
      });}
      items.push(controls,p('Roll six to leave home. A six or capture earns another turn. Stars are safe. Reach the end of your lane by exact roll.'));
    }else{
      const line=el('div','','tiles');
      g.line.forEach(t=>line.append(el('b',t.join('│'),'bone')));items.push(line);
      const hand=el('div','','tiles');
      g.hand.forEach(([a,b],k)=>{
        const group=el('div','','dominoTile'),l=button('←',()=>play({tile:k,left:true})),r=button('→',()=>play({tile:k}));
        l.disabled=!mine||g.line.length&&!fits([a,b],g.line[0][0]);r.disabled=!mine||g.line.length&&!fits([a,b],g.line.at(-1)[1]);
        group.append(l,el('b',a+'│'+b,'bone'),r);hand.append(group);
      });
      items.push(el('small','Your tiles · match the left or right end'),hand);
      if(mine)items.push(button(g.remaining?'Draw tile · '+g.remaining:'Pass',()=>play({draw:true})));
    }
    if(room?.host)items.push(button('Close board for everyone',async()=>{if(await send('end'))sheet.close();}));
    if(!room&&g.result)items.push(button('Play again',()=>menu(g.kind),'gold'));
    show(titles[g.kind],'board',...items);
  }
  return {menu,sync(g){
    const fresh=g&&live?.round!==g.round,diff=g&&g.seq!==live?.seq;
    live=g;
    if(!g){if(shown&&sheet.open&&Object.values(titles).includes(sheet.querySelector('h2').textContent))sheet.close();shown=false;return;}
    if(fresh||shown&&diff){selected='';render(g);}
  }};
}
