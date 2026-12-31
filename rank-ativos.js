// #rankativos — ranking de quem mais fala no grupo.
//
// A contagem já existia: `atividade` por grupo em config.json (a mesma
// do #inativos), incrementada a cada mensagem do grupo e salva com
// throttle. Sobrevive a #atualizar (config.json não é tocado) e nada é
// apagado aqui — este módulo só lê, soma e monta o texto.
//
// A mesma pessoa pode ter a contagem dividida entre número e LID
// (remetente ora vem de um jeito, ora de outro). A soma junta as chaves
// equivalentes usando os ids do participante e os grupos de alias
// conhecidos que o index.js passa (dono/subdona/irmão/pares do RPG).

const MEDALHAS = ['🥇', '🥈', '🥉'];

// Título temático pela quantidade de mensagens (não pela posição):
// quem fala muito ganha título de verdade, igual conquista.
export function tituloAtivo(mensagens) {
  const n = Number(mensagens) || 0;
  if (n >= 10000) return '👑 Lenda Viva do Grupo';
  if (n >= 5000) return '🏮 Guardião da Lanterninha';
  if (n >= 2500) return '👻 Fantasma Tagarela';
  if (n >= 1000) return '🔥 Alma do Grupo';
  if (n >= 500) return '💬 Boca de Ouro';
  if (n >= 250) return '🎙️ Voz do Grupo';
  if (n >= 100) return '✨ Presença Marcante';
  if (n >= 50) return '🌱 Broto Falante';
  if (n >= 10) return '👀 Apareceu pra Falar';
  return '🤫 Quase um Fantasma';
}

function fmt(n) {
  return Number(n || 0).toLocaleString('pt-BR');
}

function barraAtividade(mensagens, topo) {
  if (!topo) return '▱▱▱▱▱';
  const cheios = Math.max(1, Math.round((mensagens / topo) * 5));
  return '▰'.repeat(cheios) + '▱'.repeat(5 - cheios);
}

// Junta a contagem por pessoa.
// atividade: { jid: mensagens } salvo no grupo.
// participantes: lista do grupo (objetos com id/lid/phoneNumber/pn ou strings).
// gruposAlias: arrays de ids equivalentes conhecidos (número+LID etc.).
// idsBot: ids da própria Sants, fora do ranking.
// Devolve [{ id, mensagens }] ordenado, só quem ainda está no grupo
// (se a lista de participantes vier vazia, usa as chaves salvas).
export function somarAtividade(atividade, participantes = [], { gruposAlias = [], idsBot = [] } = {}) {
  const bot = new Set(idsBot.filter(Boolean).map(String));
  // União-find simples sobre os ids equivalentes.
  const pai = new Map();
  const achar = (x) => {
    let r = x;
    while (pai.get(r) !== r) r = pai.get(r);
    return r;
  };
  const unir = (a, b) => {
    for (const x of [a, b]) if (!pai.has(x)) pai.set(x, x);
    const ra = achar(a); const rb = achar(b);
    if (ra !== rb) pai.set(rb, ra);
  };
  const jidsParticipante = (p) => (typeof p === 'string'
    ? [p]
    : [p?.id, p?.lid, p?.phoneNumber, p?.pn].filter(Boolean)).map(String);
  const gruposParticipantes = (participantes || []).map(jidsParticipante).filter((g) => g.length);
  for (const grupo of [...gruposParticipantes, ...(gruposAlias || [])]) {
    const ids = (grupo || []).filter(Boolean).map(String);
    for (let i = 1; i < ids.length; i++) unir(ids[0], ids[i]);
    if (ids.length === 1 && !pai.has(ids[0])) pai.set(ids[0], ids[0]);
  }
  const noGrupo = new Set(gruposParticipantes.flat());
  const temParticipantes = gruposParticipantes.length > 0;
  // Id de menção de cada pessoa: o id principal do participante.
  const mencaoPorRaiz = new Map();
  for (const grupo of gruposParticipantes) {
    if (!pai.has(grupo[0])) pai.set(grupo[0], grupo[0]);
    mencaoPorRaiz.set(achar(grupo[0]), grupo[0]);
  }
  const soma = new Map();
  for (const [jid, valor] of Object.entries(atividade || {})) {
    const n = Number(valor) || 0;
    if (n <= 0 || bot.has(String(jid))) continue;
    if (!pai.has(String(jid))) pai.set(String(jid), String(jid));
    const raiz = achar(String(jid));
    // Com a lista do grupo em mãos, quem saiu não entra no ranking.
    if (temParticipantes && !mencaoPorRaiz.has(raiz) && !noGrupo.has(String(jid))) continue;
    const atual = soma.get(raiz) || { id: mencaoPorRaiz.get(raiz) || String(jid), mensagens: 0 };
    atual.mensagens += n;
    soma.set(raiz, atual);
  }
  return [...soma.values()]
    .filter((p) => !bot.has(p.id))
    .sort((a, b) => b.mensagens - a.mensagens || String(a.id).localeCompare(String(b.id)));
}

// Texto caprichado do ranking + menções reais.
// quemPediu: ids (número/LID) de quem chamou o comando, pra mostrar a
// posição dele quando ele não está no top.
export function montarRankAtivos(atividade, participantes = [], {
  gruposAlias = [], idsBot = [], limite = 10, quemPediu = [],
} = {}) {
  const lista = somarAtividade(atividade, participantes, { gruposAlias, idsBot });
  if (!lista.length) {
    return {
      texto: '🏮👻 *RANK DOS MAIS ATIVOS* 👻🏮\n'
        + '╭─「 🏆 *Quem mais fala neste grupo* 」\n'
        + '│ 🤫 Silêncio total por aqui...\n'
        + '│ A lanterninha da Sants ainda não viu ninguém falar!\n'
        + '╰─ Fala alguma coisa no grupo e chama de novo 👻',
      mentions: [],
      lista,
    };
  }
  const total = lista.reduce((t, p) => t + p.mensagens, 0);
  const topo = lista[0].mensagens;
  const top = lista.slice(0, limite);
  const linhas = top.map((p, i) => {
    const medalha = MEDALHAS[i] || `${i + 1}º`;
    const pct = total ? Math.round((p.mensagens / total) * 100) : 0;
    return `│ ${medalha} @${String(p.id).split('@')[0]} — *${fmt(p.mensagens)}* ${p.mensagens === 1 ? 'mensagem' : 'mensagens'} (${pct}%)\n`
      + `│    ${barraAtividade(p.mensagens, topo)} ${tituloAtivo(p.mensagens)}`;
  });
  const mentions = top.map((p) => p.id);
  let linhaQuemPediu = '';
  const idsPediu = (quemPediu || []).filter(Boolean).map(String);
  if (idsPediu.length) {
    const pos = lista.findIndex((p) => idsPediu.includes(p.id)
      || (gruposAlias || []).some((g) => (g || []).map(String).includes(p.id)
        && (g || []).some((id) => idsPediu.includes(String(id)))));
    if (pos >= limite) {
      const eu = lista[pos];
      linhaQuemPediu = `\n│ 👀 @${String(eu.id).split('@')[0]}, você tá em *${pos + 1}º* com ${fmt(eu.mensagens)} mensagens — ${tituloAtivo(eu.mensagens)}`;
      if (!mentions.includes(eu.id)) mentions.push(eu.id);
    }
  }
  const texto = '🏮👻 *RANK DOS MAIS ATIVOS* 👻🏮\n'
    + '╭─「 🏆 *Quem mais fala neste grupo* 」\n'
    + `${linhas.join('\n')}\n`
    + `│${linhaQuemPediu}\n`
    + `╰─ 💬 *${fmt(total)}* mensagens contadas de *${lista.length}* ${lista.length === 1 ? 'pessoa' : 'pessoas'}\n`
    + '👻 A lanterninha da Sants viu tudo... fala mais pra subir no rank! 🏮';
  return { texto, mentions, lista };
}
