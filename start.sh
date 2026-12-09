#!/bin/sh
mkdir -p .tmp
export TMPDIR="$PWD/.tmp"
if [ ! -x ./yt-dlp-bin ]; then
  if [ -x ./yt-dlp ]; then
    mv ./yt-dlp ./yt-dlp-bin
  else
    curl -L https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_linux -o yt-dlp-bin
    chmod +x yt-dlp-bin
  fi
fi
cat > yt-dlp <<'WRAPPER'
#!/bin/sh
if [ -f ./cookies.txt ]; then
  exec ./yt-dlp-bin --js-runtimes node --cookies ./cookies.txt "$@"
else
  exec ./yt-dlp-bin --js-runtimes node "$@"
fi
WRAPPER
chmod +x yt-dlp
export PATH=".:/usr/local/bin:/usr/bin:/bin"
exec node index.js
