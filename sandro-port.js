/**
 * Porte Sandro -> Sants (itens 7, 6, 3, 1): lógica pura e testável.
 * Players sem chave (yt-dlp), attp/emojimix, efeitos de vídeo/áudio,
 * bloquear comando por grupo e detecção das proteções novas.
 * O envio/download em si fica no index.js (sock, slots, temp).
 */

// ---- Item 7: players -------------------------------------------------
// tipo: audio | video | documento | lista
export const PLAYERS_SANDRO = {
  ytmp3: { tipo: 'audio', rotulo: 'YouTube MP3', aceitaNome: true },
  ytmp4: { tipo: 'video', rotulo: 'YouTube MP4', aceitaNome: true },
  ytdoc: { tipo: 'documento', rotulo: 'YouTube documento', aceitaNome: true },
  playvideo: { tipo: 'video', rotulo: 'Vídeo', aceitaNome: true },
  playlist: { tipo: 'lista', rotulo: 'Playlist', aceitaNome: true },
  playmix: { tipo: 'audio', rotulo: 'Mix', aceitaNome: true },
  applemusic: { tipo: 'audio', rotulo: 'Apple Music', aceitaNome: true },
  tiktokaudio: { tipo: 'audio', rotulo: 'TikTok áudio', aceitaNome: false, dominio: 'tiktok.com' },
  instagramaudio: { tipo: 'audio', rotulo: 'Instagram áudio', aceitaNome: false, dominio: 'instagram.com' },
  twitteraudio: { tipo: 'audio', rotulo: 'Twitter/X áudio', aceitaNome: false, dominio: 'twitter.com', dominioAlt: 'x.com' },
};
export const COMANDOS_PLAYERS_SANDRO = Object.keys(PLAYERS_SANDRO);

const HOSTS_PLAYER_OK = [
  'youtube.com', 'youtu.be', 'youtube-nocookie.com', 'tiktok.com', 'instagram.com',
  'twitter.com', 'x.com', 'facebook.com', 'fb.watch', 'soundcloud.com',
  'music.apple.com', 'pinterest.com', 'pin.it', 'reddit.com', 'redd.it',
  'twitch.tv', 'clips.twitch.tv',
];

export function hostPlayerOk(url) {
  let host;
  try { host = new URL(url).hostname.toLowerCase().replace(/^www\./, ''); } catch { return false; }
  return HOSTS_PLAYER_OK.some((d) => host === d || host.endsWith(`.${d}`));
}

// Nome da música a partir do link do Apple Music (slug da URL);
// o yt-dlp não baixa Apple Music direto, então busca o nome no YouTube.
export function nomeDoLinkApple(url) {
  try {
    const partes = new URL(url).pathname.split('/').filter(Boolean);
    const iAlbum = partes.indexOf('album');
    const slug = iAlbum >= 0 ? partes[iAlbum + 1] : partes[partes.length - 2];
    if (!slug) return null;
    const nome = decodeURIComponent(slug).replace(/[-_]+/g, ' ').trim();
    return nome.length >= 2 ? nome : null;
  } catch { return null; }
}

/**
 * Plano de um player: o que baixar e de onde.
 * Retorna { ok, tipo, fonte, titulo } ou { ok:false, motivo }.
 * fonte: URL pública conhecida ou "ytsearch1:<nome>".
 */
export function planoPlayer(comando, entrada) {
  const def = PLAYERS_SANDRO[comando];
  if (!def) return { ok: false, motivo: 'comando-desconhecido' };
  const texto = String(entrada || '').trim();
  if (!texto) return { ok: false, motivo: 'sem-entrada' };
  const url = (texto.match(/https?:\/\/[^\s<>"']+/i) || [])[0]?.replace(/[),.!?]+$/, '') || null;
  if (url) {
    if (!hostPlayerOk(url)) return { ok: false, motivo: 'plataforma', url };
    if (def.dominio) {
      const host = new URL(url).hostname.toLowerCase().replace(/^www\./, '');
      const bate = host === def.dominio || host.endsWith(`.${def.dominio}`)
        || (def.dominioAlt && (host === def.dominioAlt || host.endsWith(`.${def.dominioAlt}`)));
      if (!bate) return { ok: false, motivo: 'troca', url };
    }
    if (comando === 'applemusic' && /music\.apple\.com/i.test(url)) {
      const nome = nomeDoLinkApple(url);
      if (!nome) return { ok: false, motivo: 'sem-nome-apple', url };
      return { ok: true, tipo: def.tipo, fonte: `ytsearch1:${nome}`, titulo: nome };
    }
    return { ok: true, tipo: def.tipo, fonte: url, titulo: texto === url ? null : texto.replace(url, '').trim() || null };
  }
  if (!def.aceitaNome) return { ok: false, motivo: 'precisa-link' };
  const busca = comando === 'playlist' ? `ytsearch10:${texto}` : `ytsearch1:${texto}`;
  return { ok: true, tipo: def.tipo, fonte: busca, titulo: texto };
}

// ---- Item 6: attp / emojimix / efeitos -------------------------------
export const ESTILOS_ATTP = [
  { fundo: '#000000', cor: '#ffffff' }, { fundo: '#ff2e88', cor: '#ffffff' },
  { fundo: '#00c2ff', cor: '#000000' }, { fundo: '#ffe600', cor: '#000000' },
  { fundo: '#7c3aed', cor: '#ffffff' }, { fundo: '#00e676', cor: '#000000' },
  { fundo: '#ff6d00', cor: '#ffffff' }, { fundo: '#111827', cor: '#f472b6' },
  { fundo: '#ffffff', cor: '#e10600' },
];

const escSvg = (t) => String(t || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function svgAttp(texto, estilo = 1, quadro = 0) {
  const e = ESTILOS_ATTP[(Math.max(1, Math.min(9, estilo || 1)) - 1)];
  const limpo = escSvg(String(texto || '').trim().slice(0, 60)) || 'sants';
  const palavras = limpo.split(/\s+/);
  const linhas = []; let atual = '';
  for (const p of palavras) {
    if ((atual + ' ' + p).trim().length > 12 && atual) { linhas.push(atual); atual = p; }
    else atual = (atual + ' ' + p).trim();
  }
  if (atual) linhas.push(atual);
  const usadas = linhas.slice(0, 6);
  const fonte = usadas.length > 4 ? 52 : usadas.length > 2 ? 68 : 88;
  // Quadro da animação: escala/pulso e leve rotação alternada.
  const escala = 1 + Math.sin(quadro * Math.PI / 3) * 0.06;
  const giro = Math.sin(quadro * Math.PI / 3) * 3;
  const tspans = usadas.map((l, i) => `<tspan x="256" dy="${i === 0 ? 0 : fonte + 10}">${l}</tspan>`).join('');
  const y0 = 256 - ((usadas.length - 1) * (fonte + 10)) / 2;
  return `<svg width="512" height="512" xmlns="http://www.w3.org/2000/svg"><rect width="512" height="512" fill="${e.fundo}"/><g transform="translate(256 256) rotate(${giro.toFixed(2)}) scale(${escala.toFixed(3)}) translate(-256 -256)"><text x="256" y="${y0}" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="${fonte}" fill="${e.cor}" stroke="${e.fundo === '#ffffff' ? '#000' : 'none'}" stroke-width="1" text-anchor="middle" dominant-baseline="middle">${tspans}</text></g></svg>`;
}

export function extrairEmojis(texto) {
  const achados = String(texto || '').match(/\p{Extended_Pictographic}(?:️|‍\p{Extended_Pictographic})*/gu) || [];
  return achados.slice(0, 2);
}

export function svgEmojimix(emoji1, emoji2) {
  return `<svg width="512" height="512" xmlns="http://www.w3.org/2000/svg"><rect width="512" height="512" fill="none"/><text x="190" y="330" font-size="300" text-anchor="middle">${escSvg(emoji1)}</text><text x="330" y="360" font-size="260" text-anchor="middle" opacity="0.92">${escSvg(emoji2)}</text></svg>`;
}

// Efeitos novos de áudio (somam aos grave/agudo/robo/eco que já existiam).
export const EFEITOS_AUDIO_SANDRO = {
  esquilo: 'asetrate=44100*1.8,aresample=44100,atempo=0.85',
  estourar: 'volume=6,alimiter=limit=0.95',
  bass: 'bass=g=16:f=110:w=0.6,volume=1.2',
  vozmenino: 'asetrate=44100*1.25,aresample=44100,atempo=0.92',
  grave2: 'asetrate=44100*0.5,aresample=44100,atempo=1.15',
};
export const EFEITOS_VIDEO_SANDRO = {
  lento: { vf: 'setpts=2*PTS', af: 'atempo=0.5' },
  rapido: { vf: 'setpts=0.5*PTS', af: 'atempo=2.0' },
  contrario: { vf: 'reverse', af: 'areverse' },
};
export const COMANDOS_EFEITO_VIDEO = {
  videolento: 'lento', videorapido: 'rapido', videocontrario: 'contrario',
};

// ---- Item 3: bloquear comando por grupo ------------------------------
// Nunca bloqueáveis: gestão do bloqueio e comandos de dono/sistema
// (senão o grupo se tranca e nem admin desfaz).
export const COMANDOS_NAO_BLOQUEAVEIS = new Set([
  'blockcmdgp', 'unblockcmdgp', 'listbcmdgp', 'bloquearcomando', 'desbloquearcomando',
  'comandosbloqueados', 'menu', 'menuadm', 'ajuda', 'protecoes', 'protecao',
  'dono', 'subdonos', 'ping', 'atualizar', 'reiniciar', 'restart',
]);

export function normalizarNomeComando(bruto) {
  const nome = String(bruto || '').trim().toLowerCase()
    .replace(/^[#!/.]+/, '').split(/\s+/)[0]
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return /^[a-z0-9-]{2,40}$/.test(nome) ? nome : null;
}

export function listaBloqueadosGrupo(g) {
  if (!g || typeof g !== 'object') return [];
  if (!Array.isArray(g.comandosBloqueados)) g.comandosBloqueados = [];
  return g.comandosBloqueados;
}

export function comandoBloqueadoGrupo(g, comando) {
  const nome = normalizarNomeComando(comando);
  if (!nome || COMANDOS_NAO_BLOQUEAVEIS.has(nome)) return false;
  return listaBloqueadosGrupo(g).includes(nome);
}

export function bloquearComandoGrupo(g, bruto) {
  const nome = normalizarNomeComando(bruto);
  if (!nome) return { ok: false, motivo: 'nome-invalido' };
  if (COMANDOS_NAO_BLOQUEAVEIS.has(nome)) return { ok: false, motivo: 'nao-bloqueavel', nome };
  const lista = listaBloqueadosGrupo(g);
  if (lista.includes(nome)) return { ok: true, nome, jaEstava: true, total: lista.length };
  if (lista.length >= 100) return { ok: false, motivo: 'limite', nome };
  lista.push(nome);
  return { ok: true, nome, jaEstava: false, total: lista.length };
}

export function desbloquearComandoGrupo(g, bruto) {
  const nome = normalizarNomeComando(bruto);
  if (!nome) return { ok: false, motivo: 'nome-invalido' };
  const lista = listaBloqueadosGrupo(g);
  const i = lista.indexOf(nome);
  if (i < 0) return { ok: false, motivo: 'nao-bloqueado', nome };
  lista.splice(i, 1);
  return { ok: true, nome, total: lista.length };
}

// ---- Item 1: proteções novas -----------------------------------------
// Anti-notas: enquete/nota do grupo. Anti-contato já existia (antictt);
// anti-ligar é tratado no evento de chamada do index.js.
export function ehMensagemNota(conteudo) {
  const c = conteudo || {};
  return !!(c.pollCreationMessage || c.pollCreationMessageV2 || c.pollCreationMessageV3
    || c.pollUpdateMessage || c.eventMessage);
}
