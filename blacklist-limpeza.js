// Limpeza completa de uma pessoa das listas da Sants.
//
// Bug que isto corrige: o #unblacklist tirava UMA entrada da blacklist
// daquele grupo, mas a pessoa continuava sendo expulsa ao entrar porque
// seguia em algum destes lugares:
// - blacklistCompartilhada (lista sincronizada com o Haru): a expulsão
//   ao entrar confere essa lista mesmo com a blacklist do grupo vazia;
// - entrada duplicada no grupo (LID + telefone, ou telefone com/sem o 9);
// - advertências (grupo/compartilhadas): na 3ª ela bane e blacklist de novo.
//
// limparPessoaDasListas remove a pessoa de TODOS esses lugares, em todos
// os grupos, casando LID, telefone e variantes do telefone.

// Variantes do mesmo telefone: com/sem DDI 55 e com/sem o 9.
export function variantesTelefone(digitos) {
  const limpo = String(digitos || '').replace(/\D/g, '');
  const vars = new Set(limpo ? [limpo] : []);
  if (limpo.length >= 12 && limpo.startsWith('55')) vars.add(limpo.slice(2));
  if (limpo.length === 10 || limpo.length === 11) vars.add(`55${limpo}`);
  for (const v of [...vars]) {
    if (v.length === 13 && v.startsWith('55') && v[4] === '9') vars.add(v.slice(0, 4) + v.slice(5));
    if (v.length === 11 && v[2] === '9') vars.add(v.slice(0, 2) + v.slice(3));
    if (v.length === 12 && v.startsWith('55')) vars.add(v.slice(0, 4) + '9' + v.slice(4));
    if (v.length === 10) vars.add(v.slice(0, 2) + '9' + v.slice(2));
  }
  return vars;
}

function digitosDe(jid) {
  return String(jid || '').split('@')[0].replace(/\D/g, '');
}

// A entrada é da pessoa? Casa por JID exato (LID ou telefone) ou por
// variante do telefone (só para JID de telefone; LID não é telefone).
export function entradaDaPessoa(entrada, ids, variantes) {
  if (!entrada) return false;
  if (ids.includes(entrada)) return true;
  return String(entrada).endsWith('@s.whatsapp.net') && variantes.has(digitosDe(entrada));
}

// Remove a pessoa de blacklist/mutes/advertências de todos os grupos e
// das listas compartilhadas com o irmão. Muta o config e devolve as
// contagens do que saiu, para a resposta do comando ser honesta.
export function limparPessoaDasListas(config, { ids = [], numero = '' } = {}) {
  const variantes = variantesTelefone(numero);
  const idsLimpos = [...new Set(ids.filter(Boolean).map(String))];
  const contagem = { blacklist: 0, compartilhada: 0, advertencias: 0, mutes: 0 };

  if (Array.isArray(config?.blacklistCompartilhada)) {
    const antes = config.blacklistCompartilhada.length;
    config.blacklistCompartilhada = config.blacklistCompartilhada
      .filter((n) => !variantes.has(String(n).replace(/\D/g, '')));
    contagem.compartilhada += antes - config.blacklistCompartilhada.length;
  }
  if (config?.advertenciasCompartilhadas && typeof config.advertenciasCompartilhadas === 'object') {
    for (const chave of Object.keys(config.advertenciasCompartilhadas)) {
      if (variantes.has(chave.replace(/\D/g, ''))) {
        delete config.advertenciasCompartilhadas[chave];
        contagem.advertencias += 1;
      }
    }
  }

  for (const grupo of Object.values(config?.grupos || {})) {
    if (!grupo || typeof grupo !== 'object') continue;
    if (Array.isArray(grupo.blacklist)) {
      const antes = grupo.blacklist.length;
      grupo.blacklist = grupo.blacklist.filter((e) => !entradaDaPessoa(e, idsLimpos, variantes));
      contagem.blacklist += antes - grupo.blacklist.length;
    }
    if (Array.isArray(grupo.mutes)) {
      const antes = grupo.mutes.length;
      grupo.mutes = grupo.mutes.filter((e) => !entradaDaPessoa(e, idsLimpos, variantes));
      contagem.mutes += antes - grupo.mutes.length;
    }
    if (grupo.advertencias && typeof grupo.advertencias === 'object') {
      for (const chave of Object.keys(grupo.advertencias)) {
        if (entradaDaPessoa(chave, idsLimpos, variantes)) {
          delete grupo.advertencias[chave];
          contagem.advertencias += 1;
        }
      }
    }
    if (grupo.muteChato && typeof grupo.muteChato === 'object') {
      for (const chave of Object.keys(grupo.muteChato)) {
        if (entradaDaPessoa(chave, idsLimpos, variantes)) delete grupo.muteChato[chave];
      }
    }
  }
  return contagem;
}

// Quem o admin tirou da blacklist naquele grupo não volta a ser expulso
// pelo anti-fake (número estrangeiro) no mesmo grupo.
export function ehExcecaoAntifake(cfgGrupo, ids = [], numero = '') {
  const excecoes = Array.isArray(cfgGrupo?.antifakeExcecoes) ? cfgGrupo.antifakeExcecoes : [];
  if (!excecoes.length) return false;
  const variantes = variantesTelefone(numero);
  return excecoes.some((e) => ids.includes(e)
    || variantes.has(String(e).replace(/\D/g, ''))
    || (String(e).endsWith('@s.whatsapp.net') && variantes.has(digitosDe(e))));
}
