import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  chaveCachePlay, acharCachePlay, registrarCachePlay, apagarCachePlay, podarCachePlay,
  argsComunsPlayRapido, argsFormatoPlayRapido, extrairProgressoPlay,
  tentativasDownloadPlay, erroPermanenteDownloadPlay,
  configDownloadPlay, resumirErroPlay, classificarErroPlay,
  deveEditarProgressoPlay, textoProgressoPlay, tamanhoEstimadoAudio,
  decisaoAtualizarYtDlp, atualizarYtDlpSeVelho,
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
  assert.match(tudo, /player_client=tv_downgraded,web/);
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
  assert.match(audio[0].extra.join(' '), /--cookies \/host\/cookies\.txt/);
  assert.match(audio[1].extra.join(' '), /--no-cookies/);
  for (const rotulo of ['audio-tv-samsung-visionos', 'audio-android-vr']) {
    const tentativa = audio.find((t) => t.rotulo === rotulo);
    assert.match(tentativa.extra.join(' '), /--no-cookies/, rotulo);
    assert.doesNotMatch(tentativa.extra.join(' '), /--cookies \/host/, rotulo);
  }
  assert.equal(configDownloadPlay({}).temPot, false);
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
