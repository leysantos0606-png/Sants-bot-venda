/**
 * Caminho rápido do #play/players: cache por música (não só pela URL
 * exata), formato de áudio direto e menor, progresso sem spam e
 * prazos curtos. Lógica pura/testável; download/envio ficam no index.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { pipeline } from 'node:stream/promises';
import { Readable } from 'node:stream';

export function normalizarBuscaPlay(texto) {
  return String(texto || '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/\b(audio|video|oficial|official|lyrics?|letra)\b/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim().replace(/\s+/g, ' ');
}

export function idYoutubePlay(texto) {
  const s = String(texto || '');
  return s.match(/(?:youtube\.com\/(?:watch\?[^#\s]*v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/i)?.[1]
    || s.match(/^[A-Za-z0-9_-]{11}$/)?.[0]
    || null;
}

function identidadeFontePlay(texto) {
  const s = String(texto || '').trim();
  const yt = idYoutubePlay(s);
  if (yt) return `yt:${yt}`;
  try {
    const u = new URL(s);
    const host = u.hostname.toLowerCase().replace(/^www\./, '');
    if (host.endsWith('soundcloud.com')) return `sc:${u.pathname.replace(/\/+$/, '').toLowerCase()}`;
    if (host.endsWith('youtube.com') || host === 'youtu.be') return null;
    return `url:${host}${u.pathname.replace(/\/+$/, '').toLowerCase()}`;
  } catch { return null; }
}

/** Chave estável: mesmo vídeo por link curto/longo ou mesma busca. */
export function chaveCachePlay(entrada) {
  const identidade = identidadeFontePlay(entrada) || `busca:${normalizarBuscaPlay(entrada)}`;
  return crypto.createHash('sha1').update(identidade).digest('hex');
}

export function chavesCachePlay(entradas = []) {
  return [...new Set(entradas.filter(Boolean).map(chaveCachePlay))];
}

function lerIndiceCache(dir) {
  try {
    const dados = JSON.parse(fs.readFileSync(path.join(dir, 'indice.json'), 'utf8'));
    return dados && typeof dados === 'object' ? dados : {};
  } catch { return {}; }
}

function gravarIndiceCache(dir, indice) {
  const tmp = path.join(dir, `.indice-${process.pid}-${Date.now()}.tmp`);
  fs.writeFileSync(tmp, JSON.stringify(indice));
  fs.renameSync(tmp, path.join(dir, 'indice.json'));
}

/**
 * Acha áudio já baixado por qualquer alias (busca, título ou link).
 * Compatível com o cache antigo `<sha1>.<ext>` + `<sha1>.json`.
 */
export function acharCachePlay(dir, entradas = []) {
  let arquivos;
  try { arquivos = fs.readdirSync(dir); } catch { return null; }
  const indice = lerIndiceCache(dir);
  for (const chave of chavesCachePlay(entradas)) {
    const registrado = indice[chave];
    const candidatos = [
      registrado?.arquivo,
      ...arquivos.filter((f) => f.startsWith(chave) && !f.endsWith('.json')),
    ].filter(Boolean);
    for (const arquivo of candidatos) {
      const caminho = path.join(dir, path.basename(arquivo));
      try {
        const st = fs.statSync(caminho);
        if (!st.isFile() || st.size <= 1024) continue;
        let meta = registrado?.meta || {};
        try { meta = { ...JSON.parse(fs.readFileSync(path.join(dir, `${chave}.json`), 'utf8')), ...meta }; } catch {}
        return { chave, arquivo: path.basename(arquivo), caminho, tamanho: st.size, meta };
      } catch {}
    }
  }
  return null;
}

/** Registra o mesmo arquivo sob busca/título/link, sem copiar o áudio. */
export function registrarCachePlay(dir, arquivo, entradas = [], meta = {}) {
  fs.mkdirSync(dir, { recursive: true });
  const indice = lerIndiceCache(dir);
  const nome = path.basename(arquivo);
  for (const chave of chavesCachePlay(entradas)) {
    indice[chave] = { arquivo: nome, meta, atualizadoEm: Date.now() };
    try { fs.writeFileSync(path.join(dir, `${chave}.json`), JSON.stringify(meta)); } catch {}
  }
  gravarIndiceCache(dir, indice);
  return indice;
}

export function apagarCachePlay(dir, entradas = []) {
  const chaves = new Set(chavesCachePlay(entradas));
  let apagou = false;
  try {
    const indice = lerIndiceCache(dir);
    const arquivos = new Set();
    for (const chave of chaves) {
      if (indice[chave]?.arquivo) arquivos.add(path.basename(indice[chave].arquivo));
      delete indice[chave];
      try { fs.unlinkSync(path.join(dir, `${chave}.json`)); apagou = true; } catch {}
    }
    // Só apaga o áudio se nenhum outro alias ainda aponta pra ele.
    const restantes = new Set(Object.values(indice).map((v) => path.basename(v?.arquivo || '')));
    for (const arquivo of arquivos) {
      if (!restantes.has(arquivo)) {
        try { fs.unlinkSync(path.join(dir, arquivo)); apagou = true; } catch {}
      }
    }
    for (const f of fs.readdirSync(dir)) {
      if ([...chaves].some((chave) => f.startsWith(chave))) {
        try { fs.unlinkSync(path.join(dir, f)); apagou = true; } catch {}
      }
    }
    gravarIndiceCache(dir, indice);
  } catch {}
  return apagou;
}

/** Poda por quantidade/tamanho sem deixar alias órfão no índice. */
export function podarCachePlay(dir, { maxArquivos = 80, maxBytes = 300 * 1024 * 1024 } = {}) {
  try {
    const indice = lerIndiceCache(dir);
    const arquivos = fs.readdirSync(dir)
      .filter((f) => !f.endsWith('.json') && !f.startsWith('.'))
      .map((f) => {
        const st = fs.statSync(path.join(dir, f));
        return { f, t: st.mtimeMs, tam: st.size };
      }).sort((a, b) => a.t - b.t);
    let total = arquivos.reduce((soma, a) => soma + a.tam, 0);
    const removidos = new Set();
    while (arquivos.length > maxArquivos || total > maxBytes) {
      const velho = arquivos.shift();
      if (!velho) break;
      total -= velho.tam;
      removidos.add(velho.f);
      try { fs.unlinkSync(path.join(dir, velho.f)); } catch {}
    }
    if (removidos.size) {
      for (const [chave, valor] of Object.entries(indice)) {
        if (removidos.has(path.basename(valor?.arquivo || ''))) {
          delete indice[chave];
          try { fs.unlinkSync(path.join(dir, `${chave}.json`)); } catch {}
        }
      }
      gravarIndiceCache(dir, indice);
    }
    return removidos.size;
  } catch { return 0; }
}

/**
 * Áudio direto, sem -x/MP3: Opus até ~112k (menor e já é o formato
 * nativo do YouTube) ou M4A até ~112k. WebM/Opus só troca a caixa
 * pra OGG com ffmpeg -c copy no index; M4A vai como veio.
 */
export function argsFormatoPlayRapido({ tipo = 'audio', soundcloud = false } = {}) {
  if (tipo === 'video') {
    return ['-f', 'bv*[ext=mp4][height<=720]+ba[ext=m4a]/b[ext=mp4][height<=720]/b[height<=720]/b',
      '--merge-output-format', 'mp4'];
  }
  if (soundcloud) return ['-f', 'ba[ext=mp3]/ba[ext=m4a]/ba[acodec=opus]/ba', '--ignore-errors'];
  return ['-f', 'ba[acodec=opus][abr<=112]/ba[ext=m4a][abr<=112]/ba[abr<=112]/ba/b'];
}

export function argsComunsPlayRapido({ tipo = 'audio', aria2 = false } = {}) {
  const args = [
    // Sem --no-warnings: o aviso de PO token/SABR é justamente o
    // diagnóstico de por que os formatos sumiram (vai pro resumo).
    '--no-playlist', '--socket-timeout', '6',
    '--retries', '1', '--fragment-retries', '2', '--extractor-retries', '1',
    '--concurrent-fragments', '4', '--http-chunk-size', '1M',
    '--max-filesize', tipo === 'video' ? '45M' : '18M',
  ];
  // aria2 só quando o host realmente tem: 4 conexões sem virar spam.
  if (aria2) args.push('--downloader', 'aria2c', '--downloader-args', 'aria2c:-x 4 -s 4 -k 1M --console-log-level=error');
  return args;
}

export function mimeAudioPlay(ext) {
  return {
    '.m4a': 'audio/mp4', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg; codecs=opus',
    '.opus': 'audio/ogg; codecs=opus', '.webm': 'audio/webm; codecs=opus',
    '.aac': 'audio/aac', '.wav': 'audio/wav',
  }[String(ext || '').toLowerCase()] || 'audio/mpeg';
}

export function extrairProgressoPlay(texto) {
  const s = String(texto || '');
  const pct = s.match(/(\d+(?:\.\d+)?)%/)?.[1];
  if (pct !== undefined) return { fase: 'baixando', pct: Math.min(100, Math.floor(Number(pct))) };
  if (/\[ExtractAudio\]|\[Merger\]|Destination:.*\.(?:ogg|opus|m4a|mp3)/i.test(s)) {
    return { fase: 'preparando', pct: 100 };
  }
  if (/\[download\] Destination:|\[youtube\]|\[soundcloud\]/i.test(s)) {
    return { fase: 'preparando', pct: null };
  }
  return null;
}

export function deveEditarProgressoPlay(ultimo, pct, agora = Date.now()) {
  if (!ultimo || ultimo.pct < 0) return true;
  if (pct >= 100) return ultimo.pct < 100;
  return pct >= ultimo.pct + 2 && agora - ultimo.quando >= 1200;
}

export function textoProgressoPlay(formato, pct, fase = 'baixando') {
  const cabeca = formato === 'video' ? '🎬 Baixando o vídeo...' : '🎵 Baixando o áudio... 🎧';
  if (fase === 'preparando' && pct === null) return `${cabeca}\n🏮🌑🌑🌑🌑 preparando 👻`;
  const valor = Math.max(0, Math.min(100, Math.floor(pct || 0)));
  const cheios = Math.round(valor / 20);
  return `${cabeca}\n${'🏮'.repeat(cheios)}${'🌑'.repeat(5 - cheios)} ${valor}% 👻`;
}

/**
 * Configuração opcional do host (sem segredo no código/log):
 * - YTDLP_COOKIES_FILE ou YOUTUBE_COOKIES_FILE: cookies.txt exportado
 *   pelo dono (conta descartável; cookie velho pode cair no
 *   experimento SABR, por isso a escada também tenta sem cookies).
 * - YTDLP_POT_PROVIDER_URL: bgutil-ytdlp-pot-provider HTTP
 *   (ex.: http://127.0.0.1:4416) — gera GVS PO token por vídeo.
 * - YTDLP_POT_SCRIPT_PATH: provider em script (generate_once.js).
 * - YTDLP_PROXY: proxy do dono (nunca vai pro diagnóstico).
 * Token manual colado não entra: em 2026 o GVS é vinculado ao
 * vídeo, provider é o caminho mantido pelo yt-dlp.
 */
export function configDownloadPlay(env = {}, { cookiesPadrao = null, potScriptPadrao = null, pluginDirsPadrao = null } = {}) {
  const cookies = env.YTDLP_COOKIES_FILE || env.YOUTUBE_COOKIES_FILE || cookiesPadrao || null;
  const potUrl = String(env.YTDLP_POT_PROVIDER_URL || env.YOUTUBE_POT_PROVIDER_URL || '').trim();
  const potScript = String(env.YTDLP_POT_SCRIPT_PATH || '').trim() || potScriptPadrao || '';
  const proxy = String(env.YTDLP_PROXY || '').trim();
  const argsCookies = cookies ? ['--cookies', String(cookies)] : [];
  // Plugin bgutil mora em <bot>/plugins/yt_dlp_plugins; o yt-dlp
  // standalone só enxerga com --plugin-dirs apontando pra base
  // (a pasta que CONTÉM plugins/), provado no binário 2026.12.12.
  const argsPlugin = pluginDirsPadrao && potScript ? ['--plugin-dirs', String(pluginDirsPadrao)] : [];
  const argsPot = [];
  if (/^https?:\/\/[^\s]+$/i.test(potUrl)) {
    argsPot.push('--extractor-args', `youtubepot-bgutilhttp:base_url=${potUrl.replace(/\/+$/, '')}`);
  }
  if (potScript) {
    argsPot.push('--extractor-args', `youtubepot-bgutilscript:script_path=${potScript}`);
  }
  const argsProxy = proxy ? ['--proxy', proxy] : [];
  return {
    args: [...argsCookies, ...argsPlugin, ...argsPot, ...argsProxy],
    // Cookies SOZINHOS (sem PO token/plugin): real 28/12, cookies
    // validos guardados e o Bloquinho 3.0 continuou caindo no
    // bot-check — toda tentativa com cookies tambem carregava o
    // provider, e nenhuma tentava o login puro nos clientes que
    // aceitam cookies (web/mweb/tv_downgraded).
    argsCookies: [...argsCookies, ...argsProxy],
    // --no-cookies explicito: o wrapper do start.sh injeta
    // --cookies cookies.txt ANTES dos argumentos do play, entao
    // tentativa "sem cookies" sem esta flag rodava COM os cookies
    // do host (velhos, eles envenenam a escada inteira). O yt-dlp
    // obedece a ultima flag: --no-cookies depois vence o wrapper.
    argsSemCookies: ['--no-cookies', ...argsPlugin, ...argsPot, ...argsProxy],
    temCookies: Boolean(cookies),
    temPot: argsPot.length > 0,
    temProxy: Boolean(proxy),
  };
}

/**
 * Escada de tentativas (yt-dlp 2026.12.12): os clientes padrão
 * mantidos primeiro — forçar cliente velho (ios/tv) era o erro:
 * ios exige PO token de player impossível fora do aparelho e tv
 * pede login/DRM. Padrão sem login em dez/2026 é tv_samsung +
 * visionos; com cookies, tv_downgraded + web. mweb só rende com
 * GVS PO token (provider) ou cookies. android_vr fica de reserva.
 * Cada tentativa só roda se a anterior falhar.
 */
export function tentativasDownloadPlay({ tipo = 'audio', soundcloud = false, config = null } = {}) {
  const js = ['--js-runtimes', 'node'];
  const cfg = config || configDownloadPlay({});
  const cliente = (nome, base = cfg.argsSemCookies) => [...js, ...base, '--extractor-args', `youtube:player_client=${nome}`];
  // IPv4 nas primeiras tentativas (real 29/12): faixa IPv6 de
  // datacenter é marcada mais forte pelo YouTube e o vhost da
  // instância reserva devolveu 403 pro host; se a saída for IPv6,
  // forçar IPv4 troca a reputação. As tentativas de baixo ficam
  // sem a flag, então host só-IPv6 não quebra.
  const ipv4Primeiras = (lista, quantas = 3) => lista.map((t, i) => (
    i < quantas ? { ...t, extra: [...t.extra, '--force-ipv4'] } : t
  ));
  if (soundcloud) {
    // --no-cookies SEMPRE: o wrapper do host injeta o cookies.txt do
    // YouTube em toda chamada, e cada yt-dlp reescreve o arquivo ao
    // sair. SoundCloud com cookies do YouTube so gastava/rotacionava
    // a sessao (real 28/12: contagem mudando 35->39->37 num play so).
    return [
      { rotulo: 'soundcloud-rapido', formato: argsFormatoPlayRapido({ tipo, soundcloud: true }), extra: ['--no-cookies'] },
      { rotulo: 'soundcloud-qualquer', formato: ['-f', 'ba/b', '--ignore-errors'], extra: ['--no-cookies'] },
      { rotulo: 'soundcloud-combinado', formato: ['-f', 'b', '--ignore-errors'], extra: ['--no-cookies'] },
    ];
  }
  if (tipo === 'video') {
    return ipv4Primeiras([
      // Com cookies: cliente logado padrao do yt-dlp (tv_downgraded,web
      // em 2026.12.12) com cookies PUROS primeiro. Sem cookies validos,
      // --no-cookies explicito (o wrapper injeta o arquivo mesmo assim).
      { rotulo: cfg.temCookies ? 'video-padrao-cookies' : 'video-padrao', formato: argsFormatoPlayRapido({ tipo }), extra: [...js, ...(cfg.temCookies ? cfg.argsCookies : cfg.argsSemCookies)] },
      ...(cfg.temCookies
        ? [{ rotulo: 'video-web-embedded-cookies', formato: ['-f', 'b[height<=720]/b', '--merge-output-format', 'mp4'], extra: cliente('web_embedded', cfg.argsCookies) }]
        : []),
      { rotulo: 'video-padrao-sem-cookies', formato: ['-f', 'b[height<=720]/b', '--merge-output-format', 'mp4'], extra: [...js, ...cfg.argsSemCookies] },
      { rotulo: 'video-tv-samsung-visionos', formato: ['-f', 'b[height<=720]/b', '--merge-output-format', 'mp4'], extra: cliente('tv_samsung,visionos') },
      { rotulo: 'video-mweb', formato: ['-f', 'b[height<=720]/b'], extra: cliente('mweb', cfg.args) },
      { rotulo: 'video-android-vr', formato: ['-f', 'b[height<=720]/b'], extra: cliente('android_vr') },
    ], 2);
  }
  // Escada enxuta (real 28/12, diagnostico 23:45): cookies validos no
  // formato, PO provider presente, e TODOS os clientes no bot-check,
  // sobrando SoundCloud DRM/Audius vazio. O que a escada antiga fazia
  // de errado: cookies+POT primeiro, depois web/mweb/tv_downgraded
  // puros, depois mp3 com cookies de novo -- 5+ chamadas logadas por
  // play, fora busca paralela e SoundCloud com o wrapper injetando o
  // cookies.txt em tudo. Cada yt-dlp reescreve o cookies.txt ao sair
  // e o YouTube rotaciona a sessao: martelar o arquivo mata os
  // cookies em minutos (contagem 35->39->37 no mesmo play).
  // Agora: no maximo 3 chamadas logadas, sequenciais, e o resto
  // --no-cookies de verdade. Botgate de dez/2026 acontece ANTES do
  // PO token (mantenedor do yt-dlp: provider nao resolve botgate),
  // entao login puro vem primeiro e mweb+POT e so a terceira.
  const comCookies = cfg.temCookies ? [
    // Cliente logado padrao mantido pelo yt-dlp (tv_downgraded,web).
    { rotulo: 'audio-padrao-cookies', formato: argsFormatoPlayRapido({ tipo }), extra: [...js, ...cfg.argsCookies] },
    { rotulo: 'audio-web-embedded-cookies', formato: ['-f', 'ba/b'], extra: cliente('web_embedded', cfg.argsCookies) },
    { rotulo: cfg.temPot ? 'audio-mweb-pot' : 'audio-mweb-cookies', formato: ['-f', 'ba/b'], extra: cliente('mweb', cfg.temPot ? cfg.args : cfg.argsCookies) },
  ] : [
    { rotulo: 'audio-padrao', formato: argsFormatoPlayRapido({ tipo }), extra: [...js, ...cfg.argsSemCookies] },
    ...(cfg.temPot
      ? [{ rotulo: 'audio-mweb-pot', formato: ['-f', 'ba/b'], extra: cliente('mweb', cfg.argsSemCookies) }]
      : []),
  ];
  return ipv4Primeiras([
    ...comCookies,
    ...(cfg.temCookies
      ? [{ rotulo: 'audio-padrao-sem-cookies', formato: ['-f', 'ba/b'], extra: [...js, ...cfg.argsSemCookies] }]
      : []),
    { rotulo: 'audio-tv-samsung-visionos', formato: ['-f', 'ba/b'], extra: cliente('tv_samsung,visionos') },
    ...(cfg.temCookies || cfg.temPot
      ? []
      : [{ rotulo: 'audio-mweb', formato: ['-f', 'ba/b'], extra: cliente('mweb') }]),
    { rotulo: 'audio-android-vr', formato: ['-f', 'ba/b'], extra: cliente('android_vr') },
    { rotulo: 'audio-web-safari', formato: ['-f', 'ba/b'], extra: cliente('web_safari') },
    { rotulo: 'audio-ios-producer', formato: ['-f', 'ba/b'], extra: cliente('ios_producer') },
    // mp3 por ultimo e SEM cookies: se a extracao caiu no bot-check,
    // trocar o formato nao destrava e so martelava a sessao de novo.
    { rotulo: 'audio-mp3-padrao', formato: ['-f', 'ba/b', '-x', '--audio-format', 'mp3', '--audio-quality', '5'], extra: [...js, ...cfg.argsSemCookies] },
  ]);
}

/**
 * Texto de um erro qualquer do play (stderr + message) sem quebrar
 * se o erro for null/undefined/string. Real 28/12: reserva com
 * candidato já tentado lançava null e o catch lia e.stderr —
 * "Cannot read properties of null (reading 'stderr')" mascarava a
 * causa (bot-check/DRM) e impedia a próxima fonte (Audius).
 */
export function textoErroPlay(e) {
  if (!e) return '';
  if (typeof e === 'string') return e;
  // fetch do Node lança 'fetch failed' e a causa real (DNS/TLS/
  // ECONNRESET) fica em e.cause — sem ela o diagnóstico só mostrava
  // 'outro' e não dava pra saber por que a fonte reserva caiu
  // (real 29/12 00:02, invidious:outro sem detalhe nenhum).
  const causa = e.cause ? ` (${e.cause.code || ''} ${e.cause.message || e.cause})`.replace(/\s+/g, ' ') : '';
  return `${e.stderr || ''} ${e.message || ''}${causa}`.trim() || String(e);
}

/** Classe curta do erro do play, pra diagnóstico sem despejar log. */
export function erroCookiesInvalidosPlay(texto) {
  return /account cookies are no longer valid|cookies are no longer valid|cookies.*(?:rotated|invalidated)|rotated in the browser/i
    .test(String(texto || ''));
}

export function classificarErroPlay(texto) {
  const s = String(texto || '');
  if (erroCookiesInvalidosPlay(s)) return 'cookies inválidos/rotacionados';
  if (/sign in to confirm|not a bot|confirm you.?re not a bot/i.test(s)) return 'bot-check/sign-in (IP ou cookies)';
  if (/po token|proof of origin/i.test(s)) return 'PO token ausente/exigido';
  if (/sabr|missing a url|forcing sabr/i.test(s)) return 'SABR sem URL direta';
  if (/http error 403|403: forbidden|http 403\b/i.test(s)) return 'HTTP 403';
  if (/http 429\b|too many requests|rate.?limit/i.test(s)) return 'HTTP 429 (limite da fonte)';
  if (/http 5\d\d\b/i.test(s)) return 'HTTP 5xx da fonte';
  if (/requested format is not available|no video formats|format.*not available/i.test(s)) return 'formato indisponível';
  if (/js runtime|javascript runtime|deno|node.*not found|challenge solver|ejs/i.test(s)) return 'runtime JS/desafio';
  if (/private video|video unavailable|removed|copyright/i.test(s)) return 'vídeo indisponível/permanente';
  if (/age|login required|sign in/i.test(s)) return 'login/idade';
  if (/timeout|timed out/i.test(s)) return 'timeout';
  if (/ffmpeg|ffprobe|postprocess/i.test(s)) return 'ffmpeg/pós-processo';
  if (/getaddrinfo|econn|network|connection|socket|name resolution|temporary failure|fetch failed|und_err|certificate|tls|ssl/i.test(s)) return 'rede/DNS';
  if (/não gerou arquivo|nao gerou arquivo/i.test(s)) return 'yt-dlp sem arquivo';
  return 'outro';
}

/**
 * Resumo seguro do último erro: última linha ERROR/WARNING
 * relevante, sem token/cookie/proxy/URL com query. É o que entra
 * no #diagnostico — nunca o stderr cru.
 */
export function resumirErroPlay(texto, rotulo = '') {
  const bruto = String(texto || '');
  const linhas = bruto.split('\n').map((l) => l.trim()).filter(Boolean);
  const relevantes = linhas.filter((l) => /^(error|warning):/i.test(l)
    || /po token|sabr|403|sign in|not a bot|format.*not available|timeout|cookies are no longer valid/i.test(l));
  // Aviso de cookies mortos vence o ERROR generico: e ele que diz
  // que a sessao rotacionou e precisa exportar de novo (antes esse
  // aviso se perdia e o diagnostico so mostrava bot-check).
  let linha = relevantes.filter((l) => /cookies are no longer valid/i.test(l)).slice(-1)[0]
    || relevantes.filter((l) => /^error:/i.test(l)).slice(-1)[0]
    || relevantes.slice(-1)[0]
    || linhas.slice(-1)[0]
    || 'erro desconhecido';
  linha = linha
    .replace(/po_token=[^\s"']+/gi, 'po_token=[oculto]')
    .replace(/(visitor_data|pot|token|signature|sig|cookie|sapisid|authorization)[=:]\s*[^\s,;"']+/gi, '$1=[oculto]')
    .replace(/--cookies\s+\S+/gi, '--cookies [oculto]')
    .replace(/--proxy\s+\S+/gi, '--proxy [oculto]')
    .replace(/https?:\/\/[^\s"']+/gi, (u) => {
      try { const x = new URL(u); return `${x.origin}${x.pathname}`; } catch { return '[url]'; }
    })
    .replace(/\s+/g, ' ')
    // Fonte reserva traz o resultado de cada rota/instância numa
    // linha só; 220 cortava antes dos companions (real 29/12).
    .slice(0, /^(invidious|cobalt)$/.test(rotulo) ? 750 : 220);
  const classe = classificarErroPlay(bruto);
  return `${rotulo ? `${rotulo}: ` : ''}[${classe}] ${linha}`;
}

/**
 * Erro permanente DESTE vídeo (privado/removido/copyright): trocar
 * cliente/formato não resolve, o certo é pular pro próximo
 * candidato da mesma música. Qualquer outro erro (403, formato,
 * PO token, timeout, rede) tenta a próxima tentativa.
 */
export function erroPermanenteDownloadPlay(texto) {
  // DRM (SoundCloud oficial): trocar formato/cliente não resolve,
  // pula direto — real 28/12: Bloquinho Sem Sentimento 3.0 no
  // SoundCloud é "This video is DRM protected".
  return /private video|this video is unavailable|video unavailable|removed by the uploader|copyright claim|account associated with this video has been terminated|this video has been removed|video has been removed|no longer available because|drm protected/i
    .test(String(texto || ''));
}

/**
 * Bot-check do YouTube ("Sign in to confirm you're not a bot"):
 * é reputação do IP do host, não do cliente — repetir a escada
 * inteira só queima o prazo do play (real: clique 10:48, erro
 * final 10:51). Duas confirmações bastam pra cair pras outras
 * fontes (SoundCloud/Audius) rápido.
 */
export function erroBotCheckPlay(texto) {
  return /sign in to confirm|confirm you.?re not a bot/i.test(String(texto || ''));
}

/**
 * Termos pro scsearch: o título do card ("MC Kevin - Me Desculpa
 * (Áudio Official)") volta VAZIO no SoundCloud — "audio official"
 * mata a busca (provado: com o termo limpo acha "Me Desculpa |
 * Mc Kevin" em primeiro). Limpa genéricos e tenta também a busca
 * original do usuário.
 */
export function termosBuscaSoundCloud(termo, original = null) {
  // Título do card com sufixo de álbum/clipe entre parênteses
  // ("... ((O Som das Multidões Ao Vivo) [Clipe Oficial])", real
  // 29/12 17:00) poluía o scsearch e o top vinha outra música.
  // Termo principal = núcleo antes do primeiro parêntese; o
  // completo fica como variante depois, nunca o único.
  const variantes = [];
  for (const t of [termo, original]) {
    const bruto = String(t || '');
    const corte = bruto.search(/[(\[]/);
    const nucleo = corte > 0 ? bruto.slice(0, corte) : bruto;
    variantes.push(nucleo);
    // scsearch é AND: "tijolo do vovo faveladinhos" voltou VAZIO
    // (real 29/12, Tijolo do Vovô - Faveladinhos) e o completo com
    // "clipe" também. Variantes: só o lado esquerdo do " - "
    // (título ou artista), lados trocados e só o direito — o
    // ranking/títuloConfere continua barrando música errada.
    const lados = nucleo.split(/\s+-\s+/).map((s) => s.trim()).filter(Boolean);
    if (lados.length >= 2) {
      variantes.push(lados[0]);
      variantes.push(`${lados[1]} ${lados[0]}`);
      variantes.push(lados[1]);
    }
    variantes.push(bruto);
  }
  const limpos = variantes
    .map((t) => normalizarBuscaPlay(t).replace(/\b(clipe|clip)\b/g, ' ').trim().replace(/\s+/g, ' '))
    .filter((t) => t && t.split(' ').length >= 2);
  return [...new Set(limpos)].slice(0, 5);
}

/** Estimativa pra benchmark: 112k Opus vs 128k M4A/MP3. */
export function tamanhoEstimadoAudio(segundos, kbps) {
  return Math.round((Number(segundos) || 0) * (Number(kbps) || 0) * 1000 / 8);
}

const URL_YTDLP_LINUX = 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_linux';
const IDADE_MAX_YTDLP_MS = 3 * 24 * 60 * 60 * 1000;
const INTERVALO_TENTATIVA_YTDLP_MS = 6 * 60 * 60 * 1000;

/**
 * O #atualizar reinicia só o Node (o start.sh já rodando não
 * reexecuta), então a atualização do yt-dlp também precisa morar
 * no boot do bot — senão binário velho no host continua velho e
 * o #play acha a música mas o download morre. Só age no layout
 * do host (yt-dlp-bin e/ou wrapper yt-dlp do lado do bot); no
 * Termux/pip não há binário local e nada é baixado.
 */
export function decisaoAtualizarYtDlp({ binExiste, wrapperExiste, idadeBinMs, idadeCheckMs, plataforma = 'linux' } = {}) {
  if (plataforma !== 'linux') return 'manter';
  if (!binExiste) return wrapperExiste ? 'baixar' : 'manter';
  if (idadeBinMs > IDADE_MAX_YTDLP_MS
    && (idadeCheckMs == null || idadeCheckMs > INTERVALO_TENTATIVA_YTDLP_MS)) return 'atualizar';
  return 'manter';
}

/**
 * Baixa o yt-dlp mais novo pra temporário, confere que roda
 * (--version) e só então troca o binário (rename atômico). Qualquer
 * falha mantém o binário atual e registra a tentativa pra não
 * repetir a cada boot. Nunca toca em sessão/auth/dados.
 */
export async function atualizarYtDlpSeVelho(dir, {
  fetchImpl = fetch, execFileImpl = execFile, agora = Date.now(), plataforma = process.platform,
} = {}) {
  const bin = path.join(dir, 'yt-dlp-bin');
  const wrapper = path.join(dir, 'yt-dlp');
  const check = path.join(dir, '.yt-dlp-update-check');
  const idade = (arquivo) => {
    try { return agora - fs.statSync(arquivo).mtimeMs; } catch { return null; }
  };
  const idadeBinMs = idade(bin);
  const decisao = decisaoAtualizarYtDlp({
    binExiste: idadeBinMs != null,
    wrapperExiste: fs.existsSync(wrapper),
    idadeBinMs,
    idadeCheckMs: idade(check),
    plataforma,
  });
  if (decisao === 'manter') return { acao: 'manter' };
  try { fs.writeFileSync(check, ''); } catch {}
  const tmp = path.join(dir, 'yt-dlp-bin.tmp');
  try {
    const res = await fetchImpl(URL_YTDLP_LINUX, { signal: AbortSignal.timeout(120000) });
    if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);
    await pipeline(Readable.fromWeb(res.body), fs.createWriteStream(tmp));
    fs.chmodSync(tmp, 0o755);
    const versao = await new Promise((resolve, reject) => {
      execFileImpl(tmp, ['--version'], { timeout: 30000 }, (erro, stdout) => {
        if (erro) reject(erro);
        else resolve(String(stdout).trim().split('\n')[0]);
      });
    });
    fs.renameSync(tmp, bin);
    return { acao: decisao, versao };
  } catch (e) {
    try { fs.unlinkSync(tmp); } catch {}
    return { acao: 'falhou', erro: String(e?.message || e).slice(0, 180) };
  }
}

// Provider de PO token (bgutil) auto-instalado no host: sem ele e
// sem cookies, IP de datacenter cai no bot-check em TODOS os
// clientes e o #play morre mesmo com yt-dlp novo (diagnóstico
// real 2026-12-28: yt-dlp 2026.12.12, cookies não, PO não,
// "Sign in to confirm you're not a bot" na escada inteira).
// Versão fixada igual à testada; plugin .py + server compilado
// moram fora do Git (.pot-provider/ e plugins/ no .gitignore).
const VERSAO_POT_PROVIDER = '2.0.2';
const INTERVALO_TENTATIVA_POT_MS = 6 * 60 * 60 * 1000;

export function caminhosPotProvider(dir) {
  return {
    script: path.join(dir, '.pot-provider', 'server', 'build', 'generate_once.js'),
    plugin: path.join(dir, 'plugins', 'yt_dlp_plugins', 'extractor', 'getpot_bgutil_script.py'),
    marcador: path.join(dir, '.pot-provider', 'pronto.json'),
  };
}

export function potProviderPronto(dir) {
  const c = caminhosPotProvider(dir);
  try {
    if (!fs.existsSync(c.script) || !fs.existsSync(c.plugin)) return false;
    return JSON.parse(fs.readFileSync(c.marcador, 'utf8'))?.versao === VERSAO_POT_PROVIDER;
  } catch { return false; }
}

/**
 * Instala o provider se faltar (só no layout do host, com
 * yt-dlp-bin/wrapper do lado do bot; Termux/pip não mexe).
 * Baixa fonte oficial da tag fixada, npm install + tsc numa pasta
 * temporária e só promove quando generate_once.js existe.
 * Falha mantém o play como estava e só tenta de novo em 6h.
 * Nunca toca em sessão/auth/dados.
 */
export async function garantirPotProvider(dir, {
  fetchImpl = fetch, execFileImpl = execFile, agora = Date.now(), plataforma = process.platform,
} = {}) {
  if (potProviderPronto(dir)) return { acao: 'pronto' };
  if (plataforma !== 'linux') return { acao: 'manter' };
  if (!fs.existsSync(path.join(dir, 'yt-dlp-bin')) && !fs.existsSync(path.join(dir, 'yt-dlp'))) {
    return { acao: 'manter' };
  }
  const check = path.join(dir, '.pot-provider-check');
  try {
    if (agora - fs.statSync(check).mtimeMs < INTERVALO_TENTATIVA_POT_MS) return { acao: 'aguardar' };
  } catch {}
  try { fs.writeFileSync(check, ''); } catch {}
  const rodar = (cmd, args, opts = {}) => new Promise((resolve, reject) => {
    execFileImpl(cmd, args, { timeout: 300000, maxBuffer: 8 * 1024 * 1024, ...opts },
      (erro, stdout, stderr) => (erro
        ? reject(new Error(String(stderr || erro.message || erro).split('\n').filter(Boolean).slice(-1)[0] || 'falhou'))
        : resolve(String(stdout || ''))));
  });
  const tmp = path.join(dir, `.pot-provider-tmp-${process.pid}`);
  try {
    fs.rmSync(tmp, { recursive: true, force: true });
    fs.mkdirSync(tmp, { recursive: true });
    const tarball = path.join(tmp, 'fonte.tgz');
    const res = await fetchImpl(
      `https://codeload.github.com/Brainicism/bgutil-ytdlp-pot-provider/tar.gz/refs/tags/${VERSAO_POT_PROVIDER}`,
      { signal: AbortSignal.timeout(120000) },
    );
    if (!res.ok || !res.body) throw new Error(`fonte HTTP ${res.status}`);
    await pipeline(Readable.fromWeb(res.body), fs.createWriteStream(tarball));
    await rodar('tar', ['xzf', tarball, '-C', tmp, '--strip-components=1'], { timeout: 60000 });
    const serverTmp = path.join(tmp, 'server');
    if (!fs.existsSync(path.join(serverTmp, 'package.json'))) throw new Error('fonte sem server/package.json');
    // Instalação completa (devDeps trazem typescript/@types pro
    // tsc; --omit=dev com pacotes extras não cria o .bin/tsc).
    await rodar('npm', ['install', '--no-audit', '--no-fund'], { cwd: serverTmp });
    await rodar(path.join(serverTmp, 'node_modules', '.bin', 'tsc'), [], { cwd: serverTmp, timeout: 180000 });
    if (!fs.existsSync(path.join(serverTmp, 'build', 'generate_once.js'))) throw new Error('build sem generate_once.js');
    // Plugin: os 3 .py oficiais da mesma tag, direto no layout
    // que o --plugin-dirs enxerga (<bot>/plugins/yt_dlp_plugins).
    const dirPlugin = path.join(dir, 'plugins', 'yt_dlp_plugins', 'extractor');
    fs.mkdirSync(dirPlugin, { recursive: true });
    for (const nome of ['getpot_bgutil.py', 'getpot_bgutil_http.py', 'getpot_bgutil_script.py']) {
      const r = await fetchImpl(
        `https://raw.githubusercontent.com/Brainicism/bgutil-ytdlp-pot-provider/${VERSAO_POT_PROVIDER}/plugin/yt_dlp_plugins/extractor/${nome}`,
        { signal: AbortSignal.timeout(60000) },
      );
      if (!r.ok) throw new Error(`plugin ${nome} HTTP ${r.status}`);
      fs.writeFileSync(path.join(dirPlugin, nome), Buffer.from(await r.arrayBuffer()));
    }
    const destino = path.join(dir, '.pot-provider');
    fs.rmSync(destino, { recursive: true, force: true });
    fs.mkdirSync(destino, { recursive: true });
    fs.renameSync(serverTmp, path.join(destino, 'server'));
    fs.writeFileSync(path.join(destino, 'pronto.json'),
      JSON.stringify({ versao: VERSAO_POT_PROVIDER, quando: agora }));
    return { acao: 'instalado', versao: VERSAO_POT_PROVIDER };
  } catch (e) {
    return { acao: 'falhou', erro: String(e?.message || e).slice(0, 180) };
  } finally {
    try { fs.rmSync(tmp, { recursive: true, force: true }); } catch {}
  }
}

/**
 * Fonte reserva via Invidious (real 28/12, diagnóstico 23:50):
 * IP do host no bot-check em TODOS os clientes do yt-dlp, cookies
 * mortos/rotacionados, SoundCloud DRM e Audius vazio — o Bloquinho
 * 3.0 só existia no YouTube e o play falhava honesto. A instância
 * pública abaixo busca o vídeo do IP DELA e entrega o áudio
 * proxied (local=true), então a reputação do IP do host não entra.
 * Provado aqui baixando o Bloquinho 3.0 inteiro (5.200.069 bytes,
 * 321s, m4a íntegro) sem cookies. Cobalt público foi testado e
 * descartado: túnel vazio (0 bytes) e o resto pede JWT/login.
 * PLAY_INVIDIOUS=0 desliga; PLAY_INVIDIOUS_INSTANCES troca a lista
 * (separadas por vírgula) sem precisar de update.
 */
export const INSTANCIAS_INVIDIOUS_PLAY = [
  'https://yt.chocolatemoo53.com',
  // Reservas da lista oficial (29/12): API desligada/401/desafio
  // daqui, mas a rota latest_version pode responder do host se a
  // primeira barrar o IP dele — cada uma falha rápido e o prazo
  // total do play continua guardando.
  'https://inv.nadeko.net',
  'https://invidious.nerdvpn.de',
  'https://invidious.tiekoetter.com',
];
const UA_INVIDIOUS_PLAY = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

/**
 * Companions da instância principal (real 29/12 00:09): o host
 * principal yt.chocolatemoo53.com devolveu HTTP 403 'forbidden'
 * pro IP do host do bot (meta E latest_version), mesmo a mesma
 * instância respondendo 200 daqui. Os companions yt-comp1..6
 * (listados no CSP da própria instância) servem
 * /companion/latest_version?id=&itag=&local=true em vhosts
 * separados — provado aqui baixando o Bloquinho 3.0 inteiro por
 * eles (5.200.069 bytes, 206 em pedaços, ftyp válido). Se o
 * bloqueio for só do vhost principal, essa rota salva o play sem
 * cookies novos. PLAY_INVIDIOUS_COMPANIONS troca a lista
 * (separadas por vírgula); =0 desliga.
 */
export const COMPANIONS_INVIDIOUS_PLAY = {
  'https://yt.chocolatemoo53.com': [1, 2, 3, 4, 5, 6]
    .map((i) => `https://yt-comp${i}.chocolatemoo53.com/companion`),
};

export function companionsInvidiousPlay(instancia, env = {}) {
  const cru = String(env.PLAY_INVIDIOUS_COMPANIONS ?? '');
  if (cru === '0') return [];
  if (cru.trim()) {
    return [...new Set(cru.split(',').map((s) => s.trim().replace(/\/+$/, ''))
      .filter((u) => /^https:\/\/[^\s/]+/i.test(u)))];
  }
  return COMPANIONS_INVIDIOUS_PLAY[String(instancia || '').replace(/\/+$/, '')] || [];
}

export function instanciasInvidiousPlay(env = {}) {
  if (String(env.PLAY_INVIDIOUS ?? '') === '0') return [];
  const cruas = String(env.PLAY_INVIDIOUS_INSTANCES || env.INVIDIOUS_INSTANCES || '')
    .split(',').map((s) => s.trim().replace(/\/+$/, '')).filter(Boolean);
  const lista = cruas.length ? cruas : INSTANCIAS_INVIDIOUS_PLAY;
  return [...new Set(lista.filter((u) => /^https:\/\/[^\s/]+/i.test(u)))];
}

/** Áudio ~128k (m4a preferido) ou vídeo mp4 até 720p dos formatos adaptativos. */
export function escolherFormatoInvidiousPlay(formatos = [], tipo = 'audio') {
  const lista = (Array.isArray(formatos) ? formatos : []).filter((f) => f && f.url);
  if (tipo === 'video') {
    const videos = lista.filter((f) => String(f.type || '').startsWith('video/mp4'))
      .map((f) => ({ f, altura: Number(String(f.qualityLabel || f.resolution || '').match(/(\d+)p/)?.[1]) || 0 }))
      .filter((x) => x.altura > 0 && x.altura <= 720)
      .sort((a, b) => b.altura - a.altura);
    if (!videos.length) return null;
    const { f, altura } = videos[0];
    return { url: f.url, ext: '.mp4', altura, total: Number(f.clen) || 0 };
  }
  const audios = lista.filter((f) => String(f.type || '').startsWith('audio/'))
    .map((f) => {
      const mp4 = String(f.type).startsWith('audio/mp4');
      const bitrate = Number(f.bitrate) || 0;
      // Perto de 128k sem estourar: WhatsApp aceita e não pesa.
      const nota = Math.abs(bitrate - 128000) + (bitrate > 170000 ? 200000 : 0) + (mp4 ? 0 : 15000);
      return { f, mp4, bitrate, nota };
    })
    .sort((a, b) => a.nota - b.nota);
  if (!audios.length) return null;
  const { f, mp4, bitrate } = audios[0];
  return { url: f.url, ext: mp4 ? '.m4a' : '.webm', bitrate, total: Number(f.clen) || 0 };
}

function magicConfereInvidious(buf, ext) {
  if (!buf || buf.length < 12) return false;
  if (ext === '.webm') return buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3;
  if (ext === '.mp3') return buf.slice(0, 3).toString('latin1') === 'ID3' || (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0);
  // mp4/m4a: caixa ftyp logo no começo.
  return buf.slice(4, 8).toString('latin1') === 'ftyp';
}

/**
 * Download em pedaços de 1 MB com Range: a conexão do proxy cai no
 * meio do arquivo (provado: 4,19 MB de 5,2 MB e socket fechado),
 * então cada pedaço tem retry próprio e o total confere no fim.
 * Sem Range o proxy também exige o Referer do player (sem ele: 403).
 */
async function baixarPedaçosInvidiousPlay(url, { instancia, videoId, total, fetchImpl, prazo, onProgresso }) {
  const cabecalhos = { 'user-agent': UA_INVIDIOUS_PLAY, referer: `${instancia}/watch?v=${videoId}` };
  const restante = () => prazo - Date.now();
  if (!total) {
    const res = await fetchImpl(url, { headers: cabecalhos, signal: AbortSignal.timeout(Math.max(5000, Math.min(90000, restante()))) });
    if (!res.ok) throw new Error(`invidious download HTTP ${res.status}`);
    return Buffer.from(await res.arrayBuffer());
  }
  const PEDACO = 1024 * 1024;
  const partes = [];
  let recebido = 0;
  while (recebido < total) {
    if (restante() < 5000) throw new Error('invidious timeout (prazo do play)');
    const fim = Math.min(total - 1, recebido + PEDACO - 1);
    let pedaco = null;
    let ultimoErro = null;
    for (let tentativa = 0; tentativa < 4 && !pedaco; tentativa++) {
      try {
        const res = await fetchImpl(url, {
          headers: { ...cabecalhos, range: `bytes=${recebido}-${fim}` },
          signal: AbortSignal.timeout(Math.max(5000, Math.min(60000, restante()))),
        });
        const buf = Buffer.from(await res.arrayBuffer());
        if (res.status === 206 && buf.length > 0) pedaco = buf;
        else if (res.status === 200 && recebido === 0 && buf.length >= total) pedaco = buf;
        else ultimoErro = new Error(`invidious download HTTP ${res.status} (${buf.length} bytes)`);
      } catch (e) { ultimoErro = e; }
    }
    if (!pedaco) throw ultimoErro || new Error('invidious download falhou');
    partes.push(pedaco);
    recebido += pedaco.length;
    if (onProgresso && total > 0) {
      try { onProgresso(Math.min(100, Math.floor(recebido / total * 100))); } catch {}
    }
    if (pedaco.length > total) break;
  }
  const buf = Buffer.concat(partes);
  if (buf.length < total) throw new Error(`invidious download incompleto (${buf.length}/${total})`);
  return buf.subarray(0, total);
}

/**
 * Meta da instância com retry: real 29/12 00:02 a fonte caiu em
 * ~2s no host (meta uma vez só, sem retry) e sobrou SoundCloud DRM
 * + Audius vazio. Erro HTTP guarda o corpo curto (a instância
 * devolve {"error":...} ou página de desafio) pro diagnóstico
 * dizer a causa em vez de só 'outro'.
 */
async function metaInvidiousPlay(instancia, id, { fetchImpl, prazo }) {
  let ultimoErro = null;
  for (let tentativa = 0; tentativa < 3; tentativa++) {
    if (prazo - Date.now() < 8000) throw new Error('invidious timeout (prazo do play)');
    if (tentativa) await new Promise((r) => setTimeout(r, tentativa * 900));
    try {
      const resMeta = await fetchImpl(`${instancia}/api/v1/videos/${id}?local=true`, {
        headers: {
          'user-agent': UA_INVIDIOUS_PLAY,
          accept: 'application/json',
          'accept-language': 'pt-BR,pt;q=0.9,en;q=0.8',
          referer: `${instancia}/watch?v=${id}`,
        },
        signal: AbortSignal.timeout(Math.max(5000, Math.min(20000, prazo - Date.now()))),
      });
      if (!resMeta.ok) {
        let corpo = '';
        try { corpo = String(await resMeta.text()).replace(/\s+/g, ' ').slice(0, 120); } catch {}
        throw new Error(`invidious meta HTTP ${resMeta.status}${corpo ? ` ${corpo}` : ''}`);
      }
      const meta = await resMeta.json();
      if (!meta?.title) {
        throw new Error(`invidious meta sem título${meta?.error ? `: ${String(meta.error).slice(0, 120)}` : ''}`);
      }
      return meta;
    } catch (e) {
      ultimoErro = e;
      // 4xx de verdade (401/403/404) não melhora repetindo na mesma
      // instância: cai direto pra rota latest_version dela.
      if (/meta HTTP 4\d\d/.test(String(e?.message || e))) break;
    }
  }
  throw ultimoErro || new Error('invidious meta falhou');
}

/**
 * Rota sem API: /latest_version?id=&itag=&local=true redireciona
 * pro companion da instância, que entrega o arquivo proxied
 * (provado aqui: itag 140, 206 em pedaço de 1 MB, ftyp válido).
 * Se a API barrar o IP do host mas o proxy aceitar, essa rota
 * salva o play. Título/canal vêm de quem chamou (card), porque
 * essa rota não devolve meta — o id é o mesmo do card.
 */
async function baixarLatestVersionInvidiousPlay(instancia, id, { base, tipo, fetchImpl, prazo, onProgresso, refererBase = instancia }) {
  const itags = tipo === 'video'
    ? [{ itag: 22, ext: '.mp4' }, { itag: 18, ext: '.mp4' }]
    : [{ itag: 140, ext: '.m4a' }, { itag: 251, ext: '.webm' }];
  let ultimoErro = null;
  for (const { itag, ext } of itags) {
    try {
      if (prazo - Date.now() < 10000) throw new Error('invidious timeout (prazo do play)');
      const url = `${instancia}/latest_version?id=${id}&itag=${itag}&local=true`;
      const cabecalhos = { 'user-agent': UA_INVIDIOUS_PLAY, referer: `${refererBase}/watch?v=${id}` };
      const res = await fetchImpl(url, {
        headers: { ...cabecalhos, range: 'bytes=0-1048575' },
        signal: AbortSignal.timeout(Math.max(5000, Math.min(30000, prazo - Date.now()))),
      });
      const primeiro = Buffer.from(await res.arrayBuffer());
      if (!res.ok || primeiro.length === 0) {
        throw new Error(`invidious latest HTTP ${res.status} (${primeiro.length} bytes)`);
      }
      if (!magicConfereInvidious(primeiro, ext)) {
        throw new Error(`invidious latest arquivo inválido (${primeiro.length} bytes)`);
      }
      // Total: content-range da resposta ou clen da URL final
      // (companion). Sem total, o primeiro pedaço só vale se a
      // resposta foi 200 com o arquivo inteiro.
      const faixa = String(res.headers?.get?.('content-range') || '').match(/\/(\d+)\s*$/);
      const clen = String(res.url || '').match(/[?&]clen=(\d+)/);
      const total = Number(faixa?.[1] || clen?.[1]) || 0;
      let buf = primeiro;
      if (total && primeiro.length < total) {
        const resto = await baixarPedaçosInvidiousPlay(res.url || url, {
          instancia: refererBase, videoId: id, total, fetchImpl, prazo, onProgresso,
        });
        buf = resto;
      } else if (!total && res.status === 206) {
        throw new Error('invidious latest sem tamanho total');
      }
      if (buf.length <= 10240 || !magicConfereInvidious(buf, ext)) {
        throw new Error(`invidious latest arquivo inválido (${buf.length} bytes)`);
      }
      const arquivo = `${base}${ext}`;
      fs.writeFileSync(`${arquivo}.part`, buf);
      fs.renameSync(`${arquivo}.part`, arquivo);
      return { arquivo, ext };
    } catch (e) { ultimoErro = e; }
  }
  throw ultimoErro || new Error('invidious latest falhou');
}

/**
 * Baixa o MESMO vídeo (pelo id do card) via instância Invidious.
 * Escreve `${base}<ext>` e devolve título/canal/duração/thumb da
 * própria instância — quem chama confere o título antes de enviar,
 * igual às outras fontes. Por instância tenta a API (meta com
 * retry) e, se ela barrar, a rota latest_version sem API.
 * Qualquer falha lança com o detalhe de TODAS as rotas, pra
 * próxima fonte (SoundCloud/Audius) continuar e o diagnóstico
 * mostrar a causa de verdade.
 */
/**
 * Companions: sonda curta em paralelo pra achar vhost vivo sem
 * baixar o arquivo de todos; download inteiro só do vencedor.
 */
async function baixarCompanionsInvidiousPlay(companions, instancia, id, { base, tipo, fetchImpl, prazo, onProgresso }) {
  // Sonda de 1 KB em paralelo (não baixa o arquivo 6x): quem
  // responder 206/200 com magic válido entra na fila, na ordem
  // em que respondeu; o download inteiro vai só pro primeiro
  // que entregar, os outros só se ele cair no meio.
  const itagSonda = tipo === 'video' ? 22 : 140;
  const extSonda = tipo === 'video' ? '.mp4' : '.m4a';
  const sondas = await Promise.allSettled(companions.map(async (companion) => {
    const res = await fetchImpl(`${companion}/latest_version?id=${id}&itag=${itagSonda}&local=true`, {
      headers: {
        'user-agent': UA_INVIDIOUS_PLAY,
        referer: `${instancia}/watch?v=${id}`,
        range: 'bytes=0-1023',
      },
      signal: AbortSignal.timeout(Math.max(5000, Math.min(12000, prazo - Date.now()))),
    });
    const buf = Buffer.from(await res.arrayBuffer());
    if (!res.ok || !magicConfereInvidious(buf, extSonda)) {
      throw new Error(`companion sonda HTTP ${res.status} (${buf.length} bytes)`);
    }
    return companion;
  }));
  const vivos = sondas.filter((r) => r.status === 'fulfilled').map((r) => r.value);
  const erros = sondas.map((r, i) => (r.status === 'rejected'
    ? `${String(companions[i]).replace(/^https:\/\//, '')} ${textoErroPlay(r.reason)}`
    : null)).filter(Boolean);
  for (const companion of vivos) {
    try {
      if (prazo - Date.now() < 10000) throw new Error('invidious timeout (prazo do play)');
      const { arquivo, ext } = await baixarLatestVersionInvidiousPlay(companion, id, {
        base, tipo, fetchImpl, prazo, onProgresso, refererBase: instancia,
      });
      return { arquivo, ext, companion };
    } catch (e) {
      erros.push(`${String(companion).replace(/^https:\/\//, '')} ${textoErroPlay(e)}`);
    }
  }
  throw new Error(erros.join(' | ') || 'companions sem resposta');
}

export async function baixarInvidiousPlay({
  videoId, base, tipo = 'audio', instancias = INSTANCIAS_INVIDIOUS_PLAY,
  fetchImpl = fetch, execFileImpl = execFile, prazo = Date.now() + 120000, onProgresso = null,
  tituloEsperado = '', canalEsperado = '', duracaoEsperada = 0, env = {},
} = {}) {
  const id = String(videoId || '').trim();
  if (!/^[A-Za-z0-9_-]{6,}$/.test(id)) throw new Error('invidious sem id do vídeo');
  if (!instancias?.length) throw new Error('invidious desligado');
  const erros = [];
  for (const instancia of instancias) {
    const host = instancia.replace(/^https:\/\//, '');
    try {
      const restante = () => prazo - Date.now();
      if (restante() < 10000) throw new Error('invidious timeout (prazo do play)');
      const meta = await metaInvidiousPlay(instancia, id, { fetchImpl, prazo });
      const formatoAudio = escolherFormatoInvidiousPlay(meta.adaptiveFormats, 'audio');
      if (!formatoAudio) throw new Error('invidious sem formato de áudio');
      const baixar = (formato) => baixarPedaçosInvidiousPlay(formato.url, {
        instancia, videoId: id, total: formato.total, fetchImpl, prazo, onProgresso,
      });
      let arquivo; let ext;
      if (tipo === 'video') {
        const formatoVideo = escolherFormatoInvidiousPlay(meta.adaptiveFormats, 'video');
        if (!formatoVideo) throw new Error('invidious sem formato de vídeo');
        const bufVideo = await baixar(formatoVideo);
        const bufAudio = await baixar(formatoAudio);
        if (!magicConfereInvidious(bufVideo, '.mp4') || !magicConfereInvidious(bufAudio, formatoAudio.ext)) {
          throw new Error('invidious arquivo inválido');
        }
        const tmpVideo = `${base}.invidious-video.mp4`;
        const tmpAudio = `${base}.invidious-audio${formatoAudio.ext}`;
        arquivo = `${base}.mp4`; ext = '.mp4';
        try {
          fs.writeFileSync(tmpVideo, bufVideo);
          fs.writeFileSync(tmpAudio, bufAudio);
          await new Promise((resolve, reject) => {
            execFileImpl('ffmpeg', ['-y', '-i', tmpVideo, '-i', tmpAudio, '-c', 'copy', '-movflags', '+faststart', arquivo],
              { timeout: Math.max(10000, Math.min(90000, restante())) },
              (erro) => (erro ? reject(new Error('invidious ffmpeg merge falhou')) : resolve()));
          });
        } finally {
          try { fs.unlinkSync(tmpVideo); } catch {}
          try { fs.unlinkSync(tmpAudio); } catch {}
        }
        if (!fs.existsSync(arquivo) || fs.statSync(arquivo).size <= 10240) throw new Error('invidious vídeo vazio');
      } else {
        const buf = await baixar(formatoAudio);
        if (buf.length <= 10240 || !magicConfereInvidious(buf, formatoAudio.ext)) {
          throw new Error(`invidious arquivo inválido (${buf.length} bytes)`);
        }
        ext = formatoAudio.ext;
        arquivo = `${base}${ext}`;
        fs.writeFileSync(`${arquivo}.part`, buf);
        fs.renameSync(`${arquivo}.part`, arquivo);
      }
      const thumb = (meta.videoThumbnails || []).find((t) => t.quality === 'maxres')?.url
        || (meta.videoThumbnails || []).find((t) => t.quality === 'high')?.url
        || `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
      return {
        arquivo, ext, titulo: meta.title, canal: meta.author || '',
        duracao: Number(meta.lengthSeconds) || 0, thumb, instancia,
      };
    } catch (eMeta) {
      erros.push(`${host} ${textoErroPlay(eMeta)}`);
    }
    // API barrou/falhou nesta instância: mesma instância, rota
    // latest_version sem API, antes de desistir dela.
    try {
      if (prazo - Date.now() < 10000) throw new Error('invidious timeout (prazo do play)');
      const { arquivo, ext } = await baixarLatestVersionInvidiousPlay(instancia, id, {
        base, tipo, fetchImpl, prazo, onProgresso,
      });
      return {
        arquivo, ext,
        titulo: tituloEsperado || '', canal: canalEsperado || '',
        duracao: Number(duracaoEsperada) || 0,
        thumb: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`, instancia,
      };
    } catch (eLatest) {
      erros.push(`${host} ${textoErroPlay(eLatest)}`);
    }
    // Vhost principal barrando o IP do host (403 real 29/12):
    // companions da instância em vhosts separados, em paralelo.
    const companions = companionsInvidiousPlay(instancia, env);
    if (companions.length) {
      try {
        if (prazo - Date.now() < 10000) throw new Error('invidious timeout (prazo do play)');
        const { arquivo, ext, companion } = await baixarCompanionsInvidiousPlay(
          companions, instancia, id, { base, tipo, fetchImpl, prazo, onProgresso },
        );
        return {
          arquivo, ext,
          titulo: tituloEsperado || '', canal: canalEsperado || '',
          duracao: Number(duracaoEsperada) || 0,
          thumb: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
          instancia: companion,
        };
      } catch (eComp) {
        erros.push(textoErroPlay(eComp));
      }
    }
  }
  // Cada rota resumida: sem isso o erro da primeira instância
  // (meta 403) comia o espaço e o resultado dos companions e das
  // outras instâncias nunca aparecia no diagnóstico (real
  // 29/12 00:20, historico cortado em 'yt.chocolatemo...').
  throw new Error(`invidious falhou: ${erros.map((e) => e.slice(0, 150)).join(' | ').slice(0, 900)}`);
}

/**
 * Fonte reserva via Cobalt (real 29/12 00:20): yt-dlp inteiro no
 * bot-check, Invidious principal E companions em HTTP 403 pro IP
 * do host, SoundCloud DRM, Audius vazio. A instância comunitária
 * abaixo busca do IP DELA e entrega o arquivo pelo túnel dela —
 * provado aqui com o Bloquinho 3.0 inteiro: áudio 'best'
 * 5.489.374 bytes/321s e vídeo 720p h264 6.623.956 bytes/321s,
 * sem cookies. audioFormat 'best' de propósito: 'mp3' exige
 * transcodificação na instância e o túnel já voltou vazio.
 * Real 29/12 13:35: a única instância caiu (túnel 200 com
 * 0 bytes, depois timeout) e queimou 65s repetindo nela.
 * Agora a lista padrão tem rotação rápida (1 tentativa por
 * instância, primeiro-byte em 10s): liubquanti (salvou o
 * Bloquinho), rue-cobalt.xenon.zone (v11.7.1, respondeu
 * error.api.youtube.login na sonda de 29/12 — sessão dela
 * pode voltar) e dwnld.nichind.dev (agregador que tenta 11
 * instâncias e falha rápido, ~7s). Instâncias com Turnstile
 * (kittycat/squair/qwkuns/canine) exigem token de navegador
 * e ficam fora. PLAY_COBALT=0 desliga;
 * PLAY_COBALT_INSTANCES troca a lista.
 */
export const INSTANCIAS_COBALT_PLAY = [
  'https://api.cobalt.liubquanti.click',
  'https://rue-cobalt.xenon.zone',
  'https://dwnld.nichind.dev',
];

export function instanciasCobaltPlay(env = {}) {
  if (String(env.PLAY_COBALT ?? '') === '0') return [];
  const cruas = String(env.PLAY_COBALT_INSTANCES || '')
    .split(',').map((s) => s.trim().replace(/\/+$/, '')).filter(Boolean);
  const lista = cruas.length ? cruas : INSTANCIAS_COBALT_PLAY;
  return [...new Set(lista.filter((u) => /^https:\/\/[^\s/]+/i.test(u)))];
}

function extCobaltPlay(filename, tipo) {
  const ext = String(filename || '').match(/\.(mp3|m4a|opus|ogg|webm|mp4)$/i)?.[1]?.toLowerCase();
  if (ext) return `.${ext}`;
  return tipo === 'video' ? '.mp4' : '.opus';
}

function magicCobaltPlay(buf, ext) {
  if (!buf || buf.length < 12) return false;
  if (ext === '.ogg' || ext === '.opus') {
    return buf.slice(0, 4).toString('latin1') === 'OggS';
  }
  return magicConfereInvidious(buf, ext);
}

// O Cobalt 'best' entrega Opus dentro de caixa WebM mas nomeia o
// arquivo .opus (real 29/12 00:26: baixou 100%, 5:21, e o WhatsApp
// recusou "algo errado com o arquivo" — mimetype audio/ogg num
// arquivo WebM). A extensão tem que vir dos magic bytes, não do
// nome: .webm de verdade cai no prepararAudioPlayRapido, que troca
// a caixa pra OGG (-c copy) antes de enviar.
function extRealCobaltPlay(buf, filename, tipo) {
  if (buf?.length >= 12) {
    if (magicConfereInvidious(buf, '.webm')) return '.webm';
    if (buf.slice(0, 4).toString('latin1') === 'OggS') return '.ogg';
    if (buf.slice(4, 8).toString('latin1') === 'ftyp') return tipo === 'video' ? '.mp4' : '.m4a';
    if (buf.slice(0, 3).toString('latin1') === 'ID3'
      || (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0)) return '.mp3';
  }
  return extCobaltPlay(filename, tipo);
}

/**
 * Download de reserva com primeiro-byte rápido: túnel que abre
 * mas não entrega nada (real 29/12 13:35: HTTP 200, 0 bytes,
 * depois timeout de 65s na única instância) é abortado em
 * ~10s e a rotação pula pra próxima, sem queimar o orçamento
 * da escada. Teto de tamanho protege a memória do host.
 */
async function baixarArquivoReservaPlay(url, { fetchImpl, prazo, rotulo, tetoBytes = 80 * 1024 * 1024 }) {
  const ctrl = new AbortController();
  const restante = Math.max(5000, prazo - Date.now());
  const timerTotal = setTimeout(() => ctrl.abort(new Error(`${rotulo} timeout`)), Math.min(90000, restante));
  try {
    const res = await fetchImpl(url, {
      headers: { 'user-agent': UA_INVIDIOUS_PLAY },
      signal: ctrl.signal,
    });
    if (!res.ok) {
      try { await res.arrayBuffer(); } catch {}
      throw new Error(`${rotulo} arquivo HTTP ${res.status}`);
    }
    if (!res.body?.getReader) {
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length > tetoBytes) throw new Error(`${rotulo} arquivo grande demais (${buf.length} bytes)`);
      return buf;
    }
    const reader = res.body.getReader();
    const pedacos = [];
    let total = 0;
    let primeiro = true;
    for (;;) {
      let timerPrimeiro = null;
      const leitura = reader.read();
      const resultado = primeiro
        ? await Promise.race([
          leitura,
          new Promise((_, reject) => {
            timerPrimeiro = setTimeout(() => {
              ctrl.abort(new Error(`${rotulo} túnel sem bytes`));
              reject(new Error(`${rotulo} túnel sem bytes (0 bytes em 10s)`));
            }, Math.min(10000, Math.max(3000, prazo - Date.now())));
          }),
        ]).finally(() => clearTimeout(timerPrimeiro))
        : await leitura;
      primeiro = false;
      if (resultado.done) break;
      total += resultado.value.length;
      if (total > tetoBytes) {
        ctrl.abort(new Error(`${rotulo} arquivo grande demais`));
        throw new Error(`${rotulo} arquivo grande demais (${total} bytes)`);
      }
      pedacos.push(Buffer.from(resultado.value));
    }
    return Buffer.concat(pedacos);
  } finally {
    clearTimeout(timerTotal);
  }
}

export async function baixarCobaltPlay({
  videoId, base, tipo = 'audio', instancias = INSTANCIAS_COBALT_PLAY,
  fetchImpl = fetch, prazo = Date.now() + 120000,
  tituloEsperado = '', canalEsperado = '', duracaoEsperada = 0,
} = {}) {
  const id = String(videoId || '').trim();
  if (!/^[A-Za-z0-9_-]{6,}$/.test(id)) throw new Error('cobalt sem id do vídeo');
  if (!instancias?.length) throw new Error('cobalt desligado');
  const erros = [];
  // Rotação rápida (real 29/12 13:35): UMA tentativa por
  // instância. 0 bytes/timeout/login/JWT pula direto pra
  // próxima — repetir na mesma instância morta queimou 65s
  // do prazo e a música falhou com reserva viva do lado.
  for (const instancia of instancias) {
    const host = instancia.replace(/^https:\/\//, '');
    const t0 = Date.now();
    try {
      if (prazo - Date.now() < 12000) throw new Error('cobalt timeout (prazo do play)');
      const res = await fetchImpl(`${instancia}/`, {
        method: 'POST',
        headers: {
          'user-agent': UA_INVIDIOUS_PLAY,
          'content-type': 'application/json',
          accept: 'application/json',
        },
        body: JSON.stringify({
          url: `https://www.youtube.com/watch?v=${id}`,
          downloadMode: tipo === 'video' ? 'auto' : 'audio',
          audioFormat: 'best',
          videoQuality: '720',
          youtubeVideoCodec: 'h264',
        }),
        signal: AbortSignal.timeout(Math.max(5000, Math.min(12000, prazo - Date.now()))),
      });
      const dados = await res.json().catch(() => null);
      if (!res.ok || !dados?.url) {
        const codigo = dados?.error?.code || dados?.code || dados?.status || `HTTP ${res.status}`;
        throw new Error(`cobalt ${codigo}`);
      }
      const buf = await baixarArquivoReservaPlay(dados.url, {
        fetchImpl, prazo, rotulo: 'cobalt',
        tetoBytes: tipo === 'video' ? 160 * 1024 * 1024 : 80 * 1024 * 1024,
      });
      const ext = extRealCobaltPlay(buf, dados.filename, tipo);
      if (buf.length <= 10240 || !magicCobaltPlay(buf, ext)) {
        throw new Error(`cobalt arquivo inválido (${buf.length} bytes)`);
      }
      const arquivo = `${base}${ext}`;
      fs.writeFileSync(`${arquivo}.part`, buf);
      fs.renameSync(`${arquivo}.part`, arquivo);
      return {
        arquivo, ext,
        titulo: tituloEsperado || String(dados.filename || '').replace(/\.[^.]+$/, ''),
        canal: canalEsperado || '',
        duracao: Number(duracaoEsperada) || 0,
        thumb: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
        instancia,
      };
    } catch (e) {
      erros.push(`${host} ${textoErroPlay(e)} (${Math.round((Date.now() - t0) / 1000)}s)`);
      if (/timeout \(prazo/.test(String(e?.message || e))) break;
    }
  }
  throw new Error(`cobalt falhou: ${erros.map((e) => e.slice(0, 150)).join(' | ').slice(0, 700)}`);
}

/**
 * Fonte reserva via Piped (29/12): instâncias públicas da lista
 * oficial do TeamPiped. Sonda de meta em PARALELO em todas —
 * quem responder com título/duração conferindo com o card e
 * stream de áudio entra; download inteiro só do vencedor.
 * Instância com IP bloqueado pelo YouTube responde 500 rápido
 * e não queima orçamento; a lista é trocável sem update
 * (PLAY_PIPED_INSTANCES) e PLAY_PIPED=0 desliga.
 */
export const INSTANCIAS_PIPED_PLAY = [
  'https://pipedapi.ducks.party',
  'https://api.piped.private.coffee',
  'https://pipedapi.leptons.xyz',
  'https://pipedapi.kavin.rocks',
  'https://piped-api.codespace.cz',
  'https://pipedapi.nosebs.ru',
  'https://pipedapi.drgns.space',
  'https://pipedapi.owo.si',
  'https://pipedapi.darkness.services',
  'https://pipedapi.orangenet.cc',
  'https://piped-api.privacy.com.de',
  'https://api.piped.yt',
];

export function instanciasPipedPlay(env = {}) {
  if (String(env.PLAY_PIPED ?? '') === '0') return [];
  const cruas = String(env.PLAY_PIPED_INSTANCES || '')
    .split(',').map((s) => s.trim().replace(/\/+$/, '')).filter(Boolean);
  const lista = cruas.length ? cruas : INSTANCIAS_PIPED_PLAY;
  return [...new Set(lista.filter((u) => /^https:\/\/[^\s/]+/i.test(u)))];
}

function tituloReservaConferePlay(tituloEsperado, titulo, canal) {
  if (!tituloEsperado) return true;
  const esperado = normalizarBuscaPlay(tituloEsperado).split(' ').filter((t) => t.length > 1);
  if (!esperado.length) return true;
  const achado = new Set(normalizarBuscaPlay(`${titulo || ''} ${canal || ''}`).split(' '));
  const hits = esperado.filter((t) => achado.has(t)).length;
  return hits >= Math.ceil(esperado.length * 0.7);
}

function extPipedPlay(stream, tipo) {
  const mime = String(stream?.mimeType || '').toLowerCase();
  if (mime.includes('webm')) return '.webm';
  if (mime.includes('mp4') || mime.includes('m4a')) return tipo === 'video' ? '.mp4' : '.m4a';
  if (mime.includes('ogg') || mime.includes('opus')) return '.ogg';
  if (mime.includes('mpeg') || mime.includes('mp3')) return '.mp3';
  return tipo === 'video' ? '.mp4' : '.m4a';
}

export async function baixarPipedPlay({
  videoId, base, tipo = 'audio', instancias = INSTANCIAS_PIPED_PLAY,
  fetchImpl = fetch, execFileImpl = execFile, prazo = Date.now() + 120000,
  tituloEsperado = '', canalEsperado = '', duracaoEsperada = 0,
} = {}) {
  const id = String(videoId || '').trim();
  if (!/^[A-Za-z0-9_-]{6,}$/.test(id)) throw new Error('piped sem id do vídeo');
  if (!instancias?.length) throw new Error('piped desligado');
  const timeoutSonda = Math.max(4000, Math.min(12000, prazo - Date.now()));
  const sondas = await Promise.allSettled(instancias.map(async (instancia) => {
    const res = await fetchImpl(`${instancia}/streams/${id}`, {
      headers: { 'user-agent': UA_INVIDIOUS_PLAY, accept: 'application/json' },
      signal: AbortSignal.timeout(timeoutSonda),
    });
    const dados = await res.json().catch(() => null);
    if (!res.ok || !dados?.title) {
      const causa = String(dados?.error || dados?.message || `HTTP ${res.status}`).replace(/\s+/g, ' ').slice(0, 90);
      throw new Error(`piped ${causa}`);
    }
    if (!tituloReservaConferePlay(tituloEsperado, dados.title, dados.uploader)) {
      throw new Error(`piped título não confere (${String(dados.title).slice(0, 60)})`);
    }
    const dur = Number(dados.duration) || 0;
    if (duracaoEsperada && dur && Math.abs(dur - Number(duracaoEsperada)) > 30) {
      throw new Error(`piped duração não confere (${dur}s x ${duracaoEsperada}s)`);
    }
    const audios = (dados.audioStreams || []).filter((a) => a?.url);
    if (!audios.length) throw new Error('piped sem stream de áudio');
    // Stream proxied pela instância (host dela) antes do
    // googlevideo direto, que barra IP de datacenter.
    const proxied = (a) => { try { return new URL(a.url).host === new URL(instancia).host ? 0 : 1; } catch { return 1; } };
    const audio = [...audios].sort((a, b) => proxied(a) - proxied(b)
      || Math.abs((a.bitrate || 0) - 128000) - Math.abs((b.bitrate || 0) - 128000))[0];
    let video = null;
    if (tipo === 'video') {
      const videos = (dados.videoStreams || []).filter((v) => v?.url && !v.videoOnly === false);
      video = [...(dados.videoStreams || [])].filter((v) => v?.url)
        .sort((a, b) => proxied(a) - proxied(b)
          || Math.abs((parseInt(a.quality, 10) || 0) - 720) - Math.abs((parseInt(b.quality, 10) || 0) - 720))[0] || null;
      if (!video) throw new Error('piped sem stream de vídeo');
    }
    return { instancia, dados, audio, video };
  }));
  const erros = sondas.map((r, i) => (r.status === 'rejected'
    ? `${instancias[i].replace(/^https:\/\//, '')} ${textoErroPlay(r.reason)}`
    : null)).filter(Boolean);
  const vivos = sondas.filter((r) => r.status === 'fulfilled').map((r) => r.value);
  for (const vivo of vivos) {
    const host = vivo.instancia.replace(/^https:\/\//, '');
    try {
      if (prazo - Date.now() < 12000) throw new Error('piped timeout (prazo do play)');
      const bufAudio = await baixarArquivoReservaPlay(vivo.audio.url, {
        fetchImpl, prazo, rotulo: 'piped', tetoBytes: 80 * 1024 * 1024,
      });
      const extAudio = extRealCobaltPlay(bufAudio, '', 'audio');
      if (bufAudio.length <= 10240 || !magicCobaltPlay(bufAudio, extAudio)) {
        throw new Error(`piped arquivo inválido (${bufAudio.length} bytes)`);
      }
      let arquivo; let ext;
      if (tipo === 'video') {
        const bufVideo = await baixarArquivoReservaPlay(vivo.video.url, {
          fetchImpl, prazo, rotulo: 'piped', tetoBytes: 160 * 1024 * 1024,
        });
        if (bufVideo.length <= 10240 || !magicConfereInvidious(bufVideo, '.mp4')) {
          throw new Error(`piped vídeo inválido (${bufVideo.length} bytes)`);
        }
        const tmpVideo = `${base}.piped-video.mp4`;
        const tmpAudio = `${base}.piped-audio${extAudio}`;
        arquivo = `${base}.mp4`; ext = '.mp4';
        try {
          fs.writeFileSync(tmpVideo, bufVideo);
          fs.writeFileSync(tmpAudio, bufAudio);
          await new Promise((resolve, reject) => {
            execFileImpl('ffmpeg', ['-y', '-i', tmpVideo, '-i', tmpAudio, '-c', 'copy', '-movflags', '+faststart', arquivo],
              { timeout: Math.max(10000, Math.min(90000, prazo - Date.now())) },
              (erro) => (erro ? reject(new Error('piped ffmpeg merge falhou')) : resolve()));
          });
        } finally {
          try { fs.unlinkSync(tmpVideo); } catch {}
          try { fs.unlinkSync(tmpAudio); } catch {}
        }
        if (!fs.existsSync(arquivo) || fs.statSync(arquivo).size <= 10240) throw new Error('piped vídeo vazio');
      } else {
        ext = extAudio;
        arquivo = `${base}${ext}`;
        fs.writeFileSync(`${arquivo}.part`, bufAudio);
        fs.renameSync(`${arquivo}.part`, arquivo);
      }
      return {
        arquivo, ext,
        titulo: vivo.dados.title, canal: vivo.dados.uploader || canalEsperado || '',
        duracao: Number(vivo.dados.duration) || Number(duracaoEsperada) || 0,
        thumb: vivo.dados.thumbnailUrl || `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
        instancia: vivo.instancia,
      };
    } catch (e) {
      erros.push(`${host} ${textoErroPlay(e)}`);
      if (/timeout \(prazo/.test(String(e?.message || e))) break;
    }
  }
  throw new Error(`piped falhou: ${erros.map((e) => e.slice(0, 130)).join(' | ').slice(0, 900)}`);
}
