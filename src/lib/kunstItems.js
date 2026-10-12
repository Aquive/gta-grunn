// Infokaartje en camerakadrering voor kunstwerken (puur). `tr` = vertaalfunctie t(key, params).
import { artShape, artMaterial } from './kunstwerken.js';

const MAT_NL = { brons: 'brons', steen: 'steen', cortenstaal: 'staal' };

/** Info voor het kaartje: naam (of type) als titel, kunstenaar, jaar, korte tekst (Wikidata-omschrijving of soort + materiaal). */
export function artInfo(a, tr) {
  const typeLabel = tr(artShape(a) === 'peerd' ? 'kunst.peerd' : `kunst.${a.type}`);
  const mat = a.material ? tr('kunst.mat', { m: MAT_NL[artMaterial(a)] }) : '';
  return {
    titel: a.name ?? tr('kunst.unnamed', { type: typeLabel.toLowerCase() }),
    omschrijving: a.desc ? a.desc.charAt(0).toUpperCase() + a.desc.slice(1) + '.' : tr('kunst.text', { type: typeLabel, mat }),
    bouwjaar: a.year ?? null, architect: null, kunstenaar: a.artist ?? null, rijksmonument: null,
    bron: tr('kunst.src'), licentie: tr('kunst.lic'),
  };
}

/** Camera: afstand/hoogte naar de grootte van het beeld. */
export function artFraming(a) {
  switch (artShape(a)) {
    case 'peerd': return { dist: 6.5, height: 1.9, lookY: 1.5, fov: 50 };
    case 'plate': return { dist: 5.5, height: 1.6, lookY: 1.2, fov: 50 };
    case 'installation': return { dist: 6, height: 2.2, lookY: 1.8, fov: 50 };
    case 'bust': return { dist: 3.2, height: 1.7, lookY: 1.5, fov: 50 };
    default: return { dist: 4.5, height: 1.8, lookY: 1.6, fov: 50 };
  }
}
