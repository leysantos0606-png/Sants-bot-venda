import test from 'node:test';
import assert from 'node:assert/strict';
import { rankearCandidatos, expandirBuscas } from '../musica.js';
import fs from 'node:fs';

const cand = (titulo, canal, views, duracao = 200) => ({
  titulo, canal, views, duracao, url: `https://youtube.com/watch?v=${titulo.length}${views}`,
});

test('mesma relevância: ganha a de mais views', () => {
  const r = rankearCandidatos('nosso santo bateu', [
    cand('Nosso Santo Bateu', 'Outro Artista', 246_000),
    cand('Matheus & Kauan - O Nosso Santo Bateu – Na Praia Ao Vivo', 'Matheus & Kauan', 333_000_000),
  ]);
  assert.match(r[0].titulo, /Matheus/);
});

test('cover/versão errada não ganha só por views', () => {
  const r = rankearCandidatos('matheus kauan nosso santo bateu', [
    cand('Nosso Santo Bateu - Matheus e Kauan', 'Fulano Cantando', 900_000_000),
    cand('Matheus & Kauan - Nosso Santo Bateu (Official Audio)', 'Matheus & Kauan', 50_000_000),
    cand('Nosso Santo Bateu (Cover) - Matheus e Kauan', 'Cover Brasil', 999_000_000),
    cand('Nosso Santo Bateu Remix Matheus Kauan', 'DJ Remix', 999_000_000),
  ]);
  assert.equal(r[0].canal, 'Matheus & Kauan');
  assert.ok(!r.some((c) => /cover|remix/i.test(c.titulo)));
});

test('oficial ganha de lyrics mesmo com menos views; entre oficiais, views', () => {
  const r = rankearCandidatos('imagine dragons believer', [
    cand('Imagine Dragons - Believer (Lyrics)', 'Lyrics Channel', 800_000_000),
    cand('Imagine Dragons - Believer (Official Audio)', 'ImagineDragons', 100_000_000),
    cand('Imagine Dragons - Believer (Official Music Video)', 'ImagineDragons', 2_000_000_000),
  ]);
  assert.match(r[0].titulo, /Official Music Video/);
  assert.match(r[1].titulo, /Official Audio/);
});

test('canal Topic do artista ganha de repost com mais views', () => {
  const r = rankearCandidatos('mc poze do rodo to voando alto', [
    cand('MC Poze do Rodo - Tô Voando Alto', 'Repost Funk', 500_000_000),
    cand('Tô Voando Alto', 'MC Poze do Rodo - Topic', 10_000_000),
  ]);
  assert.match(r[0].canal, /Topic/);
});

test('coletânea com o nome não rouba pelas views', () => {
  const r = rankearCandidatos('believer imagine dragons', [
    cand('Imagine Dragons Believer melhores coletanea playlist', 'Coletâneas', 900_000_000, 800),
    cand('Imagine Dragons - Believer', 'ImagineDragons', 1_000_000),
  ]);
  assert.equal(r[0].canal, 'ImagineDragons');
});

test('pediu remix/ao vivo: versão pedida entra', () => {
  const r = rankearCandidatos('believer remix', [
    cand('Believer', 'ImagineDragons', 10_000_000),
    cand('Believer (Remix)', 'DJ X', 1_000_000),
  ]);
  assert.equal(r.length, 1);
  assert.match(r[0].titulo, /Remix/);
});

test('caso MT/Vitorinha: Bailão ao vivo ganha da coletânea bloquinho', () => {
  const candidatos = [
    cand('VITORINHA - BLOQUINHO TUDO LIMPO 1.0 [ DEZEMBRO DE 2K26 ]', 'Mt Atualizações', 1_830, 311),
    cand('Bailão do MT Pro Max (Ao Vivo) É O MT, A Vitorinha Tá', 'É O MT', 5_000_000, 240),
  ];
  for (const busca of ['mt vitorinha bloquinho', 'é o mt a vitorinha tá', 'mt vitorinha']) {
    const r = rankearCandidatos(busca, candidatos);
    assert.match(r[0].titulo, /Bailão/, busca);
  }
});

test('expandirBuscas tira termo genérico de set e mantém original', () => {
  assert.deepEqual(expandirBuscas('mt vitorinha bloquinho'),
    ['mt vitorinha bloquinho', 'mt vitorinha']);
  assert.deepEqual(expandirBuscas('imagine dragons believer'),
    ['imagine dragons believer']);
  assert.deepEqual(expandirBuscas('https://youtube.com/watch?v=abc123'),
    ['https://youtube.com/watch?v=abc123']);
});

test('clique do card baixa url direta, fallback só se link falhar', () => {
  const index = fs.readFileSync(new URL('../index.js', import.meta.url), 'utf8');
  assert.match(index, /url: infoPlay\?\.url \|\| null/);
  assert.match(index, /__formato:\$\{formatoB\} \$\{pendenteB\.url \|\| pendenteB\.busca\}/);
  assert.match(index, /\['link', busca\]/);
  assert.match(index, /Achei a música, mas o download falhou/);
});
