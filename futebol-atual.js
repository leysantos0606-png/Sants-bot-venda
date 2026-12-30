// Fato atual de futebol (qualquer time, seleção ou campeonato): técnico,
// jogo, placar, tabela, transferência e notícia NUNCA saem da memória da IA
// — nome velho já saiu, placar muda, tabela gira. Aqui a pergunta é
// detectada, conferida em notícia real (Google Notícias, sem chave) e
// respondida só com manchete + fonte + data. Sem confirmação, ela diz que
// não sabe. Nunca chuta.
// Jogo/placar/tabela do Flamengo continuam na fonte ao vivo (flamengo.js).

function normalizar(s = '') {
  return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

// Times/seleções conhecidos (apelido -> nome pra busca). Time fora da lista
// também entra: o nome é extraído da frase ("técnico do Real Madrid").
const TIMES = [
  ['flamengo', 'Flamengo'], ['mengao', 'Flamengo'], ['mengo', 'Flamengo'],
  ['corinthians', 'Corinthians'], ['timao', 'Corinthians'],
  ['palmeiras', 'Palmeiras'], ['verdao', 'Palmeiras'],
  ['sao paulo', 'São Paulo'], ['tricolor paulista', 'São Paulo'],
  ['santos', 'Santos'], ['peixe', 'Santos'],
  ['gremio', 'Grêmio'], ['internacional', 'Internacional'],
  ['atletico mineiro', 'Atlético-MG'], ['atletico-mg', 'Atlético-MG'], ['galo', 'Atlético-MG'],
  ['cruzeiro', 'Cruzeiro'], ['botafogo', 'Botafogo'], ['vasco', 'Vasco'],
  ['fluminense', 'Fluminense'], ['bahia', 'Bahia'], ['fortaleza', 'Fortaleza'],
  ['athletico', 'Athletico-PR'], ['atletico paranaense', 'Athletico-PR'],
  ['bragantino', 'Bragantino'], ['ceara', 'Ceará'], ['vitoria', 'Vitória'],
  ['juventude', 'Juventude'], ['mirassol', 'Mirassol'], ['sport', 'Sport'],
  ['coritiba', 'Coritiba'], ['goias', 'Goiás'], ['america mineiro', 'América-MG'],
  ['real madrid', 'Real Madrid'], ['barcelona', 'Barcelona'],
  ['manchester city', 'Manchester City'], ['manchester united', 'Manchester United'],
  ['liverpool', 'Liverpool'], ['arsenal', 'Arsenal'], ['chelsea', 'Chelsea'],
  ['psg', 'PSG'], ['paris saint-germain', 'PSG'], ['bayern', 'Bayern de Munique'],
  ['inter de milao', 'Inter de Milão'], ['milan', 'Milan'], ['juventus', 'Juventus'],
  ['boca juniors', 'Boca Juniors'], ['river plate', 'River Plate'],
  ['selecao brasileira', 'seleção brasileira'], ['selecao do brasil', 'seleção brasileira'],
  ['selecao', 'seleção brasileira'],
];

const COMPETICOES = [
  ['brasileirao', 'Brasileirão'], ['serie a', 'Brasileirão Série A'],
  ['serie b', 'Brasileirão Série B'], ['copa do brasil', 'Copa do Brasil'],
  ['libertadores', 'Libertadores'], ['sul-americana', 'Sul-Americana'],
  ['sul americana', 'Sul-Americana'], ['champions', 'Champions League'],
  ['premier league', 'Premier League'], ['la liga', 'La Liga'],
  ['copa do mundo', 'Copa do Mundo'], ['mundial de clubes', 'Mundial de Clubes'],
  ['campeonato carioca', 'Campeonato Carioca'], ['campeonato paulista', 'Campeonato Paulista'],
  ['paulistao', 'Paulistão'], ['cariocao', 'Cariocão'],
];

// foco -> [regex na frase normalizada, termo de busca, janela de dias]
const FOCOS = [
  ['tecnico', /\b(tecnico|treinador|comandante|quem treina|comando d[oa]|novo tecnico|novo treinador)\b/, 'técnico', 365],
  ['transferencia', /\b(contratou|contratacao|contratacoes|reforco|reforcos|transferencia|transferencias|mercado da bola|janela de transferencias|vendeu|comprou|emprestou|renovou|rescindiu)\b/, 'contratação transferência', 90],
  ['escalacao', /\b(escalacao|time titular|quem entra em campo|desfalques?)\b/, 'escalação', 14],
  ['placar', /\b(placar|resultado|quanto foi|quanto ta|quanto esta|como foi o jogo|ganhou|perdeu|empatou|ao vivo|jogando agora)\b/, 'placar resultado jogo', 14],
  ['tabela', /\b(tabela|classificacao|posicao na tabela|quantos pontos|artilharia|artilheiro)\b/, 'tabela classificação', 60],
  ['proximo', /\b(proximo jogo|quando joga|que dia joga|agenda|vai jogar quando|joga quando)\b/, 'próximo jogo', 60],
  ['noticias', /\b(noticias?|novidades?|ultimas|o que aconteceu|aconteceu com)\b/, 'notícias', 45],
];

// Palavras que tiram a frase do futebol atual (outro assunto ou história).
const FORA = /\b(internet|computador|celular|wifi|wi-fi|suporte tecnico|tecnico de informatica|tabela de precos|preco|precos|rpg|anomalia|classe|moedas|gold|historia|antigamente|primeiro tecnico|ex-tecnico|ex treinador)\b/;

function acharTime(t) {
  if (/\b(seu time|teu time|time dela)\b/.test(t)) return 'Flamengo';
  if (/\btime do haru\b/.test(t)) return 'Corinthians';
  for (const [apelido, nome] of TIMES) {
    if (new RegExp(`\\b${apelido.replace(/-/g, '\\-')}\\b`).test(t)) return nome;
  }
  return null;
}

function acharCompeticao(t) {
  for (const [apelido, nome] of COMPETICOES) {
    if (new RegExp(`\\b${apelido.replace(/-/g, '\\-')}\\b`).test(t)) return nome;
  }
  return null;
}

// Time fora da lista: "qual o técnico do Real Betis?", "placar do jogo do
// Sevilla", "notícias do Napoli" — extrai o nome depois da preposição.
function extrairTimeDesconhecido(textoOriginal) {
  const m = String(textoOriginal).match(
    /\b(?:t[ée]cnico|treinador|placar|resultado|not[íi]cias?|novidades?|contrata[çc][ãa]o|escala[çc][ãa]o|pr[óo]ximo jogo|jogo|tabela|classifica[çc][ãa]o)\s+(?:do|da|de|dos|das)\s+(.+?)(?:\?|!|\.|,|$)/i,
  );
  if (!m) return null;
  const nome = m[1].replace(/\b(sants|hoje|agora|atual|novo|nova)\b/gi, '').trim();
  if (!nome || nome.length < 3 || nome.length > 40) return null;
  if (/^(jogo|time|futebol|brasil)$/i.test(nome)) return null;
  return nome.replace(/\s+/g, ' ');
}

/**
 * Pergunta de fato atual de futebol? Devolve { alvo, foco, consulta, dias }
 * ou null (conversa normal/opinião/história segue pra IA).
 */
export function pedidoFutebolAtual(texto = '') {
  const t = normalizar(texto);
  if (FORA.test(t)) return null;
  // Ano antigo na pergunta = história, não fato atual.
  const ano = t.match(/\b(19\d{2}|20[0-2]\d)\b/);
  if (ano && Number(ano[1]) < new Date().getFullYear()) return null;

  const foco = FOCOS.find(([, re]) => re.test(t));
  if (!foco) return null;
  const [nomeFoco, , termoBusca, dias] = foco;

  const time = acharTime(t);
  const competicao = acharCompeticao(t);
  const alvo = time || competicao || extrairTimeDesconhecido(texto)
    || (/\bfutebol\b/.test(t) ? 'futebol' : null);
  if (!alvo) return null;

  const extra = /selecao/.test(normalizar(alvo)) ? ' futebol' : '';
  return {
    alvo,
    foco: nomeFoco,
    consulta: nomeFoco === 'tecnico' && !extra
      ? `"${alvo}" "novo técnico" when:${dias}d`
      : `"${alvo}" ${termoBusca}${extra} when:${dias}d`,
    dias,
  };
}

function decodificarEntidades(s = '') {
  return String(s)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, '&')
    .replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

/** RSS do Google Notícias -> [{ titulo, fonte, data }] */
export function lerNoticiasRss(xml = '') {
  const itens = [];
  for (const bloco of String(xml).match(/<item>[\s\S]*?<\/item>/g) || []) {
    const tituloBruto = decodificarEntidades(bloco.match(/<title>([\s\S]*?)<\/title>/)?.[1] || '');
    const fonte = decodificarEntidades(bloco.match(/<source[^>]*>([\s\S]*?)<\/source>/)?.[1] || '');
    const data = bloco.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1]?.trim() || null;
    // Título do RSS vem "Manchete - Fonte": separa pra não repetir.
    const titulo = fonte && tituloBruto.endsWith(`- ${fonte}`)
      ? tituloBruto.slice(0, -(fonte.length + 2)).trim() : tituloBruto;
    if (titulo) itens.push({ titulo, fonte: fonte || null, data });
  }
  return itens;
}

const PALAVRAS_FOCO = {
  tecnico: /tecnico|treinador|comandante|comando/,
  transferencia: /contrat|reforc|transfer|mercado|venda|compra|emprest|renov|rescis|acerto|anuncia/,
  escalacao: /escalacao|titular|desfalque|relacionados/,
  placar: /placar|resultado|vence|vitoria|derrota|empate|goleia|perde|ganha|x/,
  tabela: /tabela|classificacao|lider|posicao|pontos|artilharia/,
  proximo: /proximo|joga|jogo|enfrenta|agenda|calendario/,
  noticias: /./,
};

/** Busca e confere: só manchete real, recente e do assunto. Lança se falhar. */
export async function buscarFutebolAtual(pedido, { fetchImpl = fetch, agora = Date.now() } = {}) {
  const url = `https://news.google.com/rss/search?q=${encodeURIComponent(pedido.consulta)}&hl=pt-BR&gl=BR&ceid=BR:pt-419`;
  const res = await fetchImpl(url, {
    signal: AbortSignal.timeout(12000),
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; SantsBot/1.0)' },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const itens = lerNoticiasRss(await res.text());
  const limite = agora - pedido.dias * 24 * 60 * 60 * 1000;
  const alvoNorm = normalizar(pedido.alvo).split(' ')[0];
  const relevantes = itens.filter((i) => {
    const quando = i.data ? new Date(i.data).getTime() : NaN;
    if (!Number.isNaN(quando) && quando < limite) return false;
    const tituloNorm = normalizar(i.titulo);
    if (alvoNorm && alvoNorm !== 'futebol') {
      const alvoCompleto = normalizar(pedido.alvo);
      const bateAlvo = alvoCompleto.includes(' ')
        ? tituloNorm.includes(alvoCompleto) || /selecao (brasileira|do brasil)/.test(tituloNorm) && alvoCompleto.startsWith('selecao')
        : tituloNorm.includes(alvoNorm);
      if (!bateAlvo) return false;
    }
    // Base, feminino (sem terem pedido), outro esporte e ex-técnico não
    // respondem quem comanda o time principal hoje.
    if (/\b(sub-?\d+|base|feminino|feminina|futsal|basquete|atletismo|volei|handebol)\b/.test(tituloNorm)
      && !/femin|sub|base|futsal/.test(normalizar(pedido.alvo))) return false;
    if (/^ex[- ]/.test(tituloNorm) || /\bex-(tecnico|treinador|comandante)\b/.test(tituloNorm)) return false;
    return PALAVRAS_FOCO[pedido.foco]?.test(tituloNorm) ?? true;
  });
  // Manchete que afirma direto ("anuncia X como novo técnico", "X é o novo
  // técnico") vale mais que tangencial/especulação; dentro do mesmo nível,
  // a mais recente primeiro (técnico novo substitui o anterior).
  const pontuar = (i) => {
    const t = normalizar(i.titulo);
    let pontos = 0;
    if (/\b(anuncia|anunciou|oficializa|oficializou|apresenta|apresentou)\b/.test(t)) pontos += 4;
    if (/\be o novo (tecnico|treinador)\b|\bcomo novo (tecnico|treinador)\b|\bnovo (tecnico|treinador) d/.test(t)) pontos += 4;
    if (/\b(assume|assumiu|comandara|vai comandar|segue como|continua como)\b/.test(t)) pontos += 2;
    if (/\b(pode|quer|alvo|sonda|interesse|rumor|especulacao|se aproxima|negocia|plano)\b/.test(t)) pontos -= 5;
    if (/\b(antes de|historia|relembra|passagem pelo)\b/.test(t)) pontos -= 5;
    if (new RegExp(`ex[- ]${normalizar(pedido.alvo).split(' ')[0]}`).test(t)) pontos -= 5;
    return pontos;
  };
  relevantes.sort((a, b) => pontuar(b) - pontuar(a)
    || new Date(b.data || 0) - new Date(a.data || 0));
  const vistos = new Set();
  return relevantes.filter((i) => {
    const chave = normalizar(i.titulo);
    if (vistos.has(chave)) return false;
    vistos.add(chave);
    return true;
  }).slice(0, 3);
}

function formatarData(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const dd = String(d.getUTCDate()).padStart(2, '0');
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `, ${dd}/${mm}/${d.getUTCFullYear()}`;
}

/** Resposta só com o que foi conferido. Sem manchete = não sabe, sem chute. */
export function textoFutebolAtual(pedido, manchetes, papel = 'membro') {
  const vocativo = papel === 'dono' ? ', mestre' : papel === 'subdona' ? ', mãe' : '';
  if (!manchetes?.length) {
    return `Não consegui confirmar isso de ${pedido.alvo} nas notícias agora${vocativo}, então não vou chutar nome nem resultado. Tenta de novo daqui a pouco!`;
  }
  const linhas = manchetes.map((m) => `• "${m.titulo}"${m.fonte ? ` — ${m.fonte}` : ''}${formatarData(m.data)}`);
  return `Conferi agora${vocativo}! ⚽\n${linhas.join('\n')}`;
}
