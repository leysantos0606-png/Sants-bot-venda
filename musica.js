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
  ['tributo'], ['tribute'], ['parodia'], ['reaction'],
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
// Cara de set/coletânea de funk: "BLOQUINHO TUDO LIMPO 1.0 [DEZEMBRO
// DE 2K26]" (canal "Mt Atualizações", 1.830 views) ganhou da música
// certa porque o título tinha todas as palavras da busca. Frase de
// set, mês+ano e versão "1.0" são marca de coletânea, não da música.
const FRASES_SET = [['tudo', 'limpo'], ['sem', 'vinheta'], ['versao', 'atualizada']];
const MESES = new Set(['janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']);
function caraDeSet(titTokens) {
  if (FRASES_SET.some((f) => temTag(titTokens, f))) return true;
  const temMes = titTokens.some((t) => MESES.has(t));
  const temAno = titTokens.some((t) => /^(2k\d{2}|20\d{2})$/.test(t));
  return temMes && temAno;
}
// Termos genéricos de set que a pessoa joga na busca ("mt vitorinha
// bloquinho"): a música certa ("Bailão do MT... A Vitorinha Tá") não
// tem "bloquinho" no título, então a busca expandida sem esses termos
// é o que traz ela pra lista de candidatos.
const TERMOS_GENERICOS_BUSCA = new Set(['bloquinho', 'tudo', 'limpo', 'atualizado',
  'atualizada', 'atualizacoes', 'coletanea', 'medley', 'playlist', 'melhores', 'set']);
export function expandirBuscas(busca) {
  const original = String(busca || '').trim();
  if (!original || /^https?:\/\//i.test(original)) return original ? [original] : [];
  const variantes = [original];
  // Título colado do YouTube Music/Topic vem "Música · Artista · feat":
  // buscar só o núcleo (antes do primeiro ·) traz a música certa pra
  // lista; a busca inteira com a lista de artistas volta vazia/errada.
  const nucleo = original.split(/[·•]/)[0].trim();
  if (nucleo && nucleo !== original && tokens(nucleo).length >= 2) variantes.push(nucleo);
  const semGenericos = tokens(original).filter((t) => !TERMOS_GENERICOS_BUSCA.has(t)).join(' ');
  if (semGenericos && semGenericos !== normalizar(original).trim()
    && semGenericos.split(' ').length >= 2 && !variantes.includes(semGenericos)) {
    variantes.push(semGenericos);
  }
  return variantes;
}


// Título do card vem com sufixo de álbum/clipe entre parênteses
// ("Turma do Pagode - Camisa 10 (Ao Vivo) ((O Som das Multidões
// Ao Vivo) [Clipe Oficial])", real 29/12 17:00): exigir "som",
// "multidoes" e "clipe" no candidato do SoundCloud/Audius zerava
// o ranking e a faixa certa que EXISTIA lá era descartada como
// "nenhum resultado com o título certo". O exigido é o núcleo
// antes do primeiro parêntese/colchete; número de versão em
// qualquer lugar continua exigido (3.0 não vira 2.0).
export function nucleoTituloPlay(titulo) {
  const semArtistas = String(titulo || '').split(/[·•]/)[0];
  const corte = semArtistas.search(/[([\]]/);
  const nucleo = corte > 0 ? semArtistas.slice(0, corte).trim() : semArtistas.trim();
  return tokens(nucleo).length >= 2 ? nucleo : semArtistas.trim();
}
function palavrasExigidasPlay(titulo) {
  const nucleo = palavrasDaBusca(nucleoTituloPlay(titulo));
  const numeros = palavrasDaBusca(String(titulo || '').split(/[·•]/)[0])
    .filter((p) => /^\d+$/.test(p) && !nucleo.includes(p));
  return [...nucleo, ...numeros];
}

export function palavrasDaBusca(busca) {
  const todas = tokens(busca);
  // Número solto conta: "3.0" x "2.0" é outra versão da música, e
  // descartar o dígito fazia a versão errada ganhar só por views.
  const sig = todas.filter((p) => (p.length > 1 || /^\d+$/.test(p)) && !PALAVRAS_EXTRA.has(p));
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
 * duração fora de 45s–15min é descartada. Relevância primeiro (pedido do
 * Lucas): título com todas as palavras da busca, canal do artista
 * (canal/Topic contido na busca), artista na frente do título contido
 * na busca e marca oficial sobem a faixa de relevância; cover/versão
 * errada não ganha só por views. Dentro da MESMA faixa de relevância,
 * ganha o de MAIS visualizações ("nosso santo bateu" tem que vir a
 * versão mais vista, não a primeira da busca) — título muito poluído
 * (medley/coletânea com o nome no meio) cai de faixa, pra views de
 * outro conteúdo não roubarem a música pedida. Artista na frente do
 * título ("Matheus & Kauan - ...") e nome do canal não contam como
 * poluição, e "ao vivo" não é barrado: só tem as views divididas
 * por 10 (ver TAGS_AO_VIVO).
 */
export function rankearCandidatos(busca, candidatos) {
  // Título colado com lista de artistas ("Bloquinho Sem Sentimento 3.0
  // · Bibi Perigosa · Helder frank · Samuel castro"): exigir TODOS os
  // nomes no título+canal rejeitava a música certa ("não achei com o
  // título certo" no print de 28/12) porque o vídeo oficial só tem o
  // núcleo no título e o artista principal no canal. O núcleo antes
  // do primeiro · é o exigido; os artistas depois contam como bônus
  // (canal do artista sobe de faixa), não como barreira.
  const palavrasNucleo = palavrasExigidasPlay(busca);
  const palavras = palavrasNucleo.length >= 2 ? palavrasNucleo : palavrasDaBusca(busca);
  const pedidas = new Set(tokens(busca));
  const buscaSet = new Set(palavrasDaBusca(busca));
  const resultado = [];
  for (const c of candidatos) {
    const titTokens = tokens(c.titulo);
    const conjunto = new Set([...titTokens, ...tokens(c.canal)]);
    // Parcial controlado: faltando 1 palavra de busca com 3+ (ex.:
    // "bloquinho" que a pessoa acrescentou e a música certa não tem
    // no título), o candidato entra com penalidade de faixa — exato
    // limpo continua ganhando, mas exato-coletânea poluído não barra
    // mais a versão certa/oficial muito mais vista.
    const faltantes = palavras.filter((p) => !conjunto.has(p));
    // Número nunca é o faltante tolerado: "3.0" sem o "3" é a
    // versão 2.0/outra — no fallback do download ela era o próximo
    // candidato e a Sants mandava a música errada (print 28/12:
    // card certo 3.0, áudio de outra versão).
    if (faltantes.length && !(palavras.length >= 3 && faltantes.length === 1
      && !/^\d+$/.test(faltantes[0]))) continue;
    // Versão numérica tem que estar no TÍTULO (canal com número
    // não prova a versão): busca com número, candidato sem ele fora.
    const numerosBusca = palavras.filter((p) => /^\d+$/.test(p));
    if (numerosBusca.length && !numerosBusca.every((p) => titTokens.includes(p))) continue;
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
    if (aoVivo) pontos -= 1;
    const coletanea = titTokens.some((t) => PALAVRAS_COLETANEA.has(t) && !buscaSet.has(t))
      || caraDeSet(titTokens)
      || (String(c.titulo || '').match(/[|/]/g) || []).length >= 2;
    // Faixa de relevância (nome/artista primeiro, views desempatam):
    // +3 título tem todas as palavras da busca; +4 canal é o do artista
    // (tokens do canal, sem "topic", todos na busca — ex.: busca com o
    // artista e canal oficial/Topic dele; vale mais que repost citando
    // o artista no título) e +1 se é canal Topic; +1 artista na frente do
    // título contido na busca; +1 marca oficial no título. Cover sem
    // tag de outro canal citando o artista no título fica abaixo do
    // oficial mesmo com mais views. Coletânea/título poluído/canal de
    // lives derruba a faixa. Dentro da faixa, manda quem tem mais views
    // (ao vivo com desconto de 10x, pra estúdio parecido ganhar mas o
    // DVD oficial esmagadoramente mais visto não perder pra gravação de
    // outro artista quando o nome bate igual).
    const canalLimpo = [...canalSet].filter((t) => t !== 'topic' && !RUIDO_TITULO.has(t));
    let faixa = 0;
    if (palavras.every((p) => titTokens.includes(p))) faixa += 3;
    if (canalLimpo.length && canalLimpo.every((t) => buscaSet.has(t))) {
      faixa += 4;
      if (/topic$/i.test(String(c.canal || '').trim())) faixa += 2;
    }
    if (prefixoArtista.size && [...prefixoArtista].every((t) => buscaSet.has(t) || RUIDO_TITULO.has(t))) faixa += 1;
    // "OFICIAL" escrito no título é só um selinho (+0,25), não uma
    // faixa inteira: no mesmo canal oficial, "BAILE DO MT 5.0 ...
    // | OFICIAL" (32 mil views) ganhava de "Bailão do MT Pro Max
    // (Ao Vivo)" (794 mil, mesmo canal É O MT) só por essa palavra.
    if (/\b(official|oficial)\b/i.test(normalizar(c.titulo))) faixa += 0.25;
    // Versão lyrics/letra não pedida é versão menor: não rouba do
    // oficial só por views.
    if (titTokens.some((t) => ['lyrics', 'lyric', 'letra'].includes(t) && !pedidas.has(t))) faixa -= 1.5;
    if (faltantes.length) faixa -= 2;
    if (coletanea || extras >= 6 || pontos <= -50) faixa -= 4;
    const views = Number(c.views) || 0;
    // Ao vivo oficial (DVD/show) é a versão verdadeira em muito
    // funk/sertanejo: desconto de 4x, não 10x — estúdio parecido
    // ainda ganha, ao vivo muito mais visto não é punido à toa.
    const viewsEfetivas = aoVivo ? views / 4 : views;
    // Score contínuo, não faixa lexicográfica: relevância vale 2 por
    // ponto e cada 10x de views vale +1. Dentro de artista/título
    // parecido (mesmo canal oficial), 25x de views esmaga selinho
    // de título; canal errado/coletânea/lyrics continuam longe
    // demais pra views roubarem.
    const score = faixa * 2 + Math.log10(viewsEfetivas + 1);
    resultado.push({ ...c, pontos, faixa, score, views, viewsEfetivas, aoVivo });
  }
  return resultado.sort((a, b) => b.score - a.score
    || b.viewsEfetivas - a.viewsEfetivas
    || b.views - a.views
    || b.pontos - a.pontos);
}

/**
 * O título baixado confere com o título do card? Todas as palavras
 * do núcleo (antes do ·) no título+canal e os números da versão no
 * título. É a trava final contra mandar outra versão/música quando
 * o download cai pra fonte reserva (SoundCloud/Audius/outro vídeo).
 */
export function tituloConferePlay(esperado, titulo, canal = '') {
  const palavras = palavrasExigidasPlay(esperado);
  if (!palavras.length) return true;
  const titTokens = tokens(titulo);
  const conjunto = new Set([...titTokens, ...tokens(canal)]);
  if (!palavras.every((p) => conjunto.has(p))) return false;
  return palavras.filter((p) => /^\d+$/.test(p)).every((p) => titTokens.includes(p));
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
