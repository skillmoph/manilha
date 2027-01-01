// Mesa de cacheta - interface
import { CachetaGame, C_SYM, C_RED, label, valIdx, findMelds, isJoker } from './cacheta.js';
import { icone } from './icons.js';
import { cachetaBotDraw, cachetaBotDiscard } from './bots.js';

export function mountCachetaTable(opts){
  const { el, valor, premio, estado, fmt, esc, aoSair, aoTerminar } = opts;
  const nomes = [estado.nome, 'Bia', 'Caio', 'Dora'];
  const game = new CachetaGame({ players: 4, names: nomes, rules: { curinga: true, furarFila: false, batidaDez: true } });
  let selecionadas = new Set();
  let botId = null, encerrado = false, relogioId = null;

  el.innerHTML = `
    <div class="feltro" id="feltro">
      <div class="assentos" id="assentos"></div>
      <div class="centro">
        <div class="monte-area" id="monte-area"></div>
        <div class="aviso-mesa" id="aviso"></div>
        <div class="jogos-preview" id="preview"></div>
      </div>
      <div class="mao-cacheta" id="minha-mao"></div>
      <div class="acoes" id="acoes"></div>
    </div>
    <aside class="painel-lateral">
      <div class="painel">
        <h3>Regras da mesa</h3>
        <div style="font-size:13.5px;color:rgba(246,236,213,.75);line-height:1.8">
          Uma mão só · bateu, acabou<br>
          Curinga pela vira<br>
          Batida de nove ou de dez<br>
          4 lugares, cada um por si
        </div>
      </div>
      <div class="painel"><h3>A mesa</h3><div class="log" id="log"></div></div>
      <div class="painel"><h3>Mesa</h3>
        <div style="font-size:13.5px;color:rgba(246,236,213,.72);line-height:1.7">Entrada: <b>${fmt(valor)}</b><br>Prêmio: <b>${fmt(premio)}</b></div>
      </div>
    </aside>`;
  const $ = (id)=>el.querySelector('#'+id);

  function cartaHTML(card, o={}){
    const joker = isJoker(card, game.cur);
    const cls = ['carta', C_RED[card.suit]?'vermelha':'', joker?'curinga':'', o.sel?'sel':'', o.jogavel?'jogavel':''].filter(Boolean).join(' ');
    return `<div class="${cls}" ${o.jogavel?`data-carta="${card.id}"`:''}>
      <div class="r">${card.rank}</div><div class="s">${C_SYM[card.suit]}</div><div class="r2">${card.rank}</div>
    </div>`;
  }
  function verso(pequena=true){ return `<div class="carta verso ${pequena?'pequena':''}"></div>`; }

  function render(){
    const v = game.viewFor(0);
    const outros = v.seats.filter(s=>s.seat!==0);
    $('assentos').innerHTML = outros.map(s=>`<div class="assento ${v.turn===s.seat?'ativo':''}">
      <div class="avatar">${v.turn===s.seat?'<span class="timer"></span>':''}${esc(s.name.slice(0,1).toUpperCase())}</div>
      <div class="nome">${esc(s.name)}</div>
      <div class="equipe">${s.count} cartas</div>
    </div>`).join('');

    $('monte-area').innerHTML = `
      <div class="pilha">
        <div class="lbl">Monte</div>
        <div class="alvo" data-acao="comprar-monte">${verso(false)}</div>
        <div class="qtd">${v.monteCount} ${v.monteCount===1?'carta':'cartas'}</div>
      </div>
      <div class="pilha">
        <div class="lbl">Vira / curinga</div>
        <div style="display:flex;gap:6px;align-items:center">
          ${v.vira?cartaHTML(v.vira):''}
          <div style="font-size:12px;color:rgba(246,236,213,.7);line-height:1.4">curinga<br><b style="color:var(--lime);font-size:14px">${v.cur? v.cur.value + ' ' + v.cur.suits.map(s=>C_SYM[s]).join(' '):'—'}</b></div>
        </div>
      </div>
      <div class="pilha">
        <div class="lbl">Lixo</div>
        <div class="alvo" data-acao="comprar-lixo">${v.top?cartaHTML(v.top):'<div style="width:74px;height:104px;border:1.5px dashed rgba(246,236,213,.2);border-radius:9px"></div>'}</div>
        <div class="qtd">${v.lixoCount} ${v.lixoCount===1?'carta':'cartas'}</div>
      </div>`;

    $('minha-mao').innerHTML = v.myHand.map(c=>cartaHTML(c, {jogavel:true, sel:selecionadas.has(c.id)})).join('');

    const acoes = [];
    if(v.finished) acoes.push('<span class="muted">Mão encerrada.</span>');
    else if(v.turn!==0) acoes.push(`<span class="muted" style="align-self:center">Vez de ${esc(v.seats[v.turn].name)}…</span>`);
    else if(v.phase==='draw'){
      acoes.push('<button class="btn btn-green" data-acao="comprar-monte">Comprar do monte</button>');
      if(v.top) acoes.push('<button class="btn btn-cream" data-acao="comprar-lixo">Pegar do lixo</button>');
    } else if(v.phase==='discard'){
      acoes.push('<button class="btn btn-cream" data-acao="descartar">Descartar a selecionada</button>');
      acoes.push(`<button class="btn ${v.canBat?'btn-lime':'btn-cream'}" data-acao="bater" ${v.canBat?'':'disabled'}>Bater</button>`);
    }
    $('acoes').innerHTML = acoes.join('');

    // aviso
    let aviso = '';
    if(v.finished){ aviso = v.winner===0 ? 'Você bateu! Mão encerrada.' : esc(v.seats[v.winner].name)+' bateu.'; }
    else if(v.turn===0) aviso = v.phase==='draw' ? 'Sua vez: compre do monte ou do lixo.' : (v.canBat ? 'Sua mão fecha! Dá para bater.' : 'Escolha uma carta e descarte.');
    $('aviso').innerHTML = aviso + (v.turn===0 && !v.finished ? ' <span id="relogio" style="opacity:.6;font-size:13px"></span>' : '');

    // preview dos jogos quando a mão fecha
    if(v.phase==='discard' && v.turn===0 && v.batPreview){
      const grupos = v.batPreview.melds.map(m=>`<div class="jogo-grupo">${m.cards.map(c=>cartaHTML(c)).join('')}</div>`).join('');
      const desc = v.batPreview.discard ? `<div style="align-self:center;font-size:13px;color:rgba(246,236,213,.7)">descarta ${label(v.batPreview.discard)}</div>` : `<div style="align-self:center;font-size:13px;color:rgba(246,236,213,.7)">batida de dez</div>`;
      $('preview').innerHTML = grupos + desc;
    } else { $('preview').innerHTML = ''; }

    $('log').innerHTML = game.log.map(l=>`<div class="${l.kind}">${esc(l.text)}</div>`).join('');

    if(v.finished && !encerrado){ encerrado = true; finalizar(v); return; }
    agendarBots();
    iniciarRelogio();
  }

  function iniciarRelogio(){
    clearInterval(relogioId);
    const v = game.viewFor(0);
    if(v.turn!==0 || v.finished || encerrado) return;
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
    if(game.phase==='draw'){ game.draw(0,'monte'); }
    if(game.phase==='discard'){
      const ultima = game.lastDrawn && game.lastDrawn.card;
      const alvo = ultima || game.hands[0][0];
      const r = game.discard(0, alvo.id);
      if(r.error && game.hands[0][0]) game.discard(0, game.hands[0][0].id);
    }
    selecionadas.clear();
    render();
  }
  function agendarBots(){
    clearTimeout(botId);
    const v = game.viewFor(0);
    if(v.finished) return;
    if(v.turn===0) return;
    botId = setTimeout(jogarBot, 850 + Math.random()*500);
  }
  function jogarBot(){
    if(encerrado) return;
    const seat = game.turn;
    if(seat===0) return;
    if(game.phase==='draw'){
      const src = cachetaBotDraw(game, seat);
      const r = game.draw(seat, src);
      if(r.error) game.draw(seat, 'monte');
    }
    if(game.phase==='discard'){
      if(game.canBat(seat)) game.bat(seat);
      else { const c = cachetaBotDiscard(game, seat); const r = game.discard(seat, c.id); if(r.error) game.discard(seat, game.hands[seat][0].id); }
    }
    render();
  }

  function finalizar(v){
    const ganhou = v.winner === 0;
    if(aoTerminar) aoTerminar({ ganhou, vencedor: v.seats[v.winner].name });
    const m = document.createElement('div');
    m.className = 'veu';
    m.innerHTML = `<div class="modal resultado">
      <div class="selo ${ganhou?'ganhou':'perdeu'}">${icone(ganhou?'trofeu':'fichas',34)}</div>
      <h2>${ganhou?'Você bateu!':'Não foi dessa vez'}</h2>
      <p>${esc(v.seats[v.winner].name)} venceu a mão${v.melds?` com ${v.melds.length} jogos`:''}.</p>
      <div class="valor-grande" style="color:${ganhou?'var(--green-dark)':'#9B2B2B'}">${ganhou?'+'+fmt(premio):'−'+fmt(valor)}</div>
      <div class="botoes"><a class="btn btn-cream" href="#/">Voltar ao salão</a><a class="btn btn-green" href="#/">Jogar outra mesa</a></div>
    </div>`;
    document.body.appendChild(m);
  }

  el.addEventListener('click', (e)=>{
    const carta = e.target.closest('[data-carta]');
    const acao = e.target.closest('[data-acao]');
    if(carta){
      const id = carta.dataset.carta;
      if(selecionadas.has(id)) selecionadas.delete(id); else selecionadas.add(id);
      render();
      return;
    }
    if(!acao) return;
    const a = acao.dataset.acao;
    if(a==='comprar-monte'){ const r=game.draw(0,'monte'); if(r.error) return; selecionadas.clear(); render(); }
    else if(a==='comprar-lixo'){ const r=game.draw(0,'lixo'); if(r.error) return; selecionadas.clear(); render(); }
    else if(a==='descartar'){
      if(selecionadas.size!==1){ avisoRapido('Selecione uma carta para descartar.'); return; }
      const id = [...selecionadas][0];
      const r = game.discard(0, id);
      if(r.error){ avisoRapido(r.error); return; }
      selecionadas.clear(); render();
    }
    else if(a==='bater'){ const r=game.bat(0); if(r.error){ avisoRapido(r.error); return; } render(); }
  });
  function avisoRapido(txt){
    const elA = $('aviso'); if(!elA) return;
    elA.textContent = txt; elA.style.color = 'var(--amber)';
    setTimeout(()=>{ elA.style.color=''; }, 1800);
  }

  render();
  return { game, destruir(){ clearTimeout(botId); clearInterval(relogioId); } };
}
