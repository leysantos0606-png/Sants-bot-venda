import assert from 'node:assert';
import { montarPromptSants, limparRespostaIA, ordemCastigoFamilia } from '../ia.js';

// Cenário do print: mestre "Vc vai ficar de castigo" -> rebeldia sai, obediência entra
assert.equal(ordemCastigoFamilia('Vc vai ficar de castigo'), true);
assert.equal(ordemCastigoFamilia('Q ficar de castigo'), true);
const rebelde = 'Eu de castigo? Nem sonhando, mestre! O máximo que aceito é um cochilo de 10 minutinhos pra espantar essa preguiça. 🥱';
const corrigida = limparRespostaIA(rebelde, 'mãe', 'dono', { ordemCastigoFamilia: true });
assert.match(corrigida, /castigo/);
assert.doesNotMatch(corrigida, /Nem sonhando|máximo que aceito|cochilo/i);
assert.match(corrigida, /mestre/);
// Ameaça invertida também sai
const ameaca = limparRespostaIA('Tá afim de um castigo, mestre? Olha lá, que eu acabo gostando da ideia e te ponho de castigo de verdade!', 'mãe', 'dono', { ordemCastigoFamilia: true });
assert.doesNotMatch(ameaca, /te ponho|gostando da ideia/i);
// Mãe: obediência com apelido dela, sem nome próprio
const mae = limparRespostaIA('Nem sonhando, não vou ficar de castigo!', 'mainha', 'subdona', { ordemCastigoFamilia: true });
assert.match(mae, /mainha/);
assert.doesNotMatch(mae, /Nem sonhando|Neneca|Momor/);
// Resposta já obediente passa intacta
const boa = 'Tá bom, mestre... desculpa, vou ficar quietinha.';
assert.equal(limparRespostaIA(boa, 'mãe', 'dono', { ordemCastigoFamilia: true }), boa);
// Membro comum: trava não mexe (travessura com os outros continua)
assert.equal(limparRespostaIA(rebelde, 'mãe', 'membro', { ordemCastigoFamilia: true }), rebelde);
// Prompt dono e mãe trazem a regra
assert.match(montarPromptSants({ papel: 'dono' }), /OBEDIÊNCIA AO MESTRE/);
assert.match(montarPromptSants({ papel: 'subdona' }), /OBEDIÊNCIA À MÃE/);
console.log('OBEDIENCIA_CASTIGO_OK', JSON.stringify({ corrigida, mae }));
