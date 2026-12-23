import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { dadosFlamengo, textoFlamengo, pedidoFlamengoNatural, limparCacheFlamengo } from '../flamengo.js';
import { montarPromptSants } from '../ia.js';

const ev = (id, casa, fora, sc, sf, date, state, clock) => ({
  id, date,
  status: { type: { state, shortDetail: state === 'post' ? 'FT' : '' }, displayClock: clock || '' },
  competitions: [{ venue: { fullName: 'Maracanã' }, competitors: [
    { homeAway: 'home', score: String(sc), team: { displayName: casa } },
    { homeAway: 'away', score: String(sf), team: { displayName: fora } },
  ] }],
});

function fetchMock(rotas) {
  return async (url) => {
    const u = String(url);
    for (const [trecho, corpo] of Object.entries(rotas)) {
      if (u.includes(trecho)) return { ok: true, json: async () => corpo };
    }
    return { ok: false, status: 404, json: async () => ({}) };
  };
}

const rotasEspn = {
  '/teams/': { events: [
    ev('1', 'Flamengo', 'Palmeiras', 2, 1, '2026-12-20T22:00Z', 'post'),
    ev('2', 'Corinthians', 'Flamengo', 0, 0, '2026-12-27T21:00Z', 'pre'),
  ] },
  '/teams': { sports: [{ leagues: [{ teams: [{ team: { id: '819', displayName: 'Flamengo' } }] }] }] },
  '/scoreboard': { events: [ev('3', 'Flamengo', 'Botafogo', 1, 0, '2026-12-23T23:00Z', 'in', "67'")] },
  '/standings': { children: [{ standings: { entries: [
    { team: { displayName: 'Palmeiras' }, stats: [{ name: 'points', value: 70 }] },
    { team: { displayName: 'Flamengo' }, stats: [
      { name: 'points', value: 68 }, { name: 'gamesPlayed', value: 36 },
      { name: 'wins', value: 20 }, { name: 'ties', value: 8 }, { name: 'losses', value: 8 },
    ] },
  ] } }] },
};

test('identidade: Sants flamenguista, Haru corintiano, rivalidade leve', () => {
  const prompt = montarPromptSants({ papel: 'membro' });
  assert.match(prompt, /Seu time favorito é o Flamengo/);
  assert.match(prompt, /time do seu irmão Haru é o Corinthians/);
  assert.match(prompt, /nunca invente resultado/);
});

test('dados ESPN: ao vivo, próximo, último e tabela', async () => {
  limparCacheFlamengo();
  const dados = await dadosFlamengo({ fetchImpl: fetchMock(rotasEspn) });
  assert.equal(dados.aoVivo.fora, 'Botafogo');
  assert.equal(dados.aoVivo.relogio, "67'");
  assert.equal(dados.proximo.casa, 'Corinthians');
  assert.equal(dados.ultimo.placarCasa, 2);
  assert.equal(dados.posicao.lugar, 2);
  const texto = textoFlamengo(dados);
  assert.match(texto, /AO VIVO/);
  assert.match(texto, /Flamengo 2 x 1 Palmeiras/);
  assert.match(texto, /2º lugar\*, 68 pontos/);
  assert.match(textoFlamengo(dados, 'proximo'), /Jogando agora/);
});

test('cache curto: segunda chamada não busca de novo', async () => {
  limparCacheFlamengo();
  let chamadas = 0;
  const base = fetchMock(rotasEspn);
  const fetchImpl = async (u) => { chamadas++; return base(u); };
  await dadosFlamengo({ fetchImpl, agora: 1000 });
  const depois = chamadas;
  await dadosFlamengo({ fetchImpl, agora: 2000 });
  assert.equal(chamadas, depois);
});

test('ESPN fora: reserva TheSportsDB traz próximo/último', async () => {
  limparCacheFlamengo();
  const fetchImpl = fetchMock({
    'searchteams': { teams: [{ idTeam: '134287', strTeam: 'Flamengo', strSport: 'Soccer' }] },
    'eventsnext': { events: [{ strHomeTeam: 'Flamengo', strAwayTeam: 'Santos', strLeague: 'Copa do Brasil', strTimestamp: '2026-12-28 23:00:00', strVenue: 'Maracanã' }] },
    'eventslast': { results: [{ strHomeTeam: 'Grêmio', strAwayTeam: 'Flamengo', intHomeScore: 0, intAwayScore: 3, strLeague: 'Brasileirão', strTimestamp: '2026-12-21 22:00:00' }] },
  });
  const dados = await dadosFlamengo({ fetchImpl });
  assert.equal(dados.fonte, 'TheSportsDB');
  assert.match(textoFlamengo(dados, 'proximo'), /Flamengo x Santos/);
  assert.match(textoFlamengo(dados, 'ultimo'), /Grêmio 0 x 3 Flamengo/);
});

test('tudo fora: erro honesto, sem inventar', async () => {
  limparCacheFlamengo();
  await assert.rejects(() => dadosFlamengo({ fetchImpl: async () => ({ ok: false, status: 500, json: async () => ({}) }) }));
});

test('conversa natural reconhece pedido e ignora citação solta', () => {
  assert.equal(pedidoFlamengoNatural('Sants, quando joga o Flamengo?'), 'proximo');
  assert.equal(pedidoFlamengoNatural('como foi o jogo do Mengão?'), 'ultimo');
  assert.equal(pedidoFlamengoNatural('quanto tá o jogo do Flamengo?'), 'ultimo');
  assert.equal(pedidoFlamengoNatural('qual a posição do Flamengo na tabela?'), 'geral');
  assert.equal(pedidoFlamengoNatural('quando é o jogo do seu time?'), 'proximo');
  assert.equal(pedidoFlamengoNatural('o Flamengo é o maior'), null);
  assert.equal(pedidoFlamengoNatural('quando joga o Corinthians?'), null);
});

test('comandos ligados no index e menu', () => {
  const index = fs.readFileSync(new URL('../index.js', import.meta.url), 'utf8');
  assert.match(index, /'flamengo','mengao','proximojogoflamengo','ultimojogoflamengo'/);
  assert.match(index, /pedidoFlamengoNatural\(textoUsuario\)/);
  const menus = fs.readFileSync(new URL('../menus.js', import.meta.url), 'utf8');
  assert.match(menus, /#flamengo/);
});
