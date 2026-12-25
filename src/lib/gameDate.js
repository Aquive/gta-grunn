// Speldatum bij het laden (puur): één keer bepaald in src/worldLoader.js en daarna door main.js hergebruikt
// (busvloot, EnvironmentSystem-startdagtype, spawn, dagcyclus). Vroeger rekende main.js dit twee keer uit.
import { loadResume, resumeDate, wantsResume } from './devResume.js';
import { parseDateParam } from './sun.js';
import { dayTypeOf } from './dayType.js';

/**
 * `?date=` of (dev, herladen) de datum van de vorige sessie, anders null (= vandaag).
 * → { resume (bewaarde dev-stand of null), gameDate ('YYYY-MM-DD' of null), dayType ('wk'|'sa'|'su') }
 */
export function gameDateAtLoad(q, { dev = false, storage = null, now } = {}) {
  const resume = dev && wantsResume(q) && storage ? loadResume(storage, now) : null;
  const gameDate = resumeDate(q, resume);
  return { resume, gameDate, dayType: dayTypeOf(parseDateParam(gameDate ? `?date=${gameDate}` : '')) };
}
