import { CachetaGame, meldInfo, findMelds, curingaInfo, nextValue, valIdx } from './cacheta.js';
import { cachetaBotDraw, cachetaBotDiscard, handScore } from './bots.js';
import assert from 'node:assert';
let fails=0;
const t=(n,f)=>{try{f();console.log('ok  ',n);}catch(e){fails++;console.log('FAIL',n,'->',e.message);}};
const c=(r,s)=>({id:r+s+Math.random(), rank:r, suit:s});

t('curinga = valor seguinte à vira, nos dois naipes da mesma cor', ()=>{
  assert.deepEqual(curingaInfo({rank:'7',suit:'espadas'}), {value:'8', suits:['paus','espadas']});
  assert.deepEqual(curingaInfo({rank:'K',suit:'copas'}), {value:'A', suits:['copas','ouros']});
  assert.equal(nextValue('K'),'A');
});
t('sequência e trinca', ()=>{
  const cur={value:'Q',suits:['paus','espadas']};
  assert.ok(meldInfo([c('5','paus'),c('6','paus'),c('7','paus')],cur));
  assert.ok(meldInfo([c('9','copas'),c('10','copas'),c('J','copas'),c('Q','copas')],cur));
  assert.ok(meldInfo([c('8','paus'),c('8','copas'),c('8','ouros')],cur));
  assert.ok(meldInfo([c('8','paus'),c('8','copas'),c('8','ouros'),c('8','paus')],cur), 'trinca de 4 repete naipe');
  assert.ok(!meldInfo([c('8','paus'),c('8','copas'),c('9','ouros')],cur));
  assert.ok(!meldInfo([c('5','paus'),c('6','copas'),c('7','paus')],cur));
  assert.ok(!meldInfo([c('Q','paus'),c('K','paus'),c('A','paus'),c('2','paus')],cur), 'sem dar a volta');
});
t('curinga substitui uma carta por jogo', ()=>{
  const cur={value:'Q',suits:['paus','espadas']};
  assert.ok(meldInfo([c('5','copas'),c('6','copas'),c('Q','paus')],cur), 'curinga fecha sequência');
  assert.ok(meldInfo([c('8','copas'),c('8','ouros'),c('Q','espadas')],cur), 'curinga fecha trinca');
  assert.ok(!meldInfo([c('5','copas'),c('Q','paus'),c('Q','espadas')],cur), 'dois curingas não');
  assert.ok(meldInfo([c('Q','paus'),c('Q','copas'),c('Q','ouros')],cur), 'curingas no próprio lugar valem como carta comum');
});
t('bater exige a mão toda em jogos', ()=>{
  const cur={value:'Q',suits:['paus','espadas']};
  const hand=[c('5','paus'),c('6','paus'),c('7','paus'), c('8','paus'),c('8','copas'),c('8','ouros'), c('9','copas'),c('10','copas'),c('J','copas')];
  assert.ok(findMelds(hand,cur));
  assert.equal(findMelds([...hand.slice(0,8), c('K','ouros')],cur), null);
});
t('fuzz: partidas de cacheta terminam', ()=>{
  for(let g=0; g<30; g++){
    const game = new CachetaGame({players: 2 + (g%5), rng:Math.random});
    let guard=0;
    while(!game.finished && guard++<4000){
      const seat = game.turn;
      if(game.phase==='draw'){
        const r = game.draw(seat, cachetaBotDraw(game, seat));
        if(r.error) throw new Error('draw: '+r.error);
      } else if(game.phase==='discard'){
        if(game.canBat(seat)){ const r=game.bat(seat); if(r.error) throw new Error('bat: '+r.error); break; }
        const card = cachetaBotDiscard(game, seat);
        const r = game.discard(seat, card.id);
        if(r.error) throw new Error('discard: '+r.error);
      } else if(game.phase==='over'){ break; }
      else throw new Error('fase '+game.phase);
    }
    assert.ok(game.finished, 'terminou em '+guard+' turnos');
    assert.ok(game.winner!==null);
    assert.ok(game.melds && game.melds.length>=3, 'pelo menos 3 jogos na batida');
  }
});
console.log(fails? '\n'+fails+' FALHARAM' : '\nTODOS OS TESTES PASSARAM');
process.exit(fails?1:0);
