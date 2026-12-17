const CHAVES_MENSAGEM_ENCAPSULADA = [
  'groupStatusMentionMessage',
  'statusMentionMessage',
  'ephemeralMessage',
  'viewOnceMessage',
  'viewOnceMessageV2',
  'viewOnceMessageV2Extension',
  'deviceSentMessage',
  'documentWithCaptionMessage',
];
const CHAVES_STATUS_GRUPO = ['groupStatusMentionMessage', 'statusMentionMessage'];
export const JANELA_MENCOES_MS = 8_000;
export const LIMIAR_MENCOES_MASSA = 10;

function mensagemInicial(entrada) {
  return entrada?.message && typeof entrada.message === 'object'
    ? entrada.message
    : entrada && typeof entrada === 'object' ? entrada : {};
}

/** Retira wrappers comuns do Baileys sem percorrer conteúdo citado de terceiros. */
export function desembrulharMensagemWhatsApp(entrada) {
  let mensagem = mensagemInicial(entrada);

  for (let profundidade = 0; profundidade < 12; profundidade += 1) {
    let interna = null;
    for (const chave of CHAVES_MENSAGEM_ENCAPSULADA) {
      const candidata = mensagem[chave]?.message;
      if (candidata && typeof candidata === 'object' && candidata !== mensagem) {
        interna = candidata;
        break;
      }
    }
    if (!interna) break;
    mensagem = interna;
  }

  return mensagem;
}

/** Extrai somente texto/legenda enviados, sem incluir citações ou metadados. */
export function extrairTextoMensagemWhatsApp(entrada) {
  const mensagem = desembrulharMensagemWhatsApp(entrada);
  const textos = [
    mensagem.conversation,
    mensagem.extendedTextMessage?.text,
    mensagem.imageMessage?.caption,
    mensagem.videoMessage?.caption,
    mensagem.documentMessage?.caption,
  ];
  const texto = textos.find((valor) => typeof valor === 'string' && valor.length > 0) || '';
  return texto.trim();
}

/** Detecta menções a status mesmo quando o WhatsApp as encapsula. */
export function temMencaoStatusMensagemWhatsApp(entrada) {
  let mensagem = mensagemInicial(entrada);
  for (let profundidade = 0; profundidade < 12; profundidade += 1) {
    if (CHAVES_STATUS_GRUPO.some((chave) => mensagem[chave])) return true;
    let interna = null;
    for (const chave of CHAVES_MENSAGEM_ENCAPSULADA) {
      const candidata = mensagem[chave]?.message;
      if (candidata && typeof candidata === 'object' && candidata !== mensagem) {
        interna = candidata;
        break;
      }
    }
    if (!interna) break;
    mensagem = interna;
  }
  return false;
}

/** Reúne JIDs marcados, ignorando respostas citadas para não punir citação alheia. */
export function obterMencoesMensagemWhatsApp(entrada) {
  const raiz = mensagemInicial(entrada);
  const ids = new Set();
  const visitados = new Set();
  const ignorar = new Set([
    'quotedMessage', 'mediaKey', 'fileSha256', 'fileEncSha256', 'jpegThumbnail',
    'thumbnail', 'streamingSidecar', 'messageSecret', 'appStateKeyShare',
  ]);
  let visitadosTotal = 0;

  const percorrer = (valor, profundidade) => {
    if (!valor || typeof valor !== 'object' || profundidade > 8 || visitadosTotal >= 3000) return;
    if (Buffer.isBuffer(valor) || ArrayBuffer.isView(valor) || visitados.has(valor)) return;
    visitados.add(valor);
    visitadosTotal += 1;
    if (Array.isArray(valor)) {
      for (const item of valor) percorrer(item, profundidade + 1);
      return;
    }
    for (const [chave, conteudo] of Object.entries(valor)) {
      if (ignorar.has(chave)) continue;
      if (chave === 'mentionedJid' && Array.isArray(conteudo)) {
        for (const jid of conteudo) {
          if (typeof jid === 'string' && jid.trim()) ids.add(jid.trim());
        }
        continue;
      }
      if (conteudo && typeof conteudo === 'object') percorrer(conteudo, profundidade + 1);
    }
  };

  percorrer(raiz, 0);
  return [...ids];
}

/** Conta menções em sequência: 10 em uma mensagem ou em duas+ mensagens na janela. */
export function registrarMencoesRecentes(historico, quantidade, agora = Date.now()) {
  const recentes = (Array.isArray(historico) ? historico : []).filter((item) =>
    Number.isFinite(item?.quando) && item.quando <= agora && agora - item.quando < JANELA_MENCOES_MS,
  );
  const qtd = Number.isFinite(quantidade) ? Math.max(0, Math.floor(quantidade)) : 0;
  if (qtd > 0) recentes.push({ quando: agora, quantidade: qtd });
  const total = recentes.reduce((soma, item) => soma + item.quantidade, 0);
  return {
    historico: recentes,
    total,
    disparou: recentes.some((item) => item.quantidade >= LIMIAR_MENCOES_MASSA)
      || (recentes.length >= 2 && total >= LIMIAR_MENCOES_MASSA),
  };
}
