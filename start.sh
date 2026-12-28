#!/bin/sh
cd "$(dirname "$0")" || exit 1
mkdir -p .tmp
export TMPDIR="$PWD/.tmp"
# Baixa o yt-dlp mais novo pra temporario, confere que ele roda
# (--version) e so entao troca o binario (mv atomico). Se qualquer
# passo falhar, o binario atual fica intacto — atualizar nunca
# pode deixar a Sants sem yt-dlp nem tocar em sessao/auth/dados.
baixar_ytdlp() {
  if curl --max-time 60 -fL https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_linux -o yt-dlp-bin.tmp \
    && chmod +x yt-dlp-bin.tmp \
    && ./yt-dlp-bin.tmp --version >/dev/null 2>&1; then
    mv yt-dlp-bin.tmp yt-dlp-bin
    return 0
  fi
  rm -f yt-dlp-bin.tmp
  return 1
}
if [ ! -x ./yt-dlp-bin ]; then
  # ./yt-dlp antigo so vira binario se nao for o wrapper que este
  # script gera (wrapper chamando ele mesmo = loop sem baixar nada).
  if [ -x ./yt-dlp ] && ! grep -q 'yt-dlp-bin' ./yt-dlp 2>/dev/null; then
    mv ./yt-dlp ./yt-dlp-bin
  else
    baixar_ytdlp || true
  fi
  touch .yt-dlp-update-check 2>/dev/null || true
elif [ -n "$(find ./yt-dlp-bin -mmin +4320 2>/dev/null)" ] \
  && { [ ! -f .yt-dlp-update-check ] || [ -n "$(find .yt-dlp-update-check -mmin +360 2>/dev/null)" ]; }; then
  # Binario com mais de 3 dias: o YouTube muda e yt-dlp velho e a
  # causa classica de a busca achar a musica mas o download morrer
  # (formato/SABR/403). Tenta atualizar no maximo a cada 6h pra uma
  # falha de rede nao atrasar toda subida; falhou, mantem o atual.
  touch .yt-dlp-update-check 2>/dev/null || true
  echo "[start.sh] yt-dlp com mais de 3 dias — tentando atualizar..."
  if baixar_ytdlp; then
    echo "[start.sh] yt-dlp atualizado: $(./yt-dlp-bin --version 2>/dev/null)"
  else
    echo "[start.sh] Atualizacao do yt-dlp falhou — mantendo o atual."
  fi
fi
cat > yt-dlp <<'WRAPPER'
#!/bin/sh
# Caminho absoluto: o wrapper é chamado de qualquer cwd e
# ./cookies.txt relativo sumia (ou pegava o de outra pasta).
DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
set -- --js-runtimes node "$@"
if [ -n "$YTDLP_POT_PROVIDER_URL" ]; then
  set -- --extractor-args "youtubepot-bgutilhttp:base_url=$YTDLP_POT_PROVIDER_URL" "$@"
fi
if [ -f "$DIR/cookies.txt" ]; then
  exec "$DIR/yt-dlp-bin" --cookies "$DIR/cookies.txt" "$@"
else
  exec "$DIR/yt-dlp-bin" "$@"
fi
WRAPPER
chmod +x yt-dlp
export PATH=".:/usr/local/bin:/usr/bin:/bin"
# Reinicia sozinha se o processo cair (crash, #atualizar ou #reiniciar).
# Antes era só "exec node index.js": qualquer saída do processo desligava
# a Sants e ela ficava off até ligar na mão no painel. Com o loop, ela
# volta sozinha em 5s — e o #atualizar/#reiniciar passam a funcionar
# sem precisar ligar na mão depois.
# Freio de crash loop + rollback do #atualizar:
# - Saida limpa (codigo 0: #atualizar/#reiniciar) ou rodada longa (>=5 min)
#   zera o contador.
# - 5 crashes seguidos com rodada curta (<5 min) em ate 30 min:
#   * se ha .atualizacao-pendente.json com commit anterior, volta pra ele
#     (git reset --hard) e deixa aviso pro dono no PV quando reconectar;
#   * senao, freio: espera 10 min antes de tentar de novo (nunca morre
#     pra sempre) e deixa o aviso tambem.
FALHAS_SEGUIDAS=0
JANELA_INICIO=0
while true; do
  INICIO=$(date +%s)
  node index.js
  CODIGO=$?
  FIM=$(date +%s)
  DURACAO=$((FIM - INICIO))
  if [ "$CODIGO" -eq 0 ] || { [ "$DURACAO" -ge 300 ] && [ "$CODIGO" -ne 42 ]; }; then
    FALHAS_SEGUIDAS=0
    echo "[start.sh] Sants saiu (codigo $CODIGO, rodada de ${DURACAO}s) — reiniciando em 5s..."
    sleep 5
    continue
  fi
  if [ $((FIM - JANELA_INICIO)) -gt 1800 ]; then
    FALHAS_SEGUIDAS=0
    JANELA_INICIO=$FIM
  fi
  FALHAS_SEGUIDAS=$((FALHAS_SEGUIDAS + 1))
  echo "[start.sh] Crash rapido (codigo $CODIGO, rodada de ${DURACAO}s) — $FALHAS_SEGUIDAS/5 seguidos."
  if [ "$FALHAS_SEGUIDAS" -ge 5 ]; then
    FALHAS_SEGUIDAS=0
    JANELA_INICIO=0
    ANTERIOR=""
    if [ -f .atualizacao-pendente.json ]; then
      ANTERIOR=$(sed -n 's/.*"anterior"[[:space:]]*:[[:space:]]*"\([0-9a-fA-F]\{7,40\}\)".*/\1/p' .atualizacao-pendente.json | head -n 1)
    fi
    if [ -n "$ANTERIOR" ] && git rev-parse --verify "$ANTERIOR^{commit}" >/dev/null 2>&1; then
      echo "[start.sh] Versao nova crashando em loop — rollback pro commit $ANTERIOR"
      if git reset --hard "$ANTERIOR"; then
        rm -f .atualizacao-pendente.json
        printf '%s\n' "⚠️ Mestre, a versao nova crashou em loop ao subir e eu voltei sozinha pra versao anterior (rollback). Quando corrigirem, e so dar #atualizar de novo. 👻" > .aviso-dono.txt
        sleep 5
        continue
      fi
      echo "[start.sh] Rollback falhou — caindo pro freio."
    fi
    echo "[start.sh] Freio de crash loop: esperando 10 min antes de tentar de novo."
    printf '%s\n' "⚠️ Mestre, eu cai 5 vezes seguidas rapidinho e entrei no freio de seguranca (espera longa entre tentativas). Se voce esta vendo isso, ja voltei. 👻" > .aviso-dono.txt
    sleep 600
    continue
  fi
  sleep 5
done
