// Winkelplint: de begane grond als winkelpui bij panden met een zaak (BAG-gebruik winkel/horeca of een OSM-winkel/-horeca
// in de footprint): historische houten pui (G02) onder oude gevels, moderne glaspui (G03) onder nieuwere,
// horecapui (G04) bij horeca. Dress: puilijst, naambord en penanten zoals de atlascel.
// Naar Volta's stijlbestanden (MIT, Copyright (c) 2026 jcllobet).
import { pui } from '../stijlDress.js';

export const meta = { id: 'grn_winkelplint', name: 'Winkelplint', years: [1850, 2026] };

/**
 * Krijgt dit perceel een winkelpui? Alleen als er echt een zaak in zit: BAG-gebruik winkel/horeca of een OSM-winkel of
 * -horecazaak in de footprint (`p.shop`, src/straatref.js). Woonpanden in een winkelstraat houden hun woonbegane grond.
 */
export function applies(p) {
  if (!(p.W >= 3.4)) return false;
  return p.shop === 'winkel' || p.shop === 'horeca';
}

export function layout(p, h, L) {
  if (p.shop === 'horeca') return { pui: 'horeca' };
  const oud = ['S01', 'S02', 'S03', 'S04', 'S05'].includes(L?.atlas);
  return { pui: oud ? 'etalage' : 'modern' };
}

export function dress(f) { pui(f); }
