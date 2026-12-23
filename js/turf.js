/* ======================= 🌾 What grows and lies underfoot ======================= */
// The blades planted in world.js give the meadow its long view. This is what it looks like from where the hero stands: a carpet of short
// turf that follows the camera, tall silver grass in crowds with the sun behind it, worn paving on the path, stones and fallen leaves.

/* ---- the carpet: tufts of three kinds of grass, laid out again wherever the camera goes ----
   A square of tufts whose places repeat every `span` metres. As the camera moves, those left behind turn up in front, so that a few
   thousand tufts look like a whole field. Height, colour and kind come from the same maps as the earth below. */
// blades break up a shadow's edge by themselves: one look at the shadow map instead of the soft filter
const plainShade = (sh) => { sh.fragmentShader = '#undef SHADOWMAP_TYPE_PCF_SOFT\n#define SHADOWMAP_TYPE_BASIC\n' + sh.fragmentShader; };
const TURF_SPAN = 27, turfU = { uC: { value: new THREE.Vector2() } };
fixChance(8);
const turfField = (() => {
  const g = new THREE.InstancedBufferGeometry(), P = [], B = [], ix = [], K = 7, T = [0, 0.5, 1];
  for (let k = 0; k < K; k++) { const a = k / K * 6.2832 + rand(-0.4, 0.4), r = k ? rand(0.35, 1) : 0, b = [Math.cos(a) * r, Math.sin(a) * r, a + rand(-0.7, 0.7), rand(0.7, 1.25)], o = P.length / 3; for (const t of T) for (const s of t < 1 ? [-1, 1] : [0]) { P.push(s, t, 0); B.push(...b); } ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2, o + 2, o + 3, o + 4); }
  const n = Math.round(8600 * QF), side = Math.ceil(Math.sqrt(n)), I = new Float32Array(n * 4), deal = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [deal[i], deal[j]] = [deal[j], deal[i]]; }   // dealt in no order, so that drawing only the first half thins the whole field evenly
  for (let i = 0; i < n; i++) I.set([((i % side) + rand(0.05, 0.95)) / side, (Math.floor(i / side) + rand(0.05, 0.95)) / side, Math.random(), Math.random()], deal[i] * 4);
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('aB', new THREE.Float32BufferAttribute(B, 4)); g.setAttribute('aI', new THREE.InstancedBufferAttribute(I, 4)); g.setIndex(ix); g.instanceCount = n;
  const mat = toon(0xffffff, { side: THREE.DoubleSide });
  mat.onBeforeCompile = (sh) => { sh.uniforms.uC = turfU.uC; sh.uniforms.uShock = shockU;
    sh.vertexShader = `attribute vec4 aB, aI; uniform float uPT; uniform vec2 uC; uniform vec4 uShock[2]; uniform sampler2D tPN, tBrush; varying vec2 vBl; varying vec3 vTurf;\n${LAND_GLSL}\n${LOW_GLSL}\n` + sh.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = vec3(0.0, -50.0, 0.0);
      { const float S = ${TURF_SPAN.toFixed(1)}; vec2 o = mod(aI.xy * S - uC, S) - S * 0.5; float far = max(abs(o.x), abs(o.y)) / (S * 0.5), t = position.y; o += uC;
        vec2 nk = texture2D(tPN, o * 0.034 + 0.13).rg; float kd = nk.g + (aI.z - 0.5) * 0.34, lush = nk.r, tall = smoothstep(0.55, 0.66, kd), broad = smoothstep(0.42, 0.33, kd);   // clumps of long grass, beds of broad leaves, short turf in between
        float a = aI.w * 6.2832, ca = cos(a), sa = sin(a); vec2 q = o + mat2(ca, sa, -sa, ca) * aB.xy * mix(0.17, 0.10, tall); vec4 so = soilAt(q); float bz = so.a, H = mix(0.10, 0.25, lush) * (1.0 + tall * 1.15) * (1.0 - broad * 0.35) * aB.w;
        H *= (1.0 - 0.94 * smoothstep(0.1, 0.7, bz + (aI.z - 0.5) * 0.3)) * smoothstep(1.0, 0.72, far); float D = distance(vec3(q.x, 0.0, q.y), cameraPosition), W = mix(mix(0.0095, 0.0115, tall), 0.021, broad) * (1.0 + D * 0.085) * step(0.02, H);
        a += aB.z; vec2 d = vec2(cos(a), sin(a)); float lean = mix(mix(0.40, 0.80, tall), 1.15, broad) * (0.55 + 0.9 * aI.z), tt = t * t;
        float gu = smoothstep(0.36, 0.74, texture2D(tPN, q * 0.014 + vec2(uPT * 0.045, -uPT * 0.014)).r), fl = sin(uPT * 3.1 + q.x * 1.7 + q.y * 2.3) * 0.05;
        vec3 w = vec3(q.x, landH(q) - 0.012, q.y); w.xz += (d * lean + vec2(-1.0, 0.3) * (0.05 + gu * 0.42 + fl)) * tt * H; w.xz += vec2(-d.y, d.x) * position.x * W * mix(1.0 - tt * 0.8, 0.55 + 1.2 * sin(t * 3.1416), broad); float up = H * t * (1.0 - 0.26 * lean * t) - gu * 0.16 * t * H;
        vec2 bow = vec2(0.0); for (int i = 0; i < 2; i++) { vec2 dd = q - uShock[i].xy; float L = length(dd), z = (L - uShock[i].z) / (L > uShock[i].z ? 1.2 : 5.0); bow += dd / max(L, 0.1) * uShock[i].w * exp(-z * z); } w.xz += bow * up; up *= 1.0 - min(length(bow), 1.4) * 0.45;
        w.y += up * low(w); transformed = w; vBl = vec2(t, gu); vec3 tc = so.rgb * (0.80 + 0.45 * aI.z); tc = mix(tc, tc * vec3(0.62, 0.92, 0.95), broad); tc = mix(tc, tc * vec3(1.35, 1.12, 0.72), tall * t); vTurf = tc; }`); plainShade(sh); };
  paint(mat, { relief: 0, plain: true, flat: true, up: true, pars: 'varying vec2 vBl; varying vec3 vTurf;', color: `c = vTurf; ${BLADE_GLSL}` });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.receiveShadow = true; m.userData.all = n; MEADOW.group.add(m); return m;
})();
// the square lies ahead of the camera: nothing is spent on what is behind it. Rising into the air thins it out, and from very high up only the long view is left
function followTurf() { const f = camera.getWorldDirection(tmpV), l = Math.hypot(f.x, f.z) || 1, k = TURF_SPAN * 0.40 * Math.min(1, l * 1.4); turfU.uC.value.set(camera.position.x + f.x / l * k, camera.position.z + f.z / l * k); const up = camera.position.y - groundH(camera.position.x, camera.position.z); turfField.visible = up < 17; turfField.geometry.instanceCount = Math.round(turfField.userData.all * (1 - 0.6 * THREE.MathUtils.smoothstep(up, 4.5, 11))); }

/* ---- silver grass: arching leaves and feathered heads that catch the light of the low sun ---- */
{
  const P = [], K = [], ix = [], strip = (pts, wd, col) => { const o = P.length / 3; pts.forEach((v, i) => { const u = i / (pts.length - 1), w = wd(u, i); for (const s of [-1, 1]) { P.push(v[0] - Math.sin(v[3]) * w * s, v[1], v[2] + Math.cos(v[3]) * w * s); K.push(...col(u)); } }); for (let i = 0; i < pts.length - 1; i++) { const a = o + i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } };
  const arc = (a, r, h, n, x0 = 0, z0 = 0) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [x0 + Math.cos(a) * r * t * t, h * t * (1 - 0.30 * t * t * (r / 0.5)), z0 + Math.sin(a) * r * t * t, a]; });
  for (let k = 0; k < 11; k++) { const a = k * 2.4 + rand(-0.3, 0.3); strip(arc(a, rand(0.25, 0.62), rand(0.55, 0.95), 4, Math.cos(a) * 0.05, Math.sin(a) * 0.05), (u) => 0.013 * (1 - u * u * 0.95), (u) => [0.10 + 0.24 * u, 0.15 + 0.12 * u, 0.045 + 0.02 * u]); }
  for (let k = 0; k < 5; k++) { const a = k * 1.9 + 0.6, r = rand(0.14, 0.34), h = rand(1.05, 1.35), st = arc(a, r, h, 3, Math.cos(a) * 0.04, Math.sin(a) * 0.04); strip(st, () => 0.0045, () => [0.26, 0.20, 0.08]);
    const e = st[3], N = 13; for (const tw of [0, 1.35]) strip(Array.from({ length: N + 1 }, (_, i) => { const t = i / N; return [e[0] + Math.cos(a) * (0.05 * t + 0.17 * t * t), e[1] + 0.24 * t - 0.16 * t * t, e[2] + Math.sin(a) * (0.05 * t + 0.17 * t * t), a + tw]; }), (u, i) => (i % 2 ? 0.036 : 0.019) * Math.sin(Math.min(u * 1.15 + 0.12, 1) * 3.05) + 0.003, (u) => [0.44 + 0.12 * u, 0.29 + 0.09 * u, 0.42]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(ix);
  const mat = toon(0xffffff, { side: THREE.DoubleSide, vertexColors: true }); mat.onBeforeCompile = (sh) => { sh.vertexShader = `uniform float uPT; uniform sampler2D tPN; varying float vHi;\n${LOW_GLSL}\n` + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec3 ro = instanceMatrix[3].xyz; vHi = position.y; float g = smoothstep(0.36, 0.74, textureLod(tPN, ro.xz * 0.014 + vec2(uPT * 0.045, -uPT * 0.014), 0.0).r), h = position.y * position.y, f = sin(uPT * 1.8 + ro.x * 1.1 + ro.z * 1.7 + position.y * 1.4) * 0.05; vec3 wo = vec3(-1.0, 0.0, 0.3) * (0.07 + g * 0.40 + f) * h; wo.y = -(0.05 + g * 0.22) * h; transformed *= low(ro); transformed += transpose(mat3(instanceMatrix)) * wo / dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz); }`); bowPatch(sh); plainShade(sh); };
  paint(mat, { relief: 0, plain: true, flat: true, up: true, sharp: '0.35', pars: 'varying float vHi;', color: 'float hd = step(0.3, vColor.b); c = mix(c, vec3(vColor.rg, vColor.g * 0.66), hd); vec3 vd = normalize(p - cameraPosition); float bk = pow(max(dot(normalize(vec3(vd.x, 0.0, vd.z)), normalize(vec3(uSunDir.x, 0.0, uSunDir.z))), 0.0), 3.0); c *= 0.45 + 0.65 * min(vHi, 1.0); gGlow = (vec3(0.95, 0.55, 0.26) * hd * 0.55 + vec3(0.40, 0.26, 0.06) * vHi * 0.22) * (0.04 + bk) * exp(-length(p - cameraPosition) * 0.012);' });
  const L = [], ok = (x, z) => !wetOrFar(x, z) && trailAt(x, z) > 1.7 && !(Math.abs(x) < 7.5 && z < 3 && z > -34) && Math.hypot(x, z) > 5, crowd = (cx, cz, n, sp) => { for (let i = 0; i < n; i++) { const a = rand(0, 6.28), r = Math.sqrt(Math.random()) * sp, x = cx + Math.cos(a) * r * 1.5, z = cz + Math.sin(a) * r; if (ok(x, z)) L.push([x, z, 1 - r / sp * 0.35]); } };
  for (const [x, z, n, s] of [[-11, -12, 22, 2.6], [12.5, -17, 26, 3.0], [-19, -31, 30, 4], [14, -39, 34, 4.5], [27, -24, 26, 4], [-31, -22, 26, 4], [10, 2, 16, 2.2], [-9.5, 1, 14, 2]]) crowd(x, z, Math.round(n * (0.5 + QF / 2)), s);
  for (let i = 0; i < 30 * QF; i++) { const a = rand(0, 6.28), r = rand(15, 58); crowd(Math.sin(a) * r, -Math.cos(a) * r, Math.round(rand(6, 18)), rand(1.5, 4)); }
  for (const back of [false, true]) { const S = L.filter(([, z]) => z > 8 === back); if (!S.length) continue; const im = new THREE.InstancedMesh(g, mat, S.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); S.forEach(([x, z, k], i) => { const s = k * rand(1.15, 1.75); im.setMatrixAt(i, m.compose(new THREE.Vector3(x, meadowH(x, z) - 0.04, z), q.setFromEuler(e.set(rand(-0.08, 0.08), rand(0, 6.28), rand(-0.08, 0.08))), new THREE.Vector3(s, s, s))); }); im.computeBoundingSphere(); im.receiveShadow = true; MEADOW.group.add(im); if (back) MEADOW.behind.push(im); }
}

/* ---- small things: paving left on the path, grit, leaves blown down ---- */
const layOut = (geo, mat, L, { cols, shadow = false, to = MEADOW } = {}) => { for (const back of [false, true]) { const S = L.filter((o) => o.z > 8 === back); if (!S.length) continue; const im = new THREE.InstancedMesh(geo, mat, S.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); S.forEach((o, i) => { im.setMatrixAt(i, m.compose(new THREE.Vector3(o.x, o.y ?? to.ground(o.x, o.z), o.z), q.setFromEuler(e.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')), new THREE.Vector3(...(o.s.length ? o.s : [o.s, o.s, o.s])))); if (cols) im.setColorAt(i, cols[i % cols.length]); }); im.computeBoundingSphere(); im.receiveShadow = true; im.castShadow = shadow; to.group.add(im); if (back) to.behind.push(im); } };
{
  const N = 7, R = Array.from({ length: N }, (_, i) => [i / N * -6.2832 + rand(-0.22, 0.22), rand(0.40, 0.56)]), ring = (k, y) => R.map(([a, r]) => [Math.cos(a) * r * k, y + (k < 1 ? 0 : -0.02), Math.sin(a) * r * k]);
  const slab = loft([ring(1.02, -0.12), ring(1.04, 0.0), ring(0.93, 0.045)]), L = [];
  for (let i = 3; i < TRAIL.length - 1; i++) { const [x, z] = TRAIL[i], [x2, z2] = TRAIL[i + 1], dx = x2 - x, dz = z2 - z, l = Math.hypot(dx, dz), worn = vnoise(x * 0.21 + 9, z * 0.21); if (Math.hypot(x, z) < 1.4) continue; for (const s of [-1, 1]) { if (Math.random() > 0.35 + worn * 0.65) continue; const o = s * rand(0.28, 0.62), f = rand(0, 1); const X = x + dx * f - dz / l * o, Z = z + dz * f + dx / l * o; L.push({ x: X, z: Z, y: meadowH(X, Z) + 0.03, rx: rand(-0.07, 0.07), rz: rand(-0.07, 0.07), ry: rand(0, 6.28), s: [rand(0.7, 1.25), rand(0.7, 1.3), rand(0.6, 1.1)] }); } }
  for (const o of L) MEADOW.map.foot(o.x, o.z, 0.72, 0.42);
  layOut(slab, paint(toon(0xffffff, { side: THREE.DoubleSide }), { scale: 0.8, relief: 0.5, vary: 0.5, color: 'float cr = texture2D(tPN, p.xz * 0.9).g; c = mix(vec3(0.215, 0.205, 0.245), vec3(0.430, 0.400, 0.400), smoothstep(0.30, 0.62, cr + b * 0.5)); c = mix(c, vec3(0.085, 0.120, 0.060), smoothstep(0.64, 0.76, cr + b * 0.2) * 0.7);' }), L);
}
{
  const g = new THREE.IcosahedronGeometry(1, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.8 + 0.4 * hash2(Math.round(x * 9), Math.round(y * 9 + z * 31)); p.setXYZ(i, x * k, y * k * 0.62, z * k); } g.computeVertexNormals();
  const L = [], add = (x, z, s) => { if (!wetOrFar(x, z)) L.push({ x, z, y: meadowH(x, z) + s * 0.15, rx: rand(-0.3, 0.3), ry: rand(0, 6.28), rz: rand(-0.3, 0.3), s: [s * rand(0.8, 1.3), s, s * rand(0.8, 1.2)] }); };
  for (let i = 0; i < 420 * QF; i++) { const [x, z] = TRAIL[Math.floor(Math.random() * TRAIL.length)], a = rand(0, 6.28), r = rand(0.3, 1.7); add(x + Math.cos(a) * r, z + Math.sin(a) * r, 0.018 + 0.075 * Math.pow(Math.random(), 3)); }
  for (let i = 0; i < 46; i++) { const a = rand(0, 6.28), r = rand(4, 34), cx = Math.cos(a) * r, cz = -8 + Math.sin(a) * r; for (let k = 0; k < 5; k++) add(cx + rand(-0.7, 0.7), cz + rand(-0.7, 0.7), k ? rand(0.03, 0.09) : rand(0.12, 0.24)); }
  layOut(g, relicMat, L);
}
// called once the trees stand
function scatterLeaves() {
  const g = new THREE.PlaneGeometry(1, 0.62, 2, 1); g.rotateX(-Math.PI / 2); { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setY(i, 0.16 * x * x * 4); p.setZ(i, p.getZ(i) * (Math.abs(x) > 0.4 ? 0.12 : 1)); } g.computeVertexNormals(); }
  const mat = paint(toon(0xffffff, { side: THREE.DoubleSide }), { plain: true, relief: 0, up: true, sharp: '0.5' }), L = [], add = (x, z) => { if (wetOrFar(x, z)) return; const s = rand(0.045, 0.085); L.push({ x, z, y: meadowH(x, z) + rand(0.012, 0.05), rx: rand(-0.5, 0.5), ry: rand(0, 6.28), rz: rand(-0.5, 0.5), s }); };
  for (const t of MEADOW.tall) if (Math.hypot(t.x, t.z) < 46) for (let i = 0; i < 16 * QF; i++) { const a = rand(0, 6.28), r = Math.sqrt(Math.random()) * 4.5; add(t.x + Math.cos(a) * r - 1.5, t.z + Math.sin(a) * r); }
  for (let i = 0; i < 520 * QF; i++) { const [x, z] = TRAIL[Math.floor(Math.random() * TRAIL.length)], a = rand(0, 6.28), r = Math.pow(Math.random(), 0.7) * 5; add(x + Math.cos(a) * r, z + Math.sin(a) * r); }
  layOut(g, mat, L, { cols: [C(0xb8321c), C(0xd06a20), C(0xe0a030), C(0x8c2420), C(0xc98a2c)] });
}
freeChance();
