# Manilha

Truco Paulista, Truco Mineiro, Cacheta e Dominó no navegador, com fichas de treino.
Sem dinheiro real, sem depósito, sem saque. Sem cadastro.

App estático: HTML + CSS + JavaScript puro (módulos ES), sem build e sem dependências.

## Jogos

- **Truco Paulista** e **Truco Mineiro** completos: 40 cartas, manilha pela vira (Paulista) ou manilhas fixas (Mineiro), truco/retruco/vale quatro, mão de onze/dez, 11×11 (10×10), carta coberta, empates de vaza, partida até 12 pontos. 1×1 e duplas 2×2.
- **Cacheta**: 4 lugares, dois baralhos, curinga pela vira, sequências e trincas, batida de nove e de dez, monte/lixo.
- **Dominó**: duplas 2×2, 28 peças, sete na mão, maior carreta abre, mesa trancada, partida até 6 pontos.

## Telas

Salão com escada de entradas por jogo (F$ 0,25 a F$ 2.000) e modo SOLO/ARENA, Arena, Torneios, Ranking, Carteira de fichas, Partidas, Perfil, Preferências, Regras do Truco e Regras da Cacheta.

## Rodar local

```bash
python3 -m http.server 8080
# abra http://localhost:8080
```

## Testes das regras

```bash
node truco.test.mjs
node cacheta.test.mjs
node domino.test.mjs
```

Cobrem força das cartas e manilhas, escada do truco, mão de onze/dez, empates de vaza, validação dos jogos da cacheta, curinga, encaixe e trancamento no dominó, além de partidas completas simuladas.

## Estrutura

```
index.html          shell da aplicação
styles.css          design system
app.js              salão, páginas, carteira, roteamento
truco.js            motor de regras do truco
cacheta.js          motor de regras da cacheta
domino.js           motor de regras do dominó
bots.js             adversários
table-truco.js      mesa de truco
table-cacheta.js    mesa de cacheta
table-domino.js     mesa de dominó
icons.js            ícones SVG
*.test.mjs          testes das regras
```

## Aviso

Projeto de treino. Todas as mesas usam fichas fictícias, sem valor monetário. Nenhuma aposta, nenhum prêmio em espécie.
