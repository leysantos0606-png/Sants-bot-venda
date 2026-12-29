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

// JID limpo: sem :device (5524988771021:0@s.whatsapp.net marcava
// número cru com :0 na certidão, real 29/12). Menção só resolve com
// JID limpo e texto @<número> igual ao JID da lista de mentions.
export function limparJidCasal(jid) {
  if (!jid) return jid;
  const [usuario, servidor] = String(jid).split('@');
  if (!servidor) return String(jid);
  return `${usuario.split(':')[0]}@${servidor}`;
}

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
  const lista = (ids || []).filter(Boolean).map((id) => limparJidCasal(id));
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
  if ((donoIds || []).some((id) => mesmoUsuario(jid, id))) return canonico(donoIds) || limparJidCasal(jid);
  if ((subdonaIds || []).some((id) => mesmoUsuario(jid, id))) return canonico(subdonaIds) || limparJidCasal(jid);
  return limparJidCasal(jid);
}

export function migrarCasalDonoSubdona(rpg, donoIdsBrutos, subdonaIdsBrutos, opcoes = {}) {
  const donoIds = [...new Set((donoIdsBrutos || []).filter(Boolean).map((id) => limparJidCasal(id)))];
  const subdonaIds = [...new Set((subdonaIdsBrutos || []).filter(Boolean).map((id) => limparJidCasal(id)))];
  if (!rpg || typeof rpg !== 'object' || !donoIds.length || !subdonaIds.length) {
    return { mudou: false, motivo: 'sem-dono-ou-subdona' };
  }
  const canonDono = canonico(donoIds);
  const canonSub = canonico(subdonaIds);
  const ehDono = (id) => donoIds.some((d) => mesmoUsuario(id, d));
  const ehSub = (id) => subdonaIds.some((s) => mesmoUsuario(id, s));
  const relDe = (id) => {
    let rel = rpg[id]?.relacionamento;
    if (!rel?.parceiro) {
      const chave = Object.keys(rpg).find((k) => mesmoUsuario(k, id) && rpg[k]?.relacionamento?.parceiro);
      rel = chave ? rpg[chave].relacionamento : null;
    }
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
    if (!rel?.parceiro) continue;
    // Registro dele/dela (qualquer chave: número, LID ou :device)
    // entra sempre: parceiro pode ser o número/LID antigo do outro,
    // que não está mais no config — era o @Momor antigo por trás.
    if (ehDono(id) || ehSub(id)) { coletar(id, rel); continue; }
    if (ehDono(rel.parceiro) || ehSub(rel.parceiro)) coletar(id, rel);
  }
  for (const rel of [...copias]) {
    const volta = relDe(rel.parceiro);
    if (volta && (ehDono(volta.parceiro) || ehSub(volta.parceiro)
      || donoIds.includes(volta.parceiro) || subdonaIds.includes(volta.parceiro))) {
      coletar(rel.parceiro, volta);
    }
  }
  // Backup ANTES de qualquer mudança (real 29/12: a migração apagou o
  // casal e ele apareceu solteiro). Guarda a melhor cópia vista; nunca
  // rebaixa um backup com mais pontos.
  const backupAnterior = rpg._backupCasalDonoSubdona?.rel || null;
  if (copias.length) {
    const melhor = copias.reduce((a, b) => ((Number(b.pontosCasal) || 0) > (Number(a.pontosCasal) || 0) ? b : a));
    if (!backupAnterior || (Number(melhor.pontosCasal) || 0) >= (Number(backupAnterior.pontosCasal) || 0)) {
      rpg._backupCasalDonoSubdona = { quando: Date.now(), rel: JSON.parse(JSON.stringify(melhor)) };
    }
  }
  // Solteiro pós-migração + #arrumarcasal (forcar+restaurar): recria o
  // casal com backup ou dados conhecidos. Sem forcar, NÃO mexe: se não
  // achou par, relacionamento nenhum é apagado nem inventado.
  if (!copias.length) {
    const fonte = backupAnterior || (opcoes.forcar ? opcoes.restaurar : null);
    if (!fonte) return { mudou: false, motivo: 'sem-relacionamento' };
    copias.push({ ...fonte });
  }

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
  // Automático só com prova dos DOIS lados: direto, ou os dois atuais
  // apontando pra fora (número/LID antigo um do outro). Um lado só pode
  // ser relacionamento legítimo com terceiro — não mexe (real 29/12).
  // Caso de um lado só se resolve no #arrumarcasal (forcar).
  const presoAntigo = !!(relDono && relSub && !ehSub(relDono.parceiro) && !ehDono(relSub.parceiro));
  // #arrumarcasal é ordem explícita do dono: força dono+subdona atual
  // mesmo se o parceiro cru não bater com nenhum ID conhecido.
  if (!opcoes.forcar && !direto && !presoAntigo) return { mudou: false, motivo: 'casal-nao-e-dono-subdona' };
  // forcar sem cópia nenhuma só chega aqui via backup/restaurar acima.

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
  if (opcoes.forcar && opcoes.restaurar) {
    const r = opcoes.restaurar;
    fundido.pontosCasal = Math.max(fundido.pontosCasal, Number(r.pontosCasal) || 0,
      Number(backupAnterior?.pontosCasal) || 0);
    if (r.tipo === 'casamento') fundido.tipo = 'casamento';
    const desdeConhecido = Number(r.desde) || null;
    if (desdeConhecido && (!fundido.desde || desdeConhecido < fundido.desde)) fundido.desde = desdeConhecido;
    const casadosConhecido = Number(r.casadosDesde) || 0;
    if (casadosConhecido && !fundido.casadosDesde) fundido.casadosDesde = casadosConhecido;
  }
  if (!fundido.desde) fundido.desde = Date.now();
  if (fundido.tipo === 'casamento' && !fundido.casadosDesde) fundido.casadosDesde = fundido.desde;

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
  // Chaves variantes (:device) e parceiros antigos apontados pelas
  // cópias não seguram mais o casal nem exibem menção velha.
  const atuais = new Set([...donoIds, ...subdonaIds]);
  for (const [id, registro] of Object.entries(rpg)) {
    if (!registro?.relacionamento || atuais.has(id)) continue;
    const varianteAtual = ehDono(id) || ehSub(id);
    const parceiroAntigo = copias.some((rel) => mesmoUsuario(rel.parceiro, id));
    if (varianteAtual) {
      // Chave variante (:device/LID) do próprio dono/subdona NUNCA é
      // anulada: era ela que o #pontoscasal lia e ele saiu solteiro
      // (real 29/12). Recebe o mesmo relacionamento canônico.
      registro.relacionamento = { ...fundido, parceiro: ehDono(id) ? canonSub : canonDono };
      mudou = true;
    } else if (parceiroAntigo) { registro.relacionamento = null; mudou = true; }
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
