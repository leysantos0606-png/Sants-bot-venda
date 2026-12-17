export const BINGO_MAX_APOSTA_GOLD = 1_000_000_000_000;
export const BINGO_MAX_JOGADORES = 30;
export const BINGO_MIN_JOGADORES = 2;
export const BINGO_INTERVALO_MS = 7_000;
export const BINGO_TOTAL_BOLAS = 75;

const COLUNAS = [
  { letra: 'B', inicio: 1, fim: 15 },
  { letra: 'I', inicio: 16, fim: 30 },
  { letra: 'N', inicio: 31, fim: 45 },
  { letra: 'G', inicio: 46, fim: 60 },
  { letra: 'O', inicio: 61, fim: 75 },
];

function sortearIndice(aleatorioInt, maximo) {
  if (typeof aleatorioInt !== 'function') throw new TypeError('O Bingo precisa de uma fonte aleatória.');
  const valor = Number(aleatorioInt(maximo));
  if (!Number.isSafeInteger(valor) || valor < 0 || valor >= maximo) {
    throw new RangeError('O sorteador do Bingo retornou um índice inválido.');
  }
  return valor;
}

function validarAposta(aposta) {
  if (!Number.isSafeInteger(aposta) || aposta <= 0 || aposta > BINGO_MAX_APOSTA_GOLD) {
    throw new RangeError('A aposta do Bingo deve ser Gold inteiro dentro do limite.');
  }
  return aposta;
}

function validarCartela(cartela) {
  if (!Array.isArray(cartela) || cartela.length !== 5 || cartela.some((linha) => !Array.isArray(linha) || linha.length !== 5)) return false;
  if (cartela[2][2] !== null) return false;
  const vistos = new Set();
  for (let coluna = 0; coluna < 5; coluna += 1) {
    const { inicio, fim } = COLUNAS[coluna];
    for (let linha = 0; linha < 5; linha += 1) {
      const valor = cartela[linha][coluna];
      if (linha === 2 && coluna === 2) continue;
      if (!Number.isSafeInteger(valor) || valor < inicio || valor > fim || vistos.has(valor)) return false;
      vistos.add(valor);
    }
  }
  return vistos.size === 24;
}

export function criarCartelaBingo(aleatorioInt) {
  const cartela = Array.from({ length: 5 }, () => Array(5).fill(null));
  for (let coluna = 0; coluna < 5; coluna += 1) {
    const { inicio, fim } = COLUNAS[coluna];
    const valores = Array.from({ length: fim - inicio + 1 }, (_, indice) => inicio + indice);
    for (let indice = valores.length - 1; indice > 0; indice -= 1) {
      const outro = sortearIndice(aleatorioInt, indice + 1);
      [valores[indice], valores[outro]] = [valores[outro], valores[indice]];
    }
    const linhas = [0, 1, 2, 3, 4].filter((linha) => !(linha === 2 && coluna === 2));
    for (let indice = 0; indice < linhas.length; indice += 1) cartela[linhas[indice]][coluna] = valores[indice];
  }
  cartela[2][2] = null;
  return cartela;
}

export function criarSalaBingo({ id, host, aposta, aleatorioInt, agora = Date.now() }) {
  validarAposta(aposta);
  if (typeof id !== 'string' || !id || typeof host !== 'string' || !host || !Number.isFinite(agora) || agora <= 0) {
    throw new TypeError('Dados inválidos para abrir uma sala de Bingo.');
  }
  return {
    id,
    host,
    aposta,
    status: 'lobby',
    criadaEm: agora,
    iniciadaEm: null,
    proximoSorteioEm: null,
    bolas: [],
    jogadores: { [host]: { cartela: criarCartelaBingo(aleatorioInt) } },
    vencedores: [],
  };
}

export function validarSalaBingo(sala) {
  if (!sala || typeof sala !== 'object' || typeof sala.id !== 'string' || !sala.id
      || typeof sala.host !== 'string' || !sala.host || !['lobby', 'running', 'finished', 'cancelled'].includes(sala.status)) {
    throw new TypeError('Sala de Bingo inválida.');
  }
  validarAposta(sala.aposta);
  const jogadores = Object.entries(sala.jogadores || {});
  if (jogadores.length < 1 || jogadores.length > BINGO_MAX_JOGADORES
      || jogadores.some(([jid, jogador]) => !jid || !validarCartela(jogador?.cartela))) {
    throw new TypeError('Participantes ou cartelas inválidos na sala de Bingo.');
  }
  const premio = sala.aposta * jogadores.length;
  if (!Number.isSafeInteger(premio)) throw new RangeError('O prêmio total do Bingo excede o limite seguro.');
  if (!Array.isArray(sala.bolas) || sala.bolas.length > BINGO_TOTAL_BOLAS
      || sala.bolas.some((bola) => !Number.isSafeInteger(bola) || bola < 1 || bola > BINGO_TOTAL_BOLAS)
      || new Set(sala.bolas).size !== sala.bolas.length) {
    throw new TypeError('Sorteios inválidos na sala de Bingo.');
  }
  if (sala.status === 'running' && (jogadores.length < BINGO_MIN_JOGADORES
      || !Number.isFinite(sala.proximoSorteioEm) || sala.proximoSorteioEm <= 0)) {
    throw new TypeError('Estado de rodada inválido no Bingo.');
  }
  return true;
}

export function entrarSalaBingo(sala, jid, aleatorioInt) {
  validarSalaBingo(sala);
  if (sala.status !== 'lobby') throw new Error('A sala não está aceitando jogadores.');
  if (typeof jid !== 'string' || !jid) throw new TypeError('Participante inválido.');
  if (Object.prototype.hasOwnProperty.call(sala.jogadores, jid)) throw new Error('Você já entrou nesta sala.');
  if (Object.keys(sala.jogadores).length >= BINGO_MAX_JOGADORES) throw new RangeError('A sala está cheia.');
  if (!Number.isSafeInteger(sala.aposta * (Object.keys(sala.jogadores).length + 1))) throw new RangeError('O prêmio total excede o limite seguro.');
  sala.jogadores[jid] = { cartela: criarCartelaBingo(aleatorioInt) };
  return sala;
}

export function iniciarSalaBingo(sala, jid, agora = Date.now()) {
  validarSalaBingo(sala);
  if (sala.status !== 'lobby') throw new Error('A sala não está aguardando início.');
  if (jid !== sala.host) throw new Error('Só quem abriu o Bingo pode iniciar.');
  if (Object.keys(sala.jogadores).length < BINGO_MIN_JOGADORES) throw new Error('São necessários pelo menos dois jogadores.');
  if (!Number.isFinite(agora) || agora <= 0) throw new TypeError('Horário inválido.');
  sala.status = 'running';
  sala.iniciadaEm = agora;
  sala.proximoSorteioEm = agora + BINGO_INTERVALO_MS;
  return sala;
}

export function temBingo(cartela, bolas) {
  if (!validarCartela(cartela) || !Array.isArray(bolas)) return false;
  const chamadas = bolas instanceof Set ? bolas : new Set(bolas);
  const completas = (casas) => casas.every((numero) => numero === null || chamadas.has(numero));
  const linhas = cartela;
  const colunas = Array.from({ length: 5 }, (_, coluna) => cartela.map((linha) => linha[coluna]));
  const diagonais = [
    cartela.map((linha, indice) => linha[indice]),
    cartela.map((linha, indice) => linha[4 - indice]),
  ];
  return [...linhas, ...colunas, ...diagonais].some(completas);
}

export function sortearBolaBingo(sala, aleatorioInt, agora = Date.now()) {
  validarSalaBingo(sala);
  if (sala.status !== 'running') throw new Error('O Bingo ainda não está em andamento.');
  const disponiveis = Array.from({ length: BINGO_TOTAL_BOLAS }, (_, indice) => indice + 1)
    .filter((numero) => !sala.bolas.includes(numero));
  if (!disponiveis.length) throw new Error('Todos os números do Bingo já foram sorteados.');
  const bola = disponiveis[sortearIndice(aleatorioInt, disponiveis.length)];
  sala.bolas.push(bola);
  const vencedores = Object.entries(sala.jogadores)
    .filter(([, jogador]) => temBingo(jogador.cartela, sala.bolas))
    .map(([jid]) => jid)
    .sort();
  if (vencedores.length) {
    sala.status = 'finished';
    sala.vencedores = vencedores;
    sala.proximoSorteioEm = null;
  } else if (sala.bolas.length >= BINGO_TOTAL_BOLAS) {
    sala.status = 'cancelled';
    sala.proximoSorteioEm = null;
  } else {
    sala.proximoSorteioEm = agora + BINGO_INTERVALO_MS;
  }
  return { bola, chamadas: [...sala.bolas], vencedores, encerrada: sala.status !== 'running' };
}

export function calcularPremioBingo(sala) {
  validarSalaBingo(sala);
  return sala.aposta * Object.keys(sala.jogadores).length;
}

export function dividirPremioBingo(premio, vencedores) {
  if (!Number.isSafeInteger(premio) || premio < 0 || !Array.isArray(vencedores) || !vencedores.length) {
    throw new RangeError('Prêmio ou vencedores inválidos.');
  }
  const ids = [...new Set(vencedores)].sort();
  const parte = Math.floor(premio / ids.length);
  const resto = premio % ids.length;
  return Object.fromEntries(ids.map((jid, indice) => [jid, parte + (indice < resto ? 1 : 0)]));
}

export function rotuloBolaBingo(numero) {
  if (!Number.isSafeInteger(numero) || numero < 1 || numero > BINGO_TOTAL_BOLAS) throw new RangeError('Bola do Bingo inválida.');
  const coluna = COLUNAS.find(({ inicio, fim }) => numero >= inicio && numero <= fim);
  return `${coluna.letra}-${String(numero).padStart(2, '0')}`;
}

export function textoCartelaBingo(cartela) {
  if (!validarCartela(cartela)) throw new TypeError('Cartela inválida.');
  return [' B |  I |  N |  G |  O', ...cartela.map((linha) => linha.map((numero) => numero === null ? ' ★ ' : String(numero).padStart(2, '0').padStart(3, ' ')).join('|'))].join('\n');
}
