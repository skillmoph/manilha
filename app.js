// Manilha - app (salão, páginas, carteira e roteamento)
import { mountTrucoTable } from './table-truco.js';
import { icone } from './icons.js';
import { mountCachetaTable } from './table-cacheta.js';
import { mountDominoTable } from './table-domino.js';

const STORE = 'manilha.v1';
const NIVEIS = [0.25, 1, 2, 5, 10, 25, 50, 100, 200, 500, 1000, 2000];
const TAXAS = [0.03,0.07,0.14,0.35,0.70,1.75,3.50,7,14,25,50,100];

const estadoPadrao = () => ({
  nome: 'Você', inicial: 'V', saldo: 1000, criado: Date.now(),
  prefs: { som: true, tempo: 30, coberta: true, confirmarSaida: true },
  partidas: [], stats: { vitorias: 0, derrotas: 0, maos: 0 }
});
let estado = carregar();

function carregar(){
  try{
    const raw = localStorage.getItem(STORE);
    if(!raw) return estadoPadrao();
    const d = JSON.parse(raw);
    return Object.assign(estadoPadrao(), d, { prefs: Object.assign(estadoPadrao().prefs, d.prefs||{}) });
  }catch(e){ return estadoPadrao(); }
}
function salvar(){ try{ localStorage.setItem(STORE, JSON.stringify(estado)); }catch(e){} renderSaldo(); }

export function getEstado(){ return estado; }
export function setEstado(patch){ Object.assign(estado, patch); salvar(); }
export function addSaldo(delta){ estado.saldo = Math.round((estado.saldo + delta)*100)/100; salvar(); }
export function registrarPartida(p){
  estado.partidas.unshift(Object.assign({ quando: Date.now() }, p));
  estado.partidas = estado.partidas.slice(0, 200);
  if(p.resultado === 'ganhou') estado.stats.vitorias++; else if(p.resultado === 'perdeu') estado.stats.derrotas++;
  salvar();
}
export function registrarMao(){ estado.stats.maos++; salvar(); }

/* ---------- utilidades ---------- */
export function fmt(v){
  const n = Number(v)||0;
  return 'F$ ' + n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
export function fmtNum(v){
  const n = Number(v)||0;
  return n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
export function valorCurto(v){
  if(v >= 1000) return { inteiro: String(v/1000).replace('.',','), cent: 'K' };
  const [i, c] = v.toFixed(2).split('.');
  return { inteiro: i, cent: ',' + c };
}
function taxaDe(v){ const i = NIVEIS.indexOf(Number(v)); return i>=0 ? TAXAS[i] : Math.round(Number(v)*0.07*100)/100; }
function esc(s){ return String(s).replace(/[&<>"']/g, m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])); }
export { esc, taxaDe, NIVEIS };

function renderSaldo(){
  const el = document.getElementById('saldo-topo');
  if(el) el.textContent = fmt(estado.saldo);
  const bp = document.getElementById('btn-perfil');
  if(bp) bp.textContent = estado.nome.split(' ')[0];
}

/* ---------- som ---------- */
let audioCtx = null;
export function bip(freq=440, dur=0.07, tipo='sine', vol=0.06){
  if(!estado.prefs.som) return;
  try{
    audioCtx = audioCtx || new (window.AudioContext||window.webkitAudioContext)();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = tipo; o.frequency.value = freq;
    g.gain.value = vol;
    o.connect(g); g.connect(audioCtx.destination);
    o.start(); o.stop(audioCtx.currentTime + dur);
  }catch(e){}
}

/* ---------- dados simulados do salão ---------- */
function seedRand(seed){ let s = seed; return ()=>{ s = (s*9301+49297) % 233280; return s/233280; }; }
const JOGOS = [
  { id:'paulista', nome:'Truco Paulista', icone:'truco', modos:['solo','arena'], desc:'Manilha pela vira, mão de onze.' },
  { id:'mineiro', nome:'Truco Mineiro', icone:'mineiro', modos:['solo','arena'], desc:'Manilhas fixas, mão de dez.' },
  { id:'cacheta', nome:'Cacheta', icone:'cacheta', modos:['solo'], desc:'Cada um por si, 2 a 6 na mesa.' },
  { id:'domino', nome:'Dominó', icone:'domino', modos:['arena'], desc:'Duplas 2×2, sete peças na mão, partida até 6 pontos.' }
];
const TITULARES = ['Beto','Carla','Duda','Elis','Fábio','Gabi','Hugo','Iara','João','Kelly','Léo','Malu','Nando','Olga','Pipo','Rafa','Sara','Tico','Vera','Zeca'];

/* ---------- roteador ---------- */
const rotas = [];
export function rota(padrao, fn){ rotas.push({ re: new RegExp('^' + padrao.replace(/:[a-z]+/g, '([^/]+)') + '$'), fn }); }
function navegar(){
  const hash = location.hash.replace(/^#/, '') || '/';
  const [caminho, query] = hash.split('?');
  const params = new URLSearchParams(query||'');
  for(const r of rotas){
    const m = caminho.match(r.re);
    if(m){ r.fn({ params: m.slice(1), q: params }); marcarNav(caminho); window.scrollTo(0,0); return; }
  }
  document.getElementById('view').innerHTML = pagina404();
}
function marcarNav(caminho){
  document.querySelectorAll('#mainnav a').forEach(a=>{
    const alvo = a.getAttribute('data-rota');
    a.classList.toggle('active', alvo === '/' ? (caminho === '/' ) : caminho.startsWith(alvo));
  });
}

/* ---------- salão ---------- */
function cartela(jogo, modo, valor, idx){
  const { inteiro, cent } = valorCurto(valor);
  const rnd = seedRand(Math.round(valor*100) + jogo.length*17 + modo.length);
  const gente = Math.round(4 + rnd()*120);
  return `<button class="cartela t${Math.min(idx+1,12)}" data-jogo="${jogo}" data-modo="${modo}" data-valor="${valor}" aria-label="Entrar na mesa de ${jogo}, ${modo}, entrada ${fmt(valor)}">
    <div class="topo">
      <div class="entrada-label">Entrada</div>
      <div class="valor"><span class="moeda">F$</span><span class="inteiro">${inteiro}</span><span class="cent">${cent}</span></div>
    </div>
    <div class="picote"></div>
    <div class="taxa">Taxa ${fmt(taxaDe(valor))}</div>
    <div class="gente">${icone('gente',13)} ${gente}</div>
  </button>`;
}
function secao(jogo, modoAtivo){
  const j = JOGOS.find(x=>x.id===jogo);
  const modo = modoAtivo || j.modos[0];
  return `<section class="secao" data-secao="${j.id}">
    <div class="secao-top">
      <h2><span class="n">${icone(j.icone,22)}</span> ${j.nome}</h2>
      <div class="pills">
        ${j.modos.map(m=>`<button class="pill-modo ${m===modo?'active':''}" data-trocar-modo="${j.id}" data-modo="${m}">${m==='solo'?'SOLO':'ARENA'}</button>`).join('')}
      </div>
      <div class="setas">
        <button class="seta" data-rolar="${j.id}" data-dir="-1" aria-label="Mesas anteriores">←</button>
        <button class="seta" data-rolar="${j.id}" data-dir="1" aria-label="Próximas mesas">→</button>
      </div>
    </div>
    <div class="trilho" id="trilho-${j.id}">
      ${NIVEIS.map((v,i)=>cartela(j.id, modo, v, i)).join('')}
    </div>
  </section>`;
}

function paginaSalao(filtro='todos', modos={}){
  const online = 2800 + Math.floor(Math.random()*600);
  const jogos = filtro==='todos' ? JOGOS : JOGOS.filter(j=>j.id===filtro);
  return `<div class="wrap">
    <div class="online"><span class="dot"></span><b>${online.toLocaleString('pt-BR')}</b> jogadores no salão</div>
    <h1 class="hero">Mesas de truco e cacheta<br><em>com fichas de treino</em></h1>
    <div class="filtros">
      <button class="filtro ${filtro==='todos'?'active':''}" data-filtro="todos">${icone('menu',15)} Todos</button>
      ${JOGOS.map(j=>`<button class="filtro ${filtro===j.id?'active':''}" data-filtro="${j.id}">${icone(j.icone,15)} ${j.nome}</button>`).join('')}
    </div>
    ${jogos.map(j=>secao(j.id, modos[j.id])).join('')}
  </div>`;
}

/* ---------- regras ---------- */
function paginaRegrasTruco(){
  return `<div class="hero-interno"><div class="wrap"><h1>Regras do Truco</h1><p>Paulista e Mineiro lado a lado, do jeito que vale nas mesas da Manilha.</p></div></div>
  <div class="pagina-creme"><div class="wrap regras-layout">
    <aside class="indice">
      <ul>
        <li><a href="#regras-truco-basico">O básico</a></li>
        <li><a href="#regras-truco-paulista">Paulista × Mineiro</a></li>
        <li><a href="#regras-truco-pedido">Pedir truco</a></li>
        <li><a href="#regras-truco-reta">Reta final</a></li>
        <li><a href="#regras-truco-bom">Bom saber</a></li>
      </ul>
      <h4 style="margin-top:22px;font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:rgba(4,35,26,.45)">Regras dos jogos</h4>
      <ul><li><a href="#/regras/truco" style="background:rgba(4,35,26,.08)">🃏 Truco</a></li><li><a href="#/regras/cacheta">🀄 Cacheta</a></li></ul>
    </aside>
    <article class="regras">
      <h2 id="regras-truco-basico">O básico</h2>
      <p>Vale para as duas modalidades.</p>
      <div class="cards">
        <div class="stat"><div class="num">12</div><div class="lbl">pontos para vencer a partida.</div></div>
        <div class="stat"><div class="num">1×1</div><div class="lbl">ou em duplas (2×2), com o parceiro à sua frente.</div></div>
        <div class="stat"><div class="num">40</div><div class="lbl">cartas: o baralho sem 8, 9 e 10. Três para cada um.</div></div>
      </div>
      <h3>Vaza: a carta mais forte leva</h3>
      <p>Força das cartas comuns, da maior para a menor: <b>3, 2, A, K, J, Q, 7, 6, 5, 4</b>. O naipe não importa. Acima de todas ficam as quatro manilhas.</p>
      <h3>Mão: quem ganha 2 das 3 vazas</h3>
      <table class="tabela-regras">
        <tr><th>Situação</th><th>Quem leva a mão</th></tr>
        <tr><td>1ª empatou</td><td>leva quem ganhar a 2ª</td></tr>
        <tr><td>1ª e 2ª empataram</td><td>leva quem ganhar a 3ª</td></tr>
        <tr><td>Outra empatou</td><td>leva quem ganhou a 1ª</td></tr>
        <tr><td>Tudo empatou</td><td>ninguém marca</td></tr>
      </table>
      <h2 id="regras-truco-paulista" style="margin-top:34px">Paulista × Mineiro</h2>
      <p>O que muda de uma para a outra.</p>
      <table class="tabela-regras">
        <tr><th></th><th>Paulista</th><th>Mineiro</th></tr>
        <tr><td><b>Manilhas</b></td><td>Pela vira: a carta seguinte à vira. Ordem: zap (paus), copas, espadas, ouros. Muda a cada mão.</td><td>Fixas: zap (4 de paus), 7 de copas, espadilha (7 de espadas), pica-fumo (7 de ouros). Sem vira.</td></tr>
        <tr><td><b>A mão começa valendo</b></td><td>1 ponto</td><td>2 pontos</td></tr>
        <tr><td><b>Com truco, sobe para</b></td><td>3 › 6 › 9 › 12</td><td>4 › 8 › 10 › 12</td></tr>
        <tr><td><b>Mão decisiva</b></td><td>Mão de onze, com 11 pontos</td><td>Mão de dez, com 10 pontos</td></tr>
        <tr><td><b>Na mão decisiva</b></td><td>Jogar vale 3. Correr dá 1 ao adversário.</td><td>Jogar vale 4. Correr dá 2 ao adversário.</td></tr>
        <tr><td><b>Os dois lados na decisiva</b></td><td>11 × 11: vale 1, quem ganhar leva a partida.</td><td>10 × 10: vale 2, quem ganhar leva a partida.</td></tr>
      </table>
      <h2 id="regras-truco-pedido" style="margin-top:34px">Pedir truco</h2>
      <p>Na sua vez, peça truco para a mão valer mais. Quem foi desafiado escolhe:</p>
      <p><span class="tag">Aceitar</span> A mão passa a valer o novo valor. Pode aceitar e já pedir o próximo — aí o outro lado decide.<br>
      <span class="tag">Correr</span> Desiste. Quem pediu marca o que a mão valia antes do pedido.</p>
      <p>O mesmo lado não pede duas vezes seguidas. Na sua vez, você também pode correr da mão: o outro lado marca o que ela vale.</p>
      <h2 id="regras-truco-reta" style="margin-top:34px">Reta final</h2>
      <p><b>Mão de onze (de dez no Mineiro).</b> O lado que chegou olha as cartas antes de jogar (nas duplas, também as do parceiro) e decide se joga ou corre. Nessa mão ninguém pede truco.</p>
      <p><b>11 × 11 (10 × 10 no Mineiro).</b> Os dois lados chegaram juntos. Cada um vê a própria mão e joga normalmente. Sem truco e sem correr: quem ganhar a mão leva a partida. Se a mão empatar, ninguém marca e a próxima também é decisiva.</p>
      <h2 id="regras-truco-bom" style="margin-top:34px">Bom saber</h2>
      <ul style="font-size:15.5px;line-height:1.7;color:rgba(4,35,26,.8)">
        <li><b>Carta coberta:</b> da segunda vaza em diante, dá para jogar uma carta virada para baixo. Ela não ganha a vaza (se todas vierem cobertas, a vaza empata).</li>
        <li><b>Quem começa:</b> a cada mão, abre o jogador seguinte. Quem ganha a vaza abre a próxima; se ela empatar, abre de novo quem abriu.</li>
        <li><b>Tempo:</b> se o seu tempo acabar, a mesa joga a sua menor carta. Com um pedido de truco ou na mão decisiva, ela corre por você.</li>
      </ul>
    </article>
  </div></div>`;
}
function paginaRegrasCacheta(){
  return `<div class="hero-interno"><div class="wrap"><h1>Regras da Cacheta</h1><p>Cada um por si: forme jogos e bata primeiro. Bateu, acabou.</p></div></div>
  <div class="pagina-creme"><div class="wrap regras-layout">
    <aside class="indice">
      <ul>
        <li><a href="#regras-cac-basico">O básico</a></li>
        <li><a href="#regras-cac-turno">Na sua vez</a></li>
        <li><a href="#regras-cac-jogos">Sequência e trinca</a></li>
        <li><a href="#regras-cac-bater">Bater</a></li>
        <li><a href="#regras-cac-curinga">Curinga</a></li>
        <li><a href="#regras-cac-fim">Fim da partida</a></li>
      </ul>
      <h4 style="margin-top:22px;font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:rgba(4,35,26,.45)">Regras dos jogos</h4>
      <ul><li><a href="#/regras/truco">🃏 Truco</a></li><li><a href="#/regras/cacheta" style="background:rgba(4,35,26,.08)">🀄 Cacheta</a></li></ul>
    </aside>
    <article class="regras">
      <h2 id="regras-cac-basico">O básico</h2>
      <p>Uma mão só: a primeira batida acaba a partida.</p>
      <div class="cards">
        <div class="stat"><div class="num">2–6</div><div class="lbl">jogadores na mesa, cada um por si.</div></div>
        <div class="stat"><div class="num">9</div><div class="lbl">cartas para cada um, de dois baralhos de 52.</div></div>
        <div class="stat"><div class="num">1</div><div class="lbl">mão só: quem bater primeiro vence a partida.</div></div>
      </div>
      <h2 id="regras-cac-turno" style="margin-top:30px">Na sua vez: compre e descarte</h2>
      <ul style="font-size:15.5px;line-height:1.7;color:rgba(4,35,26,.8)">
        <li>Compre a carta de cima do monte ou do lixo.</li>
        <li>Descarte uma carta no lixo. A que veio do lixo não volta na mesma vez.</li>
        <li>Ou bata, se a mão fechar em jogos. Na batida de nove, a décima carta vai para o lixo junto.</li>
      </ul>
      <h2 id="regras-cac-jogos" style="margin-top:30px">Sequência e trinca</h2>
      <p><b>Sequência:</b> 3 ou mais cartas seguidas do mesmo naipe. O Ás vale baixo (A, 2, 3) ou alto (Q, K, A), sem dar a volta.</p>
      <p><b>Trinca:</b> 3 cartas do mesmo valor e de naipes diferentes. Na trinca de 4, a quarta carta repete um dos naipes.</p>
      <h2 id="regras-cac-bater" style="margin-top:30px">Bater</h2>
      <p>Bater é fechar a mão toda em jogos. Quem bate primeiro vence a partida.</p>
      <table class="tabela-regras">
        <tr><th></th><th>Batida de nove</th><th>Batida de dez</th></tr>
        <tr><td><b>Cartas em jogos</b></td><td>9 cartas, e a décima vai para o lixo.</td><td>As 10 cartas, sem descartar.</td></tr>
        <tr><td><b>Os jogos</b></td><td>3 jogos de 3 cartas.</td><td>3 jogos: dois de 3 e um de 4.</td></tr>
      </table>
      <p class="mt16">Na mesa, você monta os jogos com as cartas da mão e toca em <b>Bater</b>: a mesa confere os jogos que você montou. Descartar nunca bate sozinho.</p>
      <p><b>Furar a fila:</b> em mesas com essa regra, se a carta que alguém acabou de descartar fecha a sua mão, você pode pegá-la fora da vez e bater antes de o próximo comprar. Na mesa de dois não tem.</p>
      <h2 id="regras-cac-curinga" style="margin-top:30px">Curinga</h2>
      <p>Depois de dar as cartas, uma carta é virada na mesa: a vira. Ela escolhe o curinga da mão.</p>
      <ul style="font-size:15.5px;line-height:1.7;color:rgba(4,35,26,.8)">
        <li><b>Qual é:</b> o valor seguinte ao da vira, nos dois naipes da mesma cor. Depois do K vem o Ás.</li>
        <li><b>Quantos:</b> quatro, porque são dois baralhos: dois de cada naipe.</li>
        <li><b>Como usa:</b> no lugar de qualquer carta que falte num jogo. Só um por jogo pode ficar no lugar de outra carta; no próprio lugar, vale como carta comum.</li>
        <li><b>No lixo:</b> o curinga que cai no lixo vira carta comum até o fim da mão.</li>
      </ul>
      <h2 id="regras-cac-fim" style="margin-top:30px">Fim da partida</h2>
      <p><b>Bateu, acabou.</b> Quem bate vence a partida na hora, com nove ou com dez cartas. Quem ainda estava na partida empata em 2º lugar.</p>
      <p><b>Mão empatada.</b> Quando o monte acaba, o lixo (menos a carta de cima) é embaralhado e vira monte. Se não der, a mão empata. Ela também empata depois de 300 descartes. Aí as cartas são dadas de novo e a partida segue até alguém bater.</p>
    </article>
  </div></div>`;
}

/* ---------- carteira / partidas / perfil ---------- */
function paginaCarteira(){
  const total = estado.partidas.reduce((a,p)=>a+(p.delta||0),0);
  return `<div class="hero-interno"><div class="wrap"><h1>Carteira</h1><p>Suas fichas de treino. Nada aqui é dinheiro real e não existe depósito nem saque.</p></div></div>
  <div class="pagina-creme"><div class="wrap">
    <div class="grid-3">
      <div class="stat"><div class="num">${fmt(estado.saldo)}</div><div class="lbl">Saldo de fichas</div></div>
      <div class="stat"><div class="num">${estado.stats.vitorias} × ${estado.stats.derrotas}</div><div class="lbl">Vitórias × derrotas</div></div>
      <div class="stat"><div class="num">${total>=0?'+':''}${fmtNum(total)}</div><div class="lbl">Resultado somado nas partidas</div></div>
    </div>
    <div class="painel-creme mt24">
      <h3 style="font-size:20px;margin-bottom:6px">Repor fichas</h3>
      <p style="margin:0 0 14px;color:rgba(4,35,26,.7)">Acabaram as fichas? Repõe quanto quiser — é treino, não custa nada.</p>
      <div class="flex gap8" style="flex-wrap:wrap">
        ${[100,500,1000,5000].map(v=>`<button class="btn btn-cream btn-sm" data-repor="${v}">+ ${fmt(v)}</button>`).join('')}
        <button class="btn btn-cream btn-sm" data-repor="1000" data-zerar="1">Recomeçar do zero (F$ 1.000,00)</button>
      </div>
    </div>
    <div class="painel-creme mt24">
      <h3 style="font-size:20px;margin-bottom:10px">Últimos movimentos</h3>
      ${tabelaMovimentos(estado.partidas.slice(0,10))}
    </div>
  </div></div>`;
}
function tabelaMovimentos(lista){
  if(!lista.length) return '<div class="vazio">Nenhuma partida ainda. Escolha uma mesa no salão para começar.</div>';
  return `<table class="tabela-partidas"><thead><tr><th>Quando</th><th>Mesa</th><th>Resultado</th><th>Fichas</th></tr></thead><tbody>
    ${lista.map(p=>`<tr>
      <td>${new Date(p.quando).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})}</td>
      <td>${esc(p.mesa||'—')}</td>
      <td>${p.resultado==='ganhou'?'<span class="ganho">Ganhou</span>':p.resultado==='perdeu'?'<span class="perda">Perdeu</span>':'Empate'}</td>
      <td class="${(p.delta||0)>=0?'ganho':'perda'}">${(p.delta||0)>=0?'+':''}${fmtNum(p.delta||0)}</td>
    </tr>`).join('')}
  </tbody></table>`;
}
function paginaPartidas(){
  return `<div class="hero-interno"><div class="wrap"><h1>Partidas</h1><p>Todo o histórico das suas mesas de treino.</p></div></div>
  <div class="pagina-creme"><div class="wrap">${tabelaMovimentos(estado.partidas)}</div></div>`;
}
function paginaPerfil(){
  return `<div class="hero-interno"><div class="wrap"><h1>Perfil</h1><p>Como você aparece nas mesas.</p></div></div>
  <div class="pagina-creme"><div class="wrap" style="max-width:640px">
    <div class="painel-creme">
      <label class="rotulo">Nome na mesa</label>
      <input class="campo" id="campo-nome" value="${esc(estado.nome)}" maxlength="18">
      <div class="aviso">O perfil fica salvo neste navegador. A Manilha não tem cadastro nem login: é um app de treino, sem dados seus em servidor.</div>
      <div class="flex gap8 mt16"><button class="btn btn-green" id="salvar-perfil">Salvar</button><a class="btn btn-cream" href="#/preferencias">Preferências</a></div>
    </div>
    <div class="grid-3 mt24">
      <div class="stat"><div class="num">${estado.stats.maos}</div><div class="lbl">Mãos jogadas</div></div>
      <div class="stat"><div class="num">${estado.stats.vitorias}</div><div class="lbl">Partidas ganhas</div></div>
      <div class="stat"><div class="num">${estado.stats.derrotas}</div><div class="lbl">Partidas perdidas</div></div>
    </div>
  </div></div>`;
}
function paginaPreferencias(){
  const p = estado.prefs;
  const linha = (id, titulo, desc, on) => `<div class="flex between items-center" style="padding:14px 0;border-bottom:1px dashed rgba(4,35,26,.15)">
    <div><div style="font-weight:700">${titulo}</div><div style="font-size:13.5px;color:rgba(4,35,26,.6)">${desc}</div></div>
    <button class="btn btn-sm ${on?'btn-green':'btn-cream'}" data-pref="${id}">${on?'Ligado':'Desligado'}</button>
  </div>`;
  return `<div class="hero-interno"><div class="wrap"><h1>Preferências</h1><p>Do seu jeito de jogar.</p></div></div>
  <div class="pagina-creme"><div class="wrap" style="max-width:720px">
    <div class="painel-creme">
      ${linha('som','Som da mesa','Bipes curtos quando a sua vez chega e quando alguém pede truco.', p.som)}
      ${linha('coberta','Permitir carta coberta','Da segunda vaza em diante, poder jogar uma carta virada para baixo.', p.coberta)}
      ${linha('confirmarSaida','Confirmar antes de sair da mesa','Evita sair sem querer no meio da partida.', p.confirmarSaida)}
      <div style="padding:14px 0">
        <div style="font-weight:700">Tempo por jogada</div>
        <div style="font-size:13.5px;color:rgba(4,35,26,.6);margin-bottom:10px">Se o tempo acabar, a mesa joga a sua menor carta.</div>
        <div class="flex gap8">${[15,20,30,45].map(s=>`<button class="btn btn-sm ${p.tempo===s?'btn-green':'btn-cream'}" data-tempo="${s}">${s}s</button>`).join('')}</div>
      </div>
    </div>
  </div></div>`;
}
function paginaArena(){
  return `<div class="hero-interno"><div class="wrap"><h1>Arena</h1><p>Duplas 2×2 com o parceiro à sua frente. Você e um bot contra dois bots.</p></div></div>
  <div class="pagina-creme"><div class="wrap">
    <div class="grid-2">
      <div class="painel-creme">
        <h3 style="font-size:22px">Truco Paulista · Duplas</h3>
        <p style="color:rgba(4,35,26,.7)">Manilha pela vira, mão de onze. O parceiro senta à sua frente.</p>
        <div class="trilho" style="padding-bottom:4px">${NIVEIS.slice(0,8).map((v,i)=>cartela('paulista','arena',v,i)).join('')}</div>
      </div>
      <div class="painel-creme">
        <h3 style="font-size:22px">Truco Mineiro · Duplas</h3>
        <p style="color:rgba(4,35,26,.7)">Manilhas fixas, mão de dez, mesma escada de valores.</p>
        <div class="trilho" style="padding-bottom:4px">${NIVEIS.slice(0,8).map((v,i)=>cartela('mineiro','arena',v,i)).join('')}</div>
      </div>
    </div>
  </div></div>`;
}
function paginaTorneios(){
  return `<div class="hero-interno"><div class="wrap"><h1>Torneios</h1><p>Três partidas seguidas, prêmio maior a cada rodada.</p></div></div>
  <div class="pagina-creme"><div class="wrap">
    <div class="grid-3">
      ${[
        {nome:'Relâmpago Paulista', jogo:'paulista', entrada:5, rodadas:3, premio:26},
        {nome:'Relâmpago Mineiro', jogo:'mineiro', entrada:10, rodadas:3, premio:52},
        {nome:'Cacheta da Casa', jogo:'cacheta', entrada:5, rodadas:1, premio:19}
      ].map(t=>`<div class="painel-creme">
        <h3 style="font-size:20px">${t.nome}</h3>
        <p style="color:rgba(4,35,26,.65);font-size:14px">${t.rodadas} partida${t.rodadas>1?'s':''} · entrada ${fmt(t.entrada)} · prêmio ${fmt(t.premio)}</p>
        <button class="btn btn-green btn-sm" data-torneio="${t.jogo}" data-entrada="${t.entrada}" data-rodadas="${t.rodadas}" data-premio="${t.premio}">Entrar no torneio</button>
      </div>`).join('')}
    </div>
    <div class="painel-creme mt24"><h3 style="font-size:18px">Como funciona</h3>
      <p style="color:rgba(4,35,26,.7);margin:0">Você paga a entrada uma vez. Ganhando a partida, avança para a próxima rodada; perdendo, o torneio acaba para você. Levando todas as rodadas, recebe o prêmio. Tudo em fichas de treino.</p>
    </div>
  </div></div>`;
}
function paginaRanking(){
  const rnd = seedRand(42);
  const base = TITULARES.map((n,i)=>({ nome:n, pontos: Math.round(4200 - i*180 - rnd()*120), partidas: 40 + Math.round(rnd()*60) })).sort((a,b)=>b.pontos-a.pontos);
  const meus = estado.stats.vitorias*30 + estado.stats.maos*2;
  const linhas = base.map((j,i)=>`<tr><td>${i+1}º</td><td>${j.nome}</td><td>${j.partidas}</td><td>${j.pontos}</td></tr>`).join('');
  return `<div class="hero-interno"><div class="wrap"><h1>Ranking</h1><p>Pontos por vitória e por mão jogada. Os nomes abaixo são jogadores de treino.</p></div></div>
  <div class="pagina-creme"><div class="wrap">
    <div class="painel-creme">
      <table class="tabela-partidas"><thead><tr><th>#</th><th>Jogador</th><th>Partidas</th><th>Pontos</th></tr></thead><tbody>
        <tr style="background:rgba(37,197,94,.12)"><td>—</td><td><b>${esc(estado.nome)} (você)</b></td><td>${estado.stats.vitorias+estado.stats.derrotas}</td><td><b>${meus}</b></td></tr>
        ${linhas}
      </tbody></table>
    </div>
  </div></div>`;
}
function paginaTexto(titulo, paragrafos){
  return `<div class="hero-interno"><div class="wrap"><h1>${titulo}</h1></div></div>
  <div class="pagina-creme"><div class="wrap" style="max-width:760px">${paragrafos.map(p=>`<p style="font-size:15.5px;line-height:1.7;color:rgba(4,35,26,.8)">${p}</p>`).join('')}</div></div>`;
}
function pagina404(){
  return `<div class="wrap" style="padding:80px 0;text-align:center">
    <h1 style="font-size:40px">Essa mesa não existe.</h1>
    <p class="muted">O endereço não leva a nenhuma tela da Manilha.</p>
    <a class="btn btn-cream mt16" href="#/">Voltar ao salão</a>
  </div>`;
}

/* ---------- modais ---------- */
export function modal(html, opts={}){
  const veu = document.createElement('div');
  veu.className = 'veu';
  veu.innerHTML = `<div class="modal">${html}</div>`;
  document.body.appendChild(veu);
  const fechar = ()=>{ veu.remove(); opts.onClose && opts.onClose(); };
  veu.addEventListener('click', e=>{ if(e.target===veu) fechar(); });
  veu.querySelectorAll('[data-fechar]').forEach(b=>b.addEventListener('click', fechar));
  return { el: veu, fechar };
}

/* ---------- montagem da mesa ---------- */
function abrirMesa(jogo, modo, valor){
  const taxa = taxaDe(valor);
  const entrada = valor + taxa;
  const prêmio = (jogo==='cacheta' || jogo==='domino') ? valor*4 - taxa*4 : valor*2 - taxa*2;
  const m = modal(`
    <h2>${jogo==='cacheta'?'Mesa de Cacheta':jogo==='domino'?'Mesa de Dominó':(jogo==='mineiro'?'Truco Mineiro':'Truco Paulista')} · ${modo==='arena'?'Duplas 2×2':'1×1'}</h2>
    <p>${jogo==='cacheta'?'Você senta com mais três jogadores. Uma mão só: quem bater primeiro leva.':jogo==='domino'?'Duplas 2×2, sete peças na mão, partida até 6 pontos.':'Partida até 12 pontos. O bot joga pelas regras completas.'}</p>
    <div class="linha"><span>Entrada</span><b>${fmt(valor)}</b></div>
    <div class="linha"><span>Taxa da mesa</span><b>${fmt(taxa)}</b></div>
    <div class="linha total"><span>Você paga agora</span><b>${fmt(entrada)}</b></div>
    <div class="linha"><span>Prêmio se ganhar</span><b>${fmt(prêmio)}</b></div>
    <div class="linha"><span>Seu saldo</span><b>${fmt(estado.saldo)}</b></div>
    ${estado.saldo < entrada ? '<div class="aviso">Saldo insuficiente em fichas. Repõe na Carteira (é de graça).</div>' : ''}
    <div class="botoes">
      <button class="btn btn-cream" data-fechar>Voltar</button>
      <button class="btn btn-green" id="confirmar-mesa" ${estado.saldo<entrada?'disabled':''}>Sentar na mesa</button>
    </div>`);
  m.el.querySelector('#confirmar-mesa')?.addEventListener('click', ()=>{
    m.fechar();
    addSaldo(-entrada);
    bip(660,0.08);
    if(jogo==='cacheta') montarCacheta(valor, prêmio, taxa);
    else if(jogo==='domino') montarDomino(valor, prêmio, taxa);
    else montarTruco(jogo, modo, valor, prêmio, taxa);
  });
}

function montarTruco(jogo, modo, valor, premio, taxa){
  const view = document.getElementById('view');
  view.innerHTML = '<div class="mesa"><div class="mesa-topo"><a class="voltar" href="#/">← Sair da mesa</a></div><div class="mesa-corpo" id="mesa-corpo"></div></div>';
  mountTrucoTable({
    el: document.getElementById('mesa-corpo'),
    modo: jogo, duplas: modo==='arena', valor, premio,
    estado, fmt, esc,
    aoSair: ()=>{ location.hash = '#/'; },
    aoTerminar: (res)=>{
      const delta = res.ganhou ? premio : 0;
      if(res.ganhou) addSaldo(premio);
      registrarPartida({ mesa: (jogo==='mineiro'?'Truco Mineiro':'Truco Paulista') + ' · ' + (modo==='arena'?'duplas':'1×1') + ' · ' + fmt(valor), resultado: res.ganhou?'ganhou':'perdeu', delta: delta - (valor+taxa), fichas: delta });
    },
    aoRegistrarMao: registrarMao
  });
}
function montarDomino(valor, premio, taxa){
  const view = document.getElementById('view');
  view.innerHTML = '<div class="mesa"><div class="mesa-topo"><a class="voltar" href="#/">← Sair da mesa</a></div><div class="mesa-corpo" id="mesa-corpo"></div></div>';
  mountDominoTable({
    el: document.getElementById('mesa-corpo'),
    valor, premio, estado, fmt, esc,
    aoSair: ()=>{ location.hash = '#/'; },
    aoTerminar: (res)=>{
      const delta = res.ganhou ? premio : 0;
      if(res.ganhou) addSaldo(premio);
      registrarPartida({ mesa: 'Dominó · duplas 2×2 · ' + fmt(valor), resultado: res.ganhou?'ganhou':'perdeu', delta: delta - (valor+taxa), fichas: delta });
    }
  });
}
function montarCacheta(valor, premio, taxa){
  const view = document.getElementById('view');
  view.innerHTML = '<div class="mesa"><div class="mesa-topo"><a class="voltar" href="#/">← Sair da mesa</a></div><div class="mesa-corpo" id="mesa-corpo"></div></div>';
  mountCachetaTable({
    el: document.getElementById('mesa-corpo'),
    valor, premio, estado, fmt, esc,
    aoSair: ()=>{ location.hash = '#/'; },
    aoTerminar: (res)=>{
      const delta = res.ganhou ? premio : 0;
      if(res.ganhou) addSaldo(premio);
      registrarPartida({ mesa: 'Cacheta · 4 lugares · ' + fmt(valor), resultado: res.ganhou?'ganhou':'perdeu', delta: delta - (valor+taxa), fichas: delta });
    }
  });
}

/* ---------- eventos globais ---------- */
document.addEventListener('click', (e)=>{
  const alvo = e.target.closest('[data-filtro],[data-trocar-modo],[data-rolar],[data-jogo],[data-repor],[data-pref],[data-tempo],[data-torneio]');
  if(!alvo) return;
  if(alvo.dataset.filtro){ location.hash = '#/'; paginaAtual(filtroEstado = alvo.dataset.filtro, {}); return; }
  if(alvo.dataset.trocarModo){ const j = alvo.dataset.trocarModo; modosEstado[j] = alvo.dataset.modo; paginaAtual(filtroEstado, modosEstado); return; }
  if(alvo.dataset.rolar){ const t = document.getElementById('trilho-'+alvo.dataset.rolar); if(t) t.scrollBy({left: 340*Number(alvo.dataset.dir), behavior:'smooth'}); return; }
  if(alvo.dataset.jogo && alvo.dataset.valor){ abrirMesa(alvo.dataset.jogo, alvo.dataset.modo||'solo', Number(alvo.dataset.valor)); return; }
  if(alvo.dataset.repor){ if(alvo.dataset.zerar) estado.saldo = 1000; else addSaldo(Number(alvo.dataset.repor)); salvar(); render(); return; }
  if(alvo.dataset.pref){ estado.prefs[alvo.dataset.pref] = !estado.prefs[alvo.dataset.pref]; salvar(); render(); return; }
  if(alvo.dataset.tempo){ estado.prefs.tempo = Number(alvo.dataset.tempo); salvar(); render(); return; }
  if(alvo.dataset.torneio){ iniciarTorneio(alvo.dataset.torneio, Number(alvo.dataset.entrada), Number(alvo.dataset.rodadas), Number(alvo.dataset.premio)); return; }
});

let filtroEstado = 'todos';
let modosEstado = {};

function iniciarTorneio(jogo, entrada, rodadas, premio){
  const taxa = taxaDe(entrada);
  if(estado.saldo < entrada + taxa){ modal('<h2>Fichas insuficientes</h2><p>Repõe fichas na Carteira (é de graça, é treino).</p><div class="botoes"><button class="btn btn-green" data-fechar>Entendi</button></div>'); return; }
  addSaldo(-(entrada+taxa));
  let rodada = 1;
  const jogarRodada = ()=>{
    if(jogo==='cacheta'){
      montarCachetaTorneio(entrada, premio, (ganhou)=>{
        if(ganhou){ addSaldo(premio); registrarPartida({ mesa:'Torneio Cacheta da Casa', resultado:'ganhou', delta: premio-(entrada+taxa) }); }
        else registrarPartida({ mesa:'Torneio Cacheta da Casa', resultado:'perdeu', delta: -(entrada+taxa) });
        location.hash = '#/torneios';
      });
      return;
    }
    montarTruco(jogo, 'solo', entrada, Math.round(premio/rodadas), (res)=>{
      if(res.ganhou && rodada < rodadas){
        rodada++;
        modal(`<h2>Rodada ${rodada-1} vencida</h2><p>Você avançou. Próxima rodada: ${jogo==='mineiro'?'Truco Mineiro':'Truco Paulista'}.</p><div class="botoes"><button class="btn btn-green" id="prox-rodada">Jogar rodada ${rodada}</button></div>`)
          .el.querySelector('#prox-rodada').addEventListener('click', (ev)=>{ ev.target.closest('.veu').remove(); jogarRodada(); });
        return;
      }
      const ganhouTudo = res.ganhou && rodada === rodadas;
      if(ganhouTudo){ addSaldo(premio); registrarPartida({ mesa:'Torneio Relâmpago '+jogo, resultado:'ganhou', delta: premio-(entrada+taxa) }); }
      else registrarPartida({ mesa:'Torneio Relâmpago '+jogo, resultado:'perdeu', delta: -(entrada+taxa) });
      location.hash = '#/torneios';
    }, { torneio:true });
  };
  jogarRodada();
}
function montarCachetaTorneio(valor, premio, cb){
  const view = document.getElementById('view');
  view.innerHTML = '<div class="mesa"><div class="mesa-topo"><a class="voltar" href="#/torneios">← Torneios</a></div><div class="mesa-corpo" id="mesa-corpo"></div></div>';
  mountCachetaTable({ el: document.getElementById('mesa-corpo'), valor, premio, estado, fmt, esc, aoSair: ()=>location.hash='#/torneios', aoTerminar:(r)=>cb(r.ganhou) });
}

function paginaAtual(filtro='todos', modos={}){
  document.getElementById('view').innerHTML = paginaSalao(filtro, modos);
}

/* ---------- rotas ---------- */
rota('/', ()=>paginaAtual(filtroEstado, modosEstado));
rota('/arena', ()=>{ document.getElementById('view').innerHTML = paginaArena(); });
rota('/torneios', ()=>{ document.getElementById('view').innerHTML = paginaTorneios(); });
rota('/ranking', ()=>{ document.getElementById('view').innerHTML = paginaRanking(); });
rota('/regras/truco', ()=>{ document.getElementById('view').innerHTML = paginaRegrasTruco(); });
rota('/regras/cacheta', ()=>{ document.getElementById('view').innerHTML = paginaRegrasCacheta(); });
rota('/carteira', ()=>{ document.getElementById('view').innerHTML = paginaCarteira(); });
rota('/partidas', ()=>{ document.getElementById('view').innerHTML = paginaPartidas(); });
rota('/perfil', ()=>{ document.getElementById('view').innerHTML = paginaPerfil(); ligarPerfil(); });
rota('/preferencias', ()=>{ document.getElementById('view').innerHTML = paginaPreferencias(); });
rota('/termos', ()=>{ document.getElementById('view').innerHTML = paginaTexto('Termos de uso', [
  'A Manilha é um app de treino de truco e cacheta. Todas as mesas usam fichas fictícias, sem valor em dinheiro. Não existe depósito, saque, transferência entre jogadores nem prêmio em espécie.',
  'As fichas não têm valor monetário, não podem ser compradas nem trocadas por dinheiro, e o saldo pode ser reposto a qualquer momento, de graça.',
  'As partidas acontecem contra adversários controlados pelo próprio app. Não há apostas, nem resultado financeiro de qualquer tipo.',
  'O app é destinado a maiores de 18 anos. Se você joga cartas por dinheiro em outro lugar, jogue com responsabilidade.',
  'As regras publicadas nas páginas de Truco e Cacheta são as que valem nas mesas.'
]); });
rota('/privacidade', ()=>{ document.getElementById('view').innerHTML = paginaTexto('Política de Privacidade', [
  'A Manilha não pede cadastro, nome completo, e-mail, CPF ou telefone. Não há login.',
  'O seu nome de mesa, o saldo de fichas, as preferências e o histórico de partidas ficam salvos apenas no armazenamento local do seu navegador. Nada disso é enviado para servidores nossos.',
  'Limpar os dados do navegador apaga esse histórico. Não temos cópia dele.',
  'Não usamos cookies de terceiros para publicidade dentro do app.'
]); });

function ligarPerfil(){
  const b = document.getElementById('salvar-perfil');
  if(!b) return;
  b.addEventListener('click', ()=>{
    const nome = (document.getElementById('campo-nome').value || 'Você').trim().slice(0,18);
    estado.nome = nome || 'Você';
    salvar(); renderSaldo();
    modal('<h2>Perfil salvo</h2><p>Seu nome na mesa agora é <b>'+esc(estado.nome)+'</b>.</p><div class="botoes"><button class="btn btn-green" data-fechar>Fechar</button></div>');
  });
}

function pintarIcones(){
  document.querySelectorAll('[data-ico]').forEach(e=>{ e.innerHTML = icone(e.dataset.ico, e.dataset.tam ? Number(e.dataset.tam) : 17); });
}
function render(){ navegar(); renderSaldo(); pintarIcones(); }
window.addEventListener('hashchange', ()=>{ filtroEstado='todos'; navegar(); renderSaldo(); pintarIcones(); });
renderSaldo();
navegar();
pintarIcones();
