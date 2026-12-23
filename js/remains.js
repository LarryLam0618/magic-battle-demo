/* ======================= 🚩 What the old war left ======================= */
// The middle distance: between the grass at the hero's feet and the far cliffs the eye needs somewhere to stop. An altar with its gate still
// standing, a field of swords nobody came back for, torn banners, the fence along the path, and bushes that have grown over all of it.
fixChance(41);
const slabOf = (w, h, d, seed = 0, chip = 0.05) => { const R = [[-1, -1], [-0.2, -1.02], [0.45, -0.98], [1, -1], [1.01, -0.1], [0.99, 0.5], [1, 1], [0.3, 1.01], [-0.4, 0.98], [-1, 1], [-1.01, 0.2], [-0.99, -0.5]].reverse(), ring = (k, y, n) => R.map(([x, z], i) => { const c = 1 - k - chip * 0.5 * hash2(seed + i, n + 3); return [x * (w / 2 - (1 - c)), y - (y > 0 ? chip * hash2(i, seed + n) : 0), z * (d / 2 - (1 - c))]; }); return loft([ring(0.02, 0, 0), ring(0, h * 0.5, 1), ring(0.01, h - chip * 0.8, 2), ring(chip * 1.1, h, 3)]); };
const woodMat = paint(toon(0xffffff, { side: THREE.DoubleSide }), { scale: 0.7, relief: 0.8, vary: 0.5, color: 'float gr = texture2D(tPN, vec2((p.x + p.z) * 0.9, p.y * 0.11)).g; c = mix(vec3(0.075, 0.052, 0.060), vec3(0.205, 0.140, 0.120), smoothstep(0.35, 0.65, gr + b * 0.4)); c = mix(c, vec3(0.075, 0.115, 0.055), smoothstep(0.5, 0.9, n.y + b * 0.6) * 0.6); c *= mix(vec3(0.42, 0.44, 0.58), vec3(1.0), smoothstep(-0.05, 0.6, p.y - landH(p.xz)));' });
const standing = (parts, mat, { shadow = true } = {}) => { const g = mergeGeometries(parts); parts.forEach((p) => p.dispose()); const m = new THREE.Mesh(g, mat); m.castShadow = shadow; m.receiveShadow = true; MEADOW.group.add(m); return m; };

/* ---- the altar: three worn steps up to a platform, and a gate of plain posts and a heavy lintel ---- */
{
  const X = -13.5, Z = -45, yaw = 0.24, y0 = meadowH(X, Z) - 0.25, P = [], put = (g, x, y, z, ry = 0, rz = 0, rx = 0) => { g.rotateY(ry); g.rotateZ(rz); g.rotateX(rx); g.translate(x, y, z); P.push(g); };
  [[13.0, 10.0, 0.62], [10.6, 7.9, 0.58], [8.2, 5.9, 0.56]].reduce((y, [w, d, h], t) => {   // each tier is a ring of kerb stones round a filled middle
    const n = Math.round(w / 1.7), m = Math.round(d / 1.7); put(slabOf(w - 1.6, h - 0.05, d - 1.6, t, 0.02), 0, y, 0);
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) { if (hash2(i + t * 7, s + 4) > 0.90) continue; put(slabOf(w / n * 0.97, h * rand(0.94, 1.03), 0.95, i + t * 9 + s), -w / 2 + (i + 0.5) * w / n, y + rand(-0.03, 0.02), s * (d / 2 - 0.45), rand(-0.03, 0.03), rand(-0.02, 0.02)); }
    for (let i = 1; i < m - 1; i++) for (const s of [-1, 1]) { if (hash2(i + t * 5, s + 9) > 0.90) continue; put(slabOf(0.95, h * rand(0.94, 1.03), d / m * 0.97, i + t * 11 + s), s * (w / 2 - 0.45), y + rand(-0.03, 0.02), -d / 2 + (i + 0.5) * d / m, rand(-0.03, 0.03), rand(-0.02, 0.02)); }
    return y + h; }, 0);
  for (let i = 0; i < 6; i++) put(slabOf(3.4 - i * 0.1, 0.32, 0.62, i + 60), rand(-0.05, 0.05), i * 0.28, 7.0 - i * 0.60, rand(-0.02, 0.02));   // steps on the hero's side
  const top = 1.72, round = (r, h, n = 9) => loft([0, 0.06, 0.5, 0.94, 1].map((t, i) => oval(n, r * (i === 0 ? 1.2 : 1.06 - t * 0.12), r * (i === 0 ? 1.2 : 1.06 - t * 0.12), t * h)));
  for (const s of [-1, 1]) { put(slabOf(1.15, 0.34, 1.15, s + 80), s * 2.35, top, -0.4); put(round(0.34, 5.2), s * 2.35, top + 0.3, -0.4, 0, -s * 0.035); }
  { const n = 12, beam = (len, y, h, d, sag, seed) => loft(Array.from({ length: n + 1 }, (_, i) => { const u = i / n * 2 - 1, up = sag * u * u, x = u * len / 2, k = 1 - 0.10 * hash2(i, seed); return [[x, y + up, d / 2 * k], [x, y + up + h * k, d / 2 * k * 1.12], [x, y + up + h * k, -d / 2 * k * 1.12], [x, y + up, -d / 2 * k]]; })); put(beam(7.3, 0, 0.52, 0.80, 0.42, 3), 0.05, top + 5.35, -0.4, 0, 0.022); put(beam(5.7, 0, 0.36, 0.42, 0, 5), 0, top + 4.25, -0.4, 0, -0.012); put(slabOf(0.5, 0.75, 0.3, 91), -0.05, top + 4.6, -0.4); }
  for (const [x, z, h, l] of [[-4.6, 3.0, 1.5, 0.10], [4.6, 3.1, 2.3, -0.05], [-4.7, -3.2, 2.6, 0.04], [4.5, -3.1, 0.9, 0.16]]) put(round(0.30, h, 8), x, 0.6, z, 0, l);   // stumps of lamp posts at the corners
  put(round(0.33, 2.9, 8), 6.4, 0.55, 5.3, 0.7, 1.50); put(slabOf(1.2, 0.5, 0.9, 71), -6.6, 0.1, 5.7, 0.6, 0.2, 0.12); put(slabOf(0.8, 0.45, 0.8, 73), 4.9, 0.15, 6.6, 1.1, -0.15, 0.2);
  const m = standing(P, relicMat); m.position.set(X, y0, Z); m.rotation.y = yaw; MEADOW.tall.push({ x: X, z: Z, y: y0, s: 1 }); MEADOW.bulk.push({ x: X, z: Z, r: 8.5 });
  for (let i = -2; i <= 2; i++) for (let j = -1; j <= 1; j++) { const lx = i * 2.9, lz = j * 3.4 + (j > 0 ? 0.6 : 0); MEADOW.map.foot(X + lx * Math.cos(yaw) + lz * Math.sin(yaw), Z - lx * Math.sin(yaw) + lz * Math.cos(yaw), 3.6, 0.42); }
}

/* ---- swords planted in rows, each for someone ---- */
{
  const mat = paint(toon(0xffffff, { side: THREE.DoubleSide }), { scale: 0.6, relief: 0.5, vary: 0.5, color: 'float ru = texture2D(tPN, vec2(p.x + p.z, p.y * 0.4) * 0.6).r; c = mix(vec3(0.085, 0.095, 0.170), vec3(0.420, 0.430, 0.520), smoothstep(-0.2, 0.7, n.x + b * 0.6)); c = mix(c, vec3(0.240, 0.100, 0.060), smoothstep(0.62, 0.78, ru + b * 0.25) * 0.6); c *= mix(vec3(0.4, 0.42, 0.55), vec3(1.0), smoothstep(0.0, 0.5, p.y - landH(p.xz)));' });
  const L = [], add = (x, z) => { if (trailAt(x, z) < 1.5 || wetOrFar(x, z)) return; const s = rand(1.25, 1.75); L.push({ x, z, y: meadowH(x, z) + 0.02, rx: rand(-0.16, 0.16), ry: 0.24 + rand(-0.5, 0.5), rz: rand(-0.20, 0.20), s }); MEADOW.map.foot(x, z, 0.5, 0.5); };
  for (const [cx, cz, n, m] of [[-9.5, -35, 5, 3], [14.5, -40, 4, 3], [-23, -35, 3, 3], [11.5, -26, 3, 2]]) for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) if (Math.random() < 0.8) add(cx + (i - n / 2) * 1.9 + rand(-0.4, 0.4), cz + (j - m / 2) * 2.1 + rand(-0.4, 0.4));
  layOut(swordGeo(3, 0), mat, L, { shadow: true });
}

/* ---- banners: tall and narrow, torn from the lower end upwards, each with one ring drawn in a single stroke ---- */
{
  const mat = paint(toon(0xffffff, { side: THREE.DoubleSide, vertexColors: true }), { scale: 0.55, relief: 0.45, vary: 0.45, color: 'float wr = vColor.g, tn = texture2D(tPN, vec2(p.y * 0.31 + p.x * 0.23, p.z * 0.37 + p.x * 0.11)).r; if (wr > 0.5 + tn * 0.9 - 0.12) discard; vec3 dye = vColor.b > 0.5 ? vec3(0.085, 0.080, 0.230) : vec3(0.400, 0.036, 0.046); c = mix(dye * 0.55, dye * 1.25, smoothstep(-0.25, 0.3, b)); vec2 cr = vec2((vColor.r - 0.5) * 0.9, vColor.g * 2.9 - 0.75); float rg = length(cr) + b * 0.05; c = mix(c, vec3(0.66, 0.56, 0.46), smoothstep(0.035, 0.015, abs(rg - 0.24) - 0.022 * (1.0 + sin(atan(cr.y, cr.x) + 0.8))) * step(b, 0.30) * 0.85); gGlow = c * 0.22;' });
  { const o = mat.onBeforeCompile; mat.onBeforeCompile = (sh, rr) => { o(sh, rr); sh.vertexShader = 'uniform float uPT; uniform sampler2D tPN;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    { float k = color.r, gu = smoothstep(0.36, 0.74, textureLod(tPN, position.xz * 0.014 + vec2(uPT * 0.045, -uPT * 0.014), 0.0).r), w = sin(uPT * (3.4 + gu * 2.0) - k * 4.2 + position.y * 0.9 + position.x * 0.2); transformed.z += w * k * (0.10 + 0.16 * gu) - k * 0.12; transformed.x += cos(uPT * 3.1 - k * 4.0 + position.y) * k * 0.05; transformed.y -= k * k * (0.22 - 0.20 * gu); }`); }; }
  const poles = [], cloth = []; [[-9.6, -26, 4.6, 0], [10.4, -30, 5.2, 0], [15.5, -47, 5.6, 1], [-6.2, -38.5, 4.8, 1], [-22, -30, 5.0, 0], [23.5, -23, 4.6, 1], [-25, -12, 5.2, 0], [25, -3, 4.8, 0], [-15, 13, 4.8, 1], [13, 15, 5.0, 0]].forEach(([x, z, h, dye], n) => {
    const y = meadowH(x, z), lean = rand(-0.07, 0.07), wide = rand(0.80, 1.0), long = h * rand(0.52, 0.64), g = loft([[0.055, -0.2], [0.05, h * 0.5], [0.036, h]].map(([r, yy]) => oval(6, r, r, yy, yy * lean))); g.translate(x, y, z); poles.push(g); const arm = loft([-0.04, wide].map((u) => oval(5, 0.02, 0.02, 0).map(([a, , c]) => [-u, h - 0.16 + a, c]))); arm.translate(x + (h - 0.16) * lean, y, z); poles.push(arm);
    const c = new THREE.PlaneGeometry(1, 1, 6, 12), pa = c.attributes.position, col = new Float32Array(pa.count * 3); for (let i = 0; i < pa.count; i++) { const u = pa.getX(i) + 0.5, v = 0.5 - pa.getY(i); col.set([u, v * 0.92 + u * 0.10 * hash2(n, 2), dye], i * 3); const yy = h - 0.18 - v * long; pa.setXYZ(i, x + yy * lean - u * wide, y + yy, z); } c.setAttribute('color', new THREE.BufferAttribute(col, 3)); c.computeVertexNormals(); cloth.push(c); MEADOW.map.foot(x, z, 0.6, 0.6); });
  standing(poles, woodMat); standing(cloth, mat);
}

/* ---- the fence along the path, where it still stands ---- */
{
  const P = [], post = (x, z, h, lx, lz) => { const g = loft([[0.075, -0.25], [0.070, h * 0.6], [0.060, h - 0.05], [0.030, h]].map(([r, y]) => oval(6, r, r, y))); g.rotateX(lx).rotateZ(lz).translate(x, meadowH(x, z), z); P.push(g); MEADOW.map.foot(x, z, 0.55, 0.6); };
  for (const s of [-1, 1]) { let last = null; for (let i = 0; i < TRAIL.length - 1; i += 2) { const [x, z] = TRAIL[i], [x2, z2] = TRAIL[i + 1], l = Math.hypot(x2 - x, z2 - z), px = x - (z2 - z) / l * s * 2.15, pz = z + (x2 - x) / l * s * 2.15, on = (z > 9 || z < -25) && z > -56 && vnoise(i * 0.13 + s * 7, 3.3) > 0.36; if (!on) { last = null; continue; }
    const h = rand(0.85, 1.12); post(px, pz, h, rand(-0.14, 0.14), rand(-0.14, 0.14)); if (last) for (const y of [0.42, 0.78]) { if (Math.random() < 0.22) continue; const drop = Math.random() < 0.22 ? rand(0.25, y - 0.05) : 0, a = [last[0], meadowH(last[0], last[1]) + y, last[1]], b = [px, meadowH(px, pz) + y - drop, pz], g = loft([0, 0.5, 1].map((t) => { const cx = a[0] + (b[0] - a[0]) * t, cy = a[1] + (b[1] - a[1]) * t - Math.sin(t * 3.14) * 0.05, cz = a[2] + (b[2] - a[2]) * t, dx = (b[2] - a[2]), dz = -(b[0] - a[0]), q = Math.hypot(dx, dz); return [[0.026, 0.045], [-0.026, 0.045], [-0.026, -0.045], [0.026, -0.045]].map(([o, v]) => [cx + dx / q * o, cy + v, cz + dz / q * o]); })); P.push(g); } last = [px, pz]; } }
  if (P.length) standing(P, woodMat);
}

/* ---- bushes: a mound of small leaves that shade as one round thing ---- */
{
  const P = [], N = [], ix = [], n = Math.round(150 * (0.5 + QF / 2)); for (let i = 0; i < n; i++) { const b = i % 5, bx = [0, 0.42, -0.38, 0.12, -0.16][b], bz = [0, 0.10, 0.20, -0.40, 0.42][b], br = [0.62, 0.40, 0.44, 0.40, 0.36][b], a = i * 2.39996, y = 1 - ((i / n * 1.12 + b * 0.013) % 1) * 1.05, r = Math.sqrt(Math.max(0, 1 - y * y)), d = [Math.cos(a) * r, y, Math.sin(a) * r], k = br * rand(0.88, 1.06), c = [bx + d[0] * k, Math.max(0.03, br * 0.62 + d[1] * k * 0.86), bz + d[2] * k];
    const t = new THREE.Vector3(...d), u = new THREE.Vector3(rand(-1, 1), rand(-0.2, 1), rand(-1, 1)).cross(t).normalize(), v = new THREE.Vector3().crossVectors(t, u).addScaledVector(t, rand(-0.2, 0.7)).normalize(), L = rand(0.13, 0.20), W = L * 0.42, o = P.length / 3; for (const [q, s] of [[-0.5, 0], [0, 1], [0, -1], [0.6, 0]]) { P.push(c[0] + v.x * q * L * 1.5 + u.x * s * W, c[1] + v.y * q * L * 1.5 + u.y * s * W, c[2] + v.z * q * L * 1.5 + u.z * s * W); N.push(d[0], d[1] * 0.8 + 0.35, d[2]); } ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(ix);
  const mat = toon(0xffffff, { side: THREE.DoubleSide }); mat.onBeforeCompile = (sh) => { sh.vertexShader = `uniform float uPT; varying float vUp;\n${LOW_GLSL}\n` + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n { vec3 ro = instanceMatrix[3].xyz; vUp = position.y; transformed *= low(ro); transformed.xz += sin(uPT * vec2(2.1, 1.7) + ro.xz * 1.3 + position.y * 3.0) * 0.022 * position.y; }`); bowPatch(sh); plainShade(sh); sh.fragmentShader = sh.fragmentShader.replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;', 'float faceDirection = 1.0;'); };
  paint(mat, { scale: 0.5, relief: 0.25, vary: 0.22, quick: true, pars: 'varying float vUp;', color: 'c *= mix(vec3(0.34, 0.36, 0.52), vec3(1.0), smoothstep(0.0, 0.62, vUp)); c = mix(c, c * vec3(1.7, 1.5, 0.95), smoothstep(0.20, 1.0, dot(n, vec3(0.80, 0.52, -0.05)) + b * 0.35) * 0.8);' });
  const L = [], add = (x, z, s) => { if (inLane(x, z, 7.5) || wetOrFar(x, z) || trailAt(x, z) < 1.9 + s * 0.4 || Math.hypot(x, z) < 8) return; L.push({ x, z, y: meadowH(x, z) - 0.05, ry: rand(0, 6.28), s: [s * rand(0.85, 1.25), s * rand(0.75, 1.1), s] }); MEADOW.map.foot(x, z, s * 1.35, 0.7); };
  for (const [x, z, n, r] of [[-13.5, -38, 5, 5], [-20.5, -43, 5, 3], [-6.5, -45, 4, 2.4], [-17, -21, 5, 3], [19, -28, 6, 3.4], [16, -41, 6, 5], [12, -20, 3, 2], [-12, -9, 3, 2], [27, -14, 5, 4], [-28, -34, 6, 5], [11, 6, 3, 2.4], [-10, 8, 4, 3]]) for (let i = 0; i < n; i++) { const a = rand(0, 6.28), q = Math.sqrt(Math.random()) * r; add(x + Math.cos(a) * q, z + Math.sin(a) * q, rand(0.55, i ? 0.95 : 1.5)); }
  for (let i = 0; i < 60 * QF; i++) { const a = rand(0, 6.28), r = rand(16, 60); add(Math.sin(a) * r, -Math.cos(a) * r, rand(0.5, 1.5)); }
  layOut(g, mat, L, { cols: [C(0x31502a), C(0x3f5d2a), C(0x2a4a35), C(0x5a5f28), C(0x7a2f22), C(0x35552c), C(0x8a5a22)], shadow: true });
}

/* ---- creepers over the lips of the cliff, some already red ---- */
{
  const g = new THREE.PlaneGeometry(1, 1, 5, 8); g.translate(0, -0.5, 0);
  const mat = toon(0xffffff, { side: THREE.DoubleSide }); mat.onBeforeCompile = (sh) => { sh.vertexShader = 'varying vec2 vV; varying float vSd;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vV = vec2(position.x * length(instanceMatrix[0].xyz), -position.y); vSd = instanceMatrix[3].x + instanceMatrix[3].y; transformed.z += sin(position.x * 9.0 + instanceMatrix[3].x) * 0.35 + sin(position.y * 7.0) * 0.25;'); };
  paint(mat, { scale: 0.22, relief: 0.5, vary: 0.5, quick: true, pars: 'varying vec2 vV; varying float vSd;', color: 'float s1 = texture2D(tPN, vec2(vV.x * 0.055 + vSd, vV.y * 0.10)).g, s2 = texture2D(tPN, vec2(vV.x * 0.21 + vSd, vV.y * 0.9)).g; if (vV.y > 0.12 + smoothstep(0.30, 0.72, s1) * 0.95 || s2 < 0.30 + vV.y * 0.22) discard; c *= mix(0.65, 1.55, smoothstep(0.35, 0.7, s2 + b * 0.5));' });
  const L = []; for (let i = 0; i < 120 * (0.5 + QF / 2); i++) { const a = rand(-1.5, 1.5); if (FALL_AT.some(([f, w]) => Math.abs(a - f) * WALL_R < w * 0.6 + 1)) continue; const at = i % 3 === 0 ? 0.99 : i % 3 === 1 ? rand(0.68, 0.78) : rand(0.38, 0.5), H = wallTopAt(a), rr = WALL_R - Math.max(wall.at(a, at), wall.at(a, at - 0.05)) - 0.6; L.push({ x: Math.sin(a) * rr, z: -Math.cos(a) * rr, y: at * (H + 3) - 2.4, ry: -a, s: [rand(3, 9), rand(4, 13), 1] }); }
  layOut(g, mat, L, { cols: [C(0x2c4a30), C(0x3a5a2e), C(0x24423a), C(0x8c3324), C(0x4d5c2a), C(0xa04a28)] });
}
freeChance();
