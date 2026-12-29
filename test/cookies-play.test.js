import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  validarCookiesPlay, salvarCookiesPlay, statusCookiesPlay,
  apagarCookiesPlay, textoStatusCookies, marcarCookiesMortosPlay,
} from '../cookies-play.js';

const AGORA = Date.parse('2026-12-28T12:00:00Z');
const FUTURO = Math.floor(AGORA / 1000) + 30 * 86400;
const PASSADO = Math.floor(AGORA / 1000) - 86400;

function arquivo(linhas) {
  return Buffer.from(['# Netscape HTTP Cookie File', ...linhas].join('\n'), 'utf8');
}
const LOGIN = `.youtube.com\tTRUE\t/\tTRUE\t${FUTURO}\t__Secure-3PSID\tVALOR-SECRETO`;
const VISITANTE = `.youtube.com\tTRUE\t/\tFALSE\t${FUTURO}\tVISITOR_INFO1_LIVE\tvisitante`;
const OUTRO_SITE = `.exemplo.com\tTRUE\t/\tTRUE\t${FUTURO}\tSID\tnao-guardar`;

test('valida cookies de login e filtra outros sites', () => {
  const r = validarCookiesPlay(arquivo([LOGIN, VISITANTE, OUTRO_SITE]), { agora: AGORA });
  assert.equal(r.ok, true);
  assert.equal(r.total, 2);
  assert.equal(r.login, 1);
  assert.equal(r.expiraEm, FUTURO * 1000);
  assert.ok(r.textoFiltrado.includes('__Secure-3PSID'));
  assert.ok(!r.textoFiltrado.includes('exemplo.com'));
  assert.ok(!r.textoFiltrado.includes('nao-guardar'));
});

test('HttpOnly e cookie de sessao valem', () => {
  const r = validarCookiesPlay(arquivo([`#HttpOnly_.google.com\tTRUE\t/\tTRUE\t0\tSID\tsessao`]), { agora: AGORA });
  assert.equal(r.ok, true);
  assert.equal(r.expiraEm, null);
  assert.ok(r.textoFiltrado.includes('#HttpOnly_.google.com'));
});

test('rejeita vazio, binario, grande, sem youtube, sem login e vencido', () => {
  assert.equal(validarCookiesPlay(Buffer.alloc(0), { agora: AGORA }).ok, false);
  assert.equal(validarCookiesPlay(Buffer.from([0x50, 0x00, 0x4b]), { agora: AGORA }).ok, false);
  assert.equal(validarCookiesPlay(Buffer.alloc(1024 * 1024 + 1, 0x61), { agora: AGORA }).ok, false);
  assert.equal(validarCookiesPlay(arquivo([OUTRO_SITE]), { agora: AGORA }).ok, false);
  assert.equal(validarCookiesPlay(arquivo([VISITANTE]), { agora: AGORA }).ok, false);
  const vencido = `.youtube.com\tTRUE\t/\tTRUE\t${PASSADO}\tSID\tvelho`;
  assert.equal(validarCookiesPlay(arquivo([vencido]), { agora: AGORA }).ok, false);
});

test('salva atomico 0600, reserva anterior, status sem conteudo e apaga', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sants-cookies-'));
  try {
    assert.equal(statusCookiesPlay(dir, { agora: AGORA }).tem, false);
    const r1 = salvarCookiesPlay(dir, arquivo([LOGIN]), { agora: Date.now() });
    assert.equal(r1.ok, true);
    assert.ok(!JSON.stringify(r1).includes('VALOR-SECRETO'));
    const caminho = path.join(dir, 'cookies.txt');
    assert.equal(fs.statSync(caminho).mode & 0o777, 0o600);
    const st = statusCookiesPlay(dir, { agora: Date.now() + 3 * 86400000 });
    assert.equal(st.tem, true);
    assert.equal(st.valido, true);
    assert.ok(textoStatusCookies(st).includes('3 dias'));
    assert.ok(!textoStatusCookies(st).includes('VALOR-SECRETO'));
    // Segundo envio guarda o anterior como reserva.
    salvarCookiesPlay(dir, arquivo([LOGIN, VISITANTE]), { agora: AGORA });
    assert.ok(fs.existsSync(path.join(dir, 'cookies.txt.bak')));
    assert.equal(apagarCookiesPlay(dir), true);
    assert.equal(statusCookiesPlay(dir, { agora: AGORA }).tem, false);
    assert.equal(apagarCookiesPlay(dir), false);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('invalido nao sobrescreve o cookies atual', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sants-cookies-'));
  try {
    salvarCookiesPlay(dir, arquivo([LOGIN]), { agora: AGORA });
    const antes = fs.readFileSync(path.join(dir, 'cookies.txt'), 'utf8');
    const r = salvarCookiesPlay(dir, arquivo([VISITANTE]), { agora: AGORA });
    assert.equal(r.ok, false);
    assert.equal(fs.readFileSync(path.join(dir, 'cookies.txt'), 'utf8'), antes);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('sessao morta marcada nao passa por valida; arquivo novo limpa', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sants-cookies-'));
  try {
    salvarCookiesPlay(dir, arquivo([LOGIN]), { agora: Date.now() });
    assert.equal(statusCookiesPlay(dir).valido, true);
    marcarCookiesMortosPlay(dir);
    const morto = statusCookiesPlay(dir);
    assert.equal(morto.valido, false);
    assert.equal(morto.mortos, true);
    assert.match(textoStatusCookies(morto), /MORTO/);
    // Exportacao nova limpa o marcador.
    salvarCookiesPlay(dir, arquivo([LOGIN]), { agora: Date.now() });
    assert.equal(statusCookiesPlay(dir).valido, true);
    marcarCookiesMortosPlay(dir);
    assert.equal(apagarCookiesPlay(dir), true);
    assert.equal(statusCookiesPlay(dir).tem, false);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
