import { describe, expect, it } from 'vitest';
import {
  MIX, DOG_BREEDS, pickPersona, memberLook, groupLayout, offsetToWorld, followStep, wander, nightOf, pushedPose,
  leashEnds, findPersonaId, propColor, HOLD_HAND, PUSH_HAND,
} from '../src/lib/crowd.js';
import { pickLook, partBit, cellGroup, cellPalette, ATLAS, FEMALE_BASE, hexToLinear, figureClip } from '../src/lib/people.js';

/** Alle figuren van N leiders: leider + volgers, met hun look. */
function population(n, night = 0) {
  const figs = [], groups = {};
  for (let id = 0; id < n; id++) {
    const p = pickPersona(id, night);
    groups[p.group] = (groups[p.group] ?? 0) + 1;
    for (let k = 0; k <= p.followers.length; k++) figs.push(memberLook(id, p, k));
  }
  return { figs, groups };
}

describe('persona en mix', () => {
  it('is deterministisch per id', () => {
    expect(pickPersona(42)).toEqual(pickPersona(42));
    expect(memberLook(42, pickPersona(42), 0)).toEqual(memberLook(42, pickPersona(42), 0));
  });

  it('overdag ~10–15 % kinderen, ~20 % ouderen, ~5 % kinderwagen en ~8 % hond', () => {
    const N = 20000, { figs, groups } = population(N);
    const share = (pred) => figs.filter(pred).length / figs.length;
    expect(share((l) => l.age === 'child')).toBeGreaterThan(0.1);
    expect(share((l) => l.age === 'child')).toBeLessThan(0.15);
    expect(share((l) => l.age === 'elder')).toBeGreaterThan(0.17);
    expect(share((l) => l.age === 'elder')).toBeLessThan(0.25);
    expect(groups.stroller / N).toBeCloseTo(MIX.stroller, 1);
    expect(groups.dog / N).toBeCloseTo(MIX.dog, 1);
    expect(groups.rollator).toBeGreaterThan(0);
    expect(groups.couple).toBeGreaterThan(0);
    // ongeveer evenveel vrouwen als mannen
    expect(share((l) => l.female)).toBeGreaterThan(0.42);
    expect(share((l) => l.female)).toBeLessThan(0.6);
  });

  it('\'s nachts veel minder kinderen en kinderwagens, honden en ouderen blijven', () => {
    const day = population(10000, 0), night = population(10000, 1);
    const kids = (pop) => pop.figs.filter((l) => l.age === 'child').length;
    expect(kids(night)).toBeLessThan(kids(day) * 0.25);
    expect(night.groups.stroller ?? 0).toBeLessThan(day.groups.stroller * 0.25);
    expect(night.groups.dog).toBe(day.groups.dog);
    // dezelfde id houdt 's nachts zijn persona tenzij het een gezin/kinderwagen was
    for (let id = 0; id < 500; id++) {
      const d = pickPersona(id, 0), n = pickPersona(id, 1);
      if (!['family', 'stroller'].includes(d.group)) expect(n.group).toBe(d.group);
    }
  });

  it('gezinnen hebben 1–2 kinderen met een volwassen ouder; rollator alleen bij ouderen', () => {
    for (let id = 0; id < 3000; id++) {
      const p = pickPersona(id);
      if (p.group === 'family') {
        expect(p.leader.age).toBe('adult');
        expect(p.followers.length).toBeGreaterThanOrEqual(1);
        expect(p.followers.length).toBeLessThanOrEqual(2);
        for (const f of p.followers) expect(f.age).toBe('child');
      }
      if (p.group === 'rollator') expect(p.leader.age).toBe('elder');
      if (p.group === 'couple') expect(p.followers).toHaveLength(1);
      if (p.group === 'dog') {
        expect(p.breed).toBeGreaterThanOrEqual(0);
        expect(p.breed).toBeLessThan(DOG_BREEDS.length);
        expect(DOG_BREEDS[p.breed].coats[p.coat]).toMatch(/^#[0-9a-f]{6}$/);
      }
    }
  });

  it('findPersonaId vindt een id met het gevraagde type', () => {
    const id = findPersonaId('dog');
    expect(pickPersona(id).group).toBe('dog');
    const cane = findPersonaId('single', (p, l) => (l.mask & partBit('cane')) !== 0);
    expect(memberLook(cane, pickPersona(cane), 0).clip).toBe('hold');
  });
});

describe('uiterlijk (pickLook)', () => {
  it('kinderen: schaal 0,55–0,7, groter hoofd, kindercel; geen stok of kromming', () => {
    for (let id = 0; id < 500; id++) {
      const l = pickLook(id, { age: 'child' });
      expect(l.scale).toBeGreaterThanOrEqual(0.55);
      expect(l.scale).toBeLessThanOrEqual(0.7);
      expect(l.headScale).toBeGreaterThan(1.1);
      expect(cellGroup(l.cell)).toBe('child');
      expect(l.mask & partBit('cane')).toBe(0);
      expect(l.stoop).toBe(0);
    }
  });

  it('ouderen: grijs haar, gebogen, langzamer; een deel met stok (houding hold), mannen soms met pet', () => {
    let cane = 0, cap = 0;
    for (let id = 0; id < 1000; id++) {
      const l = pickLook(id, { age: 'elder' });
      expect(cellGroup(l.cell)).toBe('elder');
      const [r, g, b] = cellPalette(l.cell).hair.slice(1).match(/../g).map((h) => parseInt(h, 16));
      expect(Math.max(r, g, b) - Math.min(r, g, b)).toBeLessThan(16); // grijs/wit
      expect(l.stoop).toBeGreaterThan(0.1);
      expect(l.pace).toBeLessThan(0.85);
      if (l.mask & partBit('cane')) { cane++; expect(l.clip).toBe('hold'); }
      if (l.mask & partBit('cap')) { cap++; expect(l.female).toBe(false); }
    }
    expect(cane).toBeGreaterThan(250);
    expect(cane).toBeLessThan(450);
    expect(cap).toBeGreaterThan(100);
  });

  it('vrouwen: vrouwelijke basisskin, vaak lang haar of knot, deel met rok; mannen nooit rok of lang haar', () => {
    let skirt = 0, hair = 0;
    for (let id = 0; id < 1000; id++) {
      const f = pickLook(id, { female: true }), m = pickLook(id, { female: false });
      expect(f.cell % ATLAS.bases.length).toBe(FEMALE_BASE);
      expect(m.cell % ATLAS.bases.length).not.toBe(FEMALE_BASE);
      if (f.mask & partBit('skirt')) skirt++;
      if (f.mask & (partBit('longhair') | partBit('bun'))) hair++;
      expect(m.mask & (partBit('skirt') | partBit('longhair') | partBit('bun'))).toBe(0);
    }
    expect(skirt).toBeGreaterThan(250);
    expect(skirt).toBeLessThan(500);
    expect(hair).toBeGreaterThan(600);
  });

  it('fietsers: geen rok, stok of kromming', () => {
    for (let id = 0; id < 500; id++) {
      const l = pickLook(id, { rider: true, age: 'elder', female: true });
      expect(l.mask & (partBit('skirt') | partBit('cane'))).toBe(0);
      expect(l.stoop).toBe(0);
    }
  });

  it('duwers lopen in de push-houding, baasjes in hold; kleuren lineair 0..1', () => {
    expect(pickLook(3, { prop: 'stroller' }).clip).toBe('push');
    expect(pickLook(3, { prop: 'rollator', age: 'elder' }).clip).toBe('push');
    expect(pickLook(3, { prop: 'dog' }).clip).toBe('hold');
    expect(figureClip('ped', 1.2, 'push')).toBe('push');
    expect(figureClip('ped', 0, 'push')).toBe('idle');
    expect(hexToLinear('#ffffff')).toEqual([1, 1, 1]);
    expect(hexToLinear('#000000')).toEqual([0, 0, 0]);
    expect(hexToLinear('#808080')[0]).toBeCloseTo(0.2159, 3);
  });

  it('meer huidtinten dan voorheen, verdeeld over alle leeftijdsgroepen', () => {
    const skins = new Set();
    for (let c = 0; c < ATLAS.cells; c++) skins.add(cellPalette(c).skin);
    expect(skins.size).toBeGreaterThanOrEqual(9);
  });
});

describe('groepsopstelling', () => {
  it('kinderen naast de ouder (twee: links en rechts), partner rechts, wagen/rollator/hond vóór', () => {
    const fam2 = groupLayout({ group: 'family', followers: [{}, {}], prop: null });
    expect(fam2.members).toHaveLength(2);
    expect(fam2.members[0].right).toBeGreaterThan(0.4);
    expect(fam2.members[1].right).toBeLessThan(-0.4);
    expect(groupLayout({ group: 'couple', followers: [{}], prop: null }).members[0].right).toBeGreaterThan(0.4);
    const st = groupLayout({ group: 'stroller', followers: [], prop: 'stroller' });
    expect(st.prop.fwd).toBeGreaterThan(-PUSH_HAND.z);
    expect(groupLayout({ group: 'dog', followers: [], prop: 'dog' }).prop.fwd).toBeGreaterThan(0.8);
    expect(groupLayout({ group: 'single', followers: [], prop: null })).toEqual({ members: [], prop: null });
  });

  it('offsetToWorld: heading 0 kijkt naar −z, rechts = +x', () => {
    const [x, z] = offsetToWorld(10, 20, 0, 1, 2);
    expect(x).toBeCloseTo(11); expect(z).toBeCloseTo(18);
    const [x2, z2] = offsetToWorld(0, 0, Math.PI / 2, 0, 1); // heading π/2 = +x
    expect(x2).toBeCloseTo(1); expect(z2).toBeCloseTo(0);
  });

  it('volger loopt soepel naar zijn plek en springt mee bij een respawn', () => {
    const f = { x: 0, z: 0, heading: 0 };
    followStep(f, 1, 0, 0.3, 1 / 60);
    expect(f.x).toBeGreaterThan(0); expect(f.x).toBeLessThan(0.2);
    expect(f.heading).toBe(0.3);
    for (let i = 0; i < 120; i++) followStep(f, 1, 0, 0.3, 1 / 60);
    expect(f.x).toBeCloseTo(1, 2);
    followStep(f, 50, 50, 1, 1 / 60);
    expect(f).toEqual({ x: 50, z: 50, heading: 1 });
    const dog = { x: 0, z: 0, heading: 0 };
    followStep(dog, 0, -1, 2, 1 / 60, { rate: 3, useMotion: true });
    expect(dog.heading).toBeCloseTo(0); // beweegt naar −z
  });

  it('dwalen blijft binnen de amplitude', () => {
    for (let t = 0; t < 100; t += 0.7) {
      const [a, b] = wander(5, t, 0.3);
      expect(Math.abs(a)).toBeLessThanOrEqual(0.3);
      expect(Math.abs(b)).toBeLessThanOrEqual(0.3);
    }
  });

  it('kinderwagen: beugel ligt in de handen van de duwer (ook bij andere lengte)', () => {
    for (const s of [0.92, 1, 1.08]) {
      const q = pushedPose(0, 0, 0, 0.95, s);
      // beugel in het model op z = +0,53 (naar de duwer toe), y = 0,9; geschaald met s
      const handleZ = q.z + 0.53 * q.scale;
      expect(handleZ).toBeCloseTo(PUSH_HAND.z * s, 5);
      expect(0.9 * q.scale).toBeCloseTo(PUSH_HAND.y * s, 5);
    }
  });

  it('hondenlijn loopt van de hand van het baasje naar de halsband', () => {
    const e = leashEnds({ x: 0, z: 0, heading: 0, scale: 1 }, { x: 0.5, z: -1.3, heading: 0 }, DOG_BREEDS[0]);
    expect(e[0]).toBeCloseTo(HOLD_HAND.x); expect(e[1]).toBeCloseTo(HOLD_HAND.y); expect(e[2]).toBeCloseTo(HOLD_HAND.z);
    expect(e[3]).toBeCloseTo(0.5); expect(e[5]).toBeLessThan(-1.3);
    expect(e[4]).toBeGreaterThan(0.3); expect(e[4]).toBeLessThan(0.7);
  });

  it('nachtfactor en propkleuren', () => {
    expect(nightOf(undefined)).toBe(0);
    expect(nightOf({ windows: 0.8 })).toBe(1);
    expect(nightOf({ windows: 0.35 })).toBeCloseTo(0.4375);
    expect(propColor('stroller', 3)).toMatch(/^#[0-9a-f]{6}$/);
    expect(propColor('leash', 3)).toBe(propColor('leash', 3));
  });
});

describe('wielen kinderwagen/rollator', () => {
  it('wielfase groeit met de afgelegde weg, deelt door de schaal en negeert sprongen', async () => {
    const { advanceWheelPhase, wheelAngle, createCrowdPropsMesh } = await import('../src/crowdProps.js');
    expect(advanceWheelPhase(0, 0.5, 1)).toBeCloseTo(0.5);
    expect(advanceWheelPhase(1, 0.5, 2)).toBeCloseTo(1.25);
    expect(advanceWheelPhase(3, 5, 1)).toBe(3);
    expect(advanceWheelPhase(999.9, 0.2, 1)).toBeLessThan(1);
    expect(wheelAngle(2 * Math.PI * 0.13, 0.13)).toBeCloseTo(2 * Math.PI);
    const { mesh } = createCrowdPropsMesh(2);
    const leg = mesh.geometry.attributes.aLeg, piv = mesh.geometry.attributes.aPivot;
    let wheels = 0;
    for (let i = 0; i < leg.count; i++) if (leg.getX(i) === 8) { wheels++; expect([0.09, 0.13]).toContain(+piv.getX(i).toFixed(2)); }
    expect(wheels).toBeGreaterThan(0);
  });
});

describe('wielen achteruit en hondenblaf', () => {
  it('wielfase loopt terug bij achteruit en blijft gewikkeld 0..1000', async () => {
    const { advanceWheelPhase, signedAlong } = await import('../src/crowdProps.js');
    expect(advanceWheelPhase(1, -0.5, 1)).toBeCloseTo(0.5);
    expect(advanceWheelPhase(0.2, -0.5, 1)).toBeCloseTo(999.7);
    expect(advanceWheelPhase(3, -5, 1)).toBe(3);
    // heading 0 kijkt naar −z: dz = −1 is vooruit; heading π/2 kijkt naar +x
    expect(signedAlong(0, -1, 0)).toBeCloseTo(1);
    expect(signedAlong(0, 1, 0)).toBeCloseTo(-1);
    expect(signedAlong(1, 0, Math.PI / 2)).toBeCloseTo(1);
  });
  it('barkGain neemt af met de afstand en is 0 buiten bereik; barkDelay korter bij rennen/schrik', async () => {
    const { barkGain, barkDelay, barkPitch, BARK_RANGE } = await import('../src/lib/crowd.js');
    expect(barkGain(0)).toBeGreaterThan(barkGain(10));
    expect(barkGain(10)).toBeGreaterThan(barkGain(25));
    expect(barkGain(BARK_RANGE)).toBe(0);
    expect(barkGain(NaN)).toBe(0);
    expect(barkDelay(0.5, 0)).toBeGreaterThanOrEqual(4);
    expect(barkDelay(1, 0)).toBeLessThanOrEqual(12);
    expect(barkDelay(1, 10)).toBeLessThanOrEqual(4);
    expect(barkDelay(1, 0, true)).toBeLessThanOrEqual(4);
    expect(barkPitch(0.6)).toBeGreaterThan(barkPitch(1.4));
  });
});
