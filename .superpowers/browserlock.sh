#!/bin/bash
# Eén zware taak tegelijk over alle agents (headless browser, volledige vitest-suite, build): wacht op de lock,
# draai het commando op lage prioriteit, geef vrij en houd daarna 30 s rust zodat de machine bruikbaar blijft.
# Gebruik: .superpowers/browserlock.sh node script.mjs ...   |   .superpowers/browserlock.sh npx vitest run ...
L=/private/tmp/gta-grun-browser.lock; REST=${LOCK_REST:-30}
while ! mkdir "$L" 2>/dev/null; do
  p=$(cat "$L/pid" 2>/dev/null); if [ -n "$p" ] && ! kill -0 "$p" 2>/dev/null; then rm -rf "$L"; continue; fi
  sleep 3
done
echo $$ > "$L/pid"; trap 'sleep '"$REST"'; rm -rf "$L"' EXIT INT TERM
nice -n 15 "$@"
