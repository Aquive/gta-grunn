#!/bin/bash
# Commit gebakken city*.json, maar houd 'buildings' in city.json op HEAD (WIP van andere sessie blijft ongecommit).
set -e; cd /Users/akif/boxes/other-projects/gta-grun; S=$(dirname "$0")
cp public/city.json $S/city.wip.json
node -e '
const fs=require("fs"),cp=require("child_process");
const a=JSON.parse(cp.execSync("git show HEAD:public/city.json",{maxBuffer:1e9}));const b=JSON.parse(fs.readFileSync("public/city.json"));
for(const k of Object.keys(b)) if(k!=="buildings") a[k]=b[k];
fs.writeFileSync("public/city.json",JSON.stringify(a));'
git add public/city.json public/city-w*.json
git commit -qm "fix: gebakken stad na $1

Claude-Session: ${CLAUDE_SESSION_URL:-}" || true
cp $S/city.wip.json public/city.json
git log --oneline -1
