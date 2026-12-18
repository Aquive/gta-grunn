// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/deliveries.ts, aangepast voor GTA Grunn
// Bezorgronde (pure): een rij bestellingen die je op volgorde aflevert; optionele sturing (assist) volgt de omweg-punten (`via`).
// Aanpassingen t.o.v. het origineel: geen marketSpot (Leuvense marktcoördinaten) maar stops uit Groningse winkels
// (`roundFromShops`), Nederlandse statusteksten, geen vaste lijst van 4 (aantal = stops.length).
const range = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);

/** Eén stop: doel (naam, x, z) en omweg-punten (via) om geparkeerde auto's en laadplekken te mijden. */
export function leg(name, x, z, via = []) {
  return { target: { name, x, z }, via: via.map(([vx, vz]) => ({ x: vx, z: vz })) };
}

/**
 * Bouw een ronde uit winkelstops {x,z,name?} rond `from`: de `count` dichtstbijzijnde, steeds de dichtstbijzijnde van
 * het vorige punt (kortste ronde, geen kruisende lijnen).
 */
export function roundFromShops(shops, from, count = 4) {
  const left = shops.map((s, i) => ({ ...s, name: s.name ?? `Bezorgadres ${i + 1}` }));
  const out = [];
  let at = from;
  while (out.length < count && left.length) {
    let bi = 0;
    for (let i = 1; i < left.length; i++) if (range(left[i], at) < range(left[bi], at)) bi = i;
    const s = left.splice(bi, 1)[0];
    out.push(leg(s.name, s.x, s.z));
    at = s;
  }
  return out;
}

export class DeliveryRound {
  index = 0;
  waypoint = 0;
  // Automatisch stoppen bij een klant is geen pauze. Een handmatige overname houdt de huidige bestelling en de volgende
  // bocht vast tot de aflevering of hervatting.
  #mode = 'ready'; // 'ready' | 'assisted' | 'paused'
  #stuck = 0;
  constructor(stops) { this.stops = stops; }
  get assist() { return this.#mode === 'assisted'; }
  set assist(enabled) { this.#mode = enabled ? 'assisted' : 'paused'; this.#stuck = 0; }
  get stop() { return this.stops[this.index]; }
  get bags() { return Math.max(0, this.stops.length - 1 - this.index); }
  get finished() { return this.index >= this.stops.length; }
  get pin() { return this.stop?.target; }
  get pausedDestination() {
    if (this.#mode === 'paused' && !this.finished) return (this.bags ? 'Volgende · ' : 'Fiets terugbrengen · ') + this.pin.name;
  }
  get status() {
    const n = this.stops.length;
    if (this.#mode === 'paused' && !this.finished) {
      const remaining = this.bags ? (this.bags === 1 ? '1 tas over' : this.bags + ' tassen over') : 'Alles bezorgd';
      return 'Hulp gepauzeerd · ' + remaining;
    }
    return this.finished ? `Alle ${n} bestellingen bezorgd!` : this.bags === 0 ? `${n} / ${n} · Breng de fiets terug` : 'Bezorgronde · ' + this.index + ` / ${n} bezorgd`;
  }
  near(p) { return !this.finished && range(p, this.pin) < 3.35; }
  handOver(p) {
    if (!this.near(p)) return false;
    this.index++;
    this.waypoint = this.#stuck = 0;
    this.#mode = 'ready';
    return true;
  }
  // Stelt alleen stuur- en trapinvoer voor. De fiets volgt dezelfde regels voor ruimte, optrekken, helling en remmen als
  // bij handmatig fietsen.
  guide(p, input, elapsed, heading) {
    if (this.finished) return;
    const { via, target } = this.stop;
    while (via[this.waypoint] && range(p, via[this.waypoint]) < 3.12) this.waypoint++;
    if (!this.assist) return;
    if (input.forward || input.strafe || Math.abs(input.yaw - heading) > 0.001) { this.assist = false; return; }
    const dist = range(p, target);
    if (dist < 2.08) {
      input.forward = -1;
      if (p.velocity < 0.03) this.#mode = 'ready';
      return;
    }
    const point = via[this.waypoint] ?? target;
    input.yaw = Math.atan2(p.x - point.x, p.z - point.z);
    const delta = input.yaw - heading;
    const angle = Math.abs(Math.atan2(Math.sin(delta), Math.cos(delta)));
    const speed = Math.min(5.58, 1.18 + dist * 0.46, 5.6 - Math.min(4.5, angle * 3.1));
    input.forward = p.velocity > speed + 0.38 ? -0.55 : Math.min(1, (speed + 0.885) / 6.7);
    this.#stuck = p.velocity < 0.07 ? this.#stuck + elapsed : 0;
    if (this.#stuck > 0.82) this.assist = false;
  }
}
