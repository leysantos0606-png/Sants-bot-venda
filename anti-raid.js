export const JANELA_ANTI_RAID_MS = 10_000;
export const LIMIAR_ANTI_RAID = 5;

/** Registra JIDs distintos numa janela móvel e informa se houve entrada em massa. */
export function registrarEntradasAntiRaid(historico, participantes, agora = Date.now()) {
  const janelaAnterior = historico instanceof Map ? historico : new Map();
  const recentes = new Map(
    [...janelaAnterior].filter(([, timestamp]) =>
      Number.isFinite(timestamp) && timestamp <= agora && agora - timestamp < JANELA_ANTI_RAID_MS,
    ),
  );

  for (const participante of participantes || []) {
    const jid = String(participante || '').trim();
    if (jid) recentes.set(jid, agora);
  }

  return {
    historico: recentes,
    quantidade: recentes.size,
    disparou: recentes.size >= LIMIAR_ANTI_RAID,
  };
}
