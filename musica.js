/**
 * Lógica do !play: interpretar pedido em linguagem natural e escolher
 * o resultado certo da busca (sem pegar música parecida errada).
 */

export function normalizar(s) {
  return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

function tokens(s) {
  return normalizar(s).split(/[^a-z0-9]+/).filter(Boolean);
}

// Palavras que o próprio bot acrescenta à busca (não contam na conferência).
const PALAVRAS_EXTRA = new Set(['audio', 'oficial', 'official', 'musica']);
// Palavras comuns em títulos que não indicam outra música (artigos e
// preposições inclusos: "O Nosso Santo Bateu – Na Praia" não é título
// poluído por causa do "o"/"na").
const RUIDO_TITULO = new Set([
  'official', 'oficial', 'audio', 'video', 'videoclipe', 'clipe', 'lyrics', 'lyric', 'letra',
  'hd', '4k', 'feat', 'ft', 'topic', 'music', 'musica', 'com', 'with', 'prod', 'version', 'visualizer',
  'o', 'a', 'os', 'as', 'um', 'uma', 'e', 'de', 'da', 'do', 'das', 'dos',
  'na', 'no', 'nas', 'nos', 'em', 'ao', 'aos', 'por', 'pra', 'para',
]);
// Versões alteradas: só aceitas se a pessoa pediu na busca.
const TAGS_INDESEJADAS = [
  ['sub','espanol'],['sub','español'],['espanol'],['español'],['react'],['reagindo'],['analise'],['análise'],['sped', 'up'], ['speed', 'up'], ['slowed'], ['nightcore'], ['remix'], ['edit'], ['edited'],
  ['cover'], ['karaoke'], ['reverb'], ['8d'], ['mashup'], ['instrumental'],
];
// "Ao vivo"/"live" NÃO é barreira: no sertanejo/pagode a versão oficial
// mais vista costuma ser a do DVD ao vivo (ex.: "Matheus & Kauan - O
// Nosso Santo Bateu – Na Praia Ao Vivo", 333 milhões — barrar o ao vivo
// fazia uma gravação de outro artista com 246 mil ganhar). Em vez de
// barrar, as views do ao vivo valem 1/10 no ranking: estúdio ganha de
// ao vivo parecido, mas o ao vivo esmagadoramente mais visto (a versão
// "verdadeira" que todo mundo conhece) ganha pelas views.
const TAGS_AO_VIVO = [['ao', 'vivo'], ['live']];
// Título de coletânea/medley: mesmo contendo o nome, não é só aquela
// música — fica na faixa de baixo e views de outro conteúdo não roubam.
const PALAVRAS_COLETANEA = new Set(['coletanea', 'medley', 'playlist', 'melhores']);

export function palavrasDaBusca(busca) {
  const todas = tokens(busca);
  const sig = todas.filter((p) => p.length > 1 && !PALAVRAS_EXTRA.has(p));
  return sig.length ? sig : todas;
}

function temTag(titTokens, tag) {
  for (let i = 0; i + tag.length <= titTokens.length; i++) {
    if (tag.every((t, j) => titTokens[i + j] === t)) return true;
  }
  return false;
}

/**
 * Escolhe e ordena candidatos. Cada candidato: { titulo, url, duracao?, canal?, views? }.
 * Regras: todas as palavras da busca precisam aparecer (título + canal) como
 * palavras inteiras; versões alteradas (remix, sped up, cover...) só se pedidas;
 * duração fora de 45s–15min é descartada. Entre os que batem com o nome,
 * ganha o de MAIS visualizações (pedido do Lucas: "nosso santo bateu" tem
 * que vir a versão mais vista, não a primeira da busca) — título muito
 * poluído (medley/coletânea com o nome no meio) fica numa faixa abaixo,
 * pra views de outro conteúdo não roubarem a música pedida. Artista na
 * frente do título ("Matheus & Kauan - ...") e nome do canal não contam
 * como poluição, e "ao vivo" não é barrado: só tem as views divididas
 * por 10 (ver TAGS_AO_VIVO).
 */
export function rankearCandidatos(busca, candidatos) {
  const palavras = palavrasDaBusca(busca);
  const pedidas = new Set(tokens(busca));
  const buscaSet = new Set(palavras);
  const resultado = [];
  for (const c of candidatos) {
    const titTokens = tokens(c.titulo);
    const conjunto = new Set([...titTokens, ...tokens(c.canal)]);
    if (!palavras.every((p) => conjunto.has(p))) continue;
    const alterada = TAGS_INDESEJADAS.some(
      (tag) => temTag(titTokens, tag) && !tag.every((t) => pedidas.has(t)),
    );
    if (alterada) continue;
    const dur = Number(c.duracao);
    if (Number.isFinite(dur) && dur > 0 && (dur < 45 || dur > 15 * 60)) continue;
    const aoVivo = TAGS_AO_VIVO.some(
      (tag) => temTag(titTokens, tag) && !tag.every((t) => pedidas.has(t)),
    );
    // Poluição de verdade é palavra de OUTRA música no título. Não conta:
    // artigo/preposição (RUIDO_TITULO), nome do canal, o artista antes do
    // primeiro traço ("Matheus & Kauan - O Nosso Santo Bateu – Na Praia
    // Ao Vivo" só sobra "praia") e o próprio "ao vivo"/"live".
    const canalSet = new Set(tokens(c.canal));
    const partesTitulo = String(c.titulo || '').split(/\s+[-–—]\s+/);
    const prefixoArtista = partesTitulo.length > 1 ? new Set(tokens(partesTitulo[0])) : new Set();
    const extras = titTokens.filter((t) => !buscaSet.has(t) && !RUIDO_TITULO.has(t)
      && !canalSet.has(t) && !prefixoArtista.has(t) && t !== 'vivo' && t !== 'live').length;
    let pontos = -extras;
    if (/topic$/i.test(String(c.canal || '').trim())) pontos += 2;
    if (palavras.some((p)=>tokens(c.canal).includes(p))) pontos += 5;
    if (/lives|react/i.test(String(c.canal||''))) pontos -= 100;
    if (/official audio|audio oficial/i.test(c.titulo)) pontos += 1;
    if (aoVivo) pontos -= 2;
    const coletanea = titTokens.some((t) => PALAVRAS_COLETANEA.has(t) && !buscaSet.has(t))
      || (String(c.titulo || '').match(/[|/]/g) || []).length >= 2;
    // Faixa de confiança: título limpo (poucas palavras fora da busca)
    // = faixa 1; coletânea/medley, título poluído ou canal de lives =
    // faixa 0. Dentro da faixa, manda quem tem mais views (ao vivo com
    // desconto de 10x, pra estúdio parecido ganhar mas o DVD oficial
    // esmagadoramente mais visto não perder pra gravação de outro artista).
    const faixa = (extras <= 4 && !coletanea && pontos > -50) ? 1 : 0;
    const views = Number(c.views) || 0;
    const viewsEfetivas = aoVivo ? views / 10 : views;
    resultado.push({ ...c, pontos, faixa, views, viewsEfetivas, aoVivo });
  }
  return resultado.sort((a, b) => b.faixa - a.faixa
    || b.viewsEfetivas - a.viewsEfetivas
    || b.views - a.views
    || b.pontos - a.pontos);
}

/**
 * Pedido de música conversando, sem falar "play":
 * "sants manda uma música do mc poze do rodo tô voando alto",
 * "toca ...", "quero ouvir ...". Devolve a busca ou null.
 * Artigos e "do/da/de" só são removidos junto da palavra "música/som/canção",
 * para não comer parte do nome ("toca A Thousand Years", "toca Do I Wanna Know").
 */
export function pedidoMusicaNatural(texto, prefixo = '!') {
  const original = String(texto || '').trim();
  if (!original || original.startsWith(prefixo)) return null;
  const semAcento = original.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const ini = '^(?:ei\\s+|oi\\s+|ola\\s+)?(?:sants\\s*,?\\s*)?(?:por favor\\s+)?';
  const rotulo = '(?:(?:uma\\s+|um\\s+|a\\s+|o\\s+)?(?:musica|som|cancao)\\s+(?:(?:do|da|de)\\s+)?)?';
  const padroes = [
    new RegExp(`${ini}(?:me\\s+)?(?:manda|mande|envia|envie|coloca|coloque|poe|bota)\\s+(?:uma\\s+|um\\s+|a\\s+|o\\s+)?(?:musica|som|cancao)\\s+(?:(?:do|da|de)\\s+)?(.+)$`, 'i'),
    new RegExp(`${ini}(?:toca|toque)\\s+${rotulo}(.+)$`, 'i'),
    new RegExp(`${ini}(?:eu\\s+)?quero\\s+(?:ouvir|escutar)\\s+${rotulo}(.+)$`, 'i'),
  ];
  for (const padrao of padroes) {
    const achou = semAcento.match(padrao);
    if (!achou) continue;
    let busca = achou[1].trim().replace(/[.!?]+$/, '');
    // Mantém os acentos do texto original (NFC: mesmo comprimento).
    if (semAcento.length === original.length) {
      busca = original.slice(original.length - achou[1].length).trim().replace(/[.!?]+$/, '');
    }
    if (busca.length >= 2) return busca;
  }
  return null;
}
