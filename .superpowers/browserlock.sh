#!/bin/bash
# Eén zware taak tegelijk over alle agents (headless browser, volledige vitest-suite, build, magick), op volgorde
# van aankomst (ticket), op lage prioriteit en met 30 s rust erna zodat de machine bruikbaar blijft.
# Gebruik: .superpowers/browserlock.sh node script.mjs ...   |   .superpowers/browserlock.sh npx vitest run ...
L=/private/tmp/gta-grun-browser.lock; Q=/private/tmp/gta-grun-browser.queue; REST=${LOCK_REST:-30}
mkdir -p "$Q"; T="$Q/$(date +%s%N 2>/dev/null || date +%s)$RANDOM.$$"; : > "$T"
cleanup_q() { rm -f "$T"; }
trap cleanup_q EXIT INT TERM
while :; do
  # verweesde tickets en lock opruimen
  for t in "$Q"/*; do [ -e "$t" ] || continue; p=${t##*.}; kill -0 "$p" 2>/dev/null || rm -f "$t"; done
  p=$(cat "$L/pid" 2>/dev/null); if [ -n "$p" ] && ! kill -0 "$p" 2>/dev/null; then rm -rf "$L"; fi
  first=$(ls "$Q" | sort | head -1)
  if [ "$Q/$first" = "$T" ] && mkdir "$L" 2>/dev/null; then break; fi
  sleep 3
done
echo $$ > "$L/pid"; rm -f "$T"
trap 'sleep '"$REST"'; rm -rf "$L"' EXIT INT TERM
nice -n 15 "$@"
