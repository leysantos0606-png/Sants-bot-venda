// Backup externo: zip puro (sem dependência) com todos os dados.
// NUNCA inclui .env, auth/, node_modules nem binários.
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

const ARQUIVOS_DADOS = ['config.json','rpg.json','waifus.json','waifus-estado.json','exclusivos-anomalia.json','mercado-anomalia.json','pendentes.json','choices.json','memoria-pessoas.json','nomes.json','presentes-sants.json','historico-ia.json'];
const PASTAS_DADOS = ['gifs-custom','stickers','pets-img'];
const EXCLUIR = new Set(['package.json','package-lock.json','.atualizacao-pendente.json']);

function coletarArquivos(base) {
  const lista = [];
  const vistos = new Set();
  const add = (rel) => { if (!vistos.has(rel)) { vistos.add(rel); lista.push(rel); } };
  for (const nome of ARQUIVOS_DADOS) if (fs.existsSync(path.join(base, nome))) add(nome);
  // Qualquer outro JSON de dados na raiz (sistema novo entra sozinho).
  try {
    for (const nome of fs.readdirSync(base)) {
      if (nome.endsWith('.json') && !EXCLUIR.has(nome) && !nome.startsWith('.')) add(nome);
    }
  } catch {}
  for (const pasta of PASTAS_DADOS) {
    const dir = path.join(base, pasta);
    try {
      const andar = (d, rel) => {
        for (const e of fs.readdirSync(d, { withFileTypes: true })) {
          const r = rel ? `${rel}/${e.name}` : `${pasta}/${e.name}`;
          if (e.isDirectory()) andar(path.join(d, e.name), r);
          else if (e.isFile()) add(r);
        }
      };
      andar(dir, '');
    } catch {}
  }
  return lista;
}

const TABELA_CRC = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c; }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = TABELA_CRC[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function gerarZip(base) {
  const arquivos = coletarArquivos(base);
  const partes = [], central = [];
  let offset = 0;
  for (const rel of arquivos) {
    let dados;
    try { dados = fs.readFileSync(path.join(base, rel)); } catch { continue; }
    const nome = Buffer.from(rel, 'utf8');
    const comp = zlib.deflateRawSync(dados, { level: 9 });
    const crc = crc32(dados);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6); local.writeUInt16LE(8, 8);
    local.writeUInt32LE(crc, 14); local.writeUInt32LE(comp.length, 18);
    local.writeUInt32LE(dados.length, 22); local.writeUInt16LE(nome.length, 26);
    partes.push(local, nome, comp);
    const cen = Buffer.alloc(46);
    cen.writeUInt32LE(0x02014b50, 0); cen.writeUInt16LE(20, 4); cen.writeUInt16LE(20, 6);
    cen.writeUInt16LE(0x0800, 8); cen.writeUInt16LE(8, 10);
    cen.writeUInt32LE(crc, 16); cen.writeUInt32LE(comp.length, 20);
    cen.writeUInt32LE(dados.length, 24); cen.writeUInt16LE(nome.length, 28);
    cen.writeUInt32LE(offset, 42);
    central.push(cen, nome);
    offset += 30 + nome.length + comp.length;
  }
  const tamCentral = central.reduce((s, b) => s + b.length, 0);
  const fim = Buffer.alloc(22);
  fim.writeUInt32LE(0x06054b50, 0);
  const qtd = central.length / 2;
  fim.writeUInt16LE(qtd, 8); fim.writeUInt16LE(qtd, 10);
  fim.writeUInt32LE(tamCentral, 12); fim.writeUInt32LE(offset, 16);
  return { zip: Buffer.concat([...partes, ...central, fim]), arquivos };
}

export { gerarZip, coletarArquivos, ARQUIVOS_DADOS };
