# kleinwerk
- Vliegtuig: blob-schaduw (+1 draw call, geen schaduwpass), banner kleurt mee met daglicht (warm bij zonsop/-ondergang, blauwgrijs 's nachts), 'de Diepenring' routeplek (EXTRA_PLEKKEN, [-100,-370]).
- Ansichtkaart: touchknop 📷 (rechts:68 boven:76) = I; export render op 2× pixelratio (dyn.apply(1,2)); getest: canvas 844 → kaart 1600 breed.
- Fiets FP: touchknop FP (rechts:68 boven:132) = Q; gamepad R3 = Q.
- Test: http://localhost:5173/?vliegtuig=1&debug=1&x=-100&z=250&h=12 (touch-emulatie); fiets: ?...&vervoer=bike.
