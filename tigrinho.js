export const TIGRINHO_MAX_BET_GOLD = 1_000_000_000_000;

// Pesos dos símbolos somam 100: mais simples = mais frequente; o tigre é raro.
export const TIGRINHO_SYMBOLS = [
  { id: 'tigre', emoji: '🐯', peso: 4, dupla: 4, trinca: 40 },
  { id: 'diamante', emoji: '💎', peso: 8, dupla: 3, trinca: 20 },
  { id: 'sete', emoji: '7️⃣', peso: 10, dupla: 2.5, trinca: 10 },
  { id: 'trevo', emoji: '🍀', peso: 14, dupla: 2, trinca: 7 },
  { id: 'cereja', emoji: '🍒', peso: 24, dupla: 1.5, trinca: 4 },
  { id: 'moeda', emoji: '🪙', peso: 40, dupla: 1, trinca: 2 },
];

function validarAposta(aposta) {
  if (!Number.isSafeInteger(aposta) || aposta <= 0 || aposta > TIGRINHO_MAX_BET_GOLD) {
    throw new RangeError('A aposta do Tigrinho precisa ser um inteiro positivo dentro do limite.');
  }
}

function sortearSimbolo(aleatorio) {
  const r = Number(aleatorio());
  if (!Number.isFinite(r) || r < 0 || r >= 1) {
    throw new TypeError('O sorteio do Tigrinho precisa estar no intervalo [0, 1).');
  }
  let acumulado = 0;
  for (const simbolo of TIGRINHO_SYMBOLS) {
    acumulado += simbolo.peso / 100;
    if (r < acumulado) return simbolo;
  }
  return TIGRINHO_SYMBOLS.at(-1);
}

/** Gira três rolos e retorna o prêmio bruto (inclui a aposta devolvida no prêmio). */
export function sortearTigrinho(aposta, aleatorio = Math.random) {
  validarAposta(aposta);
  if (typeof aleatorio !== 'function') throw new TypeError('O sorteador precisa ser uma função.');

  const simbolos = [sortearSimbolo(aleatorio), sortearSimbolo(aleatorio), sortearSimbolo(aleatorio)];
  const contagens = new Map();
  for (const simbolo of simbolos) contagens.set(simbolo.id, (contagens.get(simbolo.id) || 0) + 1);
  const repetido = simbolos.find((simbolo) => contagens.get(simbolo.id) >= 2);
  const multiplicador = repetido
    ? (contagens.get(repetido.id) === 3 ? repetido.trinca : repetido.dupla)
    : 0;

  return {
    rolos: simbolos.map((simbolo) => simbolo.emoji),
    multiplicador,
    premio: Math.floor(aposta * multiplicador),
    combinacao: multiplicador === 0 ? 'sem-prêmio' : (contagens.get(repetido.id) === 3 ? 'trinca' : 'dupla'),
    simbolo: repetido?.emoji || null,
  };
}

/** Retorno médio teórico sobre as apostas, calculado pela tabela e pelos pesos. */
export function retornoTeoricoTigrinho() {
  let retorno = 0;
  const totalPeso = TIGRINHO_SYMBOLS.reduce((soma, simbolo) => soma + simbolo.peso, 0);
  for (const a of TIGRINHO_SYMBOLS) {
    for (const b of TIGRINHO_SYMBOLS) {
      for (const c of TIGRINHO_SYMBOLS) {
        const probabilidade = (a.peso * b.peso * c.peso) / (totalPeso ** 3);
        const multiplicador = a.id === b.id && b.id === c.id
          ? a.trinca
          : a.id === b.id ? a.dupla
            : a.id === c.id ? a.dupla
              : b.id === c.id ? b.dupla : 0;
        retorno += probabilidade * multiplicador;
      }
    }
  }
  return retorno;
}
