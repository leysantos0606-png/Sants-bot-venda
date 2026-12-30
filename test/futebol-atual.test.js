import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  pedidoFutebolAtual, buscarFutebolAtual, textoFutebolAtual, lerNoticiasRss,
} from '../futebol-atual.js';
import { montarPromptSants } from '../ia.js';

// Print do Lucas 30/12 20:18: ela chutou "Filipe Luís" como técnico do
// Flamengo. Certo: Joaquín Papa, anunciado 11/12/2026.
const RSS_PAPA = `<?xml version="1.0"?><rss><channel>
<item><title>Joaquín Papa é o novo técnico do Flamengo - Clube de Regatas do Flamengo</title>
<pubDate>Fri, 11 Dec 2026 08:00:00 GMT</pubDate>
<source url="https://flamengo.com.br">Clube de Regatas do Flamengo</source></item>
<item><title>Flamengo anuncia contratações do técnico Joaquín Papa e do coordenador Eduardo Barroca - ge</title>
<pubDate>Fri, 11 Dec 2026 08:00:00 GMT</pubDate>
<source url="https://ge.globo.com">ge</source></item>
<item><title>Filipe Luís foi técnico do Flamengo em outra época - Arquivo</title>
<pubDate>Mon, 01 Jun 2026 08:00:00 GMT</pubDate>
<source url="https://exemplo.com">Arquivo</source></item>
</channel></rss>`;

const fetchRss = (xml) => async () => ({ ok: true, text: async () => xml });

test('frase exata do print: técnico do Flamengo confere, não chuta', async () => {
  const pedido = pedidoFutebolAtual('Qual e novo técnico do flamengo sants');
  assert.equal(pedido.alvo, 'Flamengo');
  assert.equal(pedido.foco, 'tecnico');
  const manchetes = await buscarFutebolAtual(pedido, {
    fetchImpl: fetchRss(RSS_PAPA),
    agora: new Date('2026-12-30T23:18:00Z').getTime(),
  });
  const texto = textoFutebolAtual(pedido, manchetes, 'dono');
  assert.match(texto, /Joaquín Papa é o novo técnico do Flamengo/);
  assert.match(texto, /11\/12\/2026/);
  assert.doesNotMatch(texto, /Filipe Luís assumiu/);
});

test('qualquer time/seleção/campeonato, mesmo fora da lista', () => {
  const casos = [
    ['quem é o técnico do Mengão?', 'Flamengo', 'tecnico'],
    ['qual o treinador do Corinthians hoje?', 'Corinthians', 'tecnico'],
    ['quem treina a seleção brasileira?', 'seleção brasileira', 'tecnico'],
    ['qual o técnico do Real Betis?', 'Real Betis', 'tecnico'],
    ['notícias do Napoli', 'Napoli', 'noticias'],
    ['placar do jogo do Palmeiras', 'Palmeiras', 'placar'],
    ['como foi o jogo do Grêmio?', 'Grêmio', 'placar'],
    ['tabela do Brasileirão', 'Brasileirão', 'tabela'],
    ['quem é o artilheiro da Libertadores?', 'Libertadores', 'tabela'],
    ['o Vasco contratou quem?', 'Vasco', 'transferencia'],
    ['transferências do Real Madrid', 'Real Madrid', 'transferencia'],
    ['escalação do Botafogo hoje', 'Botafogo', 'escalacao'],
    ['quando joga o time do Haru?', 'Corinthians', 'proximo'],
    ['qual o técnico do seu time?', 'Flamengo', 'tecnico'],
    ['novidades do futebol', 'futebol', 'noticias'],
  ];
  for (const [frase, alvo, foco] of casos) {
    const pedido = pedidoFutebolAtual(frase);
    assert.ok(pedido, frase);
    assert.equal(pedido.alvo, alvo, frase);
    assert.equal(pedido.foco, foco, frase);
  }
});

test('opinião, outro assunto e história não viram busca', () => {
  for (const frase of [
    'o Flamengo é o maior',
    'qual seu time?',
    'chama o técnico de internet',
    'tabela de preços da loja',
    'quem foi o técnico do Flamengo em 2019?',
    'boa noite sants',
    'marca todo mundo',
  ]) assert.equal(pedidoFutebolAtual(frase), null, frase);
});

test('sem manchete ou fonte fora: diz que não sabe, sem inventar', async () => {
  const pedido = pedidoFutebolAtual('qual o técnico do Flamengo?');
  const vazio = await buscarFutebolAtual(pedido, { fetchImpl: fetchRss('<rss><channel></channel></rss>') });
  assert.deepEqual(vazio, []);
  assert.match(textoFutebolAtual(pedido, vazio, 'dono'), /não vou chutar/);
  await assert.rejects(() => buscarFutebolAtual(pedido, {
    fetchImpl: async () => ({ ok: false, status: 500, text: async () => '' }),
  }));
});

test('RSS: manchete, fonte e data separados', () => {
  const itens = lerNoticiasRss(RSS_PAPA);
  assert.equal(itens[0].titulo, 'Joaquín Papa é o novo técnico do Flamengo');
  assert.equal(itens[0].fonte, 'Clube de Regatas do Flamengo');
});

test('prompt proíbe chutar fato atual e index confere antes da IA', () => {
  const prompt = montarPromptSants({ papel: 'dono' });
  assert.match(prompt, /FATO ATUAL DE FUTEBOL/);
  assert.match(prompt, /NUNCA chuta/);
  const index = fs.readFileSync(new URL('../index.js', import.meta.url), 'utf8');
  assert.match(index, /pedidoFutebolAtual\(textoUsuario\)/);
  assert.ok(index.indexOf('pedidoFutebolAtual(textoUsuario)') < index.indexOf('if (!iaConfigurada())'));
});
