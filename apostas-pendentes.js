// Escrow de apostas (blackjack/poker): o débito e o registro da aposta
// pendente salvam juntos no rpg.json. Se o bot reiniciar no meio da
// partida (jogo só existe em memória), o boot reembolsa. Ao encerrar a
// partida normalmente, o escrow é limpo e nada volta.
const MAX_ENTRADAS = 20;

function entradasValidas(registro) {
  if (!registro || typeof registro !== 'object') return [];
  if (!Array.isArray(registro.apostasPendentes)) registro.apostasPendentes = [];
  registro.apostasPendentes = registro.apostasPendentes.filter(
    (e) => e && typeof e === 'object' && Number.isFinite(e.valor) && e.valor > 0,
  );
  return registro.apostasPendentes;
}

// Soma ao escrow do mesmo jogo/chat (poker debita em etapas).
export function registrarApostaPendente(registro, jogo, chatId, valor) {
  const v = Math.floor(Number(valor) || 0);
  if (!registro || v <= 0) return 0;
  const lista = entradasValidas(registro);
  const existente = lista.find((e) => e.jogo === jogo && e.chatId === chatId);
  if (existente) {
    existente.valor += v;
    existente.ts = Date.now();
    return existente.valor;
  }
  lista.push({ jogo, chatId, valor: v, ts: Date.now() });
  if (lista.length > MAX_ENTRADAS) lista.splice(0, lista.length - MAX_ENTRADAS);
  return v;
}

export function limparApostaPendente(registro, jogo, chatId) {
  if (!registro || !Array.isArray(registro.apostasPendentes)) return;
  registro.apostasPendentes = registro.apostasPendentes.filter(
    (e) => !(e && e.jogo === jogo && e.chatId === chatId),
  );
  if (!registro.apostasPendentes.length) delete registro.apostasPendentes;
}

// Boot: devolve toda aposta pendente (partida morreu com o processo).
// Dedupe por objeto: número e LID podem apontar pro mesmo registro.
export function reembolsarApostasPendentes(rpg) {
  let total = 0;
  let jogadores = 0;
  const vistos = new Set();
  for (const registro of Object.values(rpg || {})) {
    if (!registro || typeof registro !== 'object' || vistos.has(registro)) continue;
    vistos.add(registro);
    const lista = entradasValidas(registro);
    if (!lista.length) { delete registro.apostasPendentes; continue; }
    const soma = lista.reduce((s, e) => s + Math.floor(e.valor), 0);
    registro.moedas = (registro.moedas || 0) + soma;
    delete registro.apostasPendentes;
    total += soma;
    jogadores++;
  }
  return { total, jogadores };
}
