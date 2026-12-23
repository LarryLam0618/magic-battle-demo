/* ======================= ⛰️ Carved stone: everything the earth element is made of ======================= */
// Rock is not a brown ball. Each piece here is cut out of half-spaces like a sculptor's chisel cuts: big flat planes, sharp
// worn edges that catch the light, layers of sediment, ink-black cracks. Shadows go violet, light goes gold,
// and mana shows as molten light inside the seams. A dark hull behind every piece draws its outline.
const seeded = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const STONE = { light: { value: new THREE.Vector3(-0.4, 0.7, 0.5).normalize() }, key: { value: new THREE.Color(1, 1, 1) }, time: { value: 0 } };

/* ---- geometry: a ball of directions pushed onto the nearest cutting plane ---- */
function carveGeo(planes, detail = 3) {   // planes: [nx, ny, nz, distance]
  const N = planes.map(([x, y, z, d]) => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l, d]; }), g = new THREE.IcosahedronGeometry(1, detail), P = g.attributes.position, E = new Float32Array(P.count), O = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); let a = 9, b = 9; for (const [nx, ny, nz, d] of N) { const c = nx * x + ny * y + nz * z; if (c < 0.02) continue; const r = d / c; if (r < a) { b = a; a = r; } else if (r < b) b = r; } a = Math.min(a, 1.7); P.setXYZ(i, x * a, y * a, z * a); E[i] = b / a < 1.09 ? 1 : 0; O.set([x, y, z], i * 3); }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', P); o.setAttribute('aEdge', new THREE.BufferAttribute(E, 1)); o.setAttribute('aOut', new THREE.BufferAttribute(O, 3)); o.computeVertexNormals(); return o;
}
function boulderGeo(seed, detail = 3, n = 13) { const r = seeded(seed), pl = []; for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + 0.5) / n, a = i * 2.39996 + r() * 0.9, s = Math.sqrt(1 - y * y); pl.push([Math.cos(a) * s + (r() - 0.5) * 0.5, y + (r() - 0.5) * 0.4, Math.sin(a) * s + (r() - 0.5) * 0.5, 0.7 + r() * 0.26]); } return carveGeo(pl, detail); }
function slabGeoOf(seed) { const r = seeded(seed), pl = [[0, 1, 0, 0.3], [0.1, -1, 0.1, 0.5 + r() * 0.2]], n = 6; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + r() * 0.7; pl.push([Math.cos(a), -0.12 - r() * 0.35, Math.sin(a), 0.62 + r() * 0.34]); } pl.push([0.6, 0.75, 0.2, 0.62]); return carveGeo(pl, 4); }
function pillarGeoOf(seed) { const r = seeded(seed), pl = [[0.06, 1, 0.1, 0.96], [-0.5, 1, 0.35, 1.02], [0, -1, 0, 1]], n = 6; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + (r() - 0.5) * 0.3; pl.push([Math.cos(a), (r() - 0.5) * 0.08, Math.sin(a), 0.46 + r() * 0.1]); } for (let i = 0; i < 3; i++) pl.push([r() - 0.5, r() * 0.8, r() - 0.5, 0.78 + r() * 0.12]); return carveGeo(pl, 5); }
// a spire: planes leaning to one point, built up in layers so that ledges break its outline
function spireGeo(seed, o = {}) {
  const r = seeded(seed), n = o.sides || 7, LV = o.layers || 7, SEG = 26, pl = [], ys = [0], lean = (r() - 0.5) * 0.3; for (let i = 0; i < n; i++) pl.push({ a: i / n * 6.283 + (r() - 0.5) * 0.5, b: 0.36 + r() * 0.16, t: 0.96 + r() * 0.16 });
  for (let i = 1; i < LV; i++) ys.push(i / LV + (r() - 0.5) * 0.09); ys.push(1); const cut = ys.map(() => pl.map(() => (r() < 0.5 ? r() * 0.17 : 0))), pos = [], edge = [], out = [], idx = []; let rows = 0;
  const ring = (y, L, lip) => { for (let j = 0; j <= SEG; j++) { const th = j / SEG * 6.283185; let a = 9, b = 9, w = 0; pl.forEach((p, i) => { const c = Math.cos(th - p.a); if (c < 0.05) return; const q = Math.max(0, p.b * (1 - y / p.t)) / c; if (q < a) { b = a; a = q; w = i; } else if (q < b) b = q; }); a *= 1 - cut[L][w]; a = Math.min(a, 0.62); if (o.tail && y < o.tail) a *= 0.25 + 0.75 * Math.sqrt(y / o.tail);
      pos.push(Math.cos(th) * a + lean * y * y, y, Math.sin(th) * a); edge.push(b / Math.max(a, 1e-4) < 1.12 ? 1 : lip ? 0.75 : 0); out.push(Math.cos(th), 0.15, Math.sin(th)); } rows++; };
  for (let L = 0; L < LV; L++) { ring(ys[L], L, L > 0 && cut[L].some((c, i) => c < cut[L - 1][i])); ring((ys[L] + ys[L + 1]) / 2, L, false); ring(ys[L + 1] - 0.0005, L, true); } const top = pos.length / 3 - (SEG + 1);
  for (let i = 0; i < rows - 1; i++) for (let j = 0; j < SEG; j++) { const a = i * (SEG + 1) + j, b = a + SEG + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); } void top;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aEdge', new THREE.Float32BufferAttribute(edge, 1)); g.setAttribute('aOut', new THREE.Float32BufferAttribute(out, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(out, 3)); g.setIndex(idx); return g;
}
function clusterGeo(seed, kids = 3) {   // one tall spire with smaller ones breaking out around its foot
  const r = seeded(seed * 7 + 1), list = [spireGeo(seed)], q = new THREE.Quaternion(), M = new THREE.Matrix4();
  for (let i = 0; i < kids; i++) { const a = i / kids * 6.283 + r() * 1.2, g = spireGeo(seed + 11 + i, { layers: 4 }), h = 0.3 + r() * 0.3, w = 0.5 + r() * 0.25; q.setFromAxisAngle(new THREE.Vector3(Math.sin(a), 0, -Math.cos(a)), -(0.25 + r() * 0.35)); M.compose(new THREE.Vector3(Math.cos(a) * 0.4, -0.02, Math.sin(a) * 0.4), q, new THREE.Vector3(w, h, w)); g.applyMatrix4(M); const O = g.attributes.aOut; for (let k = 0; k < O.count; k++) { tmpV.fromBufferAttribute(O, k).applyQuaternion(q); O.setXYZ(k, tmpV.x, tmpV.y, tmpV.z); } list.push(g); }
  return mergeGeometries(list);
}
const rockGeos = [boulderGeo(3), boulderGeo(8), boulderGeo(21, 3, 10)], rockGeo = rockGeos[0], coreGeo = boulderGeo(5, 6, 17), slabGeos = [slabGeoOf(2), slabGeoOf(9)], pillarGeos = [pillarGeoOf(4), pillarGeoOf(13), pillarGeoOf(31)], fangGeos = [clusterGeo(1), clusterGeo(5, 2), clusterGeo(9, 4)];
const lanceGeo = (() => { const g = spireGeo(17, { sides: 6, layers: 8, tail: 0.22 }); g.translate(0, -0.45, 0); g.scale(0.95, 2.5, 0.95); g.rotateX(Math.PI / 2); const O = g.attributes.aOut; for (let i = 0; i < O.count; i++) O.setXYZ(i, O.getX(i), O.getZ(i), -O.getY(i)); return g; })();

/* ---- the material ---- */
const STONE_VS = `
  attribute float aEdge; attribute vec3 aOut; uniform float uInk; varying vec3 vO, vW, vI; varying float vE, vH, vSd;
  void main(){ mat4 M = modelMatrix; vI = vec3(0.0); vSd = 0.0;
  #ifdef USE_INSTANCING
    M = modelMatrix * instanceMatrix; vSd = fract(M[3].x * 0.37 + M[3].z * 0.73) * 9.0;
  #endif
  #ifdef USE_INSTANCING_COLOR
    vI = instanceColor;
  #endif
    vec3 sc = vec3(length(M[0].xyz), length(M[1].xyz), length(M[2].xyz)); vO = position * sc; vH = position.y; vE = aEdge; vec4 w = M * vec4(position, 1.0);
    if (uInk > 0.0) w.xyz += normalize(mat3(M) * (aOut / max(sc * sc, vec3(1e-6)))) * uInk * (0.35 + 0.055 * distance(w.xyz, cameraPosition)) * min(1.0, sc.x * 3.0);
    vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const STONE_FS = `
  uniform vec3 uL, uKey, uLit, uMid, uSh, uEdge, uHot, uCore, uTop, uFog; uniform float uFogD, uHeat, uSeam, uBase, uTime, uGrass, uStrata; uniform sampler2D tN; uniform vec4 uGP[${GLOWS}]; uniform vec3 uGC[${GLOWS}];
  varying vec3 vO, vW, vI; varying float vE, vH, vSd;
  float aa(float e, float x){ float w = max(fwidth(x), 1e-4) * 0.8; return smoothstep(e - w, e + w, x); }
  float h1(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
  void main(){
    vec3 n = normalize(cross(dFdx(vW), dFdy(vW))), o = normalize(cross(dFdx(vO), dFdy(vO))), ao = abs(o); vec3 q = vO + vSd;
    vec2 uv = ao.y > 0.72 ? q.xz : ao.x > ao.z ? q.zy : q.xy; vec4 a = texture2D(tN, uv * 0.16), b = texture2D(tN, uv * vec2(0.55, 0.34) + 0.37);
    float gone = vI.r; if (gone > 0.0) { float k = a.g * 0.7 + b.r * 0.3 + (1.0 - vH) * 0.55; if (k < gone * 1.5) discard; }          // breaking up from the tip down
    float cell = h1(floor(o * 5.0 + 0.5)) - 0.5, ly = q.y * uStrata + a.r * 1.3 + o.x * 0.12, id = floor(ly), fr = fract(ly);
    float lit = dot(n, uL) * 0.5 + 0.5 + cell * 0.15 + (h1(vec3(id, 1.0, 2.0)) - 0.5) * 0.11 + (b.g - 0.5) * 0.025;
    vec3 col = mix(uSh * 0.6, uSh, aa(0.30, lit)); col = mix(col, uMid, aa(0.47, lit)); col = mix(col, uLit, aa(0.68, lit)); col = mix(col, uEdge, aa(0.9, lit) * 0.6);   // four flat paints
    float side = 1.0 - aa(0.82, ao.y); col = mix(col, col * vec3(0.62, 0.55, 0.66), side * (1.0 - aa(0.10, fr)) * aa(0.35, b.r + 0.2)); col = mix(col, col * 1.22, side * aa(0.10, fr) * (1.0 - aa(0.17, fr)) * 0.8);   // sediment: a dark joint with a lit lip under it
    col = mix(col, col * vec3(0.76, 0.66, 0.74), aa(0.74, texture2D(tN, uv * vec2(2.6, 0.13) + 0.1).g) * (1.0 - aa(0.8, lit)) * 0.8);                            // chisel scratches
    float cr = abs(texture2D(tN, uv * vec2(0.13, 0.075) + 0.2).g - 0.5); col = mix(col, vec3(0.07, 0.035, 0.06), (1.0 - aa(0.011 * aa(0.42, b.g), cr)) * 0.9);                                   // ink cracks
    col = mix(col, uEdge, aa(0.62, vE + (b.r - 0.5) * 0.4) * mix(0.25, 0.95, aa(0.4, lit)));                                            // worn edges
    if (uGrass > 0.0 && o.y * sign(dot(o, vO)) > 0.0 && ao.y > 0.86 && vO.y > 0.0) { float gr = lit * 0.5 + texture2D(tN, uv * 0.42).r * 0.62 + (b.g - 0.5) * 0.3; col = mix(uTop * vec3(0.5, 0.58, 0.6), uTop * 0.82, aa(0.52, gr)); col = mix(col, uTop * vec3(1.18, 1.12, 0.9), aa(0.72, gr)); }   // turf still on top
    col *= mix(0.42, 1.0, smoothstep(0.0, uBase, vH)); vec3 V = normalize(cameraPosition - vW); float fz = 1.0 - max(dot(n, V), 0.0);
    col *= uKey; for (int i = 0; i < ${GLOWS}; i++) { vec3 vp = (viewMatrix * vec4(vW, 1.0)).xyz, L = uGP[i].xyz - vp; float D2 = dot(L, L), k = dot((viewMatrix * vec4(n, 0.0)).xyz, L) / sqrt(D2 + 0.01); col += uGC[i] * (uLit * 0.8 + 0.05) * (aa(0.05, k) * 0.45 + aa(0.5, k) * 0.55) * uGP[i].w / (D2 + 14.0) * 0.07; }
    float H = max(uHeat, vI.g); if (H > 0.0) { float sm = abs(texture2D(tN, uv * uSeam + 0.61).r - 0.5), wd = 0.02 + 0.05 * H * (0.7 + 0.3 * sin(uTime * 5.0 + q.y * 3.0)); col = mix(col, uHot * vec3(0.7, 0.34, 0.2), (1.0 - aa(wd * 1.9, sm)) * min(H * 1.4, 1.0)); col = mix(col, uHot, (1.0 - aa(wd, sm)) * min(H * 1.6, 1.0)); col = mix(col, uCore, (1.0 - aa(wd * 0.36, sm)) * min(H * 1.4, 1.0)); col += uHot * pow(fz, 3.0) * 0.32 * H; }
    if (gone > 0.0) { float k = a.g * 0.7 + b.r * 0.3 + (1.0 - vH) * 0.55; col = mix(uHot, col, aa(gone * 1.5 + 0.05, k)); }
    float d = distance(vW, cameraPosition); gl_FragColor = vec4(mix(uFog, col, exp(-d * d * uFogD * uFogD)), 1.0); }`;
function stoneMat(o = {}) {
  return new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: STONE_VS, fragmentShader: STONE_FS, uniforms: { uInk: { value: 0 }, uL: STONE.light, uKey: STONE.key, uTime: STONE.time, tN: { value: noiseTex }, uGP: { value: glowPos }, uGC: { value: glowCol }, uFog: { value: scene.fog.color }, uFogD: { value: scene.fog.density },
    uLit: { value: C(o.lit ?? 0xdba66c) }, uMid: { value: C(o.mid ?? 0x9c6446) }, uSh: { value: C(o.sh ?? 0x553348) }, uEdge: { value: C(o.edge ?? 0xffe0a6) }, uHot: { value: (o.pal || PAL.earth).hot }, uCore: { value: (o.pal || PAL.earth).core }, uTop: { value: C(o.top ?? 0x7d9148) },
    uHeat: { value: o.heat || 0 }, uSeam: { value: o.seam || 0.42 }, uBase: { value: o.base ?? 0.0001 }, uGrass: { value: o.grass ? 1 : 0 }, uStrata: { value: o.strata || 1.7 } } });
}
const inkMat = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { uInk: { value: 0.05 }, uCol: { value: C(0x1c0f1e) }, uFog: { value: scene.fog.color }, uFogD: { value: scene.fog.density }, tN: { value: noiseTex } }, vertexShader: STONE_VS,
  fragmentShader: `uniform vec3 uCol, uFog; uniform float uFogD; varying vec3 vW, vI; varying float vH; void main(){ if (vI.r > 0.02) discard; float d = distance(vW, cameraPosition); gl_FragColor = vec4(mix(uFog, uCol, exp(-d * d * uFogD * uFogD)), 1.0); }` });
const rockMat = stoneMat({ strata: 5, seam: 0.9 }), rockMat2 = stoneMat({ lit: 0xc48a62, mid: 0x80503f, sh: 0x452a40, strata: 5 }), seamMat = stoneMat({ heat: 0.9, strata: 3.4, seam: 1.1, lit: 0xc08a5e, mid: 0x74483c, sh: 0x3a2238 });
const slabMat = stoneMat({ grass: true, strata: 3.4 }), fangMat = stoneMat({ base: 0.3, strata: 1.15, seam: 0.2 });
// a piece of stone with its ink line (for things flying on their own)
function stoneMesh(geo, mat, ink = true) { const m = new THREE.Mesh(geo, mat); m.castShadow = true; if (ink) { const l = new THREE.Mesh(geo, inkMat); m.add(l); } return m; }
const anyRock = () => rockGeos[Math.floor(Math.random() * rockGeos.length)];

/* ---- the ground itself breaks: turf-topped plates tilt up out of the field, hold, and sink back ---- */
const SLABS = QUALITY === 'high' ? 170 : 90;
const slabs = { list: [], im: slabGeos.map((g) => { const ink = new THREE.InstancedMesh(g, inkMat, SLABS), m = new THREE.InstancedMesh(g, slabMat, SLABS); for (const x of [m, ink]) { x.count = 0; x.frustumCulled = false; scene.add(x); } m.castShadow = true; return [m, ink]; }) };
const _sm = new THREE.Matrix4(), _ss = new THREE.Vector3(), _sq = new THREE.Quaternion(), _sp = new THREE.Vector3();
function addSlab(x, z, ax, tilt, s, h, delay = 0, life = 2.6) { if (wetAt(x, z)) { splashUp(x, z, s, delay); return; } if (slabs.list.length >= SLABS * 2) slabs.list.shift(); slabs.list.push({ x, z, y: groundH(x, z), q: new THREE.Quaternion().setFromAxisAngle(ax, tilt).multiply(_sq.setFromAxisAngle(AXIS_Y, rand(0, 6.28))), s: new THREE.Vector3(s * rand(0.85, 1.25), s * h, s * rand(0.85, 1.25)), t: -delay, life, g: Math.floor(Math.random() * 2), up: rand(0.15, 0.4) * s }); }
// where the ground is water there is nothing to break: a column of it goes up instead
function splashUp(x, z, s, delay = 0) { const y = groundH(x, z), v = 7 * Math.sqrt(s) + rand(2, 6); for (let i = 0; i < 2; i++) puff(x + rand(-0.3, 0.3) * s, y, z + rand(-0.3, 0.3) * s, rand(-1.5, 1.5), v * (1 - i * 0.35), rand(-1.5, 1.5), { life: rand(0.5, 0.9), s0: s * 0.22, s1: s * rand(0.4, 0.75), grow: 4, drag: 1.6, rise: -9, kind: i ? SMOKE.foam : SMOKE.water, tear: 0.2, delay }); for (let i = 0; i < 5; i++) worldFX.spawn(x, y + 0.8, z, rand(-3, 3), v * rand(0.7, 1.3), rand(-3, 3), rand(0.5, 0.9), rand(0.05, 0.13), COL.foam, COL.cyan, -12, 0.6); if (Math.random() < 0.3) spawnRipple(x, z, 1.5 + s, delay); }
// a crown of plates thrown up around a point of impact
function heave(c, R, n, o = {}) {
  for (const [k, m, ti] of [[0.62, Math.round(n * 0.42), 0.55], [1, n, 0.85]]) for (let i = 0; i < m; i++) { const a = i / m * 6.283 + rand(-0.25, 0.25), r = R * k * rand(0.88, 1.12), ax = new THREE.Vector3(Math.sin(a), 0, -Math.cos(a)); addSlab(c.x + Math.cos(a) * r, c.z + Math.sin(a) * r, ax, (o.in ? -1 : 1) * ti * rand(0.6, 1.1), R * (o.size || 0.3) * rand(0.7, 1.25) * (k < 1 ? 0.8 : 1), rand(0.7, 1.1), (o.delay || 0) + k * 0.05 + rand(0, 0.03), (o.life || 2.6) * rand(0.85, 1.15)); }
}
// a furrow ploughed from a to b: plates shoved aside to the left and right
function furrow(p, dir, w, s, delay = 0) { const r = tmpV2.set(-dir.z, 0, dir.x).normalize(); for (const k of [-1, 1]) { const x = p.x + r.x * w * k + rand(-0.15, 0.15), z = p.z + r.z * w * k + rand(-0.15, 0.15); addSlab(x, z, new THREE.Vector3(dir.x * k, 0, dir.z * k).normalize(), rand(0.5, 1.0), s * rand(0.7, 1.3), rand(0.7, 1), delay, rand(1.6, 2.4)); } }
function updateStone(dt) {
  const L = STONE.light.value.set(camera.position.x - PLAYER_POS.x, 0, camera.position.z - PLAYER_POS.z); camera.getWorldDirection(tmpV); L.set(-tmpV.x, 0, -tmpV.z).normalize().multiplyScalar(0.5); L.x += -tmpV.z * -0.75; L.z += tmpV.x * -0.75; L.y = 0.72; L.normalize();   // from over the camera's left shoulder, so every plane reads
  const s = sun.color, mx = Math.max(s.r, s.g, s.b, 0.01), f = clamp((sun.intensity * 0.5 + hemi.intensity) / 2.6, 0.3, 1.05); STONE.key.value.setRGB(1, 1, 1).lerp(_stC.setRGB(s.r / mx, s.g / mx, s.b / mx), 0.35).multiplyScalar(f * 0.8); STONE.time.value = simT;
  if (!slabs.list.length && !slabs.im[0][0].count && !slabs.im[1][0].count) return; const n = [0, 0];
  for (let i = slabs.list.length - 1; i >= 0; i--) { const b = slabs.list[i]; b.t += dt; if (b.t > b.life) { slabs.list.splice(i, 1); continue; } if (b.t < 0 || n[b.g] >= SLABS) continue; const u = easeBack(b.t / 0.16), d = clamp((b.t - b.life + 0.6) / 0.6, 0, 1); _sp.set(b.x, b.y - b.s.y * 0.75 + (b.up + b.s.y * 0.5) * u - d * d * (b.s.y * 1.6 + b.up), b.z); _sm.compose(_sp, _sq.identity().slerp(b.q, Math.min(u, 1.15)), b.s); for (const m of slabs.im[b.g]) m.setMatrixAt(n[b.g], _sm); n[b.g]++; }
  slabs.im.forEach((p, i) => p.forEach((m) => { m.count = n[i]; m.visible = n[i] > 0; m.instanceMatrix.needsUpdate = true; }));
}
const _stC = new THREE.Color();
/* ---- spires in bulk: one draw call per shape, each spire with its own growth, glow and break-up ---- */
const temps = new Set();   // things a running spell has put in the scene; removed at once when a battle restarts
const temp = (o, bye = () => {}) => { scene.add(o); const e = { end() { if (temps.delete(e)) { scene.remove(o); bye(); } } }; temps.add(e); return e; };
function spireSet(list, mat = fangMat) {   // list: {p, q, w, h}
  const by = [[], [], []]; list.forEach((s, i) => { s.g = s.g ?? i % 3; s.i = by[s.g].length; by[s.g].push(s); }); const grp = new THREE.Group(), ims = by.map((b, g) => { if (!b.length) return null; return [mat, inkMat].map((m) => { const im = new THREE.InstancedMesh(fangGeos[g], m, b.length); im.setColorAt(0, _stC.setRGB(0, 0, 0)); im.instanceColor.array.fill(0); im.frustumCulled = false; im.castShadow = m === mat; grp.add(im); return im; }); });
  const t = temp(grp, () => ims.forEach((p) => p && p.forEach((m) => m.dispose())));
  return { set(s, k, gone = 0, heat = 0) { const w = s.w * Math.min(1, k + 0.15); if (k <= 0.001) _ss.setScalar(0.0001); else _ss.set(w, s.h * k, w); _sp.copy(s.p); _sp.y -= 0.12 * s.h * 0.3; _sm.compose(_sp, s.q, _ss); for (const m of ims[s.g]) { m.setMatrixAt(s.i, _sm); m.instanceColor.setXYZ(s.i, gone, heat, 0); } }, flush() { ims.forEach((p) => p && p.forEach((m) => { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; })); }, end: () => t.end() };
}
const leanQ = (dir, a) => new THREE.Quaternion().setFromAxisAngle(tmpV2.set(dir.z, 0, -dir.x).normalize(), a).multiply(_sq.setFromAxisAngle(AXIS_Y, rand(0, 6.28)));   // tip the top towards dir
// what is left of a spire when it lets go: chunks and a sigh of dust
function crumble(s, n = 2) { for (let i = 0; i < n; i++) { const k = rand(0.15, 0.8), p = _sp.set(0, s.h * k, 0).applyQuaternion(s.q).add(s.p); if (Math.random() < 0.6) spawnDebris(p.clone(), 1, 0.45, rockMat, 1.5); puff(p.x, p.y, p.z, rand(-1, 1), rand(-0.5, 1), rand(-1, 1), { life: rand(0.8, 1.6), s0: 0.15, s1: rand(0.3, 0.7) * Math.min(2, 0.5 + s.h * 0.16), kind: SMOKE.earth, drag: 3, tear: 0.1, thin: rand(0.35, 0.5), sink: 0.4 }); } }
// a crown of spires bursting outward from a point of impact
function burstSpires(c, n, R, H, life = 1.3) {
  const list = Array.from({ length: n }, (_, i) => { const a = i / n * 6.283 + rand(-0.3, 0.3), r = R * rand(0.35, 1), d = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), h = H * rand(0.55, 1.15) * (1.25 - r / R * 0.5); return { p: onGround(new THREE.Vector3(c.x + d.x * r, 0, c.z + d.z * r)), q: leanQ(d, rand(0.3, 0.65)), h, w: h * rand(0.36, 0.46), t: r / R * 0.07 + rand(0, 0.03) }; }), set = spireSet(list); let t = 0;
  acts.push((dt) => { t += dt; const out = clamp((t - life) / 0.45, 0, 1); for (const s of list) { set.set(s, easeBack((t - s.t) / 0.12) * (t > s.t ? 1 : 0), out, Math.max(0, 1 - (t - s.t) * 2.2)); if (out > 0 && !s.done) { s.done = true; crumble(s, 1); } } set.flush(); if (out < 1) return true; set.end(); return false; });
}
function clearStone() { slabs.list.length = 0; slabs.im.forEach((p) => p.forEach((m) => { m.count = 0; })); for (const e of [...temps]) e.end(); }
