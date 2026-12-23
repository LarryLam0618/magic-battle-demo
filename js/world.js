/* ======================= World ======================= */
// The sky is the painting made in paint.js. When a boss turns the evening red, its lights and darks are repainted in reds.
const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
  uniforms: { tSky: { value: skyRT.texture }, top: { value: new THREE.Color(0x101c58) }, mid: { value: new THREE.Color(0x6a4a9c) }, horizon: { value: HORIZON }, dayK: { value: 1 }, uRed: { value: 0 }, uDim: { value: 1 }, uSunDir: sunU, uHalo: { value: new THREE.Vector3(...DUSK.halo) }, uLobes: { value: new THREE.Vector3(...DUSK.lobes) } },
  vertexShader: `varying vec3 vPos; void main(){ vPos = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vPos, 1.0); }`,
  fragmentShader: `uniform sampler2D tSky; uniform vec3 top, mid, horizon; uniform float dayK, uRed, uDim; uniform vec3 uSunDir, uHalo, uLobes; varying vec3 vPos;
    void main(){ vec3 d = normalize(vPos - cameraPosition), c = texture2D(tSky, vec2(atan(d.x, -d.z) / 6.28318 + 0.5, sqrt(asin(clamp(d.y, 0.0, 1.0)) / 1.5708))).rgb; float l = dot(c, vec3(0.3, 0.5, 0.2)), s = max(dot(d, uSunDir), 0.0);
      vec3 r = mix(top * 0.6, mid, smoothstep(0.03, 0.34, l)); r = mix(r, horizon * 1.5, smoothstep(0.30, 1.15, l)); c = mix(c * uDim, r, uRed); c += uHalo * (pow(s, 900.0) * uLobes.x + pow(s, 60.0) * uLobes.y + pow(s, 9.0) * uLobes.z) * dayK; gl_FragColor = vec4(c, 1.0); }` });
scene.add(new THREE.Mesh(new THREE.SphereGeometry(600, 32, 16), skyMat));

// low golden sun from the side, cool sky filling the shadows: every shape gets a lit edge and a blue one
const hemi = new THREE.HemisphereLight(0x7f9cf0, 0x352f4c, 1.45); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffc08a, 5.6);
sun.position.set(48, 30, -16); sun.target.position.set(0, 0, -20);
sun.castShadow = true; sun.shadow.mapSize.setScalar(QUALITY === 'high' ? 2048 : 1024);
Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 140 });
sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.04; sun.shadow.radius = 3;
scene.add(sun, sun.target);

const toon = (color, extra = {}) => new THREE.MeshToonMaterial({ color, gradientMap: paintRamp, ...extra });

// gentle rolling hills: almost flat around the shooting range, bigger swells further out
function meadowH(x, z) {
  const r = Math.hypot(x, z);
  const near = THREE.MathUtils.smoothstep(r, 8, 30) * 0.25 * Math.sin(x * 0.16 + 0.5) * Math.cos(z * 0.13);
  const far = THREE.MathUtils.smoothstep(r, 45, 110) *
    (Math.sin(x * 0.045) * Math.cos(z * 0.038) * 5 + Math.sin(x * 0.017 + z * 0.011 + 1.3) * 6 + 4);
  // keep the valley floor flat between the battlefield and the lake (hills only on the sides)
  const valley = (1 - THREE.MathUtils.smoothstep(Math.abs(x), 45, 85)) * THREE.MathUtils.smoothstep(-z, 50, 70);
  const h = near + far * (1 - valley);
  // the valley lake: carve a smooth basin under the water
  const d = lakeDist(x, z);
  if (d > 1.35) return h;
  const k = 1 - THREE.MathUtils.smoothstep(d, 0.85, 1.35);
  return h * (1 - k) + (LAKE.y - 2.6 + d * d * 1.6) * k;
}
const LAKE = { x: 0, z: -92, rx: 42, rz: 30, y: -0.35 };
function lakeDist(x, z) { return Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz); }
// the first place of the scroll: an old battlefield at sundown, where the wind never stops
const MEADOW = newPlace('meadow', { name: '落霞原', sun: [0.42, 0.2, -0.88], ground: meadowH, built: true,
  air: { top: skyMat.uniforms.top.value.clone(), mid: skyMat.uniforms.mid.value.clone(), hor: HORIZON.clone(), fog: scene.fog.color.clone(), hemiSky: hemi.color.clone(), hemiGround: hemi.groundColor.clone(), hemiI: hemi.intensity, sun: sun.color.clone(), sunI: sun.intensity, waterSky: new THREE.Color(1, 1, 1) } });

// the meadow: one recipe for its colour, shared by the earth and by every blade that grows out of it
// a camera lying in the grass gets a clearing in front of it
const LOW_GLSL = 'float low(vec3 ro){ return mix(1.0, smoothstep(1.5, 7.0, distance(ro.xz, cameraPosition.xz)) * 0.85 + 0.15, smoothstep(1.5, 0.7, cameraPosition.y - ro.y)); }';
// where people walked: from the old gate behind the hero, past the spot where the hero stands, down to the lake
const TRAIL = (() => { const c = new THREE.CatmullRomCurve3([[-14, 48], [-11.5, 36], [-3, 24], [2.6, 13], [2.2, 3], [-1.6, -7], [-4.6, -17], [-1.8, -27], [5.2, -36], [7.6, -45], [3.6, -53], [1.5, -61]].map(([x, z]) => new THREE.Vector3(x, 0, z))); return c.getSpacedPoints(110).map((v) => [v.x, v.z]); })();
const trailAt = (x, z) => { let b = 1e9; for (const [u, v] of TRAIL) { const d = (x - u) ** 2 + (z - v) ** 2; if (d < b) b = d; } return Math.sqrt(b); };   // how far off the path
const TRAIL_W = 1.9;
const MEADOW_SOIL = `float bare(vec2 p){ vec4 k = texture2D(tBrush, p * 0.055), e = texture2D(tBrush, p * 0.31); float w = land(p + (e.rg - 0.5) * 0.9).g; return clamp(smoothstep(0.76, 0.86, texture2D(tPN, p * 0.016 + 0.71).g + (k.b - 0.5) * 0.35) * 0.7 + smoothstep(0.22, 0.75, w + (e.b - 0.5) * 0.45) * 0.95, 0.0, 1.0); }
  vec4 soil(vec2 p){ float a = texture2D(tPN, p * 0.009).r, b = texture2D(tPN, p * 0.041 + 0.37).r, e = texture2D(tPN, p * 0.019 + 0.63).r, d = texture2D(tBrush, p * 0.055).b - 0.5, br = bare(p);
  vec3 c = mix(vec3(0.018, 0.090, 0.078), vec3(0.055, 0.185, 0.066), smoothstep(0.34, 0.62, a + d * 0.45)); c = mix(c, vec3(0.190, 0.275, 0.052), smoothstep(0.54, 0.74, b + d * 0.55) * 0.8); c = mix(c, vec3(0.330, 0.235, 0.070), smoothstep(0.58, 0.78, e + d * 0.5) * 0.55); return vec4(mix(c, vec3(0.150, 0.108, 0.088), br * 0.85), br); }`;
// the same recipe on the processor: each blade gets its colour once, when it is planted
const sst = THREE.MathUtils.smoothstep, bareAt = (x, z) => clamp(sst(noiseAt(x * 0.016 + 0.71, z * 0.016 + 0.71, 1) + (brushAt(x * 0.055, z * 0.055, 2) - 0.5) * 0.35, 0.76, 0.86) * 0.7 + (1 - sst(trailAt(x, z), TRAIL_W * 0.38, TRAIL_W * 0.78)), 0, 1);
const turfAt = (x, z) => { const a = noiseAt(x * 0.009, z * 0.009, 0), b = noiseAt(x * 0.041 + 0.37, z * 0.041 + 0.37, 0), e = noiseAt(x * 0.019 + 0.63, z * 0.019 + 0.63, 0), d = brushAt(x * 0.055, z * 0.055, 2) - 0.5, v = 1 + (Math.random() - 0.5) * 0.4; return new THREE.Color(0.018, 0.090, 0.078).lerp(new THREE.Color(0.055, 0.185, 0.066), sst(a + d * 0.45, 0.34, 0.62)).lerp(new THREE.Color(0.190, 0.275, 0.052), sst(b + d * 0.55, 0.54, 0.74) * 0.8).lerp(new THREE.Color(0.330, 0.235, 0.070), sst(e + d * 0.5, 0.58, 0.78) * 0.55).lerp(new THREE.Color(0.150, 0.108, 0.088), bareAt(x, z) * 0.85).multiplyScalar(v); };
MEADOW.map = newLand(meadowH, MEADOW_SOIL); MEADOW.map.trail(TRAIL, TRAIL_W); showLand(MEADOW.map);
// close by the earth shows what it is made of: roots and gaps in the turf, grit and small stones on the path
const GROUND_GLSL = `vec4 so = soilAt(p.xz); float nr = smoothstep(24.0, 3.0, distance(p, cameraPosition)), br = so.a, g1 = texture2D(tPN, p.xz * 0.83).g; vec3 e1 = texture2D(tBrush, p.xz * 0.47).rgb - 0.5; c = so.rgb * 0.86;
  c *= 1.0 - nr * (1.0 - br) * 0.42 * smoothstep(0.62, 0.36, g1 + e1.b * 0.3); c *= 1.0 + nr * br * (e1.b * 0.9 + (g1 - 0.5) * 0.35); gLean += vec3(e1.r, 0.0, e1.g) * nr * 0.9;`;
const groundGeo = new THREE.PlaneGeometry(700, 700, 220, 220); groundGeo.rotateX(-Math.PI / 2);
{ const pa = groundGeo.attributes.position; for (let i = 0; i < pa.count; i++) pa.setY(i, meadowH(pa.getX(i), pa.getZ(i))); groundGeo.computeVertexNormals(); }
const ground = new THREE.Mesh(groundGeo, paint(toon(0xffffff), { scale: 0.11, relief: 0.34, vary: 0.3, flat: true, color: GROUND_GLSL }));
ground.receiveShadow = true; MEADOW.group.add(ground);

// a blade is dark at the root; a gust bends it over and shows its pale side, and it glows when the sun is behind it
const BLADE_GLSL = 'float hb = vBl.x; c *= 0.55 + 0.75 * hb; c = mix(c, c * vec3(1.55, 1.45, 0.95) + vec3(0.03, 0.03, 0.0), vBl.y * smoothstep(0.25, 1.0, hb) * 0.8); vec3 vd = normalize(p - cameraPosition); float bk = pow(max(dot(normalize(vec3(vd.x, 0.0, vd.z)), normalize(vec3(uSunDir.x, 0.0, uSunDir.z))), 0.0), 5.0); gGlow = vec3(0.60, 0.34, 0.08) * bk * hb * hb * (0.16 + 0.3 * vBl.y) * exp(-length(p - cameraPosition) * 0.02);';
// grass: long soft blades the colour of the earth they stand in. Gusts cross the meadow as bands of light, and the tips burn when the sun is behind them
const windUniform = { value: 0 }, grassParts = [];
const wetOrFar = (x, z) => lakeDist(x, z) < 1.1 || (z < -50 && Math.abs(x) < 48);
{
  const geo = new THREE.BufferGeometry(), P = [], Y = [0, 0.38, 0.72], X = [1, 0.84, 0.5], ix = []; for (let k = 0; k < 3; k++) for (const s of [-1, 1]) P.push(s * X[k] * 0.019, Y[k], Y[k] * Y[k] * 0.32); P.push(0, 1, 0.34); for (let k = 0; k < 2; k++) { const a = k * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } ix.push(4, 5, 6);
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); geo.setIndex(ix);
  const mat = toon(0xffffff, { side: THREE.DoubleSide }); mat.onBeforeCompile = (sh) => {
    sh.vertexShader = `uniform float uPT; uniform sampler2D tPN; varying vec2 vBl;\n${LOW_GLSL}\n` + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec3 ro = instanceMatrix[3].xyz; float g = textureLod(tPN, ro.xz * 0.014 + vec2(uPT * 0.045, -uPT * 0.014), 0.0).r, f = sin(uPT * 3.1 + ro.x * 1.7 + ro.z * 2.3) * 0.05; g = smoothstep(0.36, 0.74, g); vec3 wo = vec3(-1.0, 0.0, 0.3) * (0.05 + g * 0.42 + f) * position.y * position.y * length(instanceMatrix[1].xyz); wo.y = -g * 0.16 * position.y * length(instanceMatrix[1].xyz);
        transformed.y *= low(ro); transformed += (transpose(mat3(instanceMatrix)) * wo) / vec3(dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz), dot(instanceMatrix[1].xyz, instanceMatrix[1].xyz), dot(instanceMatrix[2].xyz, instanceMatrix[2].xyz)); vBl = vec2(position.y, g); }`);
    bowPatch(sh); plainShade(sh); };
  paint(mat, { relief: 0, plain: true, flat: true, up: true, pars: 'varying vec2 vBl;',
    color: BLADE_GLSL });
  const N = Math.round(34000 * QF), sets = [[], []], tints = [[], []], tint = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3();
  for (let i = 0, t = 0; i < N && t < N * 3; t++) { const r = 1.2 + Math.pow(Math.random(), 0.72) * 56, a = Math.random() * 6.2832, x = Math.cos(a) * r, z = Math.sin(a) * r; if (wetOrFar(x, z)) continue; const lush = vnoise(x * 0.16 + 40, z * 0.16 + 40), far = r / 56; if (Math.random() > 0.35 + lush || Math.random() < bareAt(x, z) * 1.15) continue; i++; tint.push(turfAt(x, z));
    const H = (0.20 + 0.60 * lush * lush + rand(0, 0.18)) * (Math.abs(x) < 7 && z < 0 && z > -30 ? 0.8 : 1) * (1 + far * 0.35), W = (1 + far * 2.6) * rand(0.8, 1.25); p.set(x, meadowH(x, z) - 0.02, z); e.set(rand(-0.3, 0.3), rand(0, 6.28), rand(-0.3, 0.3)); tints[z > 8 ? 1 : 0].push(tint.pop()); sets[z > 8 ? 1 : 0].push(m.compose(p, q.setFromEuler(e), s.set(W, H, H)).clone()); }
  sets.forEach((L, n) => { const im = new THREE.InstancedMesh(geo, mat, L.length); L.forEach((o, i) => { im.setMatrixAt(i, o); im.setColorAt(i, tints[n][i]); }); im.receiveShadow = true; im.computeBoundingSphere(); MEADOW.group.add(im); grassParts.push(im); });
}
// red spider lilies: they bloom without leaves, and grow in crowds
{
  const P = [], K = [], ix = [], strip = (pts, w, col) => { const o = P.length / 3; pts.forEach((v, i) => { const u = i / (pts.length - 1), ww = w * (i === pts.length - 1 ? 0.15 : 0.6 + 0.8 * Math.sin(u * 3.0)), a = v[3]; for (const s of [-1, 1]) { P.push(v[0] - Math.sin(a) * ww * s, v[1], v[2] + Math.cos(a) * ww * s); K.push(...col(u)); } }); for (let i = 0; i < pts.length - 1; i++) { const a = o + i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } };
  for (const a of [0, 1.57]) strip([[0, 0, 0, a], [0.012, 0.5, 0, a], [0, 1, 0, a]], 0.013, () => [0.04, 0.11, 0.05]);
  for (let k = 0; k < 9; k++) { const a = k / 9 * 6.2832, c = Math.cos(a), s = Math.sin(a), at = (r, y) => [c * r, 1 + y, s * r, a]; strip([at(0.01, 0), at(0.10, 0.07), at(0.19, 0.05), at(0.215, -0.045), at(0.17, -0.09)], 0.020, (u) => [0.52 + 0.26 * u, 0.012 + 0.05 * u, 0.035]); const b = a + 0.35, c2 = Math.cos(b), s2 = Math.sin(b), bt = (r, y) => [c2 * r, 1 + y, s2 * r, b]; strip([bt(0.01, 0), bt(0.16, 0.04), bt(0.28, 0.17), bt(0.30, 0.25)], 0.0045, (u) => [0.75, 0.10 + 0.2 * u, 0.06]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(ix);
  const mat = toon(0xffffff, { side: THREE.DoubleSide, vertexColors: true }); mat.onBeforeCompile = (sh) => { sh.vertexShader = `uniform float uPT; uniform sampler2D tPN;\n${LOW_GLSL}\n` + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n { vec3 ro = instanceMatrix[3].xyz; transformed *= low(ro); float g = textureLod(tPN, ro.xz * 0.014 + vec2(uPT * 0.045, -uPT * 0.014), 0.0).r; transformed.x += (sin(uPT * 1.9 + ro.x * 2.0 + ro.z) * 0.05 - smoothstep(0.36, 0.74, g) * 0.14) * position.y * position.y; }`); bowPatch(sh); plainShade(sh); };
  paint(mat, { relief: 0, plain: true, flat: true, up: true, sharp: '0.5', color: 'gGlow = c * vec3(0.12, 0.03, 0.04);' });
  const L = [], add = (cx, cz, n, sp) => { for (let i = 0; i < n; i++) { const a = rand(0, 6.28), r = Math.sqrt(Math.random()) * sp, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; if (!wetOrFar(x, z) && Math.hypot(x, z) > 2.6) L.push([x, z]); } };
  for (let i = 0; i < 34 * QF; i++) { const a = rand(0, 6.28), r = rand(9, 48), x = Math.sin(a) * r, z = -Math.cos(a) * r; if (Math.abs(x) < 6 && z < 0) continue; add(x, z, Math.round(rand(6, 20)), rand(1, 2.6)); } add(-4.6, -7.5, 16, 1.6); add(5.4, -10, 18, 1.8); add(-7, -16, 14, 2); add(8.5, -5, 12, 1.4);
  const im = new THREE.InstancedMesh(g, mat, L.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); L.forEach(([x, z], i) => { const s = rand(0.48, 0.86); im.setMatrixAt(i, m.compose(new THREE.Vector3(x, meadowH(x, z) - 0.03, z), q.setFromEuler(e.set(rand(-0.14, 0.14), rand(0, 6.28), rand(-0.14, 0.14))), new THREE.Vector3(s, s * rand(0.85, 1.1), s))); }); im.computeBoundingSphere(); im.receiveShadow = true; MEADOW.group.add(im);
}
// loose petals riding the same wind
const petals = (() => {
  const N = Math.round(150 * QF), g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 0, -0.5, 0.25, 0, 0.5, 0.25, 1, 0, 0], 3)); g.setIndex([0, 1, 2, 1, 3, 2]); g.instanceCount = N; g.setAttribute('aR', new THREE.InstancedBufferAttribute(new Float32Array(N * 4).map(() => Math.random()), 4));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uT: windUniform, uC: { value: new THREE.Vector3() }, uK: { value: new THREE.Vector3(1, 1, 1) } }, vertexShader: `attribute vec4 aR; uniform float uT; uniform vec3 uC; varying float vS;
      mat2 r2(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
      void main(){ vec3 B = vec3(44.0, 13.0, 44.0), o = aR.xyz * B + vec3(-1.7 - aR.w, -0.35 - aR.x * 0.35, 0.5) * uT + vec3(0.0, sin(uT * 0.9 + aR.w * 40.0) * 0.5, sin(uT * 0.7 + aR.x * 30.0) * 0.9); o = mod(o - uC, B) - B * 0.5; vec3 p = position * (0.035 + 0.035 * aR.w); p.xy *= r2(uT * (1.0 + aR.x * 2.0) + aR.y * 6.0); p.yz *= r2(uT * (1.4 + aR.z * 2.0)); vS = 0.6 + 0.4 * sin(uT * 3.0 + aR.w * 20.0); p += o + uC; p.y = max(p.y, 0.1); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `uniform vec3 uK; varying float vS; void main(){ gl_FragColor = vec4(vec3(0.85, 0.05, 0.08) * vS * uK, 1.0); }` })); m.frustumCulled = false; MEADOW.group.add(m); return m; })();
// dust and pollen hanging in the air: hardly there until they drift between the eye and the sun
const motes = (() => {
  const N = Math.round(260 * QF), g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 2, 1, 3, 2]); g.instanceCount = N; g.setAttribute('aR', new THREE.InstancedBufferAttribute(new Float32Array(N * 4).map(() => Math.random()), 4));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: windUniform, uC: petals.material.uniforms.uC, uK: petals.material.uniforms.uK, uSunDir: sunU }, vertexShader: `attribute vec4 aR; uniform float uT; uniform vec3 uC, uSunDir; varying vec2 vP; varying float vA;
      void main(){ vec3 B = vec3(26.0, 7.0, 26.0), o = aR.xyz * B + vec3(-0.35 - aR.w * 0.3, 0.05 - aR.x * 0.12, 0.12) * uT + vec3(sin(uT * 0.31 + aR.y * 30.0), sin(uT * 0.43 + aR.w * 40.0) * 0.6, cos(uT * 0.27 + aR.x * 30.0)) * 0.6; vec3 c = uC + vec3(0.0, 0.8, 0.0); o = mod(o - c, B) - B * 0.5; vec4 v = viewMatrix * vec4(o + c, 1.0);
        float D = length(o), s = max(dot(normalize(o), uSunDir), 0.0); vP = position.xy; vA = (0.10 + 1.0 * s * s * s) * (0.5 + 0.5 * sin(uT * (0.7 + aR.z) + aR.w * 50.0)) * smoothstep(0.8, 2.2, D) * smoothstep(13.0, 8.0, D); v.xy += position.xy * (0.010 + 0.016 * aR.w * aR.w); gl_Position = projectionMatrix * v; }`,
    fragmentShader: `uniform vec3 uK; varying vec2 vP; varying float vA; void main(){ float r = length(vP), a = smoothstep(1.0, 0.0, r); gl_FragColor = vec4(vec3(1.0, 0.72, 0.38) * a * a * vA * 1.5 * uK, 0.0); }` })); m.frustumCulled = false; m.renderOrder = 4; MEADOW.group.add(m); return m; })();
freeChance();
