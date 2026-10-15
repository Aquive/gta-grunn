// Bronnen voor de interactables-registry (puur): abri-posters en gevels/monumenten. Zie interactables.js voor het itemformaat.
import { ABRI } from '../abri.js';
import { POSTER_W_M, POSTER_H_M } from './abriPosters.js';
import { boardText } from './stopBoard.js';
import { departureText } from './departures.js';
import { t } from '../strings.js';
import { framingForHeight } from './viewMode.js';
import { artInfo, artFraming } from './kunstItems.js';
import { BRIDGE_KIND_NL } from './gemeenteBruggen.js';
import { createFootprintIndex, facadeAnchors } from './facadeAnchors.js';
import { sloganOf } from './campaigns.js';

/** Lokale abri-offset (lx, lz) en richting (0,±1) → wereld, voor een abri op (ax, az) met draaiing `face` (rad, om y). */
export function abriWorld(ax, az, face, lx, lz) {
  const c = Math.cos(face), s = Math.sin(face);
  return { x: ax + lx * c + lz * s, z: az - lx * s + lz * c, nx: s, nz: c }; // normaal = lokaal +z
}

/**
 * Drie items per abri: reclameposter aan de wegkant (+z), poster aan de achterkant (-z) en de dienstregeling in de abri.
 * @param stops [{name, x, z}], placements [{ax, az, face}] (zelfde index), groundY(x, z)
 * @param assetOf optioneel (i, 'front'|'back') → huidige campagne-asset (gedeelde reclame-atlas): naam en slogan op het kaartje
 */
export function abriItems(stops, placements, groundY, getHours = null, dayType = 'wk', assetOf = null) {
  const dayTypeNow = typeof dayType === 'function' ? dayType : () => dayType; // string of getter: het dagtype schuift na middernacht door
  const { vitrine: V, info: I } = ABRI;
  const off = V.d / 2 + 0.003, out = [];
  stops.forEach((s, i) => {
    const pl = placements[i];
    if (!pl) return;
    const name = s.name || t('view.stop');
    const posterInfo = (side) => () => {
      const a = assetOf?.(i, side) ?? null;
      const text = t('view.posterText', { name, w: (POSTER_W_M * 100).toFixed(1).replace('.', ','), h: Math.round(POSTER_H_M * 100) });
      return {
        titel: t('view.posterTitle', { name }),
        omschrijving: a ? [campaignLine(a), text].join('\n\n') : text,
        bouwjaar: null, architect: null, rijksmonument: null, bron: t('view.posterSrc'), licentie: t('view.posterLic'),
      };
    };
    const sides = [
      { tag: 'v', side: 'front', lx: V.x, lz: V.z + off, sign: 1 },
      { tag: 'a', side: 'back', lx: V.x, lz: V.z - off, sign: -1 },
    ];
    for (const sd of sides) {
      const w = abriWorld(pl.ax, pl.az, pl.face, sd.lx, sd.lz);
      out.push({
        id: `abri:${i}:${sd.tag}`, x: w.x, z: w.z, y: groundY(w.x, w.z), nx: w.nx * sd.sign, nz: w.nz * sd.sign,
        label: t('view.posterLabel', { name }), verb: t('view.posterVerb'), kind: 'poster', range: 3.2,
        framing: { dist: 2.2, height: 1.0, lookY: V.y0 + V.h / 2, fov: 50 }, info: posterInfo(sd.side),
      });
    }
    const w = abriWorld(pl.ax, pl.az, pl.face, I.x, I.z + 0.04);
    out.push({
      id: `abri:${i}:i`, x: w.x, z: w.z, y: groundY(w.x, w.z), nx: w.nx, nz: w.nz,
      label: t('view.boardLabel', { name }), verb: t('view.look'), kind: 'dienstregeling', range: 3,
      framing: { dist: 1.6, height: 1.45, lookY: I.y0 + I.h / 2, fov: 50 },
      info: () => ({
        titel: t('view.boardTitle', { name }), omschrijving: s.board?.length ? `${getHours ? `${departureText(s.board, getHours(), { seed: name, dayType: dayTypeNow() })}\n\n` : ''}${boardText(s.board)}\n\n${t('view.boardNote')}` : t('view.boardPlain', { name }),
        bouwjaar: null, architect: null, rijksmonument: null, bron: 'OpenOV GTFS / OpenStreetMap', licentie: 'CC0 / ODbL',
      }),
    });
  });
  return out;
}

/** Campagnenaam en eventueel slogan van een asset, voor het infokaartje. */
function campaignLine(a) {
  const slogan = sloganOf(a);
  return slogan ? t('view.adCampaignSlogan', { name: a.name, slogan }) : t('view.adCampaign', { name: a.name });
}

/** Per surface-type: tekstsleutel, bereik (m) en camera. Billboards: afstand volgt maat en hoogte. */
const AD_KINDS = Object.freeze({
  zuil_poster: { key: 'Zuil', range: 2.8, dist: 2.2, fov: 50 },
  stoepbord_poster: { key: 'Stoepbord', range: 2.4, dist: 1.5, fov: 50 },
  raamposter: { key: 'Raamposter', range: 2.4, dist: 1.5, fov: 50 },
  verkiezing_poster: { key: 'Verkiezing', range: 3.2, dist: 2.4, fov: 50 },
  lantaarn_poster: { key: 'Lantaarn', range: 2.6, dist: 1.8, fov: 50 },
  prikbord_flyer: { key: 'Prikbord', range: 2.6, dist: 1.4, fov: 50 },
  billboard_free: { key: 'Billboard', range: 14, fov: 55 },
  billboard_wall: { key: 'Billboard', range: 12, fov: 55 },
  spandoek_street: { key: 'Spandoek', range: 12, fov: 55 },
  spandoek_wall: { key: 'Spandoek', range: 12, fov: 55 },
  bouwhek_doek: { key: 'Bouwhek', range: 10, fov: 55 },
  flag_mast: { key: 'Vlag', range: 10, dist: 6, fov: 55 },
  flag_wall: { key: 'Vlag', range: 5, dist: 3.2, fov: 50 },
});

/**
 * Reclamevlakken (gedeelde reclame-atlas: zuil, verkiezingsbord, billboard, lantaarnposter; abri via abriItems).
 * Kaartje = huidige campagne (naam, slogan) uit campaigns.json, plus herkomst/licentie van het asset.
 * @param surfaces [{id, type, position: [x,y,z], normal: [nx,ny,nz], width, height}], groundY(x, z), assetOf(id) → asset|null
 */
export function adItems(surfaces, groundY, assetOf = () => null) {
  const out = [];
  for (const s of surfaces) {
    const k = AD_KINDS[s.type];
    if (!k || !s.position || !s.normal) continue;
    const [x, y, z] = s.position, l = Math.hypot(s.normal[0], s.normal[2]);
    if (!(l > 0)) continue;
    const nx = s.normal[0] / l, nz = s.normal[2] / l, gy = groundY(x, z), lookY = y - gy;
    const size = Math.max(s.width ?? 1, s.height ?? 1);
    const dist = k.dist ?? Math.min(24, Math.max(6, size * 1.3 + Math.max(0, lookY - 1.7) * 0.6));
    out.push({
      id: `reclame:${s.id}`, x, z, y: gy, nx, nz, label: t(`view.ad${k.key}Label`), verb: t('view.adVerb'), kind: 'reclame', range: k.range,
      framing: { dist, height: k.dist ? Math.min(1.8, Math.max(1.0, lookY)) : 1.7, lookY, fov: k.fov },
      info: () => {
        const a = assetOf(s.id);
        return {
          titel: a?.name ?? t(`view.ad${k.key}Label`),
          omschrijving: [a && sloganOf(a) ? `"${sloganOf(a)}"` : null, t(`view.ad${k.key}Text`)].filter(Boolean).join('\n\n'),
          bouwjaar: null, architect: null, rijksmonument: null,
          bron: a?.source?.origin ?? t('view.adSrc'), licentie: a?.source?.license ?? t('view.adLic'),
        };
      },
    });
  }
  return out;
}

/**
 * Items langs de gevels van alle panden waar `infoApi.infoForBuilding(b)` iets voor heeft (monument, landmark, Wikidata).
 * @param infoApi {infoForBuilding(b)}, groundY(x, z)
 */
export function facadeItems(buildings, infoApi, groundY, index = createFootprintIndex(buildings)) {
  const out = [];
  for (const b of buildings) {
    if (!(b.footprint?.length >= 4)) continue;
    const info0 = infoApi.infoForBuilding(b);
    if (!info0?.titel) continue;
    const h = b.height ?? 10;
    const framing = framingForHeight(h);
    facadeAnchors(b, index).forEach((a, k) => out.push({
      id: `gevel:${b.id}:${k}`, x: a.x, z: a.z, y: groundY(a.x, a.z), nx: a.nx, nz: a.nz,
      label: info0.titel, verb: t('view.look'), kind: b.monument ? 'monument' : 'gevel', range: 4, framing,
      info: () => infoApi.infoForBuilding(b),
    }));
  }
  return out;
}

/**
 * Straatnaamborden (furniture.js `plateSites`: {name, x, z, rot}): lichte kaart met de straatnaam. Het bord kijkt naar (sin rot, cos rot).
 */
export function plateItems(plates, groundY) {
  return plates.map((p, i) => {
    const nx = Math.sin(p.rot), nz = Math.cos(p.rot), y = groundY(p.x, p.z);
    return {
      id: `bord:${i}`, x: p.x, z: p.z, y, nx, nz, label: t('view.plateLabel', { name: p.name }), verb: t('view.look'), kind: 'straatnaambord', range: 3.2,
      framing: { dist: 1.6, height: 2.1, lookY: 2.2, fov: 50 },
      info: () => ({ titel: t('view.plateTitle', { name: p.name }), omschrijving: t('view.plateText', { name: p.name }), bouwjaar: null, architect: null, rijksmonument: null, bron: t('view.plateSrc'), licentie: t('view.plateLic') }),
    };
  });
}

/**
 * Spandoeken van studentenverenigingen (students.js `layouts`: {society, edge, banners[{s, yTop, w, h, text}]}).
 * Wereldpunt = edge.a + u·s, 0,1 m voor de gevel; y = grondhoogte, hoogtes in framing zijn relatief daaraan.
 */
export function bannerItems(layouts, groundY) {
  const out = [];
  for (const L of layouts) {
    const { society: soc, edge: e } = L;
    (L.banners ?? []).forEach((bn, k) => {
      const x = e.a[0] + e.u[0] * bn.s + e.n[0] * 0.1, z = e.a[1] + e.u[1] * bn.s + e.n[1] * 0.1;
      out.push({
        id: `spandoek:${soc.id}:${k}`, x, z, y: groundY(x, z), nx: e.n[0], nz: e.n[1], label: t('view.bannerLabel', { name: soc.name }), verb: t('view.look'), kind: 'spandoek', range: 4,
        framing: { dist: Math.max(3.2, bn.w * 1.1), height: 1.7, lookY: bn.yTop - bn.h / 2, fov: 55 },
        info: () => ({ titel: t('view.bannerTitle', { name: soc.name }), omschrijving: t('view.bannerText', { text: bn.text, name: soc.name, street: soc.street }), bouwjaar: null, architect: null, rijksmonument: null, bron: t('view.bannerSrc'), licentie: t('view.bannerLic') }),
      });
    });
  }
  return out;
}

/** Kunstwerken (kunst.js `items`): bekijkbaar vanaf de voorkant; naam, kunstenaar en jaar op het infokaartje. */
export function kunstItems(arts, groundY) {
  return arts.map((a, i) => {
    const info = artInfo(a, t);
    return {
      id: `kunst:${i}`, x: a.x, z: a.z, y: groundY(a.x, a.z), nx: Math.sin(a.rot ?? 0), nz: Math.cos(a.rot ?? 0),
      label: info.titel, verb: t('view.look'), kind: 'kunstwerk', range: 4.5, framing: artFraming(a), info: () => info,
    };
  });
}

/**
 * Bruggen met gemeentegegevens (city.bridges met `p`: het primaire stuk van elke gemeentebrug): naam, soort en doorvaarthoogte.
 * Camera staat naast de brug (loodrecht op het dek).
 */
export function bridgeItems(bridges, groundY) {
  return bridges.filter((b) => b.p && b.bt).map((b, i) => {
    const kind = BRIDGE_KIND_NL[b.bt], nx = -Math.sin(b.rot), nz = Math.cos(b.rot);
    const name = b.gn || t('view.bridgeUnnamed'), h = b.dh ? String(b.dh).replace('.', ',') : null;
    const info = {
      titel: t('view.bridgeTitle', { name }),
      omschrijving: [t('view.bridgeText', { kind: kind.charAt(0).toUpperCase() + kind.slice(1) }), h && t('view.bridgeClear', { h })].filter(Boolean).join(' '),
      bouwjaar: null, architect: null, rijksmonument: null, bron: t('view.bridgeSrc'), licentie: t('view.bridgeLic'),
    };
    return {
      id: `brug:${i}`, x: b.x, z: b.z, y: groundY(b.x, b.z), nx, nz, label: t('view.bridgeLabel', { name }), verb: t('view.look'), kind: 'brug', range: Math.max(8, b.length / 2 + 3),
      framing: { dist: Math.max(9, b.length * 0.8), height: 3, lookY: 0.5, fov: 60 }, info: () => info,
    };
  });
}
