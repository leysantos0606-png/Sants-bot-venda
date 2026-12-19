import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  COMANDOS_PLAYERS_SANDRO, planoPlayer, nomeDoLinkApple, hostPlayerOk,
  svgAttp, svgEmojimix, extrairEmojis, EFEITOS_AUDIO_SANDRO, EFEITOS_VIDEO_SANDRO,
  normalizarNomeComando, bloquearComandoGrupo, desbloquearComandoGrupo,
  comandoBloqueadoGrupo, listaBloqueadosGrupo, ehMensagemNota,
} from '../sandro-port.js';
import { PROTECOES_INTERATIVA, listaProtecoes, alternarProtecao, linhaSyncProtecoes } from '../interativa.js';

test('players: os 10 comandos do item 7 existem e planejam sem chave', () => {
  assert.deepEqual([...COMANDOS_PLAYERS_SANDRO].sort(), [
    'applemusic', 'instagramaudio', 'playlist', 'playmix', 'playvideo',
    'tiktokaudio', 'twitteraudio', 'ytdoc', 'ytmp3', 'ytmp4',
  ]);
  assert.equal(planoPlayer('ytmp3', 'mc kevin terapia').fonte, 'ytsearch1:mc kevin terapia');
  assert.equal(planoPlayer('ytmp4', 'https://youtu.be/abc').tipo, 'video');
  assert.equal(planoPlayer('playvideo', 'revoada').tipo, 'video');
  assert.equal(planoPlayer('ytdoc', 'revoada').tipo, 'documento');
  assert.equal(planoPlayer('playlist', 'https://youtube.com/playlist?list=PLx').tipo, 'lista');
  assert.equal(planoPlayer('playmix', 'funk').tipo, 'audio');
  assert.equal(planoPlayer('tiktokaudio', 'https://www.tiktok.com/@a/video/1').ok, true);
  assert.equal(planoPlayer('instagramaudio', 'https://www.instagram.com/reel/x/').ok, true);
  assert.equal(planoPlayer('twitteraudio', 'https://x.com/a/status/1').ok, true);
});

test('players: link errado/privado/plataforma desconhecida não baixa', () => {
  assert.equal(planoPlayer('tiktokaudio', 'https://youtube.com/watch?v=x').motivo, 'troca');
  assert.equal(planoPlayer('ytmp3', 'https://192.168.0.1/video').motivo, 'plataforma');
  assert.equal(planoPlayer('ytmp3', 'http://localhost:8080/x').motivo, 'plataforma');
  assert.equal(planoPlayer('tiktokaudio', 'nome qualquer').motivo, 'precisa-link');
  assert.equal(planoPlayer('ytmp3', '').motivo, 'sem-entrada');
  assert.equal(hostPlayerOk('https://music.youtube.com/watch?v=x'), true);
  assert.equal(hostPlayerOk('https://youtube.com.evil.com/watch?v=x'), false);
});

test('applemusic: link vira busca pelo nome, nome busca direto', () => {
  assert.equal(nomeDoLinkApple('https://music.apple.com/br/album/revoada-ao-vivo/123456'), 'revoada ao vivo');
  assert.equal(planoPlayer('applemusic', 'https://music.apple.com/br/album/revoada/123').fonte, 'ytsearch1:revoada');
  assert.equal(planoPlayer('applemusic', 'revoada').fonte, 'ytsearch1:revoada');
});

test('attp/emojimix: svg válido, escape e estilos', () => {
  const svg = svgAttp('<b>oi</b> grupo', 3, 2);
  assert.match(svg, /<svg width="512"/);
  assert.doesNotMatch(svg, /<b>oi<\/b>/);
  assert.match(svg, /&lt;b&gt;/);
  for (let estilo = 1; estilo <= 9; estilo++) assert.match(svgAttp('teste', estilo, estilo), /teste/);
  assert.deepEqual(extrairEmojis('😀+🔥'), ['😀', '🔥']);
  assert.match(svgEmojimix('😀', '🔥'), /😀/);
});

test('efeitos novos de áudio e vídeo têm filtro ffmpeg', () => {
  for (const nome of ['esquilo', 'estourar', 'bass', 'vozmenino', 'grave2']) {
    assert.ok(EFEITOS_AUDIO_SANDRO[nome]?.length > 5, nome);
  }
  for (const nome of ['lento', 'rapido', 'contrario']) {
    assert.ok(EFEITOS_VIDEO_SANDRO[nome]?.vf && EFEITOS_VIDEO_SANDRO[nome]?.af, nome);
  }
});

test('blockcmdgp: bloqueia, lista, desbloqueia; sistema não bloqueia', () => {
  const g = {};
  assert.equal(normalizarNomeComando('#Play'), 'play');
  assert.equal(bloquearComandoGrupo(g, '#play').ok, true);
  assert.equal(comandoBloqueadoGrupo(g, 'play'), true);
  assert.equal(bloquearComandoGrupo(g, 'play').jaEstava, true);
  assert.deepEqual(listaBloqueadosGrupo(g), ['play']);
  assert.equal(bloquearComandoGrupo(g, 'blockcmdgp').motivo, 'nao-bloqueavel');
  assert.equal(bloquearComandoGrupo(g, 'menu').motivo, 'nao-bloqueavel');
  assert.equal(comandoBloqueadoGrupo(g, 'menu'), false);
  assert.equal(desbloquearComandoGrupo(g, 'play').ok, true);
  assert.equal(comandoBloqueadoGrupo(g, 'play'), false);
  assert.equal(desbloquearComandoGrupo(g, 'play').motivo, 'nao-bloqueado');
});

test('proteções item 1: anticontato, antinotas e antiligar na lista clicável', () => {
  const chaves = PROTECOES_INTERATIVA.map((p) => p.chave);
  for (const chave of ['antictt', 'antinotas', 'antiligar']) assert.ok(chaves.includes(chave), chave);
  const g = {};
  assert.equal(alternarProtecao(g, 'antinotas').ativo, true);
  assert.equal(alternarProtecao(g, 'antiligar').ativo, true);
  assert.match(linhaSyncProtecoes(g), /antinotas,antiligar/);
  assert.equal(listaProtecoes(g).find((p) => p.chave === 'antinotas').ativo, true);
  assert.equal(ehMensagemNota({ pollCreationMessage: {} }), true);
  assert.equal(ehMensagemNota({ eventMessage: {} }), true);
  assert.equal(ehMensagemNota({ imageMessage: {} }), false);
  assert.equal(ehMensagemNota(null), false);
});

test('index/menus ligam os comandos novos sem tocar nos proibidos', () => {
  const index = fs.readFileSync(new URL('../index.js', import.meta.url), 'utf8');
  const menus = fs.readFileSync(new URL('../menus.js', import.meta.url), 'utf8');
  for (const trecho of ['COMANDOS_PLAYERS_SANDRO.includes(comando)', 'blockcmdgp', 'antinotas', 'antiligar', 'emojimix', 'videocontrario']) {
    assert.ok(index.includes(trecho), trecho);
  }
  for (const trecho of ['!ytmp3', '!attp', '!emojimix', '!blockcmdgp', '!antinotas', '!antiligar', '!efeitovideo']) {
    assert.ok(menus.includes(trecho), trecho);
  }
});
