#!/bin/bash
# Agentwerk landen in één stap: .superpowers/land.sh <naam> "<omschrijving>"
# guard (geen symlinks) → merge → build-city alleen als bouwscripts/data veranderden → vitest → smoke → opruimen.
set -u
N=$1; MSG=$2; R=$(cd "$(dirname "$0")/.." && pwd); cd "$R"; t0=$(date +%s)
CHG=$(git diff --name-only fase1...wt/$N)
if echo "$CHG" | grep -qxE 'node_modules|\.cache'; then echo "STOP: wt/$N bevat node_modules/.cache"; exit 1; fi
.superpowers/merge-wt.sh "$N" "$MSG" | tail -3 || exit 1
[ "$(git log -1 --format=%s)" = "merge: $MSG (wt/$N)" ] || { echo "STOP: merge niet gelukt"; exit 1; }
if echo "$CHG" | grep -qE '^(scripts/|src/lib/|data/)'; then
  node scripts/build-city.mjs | tail -1
  node scripts/build-winkelbinnen.mjs | tail -1   # BAG-ids kunnen gewijzigd zijn → winkelinterieurs opnieuw koppelen
  git status --short public/winkelbinnen.json | grep . && echo "LET OP: public/winkelbinnen.json gewijzigd (niet gecommit)"
  git status --short public/ | grep -v changelog && echo "LET OP: gebakken output gewijzigd (niet gecommit)"
fi
.superpowers/browserlock.sh npx vitest run --maxWorkers=3 --testTimeout=120000 2>&1 | grep -E "Test Files|Tests |FAIL" || true
if echo "$CHG" | grep -qE '^(src/|index.html|public/)'; then
  P=5199; (npx vite --port $P --strictPort >/dev/null 2>&1 &); for i in $(seq 1 30); do curl -s localhost:$P >/dev/null && break; sleep 0.5; done
  node .superpowers/smoke.mjs http://localhost:$P/ "" "?time=night" 2>&1 | tail -2
  pkill -f "vite --port $P"
fi
git checkout -- public/changelog.json 2>/dev/null
git worktree remove --force "../gta-grun-wt-$N" 2>/dev/null; git branch -qD "wt/$N" 2>/dev/null
echo "geland in $(( $(date +%s) - t0 )) s"
