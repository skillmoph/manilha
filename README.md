# Manilha

Truco Paulista, Truco Mineiro e Cacheta para jogar no navegador, com fichas de treino.
Sem dinheiro real, sem depósito, sem saque.

App estático (HTML + CSS + JavaScript puro, módulos ES, sem build). Basta servir a pasta.

## O que tem

- **Salão** com a escada de entradas por jogo (Truco Paulista, Truco Mineiro, Cacheta, Dominó), filtros por jogo e modo SOLO/ARENA.
- **Truco Paulista** e **Truco Mineiro**, completos, contra bots: 40 cartas, manilha pela vira (Paulista) ou fixas (Mineiro), truco/retruco/vale quatro, mão de onze/dez, 11×11 (10×10), carta coberta, empates de vaza, partida até 12.
- **Duplas 2×2** na Arena, com parceiro à frente.
- **Cacheta**: 2 a 6 jogadores, dois baralhos, curinga pela vira, sequências e trincas, batida de nove e de dez, monte/lixo, embaralhar o lixo.
- **Carteira** de fichas fictícias, histórico de partidas, perfil, preferências (som, carta coberta, tempo por jogada).
- **Regras** de Truco e Cacheta em página própria, **Ranking** e **Torneios** (relâmpago de 3 rodadas).

## Rodar local

```bash
python3 -m http.server 8080
# abra http://localhost:8080
```

## Testes das regras

```bash
node tests/truco.test.mjs
node tests/cacheta.test.mjs
```

Os testes cobrem força das cartas, manilhas, ladder do truco, mão de onze/dez, empates de vaza, validação de jogos da cacheta, curinga, e partidas completas simuladas.

## Estrutura

```
index.html
assets/styles.css
src/app.js            salão, páginas, carteira, roteamento
src/truco.js          motor de regras do truco
src/cacheta.js        motor de regras da cacheta
src/bots.js           adversários
src/table-truco.js    mesa de truco (interface)
src/table-cacheta.js  mesa de cacheta (interface)
src/icons.js          ícones SVG
tests/                testes das regras
```

## Aviso

Projeto de treino. Todas as mesas usam fichas fictícias, sem valor monetário. Nenhuma aposta, nenhum prêmio em espécie.
