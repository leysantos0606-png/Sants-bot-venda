export const AVIATOR_MAX_MULTIPLIER = 100;
export const AVIATOR_MAX_BET_GOLD = 1_000_000_000_000;
export const AVIATOR_GROWTH_PER_SECOND = 0.1;

/**
 * Sorteia o multiplicador de crash com distribuição de retorno teórico de 97%,
 * arredondada a centésimos e limitada a 100x. O aleatório deve estar em [0, 1).
 */
export function sortearCrashAviator(aleatorio = Math.random) {
  const sorteio = Number(aleatorio());
  if (!Number.isFinite(sorteio)) throw new TypeError('O sorteio do Aviator precisa ser finito.');
  const r = Math.max(0, Math.min(1 - Number.EPSILON, sorteio));
  const multiplicador = Math.floor((0.97 / (1 - r)) * 100) / 100;
  return Math.min(AVIATOR_MAX_MULTIPLIER, Math.max(1, multiplicador));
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
  const tempoDeQuedaMs = Math.log(crash) / AVIATOR_GROWTH_PER_SECOND * 1000;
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

/** Retorno bruto pago ao sacar; a aposta já foi debitada ao decolar. */
export function premioAviator(aposta, multiplicador) {
  const valor = Number(aposta);
  const mult = Number(multiplicador);
  if (!Number.isSafeInteger(valor) || valor <= 0 || valor > AVIATOR_MAX_BET_GOLD
      || !Number.isFinite(mult) || mult < 1 || mult > AVIATOR_MAX_MULTIPLIER) {
    throw new RangeError('Aposta ou multiplicador inválido para o Aviator.');
  }
  return Math.floor(valor * mult);
}
