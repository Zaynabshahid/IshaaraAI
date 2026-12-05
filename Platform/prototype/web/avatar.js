// Ishaara AI - avatar engine (three.js + three-vrm).
// Loads a VRM avatar and moves it from a sign file made by postprocess.py.
//
// Method (kept simple on purpose, so it can be explained in the viva):
//   "aim retargeting" - for each bone we know the direction it points in the
//   avatar's T-pose, and we know the direction it should point (taken from the
//   signer's landmarks). We rotate the bone by the smallest rotation that makes
//   them match, parents before children. The hand also gets a "roll" so the
//   palm faces the right way. Fingers use the same rule, bone by bone.
import * as THREE from 'three';
import { GLTFLoader } from './lib/GLTFLoader.js';
import { VRMLoaderPlugin, VRMUtils } from './lib/three-vrm.module.js';

const Q = THREE.Quaternion, V3 = THREE.Vector3;

// MediaPipe world (x right, y down, z away from camera)  ->  avatar world (x right, y up, z to camera)
const mp = (a, o = 0) => new V3(a[o], -a[o + 1], -a[o + 2]);

// MediaPipe pose indices
const P = { lSh: 11, rSh: 12, lEl: 13, rEl: 14, lWr: 15, rWr: 16, lPinky: 17, rPinky: 18,
            lIdx: 19, rIdx: 20, lHip: 23, rHip: 24 };

// One-Euro filter settings per body part: fc = cut-off (Hz) when still, beta = how fast it opens up when moving.
const PROFILES = {
  // max = fastest a bone may turn (degrees per second): stops any single bad frame from making a limb flick
  torso:  { fc: 0.35, beta: 0.05, max: 40 },    // body stays calm
  head:   { fc: 0.9,  beta: 0.35, max: 260 },
  arm:    { fc: 1.6,  beta: 0.9,  max: 420 },
  hand:   { fc: 2.2,  beta: 1.0,  max: 520 },
  finger: { fc: 2.8,  beta: 1.2,  max: 700 },
};

const FINGERS = {            // finger -> [landmark of each bone start..tip]
  Index:  [5, 6, 7, 8],  Middle: [9, 10, 11, 12],
  Ring:   [13, 14, 15, 16], Little: [17, 18, 19, 20],
};
const THUMB = [1, 2, 3, 4];

export async function loadAvatar(url, scene) {
  const loader = new GLTFLoader();
  loader.register((p) => new VRMLoaderPlugin(p));
  const gltf = await loader.loadAsync(url);
  const vrm = gltf.userData.vrm;
  VRMUtils.removeUnnecessaryVertices(gltf.scene);
  VRMUtils.combineSkeletons?.(gltf.scene);
  VRMUtils.rotateVRM0(vrm);          // make VRM 0.x models face +z like VRM 1.0
  polishMaterials(vrm);
  scene.add(vrm.scene);
  vrm.scene.traverse((o) => { o.frustumCulled = false; });
  return new Avatar(vrm, gltf.parser);
}

/**
 * Make hands easy to read. Applies to any VRoid/MToon avatar:
 *  - skin: remove the hard light/shade split (it made palms and fingers look patchy) and warm the tone a little,
 *    so skin stands out from light sleeves;
 *  - skin + clothes: a visible, soft outline, so a hand in front of a sleeve keeps a clear edge.
 */
export function polishMaterials(vrm, { outline = 0.0045, outlineColor = 0x7d5550 } = {}) {
  const seen = new Set();
  vrm.scene.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (!m || seen.has(m)) continue; seen.add(m);
      if (!m.isMToonMaterial && !m.shadeColorFactor) continue;
      const n = (m.name || '').toUpperCase();
      const skin = n.includes('SKIN'), cloth = n.includes('CLOTH');
      if (skin) {
        m.shadeColorFactor?.set(0.97, 0.9, 0.88);                 // shade tone ~ lit tone (was pink)
        if ('shadingToonyFactor' in m) m.shadingToonyFactor = 0.0;  // soft light-to-shade change instead of a hard edge
        if ('shadingShiftFactor' in m) m.shadingShiftFactor = -0.35; // mostly lit
        if (!n.includes('FACE')) m.color?.set(1.0, 0.94, 0.89);   // slightly warmer hands / arms
      }
      if ((skin && !n.includes('FACE')) || cloth) {
        if ('outlineWidthMode' in m) m.outlineWidthMode = 'worldCoordinates';
        if ('outlineWidthFactor' in m) m.outlineWidthFactor = outline;
        m.outlineColorFactor?.set(outlineColor);
        if ('outlineLightingMixFactor' in m) m.outlineLightingMixFactor = 0.25;
      }
      m.needsUpdate = true;
    }
  });
}

export class Avatar {
  constructor(vrm, parser) {
    this.vrm = vrm;
    this.parser = parser;
    this.h = vrm.humanoid;
    vrm.scene.updateMatrixWorld(true);
    this.R0 = vrm.scene.getWorldQuaternion(new Q());       // world orientation of the rest pose
    this.R0inv = this.R0.clone().invert();
    this.rest = {};                                          // bone -> rest direction (local), bone -> child
    this.bones = {};
    const link = (name, child) => {
      const b = this.h.getNormalizedBoneNode(name), c = this.h.getNormalizedBoneNode(child);
      if (!b || !c) return;
      this.bones[name] = b;
      this.rest[name] = { child, dir: c.position.clone().normalize() };
    };
    for (const s of ['left', 'right']) {
      link(`${s}UpperArm`, `${s}LowerArm`);
      link(`${s}LowerArm`, `${s}Hand`);
      this.bones[`${s}Hand`] = this.h.getNormalizedBoneNode(`${s}Hand`);
      link(`${s}Hand`, `${s}MiddleProximal`);
      for (const f of Object.keys(FINGERS)) {
        link(`${s}${f}Proximal`, `${s}${f}Intermediate`);
        link(`${s}${f}Intermediate`, `${s}${f}Distal`);
        // distal bone has no child bone in the rig; use its own length direction
        const d = this.h.getNormalizedBoneNode(`${s}${f}Distal`);
        if (d) { this.bones[`${s}${f}Distal`] = d; this.restDistal(`${s}${f}Distal`, `${s}${f}Intermediate`); }
      }
      link(`${s}ThumbMetacarpal`, `${s}ThumbProximal`);
      link(`${s}ThumbProximal`, `${s}ThumbDistal`);
      const td = this.h.getNormalizedBoneNode(`${s}ThumbDistal`);
      if (td) { this.bones[`${s}ThumbDistal`] = td; this.restDistal(`${s}ThumbDistal`, `${s}ThumbProximal`); }
    }
    for (const n of ['hips', 'spine', 'chest', 'upperChest', 'neck', 'head'])
      this.bones[n] = this.h.getNormalizedBoneNode(n);

    // rest local quaternions are identity for the normalized rig
    this.filt = {};            // bone -> filter state
    this.dt = 1 / 60; this.snap = false; this.useIK = new URLSearchParams(location.search).get('ik') !== '0';
    this.morphs = this.findMorphs();
    this.neutral();
  }

  // distal bones: direction = same as parent bone's rest direction (good enough at rest)
  restDistal(name, parentName) {
    const r = this.rest[parentName];
    if (r) this.rest[name] = { child: null, dir: r.dir.clone() };
  }

  // ---- low-level helpers -------------------------------------------------
  parentWorldQ(bone) {
    bone.parent.updateWorldMatrix(true, false);
    return bone.parent.getWorldQuaternion(new Q());
  }

  /** Point `name` along world direction `dir` (smallest rotation from rest). Returns the world quat. */
  aim(name, dir, apply = true) {
    const r = this.rest[name];
    if (!this.bones[name] || !r || dir.lengthSq() < 1e-8) return null;
    const restWorld = r.dir.clone().applyQuaternion(this.R0);
    const qw = new Q().setFromUnitVectors(restWorld, dir.clone().normalize()).multiply(this.R0);
    if (apply) this.setWorld(name, qw);
    return qw;
  }

  setWorld(name, qw) {
    const b = this.bones[name];
    this.drive(name, this.parentWorldQ(b).invert().multiply(qw));
  }

  /**
   * Move a bone towards a wanted local rotation through a "One Euro" style filter:
   * slow movements are smoothed a lot (kills jitter), fast movements pass almost unchanged
   * (keeps quick sign changes sharp). Children are computed after their parent, so the chain stays correct.
   */
  drive(name, desired) {
    const b = this.bones[name];
    const f = (this.filt[name] ||= { q: desired.clone(), v: 0 });
    if (this.snap || this.noFilter) { f.q.copy(desired); f.v = 0; }
    else {
      const p = this.profile(name), dt = this.dt;
      const speed = f.q.angleTo(desired) / dt;                 // rad/s the target is running away
      f.v += (speed - f.v) * 0.5;
      const fc = p.fc + p.beta * f.v;                           // cut-off (Hz) grows with speed
      const tau = 1 / (2 * Math.PI * fc);
      const old = f.q.clone();
      f.q.slerp(desired, dt / (dt + tau));
      const step = old.angleTo(f.q), cap = (p.max * Math.PI / 180) * dt;
      if (step > cap) { const wanted = f.q.clone(); f.q.copy(old).slerp(wanted, cap / step); }   // speed limit: move only part of the way
    }
    b.quaternion.copy(f.q);
  }

  profile(name) {
    if (/Proximal|Intermediate|Distal|Metacarpal/.test(name)) return PROFILES.finger;
    if (/Hand$/.test(name)) return PROFILES.hand;
    if (/Arm$/.test(name)) return PROFILES.arm;
    if (name === 'head' || name === 'neck') return PROFILES.head;
    return PROFILES.torso;
  }

  // ---- body -------------------------------------------------------------------
  /** Apply one pose to the avatar. `s` = {pose:[33*3], lh:[63]|null, rh:[63]|null, face:[..]|null, head:[4]|null} */
  snapNext() { this.snap = true; }   // call after a jump in time so bones do not "swim" to the new pose

  applyFrame(s, dt = 1 / 60) {
    this.dt = Math.min(0.1, Math.max(1 / 240, dt));
    const pose = s.pose;
    const pt = (i) => mp(pose, i * 3);

    // torso: stays still. Only a slow turn / tilt of the shoulder line is followed, and only beyond a small dead-zone.
    const sh = pt(P.lSh).sub(pt(P.rSh));                       // person's left = +x
    const yaw = Math.atan2(-sh.z, sh.x), roll = Math.atan2(sh.y, Math.hypot(sh.x, sh.z));
    const dz = (v, zone, gain, max) => Math.sign(v) * Math.min(max, Math.max(0, Math.abs(v) - zone) * gain);
    const D = Math.PI / 180;
    const qTorso = new Q().setFromAxisAngle(new V3(0, 1, 0), dz(yaw, 5 * D, 0.6, 14 * D))
      .multiply(new Q().setFromAxisAngle(new V3(0, 0, 1), dz(roll, 4 * D, 0.5, 8 * D)));
    const chain = ['spine', 'chest', 'upperChest'].filter((n) => this.bones[n]);
    chain.forEach((n, i) => this.setWorld(n, new Q().slerp(qTorso, (i + 1) / chain.length).multiply(this.R0)));

    // arms (both sides): they point the way the signer's arms point, whatever the torso does
    for (const s_ of ['left', 'right']) {
      const L = s_ === 'left';
      const shp = pt(L ? P.lSh : P.rSh), el = pt(L ? P.lEl : P.rEl), wr = pt(L ? P.lWr : P.rWr);
      if (this.useIK && this.reach(s_, shp, el, wr)) { /* wrist lands where the signer's does (see reach) */ }
      else {
        this.aim(`${s_}UpperArm`, el.clone().sub(shp));
        this.aim(`${s_}LowerArm`, wr.clone().sub(el));
      }
      this.applyHand(s_, L ? s.lh : s.rh, pt, L);
    }

    // head: follows the face's turn, softened
    if (this.bones.head) {
      if (s.head) {
        const dq = new Q(s.head[0], s.head[1], s.head[2], s.head[3]).normalize();
        this.setWorld('head', new Q().slerp(dq, 0.7).multiply(this.R0));
      } else this.setWorld('head', this.R0.clone());
    }
    this.snap = false;
    this.vrm.scene.updateMatrixWorld(true);
  }

  /**
   * Position-aware arm: the avatar's arms are not the signer's length, so pointing each bone the same way can put the
   * hands in the wrong place (e.g. hands that should be apart end up crossing). Here the wrist target is the signer's
   * wrist, measured from the shoulder and scaled to the avatar's arm length; the elbow is solved (two-bone IK) and bends
   * the same way as the signer's elbow.
   */
  reach(side, shS, elS, wrS) {
    const up = this.bones[`${side}UpperArm`], lo = this.bones[`${side}LowerArm`], ha = this.bones[`${side}Hand`];
    if (!up || !lo || !ha) return false;
    this.vrm.scene.updateMatrixWorld(true);
    const A = up.getWorldPosition(new V3()), B = lo.getWorldPosition(new V3()), C = ha.getWorldPosition(new V3());
    const Lu = A.distanceTo(B), Ll = B.distanceTo(C);
    const su = shS.distanceTo(elS), sl = elS.distanceTo(wrS);
    if (su < 1e-3 || sl < 1e-3) return false;
    const k = (Lu + Ll) / (su + sl);                            // signer -> avatar scale (this frame)
    const sv = wrS.clone().sub(shS);
    let target = A.clone().add(sv.clone().multiplyScalar(k));
    let d = target.distanceTo(A);
    if (d < 1e-4) return false;
    const u = target.clone().sub(A).divideScalar(d);
    d = Math.min(Math.max(d, Math.abs(Lu - Ll) + 1e-3), Lu + Ll - 1e-3);
    target = A.clone().add(u.clone().multiplyScalar(d));
    const a = (Lu * Lu - Ll * Ll + d * d) / (2 * d), h = Math.sqrt(Math.max(0, Lu * Lu - a * a));
    const sUnit = sv.clone().normalize();
    const pole = elS.clone().sub(shS); pole.sub(sUnit.clone().multiplyScalar(pole.dot(sUnit)));   // which way the elbow bends
    if (pole.lengthSq() < 1e-8) return false;
    pole.normalize(); pole.sub(u.clone().multiplyScalar(pole.dot(u))).normalize();
    const elbow = A.clone().add(u.clone().multiplyScalar(a)).add(pole.multiplyScalar(h));
    this.aim(`${side}UpperArm`, elbow.clone().sub(A));
    this.aim(`${side}LowerArm`, target.clone().sub(elbow));
    return true;
  }

  applyHand(side, hand, pt, L) {
    const hn = `${side}Hand`;
    const wr = pt(L ? P.lWr : P.rWr);
    if (!hand) {
      // hand missing: aim the hand from the body pose (index/pinky points) and relax the fingers
      const idx = pt(L ? P.lIdx : P.rIdx), pk = pt(L ? P.lPinky : P.rPinky);
      const mid = idx.clone().add(pk).multiplyScalar(0.5).sub(wr);
      this.aim(hn, mid);
      this.relaxFingers(side);
      return;
    }
    const w = (i) => mp(hand, i * 3);
    const dir = w(9).sub(w(0));                         // wrist -> middle finger base
    const qa = this.aim(hn, dir, false);
    // roll: make the palm normal match
    const nTarget = new V3().crossVectors(w(5).sub(w(0)), w(17).sub(w(0)));   // back of hand for LEFT hand
    if (!L) nTarget.negate();
    if (qa && nTarget.lengthSq() > 1e-10) {
      const axis = dir.clone().normalize();
      const nNow = new V3(0, 1, 0).applyQuaternion(qa.clone().multiply(this.R0inv)); // rest back-normal is +y
      const pa = nNow.clone().sub(axis.clone().multiplyScalar(nNow.dot(axis))).normalize();
      const pb = nTarget.clone().sub(axis.clone().multiplyScalar(nTarget.dot(axis))).normalize();
      let ang = Math.acos(THREE.MathUtils.clamp(pa.dot(pb), -1, 1));
      if (new V3().crossVectors(pa, pb).dot(axis) < 0) ang = -ang;
      const roll = new Q().setFromAxisAngle(axis, ang);
      this.setWorld(hn, roll.multiply(qa));
    } else if (qa) this.setWorld(hn, qa);
    // fingers
    for (const f of Object.keys(FINGERS)) {
      const ids = FINGERS[f];
      this.aim(`${side}${f}Proximal`, w(ids[1]).sub(w(ids[0])));
      this.aim(`${side}${f}Intermediate`, w(ids[2]).sub(w(ids[1])));
      this.aim(`${side}${f}Distal`, w(ids[3]).sub(w(ids[2])));
    }
    this.aim(`${side}ThumbMetacarpal`, w(THUMB[1]).sub(w(THUMB[0])));
    this.aim(`${side}ThumbProximal`, w(THUMB[2]).sub(w(THUMB[1])));
    this.aim(`${side}ThumbDistal`, w(THUMB[3]).sub(w(THUMB[2])));
  }

  relaxFingers(side) {
    for (const n of Object.keys(this.bones)) {
      if (n.startsWith(side) && /Proximal|Intermediate|Distal|Metacarpal/.test(n))
        this.drive(n, new Q());
    }
  }

  // ---- face ----------------------------------------------------------------------
  findMorphs() {
    // Morph targets come without names in three.js; the names live in the glTF file (primitive.extras.targetNames).
    const map = {};      // short name (e.g. "BRW_Surprised") -> [{mesh, index}]
    const json = this.parser?.json;
    this.vrm.scene.traverse((o) => {
      if (!(o.isMesh && o.morphTargetInfluences?.length)) return;
      const assoc = this.parser?.associations?.get(o);
      let names = null;
      if (assoc && json?.meshes?.[assoc.meshes]) {
        const m = json.meshes[assoc.meshes];
        names = m.primitives?.[assoc.primitives ?? 0]?.extras?.targetNames || m.extras?.targetNames;
      }
      if (!names) names = Object.keys(o.morphTargetDictionary || {});
      names.forEach((full, idx) => {
        const m = full.match(/Fcl_([A-Za-z]+_[A-Za-z0-9]+)/);
        (map[m ? m[1] : full] ||= []).push({ mesh: o, index: idx });
      });
    });
    return map;
  }
  setMorph(key, v, k = 0.6) {
    const list = this.morphs[key];
    if (!list) return false;
    this.mv ||= {};
    const cur = this.mv[key] ?? 0;
    const val = THREE.MathUtils.clamp(cur + (v - cur) * k, 0, 1);   // light smoothing so the face does not flicker
    this.mv[key] = val;
    for (const { mesh, index } of list) mesh.morphTargetInfluences[index] = val;
    return true;
  }
  /** blendshape scores -> VRoid morph targets. Call AFTER vrm.update(). */
  applyFace(values, keys, opts = {}) {
    const g = (n) => values[keys.indexOf(n)] ?? 0;
    const blinkL = g('eyeBlinkLeft'), blinkR = g('eyeBlinkRight');
    const open = g('jawOpen'), funnel = g('mouthFunnel'), pucker = g('mouthPucker');
    const smile = (g('mouthSmileLeft') + g('mouthSmileRight')) / 2;
    const frown = (g('mouthFrownLeft') + g('mouthFrownRight')) / 2;
    const stretch = (g('mouthStretchLeft') + g('mouthStretchRight')) / 2;
    const browUp = Math.max(g('browInnerUp'), (g('browOuterUpLeft') + g('browOuterUpRight')) / 2);
    const browDown = (g('browDownLeft') + g('browDownRight')) / 2;
    const gain = opts.gain ?? 1.4;
    // eyes
    if (this.morphs.EYE_Close_L) {            // some models have separate left/right blink shapes
      this.setMorph('EYE_Close_L', Math.min(1, blinkL * 1.2));
      this.setMorph('EYE_Close_R', Math.min(1, blinkR * 1.2));
    } else {
      this.setMorph('EYE_Close', Math.min(1, ((blinkL + blinkR) / 2) * 1.3));
    }
    this.setMorph('EYE_Surprised', Math.min(1, ((g('eyeWideLeft') + g('eyeWideRight')) / 2) * 1.5));
    // mouth: open + rounded vowels + smile/frown
    this.setMorph('MTH_A', Math.min(1, open * 1.5 * (1 - 0.5 * funnel)));
    this.setMorph('MTH_O', Math.min(1, funnel * 1.2));
    this.setMorph('MTH_U', Math.min(1, pucker * 1.2));
    this.setMorph('MTH_E', Math.min(1, stretch * 0.8));
    this.setMorph('MTH_Fun', Math.min(1, smile * gain * (1 - open)));
    this.setMorph('MTH_Joy', Math.min(1, smile * gain * open));
    this.setMorph('MTH_Sorrow', Math.min(1, frown * gain));
    // eyebrows (they matter in sign language: questions, "no", emphasis)
    this.setMorph('BRW_Surprised', Math.min(1, browUp * gain * 1.2), 0.3);
    this.setMorph('BRW_Angry', Math.min(1, browDown * gain * 1.2), 0.3);
    this.setMorph('BRW_Sorrow', Math.min(1, g('browInnerUp') * 0.6), 0.3);
  }

  // ---- misc ------------------------------------------------------------------------
  neutral() {
    // relaxed arms-down pose
    for (const s of ['left', 'right']) {
      this.aim(`${s}UpperArm`, new V3(s === 'left' ? 0.12 : -0.12, -1, 0));
      this.aim(`${s}LowerArm`, new V3(s === 'left' ? 0.08 : -0.08, -1, 0.1));
    }
    this.vrm.scene.updateMatrixWorld(true);
  }

  /** manual finger test: bend the right index finger (0..1). Used by avatar.html */
  bendFinger(side, finger, amount) {
    const sgn = side === 'left' ? 1 : -1;
    for (const [i, part] of ['Proximal', 'Intermediate', 'Distal'].entries()) {
      const b = this.bones[`${side}${finger}${part}`];
      if (!b) continue;
      // rest hand points along +x (left) / -x (right); fingers curl downward -> rotate about z
      b.quaternion.setFromAxisAngle(new V3(0, 0, 1), -sgn * amount * (1.3 - i * 0.2));
    }
  }
  smile(v) { this.setMorph('MTH_Fun', v); this.setMorph('EYE_Joy', v * 0.0); this.setMorph('BRW_Fun', v); this.setMorph('BRW_Joy', v * 0.0); }
  update(dt) { this.vrm.update(dt); }
}

// ---- scene helper ----------------------------------------------------------------------------
export function makeStage(canvas, { fov = 28 } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xe9eef5);
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 20);
  camera.position.set(0, 1.18, 2.75);
  camera.lookAt(0, 1.12, 0);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8899aa, 1.3));
  const key = new THREE.DirectionalLight(0xffffff, 1.9); key.position.set(1.2, 2.2, 2.5); scene.add(key);
  const fill = new THREE.DirectionalLight(0xbfd4ff, 0.7); fill.position.set(-2, 1.2, 1.5); scene.add(fill);
  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  };
  window.addEventListener('resize', resize); resize();
  return { renderer, scene, camera, resize };
}

/** Point the camera at the avatar's upper body, whatever its height (waist up, hands included). */
export function frameAvatar(avatar, camera, { pad = 1.25 } = {}) {
  avatar.vrm.scene.updateMatrixWorld(true);
  const y = (n) => avatar.bones[n]?.getWorldPosition(new V3()).y ?? avatar.h.getNormalizedBoneNode(n).getWorldPosition(new V3()).y;
  const head = y('head'), hips = y('hips');
  const top = head + (head - hips) * 0.5, bottom = hips - (head - hips) * 0.12;
  const h = (top - bottom) * pad, cy = (top + bottom) / 2;
  const dist = (h / 2) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  camera.position.set(0, cy, dist);
  camera.lookAt(0, cy, 0);
}

export { THREE };
