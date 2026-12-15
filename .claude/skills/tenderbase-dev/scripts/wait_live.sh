#!/usr/bin/env bash
# Чекає, доки GitHub Pages віддасть поточну версію ПК (до ~5 хв).
cd "$(git rev-parse --show-toplevel)"
V=$(grep -oP "pc/v\K[0-9]+(?=/app\.js)" pc.html)
for i in $(seq 1 20); do
  curl -s "https://elitemedica-analityka.github.io/pc.html?nc=$RANDOM" | grep -q "pc/v$V/" && { echo "LIVE: v$V"; exit 0; }
  sleep 15
done
echo "Ще не оновилось (v$V). GitHub Pages інколи бариться — перевір пізніше."; exit 1
