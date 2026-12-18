// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/locationLink.ts, aangepast voor GTA Grunn
// "Deel deze plek": een link naar je huidige plek in het bestaande spawn-formaat ?x=&z=&h= (+ ?time= en ?date=).
// Aangepast: Leuvens ?roam=/light/pitch/camera/torch weggelaten. Zoals in het origineel gaat nooit een andere
// queryparameter, fragment, credential of lokale spelerstoestand mee.

const r1 = (v) => (Math.round(v * 10) / 10).toString();
const r2 = (v) => (Math.round(v * 100) / 100).toString();
function clock(hours) {
  const hh = Math.floor(hours), mm = Math.round((hours - hh) * 60);
  return `${String(hh % 24).padStart(2, '0')}:${String(mm % 60).padStart(2, '0')}`;
}

/** view = {x, z, heading (rad, 0 = noord), hours?, date? ('YYYY-MM-DD')}. */
export function locationLink(base, view) {
  const { x, z, hours, date } = view;
  const heading = view.heading ?? view.h ?? 0; // devState() levert `h`
  const url = new URL('/', new URL(base).origin);
  url.searchParams.set('x', r1(x));
  url.searchParams.set('z', r1(z));
  url.searchParams.set('h', r2(heading));
  if (Number.isFinite(hours)) url.searchParams.set('time', clock(hours));
  if (typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)) url.searchParams.set('date', date);
  return url.href;
}

/** Gelinkte plek uit de URL-parameters; undefined zonder geldige x en z. */
export function linkedView(params) {
  const x = Number(params.get('x')), z = Number(params.get('z'));
  if (!params.has('x') || !params.has('z') || !Number.isFinite(x) || !Number.isFinite(z)) return undefined;
  const h = Number(params.get('h'));
  return { x, z, heading: Number.isFinite(h) ? h : 0 };
}

/** Kopieert de link; valt terug op tonen (veld selecteren) als het klembord geweigerd wordt. */
export async function copyLocation(url, clipboard = globalThis.navigator?.clipboard) {
  try {
    if (!clipboard?.writeText) throw new Error('geen klembord');
    await clipboard.writeText(url);
    return { ok: true, url };
  } catch {
    return { ok: false, url };
  }
}
