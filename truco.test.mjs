import { TrucoGame, strength, nextRank, LADDERS } from './truco.js';
import assert from 'node:assert';

let fails=0;
function t(name, fn){ try{ fn(); console.log('ok  ', name); }catch(e){ fails++; console.log('FAIL', name, '->', e.message); } }

t('manilha paulista: vira 3 -> manilha 4, paus > copas > espadas > ouros', ()=>{
  assert.equal(nextRank('3'), '4');
  assert.equal(nextRank('7'), 'Q');
  const mr='4';
  assert.ok(strength({rank:'4',suit:'paus'},'paulista',mr) > strength({rank:'4',suit:'copas'},'paulista',mr));
  assert.ok(strength({rank:'4',suit:'copas'},'paulista',mr) > strength({rank:'4',suit:'espadas'},'paulista',mr));
  assert.ok(strength({rank:'4',suit:'espadas'},'paulista',mr) > strength({rank:'4',suit:'ouros'},'paulista',mr));
  assert.ok(strength({rank:'4',suit:'ouros'},'paulista',mr) > strength({rank:'3',suit:'paus'},'paulista',mr));
});
t('ordem das cartas comuns', ()=>{
  const order=['4','5','6','7','Q','J','K','A','2','3'];
  for(let i=1;i<order.length;i++) assert.ok(strength({rank:order[i],suit:'paus'},'paulista',null) > strength({rank:order[i-1],suit:'paus'},'paulista',null));
});
t('manilhas mineiro fixas', ()=>{
  const M=[['4','paus'],['7','copas'],['7','espadas'],['7','ouros']];
  for(let i=1;i<M.length;i++) assert.ok(strength({rank:M[i][0],suit:M[i][1]},'mineiro',null) < strength({rank:M[i-1][0],suit:M[i-1][1]},'mineiro',null));
  assert.ok(strength({rank:'4',suit:'paus'},'mineiro',null) > strength({rank:'3',suit:'paus'},'mineiro',null));
  assert.ok(strength({rank:'7',suit:'paus'},'mineiro',null) < 100, '7 de paus não é manilha no mineiro');
});
t('truco sobe 1-3-6-9-12 (paulista) e 2-4-8-10-12 (mineiro)', ()=>{
  assert.deepEqual(LADDERS.paulista,[1,3,6,9,12]);
  assert.deepEqual(LADDERS.mineiro,[2,4,8,10,12]);
});

// Fuzz: jogo completo com jogadores aleatórios, checando invariantes
function randomGame(mode, teamSize){
  let g = new TrucoGame({mode, teamSize, rng:Math.random});
  let guard=0, hands=0;
  while(!g.matchOver && guard++ < 5000){
    const seat = g.nextActor();
    if(seat===null){
      if(g.phase==='hand-over'){ g.nextHand(); hands++; continue; }
      throw new Error('sem ator em fase '+g.phase);
    }
    if(g.phase==='decisive-choice'){ g.decisiveChoose(seat, Math.random()<0.7?'play':'run'); continue; }
    if(g.phase==='awaiting-truco'){ g.respondTruco(seat, ['accept','run','raise'][Math.floor(Math.random()*3)]); continue; }
    if(g.phase==='playing'){
      const v=g.viewFor(seat);
      assert.equal(v.myHand.length, 3-g.vazas.reduce((a,vz)=>a+vz.cards.filter(c=>c.seat===seat).length,0), 'cartas na mão batem com as jogadas');
      const r = Math.random();
      if(v.canTruco && r<0.08){ g.callTruco(seat); continue; }
      if(v.canRun && r<0.09){ g.runHand(seat); continue; }
      const card = v.myHand[Math.floor(Math.random()*v.myHand.length)];
      const covered = v.canCover && Math.random()<0.05;
      const res = g.playCard(seat, card.id, {covered});
      if(res.error) throw new Error('playCard: '+res.error);
      continue;
    }
    throw new Error('fase inesperada '+g.phase);
  }
  assert.ok(g.matchOver, 'partida terminou (guard '+guard+')');
  assert.ok(g.scores[0]===12 || g.scores[1]===12, 'placar final 12: '+g.scores);
  return {hands, score:g.scores};
}
for(const mode of ['paulista','mineiro']) for(const ts of [1,2]){
  t('fuzz partida completa '+mode+' '+(ts===1?'1x1':'2x2'), ()=>{ for(let i=0;i<40;i++) randomGame(mode, ts); });
}

// Vaza empatada: 1ª empata -> quem ganha a 2ª leva
t('regra de empate: 1a empata, 2a decide', ()=>{
  const g = new TrucoGame({mode:'mineiro'});
  g.vazas=[{cards:[],closed:true,winnerTeam:null},{cards:[],closed:true,winnerTeam:1}];
  assert.deepEqual(g.handWinnerFromVazas(), {done:true, winner:1});
  g.vazas=[{cards:[],closed:true,winnerTeam:null},{cards:[],closed:true,winnerTeam:null},{cards:[],closed:true,winnerTeam:0}];
  assert.deepEqual(g.handWinnerFromVazas(), {done:true, winner:0});
  g.vazas=[{cards:[],closed:true,winnerTeam:1},{cards:[],closed:true,winnerTeam:null}];
  assert.deepEqual(g.handWinnerFromVazas(), {done:true, winner:1});
  g.vazas=[{cards:[],closed:true,winnerTeam:1},{cards:[],closed:true,winnerTeam:0},{cards:[],closed:true,winnerTeam:0}];
  assert.deepEqual(g.handWinnerFromVazas(), {done:true, winner:0});
  g.vazas=[{cards:[],closed:true,winnerTeam:1},{cards:[],closed:true,winnerTeam:0},{cards:[],closed:true,winnerTeam:null}];
  assert.deepEqual(g.handWinnerFromVazas(), {done:true, winner:1});
  g.vazas=[{cards:[],closed:true,winnerTeam:null},{cards:[],closed:true,winnerTeam:null},{cards:[],closed:true,winnerTeam:null}];
  assert.deepEqual(g.handWinnerFromVazas(), {done:true, winner:null});
});
t('correr no truco dá o valor anterior ao pedido', ()=>{
  const g = new TrucoGame({mode:'paulista'});
  g.scores=[0,0]; g.level=0; g.pending={by:0, callerSeat:0, target:3};
  g.phase='awaiting-truco';
  g.respondTruco(1,'run');
  assert.equal(g.scores[0], 1);
});
t('aceitar e pedir retruco: valores 3 e 6', ()=>{
  const g = new TrucoGame({mode:'paulista'});
  g.scores=[0,0];
  g.phase='playing'; g.turn=0; g.pending=null; g.level=0; g.lastCallerTeam=null;
  g.callTruco(0); assert.equal(g.pending.target,3);
  g.respondTruco(1,'accept'); assert.equal(g.handValue(),3);
  g.phase='playing'; g.turn=1;
  assert.ok(g.canCallTruco(1), 'quem aceitou pode pedir retruco');
  g.callTruco(1); assert.equal(g.pending.target,6);
  g.respondTruco(0,'accept'); assert.equal(g.handValue(),6);
});
t('mesmo lado não pede truco duas vezes seguidas', ()=>{
  const g = new TrucoGame({mode:'paulista'});
  g.phase='playing'; g.turn=0; g.level=0; g.lastCallerTeam=0;
  assert.equal(g.canCallTruco(0), false);
});
t('mao de onze no paulista e mao de dez no mineiro', ()=>{
  let g=new TrucoGame({mode:'paulista'}); g.scores=[11,4]; g.startHand();
  assert.equal(g.decisive.type,'mao'); assert.equal(g.decisive.team,0); assert.equal(g.decisive.value,3); assert.equal(g.decisive.run,1);
  assert.equal(g.phase,'decisive-choice');
  g=new TrucoGame({mode:'mineiro'}); g.scores=[10,3]; g.startHand();
  assert.equal(g.decisive.type,'mao'); assert.equal(g.decisive.value,4); assert.equal(g.decisive.run,2);
  g=new TrucoGame({mode:'mineiro'}); g.scores=[10,10]; g.startHand();
  assert.equal(g.decisive.type,'both'); assert.equal(g.decisive.value,2);
  assert.equal(g.phase,'playing');
  g=new TrucoGame({mode:'paulista'}); g.scores=[11,11]; g.startHand();
  assert.equal(g.decisive.value,1);
});
t('correr na mao de onze dá 1 ao adversario (paulista)', ()=>{
  const g=new TrucoGame({mode:'paulista'}); g.scores=[11,4]; g.startHand();
  const r=g.decisiveChoose(0,'run');
  assert.equal(g.scores[1], 5);
});
t('carta coberta não ganha a vaza', ()=>{
  const g=new TrucoGame({mode:'mineiro'});
  g.vazas=[{cards:[{seat:0,card:{id:'x',rank:'4',suit:'ouros'},covered:true},{seat:1,card:{id:'y',rank:'5',suit:'paus'},covered:false}],closed:false}];
  g.turn=0; g.phase='playing'; g.hands[0]=[{id:'z',rank:'3',suit:'paus'}];
  // resolve manualmente: só a não coberta concorre
  g.hands[0]=[]; g.hands[1]=[];
  g.vazas[0].cards.push({seat:0,card:{id:'z',rank:'4',suit:'copas'},covered:true});
  g.resolveVaza();
  assert.equal(g.vazas[0].winnerTeam, 1);
});

console.log(fails===0 ? '\nTODOS OS TESTES PASSARAM' : '\n'+fails+' TESTE(S) FALHARAM');
process.exit(fails?1:0);
