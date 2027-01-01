// Fonte reserva archive.org pro #play (01/01/2027): busca curta,
// metadata do item e download do arquivo pelo nome (item pode ter
// varias musicas; yt-dlp cego entregou outra faixa no teste).
import fs from 'node:fs';

const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const tokens = (s) => norm(s).split(' ').filter((t) => t.length > 1 || /^\d+$/.test(t));

export function arquivoArchiveConfere(termo, nomeArquivo, tituloItem = '') {
  const palavras = tokens(termo);
  const conjunto = new Set([...tokens(nomeArquivo), ...tokens(tituloItem)]);
  const hits = palavras.filter((p) => conjunto.has(p)).length;
  const numeros = palavras.filter((p) => /^\d+$/.test(p));
  return hits >= Math.ceil(palavras.length * 0.7)
    && numeros.every((p) => tokens(nomeArquivo).includes(p) || tokens(tituloItem).includes(p));
}

export async function baixarArchivePlay({
  termo, base, fetchImpl = fetch, prazo = Date.now() + 60000,
} = {}) {
  const busca = tokens(termo).slice(0, 6).join(' ');
  if (!busca) throw new Error('archive sem termo');
  const restante = () => prazo - Date.now();
  const timeout = (ms) => AbortSignal.timeout(Math.max(4000, Math.min(ms, restante())));
  const q = encodeURIComponent(busca);
  const resBusca = await fetchImpl(
    `https://archive.org/advancedsearch.php?q=${q}&fl[]=identifier&fl[]=title&rows=10&output=json`,
    { signal: timeout(15000) },
  );
  if (!resBusca.ok) throw new Error(`archive busca HTTP ${resBusca.status}`);
  const docs = (await resBusca.json())?.response?.docs || [];
  if (!docs.length) throw new Error('archive sem resultado');
  const erros = [];
  for (const doc of docs.slice(0, 6)) {
    try {
      if (restante() < 10000) throw new Error('archive timeout (prazo do play)');
      const resMeta = await fetchImpl(`https://archive.org/metadata/${doc.identifier}`,
        { signal: timeout(15000) });
      if (!resMeta.ok) throw new Error(`archive meta HTTP ${resMeta.status}`);
      const meta = await resMeta.json();
      const arquivos = (meta.files || []).filter((f) => /\.(mp3|m4a|ogg|opus)$/i.test(f.name || '')
        && Number(f.size) > 500000
        && arquivoArchiveConfere(termo, f.name, meta.metadata?.title || doc.title));
      if (!arquivos.length) throw new Error('archive sem arquivo que confere');
      // mp3 maior primeiro (160k > 64k), sem passar de 25 MB.
      arquivos.sort((a, b) => Number(b.size) - Number(a.size));
      const arquivo = arquivos.find((f) => Number(f.size) <= 25 * 1024 * 1024) || arquivos[0];
      const ext = `.${arquivo.name.split('.').pop().toLowerCase()}`;
      const url = `https://archive.org/download/${doc.identifier}/${encodeURIComponent(arquivo.name)}`;
      const res = await fetchImpl(url, { signal: timeout(60000) });
      if (!res.ok) throw new Error(`archive download HTTP ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      const magicOk = buf.slice(0, 3).toString('latin1') === 'ID3'
        || (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0)
        || buf.slice(0, 4).toString('latin1') === 'OggS'
        || buf.slice(4, 8).toString('latin1') === 'ftyp';
      if (buf.length <= 100000 || !magicOk) throw new Error(`archive arquivo invalido (${buf.length} bytes)`);
      const destino = `${base}${ext}`;
      fs.writeFileSync(`${destino}.part`, buf);
      fs.renameSync(`${destino}.part`, destino);
      return {
        arquivo: destino, ext,
        titulo: meta.metadata?.title || doc.title || termo,
        canal: meta.metadata?.creator || 'archive.org',
        duracao: Math.round(Number(arquivo.length) || 0),
        thumb: null, instancia: 'archive.org',
      };
    } catch (e) { erros.push(`${doc.identifier} ${e.message}`); }
  }
  throw new Error(`archive falhou: ${erros.join(' | ').slice(0, 400)}`);
}
