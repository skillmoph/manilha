// Adversários (bots) do truco e da cacheta
import { strength, isManilha } from './truco.js';
import { meldInfo, findMelds, valIdx, isJoker } from './cacheta.js';

// ---------- Truco ----------
export function handPower(game, seat){
  const cards = game.hands[seat];
  let p = 0;
  for(const c of cards){
    const s = strength(c, game.mode, game.manilhaRank);
    if(s >= 100) p += 2.2;                       // manilha
    else if(s >= 18) p += 1.2;                   // 3
    else if(s >= 17) p += 0.9;                   // 2
    else if(s >= 16) p += 0.6;                   // A
    else p += 0.15;
  }
  return p;
}

export function trucoBotPlay(game, seat){
  const hand = game.hands[seat];
  if(!hand.length) return null;
  const vaza = game.vazas[game.vazas.length-1];
  const myTeam = game.teamOf(seat);
  const played = vaza ? vaza.cards : [];
  const partnerWinning = played.length && played.some(p=>game.teamOf(p.seat)===myTeam && !p.covered)
    && bestSeatOf(played, game) !== null && game.teamOf(bestSeatOf(played, game))===myTeam;
  const sorted = hand.slice().sort((a,b)=>strength(a, game.mode, game.manilhaRank)-strength(b, game.mode, game.manilhaRank));
  if(!played.length){
    // abrindo: menor carta, mas se é a última e vale a pena, joga a maior
    return sorted[0];
  }
  if(partnerWinning){
    return sorted[0]; // parceiro já leva: não gasta carta boa
  }
  const best = bestSeatOf(played, game);
  const bestStrength = best===null ? -1 : strength(played.find(p=>p.seat===best).card, game.mode, game.manilhaRank);
  const winner = sorted.find(c=>strength(c, game.mode, game.manilhaRank) > bestStrength);
  if(winner) return winner;
  return sorted[0];
}
function bestSeatOf(played, game){
  let best=null, bs=-1;
  for(const p of played){ if(p.covered) continue; const s=strength(p.card, game.mode, game.manilhaRank); if(s>bs){ bs=s; best=p.seat; } }
  return best;
}

export function trucoBotCall(game, seat){
  const p = handPower(game, seat);
  const need = 1.6 + game.level*0.6;
  return p >= need;
}
export function trucoBotAccept(game, seat){
  const p = handPower(game, seat);
  const target = game.pending ? game.pending.target : 3;
  return p >= 1.2 + (target/3)*0.7;
}
export function trucoBotDecisive(game, seat, runValue, playValue){
  const p = handPower(game, seat);
  // correr dá runValue ao adversário; jogar pode valer playValue
  return p >= 2.6;
}

// ---------- Cacheta ----------
export function partialMelds(cards, cur){
  // ganho guloso: quantas cartas conseguem entrar em jogos
  const pool = cards.slice();
  const melds = [];
  let changed = true;
  while(changed){
    changed = false;
    let bestSet = null;
    for(let i=0;i<pool.length;i++){
      for(let j=i+1;j<pool.length;j++){
        for(let k=j+1;k<pool.length;k++){
          const group=[pool[i],pool[j],pool[k]];
          if(meldInfo(group, cur)){
            // prefere o grupo com mais cartas de valor alto? mantém simples
            if(!bestSet) bestSet = [i,j,k];
          }
        }
      }
    }
    if(bestSet){
      melds.push(bestSet.map(i=>pool[i]));
      pool.splice(bestSet[2],1); pool.splice(bestSet[1],1); pool.splice(bestSet[0],1);
      changed = true;
    }
  }
  return melds;
}
export function handScore(cards, cur){
  const melds = partialMelds(cards, cur);
  let s = melds.length*10 + melds.reduce((a,m)=>a+m.length,0)*2;
  // pares/trincas parciais valem algo
  const byRank = {};
  for(const c of cards) byRank[c.rank] = (byRank[c.rank]||0)+1;
  for(const r in byRank) if(byRank[r]>=2) s += 1;
  return s;
}

export function cachetaBotDraw(game, seat){
  const hand = game.hands[seat];
  const top = game.topLixo();
  if(top && top.id !== (game.lastDrawn && game.lastDrawn.card.id)){
    const base = handScore(hand, game.cur);
    const withTop = handScore([...hand, top], game.cur);
    if(withTop > base + 1) return 'lixo';
  }
  return 'monte';
}
export function cachetaBotDiscard(game, seat){
  const hand = game.hands[seat];
  let bestCard = null, bestScore = -1;
  for(const card of hand){
    if(game.lastDrawn && game.lastDrawn.from==='lixo' && game.lastDrawn.card.id===card.id) continue;
    const rest = hand.filter(c=>c.id!==card.id);
    const s = handScore(rest, game.cur);
    if(s > bestScore){ bestScore = s; bestCard = card; }
  }
  return bestCard || hand[hand.length-1];
}
