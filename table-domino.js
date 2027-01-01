// Mesa de dominó (duplas 2x2) - interface
import { DominoGame, dLabel, pips } from './domino.js';
import { icone } from './icons.js';

const PIPS = { 0:[], 1:[5], 2:[1,9], 3:[1,5,9], 4:[1,3,7,9], 5:[1,3,5,7,9], 6:[1,3,4,6,7,9] };

export function mountDominoTable(opts){
  const { el, valor, premio, estado, fmt, esc, aoTerminar, aoSair } = opts;
  const nomes = [estado.nome, 'Beto', 'Carla', 'Duda'];
  const game = new DominoGame({ names: nomes, target: 6 });
  let selecionada = null;
  let botId = null, avancarId = null, encerrado = false, relogioId = null;

  el.innerHTML = `
    <div class="feltro" id="feltro">
      <div class="assentos" id="assentos"></div>
      <div class="centro">
        <div class="aviso-mesa" id="aviso"></div>
        <div class="tabuleiro" id="tabuleiro"></div>
        <div class="pontas" id="pontas"></div>
      </div>
      <div class="mao-dominio" id="minha-mao"></div>
      <div class="acoes" id="acoes"></div>
    </div>
    <aside class="painel-lateral">
      <div class="painel">
        <h3>Placar</h3>
        <div class="placar"><div><small>Nós</small><span class="nos" id="pl-nos">0</span></div><span style="opacity:.35">×</span><div><small>Eles</small><span class="eles" id="pl-eles">0</span></div></div>
        <div class="center muted" style="font-size:12.5px;margin-top:8px" id="pl-info">Primeira a 6 pontos</div>
      </div>
      <div class="painel"><h3>A mesa</h3><div class="log" id="log"></div></div>
      <div class="painel"><h3>Mesa</h3>
        <div style="font-size:13.5px;color:rgba(246,236,213,.72);line-height:1.7">Entrada: <b>${fmt(valor)}</b><br>Prêmio: <b>${fmt(premio)}</b><br>Dominó · duplas 2×2</div>
      </div>
    </aside>`;
  const $ = (id)=>el.querySelector('#'+id);

  function metadeHTML(n){
    const dots = PIPS[n] || [];
    let cells = '';
    for(let i=1;i<=9;i++) cells += `<span class="pip-cell">${dots.includes(i)?'<i class="pip"></i>':''}</span>`;
    return `<div class="metade">${cells}</div>`;
  }
  function pecaHTML(t, o={}){
    const jogavel = o.jogavel !== false;
    const cls = ['peca', o.sel?'sel':'', jogavel&&o.mao?'jogavel':'', o.horizontal?'horizontal':''].filter(Boolean).join(' ');
    const a = o.flip ? t.b : t.a, b = o.flip ? t.a : t.b;
    return `<div class="${cls}" ${o.mao?`data-peca="${t.id}"`:''} title="${dLabel(t)}">
      ${metadeHTML(a)}<div class="divisor"></div>${metadeHTML(b)}
    </div>`;
  }

  function render(){
    const v = game.viewFor(0);
    const outros = v.seats.filter(s=>s.seat!==0);
    $('assentos').innerHTML = outros.map(s=>`<div class="assento ${v.turn===s.seat?'ativo':''}">
      <div class="avatar">${v.turn===s.seat?'<span class="timer"></span>':''}${esc(s.name.slice(0,1).toUpperCase())}</div>
      <div class="nome">${esc(s.name)}</div>
      <div class="equipe">${s.team===0?'seu parceiro':'adversário'} · ${s.count} peças</div>
    </div>`).join('');

    // tabuleiro
    if(!v.board.length){
      $('tabuleiro').innerHTML = '<div class="muted" style="padding:24px">Mesa vazia: você abre com a maior peça.</div>';
    } else {
      $('tabuleiro').innerHTML = v.board.map((b,i)=>{
        const first = i===0, last = i===v.board.length-1;
        return `<div class="peca-slot">${pecaHTML(b.tile,{horizontal:true, flip:b.flip})}</div>`;
      }).join('');
    }
    // pontas
    const pontas = [];
    if(v.board.length){
      const esq = v.canPlay && v.myHand.some(t=>game.sidesFor(t).includes('left'));
      const dir = v.canPlay && v.myHand.some(t=>game.sidesFor(t).includes('right'));
      pontas.push(`<div class="ponta ${esq?'ativa':''}" data-ponta="left">◀ ponta ${v.leftEnd}</div>`);
      pontas.push(`<div class="ponta ${dir?'ativa':''}" data-ponta="right">ponta ${v.rightEnd} ▶</div>`);
    }
    $('pontas').innerHTML = pontas.join('');

    // mão
    $('minha-mao').innerHTML = v.myHand.map(t=>pecaHTML(t,{mao:true, sel:selecionada===t.id, jogavel: v.canPlay && v.playable.includes(t.id)})).join('');

    // ações
    const acoes = [];
    if(v.phase==='hand-over') acoes.push('<button class="btn btn-cream" data-acao="proxima">Próxima mão →</button>');
    else if(v.matchOver) acoes.push('<span class="muted">Partida encerrada.</span>');
    else if(v.turn!==0) acoes.push(`<span class="muted" style="align-self:center">Vez de ${esc(v.seats[v.turn].name)}…</span>`);
    else if(v.canPass) acoes.push('<button class="btn btn-cream" data-acao="passar">Passar (não tenho peça)</button>');
    else acoes.push('<span class="muted" style="align-self:center">Escolha uma peça da sua mão.</span>');
    $('acoes').innerHTML = acoes.join('');

    let aviso = '';
    if(v.phase==='hand-over' && v.handResult){
      const r = v.handResult;
      aviso = r.winnerTeam===null ? 'Mesa trancada: ninguém marca' : (r.winnerTeam===0 ? `Nós marcamos +${r.value}` : `Eles marcaram +${r.value}`) + (r.motivo==='trancado'?' (trancado)':'');
    } else if(v.matchOver){ aviso = v.winner===0?'Partida nossa!':'Partida deles.'; }
    else if(v.turn===0) aviso = v.canPass ? 'Sem peça que encaixe: passe.' : 'Sua vez.';
    $('aviso').innerHTML = aviso + (v.turn===0 && !v.matchOver && v.phase==='playing' ? ' <span id="relogio" style="opacity:.6;font-size:13px"></span>' : '');

    $('pl-nos').textContent = v.scores[0];
    $('pl-eles').textContent = v.scores[1];
    $('pl-info').textContent = `Mão ${v.handNo} · pontos na mão ${v.pips[0]}×${v.pips[1]} · até 6`;
    $('log').innerHTML = v.log.map(l=>`<div class="${l.kind}">${esc(l.text)}</div>`).join('');

    if(v.matchOver && !encerrado){ encerrado = true; finalizar(v); return; }
    agendarBots();
    iniciarRelogio();
  }

  function agendarBots(){
    clearTimeout(botId); clearTimeout(avancarId);
    const v = game.viewFor(0);
    if(v.phase==='hand-over'){ avancarId = setTimeout(()=>{ if(game.phase==='hand-over'){ game.nextHand(); selecionada=null; render(); } }, 2400); return; }
    if(v.phase!=='playing' || v.turn===0) return;
    botId = setTimeout(jogarBot, 850 + Math.random()*450);
  }
  function jogarBot(){
    if(encerrado) return;
    const seat = game.turn;
    if(seat===0) return;
    const jogaveis = game.playableTiles(seat);
    if(jogaveis.length){
      // bot simples: joga a peça de maior valor que encaixa
      const peca = jogaveis.slice().sort((x,y)=>pips(y)-pips(x))[0];
      const sides = game.sidesFor(peca);
      game.play(seat, peca.id, sides[0]);
    } else {
      game.pass(seat);
    }
    render();
  }
  function iniciarRelogio(){
    clearInterval(relogioId);
    const v = game.viewFor(0);
    if(v.turn!==0 || v.phase!=='playing' || encerrado) return;
    let seg = estado.prefs.tempo || 30;
    const elR = ()=>el.querySelector('#relogio');
    if(elR()) elR().textContent = seg+'s';
    relogioId = setInterval(()=>{
      seg--;
      const r = elR(); if(r) r.textContent = Math.max(seg,0)+'s';
      if(seg<=0){ clearInterval(relogioId); autoJogar(); }
    }, 1000);
  }
  function autoJogar(){
    const jogaveis = game.playableTiles(0);
    if(!jogaveis.length){ game.pass(0); }
    else {
      const peca = jogaveis.slice().sort((x,y)=>pips(x)-pips(y))[0];
      game.play(0, peca.id, game.sidesFor(peca)[0]);
    }
    selecionada = null; render();
  }
  function finalizar(v){
    const ganhou = v.winner===0;
    if(aoTerminar) aoTerminar({ ganhou, placar: v.scores });
    const m = document.createElement('div');
    m.className = 'veu';
    m.innerHTML = `<div class="modal resultado">
      <div class="selo ${ganhou?'ganhou':'perdeu'}">${icone(ganhou?'trofeu':'fichas',34)}</div>
      <h2>${ganhou?'Partida ganha!':'Não foi dessa vez'}</h2>
      <p>${v.scores[0]} × ${v.scores[1]} pontos em ${v.handNo} mãos.</p>
      <div class="valor-grande" style="color:${ganhou?'var(--green-dark)':'#9B2B2B'}">${ganhou?'+'+fmt(premio):'−'+fmt(valor)}</div>
      <div class="botoes"><a class="btn btn-cream" href="#/">Voltar ao salão</a><a class="btn btn-green" href="#/">Escolher outra mesa</a></div>
    </div>`;
    document.body.appendChild(m);
  }

  el.addEventListener('click', (e)=>{
    const peca = e.target.closest('[data-peca]');
    const ponta = e.target.closest('[data-ponta]');
    const acao = e.target.closest('[data-acao]');
    if(peca && game.canPlay(0)){
      const id = peca.dataset.peca;
      const tile = game.hands[0].find(t=>t.id===id);
      if(!tile) return;
      const sides = game.sidesFor(tile);
      if(!sides.length){ avisoRapido('Essa peça não encaixa em nenhuma ponta.'); return; }
      if(sides.length===1){ game.play(0, id, sides[0]); selecionada=null; render(); return; }
      selecionada = (selecionada===id) ? null : id;
      render(); return;
    }
    if(ponta && selecionada){
      const tile = game.hands[0].find(t=>t.id===selecionada);
      if(tile && game.sidesFor(tile).includes(ponta.dataset.ponta)){
        game.play(0, selecionada, ponta.dataset.ponta);
        selecionada=null; render();
      }
      return;
    }
    if(!acao) return;
    if(acao.dataset.acao==='passar'){ game.pass(0); render(); }
    else if(acao.dataset.acao==='proxima'){ game.nextHand(); selecionada=null; render(); }
  });
  function avisoRapido(txt){
    const a = $('aviso'); if(!a) return;
    a.textContent = txt; a.style.color='var(--amber)';
    setTimeout(()=>{ a.style.color=''; }, 1800);
  }

  render();
  return { game, destruir(){ clearTimeout(botId); clearTimeout(avancarId); clearInterval(relogioId); } };
}
