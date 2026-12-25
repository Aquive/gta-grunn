import * as THREE from 'three';
import { surfaceY } from './lib/surface.js';
import { PEOPLE_MODEL } from './lib/peopleLeuven.js';

const ASSET_ROOT = './models/character/';
const url = (file) => new URL(ASSET_ROOT + file, document.baseURI).href;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const HEAD_SCALE = 0.72;

/** Kies de bedoelde FBX-clip; Kenney-bestanden zetten soms een statische Targeting Pose vooraan. */
export function selectAnimationClip(animations, name) {
  const wanted = name.toLowerCase();
  return animations.find((clip) => clip.name.split('|').at(-1).toLowerCase() === wanted)
    ?? animations.find((clip) => clip.name.toLowerCase().includes(wanted) && !clip.name.toLowerCase().includes('targeting pose'))
    ?? animations.find((clip) => !clip.name.toLowerCase().includes('targeting pose'))
    ?? animations[0];
}

function walkRotationWeight(trackName) {
  if (/UpLeg|Leg|Foot|Toe|Knee/i.test(trackName)) return 0.58;
  if (/Arm|ForeArm|Hand|Shoulder/i.test(trackName)) return 0.4;
  if (/Spine|Chest|Neck|Head/i.test(trackName)) return 0.24;
  return 0.34;
}

/**
 * Bouw een echte wandelstate uit dezelfde rigdata: een langere cyclus, kortere
 * passen en vrijwel geen ren-bounce. Dit verandert de pose, niet alleen de snelheid.
 */
export function createWalkClip(runClip, idleClip, duration = 1.02) {
  const idleTracks = new Map(idleClip.tracks.map((track) => [track.name, track]));
  const tracks = runClip.tracks.map((source) => {
    const track = source.clone();
    const idle = idleTracks.get(source.name);
    if (!idle) return track;
    const size = source.getValueSize();
    const base = idle.values.slice(0, size);
    if (source.name.endsWith('.quaternion')) {
      const weight = walkRotationWeight(source.name);
      for (let i = 0; i < track.values.length; i += 4) {
        THREE.Quaternion.slerpFlat(track.values, i, base, 0, source.values, i, weight);
      }
    } else if (source.name.endsWith('.position')) {
      const weight = /Hips/i.test(source.name) ? 0.12 : (/Foot|Knee/i.test(source.name) ? 0.48 : 0.25);
      for (let i = 0; i < track.values.length; i++) {
        track.values[i] = base[i % size] + (source.values[i] - base[i % size]) * weight;
      }
    } else if (source.name.endsWith('.scale')) {
      for (let i = 0; i < track.values.length; i++) track.values[i] = base[i % size];
    }
    return track;
  });
  const clip = new THREE.AnimationClip('Generated|Walk', runClip.duration, tracks);
  const timeScale = duration / runClip.duration;
  for (const track of clip.tracks) track.scale(timeScale);
  clip.duration = duration;
  return clip;
}

function applySkin(model, texture) {
  texture.colorSpace = THREE.SRGBColorSpace;
  model.traverse((node) => {
    if (!node.isMesh) return;
    node.castShadow = true;
    node.receiveShadow = false;
    const skin = (mat) => {
      const copy = mat.clone();
      copy.map = texture;
      copy.roughness = 0.82;
      copy.metalness = 0;
      copy.needsUpdate = true;
      return copy;
    };
    node.material = Array.isArray(node.material) ? node.material.map(skin) : skin(node.material);
  });
}

function fitHeight(model, height = 1.76) {
  model.updateMatrixWorld(true);
  const first = new THREE.Box3().setFromObject(model);
  const size = first.getSize(new THREE.Vector3());
  model.scale.setScalar(height / Math.max(size.y, 1e-6));
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model);
  const center = box.getCenter(new THREE.Vector3());
  model.position.set(-center.x, -box.min.y, -center.z);
}

const _toParent = new THREE.Matrix4();
const _parentInverse = new THREE.Matrix4();

const _skinData = new WeakMap();
const _bone = new Float64Array(16 * 256);
/**
 * = SkinnedMesh.computeBoundingBox() (three r186: getVertexPosition → applyBoneTransform per hoekpunt), zelfde rekensom
 * in dezelfde volgorde (dus dezelfde getallen), maar zonder Vector3/Matrix4-aanroepen per hoekpunt: bot × inverse één
 * keer per bot, attributen één keer uitgelezen. ~5× sneller; het zoolprofiel (48 houdingen per clip) kostte 0,3 s per clip.
 * Met morph targets of > 256 botten: three zelf.
 */
export function skinnedBox(mesh) {
  const g = mesh.geometry, bones = mesh.skeleton.bones;
  if (g.morphAttributes.position || bones.length > 256) { mesh.computeBoundingBox(); return; }
  let d = _skinData.get(g);
  if (!d) {
    const p = g.getAttribute('position'), si = g.getAttribute('skinIndex'), sw = g.getAttribute('skinWeight'), n = p.count;
    d = { n, pos: new Float64Array(n * 3), idx: new Uint16Array(n * 4), w: new Float64Array(n * 4) };
    for (let i = 0; i < n; i++) {
      d.pos[i * 3] = p.getX(i); d.pos[i * 3 + 1] = p.getY(i); d.pos[i * 3 + 2] = p.getZ(i);
      d.idx[i * 4] = si.getX(i); d.idx[i * 4 + 1] = si.getY(i); d.idx[i * 4 + 2] = si.getZ(i); d.idx[i * 4 + 3] = si.getW(i);
      d.w[i * 4] = sw.getX(i); d.w[i * 4 + 1] = sw.getY(i); d.w[i * 4 + 2] = sw.getZ(i); d.w[i * 4 + 3] = sw.getW(i);
    }
    _skinData.set(g, d);
  }
  const inv = mesh.skeleton.boneInverses;
  for (let j = 0; j < bones.length; j++) { _matrix.multiplyMatrices(bones[j].matrixWorld, inv[j]); _bone.set(_matrix.elements, j * 16); }
  const b = mesh.bindMatrix.elements, q = mesh.bindMatrixInverse.elements;
  let minX = Infinity, minY = Infinity, minZ = Infinity, maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  const { n, pos, idx, w } = d;
  for (let i = 0; i < n; i++) {
    let x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
    let k = 1 / (b[3] * x + b[7] * y + b[11] * z + b[15]); // _basePosition.copy(target).applyMatrix4(bindMatrix)
    const bx = (b[0] * x + b[4] * y + b[8] * z + b[12]) * k, by = (b[1] * x + b[5] * y + b[9] * z + b[13]) * k, bz = (b[2] * x + b[6] * y + b[10] * z + b[14]) * k;
    let tx = 0, ty = 0, tz = 0;
    for (let c = 0; c < 4; c++) {
      const wt = w[i * 4 + c];
      if (wt === 0) continue;
      const o = idx[i * 4 + c] * 16;
      k = 1 / (_bone[o + 3] * bx + _bone[o + 7] * by + _bone[o + 11] * bz + _bone[o + 15]);
      tx += (_bone[o] * bx + _bone[o + 4] * by + _bone[o + 8] * bz + _bone[o + 12]) * k * wt;
      ty += (_bone[o + 1] * bx + _bone[o + 5] * by + _bone[o + 9] * bz + _bone[o + 13]) * k * wt;
      tz += (_bone[o + 2] * bx + _bone[o + 6] * by + _bone[o + 10] * bz + _bone[o + 14]) * k * wt;
    }
    k = 1 / (q[3] * tx + q[7] * ty + q[11] * tz + q[15]); // target.applyMatrix4(bindMatrixInverse)
    x = (q[0] * tx + q[4] * ty + q[8] * tz + q[12]) * k; y = (q[1] * tx + q[5] * ty + q[9] * tz + q[13]) * k; z = (q[2] * tx + q[6] * ty + q[10] * tz + q[14]) * k;
    if (x < minX) minX = x; if (y < minY) minY = y; if (z < minZ) minZ = z;
    if (x > maxX) maxX = x; if (y > maxY) maxY = y; if (z > maxZ) maxZ = z;
  }
  (mesh.boundingBox ??= new THREE.Box3()).min.set(minX, minY, minZ);
  mesh.boundingBox.max.set(maxX, maxY, maxZ);
}
const _matrix = new THREE.Matrix4();

/**
 * Laagste punt van de geanimeerde huid, in het assenstelsel van de ouder van het model (de spelergroep).
 * Niet in wereldcoördinaten: de groep staat op straat-, dek- of vloerhoogte, en die hoogte mag niet in het
 * (gecachete) zoolprofiel belanden — anders zweeft de figuur, bv. 1,6 m boven het dek van het bootje.
 */
function animatedMinY(model) {
  let minY = Infinity;
  model.updateMatrixWorld(true);
  if (model.parent) _parentInverse.copy(model.parent.matrixWorld).invert(); else _parentInverse.identity();
  model.traverse((node) => {
    if (!node.isSkinnedMesh) return;
    node.skeleton.update();
    skinnedBox(node);
    const box = node.boundingBox.clone().applyMatrix4(_toParent.multiplyMatrices(_parentInverse, node.matrixWorld));
    minY = Math.min(minY, box.min.y);
  });
  return Number.isFinite(minY) ? minY : 0;
}

/** Vooraf berekende zoolcorrectie; geen dure vertexscan tijdens iedere renderframe. */
export function createGroundProfile(model, clip, baseY, samples = 48) {
  const preview = new THREE.AnimationMixer(model);
  preview.clipAction(clip).play();
  const lifts = [];
  for (let i = 0; i < samples; i++) {
    preview.setTime((clip.duration * i) / samples);
    model.position.y = baseY;
    lifts.push(Math.max(0, -animatedMinY(model) + 0.003));
  }
  preview.stopAllAction();
  preview.uncacheRoot(model);
  model.position.y = baseY;
  return { duration: clip.duration, lifts };
}

export function sampleGroundProfile(profile, time) {
  if (!profile?.lifts.length) return 0;
  const n = profile.lifts.length;
  const phase = ((((time / profile.duration) % 1) + 1) % 1) * n;
  const index = Math.floor(phase) % n;
  const next = (index + 1) % n;
  const mix = phase - Math.floor(phase);
  return profile.lifts[index] + (profile.lifts[next] - profile.lifts[index]) * mix;
}

/**
 * Rigged FBX-personage met locomotion-crossfades en generieke one-shot acties.
 * `playOnce('openDoor')` werkt zodra zo'n clip aan het assetpakket wordt toegevoegd.
 */
export function createRiggedCharacter(fallback) {
  const group = new THREE.Group();
  group.visible = false;
  group.add(fallback.group);
  fallback.group.visible = false; // pas tonen als het echte model niet laadt (geen low-poly flits bij de eerste keer laden)

  let mixer = null, modelRoot = null, current = null, currentName = null, ready = false, locked = false, headBone = null;
  let displayHeading = null, displayLean = 0, placed = false;
  let baseModelY = 0, groundLift = 0, renderOrder = 0;
  // renderOrder van de hele figuur (ook geneste FBX-groepen: hun renderOrder is de groupOrder van hun kinderen)
  const applyRenderOrder = () => group.traverse((o) => { o.renderOrder = renderOrder; });
  const actions = new Map();
  const groundProfiles = new Map();
  let groundClips = null;

  function groundProfileOf(name) {
    let profile = groundProfiles.get(name);
    const clip = groundClips?.get(name);
    if (!profile && clip && modelRoot) {
      profile = createGroundProfile(modelRoot, clip, baseModelY);
      groundProfiles.set(name, profile);
    }
    return profile;
  }
  function scheduleGroundProfiles() {
    const todo = [...(groundClips?.keys() ?? [])].filter((n) => !groundProfiles.has(n));
    if (!todo.length) return;
    setTimeout(() => { groundProfileOf(todo[0]); scheduleGroundProfiles(); }, 300);
  }

  function transition(name, fade = 0.22) {
    const next = actions.get(name);
    if (!next || current === next) return;
    next.enabled = true;
    next.reset().fadeIn(fade).play();
    if (current) current.fadeOut(fade);
    current = next;
    currentName = name;
  }

  // loopsnelheid (m/s) waarbij de clip op timeScale 1 precies niet glijdt; null = Kenney-schaling op walkSpeed/runSpeed
  let strides = null;
  async function loadLeuven() {
    // Speler in de stijl van de Leuven-voetgangers: Survivor.glb (leuven.site; CC0-bronnen + MIT) met hun idle en de
    // loop- en renpas uit survivorGait (src/lib/leuven/survivorGait.js), portret 0 en de originele petrolblauwe werkjas.
    const [{ GLTFLoader }, { survivorGait, survivorWalkStride, survivorRunStride }] = await Promise.all([
      import('three/addons/loaders/GLTFLoader.js'), import('./lib/leuven/survivorGait.js'),
    ]);
    const gltf = await new GLTFLoader().loadAsync(url('survivor.glb'));
    const model = gltf.scene;
    model.traverse((node) => {
      if (/^RunnerPortrait[123]/.test(node.name)) node.visible = false;
      if (node.isMesh) { node.castShadow = true; node.receiveShadow = false; node.frustumCulled = false; }
    });
    const idleClip = gltf.animations.find((c) => c.name === 'Idle');
    const clips = new Map([['idle', idleClip], ['walk', survivorGait(model, idleClip, 'Walk')], ['run', survivorGait(model, idleClip, 'Run')]]);
    model.scale.setScalar(0.54); // leuven.site: figure.scale 0.54; Survivor kijkt naar +z, het spel naar −z
    model.rotation.y = Math.PI;
    strides = { walk: survivorWalkStride, run: survivorRunStride };
    return { model, clips, head: null };
  }
  async function loadKenney() {
    // Alleen laden wanneer het character-systeem echt start; houdt de initiële gamebundle kleiner.
    const { FBXLoader } = await import('three/addons/loaders/FBXLoader.js');
    const loader = new FBXLoader();
    const textureLoader = new THREE.TextureLoader();
    const [model, texture, idleFile, runFile, jumpFile] = await Promise.all([
      loader.loadAsync(url('characterMedium.fbx')),
      textureLoader.loadAsync(url('criminalMaleA.png')),
      loader.loadAsync(url('idle.fbx')),
      loader.loadAsync(url('run.fbx')),
      loader.loadAsync(url('jump.fbx')),
    ]);
    applySkin(model, texture);
    model.rotation.y = Math.PI; // Kenney-FBX kijkt standaard naar +z; in de game is vooruit -z
    fitHeight(model);
    const idleClip = selectAnimationClip(idleFile.animations, 'idle');
    const runClip = selectAnimationClip(runFile.animations, 'run');
    const jumpClip = selectAnimationClip(jumpFile.animations, 'jump');
    const clips = new Map();
    if (idleClip) clips.set('idle', idleClip);
    if (runClip && idleClip) clips.set('walk', createWalkClip(runClip, idleClip));
    if (runClip) clips.set('run', runClip);
    if (jumpClip) clips.set('jump', jumpClip);
    return { model, clips, head: model.getObjectByName('Head') };
  }
  async function load() {
    const { model, clips, head } = await (PEOPLE_MODEL === 'kenney' ? loadKenney() : loadLeuven());
    modelRoot = model;
    baseModelY = model.position.y;
    headBone = head;
    if (headBone) headBone.scale.setScalar(HEAD_SCALE);
    group.add(model);
    if (renderOrder) applyRenderOrder();
    // Zoolprofielen zijn duur (48 skinning-scans per clip): idle meteen, de rest één per tijdstap erna; wie eerder een
    // profiel nodig heeft, rekent het zelf uit (groundProfileOf). Het resultaat is identiek aan vooraf rekenen.
    groundClips = clips;
    groundProfileOf('idle');
    scheduleGroundProfiles();
    // De profielberekening gebruikt tijdelijke mixers; maak de echte mixer pas erna.
    mixer = new THREE.AnimationMixer(model);
    for (const [name, clip] of clips) actions.set(name, mixer.clipAction(clip));
    fallback.group.visible = false;
    ready = true;
    transition('idle', 0);
  }
  load().catch((error) => { fallback.group.visible = true; console.warn('character: rigged model kon niet laden; procedurele fallback actief', error.message); });

  function playOnce(name, { fade = 0.15, onFinished } = {}) {
    if (!mixer || !actions.has(name)) return false;
    const previous = current;
    const action = actions.get(name);
    locked = true;
    action.reset().setLoop(THREE.LoopOnce, 1);
    action.clampWhenFinished = true;
    if (previous && previous !== action) previous.fadeOut(fade);
    action.fadeIn(fade).play();
    current = action;
    currentName = name;
    const done = (event) => {
      if (event.action !== action) return;
      mixer.removeEventListener('finished', done);
      action.fadeOut(fade);
      action.clampWhenFinished = false;
      action.setLoop(THREE.LoopRepeat, Infinity);
      locked = false;
      current = null;
      currentName = null;
      transition('idle', fade);
      onFinished?.();
    };
    mixer.addEventListener('finished', done);
    return true;
  }

  return {
    group,
    get ready() { return ready; },
    /** Aan boord (src/boten.js): RO_SUNKEN, zodat de figuur vóór de grond-uitsparing (world.js) tekent; anders 0. */
    setRenderOrder(ro) { if (ro !== renderOrder) { renderOrder = ro; applyRenderOrder(); } },
    playOnce,
    /** Loopfase voor de voetstappen (src/geluid.js): clip, fase 0..1 (survivor-gang: linkervoet landt op 0, rechter op 0,5), synced = survivor-gang. */
    gait() {
      if (!ready || !current) return null;
      const d = current.getClip().duration || 1;
      return { name: currentName, phase: (((current.time / d) % 1) + 1) % 1, synced: !!strides };
    },
    update(walker, pose, dt) {
      // yHint = vorige voethoogte: onder een dek (onderdoorgang) blijft de figuur eronder
      // pose.footY: voethoogte die main.js al koos (Forum: vloer, roltrap, dak; lib/forumBinnen.js)
      group.position.set(pose.x, (pose.footY ?? surfaceY(pose.x, pose.z, placed ? group.position.y - (pose.y ?? 0) : undefined)) + (pose.y ?? 0), pose.z);
      placed = true;
      const targetHeading = -pose.heading;
      if (displayHeading === null) displayHeading = targetHeading;
      const headingDelta = Math.atan2(Math.sin(targetHeading - displayHeading), Math.cos(targetHeading - displayHeading));
      displayHeading += headingDelta * (1 - Math.exp(-dt * 18));
      group.rotation.y = displayHeading;
      displayLean += ((pose.lean ?? 0) - displayLean) * (1 - Math.exp(-dt * 15));
      group.rotation.z = displayLean;
      if (!ready) { fallback.update(walker, { x: 0, z: 0, heading: 0 }, dt); return; }
      if (!locked) {
        const speed = Math.abs(walker.speed);
        const moving = speed > 0.12;
        const turning = !moving && Math.abs(walker.steer) > 0.08;
        const runThreshold = (walker.tuning?.walkSpeed ?? 2.4) + 0.55;
        transition(!moving && !turning ? 'idle' : speed > runThreshold ? 'run' : 'walk');
        const walk = actions.get('walk');
        const run = actions.get('run');
        if (walk) {
          const direction = walker.speed < -0.08 ? -1 : 1;
          walk.timeScale = turning ? 0.62 : strides ? direction * clamp(speed / strides.walk, 0.5, 2)
            : direction * clamp(speed / (walker.tuning?.walkSpeed ?? 2.4), 0.72, 1.16);
        }
        if (run) run.timeScale = strides ? clamp(speed / strides.run, 0.6, 2) : clamp(speed / (walker.tuning?.runSpeed ?? 5.4), 0.78, 1.2);
      }
      mixer.update(dt);
      // FBX-clips bevatten scale-tracks; zet de gekozen hoofdverhouding na de mixer terug.
      if (headBone) headBone.scale.setScalar(HEAD_SCALE);
      const desiredLift = sampleGroundProfile(groundProfileOf(currentName), current?.time ?? 0);
      const easedLift = groundLift + (desiredLift - groundLift) * (1 - Math.exp(-dt * 24));
      groundLift = desiredLift > groundLift ? desiredLift : easedLift;
      modelRoot.position.y = baseModelY + groundLift;
    },
  };
}
