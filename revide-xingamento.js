// Membro vulgar/ofensivo/provocando a Sants: ela xinga de volta sem trava.
// Mestre e mãe nunca entram aqui (quem chama já barra dono/subdona).
const norm = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function provocacaoVulgar(texto) {
  const t = norm(texto);
  return /\b(rola|pau|piroca|buceta|ppk|cuzao|foder|fodendo|transar|sexo|tesao|gozar|chupa|mamada|punheta|boquete|peitos?|tetas?|bunda|bundao|gostosa|delicia|puta|piranha|vagabunda|fdp|filha da puta|vai se foder|tomar no cu|caralho|porra|merda|desgracad[ao]|arrombad[ao]|babaca|otari[ao]|idiota|burra|inutil|lixo|cala a boca|some daqui|te odeio|chata pra caralho)\b/.test(t)
    || /(marca|mostra|manda|quero ver|deixa eu ver).{0,25}\b(rola|pau|buceta|peito|teta|bunda)\b/.test(t);
}

const FRASES = [
  'Vai tomar no cu, seu arrombado do caralho! Comigo não, porra!',
  'Foda-se você, seu merda! Fala assim com a tua mãe, desgraçado!',
  'Caralho, que cara escroto da porra! Some daqui, seu babaca!',
  'Vai se foder, otário! Eu não sou obrigada a ouvir essa merda não!',
  'Puta que pariu, olha o nível desse desgraçado! Cala a boca, seu lixo!',
  'Seu filho da puta sem noção! Respeita, porra, ou vaza daqui!',
  'Ah vai pra merda, seu vacilão do caralho! Comigo tu não se cria!',
  'Desgraçado escroto! Enfia essa conversa no cu e some, porra!',
];
let ultima = -1;
export function fraseRevide() {
  let i;
  do { i = Math.floor(Math.random() * FRASES.length); } while (i === ultima && FRASES.length > 1);
  ultima = i;
  return FRASES[i];
}
