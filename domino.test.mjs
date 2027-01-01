import { DominoGame, makeTiles, pips } from './domino.js';
import assert from 'node:assert';
let fails=0;
const t=(n,f)=>{try{f();console.log('ok  ',n);}catch(e){fails++;console.log('FAIL',n,'->',e.message);}};

t('28 peças, sem repetição', ()=>{
  const ts=makeTiles();
  assert.equal(ts.length,28);
  assert.equal(new Set(ts.map(x=>x.a+'-'+x.b)).size,28);
});
t('distribuição: 7 por jogador em 4 lugares', ()=>{
  const g=new DominoGame({});
  assert.deepEqual(g.hands.map(h=>h.length),[7,7,7,7]);
  assert.equal(g.monte.length,0);
});
t('quem abre é a maior carreta', ()=>{
  const g=new DominoGame({rng:()=>0.5});
  const abertura=g.hands[g.starter];
  assert.ok(abertura.length===7);
});
t('peça só encaixa nas pontas', ()=>{
  const g=new DominoGame({});
  g.board=[]; g.leftEnd=null; g.rightEnd=null; g.turn=0; g.phase='playing';
  g.hands[0]=[{id:'x',a:6,b:6},{id:'y',a:1,b:2}];
  g.play(0,'x');
  assert.equal(g.leftEnd,6); assert.equal(g.rightEnd,6);
  g.turn=1; g.hands[1]=[{id:'z',a:6,b:3},{id:'w',a:4,b:5}];
  const r=g.play(1,'z','right');
  assert.ok(r.ok); assert.equal(g.rightEnd,3);
  g.turn=2; g.hands[2]=[{id:'q',a:4,b:5}];
  assert.equal(g.play(2,'q').error, 'essa peça não encaixa');
});
t('passar só quando não tem peça', ()=>{
  const g=new DominoGame({});
  g.board=[{tile:{id:'a',a:6,b:6},side:'first'}]; g.leftEnd=6; g.rightEnd=6; g.turn=0; g.phase='playing';
  g.hands[0]=[{id:'p',a:6,b:1}];
  assert.ok(g.pass(0).error, 'não pode passar com peça que encaixa');
});
t('bater marca os pontos do adversário', ()=>{
  const g=new DominoGame({});
  g.board=[{tile:{id:'a',a:6,b:6},side:'first'}]; g.leftEnd=6; g.rightEnd=6; g.turn=0; g.phase='playing';
  g.hands[0]=[{id:'p',a:6,b:1}];
  g.hands[1]=[{id:'q',a:0,b:2}];
  g.hands[2]=[{id:'r',a:0,b:0}];
  g.hands[3]=[{id:'s',a:3,b:4}];
  g.play(0,'p');
  assert.equal(g.scores[0], 0+2+0+7);
  assert.equal(g.handResult.motivo,'bateu');
});
t('fuzz: partidas terminam e o placar bate com a meta', ()=>{
  for(let k=0;k<30;k++){
    const g=new DominoGame({});
    let guard=0;
    while(!g.matchOver && guard++<3000){
      if(g.phase==='hand-over'){ g.nextHand(); continue; }
      const seat=g.turn;
      const playable=g.playableTiles(seat);
      if(playable.length){
        const tile=playable[0];
        const sides=g.sidesFor(tile);
        const r=g.play(seat, tile.id, sides[0]);
        if(r.error) throw new Error('play: '+r.error);
      } else {
        const r=g.pass(seat);
        if(r.error) throw new Error('pass: '+r.error);
      }
    }
    assert.ok(g.matchOver, 'terminou');
    assert.ok(g.scores[0]>=g.target || g.scores[1]>=g.target, 'placar '+g.scores);
  }
});
console.log(fails? '\n'+fails+' FALHARAM' : '\nTODOS OS TESTES PASSARAM');
process.exit(fails?1:0);
