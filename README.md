<div align="center">

<img src="IMG-20261207-WA0115.jpg" width="420" alt="Sants Bot">

# 👻 Sants Bot 🏮

### A fantasminha mais completa do WhatsApp

**IA com personalidade própria · voz · RPG · Gold · relacionamento · proteções de grupo · downloads · figurinhas**

</div>

---

## ✨ Destaques

- 🤖 **IA da Sants** — Gemini, Groq ou Claude opcional, mantendo a personalidade; usa fallback entre provedores configurados
- 🎙️ **Voz** — responde em áudio quando você manda áudio
- 🛡️ **Proteções de grupo** — anti-link, anti-spam, anti-palavrão, anti-roubo, anti-edição e muito mais
- 📝 **Anti-edição** — admins podem ativar `#antiedit on/off` para registrar no grupo o antes/depois de edições; o texto original depende do cache em memória (não cobre mensagens anteriores à ativação nem sobrevive a reinício)
- 🏮 **Reação a status** — dono ou subdona podem ativar `#reagirstatus on/off`; desligado por padrão
- ⚔️ **RPG temático** — classes, batalhas, missões, loja, equipamentos e ranks globais
- 🌟 **Sistema Gold** — cofre, loja dourada, bomba atômica, bunker, ranks e eventos
- 💕 **Relacionamento** — namoro, casamento, presentes com GIF, pontos de casal e rank de duplas global
- 🎵 **Música e downloads** — play, fila, TikTok, Instagram, YouTube e mais
- 🎨 **Figurinhas** — criar, editar, figurinhas por tema e figurinha automática na conversa
- 👑 **Dono e subdona** — reconhecidos pelo número, imunes a tudo
- 🏠 **Aluguel manual por dias** para grupos

## 🔑 Ativação

A Sants só funciona com a **Key de ativação** no arquivo `.env`:

```env
SANTS_KEY=sua-key
```

### Provedor de IA opcional

As chaves de IA ficam somente no `.env` da hospedagem e nunca devem ser enviadas ao GitHub. Claude é opcional e responde texto; para transcrição, mantenha Gemini ou Groq configurado. A voz da Sants e a análise de imagens usam Gemini.

```env
ANTHROPIC_API_KEY=sua-chave-anthropic
ANTHROPIC_MODEL=claude-haiku-5-5
IA_PROVEDOR=claude
```

`IA_PROVEDOR` define qual provedor tentar primeiro. Se ele falhar, a Sants tenta os outros provedores cujas chaves estiverem configuradas. Sem `IA_PROVEDOR`, segue a ordem padrão do código.

## 📲 Comprar

WhatsApp: **+55 24 98877-1021**

---

<div align="center">

👻 *Sants Bot — a lanterninha que ilumina seu grupo* 🏮

</div>
