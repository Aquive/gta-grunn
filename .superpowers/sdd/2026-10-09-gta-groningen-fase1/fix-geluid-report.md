# fix-geluid
- Regen: `lib/geluidCover.js` (`shelteredAt`, `rainMuffle`), `rainExtras.sheltered()` hergebruikt `topAt` van het dekkingsveld (abri, kramen, Forum, brugdekken). Dak ×0,3 + lowpass 700 Hz; dichte auto ×0,5 + 1800 Hz.
  Test: `?weer=regen&debug=1&x=-673&z=166&h=1.9` (abri) → `__geluid.debug()` rain≈0.033, rainCutoff 700 (open ≈0.055).
- Rolgeluid fiets/longboard: `rollTone` (ruis→bandpass→lowpass, Effecten), klinkers ruwer dan asfalt, gras dof, stil in de lucht. Alleen unit-tests, niet beluisterd.
- Hout-voetstappen: niet gedaan (geen materiaaldata voor bruggen/steigers); genoteerd in backlog.
- Volledige suite: zie samenvatting.
