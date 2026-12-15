#!/bin/bash
# Merge wt/<naam> naar fase1 met behoud van ongecommitte wijzigingen van andere sessies (3-way per bestand),
# screenshots.mjs-conflicten = beide houden. Gebruik: .superpowers/merge-wt.sh <naam> "<omschrijving>"
set -u
N=$1; MSG=$2; T=$(mktemp -d)
MSGFULL="merge: $MSG (wt/$N)

Claude-Session: https://claude.ai/code/session_01Sfwi6jocc7hzKis4enA2AS"
git checkout -- public/changelog.json 2>/dev/null
OVER=$(comm -12 <(git diff --name-only fase1...wt/$N | sort) <(git diff --name-only | sort))
for f in $OVER; do mkdir -p "$T/$(dirname $f)"; cp "$f" "$T/$f.wip"; git show HEAD:"$f" > "$T/$f.base"; git checkout -- "$f"; done
git merge --no-ff -m "$MSGFULL" wt/$N >/dev/null 2>&1
U=$(git diff --name-only --diff-filter=U)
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
