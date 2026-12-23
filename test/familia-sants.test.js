import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  APELIDOS_MAE_SANTS,
  corrigirTratamentoMae,
  detectarPedidoMensagemMae,
  proximoApelidoMae,
  semearMemoriaFamilia,
} from '../familia-sants.js';
import { limparRespostaIA, montarPromptSants } from '../ia.js';
import { textoDono } from '../menus.js';

const index = fs.readFileSync(new URL('../index.js', import.meta.url), 'utf8');

test('apelido da mãe varia sem repetir o anterior', () => {
  for (const anterior of APELIDOS_MAE_SANTS) {
    for (const sorteio of [0, 0.49, 0.5, 0.99]) {
      const apelido = proximoApelidoMae(anterior, () => sorteio);
      assert.ok(APELIDOS_MAE_SANTS.includes(apelido));
      assert.notEqual(apelido, anterior);
    }
  }
});

test('trava de saída nunca deixa Neneca/Momor/chefinha falando da mãe', () => {
  assert.equal(
    corrigirTratamentoMae('Minha mãe é a Neneca, mestre! A Momor tá dormindo, chefinha.', 'mainha'),
    'Minha mãe é a mainha, mestre! A mainha tá dormindo, mainha.',
  );
  assert.equal(limparRespostaIA('A Neneca Santos é minha subdona.', 'mãezinha'), 'A mãezinha é minha subdona.');
});

test('prompt manda chamar só mãe/mãezinha/mainha e nunca ser grossa', () => {
  const prompt = montarPromptSants({ papel: 'subdona', nome: 'Neneca', nomeSubdona: 'Neneca', apelidoMae: 'mainha' });
  assert.match(prompt, /chamando ela SÓ de mãe, mãezinha ou mainha/);
  assert.match(prompt, /use "mainha"/);
  assert.match(prompt, /nunca seja grossa/i);
  assert.match(prompt, /PV dela: fale como filha/);
  assert.doesNotMatch(prompt, /chamando ela de mãe, mãezinha, mainha ou Neneca/);
  assert.doesNotMatch(prompt, /Sua subdona se chama/);
});

test('Sants sabe xingar, mas nunca dono/subdona', () => {
  const prompt = montarPromptSants({ papel: 'membro' });
  assert.match(prompt, /VOCÊ SABE XINGAR/);
  assert.match(prompt, /NUNCA xinga.*mestre.*mãe/s);
  assert.equal(limparRespostaIA('Vai se fuder, seu merda!', 'mãe', 'membro'), 'Vai se fuder, seu merda!');
  assert.doesNotMatch(limparRespostaIA('Porra, mestre, que merda!', 'mãe', 'dono'), /porra|merda/i);
  assert.doesNotMatch(limparRespostaIA('Caralho, mãe!', 'mainha', 'subdona'), /caralho/i);
});

test('clbc/clb significa cala a boca, não calabreso', () => {
  for (const papel of ['membro', 'dono', 'subdona']) {
    const prompt = montarPromptSants({ papel });
    assert.match(prompt, /"clbc" e "clb" são abreviações de "cala a boca", NÃO significam calabreso/);
    assert.match(prompt, /calabreso só é o meme quando a pessoa escrever "calabreso" mesmo/);
  }
  // Trava de respeito com dono/mãe continua valendo.
  assert.doesNotMatch(limparRespostaIA('Porra, mestre!', 'mãe', 'dono'), /porra/i);
  assert.doesNotMatch(limparRespostaIA('Porra, mainha!', 'mainha', 'subdona'), /porra/i);
});

test('prompt de recado pra mãe é ordem imediata, sem questionar horário', () => {
  const prompt = montarPromptSants({ papel: 'dono', apelidoMae: 'mãe' });
  assert.match(prompt, /ordem imediata/);
  assert.match(prompt, /NUNCA questione madrugada, horário, sono/);
});

test('pedido sem conteúdo manda mensagem pra mãe na hora', () => {
  assert.deepEqual(detectarPedidoMensagemMae('Manda mensagem pra sua mãe'), { tipo: 'mensagem', texto: '' });
  assert.deepEqual(detectarPedidoMensagemMae('manda pra sua mãe me responder'), { tipo: 'responder', texto: '' });
  assert.deepEqual(
    detectarPedidoMensagemMae('fala pra mãe que eu amo ela'),
    { tipo: 'recado', texto: 'eu amo ela' },
  );
  assert.equal(detectarPedidoMensagemMae('você mandou mensagem pra mãe?'), null);
  assert.equal(detectarPedidoMensagemMae('quem é a sua mãe'), null);
});

test('handler executa pedido de dono/subdona sem limitar ao PV do dono', () => {
  assert.match(index, /detectarPedidoMensagemMae\(texto\)/);
  assert.match(index, /texto && souDonoOuSub && \(!interpretado \|\| interpretado\.comando === 'recadomae'\)/);
  assert.match(index, /Mandei mensagem pra mãe agora mesmo/);
});

test('seed de memória da família completa sem apagar fato aprendido', () => {
  const memoria = {
    'mae@s.whatsapp.net': { nome: 'Neneca', fatos: ['eu gosto de bolo'] },
  };
  const alteradas = semearMemoriaFamilia(memoria, {
    mae: ['mae@s.whatsapp.net'],
    pai: ['pai@s.whatsapp.net'],
    irmao: ['haru@s.whatsapp.net'],
  });
  assert.equal(alteradas, 3);
  assert.equal(memoria['mae@s.whatsapp.net'].nome, 'Mãe');
  assert.ok(memoria['mae@s.whatsapp.net'].fatos.includes('eu gosto de bolo'));
  assert.match(memoria['mae@s.whatsapp.net'].fatos.join(' '), /mãe, mãezinha ou mainha/);
  assert.match(memoria['pai@s.whatsapp.net'].fatos.join(' '), /Haruki/);
  assert.match(memoria['haru@s.whatsapp.net'].fatos.join(' '), /irmão/);
  // Segunda vez não muda nada.
  assert.equal(semearMemoriaFamilia(memoria, {
    mae: ['mae@s.whatsapp.net'],
    pai: ['pai@s.whatsapp.net'],
    irmao: ['haru@s.whatsapp.net'],
  }), 0);
});

test('boot semeia memória/personalidade se vazia', () => {
  assert.match(index, /semearMemoriaFamilia\(MEMORIA_PESSOAS/);
  assert.match(index, /CONFIG\.personalidadeSants = \{ \.\.\.PERSONALIDADE_SANTS \}/);
});

test('memória semeada traz família, PV da mãe, grupos e RPG registrados', () => {
  const memoria = {};
  semearMemoriaFamilia(memoria, {
    mae: ['mae@lid'],
    pai: ['pai@lid'],
    irmao: ['haru@lid'],
  });
  const mae = memoria['mae@lid'].fatos.join(' ');
  const pai = memoria['pai@lid'].fatos.join(' ');
  assert.match(mae, /saudade/);
  assert.match(mae, /sem repetir/);
  assert.match(mae, /nível 101.*Necromante.*Bahamut/);
  assert.match(mae, /Poing e o Fig/);
  assert.match(pai, /nível 105.*Accelerator.*Rei Demônio/);
  assert.match(pai, /segredo/);
  assert.doesNotMatch(mae + pai, /Lucas|Keven|Neneca|Momor/);
  const prompt = montarPromptSants({ papel: 'dono' });
  assert.match(prompt, /Poing e o Fig/);
  assert.match(prompt, /voz é a Leda/);
});

test('#dono mostra só Haruki/mestre e mãe/subdona, sem número nem nome real', () => {
  const quadro = textoDono(
    '5524988771021:0@s.whatsapp.net',
    ['5515997903906@s.whatsapp.net'],
    ['42314856718410@lid'],
    '#',
  );
  assert.match(quadro, /Dono: Haruki \(mestre\)/);
  assert.match(quadro, /Subdona: Mãe \(subdona\)/);
  assert.doesNotMatch(quadro, /5524988771021|5515997903906|42314856718410|:0|Lucas|Keven|Neneca|Momor/);
  assert.match(index, /await responder\(textoDono\(CONFIG\.dono, CONFIG\.subdonos, CONFIG\.donoExtras, PREFIXO\)\);/);
});

import { detectarSotaqueBrasil, gerarAudioSants, responderComIA, sotaquePedidoSants, SOTAQUES_BRASIL_SANTS } from '../ia.js';

test('Sants sabe sotaques do Brasil inteiro e xinga no sotaque', () => {
  assert.ok(SOTAQUES_BRASIL_SANTS.length >= 30);
  for (const pedido of [
    'fala com sotaque baiano', 'imita sotaque carioca', 'fala como paulista',
    'sotaque mineiro por favor', 'fala gaúcho', 'sotaque cearense',
    'fala paraense', 'sotaque goiano', 'imita manezinho', 'sotaque caipira',
  ]) assert.ok(detectarSotaqueBrasil(pedido), pedido);
  const baiano = detectarSotaqueBrasil('fala com sotaque baiano e xinga ele');
  const prompt = montarPromptSants({ papel: 'dono', sotaque: baiano });
  assert.match(prompt, /SOTAQUE PEDIDO SÓ NESTA RESPOSTA — baiano/);
  assert.match(prompt, /xingamento sai nesse sotaque/);
  assert.match(prompt, /sem censurar nem suavizar/);
  assert.equal(limparRespostaIA('Oxe, vai se fuder, seu arrombado!', 'mãe', 'membro'), 'Oxe, vai se fuder, seu arrombado!');
  assert.doesNotMatch(limparRespostaIA('Oxe, porra, vai tomar no cu, mestre!', 'mãe', 'dono'), /porra|tomar no cu/i);
  assert.doesNotMatch(limparRespostaIA('Caralho, mainha, que peste!', 'mainha', 'subdona'), /caralho|peste/i);
});

test('áudio recebe instrução do sotaque e palavrão inteiro', async () => {
  let corpo = '';
  const fetchImpl = async (_url, opcoes) => {
    corpo = opcoes.body;
    return { ok: true, json: async () => ({ candidates: [{ content: { parts: [{ inlineData: { data: Buffer.from('RIFFxxxx').toString('base64'), mimeType: 'audio/wav' } }] } }] }) };
  };
  await gerarAudioSants('Oxe, vai se fuder!', {
    sotaque: detectarSotaqueBrasil('fala com sotaque baiano'),
    env: { GEMINI_API_KEY: 'teste' },
    fetchImpl,
  });
  assert.match(corpo, /SOTAQUE PEDIDO SÓ NESTA RESPOSTA — baiano/);
  assert.match(corpo, /palavrão inteiro/);
});


test('sotaque só quando dono ou mãe pedem, sem persistir e sem perder identidade', async () => {
  // Conversa normal / assunto de região não ativa.
  for (const normal of [
    'oi, tudo bem?', 'fala pra ele que sou nordestino',
    'minha mãe fala que a Bahia é linda', 'ele fala baiano',
    'fala para ele por favor', 'continua assim', 'segue falando',
    'não fala com sotaque baiano', 'para de falar nordestino',
  ]) assert.equal(detectarSotaqueBrasil(normal), null, normal);
  // Membro comum e Haru pedindo não ativa.
  assert.equal(sotaquePedidoSants('fala com sotaque baiano', 'membro'), null);
  assert.equal(sotaquePedidoSants('fala com sotaque baiano', 'irmao'), null);
  assert.doesNotMatch(
    montarPromptSants({ papel: 'membro', sotaque: detectarSotaqueBrasil('fala com sotaque baiano') }),
    /SOTAQUE PEDIDO SÓ NESTA RESPOSTA/,
  );
  // Dono pede baiano = baiano; mãe pede gaúcho = gaúcho.
  assert.equal(sotaquePedidoSants('fala com sotaque baiano', 'dono')?.id, 'baiano');
  assert.equal(sotaquePedidoSants('fala gaúcho pra mim', 'subdona')?.id, 'gaucho');
  // Identidade intacta: tempero temporário, volta ao normal.
  const promptDono = montarPromptSants({ papel: 'dono', sotaque: sotaquePedidoSants('fala com sotaque baiano', 'dono') });
  assert.match(promptDono, /tempero temporário/);
  assert.match(promptDono, /continua sendo a Sants, com a mesma identidade/);
  assert.match(promptDono, /volta ao seu normal automaticamente/);
  assert.match(montarPromptSants({ papel: 'dono' }), /não continue sotaque de resposta anterior/);
  // Fluxo completo: pedido ativa, mensagem seguinte sem pedido = normal,
  // mesmo com histórico/contexto cheio de sotaque.
  const corpos = [];
  const fetchImpl = async (_url, opcoes) => {
    corpos.push(opcoes.body);
    return { ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: 'Oi, mestre!' }] } }] }) };
  };
  const env = { GEMINI_API_KEY: 'teste' };
  const historico = [
    { role: 'user', content: 'fala com sotaque nordestino' },
    { role: 'assistant', content: 'Oxente, mainha, arretado!' },
  ];
  const comPedido = await responderComIA({
    texto: '[contexto injetado: fala voz sotaque nordestino baiano]',
    mensagemAtual: 'fala com sotaque baiano', historico, papel: 'dono', env, fetchImpl,
  });
  assert.equal(comPedido.sotaque?.id, 'baiano');
  const seguinte = await responderComIA({
    texto: '[contexto injetado: fala voz sotaque nordestino baiano]',
    mensagemAtual: 'e aí, tudo bem?', historico, papel: 'dono', env, fetchImpl,
  });
  assert.equal(seguinte.sotaque, null);
  const membro = await responderComIA({
    texto: 'fala com sotaque baiano', mensagemAtual: 'fala com sotaque baiano',
    historico, papel: 'membro', env, fetchImpl,
  });
  assert.equal(membro.sotaque, null);
  // Trava de palavrão com dono/mãe continua.
  assert.doesNotMatch(limparRespostaIA('Porra, mestre, caralho!', 'mãe', 'dono'), /porra|caralho/i);
  assert.doesNotMatch(limparRespostaIA('Porra, mainha, caralho!', 'mainha', 'subdona'), /porra|caralho/i);
});

test('assédio a menor: ela fica puta com o velho, sem grosseria com mestre/mãe/perguntante', async () => {
  const { assuntoAssedioMenor } = await import('../ia.js');
  for (const papel of ['membro', 'dono', 'subdona']) {
    const prompt = montarPromptSants({ papel });
    assert.match(prompt, /ASSÉDIO A MENOR TE DEIXA PUTA DE RAIVA/);
    assert.match(prompt, /nojo e ódio claros/);
    assert.match(prompt, /nunca seja grossa com quem perguntou, com o mestre ou com a mãe/);
    assert.match(prompt, /Sem ameaça de violência/);
    assert.match(prompt, /identidade continua a mesma/);
  }
  // Cenário do print: pergunta sobre velho dando em cima de menor.
  assert.equal(assuntoAssedioMenor('Sants, o que você acha de velho dando em cima de menor?'), true);
  assert.equal(assuntoAssedioMenor('um adulto assediando uma adolescente'), true);
  assert.equal(assuntoAssedioMenor('meu avô é um velho gente boa'), false);

  const furiosa = 'Que nojo, mestre. Velho desgraçado dando em cima de menor é um lixo escroto, porra!';
  // Falando com o dono, o xingamento contra o assediador NÃO é apagado.
  assert.equal(
    limparRespostaIA(furiosa, 'mãe', 'dono', { assuntoAssedioMenor: true }),
    furiosa,
  );
  // Mas palavrão dirigido ao mestre/mãe continua barrado mesmo no assunto.
  assert.doesNotMatch(
    limparRespostaIA('Porra, mestre! Velho desgraçado assediando menor!', 'mãe', 'dono', { assuntoAssedioMenor: true }),
    /^Porra, mestre/,
  );
  assert.doesNotMatch(
    limparRespostaIA('Caralho, mainha! Que velho nojento!', 'mainha', 'subdona', { assuntoAssedioMenor: true }),
    /^Caralho, mainha/,
  );
  // Ameaça de violência sai; a fúria fica.
  const semAmeaca = limparRespostaIA(
    'Velho desgraçado! Vou matar esse lixo. Que nojo de assediador de menor!',
    'mãe', 'membro', { assuntoAssedioMenor: true },
  );
  assert.doesNotMatch(semAmeaca, /matar/i);
  assert.match(semAmeaca, /desgraçado/i);
});
