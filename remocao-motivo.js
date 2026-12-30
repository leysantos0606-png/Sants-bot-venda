// Remoção automática: motivo ANTES de remover (quem foi removido não
// vê mensagem enviada depois — parecia remoção sem motivo nenhum) e
// áudio normal nunca expulsa: anti-áudio só apaga e avisa, sem
// expulsão nem lista negra. Usar #play/mandar áudio é uso normal.
export function acaoAntiMidia(chave) {
  return chave === 'antiaudio' ? 'apagar-e-avisar' : 'expulsar';
}

export async function removerComMotivo({ avisarMotivo, remover }) {
  await avisarMotivo();
  return remover();
}
