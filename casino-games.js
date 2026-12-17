import { randomInt as cryptoRandomInt } from 'node:crypto';
import { TIGRINHO_MAX_BET_GOLD } from './tigrinho.js';

export const CASINO_MAX_BET_GOLD = TIGRINHO_MAX_BET_GOLD;
export const PLINKO_MULTIPLICADORES = Object.freeze([6, 2, 1.3, 0.8, 0.56, 0.8, 1.3, 2, 6]);
export const KENO_MULTIPLICADORES = Object.freeze([0, 0, 0, 5, 40, 500]);
export const KENO_NUMEROS_ESCOLHIDOS = 5;
export const KENO_NUMEROS_SORTEADOS = 10;
export const KENO_TOTAL_NUMEROS = 40;
export const MINAS_TAMANHO = 25;
export const MINAS_BOMBAS_VALIDAS = Object.freeze([3, 5, 8, 12]);
export const MINAS_MAX_ABERTURAS = 8;
const RETORNO_MINAS = 0.96;

function validarAposta(aposta) {
  if (!Number.isSafeInteger(aposta) || aposta <= 0 || aposta > CASINO_MAX_BET_GOLD) {
    throw new RangeError('A aposta precisa ser um inteiro positivo dentro do limite Gold.');
  }
}

function validarSorteadorInt(maximo, sorteadorInt) {
  if (typeof sorteadorInt !== 'function') throw new TypeError('O sorteador precisa ser uma função.');
  const valor = sorteadorInt(maximo);
  if (!Number.isSafeInteger(valor) || valor < 0 || valor >= maximo) {
    throw new TypeError(`O sorteador precisa retornar um inteiro entre 0 e ${maximo - 1}.`);
  }
  return valor;
}

function combinacao(n, k) {
  if (k < 0 || k > n) return 0;
  let resultado = 1;
  for (let i = 1; i <= Math.min(k, n - k); i++) resultado = (resultado * (n - i + 1)) / i;
  return resultado;
}

/** Sorteia oito quicadas e retorna o multiplicador bruto da caçapa. */
export function sortearPlinko(aposta, aleatorio = Math.random) {
  validarAposta(aposta);
  if (typeof aleatorio !== 'function') throw new TypeError('O sorteador precisa ser uma função.');

  let direita = 0;
  const caminho = [];
  for (let i = 0; i < 8; i++) {
    const valor = Number(aleatorio());
    if (!Number.isFinite(valor) || valor < 0 || valor >= 1) {
      throw new TypeError('O sorteio do Plinko precisa estar no intervalo [0, 1).');
    }
    if (valor < 0.5) caminho.push('↙️');
    else { caminho.push('↘️'); direita++; }
  }

  const multiplicador = PLINKO_MULTIPLICADORES[direita];
  return {
    caminho,
    caçapa: direita + 1,
    multiplicador,
    premio: Math.floor(aposta * multiplicador),
  };
}

export function retornoTeoricoPlinko() {
  const pesos = Array.from({ length: 9 }, (_, k) => combinacao(8, k));
  return pesos.reduce((total, peso, k) => total + (peso * PLINKO_MULTIPLICADORES[k]) / (2 ** 8), 0);
}

/** Sorteia 10 números únicos de 1 a 40 e compara com cinco escolhas únicas. */
export function sortearKeno(aposta, escolhas, sorteadorInt = (max) => cryptoRandomInt(0, max)) {
  validarAposta(aposta);
  if (!Array.isArray(escolhas) || escolhas.length !== KENO_NUMEROS_ESCOLHIDOS
      || escolhas.some((n) => !Number.isSafeInteger(n) || n < 1 || n > KENO_TOTAL_NUMEROS)
      || new Set(escolhas).size !== KENO_NUMEROS_ESCOLHIDOS) {
    throw new RangeError('Escolha exatamente cinco números únicos de 1 a 40.');
  }

  const disponiveis = Array.from({ length: KENO_TOTAL_NUMEROS }, (_, i) => i + 1);
  const sorteados = [];
  for (let i = 0; i < KENO_NUMEROS_SORTEADOS; i++) {
    const indice = validarSorteadorInt(disponiveis.length, sorteadorInt);
    sorteados.push(disponiveis.splice(indice, 1)[0]);
  }
  const acertados = escolhas.filter((n) => sorteados.includes(n));
  const multiplicador = KENO_MULTIPLICADORES[acertados.length];
  return {
    escolhas: [...escolhas].sort((a, b) => a - b),
    sorteados: sorteados.sort((a, b) => a - b),
    acertados: acertados.sort((a, b) => a - b),
    multiplicador,
    premio: Math.floor(aposta * multiplicador),
  };
}

export function retornoTeoricoKeno() {
  const total = combinacao(KENO_TOTAL_NUMEROS, KENO_NUMEROS_SORTEADOS);
  let retorno = 0;
  for (let acertos = 0; acertos <= KENO_NUMEROS_ESCOLHIDOS; acertos++) {
    const probabilidade = (combinacao(KENO_NUMEROS_ESCOLHIDOS, acertos)
      * combinacao(KENO_TOTAL_NUMEROS - KENO_NUMEROS_ESCOLHIDOS, KENO_NUMEROS_SORTEADOS - acertos)) / total;
    retorno += probabilidade * KENO_MULTIPLICADORES[acertos];
  }
  return retorno;
}

function validarBombas(bombas) {
  if (!MINAS_BOMBAS_VALIDAS.includes(bombas)) {
    throw new RangeError(`Escolha ${MINAS_BOMBAS_VALIDAS.join(', ')} bombas.`);
  }
}

/** Cria uma grade 5×5; o sorteador recebe o tamanho do intervalo e retorna [0, max). */
export function criarPartidaMinas(aposta, bombas = 3, sorteadorInt = (max) => cryptoRandomInt(0, max)) {
  validarAposta(aposta);
  validarBombas(bombas);
  const casas = Array.from({ length: MINAS_TAMANHO }, (_, i) => i + 1);
  for (let i = 0; i < bombas; i++) {
    const indice = i + validarSorteadorInt(MINAS_TAMANHO - i, sorteadorInt);
    [casas[i], casas[indice]] = [casas[indice], casas[i]];
  }
  return { versao: 1, aposta, bombas, minas: casas.slice(0, bombas), abertas: [] };
}

export function validarPartidaMinas(partida) {
  try {
    validarAposta(partida?.aposta);
    validarBombas(partida?.bombas);
  } catch {
    throw new TypeError('A rodada de Minas salva é inválida.');
  }
  if (partida.versao !== 1 || !Array.isArray(partida.minas) || partida.minas.length !== partida.bombas
      || partida.minas.some((n) => !Number.isSafeInteger(n) || n < 1 || n > MINAS_TAMANHO)
      || new Set(partida.minas).size !== partida.bombas || !Array.isArray(partida.abertas)
      || partida.abertas.length > MINAS_MAX_ABERTURAS
      || partida.abertas.some((n) => !Number.isSafeInteger(n) || n < 1 || n > MINAS_TAMANHO
        || partida.minas.includes(n))
      || new Set(partida.abertas).size !== partida.abertas.length) {
    throw new TypeError('A rodada de Minas salva é inválida.');
  }
  return true;
}

/** Multiplicador bruto com retorno teórico-alvo de 96%, antes do arredondamento Gold. */
export function multiplicadorMinas(bombas, casasSeguras) {
  validarBombas(bombas);
  if (!Number.isSafeInteger(casasSeguras) || casasSeguras < 0 || casasSeguras > MINAS_MAX_ABERTURAS
      || casasSeguras > MINAS_TAMANHO - bombas) {
    throw new RangeError('Quantidade de casas seguras inválida.');
  }
  if (casasSeguras === 0) return 1;
  let probabilidade = 1;
  for (let i = 0; i < casasSeguras; i++) {
    probabilidade *= (MINAS_TAMANHO - bombas - i) / (MINAS_TAMANHO - i);
  }
  return Math.floor((RETORNO_MINAS / probabilidade) * 10_000) / 10_000;
}

export function premioMinas(aposta, bombas, casasSeguras) {
  validarAposta(aposta);
  return Math.floor(aposta * multiplicadorMinas(bombas, casasSeguras));
}

/** Abre uma casa (1–25); bombas encerram a partida, casa segura mantém o estado. */
export function abrirCasaMinas(partida, casa) {
  validarPartidaMinas(partida);
  if (!Number.isSafeInteger(casa) || casa < 1 || casa > MINAS_TAMANHO) {
    throw new RangeError('Escolha uma casa de 1 a 25.');
  }
  if (partida.abertas.includes(casa)) throw new RangeError('Essa casa já foi aberta.');
  if (partida.minas.includes(casa)) return { acertou: false, partida: null, casa };
  const proxima = { ...partida, abertas: [...partida.abertas, casa] };
  return { acertou: true, partida: proxima, casa };
}
