// Anti-link só pune link que a própria pessoa escreveu na mensagem dela.
//
// Causa do ban errado (30/12): clicar ÁUDIO no card do #play reemite uma
// mensagem sintética "#play __formato:audio <url>" em nome da pessoa, e o
// anti-link lia essa URL como se ela tivesse mandado link no grupo.
// O mesmo vale pra legenda de mídia, card, mensagem citada, descrição e
// encaminhada: nada disso é texto escrito pela pessoa naquela mensagem.

const IDS_SINTETICOS = /^(playbotao|escolhabotao|menubotao|fila)-/;

function desembrulhar(m) {
  let atual = m || {};
  for (let i = 0; i < 4; i++) {
    const dentro = atual.ephemeralMessage?.message || atual.viewOnceMessage?.message
      || atual.viewOnceMessageV2?.message || atual.deviceSentMessage?.message;
    if (!dentro) break;
    atual = dentro;
  }
  return atual;
}

/**
 * Texto que conta pro anti-link/anti-link GP: só o que a pessoa digitou
 * (conversation ou extendedTextMessage.text), sem citação, sem legenda de
 * mídia, sem card/preview, sem encaminhada e sem comando (#play <link>
 * é pedido de música, não link jogado no grupo). Áudio nunca conta.
 */
export function textoParaAntilink(msg, prefixo = '#') {
  if (!msg?.message) return '';
  // Mensagem reemitida pela própria Sants (clique em botão/card, fila):
  // nunca é a pessoa escrevendo.
  if (msg.__quoted || IDS_SINTETICOS.test(String(msg.key?.id || ''))) return '';
  const m = desembrulhar(msg.message);
  // Mídia (áudio, imagem, vídeo, documento, figurinha): legenda/card não
  // é texto digitado pra jogar link no grupo.
  if (m.audioMessage || m.imageMessage || m.videoMessage || m.documentMessage
    || m.stickerMessage || m.ptvMessage) return '';
  const ext = m.extendedTextMessage;
  const texto = String(m.conversation || ext?.text || '').trim();
  if (!texto) return '';
  // Encaminhada: quem escreveu foi outra pessoa.
  const ctx = ext?.contextInfo;
  if (ctx?.isForwarded || (ctx?.forwardingScore || 0) > 0) return '';
  // Comando da Sants (#play <link>, #baixar <link>...): o link é o
  // argumento do comando, não link mandado no grupo.
  if (prefixo && texto.startsWith(prefixo)) return '';
  return texto;
}
