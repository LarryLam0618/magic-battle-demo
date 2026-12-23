/* ======================= Trees, stones and relics ======================= */
// Shapes of trees, bushes and rocks: "Stylized Nature MegaKit" by Quaternius (CC0). Their colours and brushwork are ours (see paint.js).
const gltfLoader = new GLTFLoader();
const assetGroup = new THREE.Group();
// What is left of an older war: giant swords standing where they fell, and broken gates. [kind, x, z, facing, height, lean]
fixChance(5);
const RELICS = [['sword', -57, -70, 0.5, 33, 0.15], ['sword', 60, -66, -0.35, 25, -0.2], ['sword', 31, -56, 0.9, 12, 0.3], ['sword', -84, -34, 1.2, 21, -0.12], ['sword', 86, -44, -0.9, 28, 0.12], ['sword', -33, -47, 0.3, 8.5, -0.38], ['sword', 25, -45, -0.6, 6.5, 0.42], ['sword', -66, 22, 2.4, 24, 0.2], ['sword', 58, 34, 3.6, 18, -0.24], ['gate', -44, -57, 0.6, 10, 0], ['gate', 47, -52, -0.55, 8, 0], ['gate', -14, 44, 0.2, 11, 0]];
const nearBuilding = (x, z, d) => RELICS.some(([, bx, bz]) => Math.hypot(x - bx, z - bz) < d);
const inLane = (x, z, w) => (Math.abs(x) < w && z < -3 && z > -50) || lakeDist(x, z) < 1.25;   // keep the shooting lane and the lake clear

function placements(n, rMin, rMax, sMin, sMax, ok = () => true) {
  const out = [];
  for (let tries = 0; out.length < n && tries < n * 20; tries++) {
    const r = rMin + Math.sqrt(Math.random()) * (rMax - rMin), a = Math.random() * Math.PI * 2;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!ok(x, z)) continue;
    out.push({ x, z, y: meadowH(x, z) - 0.05, rot: Math.random() * 6.28, s: rand(sMin, sMax) });
  }
  return out;
}
// one InstancedMesh per sub-mesh: thousands of plants for a handful of draw calls
// Plants behind the player are kept apart and only drawn when the camera can see that way (title screen, cut-ins, wide turns; see places.js).
function scatterInstanced(root, list, opt = {}) {
  if (opt.tree) MEADOW.tall.push(...list);
  if (opt.foot) for (const p of list) MEADOW.map.foot(p.x, p.z, opt.foot * p.s, opt.tree ? 0.62 : 0.85);
  if (opt.solid) { root.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(root).getSize(new THREE.Vector3()), w = opt.tree ? 0.45 : 0.42 * Math.max(b.x, b.z); for (const p of list) MEADOW.solid.push({ x: p.x, z: p.z, r: w * p.s + 0.35 }); }
  const casts = (p) => opt.shadow && Math.abs(p.x) < 62 && p.z > -72 && p.z < 32;   // the sun's square is 45 m to each side of the battlefield: whatever stands further off throws no shadow in it, and is only drawn once
  for (const behind of [false, true]) for (const shadow of [false, true]) scatterPart(root, list.filter((p) => p.z > 8 === behind && !!casts(p) === shadow), { ...opt, behind, shadow });
}
function scatterPart(root, list, { shadow = false, group = assetGroup, behind = false, bow = false } = {}) {
  if (!list.length) return;
  root.updateMatrixWorld(true);
  const base = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), out = new THREE.Matrix4();
  root.traverse((o) => {
    if (!o.isMesh) return;
    if (bow && !o.material.userData.patched) { o.material.userData.patched = true; o.material.onBeforeCompile = (sh) => bowPatch(sh); }
    const im = new THREE.InstancedMesh(o.geometry, o.material, list.length);
    list.forEach((pl, i) => {
      base.compose(p.set(pl.x, pl.y, pl.z), q.setFromAxisAngle(AXIS_Y, pl.rot), s.setScalar(pl.s));
      im.setMatrixAt(i, out.multiplyMatrices(base, o.matrixWorld));
    });
    im.castShadow = shadow && !o.userData.trunk; im.receiveShadow = true;
    im.computeBoundingSphere(); if (behind) MEADOW.behind.push(im);
    group.add(im);
  });
}
const LEAF_GLSL = 'float l = dot(c, vec3(0.3, 0.6, 0.1)); c = mix(vec3(0.014, 0.050, 0.070), vec3(0.050, 0.120, 0.075), smoothstep(0.04, 0.26, l + b * 0.1)); float li = dot(n, vec3(0.80, 0.52, -0.05)) + b * 0.9; c = mix(c, vec3(0.255, 0.300, 0.060), smoothstep(0.25, 0.85, li) * 0.75);';
// two of the five have already turned: gold against the violet sky
const GOLDEN = new Set(['CommonTree_2', 'CommonTree_5']), GOLD_GLSL = 'float l = dot(c, vec3(0.3, 0.6, 0.1)); c = mix(vec3(0.130, 0.046, 0.040), vec3(0.330, 0.140, 0.036), smoothstep(0.04, 0.26, l + b * 0.1)); float li = dot(n, vec3(0.80, 0.52, -0.05)) + b * 0.9; c = mix(c, vec3(0.640, 0.370, 0.070), smoothstep(0.20, 0.85, li) * 0.85);';
// trunks never come close to the camera: weld their vertices to a coarse grid and throw away what collapses
function coarsen(g, k) {
  g.computeBoundingBox(); const s = g.boundingBox.getSize(new THREE.Vector3()), cell = Math.max(s.x, s.y, s.z) * k, p = g.attributes.position, seen = new Map(), to = new Uint32Array(p.count), I = []; for (let i = 0; i < p.count; i++) { const key = `${Math.round(p.getX(i) / cell)},${Math.round(p.getY(i) / cell)},${Math.round(p.getZ(i) / cell)}`; if (!seen.has(key)) seen.set(key, i); to[i] = seen.get(key); }
  const ix = g.index; for (let i = 0; i < ix.count; i += 3) { const a = to[ix.getX(i)], b = to[ix.getX(i + 1)], c = to[ix.getX(i + 2)]; if (a !== b && b !== c && a !== c) I.push(a, b, c); } const o = g.clone(); o.setIndex(I); o.computeVertexNormals(); return o;
}
function recolor(root, leaf) {   // give a loaded model our colours
  root.traverse((o) => { if (!o.isMesh || o.material.userData.painted) return; const n = o.material.name, m = toonOf(o.material);
    if (/leaves|leaf|grass|fern|bush/i.test(n)) { m.side = THREE.DoubleSide; o.material = paint(m, { scale: 0.42, relief: 0.75, vary: 0.4, quick: true, color: leaf || LEAF_GLSL }); }
    else if (/flower/i.test(n)) o.material = paint(m, { scale: 0.5, relief: 0.3, vary: 0.2, color: 'float g = step(max(c.r, c.b), c.g * 1.05); c = mix(mix(vec3(0.62, 0.60, 0.80), c, 0.25) * 0.8, turf(p.xz) * 1.1, g);' });
    else if (/bark/i.test(n)) { o.userData.trunk = true; o.geometry = coarsen(o.geometry, 0.022); o.material = paint(m, { scale: 0.55, relief: 0.9, vary: 0.5, quick: true, color: 'c = mix(vec3(0.045, 0.036, 0.062), vec3(0.125, 0.085, 0.090), dot(c, vec3(1.2))); c = mix(c, vec3(0.05, 0.10, 0.06), smoothstep(0.35, 0.9, n.y + b) * 0.7); c *= mix(vec3(0.45, 0.46, 0.60), vec3(1.0), smoothstep(0.0, 1.4, p.y - landH(p.xz)));' }); }
    else o.material = paint(m, { scale: 0.32, relief: 0.95, vary: 0.45, color: ROCK_GLSL }); });
  return root;
}
// weathered stone: cool grey planes, warm where the sun has baked it, moss wherever rain can sit
const ROCK_GLSL = 'float st = texture2D(tPN, vec2(p.y * 0.13 + b * 0.10, 0.4)).r, wr = texture2D(tPN, p.xz * 0.05 + p.y * 0.04).g; c = mix(vec3(0.095, 0.098, 0.165), vec3(0.235, 0.215, 0.265), smoothstep(0.32, 0.62, st + b * 0.6)); c = mix(c, vec3(0.330, 0.250, 0.225), smoothstep(0.5, 0.75, wr + b * 0.4) * 0.6); c = mix(c, turf(p.xz) * 0.9, smoothstep(0.55, 0.85, n.y + b * 0.7)); c *= mix(vec3(0.40, 0.42, 0.56), vec3(1.0), smoothstep(-0.1, 1.0, p.y - landH(p.xz) + b * 0.3));';
async function loadArtAssets() {
  const names = ['CommonTree_1', 'CommonTree_2', 'CommonTree_3', 'CommonTree_4', 'CommonTree_5', 'Flower_3_Group', 'Flower_4_Group', 'Fern_1', 'Rock_Medium_1', 'Rock_Medium_2', 'Rock_Medium_3'];
  const nat = await Promise.all(names.map((n) => gltfLoader.loadAsync(`./assets/nature/${n}.gltf`).then((g) => recolor(g.scene, GOLDEN.has(n) ? GOLD_GLSL : undefined)))), M = Object.fromEntries(names.map((n, i) => [n, nat[i]]));
  fixChance(11);
  const treeOk = (x, z) => !inLane(x, z, 14) && !(z < -40 && Math.abs(x) < 26) && !nearBuilding(x, z, 7) && Math.hypot(x, z) > 12;
  for (let i = 1; i <= 5; i++) scatterInstanced(M['CommonTree_' + i], placements(7, 14, 85, 1.05, 1.7, treeOk), { shadow: true, tree: true, solid: true, foot: 1.5 });
  const midOk = (x, z) => !inLane(x, z, 8) && !nearBuilding(x, z, 4);
  for (let i = 1; i <= 3; i++) scatterInstanced(M['Rock_Medium_' + i], placements(12, 12, 85, 0.4, 1.3, midOk), { shadow: true, solid: true, foot: 2.3 });
  const shoreOk = (x, z) => { const d = lakeDist(x, z); return d > 1.0 && d < 1.3; };
  for (let i = 1; i <= 3; i++) scatterInstanced(M['Rock_Medium_' + i], placements(Math.round(8 * QF) + 3, 50, 125, 1.0, 2.6, shoreOk), { shadow: false });
  const lowOk = (x, z) => !nearBuilding(x, z, 3) && !wetOrFar(x, z);
  scatterInstanced(M.Flower_3_Group, placements(Math.round(20 * QF), 3, 34, 0.18, 0.28, lowOk));
  scatterInstanced(M.Flower_4_Group, placements(Math.round(20 * QF), 3, 34, 0.16, 0.24, lowOk));
  scatterInstanced(M.Fern_1, placements(60, 8, 70, 0.09, 0.14, midOk));
  scatterLeaves(); freeChance(); MEADOW.group.add(assetGroup);
}
loadArtAssets().catch((e) => { freeChance(); console.warn('Trees and rocks not loaded:', e.message || e); });
if (grassParts[1]) MEADOW.behind.push(grassParts[1]);

/* ---- relics ---- */
// skin a stack of closed outlines, keeping every edge hard
function loft(rings) { const P = [], n = rings[0].length, f = (a, b, c) => P.push(...a, ...b, ...c); for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < n; j++) { const a = rings[i][j], b = rings[i][(j + 1) % n], c = rings[i + 1][j], d = rings[i + 1][(j + 1) % n]; f(a, c, b); f(b, c, d); } for (const [R, s] of [[rings[0], 1], [rings[rings.length - 1], -1]]) { const m = [0, 1, 2].map((k) => R.reduce((q, v) => q + v[k], 0) / n); for (let j = 0; j < n; j++) s > 0 ? f(m, R[j], R[(j + 1) % n]) : f(m, R[(j + 1) % n], R[j]); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g; }
const oval = (n, rx, rz, y, ox = 0) => Array.from({ length: n }, (_, i) => { const a = -i / n * 6.2832; return [Math.cos(a) * rx + ox, y, Math.sin(a) * rz]; });
const relicMat = paint(toon(0xffffff, { side: THREE.DoubleSide }), { scale: 0.14, relief: 0.75, vary: 0.5, color: ROCK_GLSL }), steelMat = paint(toon(0xffffff, { side: THREE.DoubleSide }), { scale: 0.10, relief: 0.6, vary: 0.55,
  color: 'float ru = texture2D(tPN, vec2(p.x * 0.11 + p.z * 0.11, p.y * 0.035)).r, sc = texture2D(tBrush, vec2(p.x * 0.4 + p.z * 0.4, p.y * 0.05)).b; c = mix(vec3(0.060, 0.070, 0.135), vec3(0.200, 0.215, 0.300), smoothstep(0.30, 0.66, sc)); c = mix(c, vec3(0.240, 0.095, 0.060), smoothstep(0.54, 0.72, ru + b * 0.4) * 0.8); c = mix(c, vec3(0.045, 0.095, 0.060), smoothstep(5.0, 0.0, p.y + b * 3.0) * 0.8);' });
const clothMat = paint(toon(0xffffff, { side: THREE.DoubleSide, vertexColors: true }), { scale: 0.3, relief: 0.5, vary: 0.4, color: 'if (vColor.r < 0.5 + 0.45 * texture2D(tPN, vec2(p.y * 0.21 + p.x * 0.4, p.z * 0.3)).r - 0.42) discard; c = mix(vec3(0.210, 0.018, 0.034), vec3(0.420, 0.040, 0.045), smoothstep(-0.2, 0.3, b));' });
{ const o = clothMat.onBeforeCompile; clothMat.onBeforeCompile = (sh, rr) => { o(sh, rr); sh.vertexShader = 'uniform float uPT;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n { float k = 1.0 - color.r; transformed.z += sin(uPT * 1.7 - k * 5.0 + position.x * 0.2) * k * 1.9; transformed.x -= (2.1 + 1.5 * sin(uPT * 1.1 - k * 3.0)) * k; }'); }; }
function swordGeo(seed, worn = 1) {   // one metre tall, point down; worn: how badly the edge is chipped
  const N = worn ? 26 : 8, h = (i) => hash2(seed, i), rings = []; for (let i = 0; i <= N; i++) { const t = i / N, y = -0.10 + t * 0.82, taper = Math.min(1, 0.12 + (t + 0.02) * 3.2), chip = worn && h(i) > 0.68 ? 0.62 + h(i + 50) * 0.25 : 1, w = 0.062 * taper * (1 - t * 0.12), th = 0.013 * taper; rings.push([[w * chip, y, 0], [w * 0.42, y, -th], [0, y, -th * 0.55], [-w * 0.42, y, -th], [-w * (worn && h(i + 90) > 0.8 ? 0.72 : 1), y, 0], [-w * 0.42, y, th], [0, y, th * 0.55], [w * 0.42, y, th]]); }
  const guard = [], G = 12; for (let i = 0; i <= G; i++) { const u = i / G * 2 - 1, a = Math.abs(u), k = 0.026 * (1 - a * 0.45) + (a > 0.9 ? 0.012 : 0); guard.push(oval(6, k, 0.024 * (1 - a * 0.3), 0).map(([x, , z]) => [u * 0.185, 0.735 + x + a * a * 0.05, z])); }
  const grip = []; for (let i = 0; i <= 14; i++) grip.push(oval(8, 0.0165 + (i % 2) * 0.003, 0.0145 + (i % 2) * 0.003, 0.75 + i * 0.0155)); const pom = [[0.012, 0.965], [0.030, 0.978], [0.034, 0.998], [0.022, 1.018], [0.006, 1.028]].map(([rr, y]) => oval(8, rr, rr * 0.8, y));
  const parts = [loft(rings), loft(guard), loft(grip), loft(pom)], g = mergeGeometries(parts); parts.forEach((p) => p.dispose()); return g;
}
function clothGeo(w, len, x, y, seed) { const g = new THREE.PlaneGeometry(w, len, 4, 14), pa = g.attributes.position, col = new Float32Array(pa.count * 3); for (let i = 0; i < pa.count; i++) { const k = (len / 2 - pa.getY(i)) / len; col[i * 3] = 1 - k; pa.setXYZ(i, x + pa.getX(i) * (1 - k * 0.35) - k * k * 0.05, y + pa.getY(i) - len / 2, 0.028 + Math.sin(k * 7 + seed) * 0.012); } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); return g; }
function gateGeo(seed) {   // two broken pillars and the start of an arch
  const parts = [], drum = (x, y, z, rr, h, tilt = 0) => { const g = loft([0, 0.12, 0.5, 0.88, 1].map((t, i) => oval(10, rr * (i === 0 || i === 4 ? 0.93 : 1) * (0.96 + 0.07 * hash2(seed + x, y + i)), rr * (0.95 + 0.08 * hash2(seed + y, x + i)), t * h))); g.rotateZ(tilt).translate(x, y, z); parts.push(g); };
  for (const s of [-1, 1]) { const top = s < 0 ? 6 : 4; for (let i = 0; i < top; i++) drum(s * 0.36, i * 0.125 - 0.06, (hash2(seed, i + s) - 0.5) * 0.014, 0.062, 0.121, (hash2(i, seed) - 0.5) * 0.03); drum(s * 0.36, -0.05, 0, 0.085, 0.09); }
  for (let i = 0; i < 6; i++) { const a = Math.PI - i * 0.235, g = loft([[-1, 1], [1, 1]].map(([k]) => [[0.045, 0.06], [-0.045, 0.06], [-0.045, -0.06], [0.045, -0.06]].map(([rr, z]) => { const A = a + k * 0.112, q = 0.36 + rr * (0.95 + 0.1 * hash2(i, seed)); return [Math.cos(A) * q, 0.695 + Math.sin(A) * q, z]; }))); parts.push(g); }
  drum(0.16, -0.03, 0.16, 0.06, 0.13, 1.35); drum(-0.08, -0.02, -0.14, 0.058, 0.12, 1.75); const g = mergeGeometries(parts); parts.forEach((p) => p.dispose()); return g;
}
{
  const steel = [], stone = [], cloth = []; RELICS.forEach(([kind, x, z, rot, h, lean], i) => {
    const o = new THREE.Object3D(); o.position.set(x, meadowH(x, z) - 0.02 * h, z); o.rotation.set(lean * 0.3, rot, lean, 'YXZ'); o.scale.setScalar(h); o.updateMatrix(); (kind === 'sword' ? steel : stone).push((kind === 'sword' ? swordGeo(i + 1) : gateGeo(i + 1)).applyMatrix4(o.matrix));
    if (kind === 'sword' && h > 10) cloth.push(clothGeo(0.042, 0.34, -0.13, 0.76, i).applyMatrix4(o.matrix), clothGeo(0.030, 0.22, 0.10, 0.76, i + 2).applyMatrix4(o.matrix));
    MEADOW.tall.push({ x, z, y: o.position.y, s: 1 }); if (kind === 'sword') MEADOW.map.foot(x, z, 0.12 * h, 0.8); else for (const s of [-1, 1]) MEADOW.map.foot(x + Math.cos(rot) * s * 0.36 * h, z - Math.sin(rot) * s * 0.36 * h, 0.17 * h, 0.85); });
  for (const [L, mat] of [[steel, steelMat], [stone, relicMat], [cloth, clothMat]]) { const m = new THREE.Mesh(mergeGeometries(L), mat); L.forEach((g) => g.dispose()); m.castShadow = mat !== clothMat; m.receiveShadow = true; MEADOW.group.add(m); }
}


/* ======================= Valley scenery: cliffs, lake, waterfalls, pines, wildlife ======================= */
// All procedural except the CC0 pines and deer (Quaternius).
const sceneryGroup = new THREE.Group(); MEADOW.group.add(sceneryGroup);
function hash2(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y) => vnoise(x, y) * 0.55 + vnoise(x * 2.1, y * 2.1) * 0.3 + vnoise(x * 4.3, y * 4.3) * 0.15;
const cliffMat = paint(new THREE.MeshToonMaterial({ vertexColors: true, side: THREE.DoubleSide, flatShading: true }), { scale: 0.075, relief: 0.55, vary: 0.34,
  color: `float hz = atan(p.x, -p.z) * 128.0, st = texture2D(tPN, vec2(hz * 0.0022, p.y * 0.055 + b * 0.04)).r, sk = texture2D(tPN, vec2(hz * 0.055, p.y * 0.012)).g; float top = smoothstep(0.50, 0.80, n.y + b * 0.4);
    c *= mix(0.72, 1.22, smoothstep(0.34, 0.62, st + b * 0.35)); c = mix(c, vec3(0.42, 0.290, 0.250), smoothstep(0.50, 0.85, texture2D(tPN, vec2(hz, p.y * 0.8) * 0.006).r + b * 0.25) * 0.35); c = mix(c, vec3(0.040, 0.075, 0.085), smoothstep(0.60, 0.80, sk) * 0.55 * (1.0 - top)); c = mix(c, mix(vec3(0.045, 0.120, 0.075), vec3(0.20, 0.22, 0.06), smoothstep(-0.2, 0.3, b)), top);` });
const ROCK_A = new THREE.Color(0.36, 0.32, 0.40), ROCK_B = new THREE.Color(0.135, 0.125, 0.215), GRASS_TOP = new THREE.Color(0.05, 0.12, 0.08), WET = new THREE.Color(0.10, 0.12, 0.20);

// How far the rock stands out from the smooth wall, `s` metres along it and `y` up, on a cliff `H` high: broad shoulders with sharp gullies
// between them, beds of stone that lie one on another (each with its own lip, undercut below), two terraces, and rubble heaped at the foot
function rockOut(s, y, H, k = 1) {
  const u = s / 17 + vnoise(s * 0.021, 4.2) * 2.4, cell = Math.floor(u), f = u - cell, big = Math.pow(Math.sin(Math.PI * f), 0.55), v = s / 5.3 + vnoise(s * 0.07, 8.1) * 1.3, fv = v - Math.floor(v);
  let o = (big * (3.2 + 5.6 * hash2(cell, 3)) - 3) * k + Math.pow(Math.sin(Math.PI * fv), 0.5) * 1.5 * hash2(Math.floor(v), 7);
  const Y = y + vnoise(s * 0.013, 9.3) * 9 + big * 1.6 + f * 1.2, bed = (Y + 4.6 * vnoise(Y * 0.17, cell * 0.13)) / 4.4, L = Math.floor(bed), t = bed - L, firm = THREE.MathUtils.smoothstep(vnoise(s * 0.055 + 31, Y * 0.09), 0.34, 0.62);   // beds of every thickness; where the rock is not firm its edges have crumbled away
  o += (hash2(L, 1) - 0.5) * 2.0 * firm + (t > 0.78 ? 1.3 : t < 0.30 ? -1.5 * (1 - t / 0.30) : 0) * firm + (hash2(L, Math.floor(s / (2.6 + 4 * hash2(L, 5)) + L * 0.37)) - 0.5) * 2.1 + (vnoise(s * 0.33, y * 0.30) - 0.5) * 2.4 * (1.2 - firm);
  for (const [at, wide, seed] of [[0.44, 3.4, 2], [0.74, 2.4, 6]]) { const h = H * (at + (vnoise(s * 0.03, seed) - 0.5) * 0.26); if (y < h) o += wide * k * THREE.MathUtils.smoothstep(vnoise(s * 0.045, seed + 20), 0.25, 0.55); }
  if (y < 6) o += Math.pow((6 - y) / 6, 1.5) * (5 + 5 * vnoise(s * 0.09, 14)) * k; return o;
}
// A cliff along an arc (wall) or round a closed ring (mesa), with a grassy top. Light and shade that never change are worked out here once: how deep a place lies between its neighbours, and whether the rock to the right and above keeps the low sun off it
function buildCliff({ cx, cz, r, a0, a1, segA, segY, hFn, wall, k = 1 }) {
  const pos = [], col = [], idx = [], c = new THREE.Color(), rows = segY + 1, topY = [], len = (a1 - a0) * r, W = segA + 1, out = new Float32Array(W * rows), Hs = [], full = r / WALL_R;
  for (let i = 0; i <= segA; i++) { const a = a0 + (a1 - a0) * i / segA, H = hFn(a); Hs.push(H); for (let j = 0; j <= segY; j++) { let o = rockOut(wall ? a * r : Math.cos(a) * r * 1.6 + 40 * cx, j / segY * H, H, k); if (wall) for (const [fa, w] of FALL_AT) { const d = Math.abs(a - fa) * r - w / 2; if (d < 7) o = Math.min(o, 1.7 + THREE.MathUtils.smoothstep(d, 0.2, 7) * 13); } out[i * rows + j] = o * (wall ? 1 : full * 9); } }
  const dA = len / segA, at = (i, j) => out[clamp(i, 0, segA) * rows + clamp(j, 0, segY)];
  for (let i = 0; i <= segA; i++) {
    const a = a0 + (a1 - a0) * i / segA, H = Hs[i], dY = H / segY, bx = cx + Math.sin(a) * r, bz = cz - Math.cos(a) * r, base = meadowH(bx, bz) - 3, along = SUN_SIDE.x * Math.cos(a) + SUN_SIDE.z * Math.sin(a), off = (wall ? 1 : -1) * (-SUN_SIDE.x * Math.sin(a) + SUN_SIDE.z * Math.cos(a));
    for (let j = 0; j <= segY; j++) {
      const t = j / segY, y = t * H, o = at(i, j), rr = wall ? r - o : (r + o) * (1 - t * 0.14); pos.push(cx + Math.sin(a) * rr, base + y, cz - Math.cos(a) * rr);
      let near = 0, n = 0; for (const [di, dj] of [[2, 0], [-2, 0], [4, 0], [-4, 0], [0, 2], [0, 3], [2, 2], [-2, 2]]) { near += at(i + di, j + dj); n++; } const ao = clamp(0.92 + (o - near / n) * 0.20, 0.30, 1.12);
      let lit = off < -0.25 ? 0 : 1; for (let q = 1; q <= 7 && lit > 0; q++) { const d = q * 1.5, over = at(Math.round(i + d * along / dA), Math.round(j + d * SUN_SIDE.y / dY)) - (o + d * off); if (over > 0) lit = Math.max(0, lit - over * 0.6); }
      c.copy(ROCK_B).lerp(ROCK_A, clamp(0.25 + 0.75 * fbm(a * 14, y * 0.2) + (o - near / n) * 0.12, 0, 1)).multiplyScalar(ao); c.r *= 0.56 + 0.62 * lit; c.g *= 0.60 + 0.46 * lit; c.b *= 0.80 + 0.12 * lit;   // shade leans to blue, light to gold
      if (t < 0.1) c.lerp(WET, (0.1 - t) * 5); if (t > 0.96) c.lerp(GRASS_TOP, (t - 0.96) / 0.04); col.push(c.r, c.g, c.b);
    }
    topY.push(base + H);
  }
  for (let i = 0; i < segA; i++) for (let j = 0; j < segY; j++) { const q = i * rows + j; idx.push(q, q + rows, q + 1, q + 1, q + rows, q + rows + 1); }
  // grassy top: a strip going outward (wall) or a cap (mesa)
  const startTop = pos.length / 3;
  if (wall) {
    for (let i = 0; i <= segA; i++) { const a = a0 + (a1 - a0) * i / segA; for (const [dr, dy] of [[0, 0.6], [12, 1.5], [40, 4]]) { const rr = r + dr; pos.push(cx + Math.sin(a) * rr, topY[i] + dy, cz - Math.cos(a) * rr); c.copy(GRASS_TOP).multiplyScalar(0.92 + 0.15 * hash2(i, dr)); col.push(c.r, c.g, c.b); } }
    for (let i = 0; i < segA; i++) for (let j = 0; j < 2; j++) { const q = startTop + i * 3 + j; idx.push(q, q + 3, q + 1, q + 1, q + 3, q + 4); }
    for (let i = 0; i < segA; i++) { const a = i * rows + segY, b = (i + 1) * rows + segY, ta = startTop + i * 3, tb = startTop + (i + 1) * 3; idx.push(a, b, ta, ta, b, tb); }   // the lip
  } else {
    const avg = topY.reduce((s, v) => s + v, 0) / topY.length; pos.push(cx, avg + 1.2, cz); col.push(GRASS_TOP.r, GRASS_TOP.g, GRASS_TOP.b);
    for (let i = 0; i < segA; i++) idx.push(i * rows + segY, (i + 1) * rows + segY, startTop);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, cliffMat); m.receiveShadow = false; sceneryGroup.add(m);
  return { topY, a0, a1, segA, r, cx, cz, at: (a, t) => at(Math.round((a - a0) / (a1 - a0) * segA), Math.round(t * segY)) };
}
const FALL_AT = [[0, 15], [-0.2, 7.5], [0.21, 7]], SUN_SIDE = sun.position.clone().sub(sun.target.position).normalize();   // turn and width of each waterfall; where the light on the rock comes from
const WALL_R = 128;
const wallH = (a) => 2.5 + (23.5 + 14 * fbm(a * 3 + 5, 1.7) - (Math.abs(a) < 0.1 ? 4 : 0)) * THREE.MathUtils.smoothstep(2 - Math.abs(a), 0.02, 0.62);   // both ends run out into the hills, for a hero who turns round
const wall = buildCliff({ cx: 0, cz: 0, r: WALL_R, a0: -2.0, a1: 2.0, segA: QF > 0.6 ? 430 : 260, segY: QF > 0.6 ? 46 : 30, hFn: wallH, wall: true });
const wallTopAt = (a) => { const f = (a - wall.a0) / (wall.a1 - wall.a0) * wall.segA, i = clamp(Math.floor(f), 0, wall.segA - 1); return wall.topY[i] + (wall.topY[i + 1] - wall.topY[i]) * (f - i); };
const MESAS = [[-30, -114, 8, 17], [28, -112, 7, 13], [-44, -84, 6, 9], [46, -90, 8, 14]].map(([x, z, r, h], n) =>
  buildCliff({ cx: x, cz: z, r, a0: 0, a1: Math.PI * 2, segA: 54, segY: 18, hFn: (a) => h + 3 * fbm(Math.cos(a) * 2 + n, Math.sin(a) + n), wall: false, k: 0.35 }));

// ---- lake: still, dark water holding the whole evening sky upside down ----
const WATER_Y = LAKE.y;
const waterMat = new THREE.ShaderMaterial({
  uniforms: { uTime: { value: 0 }, uSky: { value: new THREE.Color(1, 1, 1) }, tSky: { value: skyRT.texture }, tB: { value: brushTex }, tN: { value: noiseTex }, fogColor: { value: scene.fog.color }, fogDensity: { value: scene.fog.density }, uSunDir: sunU, uSunHue: hueU },
  transparent: true, depthWrite: false,
  vertexShader: `attribute float aDepth; varying float vDepth; varying vec3 vW; void main(){ vDepth = aDepth; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `uniform sampler2D tSky, tB, tN; uniform float uTime, fogDensity; uniform vec3 uSky, fogColor; varying float vDepth; varying vec3 vW; ${AIR_GLSL}
    void main(){ if (vDepth < 0.0) discard; vec3 v = cameraPosition - vW; float D = length(v); v /= D; vec2 a = texture2D(tB, vW.xz * vec2(0.020, 0.052) + vec2(uTime * 0.006, uTime * 0.011)).rg - 0.5, b = texture2D(tB, vW.xz * vec2(0.055, 0.13) - vec2(uTime * 0.012, uTime * 0.008)).rg - 0.5;
      vec3 n = normalize(vec3((a.x + b.x * 0.7) * 0.10, 1.0, (a.y + b.y * 0.7) * 0.20)), r = reflect(-v, n); r.y = abs(r.y) + 0.01; float fr = 0.12 + 0.88 * pow(1.0 - max(dot(n, v), 0.0), 3.0);
      float rl = length(r.xz), bq = dot(vW.xz, r.xz / rl), t = -bq + sqrt(max(bq * bq + 124.0 * 124.0 - dot(vW.xz, vW.xz), 0.0)), hy = t * r.y / rl; vec2 h = vW.xz + r.xz / rl * t; float az = atan(h.x, -h.y), cl = 27.0 + 11.0 * texture2D(tN, vec2(az * 0.5 + 0.3, 0.2)).r;   // the cliffs in the mirror
      vec3 sky = texture2D(tSky, vec2(atan(r.x, -r.z) / 6.28318 + 0.5, sqrt(asin(clamp(r.y, 0.0, 1.0)) / 1.5708))).rgb, rock = mix(vec3(0.035, 0.045, 0.105), vec3(0.13, 0.11, 0.18), smoothstep(0.4, 0.62, texture2D(tN, vec2(az * 3.0, hy * 0.03)).r)); rock = mix(rock, vec3(0.62, 0.66, 0.86), (step(abs(az), 0.045) + step(abs(az + 0.2), 0.022) + step(abs(az - 0.21), 0.02)) * 0.7); sky = mix(rock, sky, smoothstep(cl - 1.0, cl + 1.0, hy)) * uSky;
      vec3 deep = mix(vec3(0.050, 0.150, 0.150), vec3(0.010, 0.038, 0.075), smoothstep(0.1, 2.6, vDepth)) * uSky, col = mix(deep, sky, fr); float sp = pow(max(dot(r, uSunDir), 0.0), 90.0); col += vec3(1.6, 0.85, 0.42) * smoothstep(0.35, 0.5, sp + b.y * 0.5) * step(0.05, sp) * uSky;
      float f = texture2D(tN, vW.xz * 0.12 + uTime * 0.02).g, foam = smoothstep(0.30, 0.22, vDepth + (f - 0.5) * 0.5) * 0.8 + smoothstep(0.66, 0.70, f + a.x * 0.2) * smoothstep(1.3, 0.3, vDepth) * 0.35; col = mix(col, vec3(0.62, 0.64, 0.82) * uSky, foam);
      col = mix(col, airTint(fogColor, -v), (1.0 - exp(-fogDensity * fogDensity * D * D)) * 0.6); gl_FragColor = vec4(col, 0.97) * vec4(1.0); gl_FragColor.a = 0.97; }` });
{
  const g = new THREE.PlaneGeometry(LAKE.rx * 2.9, LAKE.rz * 2.9, 90, 70); g.rotateX(-Math.PI / 2); g.translate(LAKE.x, WATER_Y, LAKE.z);
  const pa = g.attributes.position, depth = new Float32Array(pa.count);
  for (let i = 0; i < pa.count; i++) depth[i] = WATER_Y - meadowH(pa.getX(i), pa.getZ(i));
  g.setAttribute('aDepth', new THREE.BufferAttribute(depth, 1));
  const lake = new THREE.Mesh(g, waterMat); lake.renderOrder = 2; sceneryGroup.add(lake);
}

// ---- waterfalls: torn veils of water, never two threads the same ----
const fallMat = new THREE.ShaderMaterial({ uniforms: { uTime: { value: 0 }, tN: { value: noiseTex }, uSky: waterMat.uniforms.uSky, fogColor: { value: scene.fog.color }, fogDensity: { value: scene.fog.density }, uSunDir: sunU, uSunHue: hueU }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  vertexShader: `attribute float aX; varying vec2 vUv; varying float vX; varying vec3 vD; void main(){ vUv = uv; vX = aX; vec4 w = modelMatrix * vec4(position, 1.0); vD = w.xyz - cameraPosition; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `uniform sampler2D tN; uniform float uTime, fogDensity; uniform vec3 uSky, fogColor; varying vec2 vUv; varying float vX; varying vec3 vD; ${AIR_GLSL}
    void main(){ float d = 1.0 - vUv.y, v = pow(d, 0.72), e = min(vUv.x, 1.0 - vUv.x) * 2.0; float a = texture2D(tN, vec2(vX * 0.045, v * 0.55 - uTime * 0.16)).r, b = texture2D(tN, vec2(vX * 0.16 + a * 0.05, v * 0.42 - uTime * 0.30)).g, c = texture2D(tN, vec2(vX * 0.42, v * 0.30 - uTime * 0.42)).g;
      float h = a * 0.45 + b * 0.40 + c * 0.30, body = h + min(e * 1.5, 0.55) - 0.34 - d * 0.16, al = smoothstep(0.42, 0.50, body); vec3 col = mix(vec3(0.115, 0.170, 0.360), vec3(0.330, 0.410, 0.660), smoothstep(0.44, 0.50, h)); col = mix(col, vec3(0.86, 0.80, 0.92), smoothstep(0.60, 0.67, h + d * d * 0.10)); col = mix(col, vec3(1.25, 1.02, 0.90), smoothstep(0.74, 0.80, h + d * d * 0.12)); col *= uSky;
      float mist = smoothstep(0.80, 1.0, d + (a - 0.5) * 0.25); col = mix(col, vec3(0.62, 0.62, 0.85) * uSky, mist); al = max(al * 0.95, mist * 0.75 * smoothstep(0.0, 0.3, e)); float D = length(vD); col = mix(col, airTint(fogColor, vD), 1.0 - exp(-fogDensity * fogDensity * D * D * 0.55)); gl_FragColor = vec4(col, al); }` });
const FALLS = FALL_AT.map(([a, w]) => {
  const rr = WALL_R - 6, x = Math.sin(a) * rr, z = -Math.cos(a) * rr;
  const top = wallTopAt(a) + 0.5, bottom = WATER_Y - 0.3, h = top - bottom;
  const g = new THREE.PlaneGeometry(w, h, 6, 12); const pa = g.attributes.position;
  g.setAttribute('aX', new THREE.BufferAttribute(new Float32Array(pa.count).map((_, i) => pa.getX(i) + a * 90), 1));
  for (let i = 0; i < pa.count; i++) { const yy = (pa.getY(i) + h / 2) / h; pa.setZ(i, Math.pow(1 - yy, 2) * 3 - 3 + Math.sin(pa.getX(i)) * 0.3); }   // bulge out at the top
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, fallMat); m.position.set(x, bottom + h / 2, z); m.lookAt(0, bottom + h / 2, 0); m.renderOrder = 3; sceneryGroup.add(m);
  return { x: x * 0.97, z: z * 0.97, w, base: bottom };
});

// ---- drifting valley haze over the lake ----
const hazeTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
})();
const hazes = [];
for (let i = 0; i < Math.round(6 * QF + 2); i++) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: hazeTex, transparent: true, color: 0xa9a6dc, opacity: rand(0.10, 0.2), depthWrite: false }));
  s.position.set(rand(-40, 40), WATER_Y + rand(0.5, 3), LAKE.z + rand(-25, 10)); s.scale.set(rand(22, 34), rand(5, 8), 1); s.userData.v = rand(0.4, 1.0);
  sceneryGroup.add(s); hazes.push(s);
}

// ---- birds: small flocks circling over the valley (built in code) ----
const birds = [];
const flock = (() => {
  const body = new THREE.SphereGeometry(0.22, 8, 6).toNonIndexed(), P = [], F = []; body.scale(1, 0.75, 2.4); for (let i = 0; i < body.attributes.position.count; i++) { P.push(body.attributes.position.getX(i), body.attributes.position.getY(i), body.attributes.position.getZ(i)); F.push(0); }
  for (const s of [1, -1]) for (const [x, y, z] of [[0, 0, -0.3], [0, 0, 0.35], [1.3, 0.05, 0.05]]) { P.push(x * s, y, z); F.push(s); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aW', new THREE.Float32BufferAttribute(F, 1)); g.computeVertexNormals();
  const n = Math.round(10 * QF + 2), beat = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); g.setAttribute('aF', beat); const mat = toon(0x20233a, { side: THREE.DoubleSide }); mat.onBeforeCompile = (sh) => { sh.vertexShader = 'attribute float aW, aF;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n { float a = aF * abs(aW); transformed = vec3(position.x * cos(a), position.y + abs(position.x) * sin(a) * abs(aW), position.z); }'); };
  const im = new THREE.InstancedMesh(g, mat, n); im.frustumCulled = false; sceneryGroup.add(im);
  for (let i = 0; i < n; i++) { const o = new THREE.Object3D(); o.userData = { ph: rand(0, 6.28), off: new THREE.Vector3(rand(-6, 6), rand(-3, 3), rand(-6, 6)), rad: rand(36, 50), sp: rand(0.09, 0.13), flock: i % 2 }; o.scale.setScalar(rand(1.3, 1.8)); birds.push(o); }
  return { im, beat };
})();

// ---- deer that graze by the lake and bolt when monsters come near ----
const deerList = [];
async function loadWildlife() {
  const [deer, stag] = await Promise.all(['Deer', 'Stag'].map((n) => gltfLoader.loadAsync(`./assets/animals/${n}.gltf`)));
  const make = (g, height, x, z) => {
    g.scene.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(g.scene), sc = height / (box.max.y - box.min.y);
    const model = SkeletonUtils.clone(g.scene); model.scale.setScalar(sc); model.position.y = -box.min.y * sc;
    model.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; o.material = paint(toonOf(o.material), { scale: 0.6, relief: 0.4, vary: 0.3, color: 'c = c * vec3(0.55, 0.50, 0.62);' }); } });
    const root = new THREE.Group(); root.add(model); root.position.set(x, meadowH(x, z), z); root.rotation.y = rand(0, 6.28); sceneryGroup.add(root);
    const mixer = new THREE.AnimationMixer(model), act = {};
    for (const [k, n] of [['idle', 'Idle'], ['eat', 'Eating'], ['walk', 'Walk'], ['run', 'Gallop']]) { const c = THREE.AnimationClip.findByName(g.animations, n); if (c) act[k] = mixer.clipAction(c); }
    const d = { root, mixer, act, home: new THREE.Vector3(x, 0, z), target: null, state: 'eat', t: rand(2, 6), cur: null, calm: 0 };
    deerList.push(d); deerPlay(d, 'eat');
  };
  make(deer, 1.35, -15, -60); make(deer, 1.3, -9, -63); make(stag, 1.75, 17, -61);
  if (QF > 0.6) make(deer, 1.3, 24, -66);
}
function deerPlay(d, k) { const a = d.act[k]; if (!a || d.cur === a) return; a.reset().fadeIn(0.3).play(); if (d.cur) d.cur.fadeOut(0.3); d.cur = a; }
function updateDeer(dt) {
  for (const d of deerList) {
    const p = d.root.position;
    let threat = null, best = 16;
    for (const m of monsters) { if (!m.alive) continue; const c = m.center(tmpC); const dd = Math.hypot(c.x - p.x, c.z - p.z); if (dd < best) { best = dd; threat = c.clone(); } }
    d.t -= dt;
    if (threat) {
      if (d.state !== 'flee') { d.state = 'flee'; const away = Math.sign(p.x - threat.x) || 1; d.target = new THREE.Vector3(away * rand(55, 70), 0, rand(-75, -55)); }
      d.calm = 0;
    } else if (d.state === 'flee') { d.calm += dt; if (d.calm > 6) { d.state = 'walk'; d.target = d.home.clone().add(new THREE.Vector3(rand(-4, 4), 0, rand(-3, 3))); } }
    else if (d.t <= 0) {
      const r = Math.random();
      if (r < 0.45) { d.state = 'eat'; d.t = rand(4, 9); } else if (r < 0.7) { d.state = 'idle'; d.t = rand(2, 4); }
      else { d.state = 'walk'; d.t = 8; d.target = d.home.clone().add(new THREE.Vector3(rand(-6, 6), 0, rand(-4, 4))); }
    }
    const moving = (d.state === 'walk' || d.state === 'flee') && d.target;
    if (moving) {
      const dx = d.target.x - p.x, dz = d.target.z - p.z, dist = Math.hypot(dx, dz), sp = d.state === 'flee' ? 9 : 1.3;
      if (dist < 0.6) { if (d.state === 'walk') { d.state = 'eat'; d.t = rand(4, 8); } }
      else {
        p.x += dx / dist * sp * dt; p.z += dz / dist * sp * dt;
        const want = Math.atan2(dx, dz); let diff = want - d.root.rotation.y; diff = Math.atan2(Math.sin(diff), Math.cos(diff)); d.root.rotation.y += diff * Math.min(1, dt * 5);
      }
    }
    p.y = meadowH(p.x, p.z);
    deerPlay(d, d.state === 'flee' ? 'run' : d.state === 'walk' ? 'walk' : d.state);
    d.mixer.update(dt);
  }
}

// ---- pines ----
async function loadScenery() {
  const pines = await Promise.all([1, 2, 3, 4, 5].map((i) => gltfLoader.loadAsync(`./assets/nature/Pine_${i}.gltf`).then((g) => recolor(g.scene, 'float l = dot(c, vec3(0.3, 0.6, 0.1)); c = mix(vec3(0.010, 0.034, 0.062), vec3(0.030, 0.085, 0.085), smoothstep(0.03, 0.2, l + b * 0.12)); c = mix(c, vec3(0.24, 0.18, 0.07), smoothstep(0.35, 0.9, dot(n, vec3(0.80, 0.52, -0.05)) + b * 0.9) * 0.6);'))));
  fixChance(23); const list = [[], [], [], [], []];
  const add = (x, y, z, s, kinds = 5) => list[Math.floor(Math.random() * kinds)].push({ x, y, z, rot: Math.random() * 6.28, s });
  // along the cliff tops
  for (let n = 0; n < Math.round(110 * QF); n++) {
    const a = rand(wall.a0 + 0.05, wall.a1 - 0.05), rr = WALL_R + rand(2, 26);
    add(Math.sin(a) * rr, wallTopAt(a) + 0.5 + (rr - WALL_R) * 0.1, -Math.cos(a) * rr, rand(0.9, 1.6), 2);   // so far off, two shapes are enough
  }
  // on the mesas
  for (const m of MESAS) for (let n = 0; n < 3; n++) { const a = rand(0, 6.28), rr = rand(0, m.r * 0.5); add(m.cx + Math.cos(a) * rr, m.topY[0] + 0.6, m.cz + Math.sin(a) * rr, rand(0.8, 1.3)); }
  // lake shore and the meadow edges (keeping the battle lane clear)
  for (let n = 0; n < Math.round(70 * QF); n++) {
    const x = rand(-100, 100), z = rand(-120, -20);
    const ld = lakeDist(x, z), r = Math.hypot(x, z);
    if (ld < 1.15 || inLane(x, z, 16) || nearBuilding(x, z, 9) || r > WALL_R - 8 || (r < 55 && Math.abs(x) < 30)) continue;
    add(x, meadowH(x, z) - 0.2, z, rand(0.9, 1.5));
  }
  freeChance(); const sizes = list.map((l) => l.length);
  pines.forEach((p, i) => scatterInstanced(p, list[i], { shadow: QF > 0.6, group: sceneryGroup }));
  console.info('Valley scenery loaded', sizes);
}
loadScenery().catch((e) => { freeChance(); console.warn('Pines not loaded:', e.message || e); });
loadWildlife().catch((e) => console.warn('Wildlife not loaded:', e.message || e));

freeChance();
MEADOW.update = (dt, t) => {
  followTurf();
  petals.material.uniforms.uC.value.copy(camera.position); petals.material.uniforms.uK.value.setScalar(1 - 0.7 * FOCUS.k);
  waterMat.uniforms.uTime.value = t; fallMat.uniforms.uTime.value = t;
  if (dt > 0) {
    for (const f of FALLS) {   // mist and spray at the foot of each fall
      if (Math.random() < dt * 9 * QF * f.w / 6) mistFX.spawn(f.x + rand(-f.w / 2, f.w / 2), f.base + rand(0, 1), f.z + rand(0, 3), rand(-1, 1), rand(1, 3), rand(0.5, 2), rand(2.5, 4), rand(4, 8), C(0xb9bce8), C(0x8f94cc), 0.1, 0.5, 1.2, 0.35);
      if (Math.random() < dt * 25 * QF) worldFX.spawn(f.x + rand(-f.w / 2, f.w / 2), f.base + 0.3, f.z + 1, rand(-2, 2), rand(2, 6), rand(0, 3), rand(0.5, 1), rand(0.3, 0.6), C(0xffffff), C(0xbfe8ff), -9, 0.3);
    }
    for (const h of hazes) { h.position.x += h.userData.v * dt; if (h.position.x > 50) h.position.x = -50; }
    birds.forEach((b, i) => {
      const u = b.userData, a = t * u.sp + (u.flock ? 3 : 0), cx = u.flock ? 30 : -25;
      const x = cx + Math.sin(a) * u.rad + u.off.x, z = -95 + Math.cos(a) * u.rad * 0.6 + u.off.z, y = 42 + u.off.y + Math.sin(t * 0.8 + u.ph) * 2;
      b.lookAt(x, y, z); b.position.set(x, y, z); b.updateMatrix(); flock.im.setMatrixAt(i, b.matrix); flock.beat.array[i] = Math.sin(t * 9 + u.ph) * 0.7;
    }); flock.im.instanceMatrix.needsUpdate = flock.beat.needsUpdate = true;
    updateDeer(dt);
  }
};
