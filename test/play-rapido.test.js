import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  chaveCachePlay, acharCachePlay, registrarCachePlay, apagarCachePlay, podarCachePlay,
  argsComunsPlayRapido, argsFormatoPlayRapido, extrairProgressoPlay,
  tentativasDownloadPlay, erroPermanenteDownloadPlay,
  configDownloadPlay, resumirErroPlay, textoErroPlay, classificarErroPlay,
  deveEditarProgressoPlay, textoProgressoPlay, tamanhoEstimadoAudio,
  decisaoAtualizarYtDlp, atualizarYtDlpSeVelho,
  erroBotCheckPlay, erroCookiesInvalidosPlay, termosBuscaSoundCloud,
  garantirPotProvider, potProviderPronto, caminhosPotProvider,
  instanciasInvidiousPlay, escolherFormatoInvidiousPlay, baixarInvidiousPlay,
  instanciasCobaltPlay, baixarCobaltPlay,
  instanciasPipedPlay, baixarPipedPlay,
} from '../play-rapido.js';

function dirTmp() { return fs.mkdtempSync(path.join(os.tmpdir(), 'sants-play-')); }

test('cache: link curto/longo e busca com acento caem na mesma música', () => {
  assert.equal(
    chaveCachePlay('https://youtu.be/abcDEF12345?si=x'),
    chaveCachePlay('https://www.youtube.com/watch?v=abcDEF12345&t=9'),
  );
  assert.equal(chaveCachePlay('Música Áudio Oficial!'), chaveCachePlay('musica'));
  assert.notEqual(chaveCachePlay('musica um'), chaveCachePlay('musica dois'));
});

test('cache: registra aliases sem copiar áudio e acha por título/busca/link', () => {
  const dir = dirTmp();
  const arquivo = 'abc.ogg';
  fs.writeFileSync(path.join(dir, arquivo), Buffer.alloc(4096, 1));
  registrarCachePlay(dir, arquivo, [
    'bloquinho mt vitorinha', 'E O MT - BLOQUINHO', 'https://youtu.be/abcDEF12345',
  ], { titulo: 'E O MT - BLOQUINHO', canal: 'MT' });
  for (const entrada of ['bloquinho mt vitorinha', 'e o mt bloquinho audio oficial', 'https://youtube.com/watch?v=abcDEF12345']) {
    const achado = acharCachePlay(dir, [entrada]);
    assert.equal(achado?.arquivo, arquivo);
    assert.equal(achado?.meta.titulo, 'E O MT - BLOQUINHO');
  }
  assert.equal(fs.readdirSync(dir).filter((f) => f.endsWith('.ogg')).length, 1);
  assert.equal(apagarCachePlay(dir, ['bloquinho mt vitorinha']), true);
  assert.equal(acharCachePlay(dir, ['bloquinho mt vitorinha']), null);
});

test('cache antigo continua achado e poda remove órfão', () => {
  const dir = dirTmp();
  const chave = chaveCachePlay('musica antiga');
  fs.writeFileSync(path.join(dir, `${chave}.m4a`), Buffer.alloc(4096, 2));
  fs.writeFileSync(path.join(dir, `${chave}.json`), JSON.stringify({ titulo: 'Antiga' }));
  assert.equal(acharCachePlay(dir, ['musica antiga'])?.meta.titulo, 'Antiga');
  registrarCachePlay(dir, `${chave}.m4a`, ['musica antiga'], { titulo: 'Antiga' });
  assert.equal(podarCachePlay(dir, { maxArquivos: 0 }), 1);
  assert.equal(acharCachePlay(dir, ['musica antiga']), null);
});

test('formato rápido: áudio direto Opus/M4A até 112k, sem MP3 nem -x', () => {
  const args = argsFormatoPlayRapido();
  assert.match(args.join(' '), /acodec=opus.*abr<=112/);
  assert.match(args.join(' '), /ext=m4a.*abr<=112/);
  assert.doesNotMatch(args.join(' '), /mp3|^-x$| --audio-format/);
  const comum = argsComunsPlayRapido();
  assert.ok(comum.includes('--concurrent-fragments'));
  assert.ok(comum.includes('4'));
  assert.ok(!comum.includes('aria2c'));
  assert.ok(argsComunsPlayRapido({ aria2: true }).includes('aria2c'));
  assert.ok(tamanhoEstimadoAudio(180, 112) < tamanhoEstimadoAudio(180, 128));
});

test('progresso: preparando antes do %, edição no máximo a cada 1,2s', () => {
  assert.deepEqual(extrairProgressoPlay('[youtube] abc: Downloading webpage'), { fase: 'preparando', pct: null });
  assert.deepEqual(extrairProgressoPlay('download: 42.7%'), { fase: 'baixando', pct: 42 });
  assert.match(textoProgressoPlay('audio', null, 'preparando'), /preparando/);
  assert.equal(deveEditarProgressoPlay({ pct: 0, quando: 1000 }, 50, 1500), false);
  assert.equal(deveEditarProgressoPlay({ pct: 0, quando: 1000 }, 50, 2300), true);
  assert.equal(deveEditarProgressoPlay({ pct: 98, quando: 1000 }, 100, 1100), true);
});

test('benchmark mock: cache hit é ordens mais rápido que processo externo', () => {
  const dir = dirTmp();
  fs.writeFileSync(path.join(dir, 'hit.ogg'), Buffer.alloc(8192, 3));
  registrarCachePlay(dir, 'hit.ogg', ['musica repetida'], { titulo: 'Repetida' });
  const inicio = performance.now();
  for (let i = 0; i < 200; i++) assert.ok(acharCachePlay(dir, ['musica repetida']));
  const ms = performance.now() - inicio;
  assert.ok(ms < 1000, `200 cache hits levaram ${ms}ms`);
});

test('escada de download: clientes atuais 2026.12, sem ios/tv mortos', () => {
  const audio = tentativasDownloadPlay();
  assert.ok(audio.length >= 6);
  assert.match(audio[0].formato.join(' '), /acodec=opus/);
  assert.equal(audio[0].rotulo, 'audio-padrao');
  assert.doesNotMatch(audio[0].extra.join(' '), /player_client=/);
  const tudo = audio.map((t) => [...t.formato, ...t.extra].join(' ')).join('\n');
  assert.match(tudo, /player_client=tv_samsung,visionos/);
  assert.match(tudo, /player_client=mweb/);
  assert.match(tudo, /player_client=web_safari/);
  assert.match(tudo, /player_client=ios_producer/);
  assert.equal(audio.every((t) => t.extra.includes('--no-cookies')), true);
  assert.match(tudo, /player_client=android_vr/);
  assert.doesNotMatch(tudo, /player_client=(ios|tv)(,|\s|$)/);
  assert.match(tudo, /--no-cookies/);
  assert.match(tudo, /-f ba\/b/);
  assert.match(tudo, /--audio-format mp3/);
  const video = tentativasDownloadPlay({ tipo: 'video' });
  assert.ok(video.length >= 4);
  assert.match(video.map((t) => t.formato.join(' ')).join('\n'), /height<=720/);
  const sc = tentativasDownloadPlay({ soundcloud: true });
  assert.ok(sc.length >= 3);
  assert.doesNotMatch(sc.map((t) => t.extra.join(' ')).join('\n'), /player_client/);
});

test('config do host: cookies/provider/proxy por ambiente, sem vazar', () => {
  const cfg = configDownloadPlay({
    YTDLP_COOKIES_FILE: '/host/cookies.txt',
    YTDLP_POT_PROVIDER_URL: 'http://127.0.0.1:4416/',
    YTDLP_PROXY: 'http://user:senha@proxy:8080',
  });
  assert.equal(cfg.temCookies, true);
  assert.equal(cfg.temPot, true);
  assert.match(cfg.args.join(' '), /youtubepot-bgutilhttp:base_url=http:\/\/127\.0\.0\.1:4416/);
  assert.doesNotMatch(cfg.argsSemCookies.join(' '), /--cookies/);
  // Sem cookies de verdade: --no-cookies explicito vence o
  // --cookies que o wrapper do start.sh injeta antes dos args.
  assert.match(cfg.argsSemCookies.join(' '), /--no-cookies/);
  const audio = tentativasDownloadPlay({ config: cfg });
  // Login puro primeiro (botgate e antes do PO token), sem plugin.
  assert.equal(audio[0].rotulo, 'audio-padrao-cookies');
  assert.match(audio[0].extra.join(' '), /--cookies \/host\/cookies\.txt/);
  assert.doesNotMatch(audio[0].extra.join(' '), /youtubepot|plugin-dirs/);
  // mweb+PO e a terceira tentativa logada (e ultima).
  assert.equal(audio[2].rotulo, 'audio-mweb-pot');
  assert.match(audio[2].extra.join(' '), /player_client=mweb/);
  // No maximo 3 chamadas logadas por play: martelar o cookies.txt
  // rotaciona/mata a sessao.
  assert.equal(audio.filter((t) => t.extra.includes('--cookies')).length, 3);
  assert.match(audio.find((t) => t.rotulo === 'audio-padrao-sem-cookies').extra.join(' '), /--no-cookies/);
  for (const rotulo of ['audio-tv-samsung-visionos', 'audio-android-vr']) {
    const tentativa = audio.find((t) => t.rotulo === rotulo);
    assert.match(tentativa.extra.join(' '), /--no-cookies/, rotulo);
    assert.doesNotMatch(tentativa.extra.join(' '), /--cookies \/host/, rotulo);
  }
  assert.equal(configDownloadPlay({}).temPot, false);
  // Cookies puros: sem PO token/plugin, pra tentativa de login puro.
  assert.match(cfg.argsCookies.join(' '), /--cookies \/host\/cookies\.txt/);
  assert.doesNotMatch(cfg.argsCookies.join(' '), /youtubepot|plugin-dirs/);
  const rotulos = audio.map((t) => t.rotulo);
  for (const rotulo of ['audio-padrao-cookies', 'audio-web-embedded-cookies', 'audio-mweb-pot']) {
    assert.ok(rotulos.indexOf(rotulo) < rotulos.indexOf('audio-padrao-sem-cookies'), rotulo);
  }
  assert.match(audio.find((t) => t.rotulo === 'audio-web-embedded-cookies').extra.join(' '), /player_client=web_embedded/);
  // Reservas sem cookies incluem clientes nao tentados antes.
  for (const rotulo of ['audio-tv-samsung-visionos', 'audio-android-vr', 'audio-web-safari', 'audio-ios-producer', 'audio-mp3-padrao']) {
    const tentativa = audio.find((t) => t.rotulo === rotulo);
    assert.ok(tentativa, rotulo);
    assert.ok(tentativa.extra.includes('--no-cookies'), rotulo);
    assert.equal(tentativa.extra.includes('--cookies'), false, rotulo);
  }
  // Sem cookies a escada nao inventa tentativa logada e toda
  // tentativa leva --no-cookies (wrapper injeta o arquivo se existir).
  const semCookies = tentativasDownloadPlay({ config: configDownloadPlay({}) });
  assert.equal(semCookies.some((t) => t.extra.includes('--cookies')), false);
  assert.equal(semCookies.every((t) => t.extra.includes('--no-cookies')), true);
  // SoundCloud nunca com cookies do YouTube.
  const sc = tentativasDownloadPlay({ soundcloud: true, config: cfg });
  assert.equal(sc.every((t) => t.extra.includes('--no-cookies')), true);
});

test('resumo de erro: classe certa e nenhum segredo', () => {
  const stderr = [
    'WARNING: [youtube] abc: mweb client https formats require a GVS PO Token which was not provided.',
    'ERROR: unable to download video data: HTTP Error 403: Forbidden po_token=SEGREDO123 https://rr1.googlevideo.com/videoplayback?expire=1&sig=SEGREDO',
  ].join('\n');
  const resumo = resumirErroPlay(stderr, 'audio-mweb');
  assert.match(resumo, /audio-mweb:/);
  assert.match(resumo, /403/);
  assert.doesNotMatch(resumo, /SEGREDO/);
  assert.equal(classificarErroPlay("Sign in to confirm you're not a bot"), 'bot-check/sign-in (IP ou cookies)');
  const mortos = "WARNING: [youtube] The provided YouTube account cookies are no longer valid. They have likely been rotated in the browser as a security measure.\nERROR: [youtube] x: Sign in to confirm you're not a bot";
  assert.equal(erroCookiesInvalidosPlay(mortos), true);
  assert.equal(classificarErroPlay(mortos), 'cookies inválidos/rotacionados');
  assert.match(resumirErroPlay(mortos, 'audio-padrao-cookies'), /cookies inválidos\/rotacionados.*no longer valid/);
  assert.equal(classificarErroPlay('Some tv_samsung client https formats have been skipped as they are missing a URL. SABR'), 'SABR sem URL direta');
  assert.doesNotMatch(resumirErroPlay('ERROR: x --cookies /host/cookies.txt --proxy http://u:p@h'), /cookies\.txt|u:p/);
});

test('erro permanente pula candidato; bloqueio/formato tenta de novo', () => {
  assert.equal(erroPermanenteDownloadPlay('ERROR: Private video'), true);
  assert.equal(erroPermanenteDownloadPlay('ERROR: This video is unavailable'), true);
  assert.equal(erroPermanenteDownloadPlay('ERROR: HTTP Error 403: Forbidden'), false);
  assert.equal(erroPermanenteDownloadPlay('ERROR: Requested format is not available'), false);
  assert.equal(erroPermanenteDownloadPlay('Sign in to confirm you are not a bot'), false);
  assert.equal(erroPermanenteDownloadPlay('timeout yt-dlp'), false);
  // SoundCloud oficial com DRM: formato/cliente não destrava.
  assert.equal(erroPermanenteDownloadPlay('ERROR: [soundcloud] 2103354306: This video is DRM protected'), true);
});

test('yt-dlp velho no host: decisão de atualizar sem tocar no Termux', () => {
  const dia = 24 * 60 * 60 * 1000;
  assert.equal(decisaoAtualizarYtDlp({ binExiste: true, wrapperExiste: true, idadeBinMs: 10 * dia, idadeCheckMs: null }), 'atualizar');
  assert.equal(decisaoAtualizarYtDlp({ binExiste: true, wrapperExiste: true, idadeBinMs: 10 * dia, idadeCheckMs: 60 * 1000 }), 'manter');
  assert.equal(decisaoAtualizarYtDlp({ binExiste: true, wrapperExiste: true, idadeBinMs: dia, idadeCheckMs: null }), 'manter');
  assert.equal(decisaoAtualizarYtDlp({ binExiste: false, wrapperExiste: true, idadeBinMs: null, idadeCheckMs: null }), 'baixar');
  assert.equal(decisaoAtualizarYtDlp({ binExiste: false, wrapperExiste: false, idadeBinMs: null, idadeCheckMs: null }), 'manter');
  assert.equal(decisaoAtualizarYtDlp({ binExiste: true, wrapperExiste: true, idadeBinMs: 10 * dia, idadeCheckMs: null, plataforma: 'android' }), 'manter');
});

test('atualizar yt-dlp: troca só binário válido, falha mantém o atual', async () => {
  const dir = dirTmp();
  const bin = path.join(dir, 'yt-dlp-bin');
  fs.writeFileSync(path.join(dir, 'yt-dlp'), '#!/bin/sh\n');
  fs.writeFileSync(bin, 'velho');
  const dezDiasAtras = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000);
  fs.utimesSync(bin, dezDiasAtras, dezDiasAtras);
  const fetchOk = async () => new Response('novo', { status: 200 });
  const execOk = (arquivo, args, opts, cb) => cb(null, '2026.12.12\n');
  const r = await atualizarYtDlpSeVelho(dir, { fetchImpl: fetchOk, execFileImpl: execOk });
  assert.equal(r.acao, 'atualizar');
  assert.equal(r.versao, '2026.12.12');
  assert.equal(fs.readFileSync(bin, 'utf8'), 'novo');
  // Recém-trocado: não baixa de novo.
  let chamou = false;
  const r2 = await atualizarYtDlpSeVelho(dir, {
    fetchImpl: async () => { chamou = true; return new Response('x'); }, execFileImpl: execOk,
  });
  assert.equal(r2.acao, 'manter');
  assert.equal(chamou, false);
  // Falha de rede com binário velho: mantém o atual, sem tmp sobrando.
  fs.utimesSync(bin, dezDiasAtras, dezDiasAtras);
  fs.unlinkSync(path.join(dir, '.yt-dlp-update-check'));
  const r3 = await atualizarYtDlpSeVelho(dir, {
    fetchImpl: async () => { throw new Error('rede caiu'); }, execFileImpl: execOk,
  });
  assert.equal(r3.acao, 'falhou');
  assert.equal(fs.readFileSync(bin, 'utf8'), 'novo');
  assert.equal(fs.existsSync(path.join(dir, 'yt-dlp-bin.tmp')), false);
  // Sem binário e sem wrapper (Termux/pip): não baixa nada.
  const dirTermux = dirTmp();
  const r4 = await atualizarYtDlpSeVelho(dirTermux, { fetchImpl: fetchOk, execFileImpl: execOk });
  assert.equal(r4.acao, 'manter');
  assert.equal(fs.existsSync(path.join(dirTermux, 'yt-dlp-bin')), false);
});

test('bot-check detectado e termo SoundCloud limpo', () => {
  assert.equal(erroBotCheckPlay("ERROR: [youtube] Y967H44y754: Sign in to confirm you're not a bot"), true);
  assert.equal(erroBotCheckPlay('ERROR: HTTP Error 403: Forbidden'), false);
  // Título do card com "(Áudio Official)" volta vazio no scsearch.
  assert.deepEqual(
    termosBuscaSoundCloud('MC Kevin - Me Desculpa (Áudio Official)', 'me desculpa mc kevin'),
    ['mc kevin me desculpa', 'mc kevin', 'me desculpa mc kevin', 'me desculpa'],
  );
  assert.equal(termosBuscaSoundCloud('MC Kevin - Me Desculpa (Áudio Official)')[0], 'mc kevin me desculpa');
  // Tijolo do Vovô (real 29/12): núcleo AND voltou vazio no
  // scsearch; variantes incluem só o título e lados trocados,
  // sem "clipe".
  const tijolo = termosBuscaSoundCloud('Tijolo do Vovô - Faveladinhos (Clipe Oficial)', 'tijolo do vovo');
  assert.equal(tijolo[0], 'tijolo do vovo faveladinhos');
  assert.ok(tijolo.includes('tijolo do vovo'));
  assert.ok(tijolo.includes('faveladinhos tijolo do vovo'));
  assert.ok(!tijolo.some((t) => t.includes('clipe')));
  // Sufixo de álbum/clipe do card não polui o termo principal (Camisa 10).
  assert.equal(
    termosBuscaSoundCloud('Turma do Pagode - Camisa 10 (Ao Vivo) ((O Som das Multidões Ao Vivo) [Clipe Oficial])')[0],
    'turma do pagode camisa 10',
  );
});

test('config com provider instalado: plugin-dirs + script', () => {
  const cfg = configDownloadPlay({}, {
    potScriptPadrao: '/bot/.pot-provider/server/build/generate_once.js',
    pluginDirsPadrao: '/bot',
  });
  assert.equal(cfg.temPot, true);
  assert.match(cfg.args.join(' '), /--plugin-dirs \/bot/);
  assert.match(cfg.args.join(' '), /youtubepot-bgutilscript:script_path=\/bot\/\.pot-provider/);
  assert.match(cfg.argsSemCookies.join(' '), /--no-cookies .*--plugin-dirs \/bot/);
  const audio = tentativasDownloadPlay({ config: cfg });
  assert.equal(audio[1].rotulo, 'audio-mweb-pot');
});

test('provider PO: pronto não reinstala, Termux não mexe, falha espera 6h', async () => {
  const dir = dirTmp();
  fs.writeFileSync(path.join(dir, 'yt-dlp-bin'), 'bin');
  const c = caminhosPotProvider(dir);
  fs.mkdirSync(path.dirname(c.script), { recursive: true });
  fs.mkdirSync(path.dirname(c.plugin), { recursive: true });
  fs.writeFileSync(c.script, '// generate_once');
  fs.writeFileSync(c.plugin, '# plugin');
  fs.writeFileSync(c.marcador, JSON.stringify({ versao: '2.0.2' }));
  assert.equal(potProviderPronto(dir), true);
  let chamou = false;
  const r = await garantirPotProvider(dir, {
    fetchImpl: async () => { chamou = true; throw new Error('não devia'); },
  });
  assert.equal(r.acao, 'pronto');
  assert.equal(chamou, false);
  // Sem binário/wrapper (Termux/pip): não instala nada.
  const dirTermux = dirTmp();
  const r2 = await garantirPotProvider(dirTermux, {
    fetchImpl: async () => { throw new Error('não devia'); },
  });
  assert.equal(r2.acao, 'manter');
  // Falha de rede: registra e não repete na hora.
  const dirFalha = dirTmp();
  fs.writeFileSync(path.join(dirFalha, 'yt-dlp-bin'), 'bin');
  const r3 = await garantirPotProvider(dirFalha, {
    fetchImpl: async () => { throw new Error('rede caiu'); },
  });
  assert.equal(r3.acao, 'falhou');
  const r4 = await garantirPotProvider(dirFalha, {
    fetchImpl: async () => { throw new Error('não devia repetir'); },
  });
  assert.equal(r4.acao, 'aguardar');
});

test('erro null/string não crasha o catch do play (real 28/12: e.stderr)', () => {
  // Reserva com candidato já tentado lançava null e o catch lia
  // e.stderr: crash mascarava bot-check/DRM e bloqueava o Audius.
  assert.equal(textoErroPlay(null), '');
  assert.equal(textoErroPlay(undefined), '');
  assert.equal(textoErroPlay('busca sem resultados'), 'busca sem resultados');
  const e = new Error('yt-dlp 1');
  e.stderr = 'ERROR: [soundcloud] 2103354306: This video is DRM protected';
  assert.match(textoErroPlay(e), /DRM protected/);
  assert.match(textoErroPlay(e), /yt-dlp 1/);
  // Diagnóstico com erro vazio resume sem quebrar.
  assert.match(resumirErroPlay(textoErroPlay(null), 'play'), /erro desconhecido/);
  assert.equal(classificarErroPlay(textoErroPlay(e)), 'outro');
});

test('invidious: instâncias padrão, env troca e PLAY_INVIDIOUS=0 desliga', () => {
  assert.equal(instanciasInvidiousPlay({})[0], 'https://yt.chocolatemoo53.com');
  assert.ok(instanciasInvidiousPlay({}).length >= 2, 'tem instância de reserva');
  assert.deepEqual(
    instanciasInvidiousPlay({ PLAY_INVIDIOUS_INSTANCES: 'https://a.exemplo/, http://insegura.exemplo, https://b.exemplo' }),
    ['https://a.exemplo', 'https://b.exemplo'],
  );
  assert.deepEqual(instanciasInvidiousPlay({ PLAY_INVIDIOUS: '0' }), []);
});

test('invidious: escolhe áudio m4a ~128k e vídeo mp4 até 720p', () => {
  const formatos = [
    { type: 'audio/webm; codecs="opus"', bitrate: 153834, url: 'https://x/opus', clen: 10 },
    { type: 'audio/mp4; codecs="mp4a.40.2"', bitrate: 133500, url: 'https://x/m4a', clen: 20 },
    { type: 'audio/mp4; codecs="mp4a.40.5"', bitrate: 50525, url: 'https://x/m4a-low', clen: 5 },
    { type: 'video/mp4', qualityLabel: '1080p', url: 'https://x/1080', clen: 99 },
    { type: 'video/mp4', qualityLabel: '720p', url: 'https://x/720', clen: 50 },
    { type: 'video/webm', qualityLabel: '720p', url: 'https://x/720w', clen: 60 },
  ];
  assert.equal(escolherFormatoInvidiousPlay(formatos, 'audio').url, 'https://x/m4a');
  assert.equal(escolherFormatoInvidiousPlay(formatos, 'audio').ext, '.m4a');
  assert.equal(escolherFormatoInvidiousPlay(formatos, 'video').url, 'https://x/720');
  assert.equal(escolherFormatoInvidiousPlay([], 'audio'), null);
});

function fetchInvidiousFalso({ arquivo, falharPrimeiroPedaco = false } = {}) {
  let pedacos = 0;
  return async (url, opts = {}) => {
    if (String(url).includes('/api/v1/videos/')) {
      return {
        ok: true, status: 200,
        json: async () => ({
          title: 'Bloquinho Sem Sentimento 3.0', author: 'BIBI PERIGOSA - Topic', lengthSeconds: 321,
          videoThumbnails: [{ quality: 'maxres', url: 'https://x/thumb.jpg' }],
          adaptiveFormats: [{
            type: 'audio/mp4; codecs="mp4a.40.2"', bitrate: 133500,
            url: 'https://instancia.exemplo/videoplayback?itag=140', clen: arquivo.length,
          }],
        }),
      };
    }
    // Sem o Referer do player o proxy real devolve 403.
    if (!opts.headers?.referer?.includes('/watch?v=')) {
      return { ok: false, status: 403, arrayBuffer: async () => new ArrayBuffer(0) };
    }
    pedacos += 1;
    if (falharPrimeiroPedaco && pedacos === 1) throw new Error('socket fechado no meio');
    const m = String(opts.headers.range || '').match(/bytes=(\d+)-(\d+)/);
    const ini = m ? Number(m[1]) : 0;
    const fim = m ? Number(m[2]) : arquivo.length - 1;
    const fatia = arquivo.subarray(ini, fim + 1);
    return {
      ok: true, status: 206,
      arrayBuffer: async () => fatia.buffer.slice(fatia.byteOffset, fatia.byteOffset + fatia.length),
    };
  };
}

test('invidious: baixa o mesmo vídeo em pedaços com retry e confere o arquivo', async () => {
  const dir = dirTmp();
  const cabeca = Buffer.alloc(16); cabeca.write('ftyp', 4, 'latin1');
  const arquivo = Buffer.concat([cabeca, Buffer.alloc(2 * 1024 * 1024 + 123, 7)]);
  const inv = await baixarInvidiousPlay({
    videoId: 'riavcOz5JG8', base: path.join(dir, '.play-teste'),
    instancias: ['https://instancia.exemplo'],
    fetchImpl: fetchInvidiousFalso({ arquivo, falharPrimeiroPedaco: true }),
  });
  assert.equal(inv.titulo, 'Bloquinho Sem Sentimento 3.0');
  assert.equal(inv.canal, 'BIBI PERIGOSA - Topic');
  assert.equal(inv.duracao, 321);
  assert.equal(inv.ext, '.m4a');
  assert.equal(fs.statSync(inv.arquivo).size, arquivo.length);
});

test('invidious: arquivo inválido/vazio não passa (túnel vazio do cobalt)', async () => {
  const dir = dirTmp();
  await assert.rejects(
    baixarInvidiousPlay({
      videoId: 'riavcOz5JG8', base: path.join(dir, '.play-teste'),
      instancias: ['https://instancia.exemplo'],
      fetchImpl: fetchInvidiousFalso({ arquivo: Buffer.alloc(0) }),
    }),
    /inválido|incompleto|HTTP/,
  );
  await assert.rejects(
    baixarInvidiousPlay({ videoId: '!!', base: path.join(dir, '.play-x'), instancias: ['https://i.exemplo'], fetchImpl: async () => { throw new Error('não devia'); } }),
    /sem id/,
  );
});


test('invidious: API barrada cai pra rota latest_version sem API', async () => {
  const dir = dirTmp();
  const cabeca = Buffer.alloc(16); cabeca.write('ftyp', 4, 'latin1');
  const arquivo = Buffer.concat([cabeca, Buffer.alloc(1500000, 9)]);
  const fetchFalso = async (url, opts = {}) => {
    const u = String(url);
    if (u.includes('/api/v1/videos/')) {
      return { ok: false, status: 403, text: async () => '{"error":"blocked"}' };
    }
    if (u.includes('/latest_version')) {
      const m = String(opts.headers.range || '').match(/bytes=(\d+)-(\d+)/);
      const ini = m ? Number(m[1]) : 0;
      const fim = m ? Number(m[2]) : arquivo.length - 1;
      const fatia = arquivo.subarray(ini, fim + 1);
      return {
        ok: true, status: 206, url: `${u}&clen=${arquivo.length}`,
        headers: { get: (h) => (h === 'content-range' ? `bytes ${ini}-${fim}/${arquivo.length}` : null) },
        arrayBuffer: async () => fatia.buffer.slice(fatia.byteOffset, fatia.byteOffset + fatia.length),
      };
    }
    // pedaços seguintes vão pra URL final (companion) com range
    const m = String(opts.headers.range || '').match(/bytes=(\d+)-(\d+)/);
    const ini = m ? Number(m[1]) : 0;
    const fim = m ? Number(m[2]) : arquivo.length - 1;
    const fatia = arquivo.subarray(ini, fim + 1);
    return {
      ok: true, status: 206,
      arrayBuffer: async () => fatia.buffer.slice(fatia.byteOffset, fatia.byteOffset + fatia.length),
    };
  };
  const inv = await baixarInvidiousPlay({
    videoId: 'riavcOz5JG8', base: path.join(dir, '.play-latest'),
    instancias: ['https://instancia.exemplo'], fetchImpl: fetchFalso,
    tituloEsperado: 'Bloquinho Sem Sentimento 3.0', canalEsperado: 'Bibi Perigosa', duracaoEsperada: 321,
  });
  assert.equal(inv.titulo, 'Bloquinho Sem Sentimento 3.0');
  assert.equal(inv.ext, '.m4a');
  assert.equal(fs.statSync(inv.arquivo).size, arquivo.length);
});

test('invidious: falha em tudo lança com detalhe de cada rota', async () => {
  const dir = dirTmp();
  const fetchFalso = async (url) => {
    if (String(url).includes('/api/v1/videos/')) {
      return { ok: false, status: 403, text: async () => 'blocked' };
    }
    return { ok: false, status: 500, arrayBuffer: async () => new ArrayBuffer(0) };
  };
  await assert.rejects(
    baixarInvidiousPlay({
      videoId: 'riavcOz5JG8', base: path.join(dir, '.play-x'),
      instancias: ['https://instancia.exemplo'], fetchImpl: fetchFalso,
    }),
    /meta HTTP 403.*latest HTTP 500/,
  );
});

test('textoErroPlay: causa do fetch failed aparece pro diagnóstico', () => {
  const e = new Error('fetch failed');
  e.cause = Object.assign(new Error('getaddrinfo ENOTFOUND yt.exemplo'), { code: 'ENOTFOUND' });
  assert.match(textoErroPlay(e), /ENOTFOUND/);
  assert.equal(classificarErroPlay(textoErroPlay(e)), 'rede/DNS');
  assert.equal(classificarErroPlay('invidious meta HTTP 429'), 'HTTP 429 (limite da fonte)');
});

test('invidious: vhost principal 403 cai pros companions em paralelo (real 29/12)', async () => {
  const dir = dirTmp();
  const cabeca = Buffer.alloc(16); cabeca.write('ftyp', 4, 'latin1');
  const arquivo = Buffer.concat([cabeca, Buffer.alloc(1500000, 5)]);
  const fetchFalso = async (url, opts = {}) => {
    const u = String(url);
    // Principal barra o IP do host: meta e latest 403 'forbidden'.
    if (u.startsWith('https://yt.chocolatemoo53.com/')) {
      return { ok: false, status: 403, text: async () => 'forbidden', arrayBuffer: async () => new ArrayBuffer(0) };
    }
    // Só o comp3 entrega; os outros companions falham.
    if (!u.startsWith('https://yt-comp3.chocolatemoo53.com/companion/latest_version')) {
      return { ok: false, status: 502, arrayBuffer: async () => new ArrayBuffer(0) };
    }
    const m = String(opts.headers.range || '').match(/bytes=(\d+)-(\d+)/);
    const ini = m ? Number(m[1]) : 0;
    const fim = m ? Number(m[2]) : arquivo.length - 1;
    const fatia = arquivo.subarray(ini, fim + 1);
    return {
      ok: true, status: 206, url: u,
      headers: { get: (h) => (h === 'content-range' ? `bytes ${ini}-${fim}/${arquivo.length}` : null) },
      arrayBuffer: async () => fatia.buffer.slice(fatia.byteOffset, fatia.byteOffset + fatia.length),
    };
  };
  const inv = await baixarInvidiousPlay({
    videoId: 'riavcOz5JG8', base: path.join(dir, '.play-comp'),
    instancias: ['https://yt.chocolatemoo53.com'], fetchImpl: fetchFalso,
    tituloEsperado: 'Bloquinho Sem Sentimento 3.0', canalEsperado: 'Bibi Perigosa', duracaoEsperada: 321,
  });
  assert.equal(inv.titulo, 'Bloquinho Sem Sentimento 3.0');
  assert.equal(inv.ext, '.m4a');
  assert.equal(fs.statSync(inv.arquivo).size, arquivo.length);
  assert.match(inv.instancia, /yt-comp3/);
  // Bases dos companions perdedores não sobram no disco.
  assert.deepEqual(fs.readdirSync(dir).filter((f) => f.includes('.comp')), []);
});

test('tentativas: IPv4 forçado só nas primeiras, resto sem a flag', () => {
  const audio = tentativasDownloadPlay();
  assert.ok(audio[0].extra.includes('--force-ipv4'));
  assert.ok(audio[2].extra.includes('--force-ipv4'));
  assert.ok(!audio[audio.length - 1].extra.includes('--force-ipv4'));
  const video = tentativasDownloadPlay({ tipo: 'video' });
  assert.ok(video[0].extra.includes('--force-ipv4'));
  assert.ok(!video[video.length - 1].extra.includes('--force-ipv4'));
  const sc = tentativasDownloadPlay({ soundcloud: true });
  assert.ok(sc.every((t) => !t.extra.includes('--force-ipv4')));
});

test('cobalt: instância padrão, env troca e PLAY_COBALT=0 desliga', () => {
  assert.equal(instanciasCobaltPlay({})[0], 'https://api.cobalt.liubquanti.click');
  assert.ok(instanciasCobaltPlay({}).length >= 3, 'rotação com mais instâncias (real 29/12 13:35)');
  assert.deepEqual(instanciasCobaltPlay({ PLAY_COBALT: '0' }), []);
  assert.deepEqual(
    instanciasCobaltPlay({ PLAY_COBALT_INSTANCES: 'https://a.exemplo/, http://insegura.exemplo' }),
    ['https://a.exemplo'],
  );
});

test('cobalt: túnel 0 bytes pula pra próxima instância, sem repetir na morta (real 29/12 13:35)', async () => {
  const dir = dirTmp();
  const cabeca = Buffer.from([0x1a, 0x45, 0xdf, 0xa3]);
  const arquivo = Buffer.concat([cabeca, Buffer.alloc(200000, 7)]);
  let posts = 0;
  const fetchFalso = async (url, opts = {}) => {
    const u = String(url);
    if (opts.method === 'POST') {
      posts += 1;
      const corpo = JSON.parse(opts.body);
      assert.match(corpo.url, /riavcOz5JG8/);
      assert.equal(corpo.downloadMode, 'audio');
      assert.equal(corpo.audioFormat, 'best');
      return {
        ok: true, status: 200,
        json: async () => ({ status: 'tunnel', url: `https://tunel.exemplo/${posts}`, filename: 'Bloquinho Sem Sentimento 3.0 - BIBI PERIGOSA.opus' }),
      };
    }
    // Primeiro túnel vazio (transcodificação/stream caindo).
    if (u.endsWith('/1')) return { ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(0) };
    return {
      ok: true, status: 200,
      arrayBuffer: async () => arquivo.buffer.slice(arquivo.byteOffset, arquivo.byteOffset + arquivo.length),
    };
  };
  const cob = await baixarCobaltPlay({
    videoId: 'riavcOz5JG8', base: path.join(dir, '.play-cob'),
    instancias: ['https://api.cobalt.exemplo', 'https://rue-cobalt.exemplo'], fetchImpl: fetchFalso,
    tituloEsperado: 'Bloquinho Sem Sentimento 3.0', canalEsperado: 'Bibi Perigosa', duracaoEsperada: 321,
  });
  assert.equal(posts, 2, 'uma tentativa em cada instância, sem repetir na de 0 bytes');
  assert.equal(cob.instancia, 'https://rue-cobalt.exemplo');
  // Filename diz .opus mas os bytes são WebM (real 29/12 00:26:
  // WhatsApp recusou o áudio) — a extensão vem dos magic bytes.
  assert.equal(cob.ext, '.webm');
  assert.ok(cob.arquivo.endsWith('.webm'));
  assert.equal(cob.titulo, 'Bloquinho Sem Sentimento 3.0');
  assert.equal(fs.statSync(cob.arquivo).size, arquivo.length);
});

test('cobalt: erro da instância lança com o código, sem arquivo', async () => {
  const dir = dirTmp();
  const fetchFalso = async () => ({
    ok: false, status: 400,
    json: async () => ({ status: 'error', error: { code: 'error.api.youtube.login' } }),
  });
  await assert.rejects(
    baixarCobaltPlay({
      videoId: 'riavcOz5JG8', base: path.join(dir, '.play-cob'),
      instancias: ['https://api.cobalt.exemplo'], fetchImpl: fetchFalso,
    }),
    /error\.api\.youtube\.login/,
  );
  assert.deepEqual(fs.readdirSync(dir), []);
});

test('piped: instâncias padrão, env troca e PLAY_PIPED=0 desliga', () => {
  assert.ok(instanciasPipedPlay({}).length >= 8, 'sonda paralela em várias instâncias');
  assert.deepEqual(instanciasPipedPlay({ PLAY_PIPED: '0' }), []);
  assert.deepEqual(
    instanciasPipedPlay({ PLAY_PIPED_INSTANCES: 'https://a.exemplo/, http://insegura.exemplo' }),
    ['https://a.exemplo'],
  );
});

test('piped: sonda paralela, título/duração conferem e baixa do vencedor', async () => {
  const dir = dirTmp();
  const cabeca = Buffer.alloc(16); cabeca.write('ftyp', 4, 'latin1');
  const arquivo = Buffer.concat([cabeca, Buffer.alloc(200000, 3)]);
  const fetchFalso = async (url) => {
    const u = String(url);
    if (u.includes('morta.exemplo')) {
      return { ok: false, status: 500, json: async () => ({ error: 'SignInConfirmNotBotException' }) };
    }
    if (u.includes('errada.exemplo')) {
      return {
        ok: true, status: 200,
        json: async () => ({
          title: 'Outra Música Qualquer', uploader: 'Outro Canal', duration: 100,
          audioStreams: [{ url: 'https://errada.exemplo/audio', bitrate: 128000, mimeType: 'audio/mp4' }],
        }),
      };
    }
    if (u.includes('/streams/')) {
      return {
        ok: true, status: 200,
        json: async () => ({
          title: 'Bloquinho Sem Sentimento 3.0', uploader: 'Bibi perigosa OFICIAL', duration: 322,
          audioStreams: [
            { url: 'https://googlevideo.exemplo/audio', bitrate: 128000, mimeType: 'audio/mp4' },
            { url: 'https://viva.exemplo/videoplayback', bitrate: 128000, mimeType: 'audio/mp4' },
          ],
        }),
      };
    }
    assert.match(u, /viva\.exemplo/, 'stream proxied da instância antes do googlevideo direto');
    return {
      ok: true, status: 200,
      arrayBuffer: async () => arquivo.buffer.slice(arquivo.byteOffset, arquivo.byteOffset + arquivo.length),
    };
  };
  const pip = await baixarPipedPlay({
    videoId: 'riavcOz5JG8', base: path.join(dir, '.play-pip'),
    instancias: ['https://morta.exemplo', 'https://errada.exemplo', 'https://viva.exemplo'],
    fetchImpl: fetchFalso,
    tituloEsperado: 'Bloquinho Sem Sentimento 3.0', canalEsperado: 'Bibi perigosa OFICIAL', duracaoEsperada: 322,
  });
  assert.equal(pip.titulo, 'Bloquinho Sem Sentimento 3.0');
  assert.equal(pip.duracao, 322);
  assert.equal(pip.ext, '.m4a');
  assert.equal(fs.statSync(pip.arquivo).size, arquivo.length);
});

test('piped: todas barradas lança com a causa de cada instância', async () => {
  const dir = dirTmp();
  const fetchFalso = async () => ({
    ok: false, status: 500,
    json: async () => ({ error: 'SignInConfirmNotBotException: blocked' }),
  });
  await assert.rejects(
    baixarPipedPlay({
      videoId: 'DiFLqYVplJo', base: path.join(dir, '.play-pip'),
      instancias: ['https://a.exemplo', 'https://b.exemplo'], fetchImpl: fetchFalso,
      tituloEsperado: 'Virou Pagode #6', duracaoEsperada: 377,
    }),
    /a\.exemplo.*SignInConfirmNotBot.*b\.exemplo/s,
  );
});
