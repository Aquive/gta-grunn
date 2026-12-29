// Winkelplint: de begane grond als winkelpui in straten met winkels (BAG-gebruik winkel/horeca, of een winkelstraat
// volgens de OSM-winkels): historische houten pui (G02) onder oude gevels, moderne glaspui (G03) onder nieuwere,
// horecapui (G04) bij horeca. Dress: puilijst, naambord en penanten zoals de atlascel.
// Naar Volta's stijlbestanden (MIT, Copyright (c) 2026 jcllobet).
import { pui } from '../stijlDress.js';
import { hash01 } from '../facadeClass.js';

export const meta = { id: 'grn_winkelplint', name: 'Winkelplint', years: [1850, 2026] };

/** Krijgt dit perceel een winkelpui? Eigen gebruik winkel/horeca, of een woon-/onbekend pand in een winkelstraat binnen de ring. */
export function applies(p) {
  if (!(p.W >= 3.4)) return false;
  if (p.use === 'winkel' || p.use === 'horeca') return true;
  if (p.use === 'kantoor') return false;
  return p.shopStreet && p.ring && p.H >= 6 && hash01(p.seed, 'plint') < 0.55;
}

export function layout(p, h, L) {
  if (p.use === 'horeca') return { pui: 'horeca' };
  const oud = ['S01', 'S02', 'S03', 'S04', 'S05'].includes(L?.atlas);
  return { pui: oud ? 'etalage' : 'modern' };
}

export function dress(f) { pui(f); }
