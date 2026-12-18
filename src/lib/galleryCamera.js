// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/galleryCamera.ts, aangepast voor GTA Grunn
// Zachte oogthoogte op trappen en hellingen (Forum, Martinitoren): verandering van de verticale snelheid van de vloer
// wordt gedempt, los van de loophoogte van de speler. Geeft de offset (m) die bij de camera hoort.
export function galleryCamera() {
  let previous;
  let eye = 0, speed = 0;
  return (level, dt) => {
    if (level === undefined || previous === undefined || Math.abs(level - previous) > 0.22 || dt <= 0 || dt > 0.1) {
      previous = level;
      eye = level ?? 0;
      speed = 0;
      return 0;
    }
    // Exacte kritisch gedempte respons op een lineair bewegende vloer; met de helling erbij blijft een
    // overgeslagen frame op hetzelfde traject.
    const rate = 28;
    const velocity = (level - previous) / dt;
    const offset = eye - previous + (2 * velocity) / rate;
    const slope = speed - velocity + rate * offset;
    const decay = Math.exp(-rate * dt);
    eye = level - (2 * velocity) / rate + (offset + dt * slope) * decay;
    speed = velocity + (speed - velocity - dt * rate * slope) * decay;
    previous = level;
    return eye - level;
  };
}
