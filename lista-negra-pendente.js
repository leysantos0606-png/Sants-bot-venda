// Pergunta pendente da lista negra depois de alguém ser removido.
//
// A resposta pode vir citando a pergunta ("✅ Sim", igual ao botão) ou
// solta logo depois ("sim"). Só admin do grupo, dono ou mãe decide;
// membro comum não consome a pendência. Ela expira sozinha.

export const EXPIRACAO_LISTA_NEGRA_MS = 5 * 60 * 1000;

export function criarEstadoListaNegra() {
  return { pendentes: new Map(), resolvidas: new Map() };
}

function idsUnicos(ids) {
  return [...new Set((Array.isArray(ids) ? ids : [ids]).filter(Boolean).map(String))];
}

export function registrarPerguntaListaNegra(estado, chatId, alvoIds, agora = Date.now()) {
  const ids = idsUnicos(alvoIds);
  if (!chatId || !ids.length) return null;
  const fila = (estado.pendentes.get(chatId) || [])
    .filter((p) => agora - p.quando <= EXPIRACAO_LISTA_NEGRA_MS);
  // Mesma pessoa removida de novo não duplica a pergunta na fila.
  const semMesmoAlvo = fila.filter((p) => !p.alvoIds.some((id) => ids.includes(id)));
  const pendente = { alvo: ids[0], alvoIds: ids, quando: agora };
  semMesmoAlvo.push(pendente);
  estado.pendentes.set(chatId, semMesmoAlvo);
  return pendente;
}

export function interpretarRespostaListaNegra(texto) {
  const limpo = String(texto || '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (['sim', 's', 'pode', 'pode colocar', 'coloca', 'coloca sim'].includes(limpo)) return 'sim';
  if (['nao', 'n', 'nao coloca', 'deixa', 'deixa pra la'].includes(limpo)) return 'nao';
  return null;
}

export function ehCitacaoPerguntaListaNegra(textoCitado) {
  const t = String(textoCitado || '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  return t.includes('lista negra') && t.includes('quer que eu coloque');
}

function citacaoCombinaPendente(textoCitado, pendente) {
  if (!ehCitacaoPerguntaListaNegra(textoCitado)) return false;
  const digitosCitados = String(textoCitado).replace(/\D/g, '');
  // A pergunta cita @número/@LID do alvo; se nenhum dígito bater, pode
  // ser pergunta de outro removido (fila) — não decide a errada.
  return pendente.alvoIds.some((id) => {
    const digitos = String(id).split('@')[0].replace(/\D/g, '');
    return digitos && digitosCitados.includes(digitos);
  });
}

export function decidirRespostaListaNegra(estado, {
  chatId, texto, textoCitado = '', podeDecidir = false, agora = Date.now(),
} = {}) {
  const resposta = interpretarRespostaListaNegra(texto);
  if (!resposta || !chatId) return { acao: 'ignorar', resposta };
  const citandoPergunta = ehCitacaoPerguntaListaNegra(textoCitado);
  // "sim" citando outra conversa não é resposta pra pergunta dela.
  if (textoCitado && !citandoPergunta) return { acao: 'ignorar', resposta };

  const fila = estado.pendentes.get(chatId) || [];
  const vivas = fila.filter((p) => agora - p.quando <= EXPIRACAO_LISTA_NEGRA_MS);
  const expiradas = fila.filter((p) => agora - p.quando > EXPIRACAO_LISTA_NEGRA_MS);
  if (vivas.length) estado.pendentes.set(chatId, vivas);
  else estado.pendentes.delete(chatId);

  if (!vivas.length) {
    if (citandoPergunta && expiradas.length) {
      return { acao: podeDecidir ? 'expirada' : 'sem-permissao', resposta, pendente: expiradas[0] };
    }
    const resolvida = estado.resolvidas.get(chatId);
    if (citandoPergunta && resolvida && agora - resolvida.quando <= EXPIRACAO_LISTA_NEGRA_MS) {
      return { acao: 'ja-resolvida', resposta, pendente: resolvida.pendente };
    }
    return { acao: 'ignorar', resposta };
  }

  const pendente = citandoPergunta
    ? vivas.find((p) => citacaoCombinaPendente(textoCitado, p)) || (vivas.length === 1 ? vivas[0] : null)
    : vivas[0];
  if (!pendente) return { acao: 'ignorar', resposta };
  if (!podeDecidir) return { acao: 'sem-permissao', resposta, pendente };

  const restantes = vivas.filter((p) => p !== pendente);
  if (restantes.length) estado.pendentes.set(chatId, restantes);
  else estado.pendentes.delete(chatId);
  estado.resolvidas.set(chatId, { pendente, quando: agora });
  return { acao: resposta === 'sim' ? 'adicionar' : 'cancelar', resposta, pendente };
}
