#!/bin/bash
# Nieuwe agent-worktree: .superpowers/new-wt.sh <naam>  → ../gta-grun-wt-<naam> op wt/<naam> vanaf fase1
set -e
N=$1; R=$(cd "$(dirname "$0")/.." && pwd); W="$R/../gta-grun-wt-$N"
git -C "$R" worktree add -q "$W" -b "wt/$N" fase1
ln -s "$R/node_modules" "$W/node_modules"; ln -s "$R/.cache" "$W/.cache"
echo "$W"
