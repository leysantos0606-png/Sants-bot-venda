export const SIMBOLOS_MEMORIA = Object.freeze(['👻', '🏮', '🌸', '🦋', '✨', '🌙', '💎', '🔥', '🍀', '⭐']);

export function sortearSequenciaMemoria(aleatorio = Math.random, tamanho = 5) {
  if (!Number.isInteger(tamanho) || tamanho < 1 || tamanho > SIMBOLOS_MEMORIA.length) {
    throw new RangeError('Tamanho inválido para a sequência de memória.');
  }
  const pool = [...SIMBOLOS_MEMORIA];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const valor = aleatorio();
    if (!Number.isFinite(valor) || valor < 0 || valor >= 1) {
      throw new RangeError('Gerador aleatório inválido para a sequência de memória.');
    }
    const j = Math.floor(valor * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, tamanho);
}

export function normalizarRespostaMemoria(resposta) {
  return Array.from(String(resposta ?? '').replace(/[\s\uFE0F\u200D]/gu, ''));
}

export function respostaPareceSequenciaMemoria(resposta) {
  const simbolos = normalizarRespostaMemoria(resposta);
  return simbolos.length > 0 && simbolos.every((simbolo) => SIMBOLOS_MEMORIA.includes(simbolo));
}

export function avaliarRespostaMemoria(sequencia, resposta) {
  const respostaNormalizada = normalizarRespostaMemoria(resposta);
  return respostaNormalizada.length === sequencia.length
    && sequencia.every((simbolo, indice) => simbolo === respostaNormalizada[indice]);
}
