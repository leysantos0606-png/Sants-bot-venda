/**
 * Cookies do YouTube pro #play (cookies.txt do yt-dlp no host).
 *
 * Sem cookies, o IP do host cai no bot-check do YouTube e música que
 * só existe lá (SoundCloud DRM / Audius vazio) não baixa. O dono manda
 * o arquivo no PV da Sants (#cookies) e ela guarda do lado do bot.
 *
 * Segurança: o conteúdo NUNCA é logado, repetido ou devolvido — as
 * funções só retornam resumo (quantos, validade, idade). Só linhas de
 * youtube/google são guardadas; o resto do arquivo é descartado.
 * Arquivo com permissão 0600, troca atômica, anterior vira reserva.
 */
import fs from 'node:fs';
import path from 'node:path';

export const TAMANHO_MAX_COOKIES = 1024 * 1024; // 1 MB

// Cookies que provam login no YouTube/Google. Sem nenhum deles o
// arquivo não destrava bot-check (é só cookie de visitante).
const COOKIES_LOGIN = new Set([
  'SID', 'HSID', 'SSID', 'APISID', 'SAPISID', 'SIDCC',
  '__Secure-1PSID', '__Secure-3PSID', '__Secure-1PSIDCC', '__Secure-3PSIDCC',
  '__Secure-1PAPISID', '__Secure-3PAPISID', 'LOGIN_INFO',
]);

function dominioYoutubeGoogle(dominio) {
  const d = String(dominio || '').toLowerCase().replace(/^\./, '');
  return d === 'youtube.com' || d.endsWith('.youtube.com')
    || d === 'google.com' || d.endsWith('.google.com')
    || d === 'youtu.be' || d.endsWith('.youtu.be');
}

/**
 * Valida um cookies.txt (formato Netscape do yt-dlp/extensões).
 * Retorna resumo sem nenhum valor de cookie + o texto já filtrado
 * (só youtube/google) pronto pra salvar.
 */
export function validarCookiesPlay(entrada, { agora = Date.now(), maxBytes = TAMANHO_MAX_COOKIES } = {}) {
  const buffer = Buffer.isBuffer(entrada) ? entrada : Buffer.from(String(entrada || ''), 'utf8');
  if (!buffer.length) return { ok: false, motivo: 'arquivo vazio' };
  if (buffer.length > maxBytes) return { ok: false, motivo: `arquivo grande demais (máx ${Math.round(maxBytes / 1024)} KB)` };
  if (buffer.includes(0)) return { ok: false, motivo: 'não parece texto (cookies.txt é texto puro)' };
  const texto = buffer.toString('utf8').replace(/^﻿/, '');
  const linhasGuardadas = ['# Netscape HTTP Cookie File', '# Guardado pela Sants via #cookies — não compartilhar.'];
  let total = 0;
  let login = 0;
  let loginValidos = 0;
  let expiraEm = null; // menor validade futura entre os cookies de login
  for (const linhaBruta of texto.split(/\r?\n/)) {
    let linha = linhaBruta.trim();
    if (!linha) continue;
    let httpOnly = false;
    if (linha.startsWith('#HttpOnly_')) { httpOnly = true; linha = linha.slice('#HttpOnly_'.length); }
    else if (linha.startsWith('#')) continue;
    const partes = linha.split('\t');
    if (partes.length < 7) continue;
    const [dominio, , , , expiraTxt, nome] = partes;
    if (!dominioYoutubeGoogle(dominio) || !nome) continue;
    total += 1;
    linhasGuardadas.push(`${httpOnly ? '#HttpOnly_' : ''}${linha}`);
    if (COOKIES_LOGIN.has(nome)) {
      login += 1;
      const expiraSeg = Number(expiraTxt);
      if (!expiraSeg) {
        loginValidos += 1; // cookie de sessão: vale enquanto a sessão viver
      } else if (expiraSeg * 1000 > agora) {
        loginValidos += 1;
        if (expiraEm === null || expiraSeg * 1000 < expiraEm) expiraEm = expiraSeg * 1000;
      }
    }
  }
  if (!total) return { ok: false, motivo: 'nenhum cookie de youtube.com/google.com — exporta logado no YouTube, no formato Netscape (cookies.txt)' };
  if (!login) return { ok: false, motivo: 'cookies sem login (só visitante) — exporta logado na conta, senão não destrava o bot-check' };
  if (!loginValidos) return { ok: false, motivo: 'cookies de login vencidos — exporta de novo logado na conta' };
  return {
    ok: true,
    total,
    login,
    expiraEm,
    textoFiltrado: `${linhasGuardadas.join('\n')}\n`,
  };
}

export function caminhoCookiesPlay(dir) {
  return path.join(dir, 'cookies.txt');
}

// Marcador de sessao morta: o yt-dlp avisa "account cookies are no
// longer valid / rotated" e a partir dai o arquivo so parece valido
// no formato. Sem marcador, o status dizia "valido" e a escada
// gastava as tentativas logadas num login morto (real 28/12).
function caminhoMarcadorMortos(dir) {
  return path.join(dir, '.cookies-mortos.json');
}

// Suspeito != morto: tentativa LOGADA caiu no bot-check sem o
// aviso de rotacao (real 29/12 17:00: diag dizia "valido, 37
// cookies" e o YouTube recusou logado em todos os clientes).
// Pode ser sessao rotacionada OU IP do host marcado — o diag
// nao pode dizer "valido" como se estivesse provado vivo.
function caminhoMarcadorSuspeitos(dir) {
  return path.join(dir, '.cookies-suspeitos.json');
}

export function marcarCookiesSuspeitosPlay(dir, { agora = Date.now() } = {}) {
  try {
    fs.writeFileSync(caminhoMarcadorSuspeitos(dir), JSON.stringify({ quando: agora }), { mode: 0o600 });
    return true;
  } catch { return false; }
}

function cookiesSuspeitos(dir, mtimeMs) {
  try {
    const dados = JSON.parse(fs.readFileSync(caminhoMarcadorSuspeitos(dir), 'utf8'));
    return Number(dados?.quando) >= mtimeMs - 5000;
  } catch { return false; }
}

export function marcarCookiesMortosPlay(dir, { agora = Date.now() } = {}) {
  try {
    fs.writeFileSync(caminhoMarcadorMortos(dir), JSON.stringify({ quando: agora }), { mode: 0o600 });
    return true;
  } catch { return false; }
}

function cookiesMortos(dir, mtimeMs) {
  try {
    const dados = JSON.parse(fs.readFileSync(caminhoMarcadorMortos(dir), 'utf8'));
    // Marcador vale pro arquivo que existia quando morreu; arquivo
    // novo (mtime bem depois do marcador) nao herda a morte.
    return Number(dados?.quando) >= mtimeMs - 5000;
  } catch { return false; }
}

/** Resumo do cookies.txt atual (sem conteúdo): tem, válido, idade, validade. */
export function statusCookiesPlay(dir, { agora = Date.now() } = {}) {
  const caminho = caminhoCookiesPlay(dir);
  let stat;
  try { stat = fs.statSync(caminho); } catch { return { tem: false, valido: false }; }
  if (!stat.isFile() || !stat.size) return { tem: false, valido: false };
  let validacao;
  try {
    validacao = validarCookiesPlay(fs.readFileSync(caminho), { agora });
  } catch {
    return { tem: true, valido: false, motivo: 'não consegui ler', idadeMs: agora - stat.mtimeMs };
  }
  if (validacao.ok && cookiesMortos(dir, stat.mtimeMs)) {
    return {
      tem: true,
      valido: false,
      mortos: true,
      motivo: 'sessão rotacionada/inválida no YouTube — exporta de novo em janela anônima (youtube.com/robots.txt) e manda #cookies',
      total: validacao.total || 0,
      expiraEm: validacao.expiraEm || null,
      idadeMs: Math.max(0, agora - stat.mtimeMs),
    };
  }
  return {
    tem: true,
    valido: validacao.ok,
    suspeitos: validacao.ok && cookiesSuspeitos(dir, stat.mtimeMs),
    motivo: validacao.ok ? null : validacao.motivo,
    total: validacao.total || 0,
    expiraEm: validacao.expiraEm || null,
    idadeMs: Math.max(0, agora - stat.mtimeMs),
  };
}

/**
 * Valida e salva atômico (0600). O anterior vira cookies.txt.bak.
 * Retorna o resumo da validação; nunca o conteúdo.
 */
export function salvarCookiesPlay(dir, entrada, { agora = Date.now() } = {}) {
  const validacao = validarCookiesPlay(entrada, { agora });
  if (!validacao.ok) return validacao;
  const caminho = caminhoCookiesPlay(dir);
  const reserva = `${caminho}.bak`;
  const tmp = path.join(dir, `.cookies-${process.pid}-${agora}.tmp`);
  fs.writeFileSync(tmp, validacao.textoFiltrado, { mode: 0o600 });
  try { fs.chmodSync(tmp, 0o600); } catch {}
  try {
    if (fs.existsSync(caminho)) {
      fs.copyFileSync(caminho, reserva);
      try { fs.chmodSync(reserva, 0o600); } catch {}
    }
    fs.renameSync(tmp, caminho);
  } catch (e) {
    try { fs.unlinkSync(tmp); } catch {}
    throw e;
  }
  try { fs.chmodSync(caminho, 0o600); } catch {}
  try { fs.unlinkSync(caminhoMarcadorMortos(dir)); } catch {}
  try { fs.unlinkSync(caminhoMarcadorSuspeitos(dir)); } catch {}
  const { textoFiltrado, ...resumo } = validacao;
  return resumo;
}

/** Apaga cookies.txt e a reserva. Retorna se tinha algo. */
export function apagarCookiesPlay(dir) {
  let tinha = false;
  for (const nome of ['cookies.txt', 'cookies.txt.bak', '.cookies-mortos.json', '.cookies-suspeitos.json']) {
    try { fs.unlinkSync(path.join(dir, nome)); if (!nome.startsWith('.cookies-')) tinha = true; } catch {}
  }
  return tinha;
}

/** Idade curta legível: "hoje", "3d", "2sem". */
export function idadeCookiesTexto(idadeMs) {
  const dias = Math.floor((idadeMs || 0) / 86400000);
  if (dias <= 0) return 'hoje';
  if (dias === 1) return '1 dia';
  if (dias < 14) return `${dias} dias`;
  return `${Math.floor(dias / 7)} sem`;
}

/** Linha curta pro #diagnostico / #cookies status (sem conteúdo). */
export function textoStatusCookies(status) {
  if (!status?.tem) return 'não';
  if (status.mortos) return `sim, mas MORTO (${status.motivo || 'sessão rotacionada'})`;
  if (!status.valido) return `sim, mas inválido/vencido (${status.motivo || '?'}) — manda um novo com #cookies`;
  if (status.suspeitos) return `sim (formato válido, ${status.total} cookies, mas o YouTube RECUSOU logado no último play — sessão pode ter rotacionado ou IP marcado; cookie fresco em janela anônima é o teste)`;
  const validade = status.expiraEm
    ? `, vale até ${new Date(status.expiraEm).toLocaleDateString('pt-BR')}`
    : ', sem data de validade no arquivo';
  return `sim (válido, ${status.total} cookies, guardado ${idadeCookiesTexto(status.idadeMs)}${validade})`;
}
