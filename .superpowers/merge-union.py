#!/usr/bin/env python3
"""Lost conflictblokken in tekstbestanden op door beide kanten te houden (eerst ours, dan theirs, zonder dubbele regels).
Voor bestanden waar bakagents alleen regels toevoegen (docs/panden.md, docs/straatref/*.md).
Gebruik: python3 .superpowers/merge-union.py <bestand> [...]"""
import re, sys
for p in sys.argv[1:]:
    s = open(p).read()
    def fix(m):
        a = m.group(1).split('\n') if m.group(1) else []
        b = m.group(2).split('\n') if m.group(2) else []
        return '\n'.join(a + [l for l in b if l not in a or not l.strip()]) + '\n'
    s, n = re.subn(r'^<<<<<<< [^\n]*\n(.*?)\n?^=======\n(.*?)\n?^>>>>>>> [^\n]*\n', fix, s, flags=re.S | re.M)
    open(p, 'w').write(s)
    print(f'{p}: {n} conflictblok(ken) samengevoegd')
