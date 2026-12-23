// Áudio citado numa mensagem de texto: a mãe cita o próprio PTT e
// escreve "Veja esse áudio sants" — o texto citado vem vazio, então
// sem baixar/transcrever a citada ela respondia genérico sem ouvir.

const WRAPPERS = [
  'groupStatusMentionMessage',
  'statusMentionMessage',
  'ephemeralMessage',
  'viewOnceMessage',
  'viewOnceMessageV2',
  'deviceSentMessage',
  'documentWithCaptionMessage',
];

export function desembrulharMensagem(mensagem) {
  let m = mensagem || {};
  for (let i = 0; i < 6; i++) {
    const dentro = WRAPPERS.map((chave) => m[chave]?.message).find(Boolean);
    if (!dentro) break;
    m = dentro;
  }
  return m;
}

export function contextoDaMensagemBruta(msg) {
  const m = desembrulharMensagem(msg?.message || msg || {});
  for (const conteudo of Object.values(m)) {
    if (conteudo && typeof conteudo === 'object' && conteudo.contextInfo?.quotedMessage) {
      return conteudo.contextInfo;
    }
  }
  return null;
}

function mesmoJidSimples(a, b) {
  if (!a || !b) return false;
  if (a === b) return true;
  const [usuarioA, servidorA] = String(a).split('@');
  const [usuarioB, servidorB] = String(b).split('@');
  return servidorA === servidorB && usuarioA.split(':')[0] === usuarioB.split(':')[0];
}

/**
 * Extrai o áudio/PTT citado, com a chave da mensagem ORIGINAL
 * (stanzaId + participant do contextInfo) pra download/reupload.
 * Devolve null quando a citação não é áudio (texto/foto/etc.).
 */
export function extrairAudioCitado(msg, { chatId = null, idsBot = [] } = {}) {
  const ctx = contextoDaMensagemBruta(msg);
  if (!ctx?.quotedMessage) return null;
  const citada = desembrulharMensagem(ctx.quotedMessage);
  const audioMessage = citada?.audioMessage;
  if (!audioMessage) return null;
  const participant = ctx.participant || ctx.participantAlt || undefined;
  const remoteJid = chatId || msg?.key?.remoteJid || undefined;
  return {
    contextInfo: ctx,
    citada,
    audioMessage,
    segundos: Number(audioMessage.seconds || 0),
    mimetype: audioMessage.mimetype || 'audio/ogg',
    ptt: !!audioMessage.ptt,
    mensagemDownload: {
      key: {
        ...(remoteJid ? { remoteJid } : {}),
        ...(ctx.stanzaId ? { id: ctx.stanzaId } : {}),
        ...(participant ? { participant } : {}),
        fromMe: !!participant && idsBot.some((id) => mesmoJidSimples(participant, id)),
      },
      message: citada,
    },
  };
}

/**
 * Baixa e transcreve o áudio citado pelo fluxo existente.
 * null = não era áudio citado. { ok:false, motivo } = falha honesta
 * (longo/download/transcricao), sem fingir que ouviu.
 */
export async function ouvirAudioCitado(msg, {
  chatId = null,
  idsBot = [],
  download,
  transcrever,
  maxSegundos = 300,
  tentativas = 3,
} = {}) {
  const audio = extrairAudioCitado(msg, { chatId, idsBot });
  if (!audio) return null;
  if (audio.segundos > maxSegundos) return { ok: false, motivo: 'longo', ...audio };
  let buffer;
  try {
    buffer = await download(audio.mensagemDownload, 'buffer', {});
  } catch (erro) {
    return { ok: false, motivo: 'download', erro, ...audio };
  }
  if (!buffer?.length) return { ok: false, motivo: 'download', ...audio };
  let transcricao = '';
  for (let tentativa = 0; tentativa < tentativas && !transcricao.trim(); tentativa++) {
    transcricao = await transcrever(buffer, audio.mimetype).catch(() => '');
  }
  if (!transcricao.trim() || transcricao.includes('[inaudível]')) {
    return { ok: false, motivo: 'transcricao', ...audio };
  }
  return { ok: true, transcricao: transcricao.trim(), ...audio };
}

/** Texto pra IA: conteúdo ouvido + o que a pessoa escreveu citando. */
export function montarTextoAudioCitado(textoEscrito, transcricao) {
  const escrito = String(textoEscrito || '').trim();
  const ouvido = String(transcricao || '').trim().slice(0, 1200);
  return `[A pessoa citou um áudio dizendo: ${ouvido}]`
    + (escrito ? `\n[A pessoa escreveu citando esse áudio: ${escrito}]` : '');
}
