// Betreedbare panden samen (Forum van binnen, Martinitoren-omloop): main.js praat met één object. Elk deel heeft de
// vorm van createForumBinnen (lib/forumBinnen.js): floorY/footY (null = niet van mij), inside/onRoof/onGallery,
// clampCamera, en een E-actie (`action` of `liftAction`) → { label, to: {x, z, y, heading?}, up, flash?, climb? }.

/** Combineer delen (null/undefined worden overgeslagen). Het eerste deel dat iets teruggeeft wint. */
export function combineWalkables(parts) {
  const list = parts.filter(Boolean);
  const first = (fn) => { for (const p of list) { const r = fn(p); if (r !== null && r !== undefined) return r; } return null; };
  return {
    parts: list,
    get empty() { return list.length === 0; },
    floorY: (x, z, y) => first((p) => p.floorY?.(x, z, y)),
    /** Voethoogte met vallen: alleen het deel waar je bent rekent (en houdt zijn valsnelheid). */
    footY: (x, z, prevY, dt) => first((p) => p.footY?.(x, z, prevY, dt)),
    action: (x, z, y) => first((p) => (p.action ?? p.liftAction)?.(x, z, y)),
    /** Vrij rondlopen zonder vastzit-melding (binnen het Forum, op een dak of omloop). */
    ok: (x, z, y) => list.some((p) => p.inside?.(x, z) || p.onRoof?.(x, z, y) || p.onGallery?.(x, z, y)),
    clampCamera: (cam, x, z, y) => list.some((p) => p.clampCamera?.(cam, x, z, y)),
  };
}
