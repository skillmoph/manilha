// Dominó - motor de regras (duplas 2x2, 28 peças, partida até 6 pontos)
export function makeTiles(){
  const t=[]; let i=0;
  for(let a=0;a<=6;a++) for(let b=a;b<=6;b++) t.push({ id:'d'+(i++), a, b });
  return t;
}
export function pips(t){ return t.a + t.b; }
export function shuffleTiles(a, rng=Math.random){
  const arr=a.slice();
  for(let i=arr.length-1;i>0;i--){ const j=Math.floor(rng()*(i+1)); [arr[i],arr[j]]=[arr[j],arr[i]]; }
  return arr;
}
export function dLabel(t){ return t.a + '-' + t.b; }

export class DominoGame {
  constructor(opts={}){
    this.n = opts.players || 4;              // 4 jogadores = duplas
    this.teamSize = this.n/2;
    this.names = opts.names || ['Você','Beto','Carla','Duda'];
    this.humanSeat = opts.humanSeat ?? 0;
    this.target = opts.target || 6;
    this.rng = opts.rng || Math.random;
    this.scores = [0,0];
    this.handNo = 0;
    this.matchOver = false;
    this.winner = null;
    this.log = [];
    this.history = [];
    this.startHand();
  }
  teamOf(seat){ return seat % 2; }
  other(team){ return team===0?1:0; }
  seatsOfTeam(team){ return [...Array(this.n).keys()].filter(s=>s%2===team); }
  pushLog(text, kind='info'){ this.log.unshift({ t:Date.now(), text, kind }); if(this.log.length>60) this.log.pop(); }

  startHand(){
    this.handNo++;
    const deck = shuffleTiles(makeTiles(), this.rng);
    const perPlayer = Math.floor(deck.length / this.n);
    this.hands = Array.from({length:this.n}, ()=>[]);
    for(let i=0;i<perPlayer*this.n;i++) this.hands[i % this.n].push(deck[i]);
    this.monte = deck.slice(perPlayer*this.n);
    this.board = [];            // [{ tile, side:'right' }]
    this.leftEnd = null; this.rightEnd = null;
    this.passes = 0;
    this.phase = 'playing';
    this.handResult = null;
    // quem começa: maior carreta; sem carreta, maior peça
    let best = { seat:0, tile:null, key:-1 };
    this.hands.forEach((h, seat)=>{
      for(const t of h){
        const key = (t.a===t.b ? 100 : 0) + pips(t);
        if(key > best.key){ best = { seat, tile:t, key }; }
      }
    });
    this.turn = best.seat;
    this.starter = best.seat;
    this.pushLog('Mão ' + this.handNo + ' começou. Abre ' + this.names[best.seat] + ' (maior peça: ' + dLabel(best.tile) + ').');
  }

  canPlay(seat){
    return this.phase==='playing' && this.turn===seat;
  }
  playableTiles(seat){
    const h = this.hands[seat];
    if(!this.board.length) return h.slice();
    return h.filter(t=>t.a===this.leftEnd || t.b===this.leftEnd || t.a===this.rightEnd || t.b===this.rightEnd);
  }
  sidesFor(tile){
    if(!this.board.length) return ['first'];
    const sides=[];
    if(tile.a===this.leftEnd || tile.b===this.leftEnd) sides.push('left');
    if(tile.a===this.rightEnd || tile.b===this.rightEnd) sides.push('right');
    return sides;
  }
  play(seat, tileId, side){
    if(!this.canPlay(seat)) return { error:'fora de hora' };
    const i = this.hands[seat].findIndex(t=>t.id===tileId);
    if(i<0) return { error:'peça não está na mão' };
    const tile = this.hands[seat][i];
    const sides = this.sidesFor(tile);
    if(!sides.length) return { error:'essa peça não encaixa' };
    let chosen = side && sides.includes(side) ? side : sides[0];
    this.hands[seat].splice(i,1);
    if(!this.board.length){
      this.board.push({ tile, side:'first', flip:false });
      this.leftEnd = tile.a; this.rightEnd = tile.b;
    } else if(chosen==='left'){
      const flip = tile.a === this.leftEnd;   // a metade que encosta na mesa fica à direita
      this.board.unshift({ tile, side:'left', flip });
      this.leftEnd = flip ? tile.b : tile.a;
    } else {
      const flip = tile.b === this.rightEnd;  // a metade que encosta na mesa fica à esquerda
      this.board.push({ tile, side:'right', flip });
      this.rightEnd = flip ? tile.a : tile.b;
    }
    this.passes = 0;
    this.pushLog(this.names[seat] + ' jogou ' + dLabel(tile) + (this.board.length>1 ? (chosen==='left'?' na ponta esquerda':' na ponta direita') : '') + '.');
    if(this.hands[seat].length === 0){ this.finishHand(this.teamOf(seat), 'bateu'); return { ok:true }; }
    this.turn = (this.turn + 1) % this.n;
    return { ok:true };
  }
  pass(seat){
    if(!this.canPlay(seat)) return { error:'fora de hora' };
    if(this.playableTiles(seat).length) return { error:'tem peça que encaixa' };
    this.passes++;
    this.pushLog(this.names[seat] + ' passou.');
    this.turn = (this.turn + 1) % this.n;
    if(this.passes >= this.n){ this.finishHand(null, 'trancado'); return { ok:true, locked:true }; }
    return { ok:true };
  }
  totalPips(team){
    return this.seatsOfTeam(team).reduce((a,s)=>a + this.hands[s].reduce((x,t)=>x+pips(t),0), 0);
  }
  finishHand(winnerTeam, motivo){
    let value = 0;
    if(winnerTeam===null){
      const p0 = this.totalPips(0), p1 = this.totalPips(1);
      winnerTeam = p0 < p1 ? 0 : p1 < p0 ? 1 : null;
      value = winnerTeam===null ? 0 : Math.max(p0,p1);
      this.pushLog('Mesa trancada. ' + (winnerTeam===null?'Ninguém marca.':(winnerTeam===0?'Nós':'Eles')+' marcam ' + value + ' pontos.'));
    } else {
      value = this.totalPips(this.other(winnerTeam));
      this.pushLog(this.names[this.seatsOfTeam(winnerTeam)[0]] + ' bateu. ' + (winnerTeam===0?'Nós':'Eles') + ' marcam ' + value + ' pontos.');
    }
    if(winnerTeam!==null){
      this.scores[winnerTeam] += value;
      if(this.scores[winnerTeam] >= this.target){
        this.matchOver = true;
        this.winner = winnerTeam;
      }
    }
    this.handResult = { winnerTeam, value, motivo, scores: this.scores.slice(), pips: [this.totalPips(0), this.totalPips(1)] };
    this.history.push(this.handResult);
    this.phase = this.matchOver ? 'match-over' : 'hand-over';
  }
  nextHand(){ if(!this.matchOver) this.startHand(); }

  viewFor(seat){
    return {
      handNo: this.handNo, target: this.target, scores: this.scores.slice(),
      phase: this.phase, turn: this.turn, matchOver: this.matchOver, winner: this.winner,
      seats: [...Array(this.n).keys()].map(s=>({ seat:s, name:this.names[s], team:this.teamOf(s), count:this.hands[s].length, isMe:s===seat })),
      myHand: this.hands[seat].slice().sort((x,y)=> pips(y)-pips(x)),
      playable: this.playableTiles(seat).map(t=>t.id),
      board: this.board.map(b=>({ tile:b.tile, side:b.side, flip:!!b.flip })),
      leftEnd: this.leftEnd, rightEnd: this.rightEnd,
      canPlay: this.canPlay(seat), canPass: this.canPlay(seat) && this.playableTiles(seat).length===0,
      monteCount: this.monte.length,
      handResult: this.handResult, log: this.log.slice(0,20),
      pips: [this.totalPips(0), this.totalPips(1)]
    };
  }
}
