// Figurinhas da Sants: acervo que o mestre e a mãe montam mandando
// figurinha uma por uma no PV dela. Fica em stickers/sants/ (fora do
// GitHub, dentro do backup externo — a pasta stickers/ inteira entra
// no zip — e o reset --hard do #atualizar não apaga untracked).
// Ao enviar, pacote e autor vão como "Sants" no EXIF do WebP
// (metadata do pacote, sem texto escrito na figurinha). O arquivo
// guardado é o original: animada e transparência ficam intactas.

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const PACK_FIGURINHAS_SANTS = 'Sants';
export const AUTOR_FIGURINHAS_SANTS = 'Sants';
// Teto seguro: dois packs cabem folgados; evita encher o host.
export const MAX_FIGURINHAS_SANTS = 500;
export const MAX_BYTES_FIGURINHA_SANTS = 1024 * 1024;

export function pastaFigurinhasSants(baseDir) {
  return path.join(baseDir, 'stickers', 'sants');
}

export function ehWebp(buffer) {
  return Buffer.isBuffer(buffer) && buffer.length >= 12
    && buffer.toString('ascii', 0, 4) === 'RIFF'
    && buffer.toString('ascii', 8, 12) === 'WEBP';
}

export function listarFigurinhasSants(baseDir) {
  try {
    return fs.readdirSync(pastaFigurinhasSants(baseDir))
      .filter((f) => /^sants-[a-f0-9]{64}\.webp$/i.test(f))
      .sort();
  } catch {
    return [];
  }
}

/**
 * Salva uma figurinha no acervo dela, deduplicando pelo hash do
 * conteúdo. Devolve { ok, nova, total, arquivo } ou { ok:false, motivo }
 * com motivo 'formato' | 'tamanho' | 'limite'.
 */
export function salvarFigurinhaSants(baseDir, buffer, {
  maxFigurinhas = MAX_FIGURINHAS_SANTS,
  maxBytes = MAX_BYTES_FIGURINHA_SANTS,
} = {}) {
  if (!ehWebp(buffer)) return { ok: false, motivo: 'formato' };
  if (buffer.length > maxBytes) return { ok: false, motivo: 'tamanho' };
  const pasta = pastaFigurinhasSants(baseDir);
  fs.mkdirSync(pasta, { recursive: true });
  const hash = crypto.createHash('sha256').update(buffer).digest('hex');
  const arquivo = `sants-${hash}.webp`;
  const destino = path.join(pasta, arquivo);
  const existentes = listarFigurinhasSants(baseDir);
  if (existentes.includes(arquivo)) {
    return { ok: true, nova: false, total: existentes.length, arquivo };
  }
  if (existentes.length >= maxFigurinhas) {
    return { ok: false, motivo: 'limite', total: existentes.length };
  }
  // Escrita atômica: crash no meio não deixa figurinha truncada.
  const tmp = `${destino}.tmp-${process.pid}-${Date.now()}`;
  fs.writeFileSync(tmp, buffer);
  fs.renameSync(tmp, destino);
  return { ok: true, nova: true, total: existentes.length + 1, arquivo };
}

// Dimensões de um WebP simples (VP8/VP8L) pra montar o VP8X quando
// ele não existe — sem VP8X o chunk EXIF não é aceito e a figurinha
// fica cinza. Devolve { largura, altura, alpha, animada } ou null.
function infoWebp(buffer) {
  let offset = 12;
  let animada = false;
  let alpha = false;
  while (offset + 8 <= buffer.length) {
    const tag = buffer.toString('ascii', offset, offset + 4);
    const tamanho = buffer.readUInt32LE(offset + 4);
    const dados = offset + 8;
    if (tag === 'VP8X' && tamanho >= 10) {
      const flags = buffer[dados];
      return {
        largura: buffer.readUIntLE(dados + 4, 3) + 1,
        altura: buffer.readUIntLE(dados + 7, 3) + 1,
        alpha: !!(flags & 0x10),
        animada: !!(flags & 0x02),
        temVp8x: true,
      };
    }
    if (tag === 'ANIM' || tag === 'ANMF') animada = true;
    if (tag === 'ALPH') alpha = true;
    if (tag === 'VP8 ' && tamanho >= 10) {
      // Frame tag (3) + magic 9d 01 2a (3) + escala/dimensões (4).
      if (buffer[dados + 3] === 0x9d && buffer[dados + 4] === 0x01 && buffer[dados + 5] === 0x2a) {
        return {
          largura: buffer.readUInt16LE(dados + 6) & 0x3fff,
          altura: buffer.readUInt16LE(dados + 8) & 0x3fff,
          alpha, animada, temVp8x: false,
        };
      }
    }
    if (tag === 'VP8L' && tamanho >= 5 && buffer[dados] === 0x2f) {
      const bits = buffer.readUInt32LE(dados + 1);
      return {
        largura: (bits & 0x3fff) + 1,
        altura: ((bits >> 14) & 0x3fff) + 1,
        alpha: !!((bits >> 28) & 1),
        animada, temVp8x: false,
      };
    }
    offset = dados + tamanho + (tamanho % 2);
  }
  return null;
}

/**
 * Grava pacote/autor no EXIF do WebP (o Baileys 7 ignora
 * packname/author do sendMessage). Substitui EXIF antigo, preserva
 * animação/transparência e cria o VP8X quando falta. Se não der pra
 * ler o WebP, devolve o original (figurinha aparecendo > nome).
 */
export function escreverExifFigurinha(buffer, packname, author) {
  if (!ehWebp(buffer)) return buffer;
  const info = infoWebp(buffer);
  if (!info || !info.largura || !info.altura) return buffer;
  const json = JSON.stringify({
    'sticker-pack-id': `sants-bot-${String(packname).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'pack'}`,
    'sticker-pack-name': packname,
    'sticker-pack-publisher': author,
    'android-app-store-link': 'https://play.google.com/store/apps/details?id=com.whatsapp',
    'ios-app-store-link': 'https://apps.apple.com/app/whatsapp-messenger/id310633997',
  });
  const jsonBuf = Buffer.from(json, 'utf8');
  // Cabeçalho TIFF do EXIF (22 bytes; bytes 14-17 = tamanho do JSON).
  const cabecalho = Buffer.from([0x49, 0x49, 0x2A, 0x00, 0x08, 0x00, 0x00, 0x00, 0x01, 0x00, 0x41, 0x57, 0x07, 0x00, 0x00, 0x00, 0x00, 0x00, 0x16, 0x00, 0x00, 0x00]);
  cabecalho.writeUInt32LE(jsonBuf.length, 14);
  const dadosExif = Buffer.concat([cabecalho, jsonBuf]);
  const chunkExif = Buffer.alloc(8 + dadosExif.length + (dadosExif.length % 2));
  chunkExif.write('EXIF', 0, 'ascii');
  chunkExif.writeUInt32LE(dadosExif.length, 4);
  dadosExif.copy(chunkExif, 8);

  const partes = [buffer.subarray(0, 12)];
  if (!info.temVp8x) {
    const vp8x = Buffer.alloc(18);
    vp8x.write('VP8X', 0, 'ascii');
    vp8x.writeUInt32LE(10, 4);
    vp8x[8] = 0x08 | (info.alpha ? 0x10 : 0) | (info.animada ? 0x02 : 0); // EXIF (+alpha/animação)
    vp8x.writeUIntLE(info.largura - 1, 12, 3);
    vp8x.writeUIntLE(info.altura - 1, 15, 3);
    partes.push(vp8x, chunkExif);
  }
  let offset = 12;
  let inserido = !info.temVp8x;
  while (offset + 8 <= buffer.length) {
    const tag = buffer.toString('ascii', offset, offset + 4);
    const tamanho = buffer.readUInt32LE(offset + 4);
    const fim = offset + 8 + tamanho + (tamanho % 2);
    if (tag === 'EXIF') { offset = fim; continue; }
    const pedaco = Buffer.from(buffer.subarray(offset, Math.min(fim, buffer.length)));
    if (tag === 'VP8X' && pedaco.length >= 18) pedaco[8] |= 0x08; // flag EXIF
    partes.push(pedaco);
    if (!inserido && tag === 'VP8X') { partes.push(chunkExif); inserido = true; }
    offset = fim;
  }
  if (!inserido) return buffer;
  const saida = Buffer.concat(partes);
  saida.writeUInt32LE(saida.length - 8, 4); // tamanho do RIFF
  return saida;
}

/** Figurinha dela pronta pra enviar: bytes com pacote/autor Sants. */
export function figurinhaSantsParaEnviar(buffer) {
  return escreverExifFigurinha(buffer, PACK_FIGURINHAS_SANTS, AUTOR_FIGURINHAS_SANTS);
}

/**
 * Sorteia uma do acervo (evitando repetir a última da conversa).
 * Devolve { arquivo, buffer } já com metadata Sants, ou null se vazio.
 */
export function sortearFigurinhaSants(baseDir, { evitar = null, aleatorio = Math.random } = {}) {
  const arquivos = listarFigurinhasSants(baseDir);
  if (!arquivos.length) return null;
  const opcoes = arquivos.length > 1 ? arquivos.filter((f) => f !== evitar) : arquivos;
  const arquivo = opcoes[Math.floor(aleatorio() * opcoes.length)] || opcoes[0];
  try {
    const bruto = fs.readFileSync(path.join(pastaFigurinhasSants(baseDir), arquivo));
    if (!ehWebp(bruto)) return null;
    return { arquivo, buffer: figurinhaSantsParaEnviar(bruto) };
  } catch {
    return null;
  }
}

/** Pedido natural de figurinha dela ("manda uma figurinha sua, Sants"). */
export function pedidoFigurinhaSants(texto) {
  const t = String(texto || '').toLowerCase();
  if (!/figurinha|sticker/.test(t)) return false;
  // Criar figurinha de foto/vídeo é o #figurinha, não o acervo dela.
  if (/faz|cria|transforma|converte|dessa foto|desse v[ií]deo|da foto|do v[ií]deo/.test(t)) return false;
  return /(manda|envia|quero|mostra|joga|solta).{0,30}(figurinha|sticker)/.test(t)
    || /(figurinha|sticker).{0,20}(sua|tua|da sants|dela|do seu pack|do teu pack)/.test(t)
    || /\bsants\b.{0,20}(figurinha|sticker)/.test(t);
}

/**
 * Confirmação sem spam enquanto o pack chega uma por uma: texto na
 * primeira, a cada 10 salvas ou se passaram 20s da última confirmação.
 * (Cada figurinha ainda ganha reação ✅ no handler.)
 */
export function deveConfirmarSalvamento({ total, ultimaConfirmacao = 0, agora = Date.now() }) {
  if (!total) return false;
  if (total === 1 || total % 10 === 0) return true;
  return agora - ultimaConfirmacao >= 20000;
}

// #salvarfig on/off (dono/mãe): padrão ligado; off para de guardar
// figurinha que chega no PV, sem apagar acervo nem travar #figsants.
export function salvarFigSantsLigado(config) {
  return config?.salvarFigSants !== false;
}
export function interpretarSalvarFig(arg) {
  const a = String(arg || '').toLowerCase();
  if (['on', 'ligar', 'liga', 'ativar', 'ativa'].includes(a)) return true;
  if (['off', 'desligar', 'desliga', 'desativar', 'desativa', 'parar', 'para'].includes(a)) return false;
  return null;
}

export function textoAcervoVazioSants(prefixo = '#') {
  return `🏷️ Ainda não tenho figurinha minha, mestre e mãe ainda não mandaram os packs no meu PV. Manda uma por uma lá que eu guardo e depois mando com ${prefixo}figsants 👻`;
}
