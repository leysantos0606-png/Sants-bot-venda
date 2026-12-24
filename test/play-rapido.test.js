import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  chaveCachePlay, acharCachePlay, registrarCachePlay, apagarCachePlay, podarCachePlay,
  argsComunsPlayRapido, argsFormatoPlayRapido, extrairProgressoPlay,
  tentativasDownloadPlay, erroPermanenteDownloadPlay,
  deveEditarProgressoPlay, textoProgressoPlay, tamanhoEstimadoAudio,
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

test('escada de download: outros formatos e clientes antes de desistir', () => {
  const audio = tentativasDownloadPlay();
  assert.ok(audio.length >= 5);
  assert.match(audio[0].formato.join(' '), /acodec=opus/);
  const tudo = audio.map((t) => [...t.formato, ...t.extra].join(' ')).join('\n');
  assert.match(tudo, /player_client=android_vr/);
  assert.match(tudo, /player_client=mweb/);
  assert.match(tudo, /player_client=ios/);
  assert.match(tudo, /--no-cookies/);
  assert.match(tudo, /-f ba\/b/);
  assert.match(tudo, /--audio-format mp3/);
  const video = tentativasDownloadPlay({ tipo: 'video' });
  assert.ok(video.length >= 3);
  assert.match(video.map((t) => t.formato.join(' ')).join('\n'), /height<=720/);
  const sc = tentativasDownloadPlay({ soundcloud: true });
  assert.ok(sc.length >= 3);
  assert.doesNotMatch(sc.map((t) => t.extra.join(' ')).join('\n'), /player_client/);
});

test('erro permanente pula candidato; bloqueio/formato tenta de novo', () => {
  assert.equal(erroPermanenteDownloadPlay('ERROR: Private video'), true);
  assert.equal(erroPermanenteDownloadPlay('ERROR: This video is unavailable'), true);
  assert.equal(erroPermanenteDownloadPlay('ERROR: HTTP Error 403: Forbidden'), false);
  assert.equal(erroPermanenteDownloadPlay('ERROR: Requested format is not available'), false);
  assert.equal(erroPermanenteDownloadPlay('Sign in to confirm you are not a bot'), false);
  assert.equal(erroPermanenteDownloadPlay('timeout yt-dlp'), false);
});
