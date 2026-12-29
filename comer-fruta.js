// #comer — a Sants come uma fruta sorteada (fruta de verdade, nada sexual).
// Cada fruta tem GIF de anime comendo AQUELA fruta (conferido frame a frame
// em 29/12/2026). Se marcar pessoa, ela oferece a fruta pra pessoa.

export const FRUTAS_COMER = [
  { chave: 'maca', nome: 'maçã', artigo: 'uma', emoji: '🍎', gif: 'https://media1.tenor.com/m/PM1LDbYQn0gAAAAd/anime-animu.gif' },
  { chave: 'morango', nome: 'morango', artigo: 'um', emoji: '🍓', gif: 'https://aniyuki.com/wp-content/uploads/2021/12/aniyuki-anime-girl-67.gif' },
  { chave: 'uva', nome: 'uva', artigo: 'uma', emoji: '🍇', gif: 'https://media1.tenor.com/m/o-EbET0S3SoAAAAd/anime-fern.gif' },
  { chave: 'melancia', nome: 'melancia', artigo: 'uma', emoji: '🍉', gif: 'https://media1.tenor.com/m/0k1t0fTY3coAAAAd/lil-cheshire-azur-lane.gif' },
  { chave: 'banana', nome: 'banana', artigo: 'uma', emoji: '🍌', gif: 'https://i.pinimg.com/originals/5e/b9/2d/5eb92d8c7a9eb35207bc8b27cfcbeea8.gif' },
  { chave: 'laranja', nome: 'laranja', artigo: 'uma', emoji: '🍊', gif: 'https://storage0.gifvibe.com/p4lCgx9kn3Pn5T4jIa.gif' },
  { chave: 'abacaxi', nome: 'abacaxi', artigo: 'um', emoji: '🍍', gif: 'https://media1.tenor.com/m/G8l_zMNJVskAAAAC/munching-on-pineapple-sweet-ice-cream-cake.gif' },
  { chave: 'manga', nome: 'manga', artigo: 'uma', emoji: '🥭', gif: 'https://media3.giphy.com/media/v1.Y2lkPWVjZjA1ZTQ3OHcxeWw3aHNsbDh5b3ZhbmlvZjNnajVrcXhtM3A2OTFhYWxpbW5vdCZlcD12MV9naWZzX3JlbGF0ZWQmY3Q9Zw/OVzPLbG0Yp8pEyCZJZ/giphy.gif' },
  { chave: 'cereja', nome: 'cereja', artigo: 'uma', emoji: '🍒', gif: 'https://up.gc-img.net/post_img_web/2023/10/46edd2f7cf9198c47cd00b6f2c449234_10489.gif' },
  { chave: 'pera', nome: 'pera', artigo: 'uma', emoji: '🍐', gif: 'https://media1.tenor.com/m/L7GHmhIEEgUAAAAC/cody-rawling-pear.gif' },
];

const FRASES_COMER = [
  (f) => `${f.emoji} A Sants pegou ${f.artigo} ${f.nome} e foi comendo feliz da vida, bochecha cheia e lanterninha balançando! 👻`,
  (f) => `${f.emoji} Nhac! A Sants mordeu ${f.artigo} ${f.nome} e fez aquela carinha de quem achou o tesouro. 😋`,
  (f) => `${f.emoji} A Sants comeu ${f.artigo} ${f.nome} inteirinha, sem deixar nem um pedacinho pro Haru. 👻`,
  (f) => `${f.emoji} ${f.nome[0].toUpperCase() + f.nome.slice(1)} na mão, a Sants foi mastigando toda contente, igual criança com lanche. 🥰`,
  (f) => `${f.emoji} A Sants devorou ${f.artigo} ${f.nome} em três mordidas e ainda lambeu os dedinhos. 😋👻`,
  (f) => `${f.emoji} Olhinho fechado de felicidade: a Sants tá comendo ${f.artigo} ${f.nome} bem devagarinho pra durar. 🥺`,
];

const FRASES_OFERECER = [
  (f, alvo) => `${f.emoji} A Sants pegou ${f.artigo} ${f.nome} e ofereceu pra @${alvo}: "quer um pedaço? Tá docinha!" 👻`,
  (f, alvo) => `${f.emoji} A Sants estendeu ${f.artigo} ${f.nome} pra @${alvo} com a lanterninha brilhando: "come comigo?" 🥰`,
  (f, alvo) => `${f.emoji} A Sants partiu ${f.artigo} ${f.nome} no meio e deu a metade maior pra @${alvo}. Generosa ela! 👻`,
  (f, alvo) => `${f.emoji} "Abre a boquinha, @${alvo}!" A Sants ofereceu ${f.artigo} ${f.nome} fazendo aviãozinho. 😋`,
  (f, alvo) => `${f.emoji} A Sants guardou ${f.artigo} ${f.nome} mais bonita da fruteira e entregou pra @${alvo}. 🥺👻`,
];

/** Sorteia fruta + frase sem repetir a fruta nem a frase anterior. */
export function sortearComerFruta({ ultimaFruta = null, ultimaFrase = null, alvo = null, random = Math.random } = {}) {
  const frutas = FRUTAS_COMER.filter((f) => f.chave !== ultimaFruta);
  const fruta = frutas[Math.floor(random() * frutas.length)] || FRUTAS_COMER[0];
  const pool = alvo ? FRASES_OFERECER : FRASES_COMER;
  const opcoes = pool.filter((_, i) => i !== ultimaFrase);
  const frase = opcoes[Math.floor(random() * opcoes.length)] || pool[0];
  return {
    fruta,
    indiceFrase: pool.indexOf(frase),
    texto: alvo ? frase(fruta, alvo) : frase(fruta),
  };
}
