// Anti-roubo do grupo + dono do grupo (pedidos do Lucas 2026-12-23:
// "O antiroubo e pro dono do grupo não se afetado" e "quando ele
// falar pra Sants 'esse é o dono do grupo' marcando/citando pessoa,
// essa pessoa fica imune ao antiroubo também").
//
// Quem é imune ao anti-roubo NESTE grupo:
// - o dono do grupo designado pelo mestre/mãe (#donogrupo @pessoa ou
//   "Sants, esse é o dono do grupo @pessoa"), guardado por grupo com
//   número E LID (donoGrupo + donoGrupoIds);
// - o criador do grupo no WhatsApp (meta.owner/ownerPn/ownerLid ou
//   participante superadmin), mesmo sem designação;
// - o dono do bot (mestre), a subdona (mãe) e a própria Sants, como
//   já era.
// Imune como AUTOR: pode promover/rebaixar/remover sem o anti-roubo
// desfazer, rebaixar ou advertir ele. Imune como ALVO: nunca é
// rebaixado/removido pela reversão — se outro admin mexer nele, o
// anti-roubo restaura (devolve admin / coloca de volta) e rebaixa
// quem tentou roubar o grupo.

// Mesmo JID ignorando sufixo de aparelho (:12), igual ao index.js.
export function mesmoJidGrupo(a, b) {
  if (!a || !b) return false;
  if (a === b) return true;
  const [usuarioA, servidorA] = String(a).split('@');
  const [usuarioB, servidorB] = String(b).split('@');
  return servidorA === servidorB && usuarioA.split(':')[0] === usuarioB.split(':')[0];
}

function idsLimpos(ids) {
  const out = [];
  for (const id of ids || []) {
    if (!id) continue;
    const jid = String(id);
    if (!out.some((x) => mesmoJidGrupo(x, jid))) out.push(jid);
  }
  return out;
}

// IDs conhecidos do dono designado deste grupo (número + LID).
export function idsDonoGrupo(cfgGrupo) {
  if (!cfgGrupo) return [];
  return idsLimpos([cfgGrupo.donoGrupo, ...(cfgGrupo.donoGrupoIds || [])]);
}

export function ehDonoGrupoIds(cfgGrupo, ids) {
  const dono = idsDonoGrupo(cfgGrupo);
  if (!dono.length) return false;
  return idsLimpos(Array.isArray(ids) ? ids : [ids])
    .some((id) => dono.some((d) => mesmoJidGrupo(id, d)));
}

// Registra (ou troca) o dono designado, guardando número+LID.
// donoGrupo continua sendo o JID principal (telefone quando houver)
// para compatibilidade com o config e as frases existentes.
export function registrarDonoGrupo(cfgGrupo, ids, genero) {
  const todos = idsLimpos(ids);
  if (!cfgGrupo || !todos.length) return null;
  cfgGrupo.donoGrupoIds = todos;
  cfgGrupo.donoGrupo = todos.find((j) => j.endsWith('@s.whatsapp.net')) || todos[0];
  if (genero === 'f' || genero === 'm') cfgGrupo.donoGrupoGenero = genero;
  return cfgGrupo.donoGrupo;
}

// Aprende o par número<->LID do dono designado quando ele aparece
// com o outro ID (mensagem/evento): sem isso, dono salvo pelo número
// não era reconhecido falando pelo LID, e vice-versa.
export function aprenderIdsDonoGrupo(cfgGrupo, ids) {
  if (!ehDonoGrupoIds(cfgGrupo, ids)) return false;
  const antes = idsDonoGrupo(cfgGrupo);
  const depois = idsLimpos([...antes, ...(Array.isArray(ids) ? ids : [ids])]);
  if (depois.length === antes.length) return false;
  cfgGrupo.donoGrupoIds = depois;
  if (!String(cfgGrupo.donoGrupo || '').endsWith('@s.whatsapp.net')) {
    cfgGrupo.donoGrupo = depois.find((j) => j.endsWith('@s.whatsapp.net')) || cfgGrupo.donoGrupo;
  }
  return true;
}

export function removerDonoGrupo(cfgGrupo) {
  if (!cfgGrupo || !idsDonoGrupo(cfgGrupo).length) return false;
  delete cfgGrupo.donoGrupo;
  delete cfgGrupo.donoGrupoIds;
  delete cfgGrupo.donoGrupoGenero;
  return true;
}

// IDs do criador do grupo no WhatsApp, de qualquer formato que o
// Baileys entregar: meta.owner/ownerPn/ownerLid e o participante
// superadmin (id/lid/phoneNumber/pn).
export function idsCriadorGrupo(meta) {
  if (!meta) return [];
  const ids = [meta.owner, meta.ownerPn, meta.ownerLid];
  for (const p of meta.participants || []) {
    if (p && p.admin === 'superadmin') ids.push(p.id, p.lid, p.phoneNumber, p.pn);
  }
  return idsLimpos(ids);
}

export function ehCriadorGrupo(meta, ids) {
  const criador = idsCriadorGrupo(meta);
  if (!criador.length) return false;
  return idsLimpos(Array.isArray(ids) ? ids : [ids])
    .some((id) => criador.some((c) => mesmoJidGrupo(id, c)));
}

// Quem é a dona/o dono DESTE grupo de verdade, pra ela falar marcando
// a pessoa: 1º o designado pelo mestre/mãe (#donogrupo, com o gênero
// guardado); sem designado, o criador do grupo no WhatsApp; sem
// nenhum dos dois, ninguém — nunca inventar, nunca ela mesma por
// designação errada (citar a Sants no #donogrupo não a faz dona) nem
// o dono do bot se ele não for dono/criador deste grupo.
export function quemDonoGrupo(cfgGrupo, meta, { idsBot = [], generoPedido = null } = {}) {
  const bot = idsLimpos(idsBot);
  const ehBot = (jid) => bot.some((b) => mesmoJidGrupo(jid, b));
  const principal = (ids) => ids.find((j) => j.endsWith('@s.whatsapp.net')) || ids[0] || null;
  const designado = idsDonoGrupo(cfgGrupo).filter((j) => !ehBot(j));
  if (designado.length) {
    const genero = cfgGrupo?.donoGrupoGenero === 'f' || cfgGrupo?.donoGrupoGenero === 'm'
      ? cfgGrupo.donoGrupoGenero
      : (generoPedido === 'f' || generoPedido === 'm' ? generoPedido : null);
    return { tipo: 'designado', jid: principal(designado), genero };
  }
  const criador = idsCriadorGrupo(meta);
  if (criador.length) return { tipo: 'criador', jid: principal(criador), genero: null };
  return { tipo: 'nenhum', jid: null, genero: generoPedido === 'f' || generoPedido === 'm' ? generoPedido : null };
}

// Decisão do anti-roubo para um evento group-participants.update.
// Entrada já normalizada pelo index.js:
// - action: 'promote' | 'demote' | 'remove'
// - autorImune: autor é dono do grupo/criador/mestre/mãe/Sants
// - botRebaixada: a Sants está entre os rebaixados
// - alvos: [{ jid, protegido }] — protegido = imune (dono do
//   grupo/criador/mestre/mãe/Sants/irmão)
// Saída: o que fazer, sem nunca punir imune.
export function decidirAntiroubo({ action, autorImune, botRebaixada, alvos } = {}) {
  const lista = (alvos || []).filter((a) => a && a.jid);
  const nada = {
    ignorar: true, avisarBotRebaixada: false,
    reverter: null, rebaixarAutor: false, recolocar: [],
  };
  // Dono do grupo/criador/mestre/mãe mexendo nos admins: é direito
  // dele, o anti-roubo não desfaz, não rebaixa e não adverte.
  if (autorImune) return nada;
  if (botRebaixada && action === 'demote') {
    return { ...nada, ignorar: false, avisarBotRebaixada: true };
  }
  if (action === 'promote' || action === 'demote') {
    // Desfazer promoção = rebaixar o alvo: alvo imune fica FORA da
    // reversão (nunca rebaixar o dono do grupo/criador/mestre/mãe).
    // Desfazer rebaixamento = promover de volta: inclui o imune,
    // que é justamente quem o anti-roubo protege.
    const reverterAlvos = lista
      .filter((a) => action === 'demote' || !a.protegido)
      .map((a) => a.jid);
    if (!reverterAlvos.length && !lista.length) return nada;
    return {
      ignorar: false, avisarBotRebaixada: false,
      reverter: reverterAlvos.length
        ? { alvos: reverterAlvos, acao: action === 'promote' ? 'demote' : 'promote' }
        : null,
      rebaixarAutor: lista.length > 0,
      recolocar: [],
    };
  }
  if (action === 'remove') {
    const recolocar = lista.filter((a) => a.protegido).map((a) => a.jid);
    if (!recolocar.length) return nada;
    return {
      ignorar: false, avisarBotRebaixada: false,
      reverter: null, rebaixarAutor: true, recolocar,
    };
  }
  return nada;
}
