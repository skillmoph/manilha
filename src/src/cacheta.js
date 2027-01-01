// Cacheta - motor de regras (2 a 6 jogadores, 2 baralhos, curinga pela vira)
export const C_VALUES = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
export const C_SUITS = ['paus','copas','espadas','ouros'];
export const C_SYM = { paus:'♣', copas:'♥', espadas:'♠', ouros:'♦' };
export const C_RED = { copas:true, ouros:true };
export const C_BLACK = { paus:true, espadas:true };

export function valIdx(rank){ return C_VALUES.indexOf(rank); }
export function nextValue(rank){ return C_VALUES[(valIdx(rank)+1) % C_VALUES.length]; }
export function colorOf(suit){ return C_RED[suit] ? 'vermelho' : 'preto'; }
export function curingaInfo(vira){
  const value = nextValue(vira.rank);
  const suits = C_SUITS.filter(s=>colorOf(s)===colorOf(vira.suit));
  return { value, suits };
}
export function makeDoubleDeck(){
  const d=[]; let i=0;
  for(let k=0;k<2;k++) for(const r of C_VALUES) for(const s of C_SUITS) d.push({ id:'k'+(i++), rank:r, suit:s });
  return d;
}
export function shuffleDeck(a, rng=Math.random){
  const arr=a.slice();
  for(let i=arr.length-1;i>0;i--){ const j=Math.floor(rng()*(i+1)); [arr[i],arr[j]]=[arr[j],arr[i]]; }
  return arr;
}
export function label(card){ return card.rank + C_SYM[card.suit]; }
export function isJoker(card, cur){ return !!cur && card.rank===cur.value && cur.suits.includes(card.suit); }

// valida UM jogo (3+ cartas). cur = {value, suits} ou null
export function meldInfo(cards, cur){
  const k = cards.length;
  if(k < 3) return null;
  // 1) sem substituição (o curinga pode estar no próprio lugar)
  const seq = seqCheck(cards);
  if(seq) return { type:'seq', joker:false };
  const tri = trincaCheck(cards);
  if(tri) return { type:'trinca', joker:false };
  if(!cur) return null;
  // 2) com um curinga substituindo uma carta que falta
  for(let i=0;i<k;i++){
    if(!isJoker(cards[i], cur)) continue;
    const rest = cards.filter((_,j)=>j!==i);
    if(seqCheckWithGap(rest)) return { type:'seq', joker:true };
    if(trincaCheckWithGap(rest, k)) return { type:'trinca', joker:true };
  }
  return null;
}
function seqCheck(cards){
  if(cards.some(c=>false)) return false;
  const suit = cards[0].suit;
  if(!cards.every(c=>c.suit===suit)) return false;
  const idx = cards.map(c=>valIdx(c.rank)).sort((a,b)=>a-b);
  if(new Set(idx).size !== idx.length) return false;
  for(let i=1;i<idx.length;i++) if(idx[i]-idx[i-1] !== 1) return false;
  return true;
}
function seqCheckWithGap(rest){
  if(rest.length < 2) return false;
  const suit = rest[0].suit;
  if(!rest.every(c=>c.suit===suit)) return false;
  const idx = rest.map(c=>valIdx(c.rank)).sort((a,b)=>a-b);
  if(new Set(idx).size !== idx.length) return false;
  let gaps = 0;
  for(let i=1;i<idx.length;i++){ const d = idx[i]-idx[i-1]; if(d===2) gaps++; else if(d!==1) return false; }
  return gaps <= 1;
}
function trincaCheck(cards){
  const rank = cards[0].rank;
  if(!cards.every(c=>c.rank===rank)) return false;
  const suits = cards.map(c=>c.suit);
  const uniq = new Set(suits);
  if(uniq.size === suits.length) return true;             // 3 ou 4 naipe distintos
  if(cards.length === 4 && uniq.size === 3) return true;  // trinca de 4 repete um naipe
  return false;
}
function trincaCheckWithGap(rest, k){
  if(rest.length < 2) return false;
  const rank = rest[0].rank;
  if(!rest.every(c=>c.rank===rank)) return false;
  const suits = rest.map(c=>c.suit);
  if(new Set(suits).size !== suits.length) return false;
  if(rest.length === 4) return false;
  return rest.length + 1 === k || k > rest.length;
}

// acha uma partição da mão inteira em jogos (usada para "Bater")
export function findMelds(cards, cur, maxMeld=5){
  const n = cards.length;
  const used = new Array(n).fill(false);
  const out = [];
  function rec(){
    let first = -1;
    for(let i=0;i<n;i++) if(!used[i]){ first=i; break; }
    if(first === -1) return true;
    const others = [];
    for(let i=first+1;i<n;i++) if(!used[i]) others.push(i);
    for(let size=2; size<=Math.min(maxMeld-1, others.length); size++){
      for(const combo of combinations(others, size)){
        const idxs = [first, ...combo];
        const group = idxs.map(i=>cards[i]);
        const info = meldInfo(group, cur);
        if(info){
          idxs.forEach(i=>used[i]=true);
          out.push({ cards: group, ...info });
          if(rec()) return true;
          out.pop();
          idxs.forEach(i=>used[i]=false);
        }
      }
    }
    return false;
  }
  return rec() ? out.slice() : null;
}
function combinations(arr, k){
  const res=[]; const cur=[];
  (function go(start){
    if(cur.length===k){ res.push(cur.slice()); return; }
    for(let i=start;i<arr.length;i++){ cur.push(arr[i]); go(i+1); cur.pop(); }
  })(0);
  return res;
}

export class CachetaGame {
  constructor(opts={}){
    this.nPlayers = opts.players || 4;
    this.names = opts.names || ['Você','Bia','Caio','Dora','Edu','Fabi'].slice(0, this.nPlayers);
    this.humanSeat = opts.humanSeat ?? 0;
    this.rules = Object.assign({ curinga:true, furarFila:false, batidaDez:true }, opts.rules||{});
    this.rng = opts.rng || Math.random;
    this.pot = opts.pot || 0;
    this.log = [];
    this.finished = false;
    this.winner = null;
    this.start();
  }
  start(){
    const deck = shuffleDeck(makeDoubleDeck(), this.rng);
    this.hands = Array.from({length:this.nPlayers}, ()=>[]);
    for(let r=0;r<9;r++) for(let s=0;s<this.nPlayers;s++) this.hands[s].push(deck.pop());
    this.vira = deck.pop();
    this.cur = this.rules.curinga ? curingaInfo(this.vira) : null;
    this.monte = deck;
    this.lixo = [this.monte.pop()];
    this.turn = 0;
    this.phase = 'draw';
    this.discards = 0;
    this.lastDrawn = null;
    this.ties = 0;
    this.pushLog('A mão começou. Curinga: ' + (this.cur ? this.cur.value + ' de ' + this.cur.suits.map(s=>C_SYM[s]).join(' e ') : 'sem curinga') + '.');
  }
  pushLog(text, kind='info'){ this.log.unshift({t:Date.now(), text, kind}); if(this.log.length>60) this.log.pop(); }
  topLixo(){ return this.lixo[this.lixo.length-1] || null; }

  draw(seat, src){
    if(this.finished) return {error:'partida encerrada'};
    if(this.phase!=='draw' || this.turn!==seat) return {error:'não é a sua vez de comprar'};
    let card;
    if(src==='lixo'){
      if(!this.topLixo()) return {error:'lixo vazio'};
      card = this.lixo.pop();
      this.lastDrawn = { card, from:'lixo' };
    } else {
      if(this.monte.length===0) this.reshuffleDeck();
      if(this.monte.length===0) return {error:'monte vazio'};
      card = this.monte.pop();
      this.lastDrawn = { card, from:'monte' };
    }
    this.hands[seat].push(card);
    this.phase = 'discard';
    return {ok:true, card};
  }
  reshuffleDeck(){
    if(this.lixo.length<=1) return;
    const top = this.lixo.pop();
    this.monte = shuffleDeck(this.lixo, this.rng);
    this.lixo = [top];
    this.pushLog('Monte acabou: o lixo foi embaralhado e virou monte.');
  }
  discard(seat, cardId){
    if(this.finished) return {error:'partida encerrada'};
    if(this.phase!=='discard' || this.turn!==seat) return {error:'não é a sua vez de descartar'};
    if(this.lastDrawn && this.lastDrawn.from==='lixo' && this.lastDrawn.card.id===cardId) return {error:'a carta que veio do lixo não volta nesta vez'};
    const i = this.hands[seat].findIndex(c=>c.id===cardId);
    if(i<0) return {error:'carta não está na mão'};
    const card = this.hands[seat].splice(i,1)[0];
    this.lixo.push(card);
    this.discards++;
    this.lastDrawn = null;
    this.phase = 'draw';
    this.turn = (this.turn+1) % this.nPlayers;
    if(this.discards>=300){ this.tie(); return {ok:true, tie:true}; }
    return {ok:true, card};
  }
  batOptions(seat){
    const hand = this.hands[seat];
    if(hand.length!==10) return null;
    const full = findMelds(hand, this.cur);
    if(full) return { discard:null, melds:full };
    for(const card of hand){
      const rest = hand.filter(c=>c.id!==card.id);
      const m = findMelds(rest, this.cur);
      if(m) return { discard:card, melds:m };
    }
    return null;
  }
  canBat(seat){
    if(this.phase!=='discard' || this.turn!==seat) return false;
    return !!this.batOptions(seat);
  }
  bat(seat){
    if(this.phase!=='discard' || this.turn!==seat) return {error:'só dá para bater na sua vez, depois de comprar'};
    const opt = this.batOptions(seat);
    if(!opt) return {error:'a mão ainda não fecha em jogos'};
    if(opt.discard){
      const i = this.hands[seat].findIndex(c=>c.id===opt.discard.id);
      const card = this.hands[seat].splice(i,1)[0];
      this.lixo.push(card);
      this.pushLog(this.names[seat] + ' bateu de nove (descartou ' + label(card) + ').', 'score');
    } else {
      this.pushLog(this.names[seat] + ' bateu de dez, sem descartar.', 'score');
    }
    this.finished = true;
    this.winner = seat;
    this.melds = opt.melds;
    this.phase = 'over';
    return {ok:true, melds:opt.melds, discard:opt.discard};
  }
  claimOutOfTurn(seat, cardId){
    if(!this.rules.furarFila) return {error:'mesa sem furar a fila'};
    if(this.nPlayers===2) return {error:'na mesa de dois não tem furar a fila'};
    const card = this.topLixo();
    if(!card || card.id!==cardId) return {error:'a carta do lixo mudou'};
    const hand = [...this.hands[seat], card];
    const m = findMelds(hand, this.cur);
    if(!m) return {error:'a mão não fecha com essa carta'};
    this.lixo.pop();
    this.finished = true; this.winner = seat; this.melds = m; this.phase='over';
    this.pushLog(this.names[seat] + ' furou a fila e bateu!', 'score');
    return {ok:true, melds:m};
  }
  tie(){
    this.pushLog('Mão empatada: ninguém bateu. As cartas são dadas de novo.', 'score');
    this.ties++;
    this.start();
  }
  viewFor(seat){
    return {
      seats: [...Array(this.nPlayers).keys()].map(s=>({
        seat:s, name:this.names[s], count:this.hands[s].length, isMe:s===seat
      })),
      myHand: this.hands[seat].slice().sort((a,b)=> valIdx(a.rank)-valIdx(b.rank) || a.suit.localeCompare(b.suit)),
      vira: this.vira, cur: this.cur, top: this.topLixo(),
      monteCount: this.monte.length, lixoCount: this.lixo.length,
      turn: this.turn, phase: this.phase, canBat: this.canBat(seat),
      batPreview: (this.phase==='discard' && this.turn===seat) ? this.batOptions(seat) : null,
      finished: this.finished, winner: this.winner, melds: this.melds||null,
      log: this.log.slice(0,20), discards: this.discards
    };
  }
}
