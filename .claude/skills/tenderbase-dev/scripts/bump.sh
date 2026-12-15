#!/usr/bin/env bash
# Новий випуск: pc/vN → pc/vN+1 і оновлення pc.html.
# --core: ще й core.js?v= у pc.html, VERSION у core.js і sw.js (коли змінювались core.js, ui.js, styles.css, index.html).
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
N=$(ls -d pc/v[0-9]* | sed 's#pc/v##' | sort -n | tail -1); M=$((N+1))
git mv "pc/v$N" "pc/v$M"
sed -i "s#pc/v$N/#pc/v$M/#g" pc.html
echo "ПК: v$N → v$M"
if [ "${1:-}" = "--core" ]; then
  C=$(grep -oP "core\.js\?v=\K[0-9]+" pc.html); C2=$((C+1))
  sed -i "s#core\.js?v=$C#core.js?v=$C2#" pc.html
  sed -i "s#var VERSION = 'v$C';#var VERSION = 'v$C2';#" core.js
  W=$(grep -oP "medtender-v\K[0-9]+" sw.js); W2=$((W+1))
  sed -i "s#medtender-v$W#medtender-v$W2#" sw.js
  echo "core.js: v$C → v$C2 · sw.js: medtender-v$W → medtender-v$W2"
  grep -q "VERSION = 'v$C2'" core.js || echo "УВАГА: VERSION у core.js не збігся з ?v= у pc.html — перевір вручну"
fi
grep -n "pc/v$M/\|core.js?v=" pc.html
