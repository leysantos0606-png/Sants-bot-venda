import test from 'node:test';
import assert from 'node:assert/strict';
import { rankearCandidatos, expandirBuscas, tituloConferePlay } from '../musica.js';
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

test('fixture print: Bailão 794 mil ganha do Baile 32 mil no mesmo canal oficial', () => {
  const candidatos = [
    cand('BAILE DO MT 5.0 - É O MT E A VITORINHA | OFICIAL', 'É O MT', 32_153, 153),
    cand('Bailão do MT Pro Max (Ao Vivo) - É O MT, A Vitorinha Tá, Coruja Gravações', 'É O MT', 794_000, 407),
    cand('VITORINHA - BLOQUINHO TUDO LIMPO 1.0 [ DEZEMBRO DE 2K26 ]', 'Mt Atualizações', 1_830, 311),
  ];
  for (const busca of ['bloquinho mt vitorinha', 'mt vitorinha bloquinho', 'mt vitorinha']) {
    const r = rankearCandidatos(busca, candidatos);
    assert.match(r[0].titulo, /Bailão do MT Pro Max/, busca);
    assert.equal(r[0].views, 794_000, busca);
  }
  // Pediu o Baile pelo nome exato: ele continua ganhando.
  const exato = rankearCandidatos('baile do mt 5.0 vitorinha', candidatos);
  assert.match(exato[0].titulo, /BAILE DO MT 5\.0/);
});

test('fixture print 28/12: título com lista de artistas (·) acha a música certa', () => {
  const busca = 'Bloquinho Sem Sentimento 3.0 · Bibi Perigosa · Helder frank · Samuel castro';
  const candidatos = [
    cand('Bloquinho Sem Sentimento 3.0', 'Bibi Perigosa - Topic', 50_000, 150),
    cand('Bloquinho Sem Sentimento 2.0', 'Bibi Perigosa - Topic', 900_000, 150),
    cand('Sem Sentimento', 'Outro Artista', 5_000_000, 180),
  ];
  const r = rankearCandidatos(busca, candidatos);
  assert.ok(r.length >= 1, 'não pode rejeitar a música certa');
  assert.match(r[0].titulo, /3\.0/);
  assert.match(r[0].canal, /Bibi Perigosa/);
  // 2.0 nem entra: era o próximo candidato do fallback e ela
  // mandava a versão errada com o card certo (print 28/12 19:35).
  assert.ok(!r.some((c) => /2\.0/.test(c.titulo)), 'versão 2.0 fora da lista');
  // Busca expandida inclui o núcleo sem a lista de artistas.
  assert.ok(expandirBuscas(busca).includes('Bloquinho Sem Sentimento 3.0'));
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

test('download falhou: escada de formatos/clientes e próximo candidato', () => {
  const index = fs.readFileSync(new URL('../index.js', import.meta.url), 'utf8');
  assert.match(index, /tentativasDownloadPlay\(\{ tipo: formatoPlay, soundcloud: ehSoundCloud, config: cfgYtPlay \}\)/);
  assert.match(index, /erroPermanenteDownloadPlay\(detalheYt\)/);
  assert.match(index, /urlsTentadasPlay\.has\(c\.url\)/);
  assert.match(index, /slice\(0, 5\)/);
  assert.match(index, /buscaOriginalPlay/);
  assert.match(index, /Último erro play:/);
  assert.match(index, /registrarErroPlay\(detalheYt, tentativaYt\.rotulo\)/);
});

test('versão numérica é identidade: 3.0 não aceita 2.0 nem sem versão', () => {
  const candidatos = [
    cand('Bloquinho Sem Sentimento 2.0', 'Bibi Perigosa OFICIAL', 9_000_000, 322),
    cand('Bloquinho Sem Sentimento', 'Bibi Perigosa OFICIAL', 9_000_000, 322),
    cand('Bloquinho Sem Sentimento 3', 'Bibi Perigosa OFICIAL', 9_000_000, 322),
  ];
  assert.equal(rankearCandidatos('Bloquinho Sem Sentimento 3.0', candidatos).length, 0);
  assert.equal(tituloConferePlay('Bloquinho Sem Sentimento 3.0', 'Bloquinho Sem Sentimento 3.0', 'Bibi Perigosa OFICIAL'), true);
  assert.equal(tituloConferePlay('Bloquinho Sem Sentimento 3.0', 'Bloquinho Sem Sentimento 2.0', 'Bibi Perigosa OFICIAL'), false);
  assert.equal(tituloConferePlay('Bloquinho Sem Sentimento 3.0', 'Sem Sentimento', 'Outro'), false);
});

test('trava final/cache conferido estão no index', () => {
  const index = fs.readFileSync(new URL('../index.js', import.meta.url), 'utf8');
  assert.match(index, /tituloConferePlay\(pendentePlay\.titulo, infoMusica\.title/);
  assert.match(index, /download veio de outra música/);
  assert.match(index, /meta\?\.conferido === true/);
  assert.match(index, /conferido: confereRegistro/);
  // Fallback sem stopwords mantém dígito da versão.
  assert.match(index, /p\.length > 1 \|\| \/\^\\d\+\$\/\.test\(p\)/);
});

test('card com sufixo de álbum/clipe não barra a faixa certa no SoundCloud (real 29/12 Camisa 10)', () => {
  const card = 'Turma do Pagode - Camisa 10 (Ao Vivo) ((O Som das Multidões Ao Vivo) [Clipe Oficial])';
  const candidatos = [
    cand('Thiago Soares - A Maior Feijoada do Mundo (Bloco 1) - Ao Vivo', 'Thiago Soares', 0, 3007),
    cand('Camisa 10 (Ao Vivo)', 'Turma do Pagode', 0, 197),
    cand('Turma do Pagode - Camisa 10 (Ao Vivo)', 'repost', 0, 199),
    cand('Turma do Pagode - Camisa 10 speed up', 'x', 0, 149),
  ];
  const r = rankearCandidatos(card, candidatos);
  assert.ok(r.length >= 2, 'faixa certa do SoundCloud entra no ranking');
  assert.ok(r.every((c) => /camisa 10/i.test(c.titulo) && !/speed/i.test(c.titulo)));
  assert.equal(tituloConferePlay(card, 'Turma do Pagode - Camisa 10 (Ao Vivo)', 'repost'), true);
  assert.equal(tituloConferePlay(card, 'Thiago Soares - A Maior Feijoada do Mundo', 'Thiago Soares'), false);
  // Número de versão dentro de parênteses continua exigido.
  assert.equal(tituloConferePlay('Bloquinho Sem Sentimento (3.0)', 'Bloquinho Sem Sentimento 2.0', 'x'), false);
});
