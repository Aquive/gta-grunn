// Compacte index van fotogevels (public/photo-facades/index.json): encoderen in het script, decoderen in de browser (puur).

export const INDEX_VERSION = 1;
const r2 = (v) => Math.round(v * 100) / 100 + 0;

/**
 * @param {{size, atlases: string[], facades: [{id, seg, a, b, normal, y0, top, fade, mode, atlas, x, y, w, h, q, sources: string[]}], images: Map<string, {creator, t}>}} d
 */
export function encodeIndex({ size, atlases, facades, images }) {
  const creators = [...new Set([...images.values()].map((i) => i.creator ?? 'onbekend'))].sort();
  const imgIds = [...new Set(facades.flatMap((f) => f.sources))].sort();
  const imgPos = new Map(imgIds.map((id, i) => [id, i]));
  return {
    v: INDEX_VERSION, size, atlases, creators,
    license: 'CC BY-SA 4.0', attribution: 'Mapillary', modified: 'geprojecteerd, gerectificeerd, gefuseerd en kleurgecorrigeerd',
    images: imgIds.map((id) => { const im = images.get(id) ?? {}; return [id, creators.indexOf(im.creator ?? 'onbekend'), im.t ? new Date(im.t).toISOString().slice(0, 10) : null]; }),
    f: [...facades].sort((p, q) => String(p.id).localeCompare(String(q.id)) || p.seg - q.seg).map((f) => [
      f.id, f.seg, r2(f.a[0]), r2(f.a[1]), r2(f.b[0]), r2(f.b[1]), r2(f.normal[0]), r2(f.normal[1]), r2(f.y0), r2(f.top), r2(f.fade ?? 0),
      f.atlas, f.x, f.y, f.w, f.h, r2(f.q), f.sources.map((s) => imgPos.get(s)),
    ]),
  };
}

/**
 * Index -> {size, atlases, creators, images, facades: [{id, seg, a, b, normal, y0, top, fade, atlas, uv: [u0, v0, u1, v1], q, sources}]}.
 * uv in textuurconventie (v = 0 onderaan, flipY): u0/v0 = linksonder (punt a, y0), u1/v1 = rechtsboven (punt b, top).
 * Gooit Error bij onbekende versie of kapotte rijen.
 */
export function decodeIndex(o) {
  if (!o || o.v !== INDEX_VERSION || !Array.isArray(o.f) || !Array.isArray(o.atlases)) throw new Error('photo-facades: onbekende indexversie');
  const S = o.size;
  const facades = o.f.map((r) => {
    if (r.length < 18) throw new Error('photo-facades: kapotte rij');
    const [id, seg, ax, az, bx, bz, nx, nz, y0, top, fade, atlas, x, y, w, h, q, src] = r;
    return {
      id, seg, a: [ax, az], b: [bx, bz], normal: [nx, nz], y0, top, fade, atlas,
      uv: [x / S, 1 - (y + h) / S, (x + w) / S, 1 - y / S], q, sources: src.map((i) => o.images[i]?.[0]).filter(Boolean),
    };
  });
  return { size: S, atlases: o.atlases, creators: o.creators ?? [], images: o.images ?? [], facades, license: o.license };
}
