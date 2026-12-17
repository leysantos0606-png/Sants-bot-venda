export const AVIATOR_MAX_MULTIPLIER = 100;
export const AVIATOR_MIN_TARGET_MULTIPLIER = 1.01;
export const AVIATOR_MAX_BET_GOLD = 1_000_000_000_000;
export const AVIATOR_GROWTH_PER_SECOND = 0.1;
export const AVIATOR_RTP = 0.99;

/**
 * Sorteia o multiplicador de crash com distribuição de retorno teórico de 99%,
 * arredondada a centésimos e limitada a 100x. O aleatório deve estar em [0, 1).
 */
export function sortearCrashAviator(aleatorio = Math.random) {
  const sorteio = Number(aleatorio());
  if (!Number.isFinite(sorteio)) throw new TypeError('O sorteio do Aviator precisa ser finito.');
  const r = Math.max(0, Math.min(1 - Number.EPSILON, sorteio));
  const multiplicador = Math.floor((AVIATOR_RTP / (1 - r)) * 100) / 100;
  return Math.min(AVIATOR_MAX_MULTIPLIER, Math.max(1, multiplicador));
}

export function multiplicadorAlvoAviatorValido(multiplicador) {
  const valor = Number(multiplicador);
  return Number.isFinite(valor)
    && valor >= AVIATOR_MIN_TARGET_MULTIPLIER
    && valor <= AVIATOR_MAX_MULTIPLIER
    && Math.abs(Math.round(valor * 100) / 100 - valor) < 1e-9;
}

/** Tempo desde a decolagem até o alvo, em ms, usando a mesma curva do voo. */
export function tempoAlvoAviator(multiplicador) {
  const valor = Number(multiplicador);
  if (!multiplicadorAlvoAviatorValido(valor)) throw new RangeError('Multiplicador-alvo inválido.');
  return Math.ceil((Math.log(valor) / AVIATOR_GROWTH_PER_SECOND) * 1000);
}

/** Instante em que a rodada deve ser liquidada, considerando alvo e crash. */
export function instanteResolucaoAviator(partida) {
  const inicio = Number(partida?.inicio);
  const queda = Number(partida?.quedaEm);
  const alvo = Number(partida?.multiplicadorAlvo);
  if (!Number.isFinite(inicio) || inicio <= 0
      || !Number.isFinite(queda) || queda < 1 || queda > AVIATOR_MAX_MULTIPLIER
      || !multiplicadorAlvoAviatorValido(alvo)) {
    throw new RangeError('Dados inválidos para agendar a resolução do Aviator.');
  }
  const tempoFinal = alvo <= queda
    ? tempoAlvoAviator(alvo)
    : Math.ceil((Math.log(queda) / AVIATOR_GROWTH_PER_SECOND) * 1000);
  return inicio + tempoFinal;
}

/** Calcula o multiplicador no instante atual, sem revelar o crash antes da hora. */
export function estadoAviator(partida, agora = Date.now()) {
  const aposta = Number(partida?.aposta);
  const inicio = Number(partida?.inicio);
  const crash = Number(partida?.quedaEm);
  const instante = Number(agora);
  const valida = Number.isSafeInteger(aposta)
    && aposta > 0
    && aposta <= AVIATOR_MAX_BET_GOLD
    && Number.isFinite(inicio)
    && inicio > 0
    && Number.isFinite(crash)
    && crash >= 1
    && crash <= AVIATOR_MAX_MULTIPLIER
    && Number.isFinite(instante);

  if (!valida) return { valida: false, caiu: false, multiplicador: 0 };

  const decorridoMs = Math.max(0, instante - inicio);
  const tempoDeQuedaMs = Math.ceil((Math.log(crash) / AVIATOR_GROWTH_PER_SECOND) * 1000);
  const caiu = decorridoMs >= tempoDeQuedaMs;
  const multiplicadorAtual = Math.floor(
    Math.exp((decorridoMs / 1000) * AVIATOR_GROWTH_PER_SECOND) * 100,
  ) / 100;

  return {
    valida: true,
    caiu,
    multiplicador: caiu ? crash : Math.min(crash, AVIATOR_MAX_MULTIPLIER, Math.max(1, multiplicadorAtual)),
  };
}

/**
 * Resolve uma rodada automática. Se o alvo é alcançado antes ou no ponto de
 * crash, o saque automático vence; atrasos do event loop não mudam essa ordem.
 */
export function estadoAlvoAviator(partida, agora = Date.now()) {
  const estado = estadoAviator(partida, agora);
  const alvo = Number(partida?.multiplicadorAlvo);
  if (!estado.valida || !multiplicadorAlvoAviatorValido(alvo)) {
    return { ...estado, valida: false, saqueAutomatico: false };
  }

  const decorridoMs = Math.max(0, Number(agora) - Number(partida.inicio));
  const atingiuAlvo = alvo <= Number(partida.quedaEm)
    && decorridoMs >= tempoAlvoAviator(alvo);
  const caiu = !atingiuAlvo && estado.caiu;
  return {
    ...estado,
    caiu,
    multiplicador: atingiuAlvo ? alvo : estado.multiplicador,
    multiplicadorAlvo: alvo,
    saqueAutomatico: atingiuAlvo,
  };
}

/** Retorno bruto pago ao atingir o alvo ou sacar manualmente; aposta já foi debitada. */
export function premioAviator(aposta, multiplicador) {
  const valor = Number(aposta);
  const mult = Number(multiplicador);
  if (!Number.isSafeInteger(valor) || valor <= 0 || valor > AVIATOR_MAX_BET_GOLD
      || !Number.isFinite(mult) || mult < 1 || mult > AVIATOR_MAX_MULTIPLIER) {
    throw new RangeError('Aposta ou multiplicador inválido para o Aviator.');
  }
  return Math.floor(valor * mult);
}
