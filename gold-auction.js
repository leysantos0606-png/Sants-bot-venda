export const LEILAO_GOLD_DURACAO_INICIAL_MS = 60_000;
export const LEILAO_GOLD_PRORROGACAO_MS = 20_000;
export const LEILAO_GOLD_LIMITE = 1_000_000_000_000;
export const LEILAO_GOLD_MAX_ITEM_CHARS = 100;

function validarValor(valor) {
  if (!Number.isSafeInteger(valor) || valor <= 0 || valor > LEILAO_GOLD_LIMITE) {
    throw new RangeError(`O lance precisa ser Gold inteiro entre 1 e ${LEILAO_GOLD_LIMITE}.`);
  }
  return valor;
}

export function validarLeilaoGold(leilao) {
  if (!leilao || typeof leilao !== 'object'
      || typeof leilao.id !== 'string' || !leilao.id
      || typeof leilao.grupo !== 'string' || !leilao.grupo
      || typeof leilao.vendedor !== 'string' || !leilao.vendedor
      || typeof leilao.item !== 'string' || !leilao.item.trim()
      || leilao.item.length > LEILAO_GOLD_MAX_ITEM_CHARS
      || !['player', 'exclusive'].includes(leilao.tipo || 'player')
      || ((leilao.tipo || 'player') === 'exclusive' && (typeof leilao.itemId !== 'string' || !leilao.itemId))
      || !['open', 'finished', 'cancelled'].includes(leilao.status)) {
    throw new TypeError('Dados inválidos do leilão em Gold.');
  }
  validarValor(leilao.lanceInicial);
  if (!Number.isSafeInteger(leilao.lanceAtual) || leilao.lanceAtual < 0 || leilao.lanceAtual > LEILAO_GOLD_LIMITE) {
    throw new RangeError('Lance atual inválido no leilão em Gold.');
  }
  if (leilao.lider !== null && (typeof leilao.lider !== 'string' || !leilao.lider
      || leilao.lanceAtual < leilao.lanceInicial)) {
    throw new TypeError('Líder ou valor do lance inválido no leilão em Gold.');
  }
  if (leilao.lider === null && leilao.lanceAtual !== 0) {
    throw new TypeError('Leilão sem líder não pode ter lance reservado.');
  }
  if (!Number.isFinite(leilao.criadoEm) || leilao.criadoEm <= 0) {
    throw new TypeError('Data de criação inválida no leilão em Gold.');
  }
  if (leilao.status === 'open' && (!Number.isFinite(leilao.terminaEm) || leilao.terminaEm <= 0)) {
    throw new TypeError('Prazo inválido no leilão em Gold.');
  }
  if (leilao.status !== 'open' && (!Number.isFinite(leilao.encerradoEm) || leilao.encerradoEm <= 0)) {
    throw new TypeError('Data de encerramento inválida no leilão em Gold.');
  }
  return true;
}

export function criarLeilaoGold({ id, grupo, vendedor, item, lanceInicial, agora = Date.now(), tipo = 'player', itemId = null }) {
  const titulo = String(item || '').trim();
  validarValor(lanceInicial);
  if (typeof id !== 'string' || !id || typeof grupo !== 'string' || !grupo
      || typeof vendedor !== 'string' || !vendedor || !titulo
      || titulo.length > LEILAO_GOLD_MAX_ITEM_CHARS
      || !['player', 'exclusive'].includes(tipo)
      || (tipo === 'exclusive' && (typeof itemId !== 'string' || !itemId))
      || !Number.isFinite(agora) || agora <= 0
      || !Number.isSafeInteger(agora + LEILAO_GOLD_DURACAO_INICIAL_MS)) {
    throw new TypeError(`Informe um item com até ${LEILAO_GOLD_MAX_ITEM_CHARS} caracteres e dados válidos para abrir o leilão.`);
  }
  return {
    id,
    grupo,
    vendedor,
    item: titulo,
    tipo,
    itemId,
    lanceInicial,
    lanceAtual: 0,
    lider: null,
    status: 'open',
    criadoEm: agora,
    terminaEm: agora + LEILAO_GOLD_DURACAO_INICIAL_MS,
    encerradoEm: null,
  };
}

export function registrarLanceLeilaoGold(leilao, { jid, valor, agora = Date.now() }) {
  validarLeilaoGold(leilao);
  if (leilao.status !== 'open') throw new Error('Este leilão não está aceitando lances.');
  if (!Number.isFinite(agora) || agora <= 0) throw new TypeError('Horário inválido para o lance.');
  if (agora >= leilao.terminaEm) throw new Error('O tempo do leilão acabou; o maior lance está sendo fechado.');
  if (typeof jid !== 'string' || !jid) throw new TypeError('Participante inválido.');
  if (jid === leilao.vendedor && (leilao.tipo || 'player') !== 'exclusive') {
    throw new Error('Quem anunciou o item não pode dar lance nele.');
  }
  validarValor(valor);
  const minimo = leilao.lider ? leilao.lanceAtual + 1 : leilao.lanceInicial;
  if (!Number.isSafeInteger(minimo) || valor < minimo) {
    throw new RangeError(`O próximo lance precisa ser de pelo menos ${minimo} Gold.`);
  }
  const lanceAnterior = { jid: leilao.lider, valor: leilao.lanceAtual };
  leilao.lider = jid;
  leilao.lanceAtual = valor;
  leilao.terminaEm = Math.max(leilao.terminaEm, agora + LEILAO_GOLD_PRORROGACAO_MS);
  return { lanceAnterior, terminaEm: leilao.terminaEm };
}

export function finalizarLeilaoGold(leilao, agora = Date.now()) {
  validarLeilaoGold(leilao);
  if (leilao.status !== 'open') throw new Error('Este leilão já foi encerrado.');
  if (!Number.isFinite(agora) || agora < leilao.terminaEm) throw new Error('O prazo do leilão ainda não terminou.');
  leilao.status = 'finished';
  leilao.encerradoEm = agora;
  return { lider: leilao.lider, lance: leilao.lanceAtual };
}

export function cancelarLeilaoGold(leilao, jid, agora = Date.now()) {
  validarLeilaoGold(leilao);
  if (leilao.status !== 'open') throw new Error('Este leilão não está aberto.');
  if (jid !== leilao.vendedor) throw new Error('Só quem anunciou o item pode cancelar o leilão.');
  if (!Number.isFinite(agora) || agora <= 0) throw new TypeError('Horário inválido para cancelar.');
  leilao.status = 'cancelled';
  leilao.encerradoEm = agora;
  return { lider: leilao.lider, lance: leilao.lanceAtual };
}
