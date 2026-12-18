// Pure board rules. Random rolls and dealing are supplied by the room server in live play.
export const titles={chess:'Chess',ludo:'Ludo',domino:'Dominoes'};
const demand=x=>{if(!x)throw Error('That move is unavailable.');};
export const squares=[[6,1],[6,2],[6,3],[6,4],[6,5],[5,6],[4,6],[3,6],[2,6],[1,6],[0,6],[0,7],[0,8],[1,8],[2,8],[3,8],[4,8],[5,8],[6,9],[6,10],[6,11],[6,12],[6,13],[6,14],[7,14],[8,14],[8,13],[8,12],[8,11],[8,10],[8,9],[8,8],[9,8],[10,8],[11,8],[12,8],[13,8],[14,8],[14,7],[14,6],[13,6],[12,6],[11,6],[10,6],[9,6],[8,5],[8,4],[8,3],[8,2],[8,1],[8,0],[7,0],[6,0]];
export const colorOf=(i,n)=>n===2?i*2:i;
export function square(i,d,n){return (colorOf(i,n)*13+d)%52;}
export const safe=s=>[0,8].includes(s%13);
export function progress(d,r){return d<0?(r===6?0:-1):d+r<=56?d+r:-1;}
export const fits=(a,b)=>a.some(v=>v===b);
export function create(kind,names,random){
  demand(Object.hasOwn(titles,kind)&&names.length>=2&&names.length<=(kind==='chess'?2:4));
  const g={kind,names,turn:0,seq:0,result:'',note:''};
  if(kind==='chess')g.moves=[];
  if(kind==='ludo'){g.men=names.map(()=>[-1,-1,-1,-1]);g.die=0;}
  if(kind==='domino'){
    const bag=[];for(let a=0;a<=6;a++)for(let b=a;b<=6;b++)bag.push([a,b]);
    for(let i=bag.length-1;i>0;i--){const j=random(i+1);[bag[i],bag[j]]=[bag[j],bag[i]];}
    g.hands=names.map(()=>bag.splice(0,names.length===2?7:5));g.bag=bag;g.line=[];g.passes=0;
  }
  return g;
}
export function publicBoard(g,player){
  if(!g)return null;
  const {hands,bag,...data}=g;
  if(!hands)return data;
  return {...data,hand:hands[g.names.indexOf(player)]||[],counts:hands.map(h=>h.length),remaining:bag.length};
}
export function chessState(g,Chess){
  const c=new Chess();for(const m of g.moves)c.move(m);return c;
}
export function take(g,who,action,random,Chess){
  demand(g&&!g.result&&g.names[g.turn]===who&&g.seq===action.seq&&action.round===g.round);
  const i=g.turn,n=g.names.length,next=()=>g.turn=(g.turn+1)%n;
  const win=()=>g.result=who+' wins';
  if(g.kind==='chess'){
    demand(typeof action.move==='string'&&/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(action.move));
    const board=chessState(g,Chess),m=board.move({from:action.move.slice(0,2),to:action.move.slice(2,4),promotion:action.move[4]||'q'});
    demand(m);g.moves.push(m.san);g.note=who+' · '+m.san;next();
    if(board.isCheckmate())win();else if(board.isDraw()||g.moves.length>=500)g.result='Draw';
  }else if(g.kind==='ludo'){
    if(!g.die){
      demand(action.roll===true);g.die=1+random(6);g.note=who+' rolled '+g.die;
      if(!g.men[i].some(v=>progress(v,g.die)>=0)){g.note+=' · No move';g.die=0;next();}
    }else{
      demand(Number.isInteger(action.token)&&action.token>=0&&action.token<4);
      const d=progress(g.men[i][action.token],g.die);demand(d>=0);
      g.men[i][action.token]=d;const s=square(i,d,n);let hit=false;
      if(d<=50&&!safe(s))for(let j=0;j<n;j++)if(j!==i)g.men[j]=g.men[j].map(v=>{
        if(v>=0&&v<=50&&square(j,v,n)===s){hit=true;return -1;}return v;
      });
      if(hit)g.note=who+' sent a piece home';
      if(g.men[i].every(v=>v===56))win();
      if(!hit&&g.die!==6)next();g.die=0;
    }
  }else{
    const hand=g.hands[i],l=g.line[0]?.[0],r=g.line.at(-1)?.[1];
    if(action.draw){
      demand(g.line.length&&!hand.some(t=>fits(t,l)||fits(t,r)));
      if(g.bag.length){hand.push(g.bag.pop());g.note=who+' drew a tile';}
      else{
        g.passes++;g.note=who+' passed';next();
        if(g.passes===n){
          const sums=g.hands.map(h=>h.flat().reduce((a,b)=>a+b,0));
          g.result=g.names.filter((_,k)=>sums[k]===Math.min(...sums)).join(' + ')+' · Fewest pips';
        }
      }
    }else{
      demand(Number.isInteger(action.tile)&&hand[action.tile]);
      const tile=[...hand[action.tile]],left=action.left===true;
      if(g.line.length){
        demand(fits(tile,left?l:r));
        if(left?tile[1]!==l:tile[0]!==r)tile.reverse();
      }
      hand.splice(action.tile,1);if(left)g.line.unshift(tile);else g.line.push(tile);
      g.passes=0;g.note=who+' played '+tile.join(' | ');if(!hand.length)win();next();
    }
  }
  g.seq++;
}
