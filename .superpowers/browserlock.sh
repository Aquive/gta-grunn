#!/bin/bash
# Eén headless browser tegelijk over alle agents: wacht op de lock, draai het commando, geef vrij.
# Gebruik: .superpowers/browserlock.sh node script.mjs ...
L=/private/tmp/gta-grun-browser.lock
while ! mkdir "$L" 2>/dev/null; do
  # verweesde lock (proces weg) opruimen
  p=$(cat "$L/pid" 2>/dev/null); if [ -n "$p" ] && ! kill -0 "$p" 2>/dev/null; then rm -rf "$L"; continue; fi
  sleep 2
done
echo $$ > "$L/pid"; trap 'rm -rf "$L"' EXIT INT TERM
"$@"
