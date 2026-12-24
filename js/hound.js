/* ======================= 🐕 Star Fang: the guardian hound ======================= */
// Make the hound sign and a guardian leaps out of a circle of light: white fur, a midnight saddle, a shrine rope with a gold star,
// and a mane and tail that burn with whichever element is in your other hand. It runs prey down, bites, shakes, throws, and moves on.
// The animal is sculpted here in code: a smooth body grown over a skeleton, then locks of fur, fangs and rope added on top.
const HOUND_TITLE = ['神犬・星牙', 'Star Fang'], HOUND_SIZE = 1.5, HOUND_BITES = 4;
const HOUND_BONES = [   // name, parent, joint (standing, facing +z, withers about one unit high; the mouth is modelled open)
  ['root', '', 0, 0.98, -0.1], ['hips', 'root', 0, 1.0, -0.3], ['chest', 'root', 0, 1.0, 0.05], ['neck', 'chest', 0, 1.08, 0.4], ['head', 'neck', 0, 1.45, 0.72], ['jaw', 'head', 0, 1.42, 0.86],
  ['earL', 'head', 0.09, 1.59, 0.75], ['earR', 'head', -0.09, 1.59, 0.75], ['tail0', 'hips', 0, 1.06, -0.68], ['tail1', 'tail0', 0, 1.14, -0.92], ['tail2', 'tail1', 0, 1.26, -1.15], ['tail3', 'tail2', 0, 1.42, -1.36],
  ...[['L', 1], ['R', -1]].flatMap(([s, k]) => [['fU' + s, 'chest', 0.16 * k, 0.92, 0.36], ['fL' + s, 'fU' + s, 0.175 * k, 0.6, 0.26], ['fP' + s, 'fL' + s, 0.175 * k, 0.24, 0.34], ['hU' + s, 'hips', 0.14 * k, 0.94, -0.5], ['hL' + s, 'hU' + s, 0.18 * k, 0.62, -0.38], ['hP' + s, 'hL' + s, 0.18 * k, 0.31, -0.7]]),
];
const HB = Object.fromEntries(HOUND_BONES.map((b, i) => [b[0], i]));
const HOUND_BODY = [   // tapered capsules: bone, a, b, radius at a, radius at b, blend, sideways squash
  ['chest', 0, 0.97, 0.34, 0, 1.0, -0.06, 0.27, 0.215, 0.1, 0.78], ['chest', 0, 0.86, 0.4, 0, 0.84, 0.1, 0.16, 0.13, 0.1, 0.8], ['root', 0, 1.02, -0.02, 0, 1.05, -0.36, 0.185, 0.15, 0.1, 0.82], ['hips', 0, 1.01, -0.42, 0, 0.99, -0.58, 0.19, 0.17, 0.1, 0.84],
  ['neck', 0, 1.06, 0.36, 0, 1.4, 0.67, 0.215, 0.135, 0.1, 0.84], ['head', 0, 1.5, 0.76, 0, 1.49, 0.86, 0.14, 0.125, 0.07, 0.95], ['head', 0, 1.46, 0.9, 0, 1.428, 1.19, 0.094, 0.056, 0.06, 0.88], ['head', 0, 1.462, 1.19, 0, 1.456, 1.222, 0.031, 0.028, 0.015, 1.15],
  ['head', 0.075, 1.455, 0.8, 0.055, 1.44, 0.98, 0.07, 0.04, 0.05, 1], ['head', 0.06, 1.545, 0.87, 0.045, 1.53, 0.95, 0.04, 0.024, 0.04, 1], ['jaw', 0, 1.4, 0.85, 0, 1.276, 1.085, 0.058, 0.034, 0.02, 0.95],
  ['fUL', 0.13, 0.92, 0.36, 0.17, 0.62, 0.27, 0.14, 0.075, 0.09, 0.8], ['fLL', 0.175, 0.62, 0.265, 0.175, 0.25, 0.34, 0.072, 0.044, 0.04, 1], ['fPL', 0.175, 0.25, 0.34, 0.175, 0.09, 0.38, 0.045, 0.05, 0.03, 1], ['fPL', 0.175, 0.05, 0.38, 0.175, 0.042, 0.49, 0.062, 0.048, 0.04, 1.15],
  ['hUL', 0.12, 0.93, -0.5, 0.175, 0.64, -0.39, 0.185, 0.095, 0.09, 0.72], ['hLL', 0.18, 0.63, -0.385, 0.18, 0.33, -0.68, 0.085, 0.048, 0.05, 1], ['hPL', 0.18, 0.32, -0.7, 0.18, 0.09, -0.6, 0.047, 0.044, 0.03, 1], ['hPL', 0.18, 0.05, -0.6, 0.18, 0.042, -0.48, 0.06, 0.047, 0.04, 1.15],
  ['tail0', 0, 1.05, -0.62, 0, 1.14, -0.9, 0.075, 0.05, 0.06, 1], ['tail1', 0, 1.14, -0.9, 0, 1.26, -1.15, 0.05, 0.04, 0.04, 1], ['tail2', 0, 1.26, -1.15, 0, 1.42, -1.36, 0.04, 0.025, 0.04, 1],
];
const houndPrim = (c, x, y, z) => { const bx = c[4] - c[1], by = c[5] - c[2], bz = c[6] - c[3], sq = c[10], px = (x - c[1]) / sq, py = y - c[2], pz = z - c[3], t = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1); return (Math.hypot(px - bx * t, py - by * t, pz - bz * t) - c[7] - (c[8] - c[7]) * t) * Math.min(1, sq); };
function houndField(x, y, z) { x = Math.abs(x); let d = 9; for (const c of HOUND_BODY) { const e = houndPrim(c, x, y, z), k = c[9], h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k * 0.25; } return d; }

function buildHoundGeo(h = 0.03) {
  const P = [], N = [], A = [], F = [], SI = [], SW = [], I = [];   // position, normal, paint (dark, mouth, glow, gold), fur (towards the tip, how loosely it moves), skin
  const vert = (p, n, paint, tip, flex, bones, w) => { P.push(...p); N.push(...n); A.push(...paint); F.push(tip, flex); SI.push(...bones); SW.push(...w); return P.length / 3 - 1; };
  // --- the body: a net pulled tight over the field ---
  const lo = [-0.36, -0.03, -1.44], n = [Math.ceil(0.72 / h) + 1, Math.ceil(1.74 / h), Math.ceil(2.82 / h)], [nx, ny, nz] = n, V = new Float32Array(nx * ny * nz), at = (i, j, k) => i + nx * (j + ny * k), id = new Int32Array(nx * ny * nz).fill(-1); lo[0] = -(nx - 1) * h / 2;
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i <= (nx - 1) >> 1; i++) V[at(i, j, k)] = V[at(nx - 1 - i, j, k)] = houndField(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
  const E = []; for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) E.push([a, a | b]);
  const grad = (x, y, z) => { const e = 0.006, g = [houndField(x + e, y, z) - houndField(x - e, y, z), houndField(x, y + e, z) - houndField(x, y - e, z), houndField(x, y, z + e) - houndField(x, y, z - e)], l = Math.hypot(...g) || 1; return g.map((v) => v / l); };
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const c = []; let m = 0; for (let q = 0; q < 8; q++) { c[q] = V[at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; if (c[q] < 0) m++; } if (!m || m === 8) continue;
    let x = 0, y = 0, z = 0, e = 0; for (const [a, b] of E) { if ((c[a] < 0) === (c[b] < 0)) continue; const t = c[a] / (c[a] - c[b]); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; e++; }
    x = lo[0] + (i + x / e) * h; y = lo[1] + (j + y / e) * h; z = lo[2] + (k + z / e) * h; let g = grad(x, y, z); const d = houndField(x, y, z); x -= g[0] * d; y -= g[1] * d; z -= g[2] * d; g = grad(x, y, z);
    const w = {}; for (const b of HOUND_BODY) { const v = Math.exp(-Math.max(0, houndPrim(b, Math.abs(x), y, z)) / 0.022), nm = x < 0 ? b[0].replace(/^([fh][ULP])L$/, '$1R') : b[0]; w[nm] = Math.max(w[nm] || 0, v); }
    const top = Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, 4), sum = top.reduce((s, b) => s + b[1], 0); while (top.length < 4) top.push(['root', 0]);
    const muzzle = z > 0.93 && y > 1.2, inner = muzzle && ((w.jaw || 0) > (w.head || 0) ? g[1] > 0.45 : g[1] < -0.55), s = (a, b, v) => clamp((v - a) / (b - a), 0, 1);
    let dark = Math.max(s(0.98, 1.12, y - 0.1 * Math.sin(z * 9)) * s(-0.86, -0.7, z) * s(0.34, 0.16, z), s(0.36, 0.24, y), z > 1.212 && y > 1.41 ? 1 : 0, s(1.5, 1.56, y) * s(0.98, 0.9, z) * s(0.055, 0.03, Math.abs(x)) * 0.9); if (z < -0.75) dark = Math.max(dark, 0.0);
    id[at(i, j, k)] = vert([x, y, z], g, [dark, inner ? 1 : 0, 0, 0], 0, 0, top.map((b) => HB[b[0]]), top.map((b) => b[1] / sum));
  }
  const quad = (a, b, c, d, f) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (f) I.push(a, b, c, a, c, d); else I.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const o = V[at(i, j, k)] < 0;
    if (o !== V[at(i + 1, j, k)] < 0) quad(id[at(i, j, k)], id[at(i, j - 1, k)], id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], !o);
    if (o !== V[at(i, j + 1, k)] < 0) quad(id[at(i, j, k)], id[at(i, j, k - 1)], id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], !o);
    if (o !== V[at(i, j, k + 1)] < 0) quad(id[at(i, j, k)], id[at(i - 1, j, k)], id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], !o); }
  // --- a lock of fur (or an ear, a fang, an eye): a flat curved blade that swells and then comes to a point ---
  const a3 = new THREE.Vector3(), b3 = new THREE.Vector3(), c3 = new THREE.Vector3(), o3 = new THREE.Vector3();
  const tuft = (bone, p, dir, out, len, w, o = {}) => {
    const D = new THREE.Vector3(...dir).normalize(), O = new THREE.Vector3(...out), sd = new THREE.Vector3().crossVectors(D, O).normalize(), up = new THREE.Vector3().crossVectors(sd, D).normalize(), R = o.rows || 5, S = 6, bend = new THREE.Vector3(...(o.bend || [0, 0, 0])), first = P.length / 3, flat = o.flat ?? 0.42, pa = o.paint || [0, 0, 0, 0], b2 = o.bone2;
    for (let i = 0; i <= R; i++) { const t = i / R, wd = w * (t < 0.3 ? 0.72 + 0.28 * Math.sin(t / 0.3 * 1.5708) : Math.pow(1 - (t - 0.3) / 0.7, o.point || 0.85)); a3.set(...p).addScaledVector(D, len * (t - (o.root ?? 0.12))).addScaledVector(bend, len * t * t);
      for (let j = 0; j < S; j++) { const th = j / S * 6.2832; b3.copy(sd).multiplyScalar(Math.cos(th) * wd).addScaledVector(up, Math.sin(th) * wd * flat); c3.copy(sd).multiplyScalar(Math.cos(th) * flat).addScaledVector(up, Math.sin(th)).normalize(); o3.copy(O).normalize(); c3.lerp(o3, o.soft ?? 0.45).normalize();
        vert([a3.x + b3.x, a3.y + b3.y, a3.z + b3.z], [c3.x, c3.y, c3.z], pa, t * (o.glow ?? 0), t * (o.flex ?? 0), [HB[bone], HB[b2 || bone], 0, 0], b2 ? [1 - t * 0.6, t * 0.6, 0, 0] : [1, 0, 0, 0]); } }
    for (let i = 0; i < R; i++) for (let j = 0; j < S; j++) { const a = first + i * S + j, b = first + i * S + (j + 1) % S; I.push(a, b, a + S, b, b + S, a + S); }
  };
  const r = seeded(77), rr = (a, b) => a + r() * (b - a), dk = [1, 0, 0, 0];
  // mane: rings of locks sweeping back from behind the ears down to the withers, longest along the crest
  for (let q = 0; q < 4; q++) { const t = q / 3, y = 1.45 - 0.4 * t, z = 0.62 - 0.36 * t, R0 = 0.125 + 0.1 * t, m = 11; for (let i = 0; i < m; i++) { const a = (i + (q % 2) * 0.5) / m * 6.2832, sx1 = Math.sin(a), cy = Math.cos(a), crest = Math.max(0, cy), ox = sx1, oy = cy * 0.76, oz = cy * -0.62; if (cy < -0.72 && q > 2) continue;
    tuft('neck', [sx1 * R0 * 0.84, y + oy * R0, z + oz * R0], [ox * 0.55 + rr(-0.1, 0.1), oy * 0.42 - 0.34 + crest * 0.35 - Math.max(0, -cy) * 0.35, -0.62 + Math.max(0, -cy) * 0.86], [ox, oy, oz], (0.25 + crest * 0.2) * rr(0.85, 1.2), 0.075 * rr(0.85, 1.15), { bend: [0, 0.1 + crest * 0.25, -0.1], glow: 0.55 + crest * 0.6, flex: 0.5 + crest * 0.5, bone2: 'chest', paint: crest > 0.75 ? dk : undefined }); } }
  for (const k of [-1, 1]) {
    for (let i = 0; i < 4; i++) tuft('head', [0.112 * k, 1.5 - i * 0.042, 0.8 - i * 0.012], [0.75 * k, -0.12 - i * 0.2, -0.72], [k, 0.1, 0.35], 0.21 - i * 0.018, 0.05, { bend: [0, -0.08, -0.12], flex: 0.3, glow: 0.35 });          // cheek ruff
    tuft(k > 0 ? 'earL' : 'earR', [0.088 * k, 1.585, 0.755], [0.3 * k, 1, -0.16], [0.35 * k, 0.1, 1], 0.32, 0.082, { flat: 0.34, root: 0.1, point: 0.95, paint: [0.0, 0, 0, 0], soft: 0.2, bend: [0.05 * k, 0, 0.1] });
    tuft(k > 0 ? 'earL' : 'earR', [0.09 * k, 1.6, 0.786], [0.3 * k, 1, -0.13], [0.35 * k, 0.1, 1], 0.23, 0.047, { flat: 0.2, root: 0.02, paint: dk, soft: 0.2, bend: [0.05 * k, 0, 0.1] });
    tuft('head', [0.083 * k, 1.5, 0.955], [0.56 * k, 0.40, -0.74], [0.74 * k, 0.12, 0.66], 0.125, 0.03, { flat: 0.42, root: 0.38, paint: [0, 0, 1, 0], rows: 4 });                                                              // eye
    tuft('head', [0.07 * k, 1.53, 0.985], [0.56 * k, 0.50, -0.68], [0.6 * k, 0.5, 0.62], 0.19, 0.022, { flat: 0.5, root: 0.3, paint: dk, rows: 4 });                                                                                 // brow line above it
    for (const [z, l, w] of [[1.17, 0.095, 0.018], [1.1, 0.036, 0.013], [1.055, 0.042, 0.014], [1.01, 0.046, 0.015]]) tuft('head', [0.04 * k + (1.17 - z) * 0.07 * k, 1.396, z], [0.05 * k, -1, z > 1.15 ? -0.12 : 0], [0, 0, 1], l, w, { flat: 0.8, root: 0.2, rows: 3, soft: 0, paint: [0, -1, 0, 0] });   // fangs
    for (const [t, l, w] of [[0.95, 0.075, 0.014], [0.7, 0.034, 0.012], [0.5, 0.036, 0.012]]) tuft('jaw', [0.026 * k + (1 - t) * 0.02 * k, 1.4 - 0.124 * t + 0.032, 0.85 + 0.235 * t + 0.012], [0.05 * k, 0.9, 0.42], [0, -0.4, 1], l, w, { flat: 0.8, root: 0.2, rows: 3, soft: 0, paint: [0, -1, 0, 0] });
    const L = k > 0 ? 'L' : 'R';
    tuft('fU' + L, [0.17 * k, 0.66, 0.2], [0.12 * k, -0.35, -1], [0.6 * k, -0.2, -0.8], 0.2, 0.05, { flex: 0.4, glow: 0.4 }); tuft('fL' + L, [0.175 * k, 0.5, 0.22], [0.1 * k, -0.6, -0.8], [0.4 * k, 0, -0.9], 0.17, 0.04, { flex: 0.4, glow: 0.5 });
    for (let i = 0; i < 4; i++) tuft('hU' + L, [(0.2 - i * 0.004) * k, 0.92 - i * 0.075, -0.6 + i * 0.012], [0.25 * k, -0.75, -0.75], [0.8 * k, 0.1, -0.6], 0.24, 0.062, { flex: 0.3, glow: 0.35, bend: [0, -0.1, 0] });
    for (const [b, y, z] of [['fP', 0.27, 0.3], ['hP', 0.33, -0.74]]) for (let i = 0; i < 3; i++) tuft(b + L, [(0.175 + (i - 1) * 0.03) * k, y - i * 0.03, z], [(i - 1) * 0.35 * k, 0.55, -0.9], [(i - 1) * 0.5, 0.2, -1], 0.2 - i * 0.02, 0.034, { paint: dk, flex: 0.9, glow: 1.25, bend: [0, 0.35, 0] });   // the element licks at its heels
  }
  for (let i = 0; i < 18; i++) { const row = i < 9 ? 0 : 1, a = (i % 9 - 4) / 4; tuft('chest', [a * 0.15, 0.93 - row * 0.1 - Math.abs(a) * 0.03 - (i % 2) * 0.05, 0.575 - row * 0.05 - Math.abs(a) * 0.12], [a * 0.35, -1, 0.3 - (i % 2) * 0.15], [a * 0.8, 0.1, 1], 0.27 * rr(0.85, 1.15), 0.072, { flex: 0.35, glow: 0.2, bend: [0, 0, -0.25] }); }   // chest ruff
  for (let i = 0; i < 8; i++) { const t = i / 7; tuft(i < 4 ? 'chest' : 'hips', [((i % 2) - 0.5) * 0.05, 1.2 - 0.03 * t, 0.2 - 0.8 * t], [((i % 2) - 0.5) * 0.2, 0.36, -1], [0, 1, 0.2], 0.24 * rr(0.9, 1.15), 0.06, { paint: dk, flex: 0.5, glow: 0.65, bend: [0, 0.12, 0] }); }   // ridge along the back
  for (const k of [-1, 1]) for (let i = 0; i < 10; i++) {   // overlapping coat on the shoulder and the haunch
    const f = i < 6, c = f ? i % 3 : (i - 6) % 2, row = f ? Math.floor(i / 3) : Math.floor((i - 6) / 2); tuft(f ? 'chest' : 'hips', [(f ? 0.198 - row * 0.012 : 0.165) * k, (f ? 1.06 : 1.06) - c * 0.085 - row * 0.04, (f ? 0.2 : -0.36) - row * 0.13 - c * 0.02], [0.16 * k, -0.42, -1], [k, 0.25, -0.1], (f ? 0.27 : 0.24) * rr(0.9, 1.12), 0.062, { flat: 0.3, flex: 0.2, glow: 0.3, soft: 0.6 }); }
  // tail: a great brush of flame
  const TB = ['tail0', 'tail1', 'tail2', 'tail3'], tp = [[0, 1.05, -0.64], [0, 1.14, -0.92], [0, 1.26, -1.15], [0, 1.42, -1.36]];
  for (let i = 0; i < 34; i++) { const t = Math.min(0.999, (i + 0.5) / 30), s = Math.min(2, Math.floor(t * 3)), u = Math.min(1, t * 3 - s), a = i * 2.4, p0 = tp[s], p1 = tp[s + 1], ax = [0, p1[1] - p0[1], p1[2] - p0[2]], ln = Math.hypot(...ax), sw = Math.sin(t * 2.6), o = [Math.sin(a), Math.cos(a) * 0.85, Math.cos(a) * 0.5];
    tuft(TB[Math.min(3, s + (u > 0.6 ? 1 : 0))], [o[0] * 0.04, p0[1] + ax[1] * u + o[1] * 0.04, p0[2] + ax[2] * u], [o[0] * 0.5, ax[1] / ln + o[1] * 0.45, ax[2] / ln], o, 0.24 + 0.32 * sw * rr(0.8, 1.15), 0.05 + 0.05 * sw, { flex: 0.6 + t * 0.6, glow: 0.7 + t * 0.6, bend: [0, 0.22, 0], paint: i % 5 === 0 ? dk : undefined }); }
  // --- shrine rope, paper streamers and the gold star ---
  const nd = new THREE.Vector3(0, 0.62, 0.78).normalize(), rx = new THREE.Vector3(1, 0, 0), ry = new THREE.Vector3().crossVectors(nd, rx).normalize(), rc = new THREE.Vector3(0, 1.045, 0.4), RU = 54, RV = 7, r0 = P.length / 3, dn = new THREE.Vector3();
  for (let i = 0; i <= RU; i++) { const a = i / RU * 6.2832; for (let j = 0; j < RV; j++) { const b = j / RV * 6.2832, tw = 0.78 + 0.34 * Math.abs(Math.sin(b * 1 + a * 13)); a3.copy(rx).multiplyScalar(Math.cos(a) * 0.95).addScaledVector(ry, Math.sin(a) * 1.12); dn.copy(a3).normalize(); b3.copy(rc).addScaledVector(a3, 0.242); const wob = 0.034 * tw; c3.copy(dn).multiplyScalar(Math.cos(b)).addScaledVector(nd, Math.sin(b)); b3.addScaledVector(c3, wob * 1.25); vert([b3.x, b3.y, b3.z], [c3.x, c3.y, c3.z], [0, 0, 0, 0.55 + (tw < 0.92 ? 0.0 : 0.15)], 0, 0, [HB.neck, HB.chest, 0, 0], [0.45, 0.55, 0, 0]); } }
  for (let i = 0; i < RU; i++) for (let j = 0; j < RV; j++) { const a = r0 + i * RV + j, b = r0 + i * RV + (j + 1) % RV; I.push(a, a + RV, b, b, a + RV, b + RV); }
  for (const k of [-0.62, 0.62]) {   // red tassels either side of the star
    const an = -1.5708 + k, o = new THREE.Vector3().copy(rx).multiplyScalar(Math.cos(an) * 0.95).addScaledVector(ry, Math.sin(an) * 1.12), q0 = rc.clone().addScaledVector(o, 0.242).addScaledVector(o.clone().normalize(), 0.06), red = [0, 0, 0, -1], out = [o.x, 0.2, 0.9];
    tuft('neck', [q0.x, q0.y + 0.02, q0.z + 0.02], [0, -1, 0.1], out, 0.075, 0.034, { flat: 0.9, root: 0.4, bone2: 'chest', paint: [0, 0, 0, 0.8], rows: 4, point: 0.5 });
    for (const i of [-1, 0, 1]) tuft('neck', [q0.x + i * 0.014, q0.y - 0.02, q0.z + 0.03], [i * 0.13, -1, 0.12], out, 0.26 - Math.abs(i) * 0.03, 0.034, { flat: 0.6, root: 0, bone2: 'chest', paint: red, flex: 0.75, bend: [0, 0, 0.05] }); }
  const sc = new THREE.Vector3(0, 0.825, 0.69), sn = new THREE.Vector3(0, -0.1, 1).normalize(), su = new THREE.Vector3(0, 1, 0.1).normalize(), star = (m, d, w) => vert([m.x, m.y, m.z], [d.x, d.y, d.z], [0, 0, 0, w], 0, 0, [HB.neck, HB.chest, 0, 0], [0.45, 0.55, 0, 0]);
  for (let i = 0; i < 8; i++) { const pt = (q) => { const a = q / 8 * 6.2832, l = q % 2 ? 0.042 : q % 4 ? 0.095 : 0.135; return sc.clone().addScaledVector(rx, Math.sin(a) * l).addScaledVector(su, Math.cos(a) * l); }, A0 = pt(i), B0 = pt(i + 1), C0 = sc.clone().addScaledVector(sn, 0.045), nrm = new THREE.Vector3().crossVectors(B0.clone().sub(A0), C0.clone().sub(A0)).normalize(); if (nrm.z < 0) nrm.negate(); I.push(star(A0, nrm, 1), star(C0, nrm, 1), star(B0, nrm, 1)); }
  for (let i = 0; i < I.length; i += 3) {   // every face must look outwards, or the ink hull would cover the body
    const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    if ((uy * vz - uz * vy) * (N[a] + N[b] + N[c]) + (uz * vx - ux * vz) * (N[a + 1] + N[b + 1] + N[c + 1]) + (ux * vy - uy * vx) * (N[a + 2] + N[b + 2] + N[c + 2]) < 0) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; }
  }
  const g = new THREE.BufferGeometry(), f = (nm, a, s) => g.setAttribute(nm, new THREE.Float32BufferAttribute(a, s)); f('position', P, 3); f('normal', N, 3); f('aPaint', A, 4); f('aFur', F, 2); f('skinWeight', SW, 4); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4)); g.setIndex(I); return g;
}

/* ---- paint: flat cel tones, brush-edged markings, burning tips, an ink line around everything ---- */
const HOUND_VS = `#include <common>
  #include <skinning_pars_vertex>
  attribute vec4 aPaint; attribute vec2 aFur; uniform float uInk, uTime; uniform vec3 uWind; varying vec3 vN, vW, vO; varying vec4 vP; varying float vT;
  void main(){ vec3 objectNormal = normal, transformed = position;
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
    vec4 w = modelMatrix * vec4(transformed, 1.0); vN = normalize(mat3(modelMatrix) * objectNormal); float f = aFur.y * aFur.y, ph = position.x * 9.0 + position.z * 7.0 + position.y * 5.0;
    w.xyz += (uWind + vec3(sin(uTime * 7.0 + ph) * 0.07, sin(uTime * 9.0 + ph * 1.3) * 0.08 + 0.03, cos(uTime * 6.0 + ph * 0.8) * 0.06)) * f;
    if (uInk > 0.0) w.xyz += vN * uInk * (0.35 + 0.055 * distance(w.xyz, cameraPosition)) * (aPaint.y < -0.5 || aPaint.z > 0.5 ? 0.35 : 1.0);
    vW = w.xyz; vO = position; vP = aPaint; vT = aFur.x; gl_Position = projectionMatrix * viewMatrix * w; }`;
const HOUND_GONE = `float goneK(){ return texture2D(tN, vO.zy * 0.55).r * 0.65 + texture2D(tN, vO.xz * 1.3 + 0.3).g * 0.2 + (1.5 - vO.y) * 0.18; }`;
const houndU = { uTime: { value: 0 }, uWind: { value: new THREE.Vector3() }, uGone: { value: 0 }, uForm: { value: 1 }, uHot: { value: new THREE.Color() }, uCore: { value: new THREE.Color() }, uBody: { value: new THREE.Color() } };
const houndMat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...houndU, uInk: { value: 0 }, uL: STONE.light, uKey: STONE.key, tN: { value: noiseTex }, uGP: { value: glowPos }, uGC: { value: glowCol }, uFog: { value: scene.fog.color }, uFogD: { value: scene.fog.density } }, vertexShader: HOUND_VS,
  fragmentShader: `uniform vec3 uL, uKey, uFog, uHot, uCore, uBody; uniform float uFogD, uTime, uGone, uForm; uniform sampler2D tN; uniform vec4 uGP[${GLOWS}]; uniform vec3 uGC[${GLOWS}]; varying vec3 vN, vW, vO; varying vec4 vP; varying float vT;
  float aa(float e, float x){ float w = max(fwidth(x), 1e-4) * 0.8; return smoothstep(e - w, e + w, x); }
  vec3 tone(vec3 l, vec3 m, vec3 s, float k){ return mix(mix(s, m, aa(0.4, k)), l, aa(0.6, k)); }
  ${HOUND_GONE}
  void main(){
    float gk = goneK(); if (uGone > 0.0 && gk < uGone * 1.25) discard;
    vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0), V = normalize(cameraPosition - vW); float fr = 1.0 - max(dot(n, V), 0.0);
    float st = texture2D(tN, vec2(vO.z * 0.55 + vO.x * 0.4, vO.y * 2.2 + vO.z * 0.7)).g - 0.5, lit = dot(n, uL) * 0.5 + 0.5 + st * 0.13;
    vec3 col = tone(vec3(1.12, 1.12, 1.14), vec3(0.50, 0.55, 0.84), vec3(0.17, 0.17, 0.42), lit);                                             // moon-white fur, violet shade
    col = mix(col, tone(vec3(0.060, 0.080, 0.27), vec3(0.026, 0.034, 0.14), vec3(0.012, 0.012, 0.055), lit), aa(0.5, vP.x + st * 0.7));          // midnight markings with a brushed edge
    col = mix(col, col * 0.72, aa(0.7, st + 0.5) * (1.0 - aa(0.62, lit)) * 0.55);                                                            // a few strokes of hair in the shade
    if (vP.w > 0.2) col = tone(vec3(1.25, 0.86, 0.34), vec3(0.72, 0.38, 0.12), vec3(0.30, 0.13, 0.12), lit + (vP.w - 0.7) * 0.5); else if (vP.w < -0.5) col = tone(vec3(0.78, 0.06, 0.07), vec3(0.42, 0.02, 0.06), vec3(0.15, 0.01, 0.05), lit);
    if (vP.y > 0.5) col = mix(vec3(0.16, 0.02, 0.07), vec3(0.62, 0.10, 0.16), aa(0.45, lit)); else if (vP.y < -0.5) col = mix(vec3(0.74, 0.72, 0.86), vec3(1.2, 1.18, 1.1), aa(0.42, lit));
    col *= uKey; for (int i = 0; i < ${GLOWS}; i++) { vec3 vp = (viewMatrix * vec4(vW, 1.0)).xyz, L = uGP[i].xyz - vp; float D2 = dot(L, L), k = dot((viewMatrix * vec4(n, 0.0)).xyz, L) / sqrt(D2 + 0.01); col += uGC[i] * (col * 0.7 + 0.04) * (aa(0.05, k) * 0.4 + aa(0.5, k) * 0.5) * uGP[i].w / (D2 + 14.0) * 0.06; }
    float rim = aa(0.62, fr * (0.75 + 0.35 * n.y)); col += uBody * rim * 0.45;
    float flow = texture2D(tN, vec2(vO.x * 1.5 + vO.z, vO.y * 1.2 - uTime * 0.9)).r - 0.5, tp = vT + flow * 0.45; col = mix(col, uBody, aa(0.5, tp)); col = mix(col, uHot, aa(0.66, tp)); col = mix(col, uCore, aa(0.92, tp));   // fur turning into flame
    if (vP.z > 0.5) col = mix(uHot * 1.3, uCore * 1.5, aa(0.5, 1.0 - fr));
    if (uForm < 1.0) { float k = gk * 0.8 + 0.1; vec3 ink = mix(vec3(0.03, 0.025, 0.09), uHot * 1.2, aa(0.55, fr)); ink = mix(ink, uCore, vP.z); col = mix(col, ink, 1.0 - aa(k, uForm * 1.1)); col = mix(col, uCore, (1.0 - aa(0.07, abs(k - uForm * 1.1))) * step(0.001, uForm)); }   // born as ink and light; the colour floods in
    if (uGone > 0.0) col = mix(uCore, mix(uHot, col, aa(uGone * 1.25 + 0.12, gk)), aa(uGone * 1.25 + 0.04, gk));
    float d = distance(vW, cameraPosition); gl_FragColor = vec4(mix(uFog, col, exp(-d * d * uFogD * uFogD)), 1.0); }` });
const houndInk = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { ...houndU, uInk: { value: 0.03 }, tN: { value: noiseTex }, uFog: { value: scene.fog.color }, uFogD: { value: scene.fog.density } }, vertexShader: HOUND_VS,
  fragmentShader: `uniform vec3 uFog, uHot, uBody; uniform float uFogD, uGone; uniform sampler2D tN; varying vec3 vN, vW, vO; varying vec4 vP; varying float vT; ${HOUND_GONE}
    void main(){ if (uGone > 0.0 && goneK() < uGone * 1.25 + 0.02) discard; float d = distance(vW, cameraPosition); gl_FragColor = vec4(mix(uFog, mix(vec3(0.035, 0.025, 0.10), uBody * 0.55, smoothstep(0.45, 0.8, vT)), exp(-d * d * uFogD * uFogD)), 1.0); }` });
const houndGhostMat = (k) => new THREE.ShaderMaterial({ ...PREMUL, side: THREE.FrontSide, uniforms: { uInk: { value: 0 }, uTime: houndU.uTime, uWind: houndU.uWind, uBody: houndU.uBody, uHot: houndU.uHot, uA: { value: 0 } }, vertexShader: HOUND_VS,
  fragmentShader: `uniform vec3 uBody, uHot; uniform float uA; varying vec3 vN, vW; varying float vT; void main(){ float f = 1.0 - max(dot(normalize(vN), normalize(cameraPosition - vW)), 0.0), a = (0.03 + smoothstep(0.5, 0.95, f) * 0.6) * uA; gl_FragColor = vec4(mix(uBody, uHot, f * f) * a, a * 0.25); }` });

/* ---- the spectral maw: two jaws of light, as big as the prey needs, that slam shut around it ---- */
const mawGeo = (() => {
  const P = [], N = [], T = [], I = [], cone = (p, d, l, w) => { const D = new THREE.Vector3(...d).normalize(), sd = new THREE.Vector3().crossVectors(D, AXIS_Z).normalize(), up = new THREE.Vector3().crossVectors(sd, D), f = P.length / 3; for (let i = 0; i <= 5; i++) { const t = i / 5, ww = w * Math.pow(1 - t, 0.8), c = [p[0] + D.x * l * t, p[1] + D.y * l * t, p[2] + D.z * l * t - l * 0.22 * t * t]; for (let j = 0; j < 7; j++) { const a = j / 7 * 6.2832, x = sd.x * Math.cos(a) + up.x * Math.sin(a), y = sd.y * Math.cos(a) + up.y * Math.sin(a), z = sd.z * Math.cos(a) + up.z * Math.sin(a); P.push(c[0] + x * ww, c[1] + y * ww, c[2] + z * ww); N.push(x, y, z); T.push(t); } } for (let i = 0; i < 5; i++) for (let j = 0; j < 7; j++) { const a = f + i * 7 + j, b = f + i * 7 + (j + 1) % 7; I.push(a, a + 7, b, b, a + 7, b + 7); } };
  const arc = (q) => [Math.sin(q * 1.5) * 0.56, 0.36, 0.28 + Math.cos(q * 1.5) * 0.72], L = [[0.09, 0.2, 0.05], [0.31, 0.62, 0.095], [0.5, 0.26, 0.07], [0.66, 0.34, 0.085], [0.82, 0.3, 0.085], [0.97, 0.24, 0.08]];
  for (const k of [-1, 1]) for (const [q, l, w] of L) cone(arc(q * k), [Math.sin(q * k) * -0.12, -1, 0.05], l, w);
  const f = P.length / 3, SU = 36; for (let i = 0; i <= SU; i++) { const q = i / SU * 2 - 1, c = arc(q * 1.06), o = [Math.sin(q * 1.5), 0, Math.cos(q * 1.5)], r = 0.075 * (1.15 - Math.abs(q) * 0.6); for (let j = 0; j < 7; j++) { const a = j / 7 * 6.2832; P.push(c[0] + o[0] * Math.cos(a) * r, c[1] + 0.02 + Math.sin(a) * r * 1.3, c[2] + o[2] * Math.cos(a) * r); N.push(o[0] * Math.cos(a), Math.sin(a), o[2] * Math.cos(a)); T.push(-0.4); } } for (let i = 0; i < SU; i++) for (let j = 0; j < 7; j++) { const a = f + i * 7 + j, b = f + i * 7 + (j + 1) % 7; I.push(a, a + 7, b, b, a + 7, b + 7); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(T, 1)); g.setIndex(I); return g;
})();
const maw = (() => {
  const mat = new THREE.ShaderMaterial({ ...PREMUL, depthWrite: true, uniforms: { uA: { value: 0 }, uTime: houndU.uTime, tN: { value: noiseTex }, ...palU(PAL.water) }, vertexShader: `attribute float aT; varying float vT; varying vec3 vN, vV, vO; void main(){ vT = aT; vO = position; vec4 m = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -m.xyz; gl_Position = projectionMatrix * m; }`,
    fragmentShader: `uniform float uA, uTime; uniform sampler2D tN; varying float vT; varying vec3 vN, vV, vO; ${CEL_GLSL} void main(){ float k = texture2D(tN, vO.xy * 0.8 + vec2(0.0, uTime * 0.6)).r; if (k > uA * 1.3) discard; float f = 1.0 - abs(dot(normalize(vN), normalize(vV))); float e = f + (k - 0.5) * 0.3 - vT * 0.12; vec3 c = mix(min(cCore, vec3(1.25)), min(cHot, vec3(1.3)), aa(0.30, e)); c = mix(c, cBody * 0.9, aa(0.52, e)); c = mix(c, cBody * 0.45, aa(0.70, e)); if (vT < -0.2) c = mix(cBody, cBody * 0.4, aa(0.45, f)); c = mix(c, cEdge * 0.6, aa(0.88, f)); gl_FragColor = vec4(c, 1.0); }` });
  const g = new THREE.Group(), U = new THREE.Group(), L = new THREE.Group(), a = new THREE.Mesh(mawGeo, mat), b = new THREE.Mesh(mawGeo, mat); for (const m of [a, b]) { m.frustumCulled = false; m.renderOrder = 6; } b.scale.set(0.93, -1, 0.94); U.add(a); L.add(b); g.add(U, L); g.visible = false; scene.add(g);
  let t = -1, dur = 0.3, size = 1; const at = new THREE.Vector3(); let who = null;
  return { mat, group: g, open(h, yaw, d) { who = h; dur = d; t = 0; h.center(at); size = 0.8 + h.radius * 1.3; g.rotation.set(0, yaw, 0); }, stop() { t = -1; g.visible = false; who = null; }, shut() { if (t >= 0) t = Math.max(t, dur + 0.02); },
    update(dt) { if (t < 0) return; t += dt; if (who && (who.alive || (who.deadT || 9) < 1.2)) who.center(at); const p = PAL[ELEM_IDS[hound.el]], u = mat.uniforms; u.cCore.value = p.core; u.cHot.value = p.hot; u.cBody.value = p.body; u.cEdge.value = p.edge;
      const snap = clamp((t - dur + 0.05) / 0.07, 0, 1), out = clamp((t - dur - 0.05) / 0.14, 0, 1), open = (1 - snap * snap) * easeOut(clamp(t / 0.16, 0, 1)) * 0.95; U.rotation.x = -open; L.rotation.x = open; u.uA.value = Math.min(clamp(t / 0.1, 0, 1), 1 - out) * 0.62; const s = size * (0.6 + 0.4 * easeOut(clamp(t / 0.16, 0, 1))) * (1 + 0.12 * snap * (1 - out)); g.scale.setScalar(s); g.position.copy(at); g.position.x -= Math.sin(g.rotation.y) * s * 0.5; g.position.z -= Math.cos(g.rotation.y) * s * 0.5; g.visible = true; if (out >= 1) { t = -1; g.visible = false; who = null; } } };
})();

/* ---- glowing paw prints ---- */
const prints = (() => {
  const [c, g] = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; return [c, c.getContext('2d')]; })(); g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(64, 62); g.bezierCurveTo(92, 62, 104, 96, 88, 106); g.bezierCurveTo(76, 112, 72, 102, 64, 102); g.bezierCurveTo(56, 102, 52, 112, 40, 106); g.bezierCurveTo(24, 96, 36, 62, 64, 62); g.fill(); for (const [x, y, a] of [[26, 58, -0.45], [48, 32, -0.12], [80, 32, 0.12], [102, 58, 0.45]]) { g.beginPath(); g.ellipse(x, y, 11, 17, a, 0, 7); g.fill(); }
  const N = 48, m = new THREE.InstancedMesh(quadGeo, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), N), list = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), K = new THREE.Color(); m.setColorAt(0, K); m.count = 0; m.frustumCulled = false; m.renderOrder = 1; scene.add(m);
  return { mesh: m, list, add(x, z, yaw, s = 0.42) { if (list.length >= N) list.shift(); list.push({ x, z, y: groundH(x, z) + 0.05, yaw, s, t: 0, c: PAL[ELEM_IDS[hound.el]].hot }); }, update(dt) { if (!list.length && !m.count) return; let n = 0; for (let i = list.length - 1; i >= 0; i--) { const p = list[i]; p.t += dt; const k = 1 - p.t / 2.2; if (k <= 0) { list.splice(i, 1); continue; } M.compose(tmpV.set(p.x, p.y, p.z), Q.setFromEuler(E.set(-Math.PI / 2, p.yaw + Math.PI, 0, 'YXZ')), S.setScalar(p.s * easeBack(p.t / 0.12))); m.setMatrixAt(n, M); m.setColorAt(n, K.copy(p.c).multiplyScalar(k * k * 1.1)); n++; } m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } };
})();

/* ---- the animal itself: skeleton, skin, after-images ---- */
const hound = { on: false, st: '', t: 0, life: 0, el: 0, bites: 0, side: 1, prey: null, done: new Set(), p: new THREE.Vector3(), from: new THREE.Vector3(), to: new THREE.Vector3(), v: 0, yaw: 0, yawV: 0, ph: 0, y: 0, tick: 0, poseT: 0, poseK: 0, ghostT: 0, gi: 0, eyes: [[], []], step: [], rig: null };
function houndRig() {
  if (hound.rig) return hound.rig;
  const geo = buildHoundGeo(QUALITY === 'high' ? 0.03 : 0.038), bones = HOUND_BONES.map(([n]) => { const b = new THREE.Bone(); b.name = n; return b; }), g = new THREE.Group();
  HOUND_BONES.forEach(([, par, x, y, z], i) => { const p = par ? HOUND_BONES[HB[par]] : [0, 0, 0, 0, 0]; bones[i].position.set(x - p[2], y - p[3], z - p[4]); (par ? bones[HB[par]] : g).add(bones[i]); });
  const skel = new THREE.Skeleton(bones.slice()), mk = (m) => { const s = new THREE.SkinnedMesh(geo, m); s.frustumCulled = false; g.add(s); return s; }, body = mk(houndMat), ink = mk(houndInk); g.updateMatrixWorld(true); skel.calculateInverses(); body.bind(skel, new THREE.Matrix4()); ink.bind(skel, new THREE.Matrix4()); body.castShadow = true;
  g.scale.setScalar(HOUND_SIZE); g.visible = false; scene.add(g);
  const mouth = new THREE.Object3D(); mouth.position.set(0, -0.055, 0.42); bones[HB.head].add(mouth); const eyes = [1, -1].map((k) => { const o = new THREE.Object3D(); o.position.set(0.1 * k, 0.06, 0.2); bones[HB.head].add(o); return o; });
  const ghosts = Array.from({ length: QUALITY === 'high' ? 4 : 2 }, () => { const sk = new THREE.Skeleton(bones.slice(), skel.boneInverses), m = new THREE.SkinnedMesh(geo, houndGhostMat()); sk.computeBoneTexture(); sk.update = () => {}; m.bind(sk, new THREE.Matrix4()); m.frustumCulled = false; m.renderOrder = 4; m.visible = false; scene.add(m); return { m, sk, k: 0 }; });
  const rib = [0, 1].map(() => new Ribbon(22, 0xffffff, 'core', 0, 1)); rib.forEach((q) => { q.mesh.visible = false; });
  return hound.rig = { g, bones, skel, body, ink, mouth, eyes, ghosts, rib, geo, cur: HOUND_BONES.map(() => [0, 0, 0]), rootY: 0 };
}
// Joint angles are written "positive = leg swings forward / nose lifts". Order for a leg: upper, lower, foot.
const HP0 = { pitch: 0, y: 0, hips: 0, chest: 0, neck: 0, head: 0, jaw: 0.02, fL: [0, 0, 0], fR: [0, 0, 0], hL: [0, 0, 0], hR: [0, 0, 0], tail: 0.1, ear: 0 };
const HOUND_POSE = {
  stand: { ...HP0, fL: [0.06, 0, 0], hR: [-0.12, 0.04, 0] },
  crouch: { ...HP0, pitch: -0.12, y: -0.3, neck: -0.35, head: 0.35, jaw: 0.25, fL: [0.75, -1.1, 0.35], fR: [0.55, -0.95, 0.4], hL: [0.75, -0.9, 0.55], hR: [0.6, -0.8, 0.5], tail: -0.1, ear: -0.5 },
  leap: { ...HP0, hips: -0.22, chest: 0.16, neck: 0.12, head: 0.1, jaw: 0.95, fL: [1.35, 0.3, -0.35], fR: [1.1, 0.45, -0.5], hL: [-1.0, -0.2, 0.05], hR: [-0.8, -0.3, 0.1], tail: 0.35, ear: -0.7 },
  howl: { ...HP0, pitch: 0.1, neck: 0.5, head: 0.75, jaw: 0.75, hips: 0.08, fL: [0.12, 0, 0], fR: [-0.05, 0, 0], hL: [0.05, -0.1, 0.1], hR: [-0.2, 0, 0.1], tail: -0.45, ear: -0.9 },
  bite: { ...HP0, pitch: -0.06, y: -0.12, neck: -0.12, head: 0.0, jaw: 0.12, fL: [0.65, -0.5, 0.1], fR: [0.45, -0.4, 0.1], hL: [-0.45, -0.25, 0.3], hR: [-0.65, -0.1, 0.2], tail: 0.3, ear: -0.9 },
  flip: { ...HP0, hips: 0.5, chest: -0.32, neck: -0.2, head: -0.2, jaw: 0.3, fL: [0.4, 1.1, -1.2], fR: [0.2, 1.2, -1.2], hL: [0.8, -1.2, 1.1], hR: [0.65, -1.1, 1.0], tail: 0.6, ear: -0.4 },
};
function gallop(ph) {   // rotary gallop: hind pair gathers under the body, front pair reaches, the spine works like a bow
  const f = (a) => { const s = Math.sin(a), k = Math.max(0, Math.cos(a)); return [0.12 + 0.98 * s, 0.1 + 0.95 * k, -0.2 - 1.2 * k]; }, h = (a) => { const s = Math.sin(a), k = Math.max(0, Math.cos(a)); return [0.05 + 1.0 * s, -0.12 - 0.85 * k, 0.15 + 0.95 * k]; }, s = Math.sin(ph + 0.25);
  return { ...HP0, pitch: 0.1 * Math.cos(ph + 0.4), y: 0.09 * Math.sin(ph * 2 + 0.6) - 0.06, hips: 0.3 * s, chest: -0.2 * s, neck: -0.32 + 0.16 * s, head: 0.34, jaw: 0.22 + 0.12 * Math.max(0, s), fL: f(ph + 3.5), fR: f(ph + 2.95), hL: h(ph), hR: h(ph + 0.5), tail: 0.25 + 0.25 * Math.sin(ph - 0.8), ear: -0.85 };
}
const _hv = new THREE.Vector3(), _hw = new THREE.Vector3(), _hc = new THREE.Color();
function setHoundPose(o, dt, rate, ex = {}) {
  const R = houndRig(), k = 1 - Math.exp(-dt * rate), t = simT, set = (n, x, y = 0, z = 0) => { const i = HB[n], c = R.cur[i]; c[0] += (x - c[0]) * k; c[1] += (y - c[1]) * k; c[2] += (z - c[2]) * k; R.bones[i].rotation.set(-c[0], c[1], c[2]); };
  R.rootY += ((o.y || 0) - R.rootY) * k; const b = R.bones[HB.root]; b.position.y = 0.98 + R.rootY; set('root', o.pitch, 0, ex.roll || 0); if (ex.spin) b.rotation.x += ex.spin;
  const br = Math.sin(t * 2.6) * 0.015; set('hips', o.hips, ex.twist ? -ex.twist * 0.4 : 0); set('chest', o.chest + br, (ex.twist || 0) * 0.4); set('neck', o.neck + br, ex.yaw || 0, ex.twist || 0); set('head', o.head, ex.yaw || 0, (ex.twist || 0) * 0.9); set('jaw', 0.44 - o.jaw);
  for (const s of ['L', 'R']) { set('fU' + s, o['f' + s][0]); set('fL' + s, o['f' + s][1]); set('fP' + s, o['f' + s][2]); set('hU' + s, o['h' + s][0]); set('hL' + s, o['h' + s][1]); set('hP' + s, o['h' + s][2]); const e = s === 'L' ? 1 : -1; set('ear' + s, o.ear + (Math.sin(t * 1.3 + e) > 0.93 ? 0.25 : 0), 0, -e * o.ear * 0.25); }
  for (let i = 0; i < 4; i++) set('tail' + i, -(o.tail * (0.5 + i * 0.12)) + Math.sin(t * 6 - i * 0.9) * 0.07, Math.sin(t * 4.2 - i * 0.8) * (0.1 + i * 0.05) - hound.yawV * 0.05 * (i + 1));
}
function placeHound() { const R = houndRig(); R.g.position.copy(hound.p); R.g.rotation.set(0, hound.yaw, 0); R.g.updateMatrixWorld(true); }
const houndFwd = (o = _hw) => o.set(Math.sin(hound.yaw), 0, Math.cos(hound.yaw));
function houndGhost() { const R = hound.rig, G = R.ghosts[hound.gi++ % R.ghosts.length]; R.skel.update(); G.sk.boneMatrices.set(R.skel.boneMatrices); G.sk.boneTexture.needsUpdate = true; G.k = 1; G.m.visible = true; }

/* ---- voice ---- */
function sfxVoice(f, dur, gain, form, rough = 0, delay = 0) {   // f: pitch points; form: the throat's resonance
  if (!actx) return; const t = actx.currentTime + delay, o = actx.createOscillator(), o2 = actx.createOscillator(), g = actx.createGain(), b = actx.createBiquadFilter(), l = actx.createBiquadFilter(), am = actx.createOscillator(), ag = actx.createGain(); o.type = 'sawtooth'; o2.type = 'triangle';
  f.forEach((v, i) => { const at = t + dur * i / (f.length - 1); for (const [q, m] of [[o, 1], [o2, 1.006]]) i ? q.frequency.exponentialRampToValueAtTime(v * m, at) : q.frequency.setValueAtTime(v * m, at); });
  b.type = 'peaking'; b.frequency.value = form; b.Q.value = 2.5; b.gain.value = 16; l.type = 'lowpass'; l.frequency.setValueAtTime(form * 1.2, t); l.frequency.linearRampToValueAtTime(form * 2.2, t + dur * 0.35); l.frequency.linearRampToValueAtTime(form * 0.9, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + Math.min(0.09, dur * 0.2)); g.gain.setValueAtTime(gain, t + dur * 0.62); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); am.frequency.value = rough || 5.5; ag.gain.value = gain * (rough ? 0.55 : 0.12); am.connect(ag).connect(g.gain);
  o.connect(l); o2.connect(l); l.connect(b).connect(g).connect(actx.destination); for (const q of [o, o2, am]) { q.start(t); q.stop(t + dur + 0.05); }
}
const sfxHowl = () => { sfxVoice([210, 392, 440, 415, 300], 1.25, 0.09, 720); sfxVoice([105, 196, 220, 208, 150], 1.25, 0.06, 420, 24); }, sfxGrowl = (d = 0.6) => sfxVoice([78, 92, 70], d, 0.13, 480, 27), sfxBark = () => { sfxVoice([260, 340, 120], 0.2, 0.16, 760, 38); noise(0.12, 'bandpass', 900, 400, 0.18, 1.4); }, sfxSnap = () => { noise(0.05, 'highpass', 5200, 2600, 0.5, 1); noise(0.35, 'lowpass', 1100, 90, 0.6, 1, 0.015); tone('sine', 130, 34, 0.42, 0.5, 0.015); tone('square', 1900, 420, 0.05, 0.12); };

/* ---- calling it ---- */
const HOUND_SKILL = SKILLS.find((s) => s.key === 'hound');
function houndPrey(first) {
  let best = null, bs = 1e9; const o = first ? PLAYER_POS : hound.p, aimD = _hv.set(cine.f.x, 0, cine.f.z);
  for (const h of hittables) { if (!h.alive || h.isScarecrow || h.isSnowball || h.dull) continue; const c = h.center(tmpC); if (h.def?.vast && c.y > 9) continue; const dx = c.x - o.x, dz = c.z - o.z, d = Math.hypot(dx, dz); if (d > 55) continue; const off = Math.acos(clamp((dx * aimD.x + dz * aimD.z) / (d || 1), -1, 1)), s = d * 0.6 + (first ? off * 16 : 0) + (hound.done.has(h) ? 30 : 0); if (s < bs) { bs = s; best = h; } }
  return best;
}
const HOUND_CALL = 0.6;
function callHound(source) {
  if (!inGame() || player.dead || hound.on || cineOn()) return false;
  if (skillCd.hound > 0) { flashMsg = `神犬休息緊，仲有 ${Math.ceil(skillCd.hound)} 秒`; flashMsgUntil = performance.now() + 900; return false; }
  if (player.mp < HOUND_SKILL.cost) { flashMsg = '💤 魔力不足！'; flashMsgUntil = performance.now() + 700; return false; }
  player.mp -= HOUND_SKILL.cost; skillCd.hound = HOUND_SKILL.cd; wrote('犬'); charge = overcharge = 0; const H = hound, R = houndRig(), aim = getAimPoint();
  cine.f.copy(flatDir(PLAYER_POS, aim)); if (cine.f.lengthSq() < 0.5) cine.f.set(0, 0, -1); cine.r.set(-cine.f.z, 0, cine.f.x); cine.side = Math.random() < 0.5 ? -1 : 1; H.done.clear(); H.bites = 0; H.prey = houndPrey(true); if (coop.on) mail('dog', elem, ...flat3(H.prey ? H.prey.center(new THREE.Vector3()) : aim));
  Object.assign(H, { on: true, st: 'call', t: 0, life: 0, el: elem, side: cine.side, v: 0, yawV: 0, ph: 0, tick: 0, ghostT: 0, poseT: 1.35, yaw: Math.atan2(cine.f.x, cine.f.z) }); H.eyes[0].length = H.eyes[1].length = 0;
  onGround(H.from.copy(PLAYER_POS).addScaledVector(cine.f, -1.7).addScaledVector(cine.r, 1.25 * H.side)); onGround(H.to.copy(PLAYER_POS).addScaledVector(cine.f, 4.6).addScaledVector(cine.r, 1.7 * H.side)); H.p.copy(H.from); H.p.y -= 3; R.g.visible = false;
  const pal = PAL[ELEM_IDS[elem]]; houndU.uHot.value.copy(pal.hot); houndU.uCore.value.copy(pal.core); houndU.uBody.value.copy(pal.body); houndU.uGone.value = 0; houndU.uForm.value = 0; R.rib.forEach((q) => q.mesh.material.uniforms.uColor.value.copy(pal.hot));
  spawnSigil(H.from.clone().setY(H.from.y + 0.07), AXIS_Y, 2.1, elem, 0.75, { open: 0.22, out: 0.35, spin: 5 }); spawnSigil(H.from.clone().setY(H.from.y + 0.5), AXIS_Y, 1.35, elem, 0.5, { open: 0.2, out: 0.3, spin: -7, delay: 0.1 });
  const el = $('cutin'); el.style.setProperty('--elem', ELEMS[elem].css); $('cutName').textContent = HOUND_TITLE[0]; $('cutSub').textContent = HOUND_TITLE[1]; el.classList.remove('go', 'quick'); void el.offsetWidth; el.classList.add('go'); if (viewMode !== 'third') el.classList.add('quick');
  sfxGrowl(0.5); if (actx) { tone('sine', 58, 96, 0.5, 0.3); tone('triangle', 1318, 1318, 0.6, 0.06); }
  const c = PLAYER_POS, s = H.side, chase = (k, o) => { houndFwd(); const f = _hw.clone(), r = tmpV2.set(-f.z, 0, f.x).multiplyScalar(H.camS).clone(), back = H.st === 'howl' ? 1 : 0; const want = H.p.clone().addScaledVector(f, 1.9 + back * 2.4).addScaledVector(r, 4.7 - back * 2.2); want.y = groundH(want.x, want.z) + 0.7 - back * 0.2; for (const h of hittables) { if (!h.alive || h === H.prey) continue; const q = h.center(tmpC), d = Math.hypot(q.x - want.x, q.z - want.z); if (d < 3.4) want.y = Math.max(want.y, q.y + (h.def?.height || 1) * 0.5 + 0.35 - Math.max(0, d - 2) * 0.8); } if (!H.cam) H.cam = want.clone(); H.cam.lerp(want, 0.22); o.pos.copy(H.cam); o.look.copy(H.p).addScaledVector(f, 0.9); o.look.y += 1.55; o.fov = 58; o.roll = -s * 0.05; o.dof = 0; o.focus = 5; };
  { const T = H.prey ? H.prey.center(tmpC) : H.to, D = Math.hypot(T.x - c.x, T.z - c.z), busy = (k) => { let n = 0; for (const h of hittables) { if (!h.alive || h === H.prey) continue; const q = h.center(tmpV), a = (q.x - c.x) * cine.f.x + (q.z - c.z) * cine.f.z, b = (q.x - c.x) * cine.r.x + (q.z - c.z) * cine.r.z; if (a > 0 && a < D + 4 && Math.abs(b - 4.7 * k) < 2.4) n++; } for (const t of place.now.tall) { const a = (t.x - c.x) * cine.f.x + (t.z - c.z) * cine.f.z, b = (t.x - c.x) * cine.r.x + (t.z - c.z) * cine.r.z; if (a > 0 && a < D + 4 && Math.abs(b - 4.7 * k) < 2.4) n += 2; } return n; }; H.camS = busy(-s) <= busy(s) ? -s : s; }   // film from the emptier side
  H.cam = null; H.look = new THREE.Vector3(); const hand = vrmState.rig?.B('rightHand'), hp = new THREE.Vector3(), g = c.clone().setY(c.y - fly.h);   // g: the ground under the caster, which is where the hound comes from
  const shots = [{ name: 'sign', dur: HOUND_CALL, set(k, o) {   // the hand first, the face behind it
    if (hand) hand.getWorldPosition(hp); else hp.copy(c).setY(c.y + 1.5); o.pos.copy(c).addScaledVector(cine.f, 1.25 + 0.15 * k).addScaledVector(cine.r, -1.35 + 0.1 * k); o.pos.y = c.y + 1.46 + 0.04 * k; o.look.copy(c).setY(c.y + 1.56).lerp(hp, 0.52); o.fov = 31 - 3 * k; o.roll = 0.04; o.dof = 1.1; o.focus = o.pos.distanceTo(hp) + 0.1; } },
  { name: 'leap', dur: 0.66, set(k, o) {   // then wide and low: it clears the caster and comes straight over the lens
    o.pos.copy(off(g, 7.4, -0.7 * s, 0.34)); const up = H.st === 'rise' ? Math.max(0, H.p.y - g.y) : 0; o.look.copy(g).addScaledVector(cine.r, 0.85 * s).addScaledVector(cine.f, 1.2 * k); o.look.y = g.y + 1.9 + up * 0.86; o.fov = 55 + up * 3.4; o.roll = -s * 0.06; o.dof = 0; o.focus = 6; } }, { name: 'chase', dur: H.prey ? 2.6 : 1.5, set: chase }];
  if (H.prey) shots.push({ name: 'bite', dur: 1.7, set(k, o) { if (H.shot) biteShot(k, o); else chase(k, o); } });
  H.shot = null; playShots(shots); return true;
}

/* ---- what it does ---- */
const HOUND_PAL = () => PAL[ELEM_IDS[hound.el]];
function houndGo(st) { hound.st = st; hound.t = 0; hound.tick = 0; hound.from.copy(hound.p); }
function houndNext() { const h = hound.bites < HOUND_BITES && hound.life < 11 && inGame() ? houndPrey(false) : null; hound.prey = h; houndGo(h ? 'run' : 'bye'); if (!h) { sfxHowl(); spawnSigil(hound.p.clone().setY(groundH(hound.p.x, hound.p.z) + 0.07), AXIS_Y, 1.7, hound.el, 0.7, { spin: 4 }); } }
function houndLand(R0) { const p = hound.p; dustKick(p.x, p.z, 0.9 * R0, 6); heave(p, 1.5 * R0, 8, { size: 0.2, life: 1.5 }); shockFront(p, 9 * R0, 0.5); addShake(0.35, p); sfxRock(0.4); for (const k of [-1, 1]) prints.add(p.x + Math.cos(hound.yaw) * 0.26 * k, p.z - Math.sin(hound.yaw) * 0.26 * k, hound.yaw, 0.5); }
function updateHound(rawDt, dt) {
  const H = hound; houndU.uTime.value = simT; prints.update(dt); if (H.poseT > 0) H.poseT -= rawDt; maw.update(dt); if (!H.rig) return; const R = H.rig;
  for (const G of R.ghosts) if (G.k > 0) { G.k -= dt * 5.5; G.m.material.uniforms.uA.value = Math.max(0, G.k) * 0.55; G.m.visible = G.k > 0; }
  if (!H.on) { if (H.eyes[0].length) { H.eyes[0].length = H.eyes[1].length = 0; R.rib.forEach((q) => { q.mesh.visible = false; }); } return; }
  if (dt <= 0) return; H.t += dt; H.life += dt; const pal = HOUND_PAL(), wind = houndU.uWind.value, oldYaw = H.yaw, ox = H.p.x, oy = H.p.y, oz = H.p.z, turn = (to, rate) => { const d = Math.atan2(Math.sin(to - H.yaw), Math.cos(to - H.yaw)); H.yaw += d * Math.min(1, dt * rate); return d; };
  if (H.prey && !H.prey.alive && (H.st === 'run' || H.st === 'howl')) H.prey = houndPrey(false);
  if (H.st === 'call') {   // light gathers in the circle; ink wells up
    const u = H.t / HOUND_CALL; for (let i = 0; i < 3; i++) { const a = rand(0, 6.28), r = rand(0.6, 2); worldFX.spawn(H.from.x + Math.cos(a) * r, H.from.y + 0.1, H.from.z + Math.sin(a) * r, -Math.cos(a) * r * 1.6, rand(1, 4) * (0.5 + u), -Math.sin(a) * r * 1.6, rand(0.3, 0.6), rand(0.06, 0.16), pal.core, pal.hot, 1, 1); }
    if (u >= 1) { houndGo('rise'); R.g.visible = true; R.cur.forEach((c) => c.fill(0)); const o = onGround(H.p.clone()); H.base = o; H.from.copy(H.to).sub(o); const P0 = o.clone().setY(o.y + 0.2); spawnShaft(o, 1.7, 5.5, pal, 0.5); celBurst(P0, 1.3, pal, 0.5, 5); dustRing(o.x, o.z, 3.2, SMOKE[ELEM_IDS[H.el]], 16); spawnCracks(o.x, o.z, 2.3, pal, 3); heave(o, 1.7, 9, { size: 0.2, life: 1.8 }); flash(P0, 34, 0.5, ELEMS[H.el].color, 16); addShake(0.4, o); sfxHowl(); punch(cine.f, 0.18, 0.35); }
  } else if (H.st === 'rise') {   // out of the ground, past your shoulder, and down in front of you
    const u = clamp(H.t / 0.64, 0, 1); H.p.copy(H.base).addScaledVector(H.from, u); const g = groundH(H.p.x, H.p.z); H.p.y = g + (u < 0.3 ? -2.3 * Math.pow(1 - u / 0.3, 2) : 0) + 1.75 * Math.sin(Math.PI * clamp((u - 0.08) / 0.92, 0, 1)); houndU.uForm.value = clamp((u - 0.25) / 0.6, 0, 1);
    const q = HOUND_POSE.leap; setHoundPose({ ...q, pitch: 0.75 - 1.35 * u, jaw: 0.9 }, dt, 30); if (u >= 1) { houndGo('howl'); houndU.uForm.value = 1; houndLand(1.15); }
  } else if (H.st === 'howl') {
    const near = H.prey ? H.prey.center(tmpC).distanceTo(H.p) : 99, dur = H.prey ? 0.5 : 0.95; setHoundPose(H.t < 0.12 ? HOUND_POSE.crouch : HOUND_POSE.howl, dt, H.t < 0.12 ? 26 : 16);
    if (H.t > 0.17 && !H.tick) { H.tick = 1; const m = R.mouth.getWorldPosition(new THREE.Vector3()); airShell(m, 3.2, 0.4); spawnRing(H.p.clone().setY(H.p.y + 0.2), AXIS_Y, 7, 0.45, ELEMS[H.el].color); shockFront(H.p, 16, 0.8); addShake(0.4, H.p); punch(cine.f, 0.12, 0.5); }
    if (H.t > dur || (near < 5 && H.t > 0.3)) { if (H.prey) { houndGo('run'); H.v = 6; dustKick(H.p.x, H.p.z, 0.9, 5); } else houndGo('bye'); }
  } else if (H.st === 'run') {
    const h = H.prey; if (!h) return houndNext(); h.center(H.to); const dx = H.to.x - H.p.x, dz = H.to.z - H.p.z, d = Math.hypot(dx, dz), weave = Math.sin(H.t * 5 + H.side) * 0.35 * clamp((d - 7) / 8, 0, 1); let want = Math.atan2(dx, dz) + weave;
    for (const t of place.now.tall) { const tx = t.x - H.p.x, tz = t.z - H.p.z, q = Math.hypot(tx, tz); if (q < 4.5 && q < d) { const a = Math.atan2(tx, tz), e = Math.atan2(Math.sin(want - a), Math.cos(want - a)); if (Math.abs(e) < 0.7) want = a + (e >= 0 ? 0.7 : -0.7); } }
    const err = turn(want, 11); H.v += (25 * (Math.abs(err) > 1 ? 0.35 : 1) - H.v) * Math.min(1, dt * 7); const f = houndFwd(), st = Math.min(H.v * dt, Math.max(0, d - 2)); H.p.addScaledVector(f, st); H.p.y += (groundH(H.p.x, H.p.z) - H.p.y) * Math.min(1, dt * 22); const p0 = H.ph; H.ph += H.v * dt * 1.2; setHoundPose(gallop(H.ph), dt, 42, { roll: clamp(-err, -0.5, 0.5) * 0.5 });
    [1.6, 2.1, 4.6, 5.1].forEach((b, i) => { const n = Math.floor((H.ph - b) / 6.2832); if (n !== Math.floor((p0 - b) / 6.2832)) { const k = i % 2 ? 1 : -1, z = i < 2 ? -0.7 : 0.7, x = H.p.x + f.x * z + Math.cos(H.yaw) * 0.27 * k, y = H.p.z + f.z * z - Math.sin(H.yaw) * 0.27 * k; prints.add(x, y, H.yaw, 0.42); dustKick(x, y, 0.42, 2); if (!(i % 2)) { if (actx) noise(0.07, 'lowpass', 260, 90, 0.22, 1); worldFX.spawn(x, H.p.y + 0.1, y, -f.x * 3, 2.5, -f.z * 3, 0.4, 0.2, pal.core, pal.hot, -4, 1); } } });
    const reach0 = 5.6 + h.radius; if (d < reach0 + (H.bites ? 0 : 1)) { houndGo('pounce'); H.load = H.bites ? 0 : 0.12; H.dur = clamp((d - 1.5) / 15, 0.2, 0.36); if (H.bites) maw.open(h, Math.atan2(dx, dz), H.dur); sfxGrowl(0.35); slowmo.t = Math.max(slowmo.t, H.bites ? 0 : 0.5); dustKick(H.p.x, H.p.z, 0.8, 5); }
    if (H.t > 4.5) houndNext();
  } else if (H.st === 'pounce') {   // the mouth, not the body, is what has to arrive
    const h = H.prey, u = clamp((H.t - H.load) / H.dur, 0, 1); if (!h.alive) { maw.stop(); return houndNext(); } biteCentre(h, h.def && !h.def.boss && h.def.height < 2 && !h.def.fly, H.to); if (H.t < H.load) { setHoundPose({ ...HOUND_POSE.crouch, jaw: 0.5 }, dt, 34); turn(Math.atan2(H.to.x - H.p.x, H.to.z - H.p.z), 14); H.p.addScaledVector(houndFwd(), H.v * 0.3 * dt); H.p.y = groundH(H.p.x, H.p.z); H.from.copy(H.p); if (!H.tick) { H.tick = 1; furrow(H.p, houndFwd(tmpA), 0.4, 0.28); dustKick(H.p.x, H.p.z, 0.8, 5); } return placeHound(); }   // it drops low and loads its hind legs before it goes
    turn(Math.atan2(H.to.x - H.p.x, H.to.z - H.p.z), 14); setHoundPose({ ...HOUND_POSE.leap, pitch: 0.3 - 0.45 * u, jaw: u > 0.95 ? 0.3 : 1.25, neck: 0.12 + 0.3 * Math.sin(Math.PI * u), fL: [1.5, 0.35, -0.6 * u], fR: [1.35, 0.5, -0.7 * u] }, dt, 34); placeHound(); R.mouth.getWorldPosition(_hv).sub(H.p); const e = u * u * (3 - 2 * u); H.p.lerpVectors(H.from, _hw.copy(H.to).sub(_hv), e); H.p.y = Math.max(H.p.y + Math.sin(Math.PI * u) * 0.7, groundH(H.p.x, H.p.z)); if (u >= 1) biteStart();
  } else if (H.st === 'bite') { biteStep(dt);   // bite.js
  } else if (H.st === 'flip') {   // kick off, somersault, land facing the field
    const u = clamp(H.t / 0.52, 0, 1); H.p.lerpVectors(H.from, H.to, u); H.p.y += Math.sin(Math.PI * u) * 1.9; setHoundPose(u < 0.82 ? HOUND_POSE.flip : HOUND_POSE.crouch, dt, 26, { spin: 6.2832 * u * u * (3 - 2 * u) }); if (u >= 1) { houndLand(0.8); houndNext(); H.v = 5; }
  } else if (H.st === 'bye') {   // a last look back, then it lets go of its shape
    const u = H.t / 1.35; H.p.y += (groundH(H.p.x, H.p.z) - H.p.y) * Math.min(1, dt * 14); turn(Math.atan2(PLAYER_POS.x - H.p.x, PLAYER_POS.z - H.p.z), 4); setHoundPose(H.t < 0.45 ? HOUND_POSE.stand : HOUND_POSE.howl, dt, 9); houndU.uGone.value = clamp((u - 0.42) / 0.58, 0, 1);
    if (u > 0.4) for (let i = 0; i < 5; i++) { const b = R.bones[Math.floor(Math.random() * R.bones.length)].getWorldPosition(_hv); worldFX.spawn(b.x + rand(-0.2, 0.2), b.y + rand(-0.2, 0.2), b.z + rand(-0.2, 0.2), rand(-0.6, 0.6), rand(1, 3.2), rand(-0.6, 0.6), rand(0.5, 1.1), rand(0.08, 0.2), pal.core, i % 3 ? pal.hot : GOLD_SPARK, 1.2, 0.8); }
    if (u >= 1) { H.on = false; R.g.visible = false; }
  }
  if (H.st === 'call') return; placeHound(); H.yawV += ((Math.atan2(Math.sin(H.yaw - oldYaw), Math.cos(H.yaw - oldYaw)) / dt) - H.yawV) * Math.min(1, dt * 8);
  _hw.set(ox - H.p.x, oy - H.p.y, oz - H.p.z).multiplyScalar(1 / dt); const sp = _hw.length(); if (sp > 1) _hw.multiplyScalar(Math.min(sp, 22) / sp * 0.017); else _hw.set(0, 0.02, 0); wind.lerp(_hw, Math.min(1, dt * 12));
  const fast = H.st === 'run' || H.st === 'pounce' || H.st === 'rise' || H.st === 'flip'; H.ghostT -= dt; if (fast && sp > 5 && H.ghostT <= 0) { H.ghostT = H.st === 'rise' ? 0.12 : 0.06; houndGhost(); }
  R.eyes.forEach((e, i) => { const l = H.eyes[i]; l.push({ p: e.getWorldPosition(new THREE.Vector3()), t: simT }); if (l.length > 22) l.shift(); const rb = R.rib[i]; rb.mesh.visible = fast && l.length > 2; if (rb.mesh.visible) { const d = tmpV.subVectors(l[l.length - 1].p, l[l.length - 2].p); if (d.lengthSq() > 1e-6) rb.update(l, d.normalize().clone(), simT, 0.24, 0.035); } });
}
function clearHound() { const H = hound; biteDrop(); H.on = false; H.poseT = 0; H.prey = null; H.done.clear(); prints.list.length = 0; maw.stop(); if (H.rig) { H.rig.g.visible = false; for (const G of H.rig.ghosts) { G.k = 0; G.m.visible = false; } } }
