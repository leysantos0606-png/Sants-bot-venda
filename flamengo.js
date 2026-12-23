// Dados ao vivo do Flamengo (time da Sants) — fonte pública sem chave paga.
// Primária: ESPN (site.api.espn.com, liga bra.1): tabela, agenda, placar ao vivo.
// Reserva: TheSportsDB (chave pública gratuita 123, já usada no !futebol):
// próximo/último jogo em qualquer competição. Cache curto; falha honesta,
// nunca inventa placar, data ou posição.

const ESPN = 'https://site.api.espn.com/apis/site/v2/sports/soccer/bra.1';
const ESPN_STANDINGS = 'https://site.api.espn.com/apis/v2/sports/soccer/bra.1/standings';
const TSDB = 'https://www.thesportsdb.com/api/v1/json/123';

let cache = { em: 0, dados: null };
const CACHE_MS = 60 * 1000; // 1 min: placar ao vivo não fica velho

export function limparCacheFlamengo() { cache = { em: 0, dados: null }; }

async function buscarJson(fetchImpl, url) {
  const res = await fetchImpl(url, { signal: AbortSignal.timeout(12000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

function normalizar(s = '') {
  return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function ehFlamengo(nome = '') {
  const n = normalizar(nome);
  return n.includes('flamengo');
}

// Evento ESPN -> jogo nosso. status.type.state: pre | in | post
export function jogoEspn(ev) {
  const comp = ev?.competitions?.[0];
  const times = comp?.competitors || [];
  const casa = times.find((t) => t.homeAway === 'home') || times[0];
  const fora = times.find((t) => t.homeAway === 'away') || times[1];
  if (!casa || !fora) return null;
  const estado = ev.status?.type?.state || comp?.status?.type?.state || 'pre';
  return {
    casa: casa.team?.displayName || casa.team?.name || '?',
    fora: fora.team?.displayName || fora.team?.name || '?',
    placarCasa: estado === 'pre' ? null : Number(casa.score?.value ?? casa.score ?? 0),
    placarFora: estado === 'pre' ? null : Number(fora.score?.value ?? fora.score ?? 0),
    data: ev.date || comp?.date || null,
    competicao: 'Brasileirão Série A',
    estado, // pre | in | post
    relogio: ev.status?.displayClock || comp?.status?.displayClock || null,
    detalhe: ev.status?.type?.shortDetail || ev.status?.type?.detail || null,
    estadio: comp?.venue?.fullName || null,
  };
}

// Evento TheSportsDB -> jogo nosso
export function jogoTsdb(e, estado) {
  if (!e) return null;
  const data = e.strTimestamp
    ? `${e.strTimestamp.replace(' ', 'T')}Z`
    : (e.dateEvent ? `${e.dateEvent}T${e.strTime || '00:00:00'}Z` : null);
  return {
    casa: e.strHomeTeam || '?',
    fora: e.strAwayTeam || '?',
    placarCasa: e.intHomeScore == null ? null : Number(e.intHomeScore),
    placarFora: e.intAwayScore == null ? null : Number(e.intAwayScore),
    data,
    competicao: e.strLeague || null,
    estado,
    relogio: null,
    detalhe: e.strStatus || null,
    estadio: e.strVenue || null,
  };
}

export function formatarDataJogo(iso) {
  if (!iso) return 'data a confirmar';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'data a confirmar';
  const dias = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  const br = new Date(d.toLocaleString('en-US', { timeZone: 'America/Sao_Paulo' }));
  const dd = String(br.getDate()).padStart(2, '0');
  const mm = String(br.getMonth() + 1).padStart(2, '0');
  const hh = String(br.getHours()).padStart(2, '0');
  const mi = String(br.getMinutes()).padStart(2, '0');
  return `${dias[br.getDay()]}, ${dd}/${mm} às ${hh}:${mi}`;
}

export function textoJogo(j, rotulo) {
  if (!j) return null;
  const placar = j.placarCasa == null ? 'x' : `${j.placarCasa} x ${j.placarFora}`;
  const linhas = [`${rotulo}: *${j.casa} ${placar} ${j.fora}*`];
  if (j.estado === 'in') linhas.push(`🔴 AO VIVO${j.relogio ? ` — ${j.relogio}` : ''}${j.detalhe ? ` (${j.detalhe})` : ''}`);
  else if (j.estado === 'pre') linhas.push(`📅 ${formatarDataJogo(j.data)}`);
  else linhas.push(`📅 ${formatarDataJogo(j.data)}${j.detalhe ? ` — ${j.detalhe}` : ''}`);
  if (j.competicao) linhas.push(`🏆 ${j.competicao}`);
  if (j.estadio) linhas.push(`🏟️ ${j.estadio}`);
  return linhas.join('\n');
}

async function dadosEspn(fetchImpl) {
  const times = await buscarJson(fetchImpl, `${ESPN}/teams`);
  const lista = times?.sports?.[0]?.leagues?.[0]?.teams || [];
  const fla = lista.map((t) => t.team).find((t) => ehFlamengo(t?.displayName || t?.name));
  if (!fla?.id) throw new Error('Flamengo não achado na ESPN');
  const [agenda, placarHoje, tabela] = await Promise.allSettled([
    buscarJson(fetchImpl, `${ESPN}/teams/${fla.id}/schedule`),
    buscarJson(fetchImpl, `${ESPN}/scoreboard`),
    buscarJson(fetchImpl, ESPN_STANDINGS),
  ]);
  const eventos = (agenda.status === 'fulfilled' ? agenda.value?.events || [] : [])
    .map(jogoEspn).filter(Boolean)
    .sort((a, b) => new Date(a.data) - new Date(b.data));
  const hoje = (placarHoje.status === 'fulfilled' ? placarHoje.value?.events || [] : [])
    .map(jogoEspn).filter((j) => j && (ehFlamengo(j.casa) || ehFlamengo(j.fora)));
  const aoVivo = hoje.find((j) => j.estado === 'in')
    || eventos.find((j) => j.estado === 'in') || null;
  const proximo = eventos.find((j) => j.estado === 'pre') || null;
  const ultimo = [...eventos].reverse().find((j) => j.estado === 'post') || null;
  let posicao = null;
  if (tabela.status === 'fulfilled') {
    const entradas = tabela.value?.children?.[0]?.standings?.entries
      || tabela.value?.standings?.entries || [];
    const idx = entradas.findIndex((e) => ehFlamengo(e.team?.displayName || e.team?.name));
    if (idx >= 0) {
      const stats = Object.fromEntries((entradas[idx].stats || []).map((s) => [s.name, s.value]));
      posicao = {
        lugar: idx + 1,
        pontos: stats.points ?? null,
        jogos: stats.gamesPlayed ?? null,
        vitorias: stats.wins ?? null,
        empates: stats.ties ?? null,
        derrotas: stats.losses ?? null,
      };
    }
  }
  return { aoVivo, proximo, ultimo, posicao, fonte: 'ESPN' };
}

async function dadosTsdb(fetchImpl) {
  const busca = await buscarJson(fetchImpl, `${TSDB}/searchteams.php?t=${encodeURIComponent('Flamengo')}`);
  const t = (busca?.teams || []).find((x) => ehFlamengo(x.strTeam) && /soccer/i.test(x.strSport || 'soccer')) || busca?.teams?.[0];
  if (!t?.idTeam) throw new Error('Flamengo não achado no TheSportsDB');
  const [prox, ult] = await Promise.allSettled([
    buscarJson(fetchImpl, `${TSDB}/eventsnext.php?id=${t.idTeam}`),
    buscarJson(fetchImpl, `${TSDB}/eventslast.php?id=${t.idTeam}`),
  ]);
  return {
    aoVivo: null,
    proximo: jogoTsdb(prox.status === 'fulfilled' ? prox.value?.events?.[0] : null, 'pre'),
    ultimo: jogoTsdb(ult.status === 'fulfilled' ? ult.value?.results?.[0] : null, 'post'),
    posicao: null,
    fonte: 'TheSportsDB',
  };
}

/** Dados atuais do Flamengo. Lança erro se as duas fontes falharem. */
export async function dadosFlamengo({ fetchImpl = fetch, agora = Date.now() } = {}) {
  if (cache.dados && agora - cache.em < CACHE_MS) return cache.dados;
  let dados = null;
  try { dados = await dadosEspn(fetchImpl); } catch { dados = null; }
  // ESPN só cobre o Brasileirão: se faltar próximo/último (ex.: Copa/Libertadores
  // no caminho), completa com TheSportsDB sem apagar o que a ESPN trouxe.
  if (!dados || !dados.proximo || !dados.ultimo) {
    try {
      const reserva = await dadosTsdb(fetchImpl);
      if (!dados) dados = reserva;
      else {
        // Próximo jogo é o mais cedo dos dois; último é o mais recente.
        if (reserva.proximo && (!dados.proximo || new Date(reserva.proximo.data) < new Date(dados.proximo.data))) dados.proximo = reserva.proximo;
        if (reserva.ultimo && (!dados.ultimo || new Date(reserva.ultimo.data) > new Date(dados.ultimo.data))) dados.ultimo = reserva.ultimo;
      }
    } catch { /* mantém ESPN se tiver */ }
  }
  if (!dados || (!dados.aoVivo && !dados.proximo && !dados.ultimo && !dados.posicao)) {
    throw new Error('fontes de futebol indisponíveis');
  }
  cache = { em: agora, dados };
  return dados;
}

export function textoFlamengo(dados, foco = 'geral') {
  const partes = ['🔴⚫ *FLAMENGO — meu Mengão!*'];
  if (foco === 'proximo') {
    partes.push(textoJogo(dados.aoVivo, '🔴 Jogando agora') || textoJogo(dados.proximo, '📅 Próximo jogo')
      || 'Não achei o próximo jogo do Mengão agora. 😕');
  } else if (foco === 'ultimo') {
    partes.push(textoJogo(dados.aoVivo, '🔴 Jogando agora') || textoJogo(dados.ultimo, '✅ Último jogo')
      || 'Não achei o último jogo do Mengão agora. 😕');
  } else {
    if (dados.aoVivo) partes.push(textoJogo(dados.aoVivo, '🔴 Jogando agora'));
    if (dados.ultimo) partes.push(textoJogo(dados.ultimo, '✅ Último jogo'));
    if (dados.proximo) partes.push(textoJogo(dados.proximo, '📅 Próximo jogo'));
    if (!dados.aoVivo && !dados.ultimo && !dados.proximo) partes.push('Não achei jogo do Mengão agora. 😕');
  }
  if (dados.posicao) {
    const p = dados.posicao;
    partes.push(`📊 Brasileirão: *${p.lugar}º lugar*${p.pontos != null ? `, ${p.pontos} pontos` : ''}${p.jogos != null ? ` em ${p.jogos} jogos` : ''}${p.vitorias != null ? ` (${p.vitorias}V ${p.empates ?? 0}E ${p.derrotas ?? 0}D)` : ''}`);
  }
  return partes.join('\n\n');
}

/** Conversa natural: "quando joga o Flamengo?", "como foi o jogo do Mengão?"... */
export function pedidoFlamengoNatural(texto = '') {
  const t = normalizar(texto);
  const falaDoFla = /\b(flamengo|mengao|mengo)\b/.test(t)
    || (/\b(seu time|teu time)\b/.test(t) && /\b(joga|jogo|quando|placar|ganhou|perdeu|resultado|tabela|posicao)\b/.test(t));
  if (!falaDoFla) return null;
  if (/\b(proximo|quando|que dia|que horas|agenda|vai jogar|joga quando)\b/.test(t)) return 'proximo';
  if (/\b(ultimo|como foi|resultado|ganhou|perdeu|empatou|placar|quanto foi|quanto ta|quanto esta|ao vivo|jogando)\b/.test(t)) return 'ultimo';
  if (/\b(tabela|posicao|classificacao|pontos|artilharia|artilheiro)\b/.test(t)) return 'geral';
  if (/\b(jogo|joga|futebol)\b/.test(t)) return 'geral';
  return null; // só citou o time: conversa normal da IA
}
