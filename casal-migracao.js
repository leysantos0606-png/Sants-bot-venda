// Migração do casal dono+subdona preso em número/LID antigo (29/12/2026).
//
// O relacionamento fica em rpg.json, um registro por JID, com
// relacionamento.parceiro apontando pro JID do par na época do namoro.
// Quando o número cai/bane e a pessoa volta com número/LID novo, o
// parceiro continua apontando pro JID velho: #interagir marca o número
// antigo, #ship com os atuais não reconhece o casal e os pontos ficam
// divididos entre o registro velho e o novo.
//
// Aqui a migração é automática e sem perda: junta TODAS as cópias do
// relacionamento do casal (dono atual, subdona atual e registros órfãos
// de número antigo apontando pra um dos dois), fica com o MAIOR valor de
// cada contador (593 pontos não zeram nem duplicam), a data mais antiga
// e casamento se qualquer cópia for casamento. Depois grava o mesmo
// relacionamento em todos os IDs atuais dos dois, com parceiro no ID
// atual do outro, e limpa o relacionamento dos registros órfãos antigos
// (só o relacionamento — o resto da progressão deles não é tocado).
//
// Nenhum número real fica no código: os IDs atuais vêm do config
// (dono/donoLid/donoExtras e subdonos/subdonosLid).

export const CAMPOS_CASAL_MIGRACAO = [
  'pontosCasal', 'interacoes', 'jogosJuntos', 'vitoriasJuntos',
  'presentes', 'moedasPresenteadas', 'tentativasTraicao', 'ultimoBonusCasal',
];

function mesmoUsuario(a, b) {
  if (!a || !b) return false;
  if (a === b) return true;
  const [usuarioA, servidorA] = String(a).split('@');
  const [usuarioB, servidorB] = String(b).split('@');
  return servidorA === servidorB && usuarioA.split(':')[0] === usuarioB.split(':')[0];
}

function canonico(ids) {
  // Número atual vence LID: marcar parceiro pelo LID antigo fazia o
  // WhatsApp mostrar o número velho mesmo com o novo no config
  // (real 29/12, após #atualizar/#arrumarcasal). Último número da
  // lista = mais recente; LID só se não houver número nenhum.
  const lista = (ids || []).filter(Boolean).map(String);
  const numeros = lista.filter((id) => id.endsWith('@s.whatsapp.net'));
  return numeros[numeros.length - 1] || lista[lista.length - 1] || null;
}

// Número escrito no comando -> JID. Aceita 5515997903906,
// +55 15 99790-3906 e 15 99790-3906 (sem DDI). Inválido = null.
export function numeroEscritoParaJid(texto) {
  let digitos = String(texto || '').replace(/[^0-9]/g, '');
  if (digitos.length === 10 || digitos.length === 11) digitos = '55' + digitos;
  if (digitos.length < 12 || digitos.length > 13) return null;
  return `${digitos}@s.whatsapp.net`;
}

export function mascararNumeroJid(jid) {
  const d = String(jid || '').split('@')[0].replace(/[^0-9]/g, '');
  if (d.length < 8) return 'número atual';
  return `+${d.slice(0, 2)} ${d.slice(2, 4)} ${d[4]}****-${d.slice(-4)}`;
}

// ID atual da pessoa se o JID for do dono ou da subdona (número ou LID);
// senão devolve o próprio JID. É o que faz #ship marcando os números
// atuais achar o registro gravado pelo LID (e vice-versa).
export function idCanonicoCasal(jid, donoIds, subdonaIds) {
  if (!jid) return jid;
  if ((donoIds || []).some((id) => mesmoUsuario(jid, id))) return canonico(donoIds) || jid;
  if ((subdonaIds || []).some((id) => mesmoUsuario(jid, id))) return canonico(subdonaIds) || jid;
  return jid;
}

export function migrarCasalDonoSubdona(rpg, donoIdsBrutos, subdonaIdsBrutos) {
  const donoIds = [...new Set((donoIdsBrutos || []).filter(Boolean).map(String))];
  const subdonaIds = [...new Set((subdonaIdsBrutos || []).filter(Boolean).map(String))];
  if (!rpg || typeof rpg !== 'object' || !donoIds.length || !subdonaIds.length) {
    return { mudou: false, motivo: 'sem-dono-ou-subdona' };
  }
  const canonDono = canonico(donoIds);
  const canonSub = canonico(subdonaIds);
  const ehDono = (id) => donoIds.some((d) => mesmoUsuario(id, d));
  const ehSub = (id) => subdonaIds.some((s) => mesmoUsuario(id, s));
  const relDe = (id) => {
    const rel = rpg[id]?.relacionamento;
    return rel && typeof rel === 'object' && rel.parceiro ? rel : null;
  };

  // Cópias do relacionamento do casal: registros atuais dos dois +
  // registros órfãos (número antigo) cujo parceiro é um dos dois atuais,
  // + o registro do parceiro apontado por um dos dois se ele aponta de
  // volta. Só entra cópia ligada ao casal dono+subdona.
  const copias = [];
  const orfaos = [];
  const vistos = new Set();
  const coletar = (donoRegistro, rel) => {
    if (!rel || vistos.has(rel)) return;
    vistos.add(rel);
    copias.push(rel);
    if (!ehDono(donoRegistro) && !ehSub(donoRegistro)) orfaos.push(donoRegistro);
  };
  for (const id of [...donoIds, ...subdonaIds]) coletar(id, relDe(id));
  for (const [id, registro] of Object.entries(rpg)) {
    const rel = registro?.relacionamento;
    if (!rel?.parceiro || ehDono(id) || ehSub(id)) continue;
    if (ehDono(rel.parceiro) || ehSub(rel.parceiro)) coletar(id, rel);
  }
  for (const rel of [...copias]) {
    const volta = relDe(rel.parceiro);
    if (volta && (ehDono(volta.parceiro) || ehSub(volta.parceiro)
      || donoIds.includes(volta.parceiro) || subdonaIds.includes(volta.parceiro))) {
      coletar(rel.parceiro, volta);
    }
  }
  if (!copias.length) return { mudou: false, motivo: 'sem-relacionamento' };

  // Só migra se o casal é mesmo dono+subdona: ligação direta entre os
  // atuais, ou um dos atuais apontando pra registro órfão que aponta de
  // volta pra ele (número antigo do outro), ou órfão apontando pra um
  // atual enquanto o outro atual não tem relacionamento com terceiro
  // confirmado. Sem isso, não mexe em relacionamento de ninguém.
  const relDono = donoIds.map(relDe).find(Boolean) || null;
  const relSub = subdonaIds.map(relDe).find(Boolean) || null;
  const direto = (relDono && ehSub(relDono.parceiro)) || (relSub && ehDono(relSub.parceiro));
  const orfaoDeVolta = (rel, ehQuem) => {
    if (!rel || ehDono(rel.parceiro) || ehSub(rel.parceiro)) return false;
    const volta = relDe(rel.parceiro);
    return !!volta && ehQuem(volta.parceiro);
  };
  const presoAntigo = orfaoDeVolta(relDono, ehDono) || orfaoDeVolta(relSub, ehSub)
    || (!relDono && !relSub && orfaos.length > 0)
    || (!relSub && orfaos.some((id) => ehDono(relDe(id)?.parceiro)))
    || (!relDono && orfaos.some((id) => ehSub(relDe(id)?.parceiro)));
  if (!direto && !presoAntigo) return { mudou: false, motivo: 'casal-nao-e-dono-subdona' };

  // Funde as cópias: maior contador, data mais antiga, casamento vence.
  const fundido = { tipo: 'namoro', desde: null };
  for (const campo of CAMPOS_CASAL_MIGRACAO) fundido[campo] = 0;
  for (const rel of copias) {
    for (const campo of CAMPOS_CASAL_MIGRACAO) {
      fundido[campo] = Math.max(fundido[campo], Number(rel[campo]) || 0);
    }
    const desde = Number(rel.desde) || null;
    if (desde && (!fundido.desde || desde < fundido.desde)) fundido.desde = desde;
    if (rel.tipo === 'casamento') {
      fundido.tipo = 'casamento';
      const casadosDesde = Number(rel.casadosDesde) || 0;
      if (casadosDesde) fundido.casadosDesde = Math.max(fundido.casadosDesde || 0, casadosDesde);
    }
  }
  if (!fundido.desde) fundido.desde = Date.now();

  let mudou = false;
  const gravar = (ids, canonOutro) => {
    const chaves = new Set(ids);
    for (const id of chaves) {
      if (!rpg[id] || typeof rpg[id] !== 'object') { rpg[id] = {}; mudou = true; }
      const novo = { ...fundido, parceiro: canonOutro };
      if (JSON.stringify(rpg[id].relacionamento || null) !== JSON.stringify(novo)) mudou = true;
      rpg[id].relacionamento = novo;
    }
  };
  gravar(donoIds, canonSub);
  gravar(subdonaIds, canonDono);
  // Registro do número antigo não segura mais o casal (sem duplicar no
  // rankcasal); o resto da progressão dele fica intacto.
  for (const id of orfaos) {
    if (rpg[id]?.relacionamento) { rpg[id].relacionamento = null; mudou = true; }
  }
  return {
    mudou,
    pontosCasal: fundido.pontosCasal,
    tipo: fundido.tipo,
    desde: fundido.desde,
    copias: copias.length,
    orfaosLimpos: orfaos.length,
  };
}
