// Botten-mapping voor de houdingen van het spelerfiguur (src/riderPose.js): één rol → botnaam per skelet. Puur (geen three).
//
// Twee skeletten:
// - kenney (`?mensen=0`, characterMedium.fbx): gewone FK-keten, hand/voet hangen onder de onderarm/het onderbeen.
// - survivor (standaard, survivor.glb van leuven.site): Blender-rig met IK-controllers. Namen zoals GLTFLoader ze maakt
//   (PropertyBinding haalt de punt weg: `legup.L` → `legupL`). Hand en voet hangen NIET onder de arm/het been maar onder
//   `ikhand.*`/`ikfoot.*` (kinderen van `master`); het eindpunt van de keten is de staart van `armlo`/`leglo` (botten
//   wijzen langs hun lokale +Y, lengte = afstand tot de controller in de rusthouding). De benen hangen onder `pelvis`, de
//   romp (armen, hoofd) onder `master` → `waist`; `waist` draaien kantelt dus het bovenlijf zonder de benen.
//   Rusthouding (schaal 0,54, groepsruimte): heup (legup) 0,774 m, knie 0,447 m, enkel (ikfoot) 0,035 m, schouder
//   (armup) 1,464 m, elleboog 1,382 m, pols (ikhand) 1,293 m in T-pose; bovenbeen 0,327 m, onderbeen 0,413 m, bovenarm
//   0,290 m, onderarm 0,244 m. De Idle-clip animeert ikhand, armup/armlo en legup, maar niet ikfoot, leglo, waist en head:
//   die worden door de mixer niet elk frame teruggezet (riderPose zet ze zelf terug).

/** Rollen per ledemaat (zijde L/R). */
export const LIMB_ROLES = ['upLeg', 'leg', 'foot', 'arm', 'foreArm', 'hand'];

export const SKELETONS = {
  kenney: {
    id: 'kenney',
    probe: 'Hips',
    hips: 'Hips',
    spine: 'Spine',
    head: 'Head',
    detached: false, // hand/voet volgen de keten (FK)
    limb: (role, side) => {
      const s = side === 'L' ? 'Left' : 'Right';
      return { upLeg: `${s}UpLeg`, leg: `${s}Leg`, foot: `${s}Foot`, arm: `${s}Arm`, foreArm: `${s}ForeArm`, hand: `${s}Hand` }[role];
    },
  },
  survivor: {
    id: 'survivor',
    probe: 'armupL',
    hips: 'pelvis',
    spine: 'waist',
    head: 'head',
    detached: true, // hand/voet = IK-controller die apart verplaatst wordt
    limb: (role, side) => ({ upLeg: 'legup', leg: 'leglo', foot: 'ikfoot', arm: 'armup', foreArm: 'armlo', hand: 'ikhand' }[role] + side),
    /** Het eigenlijke hand-/voetbot onder de controller (voor de rusthouding van de pols). */
    tip: (role, side) => ({ foot: 'foot1', hand: 'hand' }[role] + side),
  },
};

/** Alle botnamen die een skelet nodig heeft. */
export function requiredBones(skel) {
  const out = [skel.hips, skel.spine, skel.head];
  for (const side of ['L', 'R']) for (const role of LIMB_ROLES) out.push(skel.limb(role, side));
  return out;
}

/** Welk skelet heeft dit model? `has(name)` = bestaat het bot. Volgorde: survivor eerst (het standaardfiguur). */
export function detectSkeleton(has) {
  for (const key of ['survivor', 'kenney']) {
    const skel = SKELETONS[key];
    if (has(skel.probe) && requiredBones(skel).every(has)) return skel;
  }
  return null;
}
