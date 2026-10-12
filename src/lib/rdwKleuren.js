// Autopalet uit de RDW-kleurverdeling: elke RDW-kleur krijgt een of meer nette tinten (geen pure kleuren) met
// onderlinge verhouding; het totaal per RDW-kleur komt uit rdwKleurData.js (landelijk aandeel personenauto's).
import { RDW_KLEUR_AANDEEL } from './rdwKleurData.js';

/** RDW-kleur -> [[aandeel binnen de kleur, hex, naam], ...]; aandelen per kleur tellen op tot 1. */
export const RDW_TINTEN = {
  GRIJS: [[0.33, '#b7bbbf', 'zilver'], [0.37, '#7f8489', 'grijs'], [0.30, '#474b50', 'antraciet']],
  ZWART: [[1, '#16171a', 'zwart']],
  WIT: [[1, '#e8eae8', 'wit']],
  BLAUW: [[0.57, '#1f3556', 'donkerblauw'], [0.43, '#3d6198', 'blauw']],
  ROOD: [[0.75, '#a3241d', 'rood'], [0.25, '#5c1b20', 'bordeaux']],
  GROEN: [[1, '#3d4f3b', 'groen']],
  BRUIN: [[1, '#5a4330', 'bruin']],
  GEEL: [[1, '#d39a1c', 'geel']],
  ORANJE: [[1, '#c0621f', 'oranje']],
  BEIGE: [[1, '#8a7b66', 'beige']],
  PAARS: [[1, '#4b3560', 'paars']],
};

/** Gewogen palet [kans, hex, naam], som = 1 (opnieuw genormeerd). */
export function buildPalette(aandeel = RDW_KLEUR_AANDEEL, tinten = RDW_TINTEN) {
  const rows = [];
  for (const [kleur, list] of Object.entries(tinten)) for (const [w, hex, name] of list) rows.push([(aandeel[kleur] ?? 0) * w, hex, name]);
  const total = rows.reduce((s, r) => s + r[0], 0);
  return rows.filter((r) => r[0] > 0).map(([p, hex, name]) => [p / total, hex, name]);
}
