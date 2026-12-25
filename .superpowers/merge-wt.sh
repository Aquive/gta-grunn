#!/bin/bash
# Merge wt/<naam> naar fase1 met behoud van ongecommitte wijzigingen van andere sessies (3-way per bestand),
# screenshots.mjs-conflicten = beide houden. Gebruik: .superpowers/merge-wt.sh <naam> "<omschrijving>"
set -u
N=$1; MSG=$2; T=$(mktemp -d)
MSGFULL="merge: $MSG (wt/$N)"
git checkout -- public/changelog.json 2>/dev/null
OVER=$(comm -12 <(git diff --name-only fase1...wt/$N | sort) <(git diff --name-only | sort))
for f in $OVER; do mkdir -p "$T/$(dirname $f)"; cp "$f" "$T/$f.wip"; git show HEAD:"$f" > "$T/$f.base"; git checkout -- "$f"; done
git merge --no-ff -m "$MSGFULL" wt/$N >/dev/null 2>&1
U=$(git diff --name-only --diff-filter=U)
# placements.json: per pand (naam) samenvoegen — veel bakagents tegelijk schrijven er elk hun eigen panden in
if echo "$U" | grep -qx "public/models/placements.json"; then
  node .superpowers/merge-placements.mjs && git add public/models/placements.json
  U=$(git diff --name-only --diff-filter=U)
  [ -z "$U" ] && git commit -qm "$MSGFULL"
fi
# docs/panden.md en docs/straatref/*.md: bakagents voegen alleen regels toe → beide kanten houden
MD=$(echo "$U" | grep -E '^docs/(panden\.md|straatref/.*\.md)$')
if [ -n "$MD" ]; then
  python3 .superpowers/merge-union.py $MD && git add $MD
  U=$(git diff --name-only --diff-filter=U)
  [ -z "$U" ] && git commit -qm "$MSGFULL"
fi
if [ -n "$U" ]; then
  if [ "$U" = "scripts/screenshots.mjs" ]; then
    sed -i '' -E "/^(<<<<<<< HEAD|=======|>>>>>>> wt\/$N)\$/d" scripts/screenshots.mjs && node --check scripts/screenshots.mjs && git add scripts/screenshots.mjs && git commit -qm "$MSGFULL"
  else
    echo "CONFLICT in: $(echo $U | tr '\n' ' ') -> merge afgebroken; laat de agent fase1 in wt/$N mergen"
    git merge --abort
    for f in $OVER; do cp "$T/$f.wip" "$f"; done
    exit 1
  fi
fi
for f in $OVER; do cp "$f" "$T/$f.new"; cp "$T/$f.wip" "$T/$f.res"; if git merge-file "$T/$f.res" "$T/$f.base" "$T/$f.new"; then cp "$T/$f.res" "$f"; echo "WIP behouden: $f"; else cp "$T/$f.wip" "$T/$f.KEEP"; echo "WIP-conflict in $f: wip bewaard in $T/$f.KEEP, merged in $T/$f.res"; fi; done
git log --oneline -1
