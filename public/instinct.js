// One person chooses for themselves. Everyone else predicts that answer privately.
export const questions=[
  ['A 2 am text says “come outside”. What do I do?','Shoes on. No questions.','Send a question mark','Pretend I’m asleep'],
  ['I get the last seat on a road trip. Where am I?','Taking over the playlist','Asleep in ten minutes','Navigating with confidence, badly'],
  ['Which would I keep for ten years?','A terrible group selfie','A voice note that makes me laugh','A ticket from the best night out'],
  ['Someone brings out old school photos. I…','Hide the evidence','Ask for a copy','Make it the group icon'],
  ['My most likely excuse for being late?','Traffic','One last thing','I just woke up'],
  ['One free evening. Where do you find me?','Chai and a long conversation','Somewhere with a scoreboard','Under a blanket'],
  ['We get caught in the rain. What do I save first?','My shoes','The food','The group photo'],
  ['Give me a surprise birthday. What happens?','I plan it by accident','I go bright red','I turn up late'],
  ['If I vanish at a wedding, where am I?','Checking the buffet','On the dance floor','Hiding from relatives'],
  ['Our team is losing. What do I say?','One more round','My internet is awful','I have a plan'],
  ['Which power would I secretly use every day?','Pause time for a nap','Teleport past traffic','Hear what my cat thinks'],
  ['We miss the last bus. I…','Start walking','Call someone who owes me','Order another round of tea'],
  ['A stranger thinks I’m famous. I…','Sign the napkin','Explain the mistake','Pass them to my manager'],
  ['I win a free flight tomorrow. Where do I go?','A mountain cabin','A crowded night market','A beach with no signal'],
  ['If our group had a museum, my exhibit would be…','An unread message','A borrowed charger','An impossible promise'],
  ['Which reunion would I travel furthest for?','The old street gang','My first teammates','The people in this room']
];
export function dealReads(names,random,id){
  if(names.length<2||names.length>6)throw Error('seats');
  const pool=questions.map((q,i)=>i);
  return {id,names,index:0,deck:names.map(()=>pool.splice(random(pool.length),1)[0]),answers:names.map(()=>null),points:names.map(()=>0)};
}
export function readView(g,name){
  if(!g)return null;
  const {id,names,index,answers,deck,points}=g;
  const reveal=answers.every(Number.isInteger);
  return {id,names,index,q:deck[index],points:[...points],ready:answers.map(Number.isInteger),own:answers[names.indexOf(name)],reveal,answers:reveal?[...answers]:null};
}
export function chooseRead(g,name,b){
  if(!g||g.id!==b.id||g.index!==b.index)return false;
  const seat=g.names.indexOf(name);
  if(seat<0||g.answers[seat]!==null||!Number.isInteger(b.pick)||b.pick<0||b.pick>2)return false;
  g.answers[seat]=b.pick;
  if(g.answers.every(Number.isInteger))g.answers.forEach((v,i)=>{if(i!==g.index&&v===g.answers[g.index])g.points[i]++;});
  return true;
}
export function advanceRead(g,b){
  if(!g||g.id!==b.id||g.index!==b.index||!g.answers.every(Number.isInteger)||g.index>=g.names.length-1)return false;
  g.index++;g.answers.fill(null);return true;
}
