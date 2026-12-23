/* ======================= 🧥 Dressing the hero: real cloth, and everything that moves on them ======================= */
// The base body is a CC0 VRoid sample. What makes them *this* mage is built in code: the cloth and its wind here, the design itself in outfit.js.
const hero = { on: false, parts: [], cloths: [], crystals: [], gem: [], glow: [], tails: [], dyed: {}, halo: null, hy: 1.69, w: 1, k: 1, waistZ: 0, flare: null, capeMat: null, blinkT: 3, exprK: 0, irises: [] };

/* ---- cloth: a small Verlet grid pinned to the chest or hips ---- */
class Cloth {
  constructor(cols, rows, rest, bone, mats, gap = null) {   // gap: [from, to] across the width left open
    Object.assign(this, { cols, rows, bone }); const n = cols * rows;
    this.p = new Float32Array(n * 3); this.q = new Float32Array(n * 3); this.home = []; this.links = []; this.acc = 0;
    const inv = bone.matrixWorld.clone().invert(), uv = [], idx = [], at = (i, j) => j * cols + i;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const w = charRoot.localToWorld(rest(i / (cols - 1), j / (rows - 1))); this.home.push(w.clone().applyMatrix4(inv)); this.p.set([w.x, w.y, w.z], at(i, j) * 3); uv.push(i / (cols - 1), 1 - j / (rows - 1)); }
    this.q.set(this.p);
    const link = (a, b, k) => { const d = Math.hypot(...[0, 1, 2].map((c) => this.p[a * 3 + c] - this.p[b * 3 + c])); this.links.push(a, b, d, k); };
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      if (i < cols - 1) link(at(i, j), at(i + 1, j), 0.9); if (j < rows - 1) link(at(i, j), at(i, j + 1), 1);
      if (i < cols - 1 && j < rows - 1) { link(at(i, j), at(i + 1, j + 1), 0.3); link(at(i + 1, j), at(i, j + 1), 0.3); const a = at(i, j), b = at(i + 1, j), c = at(i, j + 1), d = at(i + 1, j + 1), u = (i + 0.5) / (cols - 1); if (!gap || u < gap[0] || u > gap[1]) idx.push(a, c, b, b, c, d); }
      if (j < rows - 2) link(at(i, j), at(i, j + 2), 0.25); if (i < cols - 2) link(at(i, j), at(i + 2, j), 0.2);
    }
    const g = this.geo = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    this.meshes = mats.map((m) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.castShadow = m === mats[0]; scene.add(o); return o; });
  }
  sew(a, b) { for (let j = 1; j < this.rows; j++) { const i = (j * this.cols + a) * 3, k = (j * this.cols + b) * 3; this.links.push(i / 3, k / 3, Math.hypot(this.p[i] - this.p[k], this.p[i + 1] - this.p[k + 1], this.p[i + 2] - this.p[k + 2]), 1); } }   // join two columns, so a wrap stays closed
  reset() { const v = tmpV; this.home.forEach((h, i) => { v.copy(h).applyMatrix4(this.bone.matrixWorld); this.p.set([v.x, v.y, v.z], i * 3); }); this.q.set(this.p); }
  update(rawDt, t, wind) {
    const { p, q, cols, rows, links } = this, M = this.bone.matrixWorld;
    tmpV.copy(this.home[0]).applyMatrix4(M); if (Math.hypot(tmpV.x - p[0], tmpV.z - p[2]) > 1.6) this.reset();
    { const c = charRoot.position, dx = c.x - (this.cx ?? c.x), dz = c.z - (this.cz ?? c.z), l = Math.hypot(dx, dz), free = 8 * rawDt; this.cx = c.x; this.cz = c.z; if (l > free) { const f = 1 - free / l; for (let i = cols * 3; i < p.length; i += 3) { p[i] += dx * f; q[i] += dx * f; p[i + 2] += dz * f; q[i + 2] += dz * f; } } }   // a dodge is faster than cloth can follow: beyond running speed it is carried along
    this.acc = Math.min(this.acc + rawDt, 0.05); const h = 1 / 60;
    while (this.acc >= h) {
      this.acc -= h;
      for (let i = cols; i < p.length / 3; i++) {
        const k = i * 3, v = Math.floor(i / cols) / (rows - 1); wind(tmpV, p[k], p[k + 1], p[k + 2], v, t);
        for (let c = 0; c < 3; c++) { const cur = p[k + c], vel = (cur - q[k + c]) * 0.965; q[k + c] = cur; p[k + c] = cur + clamp(vel, -0.12, 0.12) + tmpV.getComponent(c) * h * h; }
      }
      for (let i = 0; i < cols; i++) { tmpV.copy(this.home[i]).applyMatrix4(M); p[i * 3] = q[i * 3] = tmpV.x; p[i * 3 + 1] = q[i * 3 + 1] = tmpV.y; p[i * 3 + 2] = q[i * 3 + 2] = tmpV.z; }
      for (let it = 0; it < 4; it++) {
        for (let l = 0; l < links.length; l += 4) {
          const a = links[l] * 3, b = links[l + 1] * 3, dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
          const wa = a < cols * 3 ? 0 : 1, wb = b < cols * 3 ? 0 : 1, s = (d - links[l + 2]) / d * links[l + 3] / (wa + wb || 1);
          p[a] += dx * s * wa; p[a + 1] += dy * s * wa; p[a + 2] += dz * s * wa; p[b] -= dx * s * wb; p[b + 1] -= dy * s * wb; p[b + 2] -= dz * s * wb;
        }
        if (it & 1) { if (this.around) this.encircle(); this.collide(); }   // twice in four passes is enough to keep it off the skin
      }
    }
    this.geo.attributes.position.needsUpdate = true; this.geo.computeVertexNormals();
  }
  // a skirt stays around its wearer: every column keeps to its own side of the hips, so a leg can never end up outside it
  encircle() {
    const { p, cols, around } = this; let cx = 0, cz = 0; for (let i = 0; i < cols; i++) { cx += p[i * 3] / cols; cz += p[i * 3 + 2] / cols; }
    for (let i = 0; i < cols; i++) { let dx = p[i * 3] - cx, dz = p[i * 3 + 2] - cz; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; for (let k = (i + cols) * 3; k < p.length; k += cols * 3) { const s = around - (p[k] - cx) * dx - (p[k + 2] - cz) * dz; if (s > 0) { p[k] += dx * s; p[k + 2] += dz * s; } } }
  }
  collide() {   // keep the cloth outside an egg-shaped body and the two thighs
    const p = this.p, c = charRoot.position, yaw = charRoot.rotation.y, cs = Math.cos(yaw), sn = Math.sin(yaw), f = this.fat || 0, w = hero.w, oz = hero.waistZ, over = this.over ? hero.flare : null;   // over: worn on top of the skirt, so kept outside its flare
    for (let k = this.cols * 3; k < p.length; k += 3) {
      const dx = p[k] - c.x, dz = p[k + 2] - c.z, y = p[k + 1] - c.y; let x = cs * dx - sn * dz, z = sn * dx + cs * dz - oz;
      const sk = over ? over(y) + 0.012 : 0, rx = Math.max(sk, 0.155 * w + f + 0.03 * (1.4 * hero.k - y)), rz = Math.max(sk * 0.94, 0.118 * w + f + 0.05 * Math.max(0, 1.2 * hero.k - y)), e = (x / rx) ** 2 + (z / rz) ** 2;
      if (e < 1) { const s = 1 / Math.sqrt(e || 1e-4); x *= s; z = z * s + oz; p[k] = c.x + cs * x + sn * z; p[k + 2] = c.z - sn * x + cs * z; }
      for (const L of hero.legs) { const ax = L.a.x, ay = L.a.y, az = L.a.z, bx = L.b.x - ax, by = L.b.y - ay, bz = L.b.z - az, tt = clamp(((p[k] - ax) * bx + (p[k + 1] - ay) * by + (p[k + 2] - az) * bz) / L.len2, 0, 1); const ex = p[k] - ax - bx * tt, ey = p[k + 1] - ay - by * tt, ez = p[k + 2] - az - bz * tt, d = Math.sqrt(ex * ex + ey * ey + ez * ez), R = (0.095 + 0.022 * tt) * w + f * 0.5; if (d < R && d > 1e-5) { const s = R / d; p[k] = ax + bx * tt + ex * s; p[k + 1] = ay + by * tt + ey * s; p[k + 2] = az + bz * tt + ez * s; } }
      if (this.arm) for (const L of this.arm) { const ax = L.a.x, ay = L.a.y, az = L.a.z, bx = L.b.x - ax, by = L.b.y - ay, bz = L.b.z - az, tt = clamp(((p[k] - ax) * bx + (p[k + 1] - ay) * by + (p[k + 2] - az) * bz) / L.len2, 0, 1.5), ex = p[k] - ax - bx * tt, ey = p[k + 1] - ay - by * tt, ez = p[k + 2] - az - bz * tt, d = Math.sqrt(ex * ex + ey * ey + ez * ez); if (d < L.R && d > 1e-5) { const s = L.R / d; p[k] = ax + bx * tt + ex * s; p[k + 1] = ay + by * tt + ey * s; p[k + 2] = az + bz * tt + ez * s; } }   // a sleeve drapes over the arm inside it
      const gy = c.y + 0.04; if (p[k + 1] < gy) p[k + 1] = gy;
    }
  }
  dispose() { this.meshes.forEach((m) => scene.remove(m)); this.geo.dispose(); }
}

// like wrapGeo, but between two angles (0 = back, +/-PI = front, positive = the right side)
function arcGeo(rings, a0, a1, seg, frontDrop = 0) {
  const pos = [], uv = [], idx = []; rings.forEach(([y, rx, rz, oz = 0], j) => { for (let i = 0; i <= seg; i++) { const a = a0 + (a1 - a0) * i / seg, front = Math.max(0, -Math.cos(a)); pos.push(Math.sin(a) * rx, y - front * frontDrop * j / (rings.length - 1), Math.cos(a) * rz + oz); uv.push(i / seg, 1 - j / (rings.length - 1)); } });
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + seg + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// a surface wrapped around the body: rings of [y, rx, rz, z offset], open by `gap` radians at the front
function wrapGeo(rings, gap, seg = 40, frontDrop = 0) {
  const pos = [], uv = [], idx = [];
  rings.forEach(([y, rx, rz, oz = 0], j) => { for (let i = 0; i <= seg; i++) { const a = -Math.PI + gap + (Math.PI * 2 - gap * 2) * i / seg, front = Math.max(0, -Math.cos(a)); pos.push(Math.sin(a) * rx, y - front * frontDrop * j / (rings.length - 1), Math.cos(a) * rz + oz); uv.push(i / seg, 1 - j / (rings.length - 1)); } });
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + seg + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// parent a mesh to a bone while keeping the place it was modelled at (character space)
function pinTo(bone, mesh) { charRoot.add(mesh); charRoot.updateMatrixWorld(true); bone.attach(mesh); hero.parts.push(mesh); return mesh; }

// the wind on the cape: a lazy breeze, an updraft while mana gathers, and a hard blast when a spell leaves the hand
const _wR = new THREE.Vector3(), _wB = new THREE.Vector3();
function capeWind(out, x, y, z, v, t) {
  const o = overcharge, up = charge * 4 + o * 9 + (cine.t >= 0 ? 7 : 0), fl = 1 + charge * 1.5 + o * 3;
  const sway = Math.sin(t * 1.6 + y * 2.2) * 1.3 + Math.sin(t * 5.3 * fl * 0.6 + x * 7 + y * 4) * 0.9 * fl, back = 1.3 + Math.sin(t * 2.1 + x * 5 - y * 3) * 1.3 + recoil * 26 + o * 3 + charge * 1.5;
  return out.copy(_wR).multiplyScalar(sway * v * 1.4).addScaledVector(_wB, back * v).setY(out.y + -7 + up * v * (0.6 + 0.4 * Math.sin(t * 9 + x * 9))).addScaledVector(FX.gust, v);
}
const _gemC = new THREE.Color();
// a set jaw and lowered brows: the default face has separate brow and eye shapes, so the mouth can stay calm
function setGlare(v, k) {
  if (hero.glareOf !== v) { hero.glareOf = v; hero.glare = []; v.scene.traverse((o) => { const d = o.morphTargetDictionary; if (d) for (const n in d) { const w = /BRW_Angry$/.test(n) ? 1 : /EYE_Angry$/.test(n) ? 0.55 : /MTH_Down$/.test(n) ? 0.35 : 0; if (w) hero.glare.push([o.morphTargetInfluences, d[n], w]); } }); }
  if (hero.glare.length) for (const [a, i, w] of hero.glare) a[i] = w * k; else v.expressionManager?.setValue('angry', k * 0.7);
}
function updateHero(rawDt, dt) {
  const v = vrmState.vrm; if (!v || !hero.on) return;
  updateAnime(rawDt); const t = performance.now() * 0.001, pal = PAL[ELEM_IDS[elem]], third = viewMode === 'third' || cine.t >= 0 || editorOpen;
  // the ring closes while mana gathers; the charm in use rises over the shoulder, the others wait on the ring
  const glow = 0.3 + charge * 1.2 + overcharge * 2.2 + (cine.t >= 0 ? 2 : 0) + 0.1 * Math.sin(t * 2.4); _gemC.copy(pal.body).lerp(pal.hot, 0.45);
  if (hero.halo) { const U = hero.halo.material.uniforms, s = 1.02 + overcharge * 0.2 + recoil * 0.12; U.uTime.value = t; U.uK.value += (clamp(charge + overcharge * 0.5, 0, 1) - U.uK.value) * Math.min(1, rawDt * 7); U.uGlow.value = clamp(0.12 + charge * 0.55 + overcharge * 0.7, 0, 1.4); U.uBody.value.copy(pal.body); U.uHot.value.copy(pal.hot);
    hero.halo.position.lerp(tmpV.set(-move.lag * 0.12, hero.hy + Math.sin(t * 1.3) * 0.012, 0.4), Math.min(1, rawDt * 10)); hero.halo.scale.setScalar(s); hero.halo.rotation.z = -t * 0.12 - overcharge * t * 0.5; hero.halo.visible = third; }
  hero.crystals.forEach((c) => {
    const on = c.i === elem ? 1 : 0, a = [2.5, 0.62, 3.35, -0.2][c.i]; c.k += (on - c.k) * Math.min(1, rawDt * 8); const r = 0.5 + overcharge * 0.1, x = Math.cos(a) * r, y = hero.hy - 0.01 + Math.sin(a) * r * 0.8 + Math.sin(t * 1.7 + c.i * 1.6) * 0.02;
    c.m.position.lerp(tmpV.set(x + (0.5 - 0.22 * charge - x) * c.k, y + (hero.hy + 0.31 + 0.2 * charge - y) * c.k, 0.42 - 0.06 * c.k), Math.min(1, rawDt * 9)); c.m.rotation.set(-0.1, Math.sin(t * 1.1 + c.i) * 0.3 * (1 - c.k), -Math.cos(a) * 0.35 * (1 - c.k) + Math.sin(t * 2.3 + c.i) * 0.05 - 0.12 * c.k); c.m.scale.setScalar(0.8 + c.k * 0.5 + c.k * charge * 0.12);
    c.m.material.uniforms.uEm.value.copy(PAL[ELEM_IDS[c.i]].body).lerp(PAL[ELEM_IDS[c.i]].hot, 0.3).multiplyScalar(c.k * (1.1 + charge * 0.6 + 0.3 * Math.sin(t * 5)) + 0.25); c.m.visible = third;
  });
  // the writing in the ink takes the colour of the element, brighter with the charge
  hero.glow.forEach((m) => m.uniforms.uEm.value.copy(_gemC).multiplyScalar(Math.min(glow, 1.7))); hero.gem.forEach((g) => g.material.color.copy(_gemC).multiplyScalar(0.7 + glow * 0.6)); ANI.glyph.value.copy(_gemC).multiplyScalar(0.35 + Math.min(glow, 2) * 0.9);
  hero.parts.forEach((p) => { if (!hero.crystals.some((c) => c.m === p)) p.visible = third; });
  for (const m of hero.irises) if (m.emissive) { m.emissive.copy(pal.body); m.emissiveIntensity = clamp(overcharge * 0.45 + (cine.t >= 0 ? 0.45 : 0), 0, 0.45); }
  // a soft key light on the face whenever the camera looks at the hero from the front
  const front = phase === 'menu' || editorOpen || ((cine.t >= 0 && cine.t < SHOT_FACE || hound.poseT > 0.1) && viewMode === 'third'), near = cine.t >= 0 || hound.poseT > 0;
  if (front && !hero.key) { hero.key = getLight(); if (hero.key) hero.key.color.set(0xffe2d0); } else if (!front && hero.key) { freeLight(hero.key); hero.key = null; }
  if (hero.key) { const c = charRoot.position; hero.key.position.set(near ? camera.position.x : c.x + 1.3, c.y + 2.1, near ? camera.position.z : c.z - 2.2); hero.key.intensity = 16; }
  // cloth
  if (hero.cloths.length) {
    for (const L of hero.legs) { L.na.getWorldPosition(L.a); L.nb.getWorldPosition(L.b); L.len2 = Math.max(1e-4, L.a.distanceToSquared(L.b)); }
    _wR.set(1, 0, 0).applyQuaternion(charRoot.quaternion); _wB.set(0, 0, 1).applyQuaternion(charRoot.quaternion); const wind = (o, x, y, z, vv, tt) => capeWind(o.set(0, 0, 0), x, y, z, vv, tt);
    for (const T of hero.tails) { T.meshes.forEach((m) => { m.visible = third; }); if (third) T.update(rawDt, t, wind); T.fat += (overcharge * 0.25 - T.fat) * Math.min(1, rawDt * 6); if (third && charge > 0.3 && Math.random() < rawDt * 26 * charge / hero.tails.length) { const p = T.tip; worldFX.spawn(p.x, p.y, p.z, rand(-0.3, 0.3), rand(-0.2, 0.5), rand(-0.3, 0.3), rand(0.4, 0.8), rand(0.025, 0.06), pal.hot, pal.body, -1.2, 1.5); } }
    for (const c of hero.cloths) { c.meshes.forEach((m) => { m.visible = third; }); if (third && c.arm) for (const L of c.arm) { L.na.getWorldPosition(L.a); L.nb.getWorldPosition(L.b); L.len2 = Math.max(1e-4, L.a.distanceToSquared(L.b)); } if (third) c.update(rawDt, t, c.calm ? (o, x, y, z, vv, tt) => { wind(o, x, y, z, vv, tt); o.x *= c.calm; o.z *= c.calm; o.y = -7 + (o.y + 7) * c.calm; } : wind); }
  }
  // face: blink now and then, glare while casting
  const em = v.expressionManager; if (em) {
    hero.blinkT -= rawDt; if (hero.blinkT < -0.14) hero.blinkT = rand(2.2, 5.5); hero.exprK += ((phase === 'menu' ? 0.3 : charge > 0.4 || cine.t >= 0 || hound.poseT > 0 ? 1 : 0) - hero.exprK) * Math.min(1, rawDt * 9);
    em.setValue('blink', cine.t < 0 && hero.blinkT < 0 ? Math.sin(clamp(-hero.blinkT / 0.14, 0, 1) * Math.PI) * (1 - hero.exprK) : 0); setGlare(v, hero.exprK);
  }
}

/* ---- the VRoid hair comes as ~80 separate meshes: weld them per material (saves well over 100 draws a frame) ---- */
function mergeHair(vrm) {
  const groups = new Map();
  vrm.scene.traverse((o) => { if (!o.isSkinnedMesh) return; const mats = Array.isArray(o.material) ? o.material : [o.material]; if (!/_HAIR/i.test(mats[0].name || '')) return; const key = mats[0].uuid + o.skeleton.uuid; if (!groups.has(key)) groups.set(key, []); groups.get(key).push(o); });
  for (const list of groups.values()) {
    if (list.length < 2) continue; const names = Object.keys(list[0].geometry.attributes).filter((n) => list.every((o) => o.geometry.attributes[n]));
    const geos = list.map((o) => { const g = new THREE.BufferGeometry(); for (const n of names) g.setAttribute(n, o.geometry.attributes[n]); g.setIndex(o.geometry.index); return g; });
    let g = null; try { g = mergeGeometries(geos, false); } catch (e) { console.warn('hair merge skipped', e); } if (!g) continue;
    const first = list[0], mat = first.material, m = new THREE.SkinnedMesh(g, mat); if (Array.isArray(mat)) mat.forEach((_, i) => g.addGroup(0, Infinity, i));
    m.name = 'HairMerged'; m.bind(first.skeleton, first.bindMatrix); m.position.copy(first.position); m.quaternion.copy(first.quaternion); m.scale.copy(first.scale); first.parent.add(m);
    for (const a of vrm.firstPerson?.meshAnnotations || []) { const n = a.meshes.length; a.meshes = a.meshes.filter((x) => !list.includes(x)); if (a.meshes.length !== n) a.meshes.push(m); }
    list.forEach((o) => o.removeFromParent());
  }
}

/* ---- the cut-in portrait: the hero's face drawn once, up close, on a transparent background ---- */
function renderPortrait() {
  const v = vrmState.vrm; if (!v) return; const W = 1280, H = 460, target = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }), stage = new THREE.Scene(), cam = new THREE.PerspectiveCamera(10.5, W / H, 0.05, 10), yaw = charRoot.rotation.y;
  const em = v.expressionManager; setGlare(v, 0.75); em?.setValue('blink', 0); charRoot.rotation.y = 0; for (const m of hero.irises) if (m.emissive) m.emissiveIntensity = 0; v.update(0); charRoot.updateMatrixWorld(true);
  const parent = charRoot.parent; for (const T of hero.tails) { T.reset(); T.shape(); stage.add(...T.meshes); } stage.add(charRoot, new THREE.HemisphereLight(0xffe6dc, 0x6a4a80, 1.5)); const key = new THREE.DirectionalLight(0xfff0e0, 2.6), rim = new THREE.DirectionalLight(0x7aa0ff, 2.2), c = charRoot.position; key.position.set(c.x - 2, c.y + 3, c.z - 4); rim.position.set(c.x + 4, c.y + 2, c.z + 1); key.target = rim.target = charRoot; stage.add(key, rim);
  const h = vrmState.rig.B('head').getWorldPosition(new THREE.Vector3()); cam.position.set(h.x + 0.5, h.y + 0.0, h.z - 1.32); cam.lookAt(h.x + 0.01, h.y + 0.062, h.z - 0.02); cam.rotateZ(0.06);
  updateAnime(0, cam, true); cam.layers.enable(v.firstPerson?.thirdPersonOnlyLayer ?? 10); const hide = [...hero.crystals.map((x) => x.m), hero.halo, handPivot].filter(Boolean), vis = hide.map((o) => o.visible); hide.forEach((o) => { o.visible = false; });
  const oldT = renderer.getRenderTarget(), oldA = renderer.getClearAlpha(); renderer.setClearAlpha(0); renderer.setRenderTarget(target); renderer.clear(); renderer.render(stage, cam);
  const px = new Uint16Array(W * H * 4); renderer.readRenderTargetPixels(target, 0, 0, W, H, px); renderer.setRenderTarget(oldT); renderer.setClearAlpha(oldA); hide.forEach((o, i) => { o.visible = vis[i]; }); parent.add(charRoot); charRoot.rotation.y = yaw; charRoot.updateMatrixWorld(true); for (const T of hero.tails) { scene.add(...T.meshes); T.reset(); T.shape(); } setGlare(v, 0); target.dispose();
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), im = g.createImageData(W, H), half = THREE.DataUtils.fromHalfFloat, lut = new Map(), enc = (u) => { let r = lut.get(u); if (r === undefined) { const x = clamp(half(u), 0, 1); r = Math.round(255 * (x < 0.0031308 ? x * 12.92 : 1.055 * Math.pow(x, 1 / 2.4) - 0.055)); lut.set(u, r); } return r; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const s = ((H - 1 - y) * W + x) * 4, d = (y * W + x) * 4; im.data[d] = enc(px[s]); im.data[d + 1] = enc(px[s + 1]); im.data[d + 2] = enc(px[s + 2]); im.data[d + 3] = clamp(half(px[s + 3]), 0, 1) * 255; }
  g.putImageData(im, 0, 0); heroPortrait = cv;
  const f = $('hudFace'), x = f.getContext('2d'); x.clearRect(0, 0, f.width, f.height); x.drawImage(cv, W / 2 - H * 0.54, H * 0.02, H * 0.98, H * 0.98, 0, 0, f.width, f.height);
}
