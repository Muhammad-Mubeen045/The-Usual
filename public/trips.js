import {river} from './river.js';
// Each destination is a separate walkable stage. Only map travel changes stage.
const layout=[[-18,1],[17,-6],[-3,-18],[0,11],[12,21]];
export const trips=[
 {id:'tide',title:'Coral Bay',region:'MAKRAN COAST',game:'Stone Skipper',color:'#5ef1de',bg:'#196978',event:'Glowing tide',skill:'Touch',root:196,
  spots:['Pier bells','Reef strings','Buoy drums','Harbour stage','Skipping cove']},
 {id:'frost',title:'Pine Pass',region:'NORTHERN HIGHLANDS',game:'Night Slalom',color:'#b4e8ff',bg:'#414b88',event:'Northern lights',skill:'Reflexes',root:164.81,
  spots:['Ice chimes','Cedar harp','Log drums','Fireside stage','Ski trail']},
 {id:'dune',title:'Ember Fort',region:'CHOLISTAN DUNES',game:'Star Thread',color:'#ffca7d',bg:'#8c4352',event:'Lantern ascent',skill:'Insight',root:220,
  spots:['Brass bells','Moon strings','Clay drums','Fort stage','Observatory']}
].map((t,i)=>{
  const z=400+200*i;
  return {...t,z,x:0,sites:layout.map(([x,y],j)=>({x,z:z+y,dx:x,dz:z+y+2.7,id:t.id+j,title:t.spots[j],y:1.55,r:4.4,index:j,
    action:j<3?'Compose':j===3?'Play show':t.game})),
    blocks:[...layout.map(([x,y])=>[x,z+y,1.36,1.18]),[-22,z-16,4.3,4.3],[23,z+11,3.9,4.2],[-16,z+20,4.1,3.7],[13,z-23,4.1,3.7],[-5,z+4,1.46,1.44],[5,z+4,1.46,1.44],[-9,z-9,1.44,1.45],[8,z-11,1.44,1.45]]};
});
export const tripAt=z=>Math.abs(z-river.z)<=145?river:trips.find(t=>Math.abs(t.z-z)<=64);
export const zone=z=>z<22?'terrace':z<300?'square':tripAt(z)?.id||'outside';
export const tripStops=[...trips,river].map(t=>({id:t.id,x:0,z:t.z+14}));
export const landing=(stop,seat)=>stop.x+(tripAt(stop.z)?[0,-1.5,1.5,-2.65,2.65,.74][seat]:0);
export const patterns=['10302530','10030402','10301032'];
export const validTrack=s=>typeof s==='string'&&/^[0-5]{8}$/.test(s)&&/[1-5]/.test(s);
export const emptySong=()=>({notes:['','',''],by:['','',''],revision:[0,0,0],show:0});
export function scoreSong(song,actor,slot,notes,revision){
  if(!Number.isInteger(slot)||slot<0||slot>2||!validTrack(notes)||song.revision[slot]!==revision)return false;
  song.notes[slot]=notes;song.by[slot]=actor;song.revision[slot]++;return true;
}
export function tune(text){
  if(typeof text!=='string'||text.length>40)return null;
  const [v,id,a,b,c,...rest]=text.split(':');
  const trip=trips.find(t=>t.id===id);
  return v==='song1'&&trip&&!rest.length&&[a,b,c].every(validTrack)?{trip,notes:[a,b,c]}:null;
}
export function storeTune(t,notes){
  if(!t||notes.length!==3||!notes.every(validTrack))return false;
  try{localStorage.setItem('theusual-song-'+t.id,['song1',t.id,...notes].join(':'));return true;}catch{return false;}
}
export function getTune(t){
  try{return tune(localStorage.getItem('theusual-song-'+t.id));}catch{return null;}
}
