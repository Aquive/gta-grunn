// Lijnenbord van een halte uit GTFS (public/gtfs.json): per lijn de bestemmingen en ritten/uur, plus de indeling voor het
// naambord op de haltepaal en de tekst voor de dienstregelingkaart (bekijkmodus). Puur, geen three.

const byRef = (a, b) => String(a.ref).localeCompare(String(b.ref), 'nl', { numeric: true });

/**
 * Lijnen die op GTFS-halte `idx` vertrekken. Richtingen die in het kaartgebied hier eindigen tellen alleen mee als de lijn geen ander vertrek heeft; richtingen
 * met dezelfde bestemming worden opgeteld, per lijn blijven de 2 drukste bestemmingen over.
 * @returns {{ref, color, textColor, perHour: number, dests: {dest: string, perHour: number}[]}[]}
 */
export function stopBoard(gtfs, idx) {
  const out = [];
  for (const line of gtfs?.lines ?? []) {
    const dests = new Map(), last = new Map();
    for (const d of line.dirs) {
      const at = d.stops.indexOf(idx);
      if (at < 0) continue;
      const into = at === d.stops.length - 1 ? last : dests; // laatste halte van het kaartgebied: de bus rijdt daarna vaak door
      into.set(d.headsign, (into.get(d.headsign) ?? 0) + (d.perHour ?? 0));
    }
    if (!dests.size) for (const [k, v] of last) dests.set(k, v); // alleen als er geen ander vertrek is
    if (!dests.size) continue;
    const list = [...dests].map(([dest, perHour]) => ({ dest, perHour: Math.round(perHour * 10) / 10 })).sort((a, b) => b.perHour - a.perHour).slice(0, 2);
    out.push({ ref: line.ref, color: line.color ?? '#555555', textColor: line.textColor ?? '#ffffff', perHour: Math.round(list.reduce((s, d) => s + d.perHour, 0) * 10) / 10, dests: list });
  }
  return out.sort(byRef);
}

/**
 * Indeling van het bord: met ≤ `maxRows` lijnen een rij per lijn (nummerblokje + bestemmingen), anders alleen de
 * nummerblokjes (`chips`, max `maxChips`, rest in `more`).
 */
export function boardLayout(board, { maxRows = 4, maxChips = 16 } = {}) {
  const b = board ?? [];
  if (b.length <= maxRows) return { mode: 'rows', rows: b.map((l) => ({ ref: l.ref, color: l.color, textColor: l.textColor, text: l.dests.map((d) => d.dest).join(' / ') })), chips: [], more: 0 };
  const chips = b.slice(0, maxChips).map((l) => ({ ref: l.ref, color: l.color, textColor: l.textColor }));
  return { mode: 'chips', rows: [], chips, more: b.length - chips.length };
}

/** Tekst voor de dienstregelingkaart: een regel per lijn en bestemming met ritten/uur. */
export function boardText(board) {
  if (!board?.length) return '';
  const fmt = (n) => String(n).replace('.', ',');
  const lines = board.map((l) => `Lijn ${l.ref} → ${l.dests.map((d) => `${d.dest} (${fmt(d.perHour)}× per uur)`).join(' / ')}`);
  return `Gemiddeld overdag (7-19 u, doordeweeks):\n${lines.join('\n')}`;
}
