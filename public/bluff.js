// Shared rules. A network client receives only view(), never the deal or the stock.
export const ranks = ['2','3','4','5','6','7','8','9','10','J','Q','K','A'];
export const suits = ['♠','♥','♣','♦'];
export const rankOf = n => n % 13;
export const nameOf = n => ranks[rankOf(n)] + suits[Math.floor(n / 13)];

export function deal(names, randomIndex) {
  if (names.length < 2 || names.length > 6 || new Set(names).size !== names.length)
    throw Error('Choose 2–6 different players.');
  const cards = Array.from({length:52}, (_,i)=>i);
  for (let n=cards.length; n>1; n--) {
    const j = randomIndex(n);
    [cards[n-1],cards[j]] = [cards[j],cards[n-1]];
  }
  const hands = names.map(()=>cards.splice(0,7).sort((a,b)=>a-b));
  return {names:[...names], hands, pile:[], turn:0, steps:0, seq:0, claim:null,
    winners:[], event:{kind:'deal', message:'Seven each. Play a 2 or bluff.'}};
}
export function move(g, actor, input) {
  if (g.winners.length || g.names[g.turn] !== actor || input.seq !== g.seq)
    throw Error('Wait for your turn or refresh the table.');
  const hand = g.hands[g.turn];
  if (g.claim) {
    if (!['accept','call'].includes(input.action)) throw Error('Accept or call the claim.');
    const {seat, rank} = g.claim;
    if (input.action === 'call') {
      const card = g.pile.at(-1);
      const lied = rankOf(card) !== rank;
      const target = lied ? seat : g.turn;
      const count = g.pile.length;
      g.hands[target].push(...g.pile.splice(0));
      g.event = {kind:'call',actor,card, message:(lied?'Caught! ':'True! ')+g.names[target]+(g.names[target]==='You'?' take ':' takes ')+count+'.'};
    } else {
      g.event = {kind:'accept', actor, message:actor+' accepted.'};
    }
    g.claim = null;
    if (!g.hands[seat].length) g.winners = [g.names[seat]];
    else if (g.steps >= 52) {
      const min = Math.min(...g.hands.map(h=>h.length));
      g.winners = g.names.filter((_,i)=>g.hands[i].length===min);
    }
  } else {
    const i = hand.indexOf(input.card);
    if (input.action !== 'play' || i < 0) throw Error('Choose a card in your hand.');
    const rank = g.steps % 13;
    g.pile.push(hand.splice(i,1)[0]);
    g.event = {kind:'play', actor, message:actor+(actor==='You'?' claim ':' claims ')+ranks[rank]+'.'};
    g.claim = {seat:g.turn,rank};
    g.steps++;
    g.turn = (g.turn + 1) % g.names.length;
  }
  g.seq++;
}
export function view(g, name) {
  const seat=g.names.indexOf(name);
  if (seat < 0) throw Error('Not seated.');
  return {seq:g.seq, names:g.names, hand:[...g.hands[seat]], counts:g.hands.map(h=>h.length),
    turn:g.turn, steps:g.steps, claim:g.claim, pile:g.pile.length, winners:g.winners,
    event:g.event, rank:g.claim?.rank ?? g.steps%13};
}
export function computer(v) {
  if (v.claim) {
    const all = v.hand.filter(c=>rankOf(c)===v.rank).length===4;
    return {action:all || Math.random()<(v.counts[v.claim.seat] ? .38 : .75) ? 'call':'accept',seq:v.seq};
  }
  const honest = v.hand.find(c=>rankOf(c)===v.rank);
  return {action:'play',seq:v.seq, card:honest ?? v.hand[Math.floor(Math.random()*v.hand.length)]};
}
