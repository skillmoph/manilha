// Truco Paulista e Mineiro - motor de regras
export const SUITS = ['paus','copas','espadas','ouros'];
export const SUIT_SYM = { paus:'♣', copas:'♥', espadas:'♠', ouros:'♦' };
export const SUIT_NAME = { paus:'Paus', copas:'Copas', espadas:'Espadas', ouros:'Ouros' };
export const SUIT_RED = { copas:true, ouros:true };
export const RANKS = ['4','5','6','7','Q','J','K','A','2','3']; // ordem de força das cartas comuns
export const MANILHA_SUIT_ORDER = ['paus','copas','espadas','ouros']; // zap, copas, espadilha, pica-fumo
export const LADDERS = { paulista:[1,3,6,9,12], mineiro:[2,4,8,10,12] };
export const DECISIVE_AT = { paulista:11, mineiro:10 };
export const DECISIVE_VALUE = { paulista:3, mineiro:4 };
export const DECISIVE_RUN = { paulista:1, mineiro:2 };
export const BOTH_VALUE = { paulista:1, mineiro:2 };
export const TARGET = 12;

export function nextRank(r){ return RANKS[(RANKS.indexOf(r)+1) % RANKS.length]; }

export function makeDeck40(){
  const d=[]; let i=0;
  for(const r of RANKS) for(const s of SUITS) d.push({ id:'c'+(i++), rank:r, suit:s });
  return d;
}
export function shuffle(a, rng=Math.random){
  const arr=a.slice();
  for(let i=arr.length-1;i>0;i--){ const j=Math.floor(rng()*(i+1)); [arr[i],arr[j]]=[arr[j],arr[i]]; }
  return arr;
}

export function strength(card, mode, manilhaRank){
  if(mode==='paulista'){
    if(manilhaRank && card.rank===manilhaRank) return 100 + (3 - MANILHA_SUIT_ORDER.indexOf(card.suit));
  } else {
    const key = card.rank + '-' + card.suit;
    const M = { '4-paus':103, '7-copas':102, '7-espadas':101, '7-ouros':100 };
    if(M[key]!==undefined) return M[key];
  }
  return 10 + RANKS.indexOf(card.rank);
}
export function isManilha(card, mode, manilhaRank){
  return strength(card, mode, manilhaRank) >= 100;
}
export function cardLabel(card){ return card.rank + SUIT_SYM[card.suit]; }

export class TrucoGame {
  constructor(opts={}){
    this.mode = opts.mode || 'paulista';
    this.teamSize = opts.teamSize || 1;
    this.n = this.teamSize*2;
    this.names = opts.names || (this.teamSize===2 ? ['Você','Beto','Carla','Duda'] : ['Você','Beto']);
    this.humanSeat = opts.humanSeat ?? 0;
    this.rng = opts.rng || Math.random;
    this.target = TARGET;
    this.ladder = LADDERS[this.mode];
    this.scores = [0,0];
    this.opener = 0;
    this.handNo = 0;
    this.matchOver = false;
    this.winner = null;
    this.log = [];
    this.history = [];
    this.startHand();
  }
  teamOf(seat){ return seat % 2; }
  seatsOfTeam(team){ return [...Array(this.n).keys()].filter(s=>s%2===team); }
  other(team){ return team===0?1:0; }
  handValue(){ return this.ladder[this.level]; }

  startHand(){
    this.handNo++;
    const deck = shuffle(makeDeck40(), this.rng);
    this.hands = Array.from({length:this.n}, ()=>[]);
    for(let r=0;r<3;r++) for(let s=0;s<this.n;s++) this.hands[s].push(deck.pop());
    this.vira = null; this.manilhaRank = null;
    if(this.mode==='paulista'){ this.vira = deck.pop(); this.manilhaRank = nextRank(this.vira.rank); }
    this.level = 0;
    this.lastCallerTeam = null;
    this.pending = null;
    this.vazas = [];
    this.vazaOpener = this.opener;
    this.turn = this.opener;
    this.handResult = null;
    this.coveredUsed = Array.from({length:this.n}, ()=>false);
    const at = DECISIVE_AT[this.mode];
    const [a,b] = this.scores;
    if(a>=at && b>=at) this.decisive = { type:'both', value: BOTH_VALUE[this.mode] };
    else if(a>=at) this.decisive = { type:'mao', team:0, value:DECISIVE_VALUE[this.mode], run:DECISIVE_RUN[this.mode] };
    else if(b>=at) this.decisive = { type:'mao', team:1, value:DECISIVE_VALUE[this.mode], run:DECISIVE_RUN[this.mode] };
    else this.decisive = null;
    if(this.decisive && this.decisive.type==='mao'){ this.phase = 'decisive-choice'; this.turn = this.seatsOfTeam(this.decisive.team)[0]; }
    else { this.phase = 'playing'; }
    this.pushLog(this.decisive
      ? (this.decisive.type==='both' ? 'Mão decisiva: os dois lados chegaram. Sem truco, sem correr.' : 'Mão de ' + (this.mode==='paulista'?'onze':'dez') + ': o lado que chegou decide.')
      : 'Mão ' + this.handNo + ' começou.');
  }

  pushLog(text, kind='info'){ this.log.unshift({ t: Date.now(), text, kind }); if(this.log.length>60) this.log.pop(); }

  // ---------- consultas para a interface ----------
  currentVaza(){ return this.vazas[this.vazas.length-1] || null; }
  openVaza(){
    if(this.vazas.length===0 || this.vazas[this.vazas.length-1].closed) { this.vazas.push({ cards:[], closed:false }); }
    return this.vazas[this.vazas.length-1];
  }
  playsInCurrentVaza(){ const v = this.vazas[this.vazas.length-1]; return v && !v.closed ? v.cards.length : 0; }

  canPlay(seat){
    return this.phase==='playing' && this.turn===seat && !this.pending;
  }
  canCallTruco(seat){
    if(this.phase!=='playing' || this.pending) return false;
    if(this.decisive) return false;
    if(this.turn!==seat) return false;
    if(this.level+1 >= this.ladder.length) return false;
    if(this.lastCallerTeam === this.teamOf(seat)) return false;
    return true;
  }
  canRunHand(seat){
    return this.phase==='playing' && this.turn===seat && !this.pending && !this.decisive;
  }
  canCover(seat){
    return this.phase==='playing' && this.turn===seat && !this.pending && this.vazas.length>=1;
  }
  nextActor(){
    if(this.phase==='awaiting-truco'){
      const t = this.other(this.pending.by);
      const seats = this.seatsOfTeam(t);
      return seats.find(s=>s!==this.pending.callerSeat) ?? seats[0];
    }
    if(this.phase==='playing') return this.turn;
    if(this.phase==='decisive-choice') return this.seatsOfTeam(this.decisive.team)[0];
    return null;
  }

  // ---------- ações ----------
  playCard(seat, cardId, opts={}){
    if(!this.canPlay(seat)) return { error:'fora de hora' };
    const idx = this.hands[seat].findIndex(c=>c.id===cardId);
    if(idx<0) return { error:'carta não está na mão' };
    const covered = !!opts.covered;
    if(covered && !this.canCover(seat)) return { error:'carta coberta só da segunda vaza em diante' };
    const card = this.hands[seat].splice(idx,1)[0];
    const v = this.openVaza();
    v.cards.push({ seat, card, covered });
    if(covered) this.coveredUsed[seat] = true;
    this.pushLog(this.names[seat] + (covered ? ' jogou uma carta coberta.' : ' jogou ' + cardLabel(card) + '.'));
    if(v.cards.length >= this.n){ this.resolveVaza(); }
    else { this.turn = this.nextSeat(this.turn); if(this.pending) {} }
    return { ok:true };
  }

  nextSeat(seat){
    // na vaza, a ordem segue a cadeira seguinte, mas pulando quem já jogou nesta vaza
    let s = seat;
    for(let i=0;i<this.n;i++){ s = (s+1)%this.n; const v=this.vazas[this.vazas.length-1]; if(v && v.cards.some(c=>c.seat===s)) continue; return s; }
    return (seat+1)%this.n;
  }

  resolveVaza(){
    const v = this.vazas[this.vazas.length-1];
    let best=null, bestSeat=null;
    for(const p of v.cards){
      if(p.covered) continue;
      const st = strength(p.card, this.mode, this.manilhaRank);
      if(best===null || st>best){ best=st; bestSeat=p.seat; }
    }
    const winnerTeam = bestSeat===null ? null : this.teamOf(bestSeat);
    v.closed = true; v.winnerSeat = bestSeat; v.winnerTeam = winnerTeam;
    this.pushLog(winnerTeam===null ? 'Vaza empatada.' : 'Vaza de ' + this.names[bestSeat] + ' (' + cardLabel(v.cards.find(c=>c.seat===bestSeat).card) + ').');
    this.vazaOpener = bestSeat===null ? this.vazaOpener : bestSeat;
    this.turn = this.vazaOpener;
    this.maybeFinishHand();
  }

  handWinnerFromVazas(){
    const w = this.vazas.map(v=>v.closed ? v.winnerTeam : undefined);
    const v1=w[0], v2=w[1], v3=w[2];
    if(w.length===1) return { done:false };
    if(v1===null && v2!==undefined){
      if(v2===null) return w.length===3 ? { done:true, winner:v3 ?? null } : { done:false };
      return { done:true, winner:v2 };
    }
    if(v1!==null && v2!==undefined){
      if(v2===null) return { done:true, winner:v1 };
      if(v1===v2) return { done:true, winner:v1 };
      if(w.length===3) return { done:true, winner: v3 ?? v1 };
      return { done:false };
    }
    return { done:false };
  }

  maybeFinishHand(){
    const r = this.handWinnerFromVazas();
    if(r.done) this.finishHand(r.winner);
  }

  finishHand(winnerTeam){
    const value = this.decisive ? this.decisive.value : this.ladder[this.level];
    if(winnerTeam!==null && winnerTeam!==undefined){
      this.scores[winnerTeam] = Math.min(this.target, this.scores[winnerTeam] + value);
      this.pushLog('Mão para ' + (winnerTeam===0?'nós':'eles') + ': +' + value + ' (' + this.scores[0] + ' × ' + this.scores[1] + ').', 'score');
    } else {
      this.pushLog('Mão empatada: ninguém marca.', 'score');
    }
    this.handResult = { winnerTeam: winnerTeam ?? null, value, scores: this.scores.slice(), decisive: this.decisive };
    this.history.push(this.handResult);
    if(this.scores[0]>=this.target || this.scores[1]>=this.target){
      this.matchOver = true;
      this.winner = this.scores[0]>=this.target ? 0 : 1;
      this.phase = 'match-over';
      return;
    }
    this.phase = 'hand-over';
    this.opener = (this.opener+1)%this.n;
  }

  callTruco(seat){
    if(!this.canCallTruco(seat)) return { error:'não pode pedir truco agora' };
    const team = this.teamOf(seat);
    this.pending = { by: team, callerSeat: seat, target: this.ladder[this.level+1] };
    this.phase = 'awaiting-truco';
    this.pushLog(this.names[seat] + ' pediu ' + this.trucoName() + '! Vale ' + this.pending.target + '.', 'truco');
    return { ok:true };
  }
  trucoName(){
    const names = ['Truco','Retruco','Vale quatro','Vale doze'];
    return names[Math.min(this.level, names.length-1)] || 'Truco';
  }

  respondTruco(seat, action){
    if(this.phase!=='awaiting-truco' || !this.pending) return { error:'não há pedido' };
    const myTeam = this.teamOf(seat);
    if(myTeam === this.pending.by) return { error:'quem pediu não responde' };
    if(action==='run'){
      const by = this.pending.by;
      const value = this.ladder[this.level];
      this.scores[by] = Math.min(this.target, this.scores[by] + value);
      this.pushLog(this.names[seat] + ' correu. ' + (by===0?'Nós':'Eles') + ' marcam ' + value + '.', 'score');
      this.pending = null;
      this.handResult = { winnerTeam: by, value, scores: this.scores.slice(), run:true };
      this.history.push(this.handResult);
      if(this.scores[0]>=this.target || this.scores[1]>=this.target){
        this.matchOver = true; this.winner = this.scores[0]>=this.target?0:1; this.phase='match-over'; return { ok:true };
      }
      this.phase = 'hand-over';
      this.opener = (this.opener+1)%this.n;
      return { ok:true };
    }
    if(action==='accept'){
      this.level++;
      this.lastCallerTeam = this.pending.by;
      this.pushLog(this.names[seat] + ' aceitou. A mão vale ' + this.handValue() + '.');
      this.pending = null;
      this.phase = 'playing';
      return { ok:true };
    }
    if(action==='raise'){
      if(this.level+2 >= this.ladder.length) return { error:'não há valor acima' };
      const by = this.pending.by;
      this.level++;
      this.lastCallerTeam = by;
      this.pending = { by: myTeam, callerSeat: seat, target: this.ladder[this.level+1] };
      this.pushLog(this.names[seat] + ' aceitou e pediu ' + this.trucoName() + '! Vale ' + this.pending.target + '.', 'truco');
      return { ok:true };
    }
    return { error:'ação inválida' };
  }

  runHand(seat){
    if(!this.canRunHand(seat)) return { error:'não pode correr agora' };
    const winner = this.other(this.teamOf(seat));
    const value = this.ladder[this.level];
    this.scores[winner] = Math.min(this.target, this.scores[winner] + value);
    this.pushLog(this.names[seat] + ' correu da mão. ' + (winner===0?'Nós':'Eles') + ' marcam ' + value + '.', 'score');
    this.handResult = { winnerTeam: winner, value, scores: this.scores.slice(), run:true };
    this.history.push(this.handResult);
    if(this.scores[0]>=this.target || this.scores[1]>=this.target){
      this.matchOver = true; this.winner = this.scores[0]>=this.target?0:1; this.phase='match-over'; return { ok:true };
    }
    this.phase = 'hand-over';
    this.opener = (this.opener+1)%this.n;
    return { ok:true };
  }

  decisiveChoose(seat, action){
    if(this.phase!=='decisive-choice' || !this.decisive || this.decisive.type!=='mao') return { error:'não é hora' };
    if(this.teamOf(seat)!==this.decisive.team) return { error:'só o lado que chegou decide' };
    if(action==='run'){
      const winner = this.other(this.decisive.team);
      const value = this.decisive.run;
      this.scores[winner] = Math.min(this.target, this.scores[winner] + value);
      this.pushLog('Corremos na mão decisiva. Eles marcam ' + value + '.', 'score');
      this.handResult = { winnerTeam: winner, value, scores: this.scores.slice(), decisive:true };
      this.history.push(this.handResult);
      if(this.scores[0]>=this.target || this.scores[1]>=this.target){ this.matchOver=true; this.winner=this.scores[0]>=this.target?0:1; this.phase='match-over'; return {ok:true}; }
      this.phase='hand-over'; this.opener=(this.opener+1)%this.n; return { ok:true };
    }
    if(action==='play'){
      this.pushLog('Vamos jogar a mão decisiva: vale ' + this.decisive.value + '.', 'score');
      this.phase = 'playing';
      return { ok:true };
    }
    return { error:'ação inválida' };
  }

  // próxima mão (chamado pela interface depois do resultado)
  nextHand(){ if(this.matchOver) return; this.startHand(); }

  viewFor(seat){
    return {
      mode: this.mode, target: this.target, scores: this.scores.slice(), phase: this.phase,
      handNo: this.handNo, vira: this.vira, manilhaRank: this.manilhaRank,
      value: this.decisive ? this.decisive.value : this.handValue(), level: this.level,
      nextValue: this.level+1 < this.ladder.length ? this.ladder[this.level+1] : null,
      decisive: this.decisive, turn: this.turn, pending: this.pending,
      seats: [...Array(this.n).keys()].map(s=>({
        seat:s, name:this.names[s], team:this.teamOf(s), count:this.hands[s].length, isMe:s===seat
      })),
      myHand: this.hands[seat].slice(),
      vazas: this.vazas.map(v=>({ closed:!!v.closed, winnerTeam: v.winnerTeam ?? null, cards: v.cards.map(c=>({ seat:c.seat, covered:c.covered, card: (c.seat===seat || v.closed) ? c.card : null, label: (c.seat===seat || v.closed) ? cardLabel(c.card) : '?' })) })),
      canPlay: this.canPlay(seat), canTruco: this.canCallTruco(seat), canRun: this.canRunHand(seat), canCover: this.canCover(seat),
      handResult: this.handResult, matchOver: this.matchOver, winner: this.winner, log: this.log.slice(0,20),
      trucoName: this.trucoName()
    };
  }
}
