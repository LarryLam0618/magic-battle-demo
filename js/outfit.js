/* ======================= 🖌️ The outfit: a mage who is their own brush ======================= */
// One idea runs through the whole figure: everything white ends dipped in ink. The hair is tied into a writing brush, the half cloak and the hanging
// sleeve soak up ink from the hem, and the casting arm has been in the inkwell up to the shoulder. Three colours (paper, ink, seal red) leave the
// fourth, the light of the current element, to the ink itself. All of it is original and drawn here in code.
const PAPER = '#f5eddd', INKY = '#1a1723', SEAL = '#cf3c22', GILT = '#d8a545';
const _oh = (n) => { const s = Math.sin(n * 12.9898) * 43758.5453; return s - Math.floor(s); };
const cloth2d = (w, h) => { const [c, g] = mk2d(w, h), [ce, e] = mk2d(w, h); e.fillStyle = '#000'; e.fillRect(0, 0, w, h); return { w, h, c, g, ce, e }; };
const asTex = (cv) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const bristle = (u, seed, fine = 150) => 0.45 * Math.sin(u * 7.1 + seed) + 0.28 * Math.sin(u * 17.3 + seed * 2.1) + 0.2 * Math.sin(u * 43 + seed * 3.7) + (_oh(Math.floor(u * fine) + seed * 7) - 0.5) * 0.95;
// ink drawn up from the lower edge in bristle-wide streaks, a paler wash ahead of it, and a line of light where the two meet
function dipInk(T, y0, amp, seed, drops = 26) {
  const { w, h, g, e } = T, st = Math.max(2, Math.round(w / 260)); for (let x = 0; x < w; x += st) { const u = x / w, y = h * (y0 + amp * bristle(u, seed)), wash = h * amp * (0.25 + 0.9 * _oh(x + seed)); g.fillStyle = 'rgba(58,52,78,0.32)'; g.fillRect(x, y - wash, st, wash); g.fillStyle = INKY; g.fillRect(x, y, st, h - y); e.fillStyle = '#fff'; e.fillRect(x, y - 2, st, 3 + h * 0.006); }
  g.fillStyle = INKY; for (let i = 0; i < drops; i++) { const x = _oh(i + seed) * w, y = h * (y0 - amp - _oh(i * 3 + seed) * 0.22), r = (0.0015 + _oh(i * 7 + seed) ** 4 * 0.014) * w; g.beginPath(); g.ellipse(x, y, r, r * (1 + _oh(i * 5) * 0.8), 0, 0, 7); g.fill(); }
}
// an invented script: a few strokes per sign
function scribe(cx, x, y, s, seed) { cx.save(); cx.translate(x, y); cx.lineCap = 'round'; for (let k = 0; k < 4 + _oh(seed) * 2; k++) { const a = Math.floor(_oh(seed + k * 3.1) * 4) * Math.PI / 4, px = (_oh(seed + k * 1.7) - 0.5) * s * 0.7, py = (_oh(seed + k * 2.3) - 0.5) * s * 0.8, l = s * (0.2 + _oh(seed + k) * 0.3); cx.lineWidth = s * (0.07 + _oh(seed + k * 5) * 0.09); cx.beginPath(); cx.moveTo(px - Math.cos(a) * l, py - Math.sin(a) * l); cx.quadraticCurveTo(px + s * 0.06, py - s * 0.05, px + Math.cos(a) * l, py + Math.sin(a) * l); cx.stroke(); } cx.restore(); }
function sealMark(g, x, y, s) { g.fillStyle = SEAL; g.beginPath(); g.roundRect(x - s / 2, y - s / 2, s, s, s * 0.12); g.fill(); g.strokeStyle = PAPER; g.lineWidth = s * 0.075; g.beginPath(); g.arc(x, y, s * 0.27, -0.6, 4.4); g.stroke(); g.beginPath(); g.moveTo(x + s * 0.05, y - s * 0.34); g.lineTo(x - s * 0.04, y + s * 0.34); g.stroke(); }
const folds = (g, w, h, n, a, seed) => { for (let i = 0; i < n; i++) { const x = (i + 0.3 + _oh(i + seed) * 0.4) / n * w, d = w / n * (0.16 + _oh(i * 3 + seed) * 0.2); g.fillStyle = `rgba(150,132,168,${a})`; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + d, h); g.lineTo(x - d * 0.6, h); g.fill(); } };
// cut the lower edge into bristles
function fray(T, y0, amp, seed) { const { w, h, g } = T; g.globalCompositeOperation = 'destination-out'; for (let x = 0; x < w; x += 3) { const y = h * (y0 + amp * bristle(x / w, seed, 60)); g.fillRect(x, y, 3, h - y); } g.globalCompositeOperation = 'source-over'; }

function cloakTextures() {
  const T = cloth2d(1024, 1024), { w, h, g, e } = T; g.fillStyle = PAPER; g.fillRect(0, 0, w, h); folds(g, w, h, 9, 0.34, 3);
  for (const [y, a, s] of [[0.44, 0.13, 1], [0.5, 0.2, 5], [0.57, 0.3, 9]]) { g.fillStyle = `rgba(64,58,92,${a})`; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 8) { const u = x / w; g.lineTo(x, h * (y - 0.075 * Math.abs(Math.sin(u * 5 + s)) - 0.035 * Math.abs(Math.sin(u * 13 + s * 2)) - 0.012 * Math.sin(u * 40 + s))); } g.lineTo(w, h); g.fill(); }   // far hills in thin ink
  dipInk(T, 0.7, 0.07, 2); sealMark(g, w * 0.77, h * 0.34, 78);
  for (const cx of [g, e]) { cx.strokeStyle = cx === g ? '#3b3550' : '#fff'; for (let c = 0; c < 7; c++) for (let r = 0; r < 5; r++) if (_oh(c * 9 + r) > 0.22) scribe(cx, w * (0.1 + c * 0.135), h * (0.79 + r * 0.042), 34, c * 13 + r * 5); }   // the writing wakes up in the soaked part
  g.fillStyle = SEAL; g.fillRect(0, 0, 10, h); g.fillRect(w - 10, 0, 10, h); fray(T, 0.955, 0.035, 6);
  const L = cloth2d(256, 1024); L.g.fillStyle = '#fff'; L.g.fillRect(0, 0, 256, 1024); folds(L.g, 256, 1024, 7, 0.5, 8); return [asTex(T.c), asTex(T.ce), asTex(L.c)];
}
function mantleTextures() { const T = cloth2d(1024, 512), { w, h, g } = T; g.fillStyle = PAPER; g.fillRect(0, 0, w, h); folds(g, w, h, 8, 0.4, 5); dipInk(T, 0.8, 0.1, 11, 14); g.fillStyle = SEAL; g.fillRect(0, 0, w, 14); fray(T, 0.95, 0.045, 14); return [asTex(T.c), asTex(T.ce)]; }
function sleeveTextures() { const T = cloth2d(512, 512), { w, h, g } = T; g.fillStyle = PAPER; g.fillRect(0, 0, w, h); folds(g, w, h, 5, 0.4, 2); dipInk(T, 0.58, 0.1, 21, 12); g.fillStyle = SEAL; g.fillRect(0, 0, w, 16); fray(T, 0.94, 0.05, 4); return [asTex(T.c), asTex(T.ce)]; }
function skirtTexture() { const [c, g] = mk2d(1024, 256); g.fillStyle = '#262231'; g.fillRect(0, 0, 1024, 256); for (let i = 0; i < 26; i++) { g.fillStyle = 'rgba(10,8,18,0.55)'; g.beginPath(); const x = i / 26 * 1024; g.moveTo(x, 0); g.lineTo(x + 15, 256); g.lineTo(x - 7, 256); g.fill(); } g.fillStyle = SEAL; g.fillRect(0, 232, 1024, 9); g.fillStyle = PAPER; g.fillRect(0, 244, 1024, 12); return asTex(c); }
function stripTextures(seed) { const T = cloth2d(128, 768), { w, h, g, e } = T; g.fillStyle = PAPER; g.fillRect(0, 0, w, h); g.strokeStyle = SEAL; g.lineWidth = 5; g.strokeRect(9, 9, w - 18, h - 18); g.strokeStyle = INKY; e.strokeStyle = '#fff'; for (let i = 0; i < 9; i++) for (const cx of [g, e]) scribe(cx, w / 2, 66 + i * 70, 62, seed + i * 7); return [asTex(T.c), asTex(T.ce)]; }
function charmTextures(id) {
  const T = cloth2d(192, 384), { w, h, g, e } = T; g.fillStyle = PAPER; g.fillRect(0, 0, w, h); g.fillStyle = SEAL; g.fillRect(0, 0, w, 40); g.fillRect(0, h - 22, w, 22); g.lineWidth = 6; g.strokeStyle = SEAL; g.strokeRect(12, 52, w - 24, h - 86);
  for (const cx of [g, e]) { cx.save(); cx.translate(w / 2 - 66, 92); cx.scale(5.5, 5.5); cx.fillStyle = cx.strokeStyle = cx === g ? INKY : '#fff'; cx.lineWidth = 2; cx.lineCap = 'round'; for (const m of ICON[id].matchAll(/<path( class="(\w)")? d="([^"]+)"/g)) { const p = new Path2D(m[3]); if (m[2] === 's') cx.stroke(p); else if (m[2] !== 'k') cx.fill(p); } cx.restore(); cx.strokeStyle = cx === g ? INKY : '#fff'; for (let i = 0; i < 2; i++) scribe(cx, w / 2, 262 + i * 54, 44, id.length * 9 + i * 4); }
  return [asTex(T.c), asTex(T.ce)];
}

/* ---- the hair, tied into a brush: a chain of points hanging from the crown, wearing a tapered skin ---- */
class BrushTail {
  // root and out: where it starts and which way it leaves the head (character space); o: { n, len, k: thickness, girth, map: textures, clear: how far it keeps from the body, below: from which height down }
  constructor(bone, root, out, o = {}) {
    this.bone = bone; this.n = o.n || 11; this.len = o.len || 0.082; this.girth = o.girth || BrushTail.girth; this.clear = o.clear || 0.165; this.below = o.below || 1.62; const inv = bone.matrixWorld.clone().invert(), a = charRoot.localToWorld(root.clone()), b = charRoot.localToWorld(root.clone().addScaledVector(out, this.len)); this.home = [a.applyMatrix4(inv), b.applyMatrix4(inv)];
    this.p = Array.from({ length: this.n }, (_, i) => root.clone().addScaledVector(out, this.len * Math.min(i, 1.5)).add(new THREE.Vector3(0, -this.len * Math.max(0, i - 1.5), 0.01 * i))).map((v) => charRoot.localToWorld(v)); this.q = this.p.map((v) => v.clone()); this.acc = 0; this.S = o.S || 34; this.R = o.R || 14;
    const N = (this.S + 1) * (this.R + 1), uv = [], idx = []; for (let j = 0; j <= this.S; j++) for (let i = 0; i <= this.R; i++) { uv.push(i / this.R * 2, 1 - j / this.S); if (j < this.S && i < this.R) { const k = j * (this.R + 1) + i, d = k + this.R + 1; idx.push(k, k + 1, d, k + 1, d + 1, d); } }
    this.geo = new THREE.BufferGeometry(); this.geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage)); this.geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage)); this.geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); this.geo.setIndex(idx);
    const [map, em] = (o.map || BrushTail.paint)(); map.wrapS = em.wrapS = THREE.RepeatWrapping; this.mat = aniToon(0xffffff, { map, emMap: em, dye: !!o.map, tone: TONE.hair, side: THREE.DoubleSide });
    const line = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { uC: { value: new THREE.Color(INK.hair) }, uGoneA: ANI.gone }, vertexShader: 'varying vec3 vV; void main(){ vec4 m = modelViewMatrix * vec4(position + normal * 0.0055, 1.0); vV = -m.xyz; gl_Position = projectionMatrix * m; }', fragmentShader: GONE_GLSL + 'uniform vec3 uC; varying vec3 vV; void main(){ if (goneHole(vV)) discard; gl_FragColor = vec4(uC, 1.0); }' });
    this.meshes = [this.mat, line].map((m) => { const o = new THREE.Mesh(this.geo, m); o.frustumCulled = false; scene.add(o); return o; }); this.meshes[0].castShadow = true; this.tip = new THREE.Vector3(); this.fat = 0; this.shape();
  }
  static paint() { const T = cloth2d(256, 512), { w, h, g } = T; g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); for (let i = 0; i < 30; i++) { const x = _oh(i) * w; g.fillStyle = i % 3 ? 'rgba(172,160,196,0.5)' : 'rgba(120,108,156,0.5)'; g.beginPath(); g.moveTo(x, _oh(i * 3) * h * 0.4); g.lineTo(x + 5 + _oh(i * 5) * 7, h * 0.7); g.lineTo(x, h); g.fill(); } dipInk(T, 0.64, 0.075, 5, 0); return [asTex(T.c), asTex(T.ce)]; }
  static girth(s) { return s < 0.5 ? 0.026 + 0.042 * Math.sin(s / 0.5 * Math.PI / 2) : 0.068 * Math.pow(Math.max(0, 1 - ((s - 0.5) / 0.5) ** 1.7), 0.85); }
  reset() { const r = this.home.map((v) => v.clone().applyMatrix4(this.bone.matrixWorld)); this.p.forEach((v, i) => { if (i < 2) v.copy(r[i]); else v.copy(this.p[i - 1]).add(tmpV.set(0, -this.len, 0)); this.q[i].copy(v); }); }
  update(rawDt, t, wind) {
    const { p, q, n, len } = this, M = this.bone.matrixWorld, r0 = this.home[0].clone().applyMatrix4(M); if (r0.distanceTo(p[0]) > 1.6) this.reset(); this.acc = Math.min(this.acc + rawDt, 0.05); const h = 1 / 60, c = charRoot.position;
    while (this.acc >= h) { this.acc -= h; for (let i = 2; i < n; i++) { wind(tmpV, p[i].x, p[i].y, p[i].z, i / n * 0.55, t); tmpV2.copy(p[i]); p[i].addScaledVector(tmpV2.clone().sub(q[i]).clampLength(0, 0.1), 0.955).addScaledVector(tmpV, h * h); q[i].copy(tmpV2); }
      for (let k = 0; k < 6; k++) { p[0].copy(r0); p[1].copy(this.home[1]).applyMatrix4(M); for (let i = 1; i < n; i++) { tmpV.subVectors(p[i], p[i - 1]); const d = tmpV.length() || 1e-6, s = (d - len) / d; if (i < 2) continue; if (i === 2) p[i].addScaledVector(tmpV, -s); else { p[i].addScaledVector(tmpV, -s * 0.5); p[i - 1].addScaledVector(tmpV, s * 0.5); } }
        for (let i = 3; i < n; i++) { tmpV.subVectors(p[i], p[i - 2]); const d = tmpV.length() || 1e-6, m = len * 1.72; if (d < m) p[i].addScaledVector(tmpV, (m - d) / d * 0.35); const R = Math.max(this.clear, hero.flare ? hero.flare(p[i].y - c.y) : 0) + this.girth(i / (n - 1)) * 0.8, x = p[i].x - c.x, z = p[i].z - c.z, e = Math.hypot(x, z); if (e < R && p[i].y - c.y < this.below) { p[i].x = c.x + x / (e || 1) * R; p[i].z = c.z + z / (e || 1) * R; } } } }
    this.shape();
  }
  shape() {
    const { S, R, n, p } = this, P = this.geo.attributes.position.array, N = this.geo.attributes.normal.array, at = (s, o) => { const f = s * (n - 1), i = Math.min(n - 2, Math.floor(f)), k = f - i, a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(n - 1, i + 2)]; for (const x of ['x', 'y', 'z']) o[x] = 0.5 * (2 * b[x] + (c[x] - a[x]) * k + (2 * a[x] - 5 * b[x] + 4 * c[x] - d[x]) * k * k + (3 * b[x] - a[x] - 3 * c[x] + d[x]) * k * k * k); return o; };
    const o = new THREE.Vector3(), o2 = new THREE.Vector3(), u = new THREE.Vector3(1, 0, 0), v = new THREE.Vector3(), d = new THREE.Vector3(); u.applyQuaternion(charRoot.quaternion);
    for (let j = 0; j <= S; j++) { const s = j / S; at(s, o); at(Math.min(1, s + 0.02), o2); if (j < S) d.subVectors(o2, o).normalize(); u.addScaledVector(d, -u.dot(d)).normalize(); v.crossVectors(d, u); const g = this.girth(s) * (1 + this.fat), slope = (this.girth(Math.max(0, s - 0.02)) - this.girth(Math.min(1, s + 0.02))) / (0.04 * this.len * (n - 1));
      for (let i = 0; i <= R; i++) { const a = i / R * Math.PI * 2, r = g * (1 + 0.07 * Math.cos(a * 5 + 1)), cs = Math.cos(a), sn = Math.sin(a), k = (j * (R + 1) + i) * 3, nx = u.x * cs + v.x * sn, ny = u.y * cs + v.y * sn, nz = u.z * cs + v.z * sn; P[k] = o.x + nx * r; P[k + 1] = o.y + ny * r; P[k + 2] = o.z + nz * r; N[k] = nx + d.x * slope; N[k + 1] = ny + d.y * slope; N[k + 2] = nz + d.z * slope; } }
    this.tip.copy(p[n - 1]); this.geo.attributes.position.needsUpdate = this.geo.attributes.normal.needsUpdate = true;
  }
  dispose() { this.meshes.forEach((m) => scene.remove(m)); this.geo.dispose(); this.mat.dispose(); }
}

/* ---- one breath of the brush: an ink ring that hangs behind the head and closes as the spell fills ---- */
const haloMat = () => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uK: { value: 0 }, uGlow: { value: 0 }, uTime: { value: 0 }, uBody: { value: new THREE.Color() }, uHot: { value: new THREE.Color() } }, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform float uK, uGlow, uTime; uniform vec3 uBody, uHot; varying vec2 vU; float H(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
  void main(){ vec2 p = (vU - 0.5) * 2.0; float r = length(p), a = fract(atan(p.y, p.x) / 6.28318 + 0.62), k = a / mix(0.78, 0.985, uK); if (k > 1.0) discard;
    float w = mix(0.115, 0.035, smoothstep(0.0, 0.95, k)) * smoothstep(-0.02, 0.05, k), c = 0.8 - 0.05 * k + 0.012 * sin(k * 17.0), d = (r - c) / w; if (abs(d) > 1.0) discard;
    float b = floor(d * 8.0 + 40.0), dry = smoothstep(0.42, 1.0, k); if (H(b * 3.7) * 0.75 + H(b + floor(k * 46.0) * 5.0) * 0.4 < dry * 0.86) discard; if (abs(d) > 0.72 + 0.28 * H(floor(k * 90.0) + step(0.0, d) * 50.0)) discard;
    float e = smoothstep(0.1, 0.95, abs(d)), run = 0.55 + 0.45 * sin(k * 9.0 - uTime * 3.0); vec3 ink = vec3(0.014, 0.012, 0.024);
    gl_FragColor = vec4(mix(ink, uBody, (0.35 + 0.4 * uGlow) * e) + (uBody * 0.5 + uHot * 0.5) * uGlow * (0.18 + 0.75 * e * run), 1.0); }` });

function undressHero() {
  const spent = new Set(); for (const p of hero.parts) p.traverse((o) => { if (o.material) spent.add(o.material); }); for (const c of hero.cloths) c.meshes.forEach((m) => spent.add(m.material)); for (const T of hero.tails) spent.add(T.mat);
  for (const m of spent) { for (const k of ['uMap', 'uEmMap']) m.uniforms?.[k]?.value?.dispose(); m.dispose(); }
  hero.parts.forEach((m) => { m.removeFromParent(); m.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }); hero.cloths.forEach((c) => c.dispose()); hero.tails.forEach((T) => T.dispose()); hero.tails = []; hero.dyed = {}; hero.flare = null; hero.halo = null; hero.parts = []; hero.cloths = []; hero.crystals = []; hero.gem = []; hero.glow = []; hero.on = false;
}
function dressHero(cast) {
  undressHero(); const rig = vrmState.rig; hero.hy = rig.headY + 0.018; hero.w = cast ? cast.w : 1; hero.k = rig.headY / 1.672; hero.waistZ = cast ? cast.waistZ : 0; const B = rig.B, DS = { side: THREE.DoubleSide }; hero.legs = [];
  for (const s of ['left', 'right']) { const a = B(s + 'UpperLeg'), b = B(s + 'LowerLeg'); if (a && b) hero.legs.push({ na: a, nb: b, a: new THREE.Vector3(), b: new THREE.Vector3(), len2: 1 }); }
  // the four elements as paper charms around the ring: the one in use lifts out and burns
  const paper = new THREE.PlaneGeometry(0.1, 0.2, 1, 6); { const P = paper.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, -0.35 * P.getY(i) ** 2); paper.computeVertexNormals(); }
  ELEM_IDS.forEach((id, i) => { const [map, emMap] = charmTextures(id), m = new THREE.Mesh(paper, aniToon(0xffffff, { map, emMap, ...DS })); charRoot.add(m); hero.parts.push(m); hero.crystals.push({ m, k: 0, i }); });
  hero.halo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), haloMat()); hero.halo.scale.setScalar(1.0); charRoot.add(hero.halo); hero.parts.push(hero.halo); hero.halo.position.set(0, hero.hy, 0.4);
  hero.on = true; if (!cast) return;
  const poseYaw = charRoot.rotation.y; charRoot.rotation.y = 0; charRoot.updateMatrixWorld(true); (cast.her ? dressHer : dressHim)(B); charRoot.rotation.y = poseYaw; charRoot.updateMatrixWorld(true);
  for (const [key, mats] of Object.entries(hero.dyed)) for (const m of mats) m.uniforms.uCol.value.set(look[key] || cast.look[key]);
}
const DS2 = { side: THREE.DoubleSide }, glows = (m) => { hero.glow.push(m); return m; };
const putOn = (bone, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return pinTo(bone, o); };
const trims = () => [aniToon(new THREE.Color(INKY), DS2), aniToon(new THREE.Color(SEAL), DS2), aniToon(new THREE.Color(GILT), { metal: true, ...DS2 })];
const lightGem = (bone, gilt, x, y, z, s) => { const o = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffffff })); o.position.set(x, y, z); o.scale.set(s, s, s * 0.6); hero.gem.push(pinTo(bone, o)); const r = new THREE.Mesh(new THREE.TorusGeometry(s * 1.35, s * 0.3, 6, 22), gilt); r.position.set(x, y, z + s * 0.2); pinTo(bone, r); };   // shines in the colour of the element

/* ---- him: one tall white brush, a paper cloak over the left shoulder, the casting arm bare ---- */
function dressHim(B) {
  const chest = B('upperChest') || B('chest'), hips = B('hips'), head = B('head'), DS = DS2, lerp = THREE.MathUtils.lerp, [ink, red, gilt] = trims(), put = putOn;
  // --- head: the brush, its ferrule, a pin through it, one long earring
  if (head) {
    const root = new THREE.Vector3(0, 1.815, 0.088), out = new THREE.Vector3(0, 0.52, 0.85).normalize(), q = new THREE.Quaternion().setFromUnitVectors(AXIS_Y, out), ring = (g, m, k) => { const o = new THREE.Mesh(g, m); o.position.copy(root).addScaledVector(out, k); o.quaternion.copy(q); pinTo(head, o); };
    const T = new BrushTail(head, root, out); hero.tails.push(T); hero.dyed.hair = [glows(T.mat)];
    ring(new THREE.CylinderGeometry(0.036, 0.03, 0.062, 16), ink, 0.03); ring(new THREE.TorusGeometry(0.034, 0.0055, 6, 22).rotateX(Math.PI / 2), gilt, 0.004); ring(new THREE.TorusGeometry(0.0385, 0.0085, 6, 22).rotateX(Math.PI / 2), red, 0.056);
    put(head, new THREE.CylinderGeometry(0.0062, 0.0046, 0.3, 8), ink, 0.01, 1.845, 0.12, 0, 0, 1.18); for (const s of [-1, 1]) put(head, new THREE.SphereGeometry(0.0115, 10, 8), s < 0 ? gilt : red, 0.01 - s * 0.139, 1.845 + s * 0.057, 0.12);
    for (const [g, m, y] of [[new THREE.SphereGeometry(0.0085, 8, 6), gilt, 1.692], [new THREE.CylinderGeometry(0.003, 0.0095, 0.062, 8), red, 1.655]]) put(head, g, m, -0.083, y, 0.012);
  }
  // --- shoulders: a paper-white half cape over the left side, the casting arm stays bare
  const pleat = (g, n, amp) => { const P = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < P.count; i++) { const v = 1 - U.getY(i), w = 1 + Math.abs(Math.sin(U.getX(i) * Math.PI * n)) * amp * v - amp * 0.4 * v; P.setX(i, P.getX(i) * w); P.setZ(i, 0.014 + (P.getZ(i) - 0.014) * w); } g.computeVertexNormals(); return g; };
  const [mm, me] = mantleTextures(), mantle = pinTo(chest, new THREE.Mesh(pleat(arcGeo([[1.586, 0.066, 0.066, 0.012], [1.583, 0.118, 0.1, 0.012], [1.572, 0.19, 0.14, 0.012], [1.535, 0.246, 0.172, 0.014], [1.47, 0.278, 0.198, 0.02], [1.40, 0.292, 0.214, 0.026], [1.30, 0.302, 0.232, 0.034]], -Math.PI + 0.3, 0.42, 72, 0.05), 6, 0.075), glows(aniToon(0xffffff, { map: mm, emMap: me, ...DS })))); mantle.castShadow = true;
  pinTo(chest, new THREE.Mesh(wrapGeo([[1.628, 0.06, 0.06, 0.016], [1.6, 0.061, 0.062, 0.014], [1.556, 0.076, 0.074, 0.012]], 0, 32), ink)); pinTo(chest, new THREE.Mesh(wrapGeo([[1.634, 0.0625, 0.0625, 0.016], [1.626, 0.063, 0.063, 0.016]], 0, 32), red));
  { const a = new THREE.Vector3(-0.1, 1.53, -0.115), b = new THREE.Vector3(0.115, 1.44, -0.122), arc = new THREE.QuadraticBezierCurve3(a, new THREE.Vector3(0.0, 1.44, -0.165), b); pinTo(chest, new THREE.Mesh(new THREE.TubeGeometry(arc, 18, 0.0055, 6), red)); }   // the cord that holds it
  lightGem(chest, gilt, -0.102, 1.528, -0.128, 0.017);
  // --- waist: a red sash, a rolled scroll at the hip and two written strips
  pinTo(hips, new THREE.Mesh(wrapGeo([[1.196, 0.14, 0.103], [1.18, 0.147, 0.109], [1.1, 0.152, 0.113], [1.082, 0.147, 0.109]], 0, 40), red)); pinTo(hips, new THREE.Mesh(wrapGeo([[1.146, 0.1525, 0.114], [1.14, 0.156, 0.117], [1.13, 0.156, 0.117], [1.124, 0.1525, 0.114]], 0, 40), gilt));
  { const g = new THREE.CylinderGeometry(0.034, 0.034, 0.2, 18), x = 0.19, y = 1.085, z = 0.045; put(hips, g, aniToon(new THREE.Color(PAPER)), x, y, z, 1.35, 0, 0.12); for (const s of [-1, 1]) { put(hips, new THREE.CylinderGeometry(0.02, 0.02, 0.036, 12), ink, x, y + s * 0.025, z + s * 0.113, 1.35, 0, 0.12); } put(hips, new THREE.TorusGeometry(0.036, 0.006, 6, 20), red, x, y, z, 1.35 + Math.PI / 2, 0, 0.12); }
  for (const [a, seed, l] of [[1.02, 3, 0.62], [1.42, 40, 0.5]]) { const [map, emMap] = stripTextures(seed), s = new Cloth(3, 10, (u, v) => { const b = a + (u - 0.5) * 0.52; return new THREE.Vector3(Math.sin(b) * lerp(0.16, 0.24, v), 1.09 - v * l, Math.cos(b) * lerp(0.12, 0.2, v)); }, hips, [glows(aniToon(0xffffff, { map, emMap, ...DS }))]); s.fat = 0.05; hero.cloths.push(s); }
  // --- arms: the left one in a long hanging sleeve, a knotted cord and a charm on the bare one
  { const el = B('leftLowerArm'), ha = B('leftHand'), a = relP(el), b = relP(ha), d = b.clone().sub(a), L = d.length(); d.normalize(); const q = new THREE.Quaternion().setFromUnitVectors(AXIS_Y, d); for (const [k, r1, r2, h, m] of [[0.5, 0.037, 0.046, L * 0.86, ink], [0.94, 0.0385, 0.0385, 0.012, red]]) { const o = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 14, 1, m === ink), m); o.position.copy(a).addScaledVector(d, L * k); o.quaternion.copy(q); pinTo(el, o); }
    const [map, emMap] = sleeveTextures(), s = new Cloth(8, 9, (u, v) => a.clone().addScaledVector(d, L * (-0.12 + u * 1.0)).add(new THREE.Vector3(0, -0.02 - v * 0.44, 0.02 * Math.sin(u * 9))), el, [glows(aniToon(0xffffff, { map, emMap, ...DS }))]); s.fat = 0.05; hero.cloths.push(s); }
  { const up = B('rightUpperArm'), a = relP(up), b = relP(B('rightLowerArm')), d = b.clone().sub(a), L = d.length(); d.normalize(); const q = new THREE.Quaternion().setFromUnitVectors(AXIS_Y, d); for (const k of [0.3, 0.37]) { const o = new THREE.Mesh(new THREE.TorusGeometry(0.047, 0.0075, 6, 24).rotateX(Math.PI / 2), red); o.position.copy(a).addScaledVector(d, L * k); o.quaternion.copy(q); pinTo(up, o); } }
  // --- cloak and skirt: real cloth, long on the left and cut away on the casting side
  const [cm, em, cl] = cloakTextures(); hero.capeMat = glows(aniToon(0xffffff, { map: cm, emMap: em, side: THREE.FrontSide })); const lin = aniToon(new THREE.Color(SEAL), { map: cl, side: THREE.BackSide });
  const cloak = new Cloth(16, 16, (u, v) => { const a = lerp(-1.62, 0.86, u), k = Math.pow(v, 0.9), end = lerp(0.12, 0.74, Math.pow(u, 1.8)); return new THREE.Vector3(Math.sin(a) * lerp(0.17, 0.44, k), lerp(1.50 - Math.abs(Math.sin(a)) * 0.03, end, v), 0.012 + Math.cos(a) * lerp(0.10, 0.38, k)); }, chest, [hero.capeMat, lin]); cloak.fat = 0.055;
  const skirt = new Cloth(21, 9, (u, v) => { const a = lerp(-2.72, 2.72, u), end = lerp(0.74, 0.5, u); return new THREE.Vector3(Math.sin(a) * lerp(0.15, 0.3, v), lerp(1.1, end, v), Math.cos(a) * lerp(0.112, 0.26, v)); }, hips, [aniToon(0xffffff, { map: skirtTexture(), ...DS })], [0.4, 0.6]); skirt.fat = 0.012; skirt.calm = 0.3;
  hero.cloths.push(cloak, skirt);
}

/* ---- her: ink sealed in cinnabar. Two braids that end in red brushes, water sleeves, and a landscape worn as a skirt whose sun takes the colour of the element ---- */
const blankOf = (T) => mk2d(T.w, T.h);   // paint white on this sheet wherever the cloth must keep its own colour when it is dyed
function keepPaint(T, mask) { const d = T.g.getImageData(0, 0, T.w, T.h), a = d.data, m = mask.getImageData(0, 0, T.w, T.h).data; for (let i = 0; i < a.length; i += 4) if (a[i + 3] > 127) a[i + 3] = m[i + 3] > 127 ? 190 : 255; else a[i + 3] = 0; T.g.putImageData(d, 0, 0); return [asTex(T.c), asTex(T.ce)]; }
const BRAID = 0.62;
const braidGirth = (s) => { if (s < BRAID) return (0.0265 - 0.0075 * s) * (0.86 + 0.2 * Math.abs(Math.sin(s / BRAID * Math.PI * 7))); const u = (s - BRAID) / (1 - BRAID); return u < 0.1 ? 0.0165 : u < 0.42 ? 0.0165 + 0.019 * Math.sin((u - 0.1) / 0.32 * Math.PI / 2) : 0.0355 * Math.pow(Math.max(0, 1 - ((u - 0.42) / 0.58) ** 1.7), 0.85); };
function braidTextures() {
  const T = cloth2d(256, 1024), { w, h, g, e } = T, [, m] = blankOf(T), H = h * BRAID / 7; g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
  for (let i = -1; i < 15; i++) { const s = i % 2 ? 1 : -1, y = i * H / 2; g.save(); g.beginPath(); g.rect(0, 0, w, h * BRAID); g.clip(); for (const [d, c, lw] of [[0, '#4d4678', 13], [H * 0.2, 'rgba(120,110,170,0.55)', 5], [H * 0.38, 'rgba(120,110,170,0.45)', 4]]) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(w / 2 + s * w * 0.52, y + d); g.quadraticCurveTo(w / 2 + s * w * 0.16, y + H * 0.2 + d, w / 2 - s * w * 0.08, y + H * 0.86 + d * 0.6); g.stroke(); } g.restore(); }   // strands crossing over one another
  for (let i = 0; i < 26; i++) { const x = _oh(i) * w; g.fillStyle = 'rgba(120,110,170,0.5)'; g.beginPath(); g.moveTo(x, h * 0.66); g.lineTo(x + 4 + _oh(i * 5) * 5, h * 0.8); g.lineTo(x, h); g.fill(); }
  for (const cx of [g, m]) { cx.fillStyle = SEAL; cx.fillRect(0, h * (BRAID - 0.004), w, h * 0.045); for (let x = 0; x < w; x += 2) { const y = h * (0.79 + 0.05 * bristle(x / w, 5)); cx.fillRect(x, y, 2, h - y); } } g.fillStyle = GILT; m.fillStyle = '#fff'; for (const y of [BRAID - 0.006, BRAID + 0.037]) { g.fillRect(0, h * y, w, h * 0.007); m.fillRect(0, h * y, w, h * 0.007); }
  e.fillStyle = '#fff'; for (let x = 0; x < w; x += 2) e.fillRect(x, h * (0.79 + 0.05 * bristle(x / w, 5)) - 2, 2, 6); return keepPaint(T, m);
}
// ink water: thin lines that run along the hem and light up
const inkWaves = (T, y0, y1, n, seed) => { for (const cx of [T.g, T.e]) { cx.strokeStyle = cx === T.g ? '#5a5378' : '#fff'; cx.lineCap = 'round'; for (let r = 0; r < n; r++) for (let k = 0; k < 9; k++) { const x0 = (k + _oh(k * 5 + r * 11 + seed)) / 9 * T.w, l = T.w * (0.04 + 0.07 * _oh(k + r * 7 + seed)), y = T.h * (y0 + (y1 - y0) * (r + 0.5) / n); cx.lineWidth = T.h * (0.004 + 0.004 * _oh(k * 3 + r)); cx.beginPath(); for (let i = 0; i <= 12; i++) { const x = x0 + l * i / 12, yy = y + Math.sin(x / T.w * 70 + r) * T.h * 0.008; if (i) cx.lineTo(x, yy); else cx.moveTo(x, yy); } cx.stroke(); } } };
function landscapeTextures() {
  const T = cloth2d(2048, 768), { w, h, g, e } = T, [, m] = blankOf(T); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); folds(g, w, h, 30, 0.26, 4);
  const sx = w * 0.625, sy = h * 0.4, R = h * 0.135; for (const cx of [g, m]) { cx.fillStyle = SEAL; cx.beginPath(); cx.ellipse(sx, sy, R * 1.12, R, 0, 0, 7); cx.fill(); } const gr = e.createRadialGradient(sx, sy, R * 0.55, sx, sy, R * 1.12); gr.addColorStop(0, '#000'); gr.addColorStop(0.6, '#222'); gr.addColorStop(1, '#fff'); e.fillStyle = gr; e.beginPath(); e.ellipse(sx, sy, R * 1.12, R, 0, 0, 7); e.fill();
  // four ranges, each nearer one darker: peaks from a few sines, mist left white at their feet
  const peak = (u, s, f) => 0.55 * Math.abs(Math.sin(u * f + s)) ** 1.5 + 0.28 * Math.abs(Math.sin(u * f * 2.3 + s * 2)) + 0.1 * Math.sin(u * f * 7.1 + s * 3) + 0.04 * Math.sin(u * f * 19 + s);
  for (const [y, amp, a, s, f] of [[0.5, 0.2, 0.2, 1.2, 9], [0.6, 0.22, 0.34, 4.1, 11], [0.7, 0.2, 0.55, 7.7, 13], [0.78, 0.15, 0.82, 2.6, 17]]) { const lg = g.createLinearGradient(0, h * (y - amp), 0, h * (y + 0.1)); lg.addColorStop(0, `rgba(44,39,66,${a})`); lg.addColorStop(1, `rgba(44,39,66,${a * 0.12})`); g.fillStyle = lg; m.globalCompositeOperation = 'destination-out'; for (const cx of a > 0.3 ? [g, m] : [g]) { cx.beginPath(); cx.moveTo(0, h * (y + 0.12)); for (let x = 0; x <= w; x += 4) cx.lineTo(x, h * (y - amp * peak(x / w, s, f))); cx.lineTo(w, h * (y + 0.12)); cx.fill(); } m.globalCompositeOperation = 'source-over'; }
  g.strokeStyle = 'rgba(44,39,66,0.85)'; g.lineWidth = 3.4; g.lineCap = 'round'; for (let i = 0; i < 7; i++) { const x = sx - 250 + i * 52 + _oh(i) * 30, y = sy - 70 + Math.abs(i - 3) * 16 + _oh(i * 3) * 14, k = 11 + _oh(i * 7) * 7; g.beginPath(); g.moveTo(x - k, y - k * 0.5); g.quadraticCurveTo(x - k * 0.3, y - k * 0.6, x, y); g.quadraticCurveTo(x + k * 0.3, y - k * 0.6, x + k, y - k * 0.5); g.stroke(); }   // a line of birds
  dipInk(T, 0.83, 0.03, 9, 0); g.fillStyle = INKY; for (let i = 0; i < 46; i++) { const x = _oh(i + 9) * w, y = h * (0.8 - _oh(i * 3) * 0.14), q = 1.5 + _oh(i * 7) ** 3 * 7; g.beginPath(); g.ellipse(x, y, q, q * 1.3, 0, 0, 7); g.fill(); } inkWaves(T, 0.86, 0.97, 4, 3); for (const cx of [g, m]) { cx.fillStyle = SEAL; cx.fillRect(w - 14, 0, 14, h); } fray(T, 0.985, 0.012, 6); return keepPaint(T, m);
}
function waterSleeve(dip, seed) { const T = cloth2d(512, 512), { w, h, g } = T, [, m] = blankOf(T); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); folds(g, w, h, 6, 0.36, seed); for (const [y, a] of [[dip - 0.2, 0.16], [dip - 0.1, 0.26]]) { g.fillStyle = `rgba(64,58,92,${a})`; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 6) g.lineTo(x, h * (y - 0.07 * Math.abs(Math.sin(x / w * 7 + seed + y * 9)))); g.lineTo(w, h); g.fill(); } dipInk(T, dip, 0.07, seed, 10); inkWaves(T, dip + 0.08, 0.93, 4, seed); for (const cx of [g, m]) { cx.fillStyle = SEAL; cx.fillRect(0, 0, w, 14); } fray(T, 0.955, 0.035, seed + 2); return keepPaint(T, m); }
function yokeTextures() { const T = cloth2d(1024, 256), { w, h, g, e } = T; g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); folds(g, w, h, 12, 0.35, 5); for (const cx of [g, e]) { cx.strokeStyle = cx === g ? '#9a8fc0' : '#fff'; for (let i = 0; i < 26; i++) scribe(cx, (i + 0.5) / 26 * w, h * 0.72, 30, 50 + i * 3); } const [, m] = blankOf(T); for (const cx of [g, m]) { cx.fillStyle = SEAL; cx.fillRect(0, h * 0.86, w, h * 0.055); } return keepPaint(T, m); }
function tailTextures(seed) { const T = cloth2d(128, 768), { w, h, g, e } = T; g.fillStyle = SEAL; g.fillRect(0, 0, w, h); folds(g, w, h, 2, 0.2, seed); g.fillStyle = PAPER; g.fillRect(8, 0, 4, h); g.fillRect(w - 12, 0, 4, h); dipInk(T, 0.84, 0.05, seed, 5); g.strokeStyle = PAPER; e.strokeStyle = '#fff'; for (let i = 0; i < 6; i++) for (const cx of [g, e]) scribe(cx, w / 2, 250 + i * 70, 54, seed + i * 7); fray(T, 0.965, 0.03, seed); return [asTex(T.c), asTex(T.ce)]; }

function dressHer(B) {
  const chest = B('upperChest') || B('chest'), hips = B('hips'), head = B('head'), lerp = THREE.MathUtils.lerp, [ink, red, gilt] = trims(), V3 = (x, y, z) => new THREE.Vector3(x, y, z), dye = (key, m) => { (hero.dyed[key] = hero.dyed[key] || []).push(m); return m; };
  const cloth = (key, [map, emMap], o = DS2) => dye(key, glows(aniToon(0xffffff, { map, emMap, dye: true, ...o })));
  // --- head: a braid behind each ear, red cord at the root, a gold comb
  for (const s of [-1, 1]) {
    const root = V3(s * 0.062, 1.375, 0.072), out = V3(s * 0.45, -0.75, 0.5).normalize(), T = new BrushTail(head, root, out, { n: 12, len: 0.056, S: 50, R: 10, girth: braidGirth, map: braidTextures, clear: 0.135, below: 1.335 });
    hero.tails.push(T); dye('hair', glows(T.mat)); const o = new THREE.Mesh(new THREE.TorusGeometry(0.0225, 0.0075, 8, 22), red); o.position.copy(root).addScaledVector(out, 0.03); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), out); pinTo(head, o);
  }
  // --- shoulders: a short ink yoke, open in front so the casting arm can rise through it
  const yoke = pinTo(chest, new THREE.Mesh(arcGeo([[1.336, 0.054, 0.056, 0.022], [1.33, 0.09, 0.078, 0.014], [1.314, 0.138, 0.102, 0.01], [1.283, 0.176, 0.124, 0.006], [1.24, 0.196, 0.14, 0.004], [1.195, 0.205, 0.149, 0.002]], -Math.PI + 0.98, Math.PI - 0.98, 60, 0), cloth('top', yokeTextures()))); yoke.castShadow = true;
  pinTo(chest, new THREE.Mesh(wrapGeo([[1.357, 0.05, 0.05, 0.026], [1.335, 0.052, 0.053, 0.022], [1.312, 0.064, 0.066, 0.014]], 0, 32), ink)); pinTo(chest, new THREE.Mesh(wrapGeo([[1.361, 0.052, 0.052, 0.026], [1.354, 0.0525, 0.0525, 0.026]], 0, 32), red));
  for (const s of [-1, 1]) pinTo(chest, new THREE.Mesh(new THREE.TubeGeometry(new THREE.CubicBezierCurve3(V3(s * 0.15, 1.284, -0.06), V3(s * 0.12, 1.245, -0.14), V3(s * 0.05, 1.226, -0.15), V3(0, 1.236, -0.142)), 16, 0.0045, 6), red)); { lightGem(chest, gilt, 0, 1.236, -0.142, 0.015); }
  // --- waist: a broad ink sash, a flat knot behind with two long red tails, the seal itself at the hip
  const z0 = -0.024, ring = (rows, m) => pinTo(hips, new THREE.Mesh(wrapGeo(rows, 0, 44), m)); ring([[1.128, 0.119, 0.103, z0 - 0.004], [1.118, 0.125, 0.108, z0 - 0.004], [1.02, 0.146, 0.125, z0 + 0.006], [0.998, 0.146, 0.125, z0 + 0.008]], ink); ring([[1.079, 0.136, 0.118, z0], [1.074, 0.141, 0.122, z0], [1.062, 0.143, 0.124, z0], [1.056, 0.139, 0.121, z0]], red); for (const [y, r, q] of [[1.121, 0.1265, 0.1095], [1.006, 0.148, 0.127]]) ring([[y + 0.004, r - 0.002, q - 0.002, z0], [y, r + 0.002, q + 0.002, z0], [y - 0.004, r - 0.002, q - 0.002, z0]], gilt);
  putOn(hips, new THREE.CapsuleGeometry(0.036, 0.075, 6, 16).rotateZ(Math.PI / 2).scale(1, 1, 0.62), ink, 0, 1.066, 0.112); putOn(hips, new THREE.TorusGeometry(0.031, 0.0075, 8, 20).scale(1, 1.28, 1), red, 0, 1.066, 0.112, 0, Math.PI / 2);
  for (const s of [-1, 1]) { const [map, emMap] = tailTextures(20 + s * 7), t = new Cloth(4, 13, (u, v) => V3(s * 0.045 + (u - 0.5) * lerp(0.055, 0.085, v) + s * 0.07 * v, 1.05 - v * 0.57, 0.122 + 0.16 * v), hips, [glows(aniToon(0xffffff, { map, emMap, ...DS2 }))]); t.fat = 0.02; t.over = true; hero.cloths.push(t); }
  putOn(hips, new THREE.CylinderGeometry(0.003, 0.003, 0.06, 6), red, 0.148, 0.985, -0.062); putOn(hips, new THREE.BoxGeometry(0.036, 0.05, 0.036), aniToon(new THREE.Color(PAPER)), 0.152, 0.94, -0.066, 0.1, 0.5, 0.12); putOn(hips, new THREE.BoxGeometry(0.0375, 0.014, 0.0375), red, 0.156, 0.915, -0.0685, 0.1, 0.5, 0.12);
  // --- arms: a full water sleeve on the left; on the casting arm only a wing of cloth under the ink
  const tube = (bone, a, d, L, rows, m) => { const q = new THREE.Quaternion().setFromUnitVectors(AXIS_Y, d); for (const [k0, k1, r1, r2, mm] of rows) { const o = new THREE.Mesh(new THREE.CylinderGeometry(r2, r1, L * (k1 - k0), 16, 1, true), mm || m); o.position.copy(a).addScaledVector(d, L * (k0 + k1) / 2); o.quaternion.copy(q); pinTo(bone, o); } };
  for (const side of ['left', 'right']) {
    const up = B(side + 'UpperArm'), el = B(side + 'LowerArm'), p = relP(up), a = relP(el), b = relP(B(side + 'Hand')), d1 = a.clone().sub(p), d2 = b.clone().sub(a), L1 = d1.length(), L2 = d2.length(), left = side === 'left', paper = dye('bottom', aniToon(0xffffff, DS2)); d1.normalize(); d2.normalize();
    if (left) { tube(up, p, d1, L1, [[0.6, 1.04, 0.043, 0.047]], paper); tube(el, a, d2, L2, [[-0.06, 0.2, 0.047, 0.0495], [0.11, 0.16, 0.0515, 0.0515, red]], paper); }
    else tube(up, p, d1, L1, [[0.62, 0.66, 0.0425, 0.0425, red], [0.7, 0.73, 0.0415, 0.0415, red]], paper);
    if (left) {   // a real sleeve: a ring of cloth pinned at the elbow, wide open past the wrist, draped over the arm inside it
      const n1 = V3(0, 1, 0).addScaledVector(d2, -d2.y).normalize(), n2 = new THREE.Vector3().crossVectors(d2, n1), sl = new Cloth(15, 8, (u, v) => { const t = u * Math.PI * 2, r = lerp(0.049, 0.135, Math.pow(v, 0.8)); return a.clone().addScaledVector(d2, L2 * lerp(0.12, 1.3, v)).addScaledVector(n1, Math.cos(t) * r - 0.03 * v).addScaledVector(n2, Math.sin(t) * r); }, el, [cloth('bottom', waterSleeve(0.56, 21))]);
      sl.arm = [{ na: el, nb: B(side + 'Hand'), a: V3(0, 0, 0), b: V3(0, 0, 0), len2: 1, R: 0.05 }]; for (let j = 1; j < 8; j++) sl.links.push(j * 15, j * 15 + 14, 0, 1); hero.cloths.push(sl);
    } else {   // a streamer tied above the elbow: it draws a stroke behind every spell
      const [map, emMap] = tailTextures(61), s = new Cloth(3, 14, (u, v) => p.clone().addScaledVector(d1, L1 * (0.6 + u * 0.18)).add(V3(0, -0.04 - v * 0.56, 0.03)), up, [glows(aniToon(0xffffff, { map, emMap, ...DS2 }))]); s.fat = 0.04; s.over = true; hero.cloths.push(s);
    }
  }
  // --- the skirt: wrapped once around with a small overlap in front
  const rAt = (v) => lerp(0.148, 0.335, Math.pow(v, 0.8)), len = 0.555; hero.flare = (y) => (y > 1.0 || y < 0.42 ? 0 : rAt((1.012 - y) / len));
  const skirt = new Cloth(33, 9, (u, v) => { const a = lerp(-3.36, 3.36, u), pl = 1 + 0.08 * Math.sin(a * 8) * v; return V3(Math.sin(a) * rAt(v) * pl, 1.012 - v * (len + 0.03 * Math.cos(a)), lerp(-0.016, 0.01, v) + Math.cos(a) * (rAt(v) * pl * 0.93 - 0.012 + 0.012 * u)); }, hips, [cloth('bottom', landscapeTextures())]); skirt.fat = 0.02; skirt.around = 0.11; skirt.calm = 0.32; for (const [a, b] of [[0, 29], [0, 30], [1, 31], [2, 32], [3, 32]]) skirt.sew(a, b); hero.cloths.push(skirt);
}
