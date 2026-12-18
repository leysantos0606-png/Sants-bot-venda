export const TIPO_MESSAGE_EDIT_PADRAO = 14;

export const REACOES_STATUS_SANTS = Object.freeze(['👻', '🏮', '✨', '🕯️', '🌙']);

/** Retorna o conteúdo novo quando o update do Baileys representa uma edição. */
export function obterMensagemEditada(update, tipoMessageEdit = TIPO_MESSAGE_EDIT_PADRAO) {
  const protocolo = update?.message?.protocolMessage;
  if (!protocolo?.editedMessage) return null;
  const tipo = protocolo.type;
  const ehEdicao = tipo === tipoMessageEdit
    || String(tipo || '').toUpperCase() === 'MESSAGE_EDIT'
    || tipo == null;
  return ehEdicao ? protocolo.editedMessage : null;
}

export function ehStatusWhatsApp(msg) {
  return msg?.key?.remoteJid === 'status@broadcast';
}

export function selecionarReacaoStatus(random = Math.random) {
  const valor = Number(random());
  const faixa = Number.isFinite(valor) ? Math.min(0.999999999, Math.max(0, valor)) : 0;
  const indice = Math.floor(faixa * REACOES_STATUS_SANTS.length);
  return REACOES_STATUS_SANTS[indice];
}
