// Mesa de truco (Paulista e Mineiro, 1x1 e duplas) - interface
import { TrucoGame, SUIT_SYM, SUIT_RED, isManilha, cardLabel, strength } from './truco.js';
import { icone } from './icons.js';
import { trucoBotPlay, trucoBotCall, trucoBotAccept, trucoBotDecisive } from './bots.js';

export function mountTrucoTable(opts){
  const { el, modo, duplas, valor, premio, estado, fmt, esc, aoSair, aoTerminar, aoRegistrarMao } = opts;
  const nomes = duplas ? [estado.nome, 'Beto', 'Carla', 'Duda'] : [estado.nome, 'Beto'];
  const game = new TrucoGame({ mode: modo, teamSize: duplas?2:1, names: nomes });
  let cobrirArmado = false;
  let timerId = null, botId = null, avancarId = null, encerrado = false;
  let segundosRestantes = estado.prefs.tempo || 30;
  let ultimoTurno = null, ultimaFase = null;
  let maosContadas = 0;

  el.innerHTML = `
    <div class="feltro" id="feltro">
      <div class="assentos" id="assentos"></div>
      <div class="centro">
        <div class="vira-area" id="vira-area"></div>
        <div class="vaza-linha" id="vaza-linha"></div>
        <div class="aviso-mesa" id="aviso"></div>
      </div>
      <div class="minha-mao" id="minha-mao"></div>
      <div class="acoes" id="acoes"></div>
    </div>
    <aside class="painel-lateral">
      <div class="painel">
        <h3>Placar</h3>
        <div class="placar"><div><small>Nós</small><span class="nos" id="pl-nos">0</span></div><span style="opacity:.35">×</span><div><small>Eles</small><span class="eles" id="pl-eles">0</span></div></div>
        <div class="center muted" style="font-size:12.5px;margin-top:8px" id="pl-info">Primeira a 12</div>
      </div>
      <div class="painel">
        <h3>A mesa</h3>
        <div class="log" id="log"></div>
      </div>
      <div class="painel">
        <h3>Mesa</h3>
        <div style="font-size:13.5px;color:rgba(246,236,213,.72);line-height:1.7">
          Entrada: <b>${fmt(valor)}</b><br>
          Prêmio: <b>${fmt(premio)}</b><br>
          ${modo==='mineiro'?'Truco Mineiro · manilhas fixas':'Truco Paulista · manilha pela vira'}
        </div>
      </div>
    </aside>`;

  const $ = (id)=>el.querySelector('#'+id);

  function cartaHTML(card, o={}){
    const manilha = isManilha(card, modo, game.manilhaRank);
    const cls = ['carta', SUIT_RED[card.suit]?'vermelha':'', manilha?'manilha':'', o.pequena?'pequena':'', o.jogavel?'jogavel':'', o.sel?'sel':''].filter(Boolean).join(' ');
    return `<div class="${cls}" ${o.jogavel?`data-carta="${card.id}"`:''} ${o.title?`title="${esc(o.title)}"`:''}>
      <div class="r">${card.rank}</div>
      <div class="s">${SUIT_SYM[card.suit]}</div>
      <div class="r2">${card.rank}</div>
    </div>`;
  }
  function versoHTML(pequena=true){
    return `<div class="carta verso ${pequena?'pequena':''}"></div>`;
  }

  function render(){
    const v = game.viewFor(0);
    // assentos
    const outros = v.seats.filter(s=>s.seat!==0);
    $('assentos').innerHTML = outros.map(s=>{
      const ativo = (v.phase==='playing' && v.turn===s.seat) || (v.phase==='awaiting-truco' && v.pending && s.team!==v.pending.by);
      return `<div class="assento ${ativo?'ativo':''}">
        <div class="avatar">${ativo?'<span class="timer"></span>':''}${esc(s.name.slice(0,1).toUpperCase())}</div>
        <div class="nome">${esc(s.name)}</div>
        <div class="equipe">${s.team===0?'seu parceiro':'adversário'}</div>
        <div class="cartas-verso">${Array.from({length:s.count}).map(()=>versoHTML(true)).join('')}</div>
      </div>`;
    }).join('');

    // vira e valor
    const viraTxt = modo==='paulista'
      ? `<b>Manilha: ${v.manilhaRank}</b>Vira: ${v.vira?cardLabel(v.vira):'—'}`
      : `<b>Manilhas fixas</b>4♣ · 7♥ · 7♠ · 7♦`;
    $('vira-area').innerHTML = `
      ${modo==='paulista' && v.vira ? cartaHTML(v.vira, {pequena:true}) : ''}
      <div class="txt">${viraTxt}</div>
      <div style="margin-left:auto;text-align:right">
        <div style="font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:rgba(246,236,213,.5)">A mão vale</div>
        <div style="font-family:var(--font-display);font-size:26px;font-weight:800;color:var(--lime)">${v.value}</div>
      </div>`;

    // vazas
    const slots = [0,1,2].map(i=>{
      const vz = v.vazas[i];
      if(!vz) return `<div class="vaza-slot"><div class="lbl">${i+1}ª vaza</div><div style="width:74px;height:104px;border-radius:9px;border:1.5px dashed rgba(246,236,213,.16)"></div></div>`;
      const ganha = vz.winnerTeam===0;
      const cards = vz.cards.map(c=>{
        if(c.card) return `<div style="display:flex;flex-direction:column;align-items:center;gap:4px">${cartaHTML(c.card,{pequena:true})}<span style="font-size:10.5px;color:rgba(246,236,213,.55)">${esc(v.seats[c.seat].name.slice(0,8))}</span></div>`;
        return `<div style="display:flex;flex-direction:column;align-items:center;gap:4px">${versoHTML(true)}<span style="font-size:10.5px;color:rgba(246,236,213,.55)">${esc(v.seats[c.seat].name.slice(0,8))}</span></div>`;
      }).join('');
      return `<div class="vaza-slot ${ganha?'ganha':''}"><div class="lbl">${i+1}ª ${vz.closed ? (vz.winnerTeam===null?'empatou':(ganha?'nossa':'deles')) : 'vaza'}</div><div style="display:flex;gap:4px">${cards}</div></div>`;
    }).join('');
    $('vaza-linha').innerHTML = slots;

    // mão
    $('minha-mao').innerHTML = v.myHand.map(c=>cartaHTML(c, {jogavel: v.canPlay, title: cardLabel(c)})).join('')
      || '<div class="muted" style="padding:40px 0">Mão vazia.</div>';

    // ações
    const acoes = [];
    if(v.phase==='decisive-choice' && v.decisive && v.decisive.type==='mao'){
      if(v.decisive.team===0){
        acoes.push(`<button class="btn btn-green" data-acao="dec-play">Jogar a mão decisiva (vale ${v.decisive.value})</button>`);
        acoes.push(`<button class="btn btn-danger" data-acao="dec-run">Correr (eles levam ${v.decisive.run})</button>`);
      } else {
        acoes.push(`<span class="muted" style="align-self:center">Eles estão decidindo a mão decisiva…</span>`);
      }
    } else if(v.phase==='awaiting-truco' && v.pending){
      if(v.pending.by !== 0){
        acoes.push(`<span style="align-self:center;color:var(--amber);font-weight:700">Eles pediram ${v.trucoName}! Vale ${v.pending.target}.</span>`);
        acoes.push(`<button class="btn btn-green" data-acao="accept">Aceitar</button>`);
        if(v.level+2 < 5) acoes.push(`<button class="btn btn-lime" data-acao="raise">Pedir mais</button>`);
        acoes.push(`<button class="btn btn-danger" data-acao="run">Correr</button>`);
      } else {
        acoes.push(`<span class="muted" style="align-self:center">Você pediu ${v.trucoName}. Esperando a resposta…</span>`);
      }
    } else if(v.phase==='playing' && v.turn===0){
      if(v.canTruco){ const nomeT = ['truco','retruco','vale quatro','vale doze'][v.level] || 'mais'; acoes.push(`<button class="btn btn-lime" data-acao="truco">Pedir ${nomeT} (vale ${v.nextValue})</button>`); }
      if(v.canCover && estado.prefs.coberta) acoes.push(`<button class="btn btn-cream ${cobrirArmado?'btn-green':''}" data-acao="cobrir">${cobrirArmado?'Carta coberta armada':'Jogar coberta'}</button>`);
      if(v.canRun) acoes.push(`<button class="btn btn-danger" data-acao="correr">Correr da mão</button>`);
    } else if(v.phase==='hand-over'){
      acoes.push(`<button class="btn btn-cream" data-acao="proxima">Próxima mão →</button>`);
    }
    if(!acoes.length && v.phase==='playing' && v.turn!==0) acoes.push('<span class="muted" style="align-self:center">Vez de outro jogador…</span>');
    $('acoes').innerHTML = acoes.join('');

    // placar e log
    $('pl-nos').textContent = v.scores[0];
    $('pl-eles').textContent = v.scores[1];
    $('pl-info').textContent = `Mão ${v.handNo} · vale ${v.value} · primeira a 12`;
    $('log').innerHTML = v.log.map(l=>`<div class="${l.kind}">${esc(l.text)}</div>`).join('');

    // aviso central
    let aviso = '';
    if(v.phase==='hand-over' && v.handResult){
      aviso = v.handResult.winnerTeam===0 ? `Mão nossa! +${v.handResult.value}` : v.handResult.winnerTeam===1 ? `Mão deles. +${v.handResult.value}` : 'Mão empatada: ninguém marca';
    } else if(v.phase==='decisive-choice'){
      aviso = v.decisive && v.decisive.team===0 ? 'Mão decisiva: as cartas são suas. Jogar ou correr?' : 'Eles chegaram na mão decisiva…';
    } else if(v.phase==='awaiting-truco'){
      aviso = v.pending && v.pending.by!==0 ? `Eles pediram ${v.trucoName}!` : '';
    } else if(v.phase==='playing' && v.turn===0){
      aviso = 'Sua vez.';
    }
    $('aviso').innerHTML = aviso + (minhaVez(v) ? ' <span id="relogio" style="opacity:.6;font-family:var(--font-body);font-size:13px"></span>' : '');

    // sons de mudança de turno
    if(v.phase==='playing' && v.turn===0 && ultimoTurno!==0 && !encerrado){ opts.aoRegistrarMao; }
    if(v.phase==='awaiting-truco' && ultimaFase!=='awaiting-truco' && v.pending && v.pending.by!==0){ beep(880,0.1); }
    if(v.phase==='playing' && v.turn===0 && ultimoTurno!==0){ beep(620,0.07); }
    ultimoTurno = v.turn; ultimaFase = v.phase;

    // conta mãos jogadas
    if(v.phase==='hand-over' && v.handNo > maosContadas){ maosContadas = v.handNo; if(aoRegistrarMao) aoRegistrarMao(); }

    if(v.phase==='match-over' && !encerrado){ encerrado = true; finalizar(v); return; }
    agendarBots();
    iniciarRelogio();
  }

  function minhaVez(v){
    return (v.phase==='playing' && v.turn===0) || (v.phase==='awaiting-truco' && v.pending && v.pending.by!==0) || (v.phase==='decisive-choice' && v.decisive && v.decisive.team===0);
  }
  function iniciarRelogio(){
    clearInterval(timerId);
    const v = game.viewFor(0);
    if(!minhaVez(v) || encerrado) return;
    let seg = estado.prefs.tempo || 30;
    const elR = ()=>el.querySelector('#relogio');
    if(elR()) elR().textContent = seg+'s';
    timerId = setInterval(()=>{
      seg--;
      const r = elR(); if(r) r.textContent = Math.max(seg,0)+'s';
      if(seg<=0){ clearInterval(timerId); autoJogar(); }
    }, 1000);
  }
  function autoJogar(){
    const v = game.viewFor(0);
    if(v.phase==='awaiting-truco' && v.pending && v.pending.by!==0){ game.respondTruco(0,'run'); render(); return; }
    if(v.phase==='decisive-choice' && v.decisive && v.decisive.team===0){ game.decisiveChoose(0,'run'); render(); return; }
    if(v.phase==='playing' && v.turn===0){
      const hand = v.myHand.slice().sort((a,b)=>strength(a, modo, game.manilhaRank)-strength(b, modo, game.manilhaRank));
      if(hand[0]) game.playCard(0, hand[0].id, {});
      render();
    }
  }
  function beep(f,d){ if(!estado.prefs.som) return; try{ const C=window.AudioContext||window.webkitAudioContext; window.__mctx=window.__mctx||new C(); const o=window.__mctx.createOscillator(), g=window.__mctx.createGain(); o.frequency.value=f; g.gain.value=0.05; o.connect(g); g.connect(window.__mctx.destination); o.start(); o.stop(window.__mctx.currentTime+d);}catch(e){} }

  function agendarBots(){
    clearTimeout(botId);
    const v = game.viewFor(0);
    if(v.phase==='hand-over'){ clearTimeout(avancarId); avancarId = setTimeout(()=>{ if(game.phase==='hand-over'){ game.nextHand(); render(); } }, 2400); return; }
    const ator = game.nextActor();
    if(ator===null || ator===0) return;
    botId = setTimeout(()=>{ jogarBot(); }, 900 + Math.random()*500);
  }

  function jogarBot(){
    if(encerrado) return;
    const seat = game.nextActor();
    if(seat===null || seat===0){ render(); return; }
    if(game.phase==='decisive-choice'){ game.decisiveChoose(seat, trucoBotDecisive(game, seat) ? 'play' : 'run'); }
    else if(game.phase==='awaiting-truco'){
      const p = trucoBotAccept(game, seat);
      game.respondTruco(seat, p ? 'accept' : 'run');
    } else if(game.phase==='playing'){
      if(game.canCallTruco(seat) && trucoBotCall(game, seat) && Math.random()<0.7){ game.callTruco(seat); }
      else {
        const card = trucoBotPlay(game, seat);
        if(card) game.playCard(seat, card.id, {});
        else { const h = game.hands[seat]; if(h.length) game.playCard(seat, h[0].id, {}); }
      }
    }
    render();
  }

  function finalizar(v){
    const ganhou = v.winner === 0;
    if(aoTerminar) aoTerminar({ ganhou, placar: v.scores });
    const m = document.createElement('div');
    m.className = 'veu';
    m.innerHTML = `<div class="modal resultado">
      <div class="selo ${ganhou?'ganhou':'perdeu'}">${icone(ganhou?'trofeu':'fichas',34)}</div>
      <h2>${ganhou?'Partida ganha!':'Não foi dessa vez'}</h2>
      <p>${v.scores[0]} × ${v.scores[1]} em ${v.handNo} mãos.</p>
      <div class="valor-grande" style="color:${ganhou?'var(--green-dark)':'#9B2B2B'}">${ganhou? '+'+fmt(premio) : '−'+fmt(valor)}</div>
      <p style="margin-bottom:0">${ganhou?'O prêmio já caiu na sua carteira de fichas.':'A entrada da mesa ficou com o vencedor.'}</p>
      <div class="botoes">
        <a class="btn btn-cream" href="#/">Voltar ao salão</a>
        <a class="btn btn-green" href="#/" id="jogar-de-novo">Escolher outra mesa</a>
      </div>
    </div>`;
    document.body.appendChild(m);
  }

  // ---------- interação ----------
  el.addEventListener('click', (e)=>{
    const carta = e.target.closest('[data-carta]');
    const acao = e.target.closest('[data-acao]');
    if(carta && game.canPlay(0)){
      const id = carta.dataset.carta;
      const coberta = cobrirArmado && game.canCover(0);
      cobrirArmado = false;
      const r = game.playCard(0, id, { covered: coberta });
      if(r.error) return;
      render();
      return;
    }
    if(!acao) return;
    const a = acao.dataset.acao;
    if(a==='truco'){ game.callTruco(0); render(); }
    else if(a==='accept'){ game.respondTruco(0,'accept'); render(); }
    else if(a==='raise'){ game.respondTruco(0,'raise'); render(); }
    else if(a==='run'){ game.respondTruco(0,'run'); render(); }
    else if(a==='correr'){ game.runHand(0); render(); }
    else if(a==='cobrir'){ cobrirArmado = !cobrirArmado; render(); }
    else if(a==='proxima'){ game.nextHand(); render(); }
    else if(a==='dec-play'){ game.decisiveChoose(0,'play'); render(); }
    else if(a==='dec-run'){ game.decisiveChoose(0,'run'); render(); }
  });

  render();
  return { game, destruir(){ clearTimeout(botId); clearTimeout(avancarId); clearInterval(timerId); } };
}
