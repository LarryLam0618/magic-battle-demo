/* ======================= ✨ Anime VFX kit: solid cel shapes with a white-hot core and an inked edge ======================= */
// Everything here blends "premultiplied": it glows like additive light but also covers what is behind it,
// so spells keep their colour against a bright background instead of washing out to white.
const PREMUL = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide };
const hdr = (hex, k) => new THREE.Color(hex).multiplyScalar(k);
const PAL = {
  water: { core: hdr(0xf4feff, 1.9), hot: hdr(0xa6e4f4, 1.1), body: hdr(0x2f86c4, 0.95), edge: hdr(0x0c2c62, 0.8), smoke: hdr(0xbfe6ff, 0.8) },
  fire: { core: hdr(0xfff0c8, 3.4), hot: hdr(0xffa838, 2.0), body: hdr(0xf2450c, 1.6), edge: hdr(0x5c0a10, 0.8), smoke: hdr(0x2a1420, 0.6) },
  earth: { core: hdr(0xfff0c4, 2.2), hot: hdr(0xffb03c, 1.45), body: hdr(0xc76a24, 1.0), edge: hdr(0x3e1c20, 0.7), smoke: hdr(0x9a7050, 0.7) },
  wind: { core: hdr(0xf8fffa, 1.9), hot: hdr(0xd2efe2, 1.15), body: hdr(0x7fb8a8, 0.85), edge: hdr(0x274c56, 0.7), smoke: hdr(0xc8ffe6, 0.7) },
  thunder: { core: hdr(0xffffff, 3.6), hot: hdr(0xd8c0ff, 2.2), body: hdr(0x7a48ff, 2.1), edge: hdr(0x24107a, 1.0), smoke: hdr(0x4a3a78, 0.7) },
  frost: { core: hdr(0xffffff, 3.0), hot: hdr(0xc8f4ff, 1.8), body: hdr(0x58c0ff, 1.4), edge: hdr(0x1a4aa8, 0.9), smoke: hdr(0xe0f6ff, 0.8) },
};
const CEL_GLSL = `
  uniform vec3 cCore, cHot, cBody, cEdge;
  float aa(float e, float x){ float w = max(fwidth(x), 1e-4) * 0.8; return smoothstep(e - w, e + w, x); }
  // heat 0..1.2 -> inked edge, body, hot, white core, with hard steps between them
  vec3 bands(float h){ vec3 c = mix(cEdge, cBody, aa(0.34, h)); c = mix(c, cHot, aa(0.62, h)); return mix(c, cCore, aa(0.9, h)); }`;
const palU = (p) => ({ cCore: { value: p.core }, cHot: { value: p.hot }, cBody: { value: p.body }, cEdge: { value: p.edge } });

/* ---- comet: the body of every flying spell. Unit head radius, tail stretched by uLen, flies toward +Z ---- */
const cometGeo = (() => {
  const RINGS = 34, SEG = 20, pos = [], nor = [], uv = [], idx = [], H = 0.14;
  for (let i = 0; i <= RINGS; i++) {
    const v = i / RINGS, r = v < H ? Math.sqrt(Math.max(0, 1 - ((H - v) / H) ** 2)) : Math.pow(1 - (v - H) / (1 - H), 0.72), z = v < H ? 1 - v / H : 0;
    for (let j = 0; j <= SEG; j++) { const a = j / SEG * Math.PI * 2; pos.push(Math.cos(a) * r, Math.sin(a) * r, z); nor.push(Math.cos(a) * (v < H ? r : 1), Math.sin(a) * (v < H ? r : 1), z); uv.push(j / SEG, v); }
  }
  for (let i = 0; i < RINGS; i++) for (let j = 0; j < SEG; j++) { const a = i * (SEG + 1) + j, b = a + SEG + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
})();
const cometVS = `
  uniform float uTime, uLen, uWob; uniform sampler2D tN; varying vec2 vUv; varying vec3 vN, vV;
  void main(){ vec3 p = position; float v = uv.y, tail = smoothstep(0.1, 1.0, v);
    float n = texture2D(tN, vec2(uv.x * 2.0, v * 1.1 - uTime * 2.0)).r - 0.5;
    p.xy *= 1.0 + n * uWob * (0.3 + tail * 1.8);
    p.xy += vec2(sin(v * 8.0 - uTime * 15.0), cos(v * 7.0 - uTime * 13.0)) * tail * uWob * 0.3;
    if (v >= 0.14) p.z = -(v - 0.14) / 0.86 * uLen;
    vUv = uv; vN = normalMatrix * normal; vec4 mv = modelViewMatrix * vec4(p, 1.0); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`;
const cometFS = `
  uniform float uTime, uRough, uStripe, uA, uHeat; uniform sampler2D tN; varying vec2 vUv; varying vec3 vN, vV; ${CEL_GLSL}
  void main(){ float v = vUv.y;
    float n = texture2D(tN, vec2(vUv.x * 2.0 + v * 0.6, v * 0.9 - uTime * 2.4)).r, n2 = texture2D(tN, vec2(vUv.x * 4.0, v * 1.7 - uTime * 3.6)).g;
    float face = abs(dot(normalize(vN), normalize(vV)));
    float str = sin(vUv.x * 18.85 + v * 22.0 - uTime * 26.0);
    float h = (1.0 - v) * 0.72 + face * 0.42 + (n - 0.5) * uRough + (n2 - 0.5) * uRough * 0.6 + str * uStripe - 0.08 + uHeat;
    float a = aa(0.2, h) * uA; if (a < 0.01) discard;
    gl_FragColor = vec4(bands(h) * a, a); }`;
function makeComet(pal, { len = 7, wob = 0.5, rough = 0.7, stripe = 0, heat = 0 } = {}) {
  const mat = new THREE.ShaderMaterial({ ...PREMUL, vertexShader: cometVS, fragmentShader: cometFS,
    uniforms: { uTime: { value: rand(0, 9) }, uLen: { value: len }, uWob: { value: wob }, uRough: { value: rough }, uStripe: { value: stripe }, uHeat: { value: heat }, uA: { value: 1 }, tN: { value: noiseTex }, ...palU(pal) } });
  const m = new THREE.Mesh(cometGeo, mat); m.renderOrder = 6; m.frustumCulled = false;
  const group = new THREE.Group(); group.add(m);
  return { group, mat, mesh: m, update(dt) { mat.uniforms.uTime.value += dt; }, dispose() { mat.dispose(); } };
}

/* ---- wind blade: a wide crescent, bulging toward +Y (the direction of flight) ---- */
const quadGeo = new THREE.PlaneGeometry(2, 2);
const bladeFS = `
  uniform float uTime, uA; uniform sampler2D tN; varying vec2 vUv; ${CEL_GLSL}
  void main(){ vec2 p = (vUv - 0.5) * 2.0; float r = length(p), ang = atan(p.x, p.y);
    float outer = 1.0 - r, inner = length(p - vec2(0.0, -0.62)) - 1.12;                       // crescent = big circle minus an offset one
    float m = min(outer, inner + 0.34 * smoothstep(0.0, 1.2, p.y + 0.4));
    float n = texture2D(tN, vec2(ang * 0.5, r * 0.9 + uTime * 1.8)).r;
    float h = smoothstep(0.34, 0.0, outer) * 1.1 + (n - 0.55) * 0.9 * smoothstep(0.0, 0.3, outer) + 0.18;
    float a = aa(0.0, outer) * aa(0.02, inner + 0.3 * n) * aa(0.12, h) * smoothstep(1.75, 1.2, abs(ang)) * uA; if (a < 0.01) discard;
    gl_FragColor = vec4(bands(h) * a, a); }`;
const flatVS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
function makeBlade(pal, tilts = [0]) {
  const mat = new THREE.ShaderMaterial({ ...PREMUL, vertexShader: flatVS, fragmentShader: bladeFS, uniforms: { uTime: { value: rand(0, 9) }, uA: { value: 1 }, tN: { value: noiseTex }, ...palU(pal) } });
  const group = new THREE.Group();
  for (const t of tilts) { const h = new THREE.Group(); h.rotation.y = t; const m = new THREE.Mesh(quadGeo, mat); m.renderOrder = 6; m.position.y = -0.8; h.add(m); group.add(h); }
  return { group, mat, update(dt) { mat.uniforms.uTime.value += dt; }, dispose() { mat.dispose(); } };
}

/* ---- magic circles ---- */
// three hand-drawn layers per circle that turn against each other; each element has its own inner figure
const SIGIL_PX = QUALITY === 'high' ? 1024 : 512;
function sigilLayer(draw) {
  const c = document.createElement('canvas'); c.width = c.height = SIGIL_PX; const g = c.getContext('2d'), k = SIGIL_PX / 1024;
  g.scale(k, k); g.translate(512, 512); g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = 'round'; g.lineJoin = 'round';
  const ring = (r, w) => { g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, 6.2832); g.stroke(); };
  const poly = (n, r, w, skip = 1, off = -Math.PI / 2) => { g.lineWidth = w; for (let s = 0; s < (n % skip ? 1 : skip); s++) { g.beginPath(); for (let i = 0; i <= n; i++) { const a = off + (i * skip + s) / n * 6.2832; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } g.stroke(); } };
  draw(g, ring, poly);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}
function runes(g, r, n, size, seed) {   // invented glyphs, not a real script
  let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) {
    g.save(); g.rotate(i / n * 6.2832); g.translate(0, -r); g.lineWidth = size * 0.13; g.beginPath();
    const P = [[-1, -1], [0, -1], [1, -1], [-1, 0], [0, 0], [1, 0], [-1, 1], [0, 1], [1, 1]].map(([x, y]) => [x * size * 0.36, y * size * 0.5]);
    let a = P[Math.floor(rnd() * 3)]; const steps = 3 + Math.floor(rnd() * 3);
    for (let j = 0; j < steps; j++) { const b = P[Math.floor(rnd() * 9)]; g.moveTo(...a); if (rnd() < 0.3) g.quadraticCurveTo(size * 0.4, 0, ...b); else g.lineTo(...b); a = b; }
    g.stroke(); if (rnd() < 0.4) { g.beginPath(); g.arc(size * 0.3, -size * 0.6, size * 0.09, 0, 6.3); g.fill(); }
    g.restore();
  }
}
const SIGIL_OUTER = sigilLayer((g, ring) => { ring(500, 9); ring(484, 3); ring(408, 5); runes(g, 446, 40, 44, 77); for (let i = 0; i < 120; i++) { g.save(); g.rotate(i / 120 * 6.2832); g.lineWidth = i % 10 ? 2.5 : 7; g.beginPath(); g.moveTo(0, -408); g.lineTo(0, i % 10 ? -396 : -380); g.stroke(); g.restore(); } });
const SIGIL_MID = [
  sigilLayer((g, ring, poly) => { ring(372, 4); ring(300, 3); runes(g, 336, 24, 40, 11); for (let i = 0; i < 6; i++) { g.save(); g.rotate(i / 6 * 6.2832); g.lineWidth = 6; g.beginPath(); g.arc(0, -186, 114, 0, 6.2832); g.stroke(); g.restore(); } }),
  sigilLayer((g, ring, poly) => { ring(372, 4); runes(g, 338, 20, 42, 23); poly(8, 372, 6, 3); ring(214, 4); for (let i = 0; i < 8; i++) { g.save(); g.rotate((i + 0.5) / 8 * 6.2832); g.beginPath(); g.moveTo(-15, -300); g.lineTo(0, -362); g.lineTo(15, -300); g.closePath(); g.fill(); g.restore(); } }),
  sigilLayer((g, ring, poly) => { ring(372, 4); poly(4, 372, 7); poly(4, 372, 7, 1, -Math.PI / 4); runes(g, 318, 16, 40, 31); poly(4, 262, 4, 1, -Math.PI / 4); for (let i = 0; i < 4; i++) { const a = i / 4 * 6.2832; g.fillRect(Math.cos(a) * 330 - 13, Math.sin(a) * 330 - 13, 26, 26); } }),
  sigilLayer((g, ring) => { ring(372, 4); runes(g, 340, 22, 38, 47); for (let i = 0; i < 9; i++) { g.save(); g.rotate(i / 9 * 6.2832); g.lineWidth = 6; g.beginPath(); for (let k = 0; k <= 30; k++) { const t = k / 30, a = t * 2.1, r = 60 + t * 250; g[k ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } g.stroke(); g.restore(); } }),
];
const SIGIL_IN = [
  sigilLayer((g, ring, poly) => { ring(190, 7); poly(6, 190, 5, 2); ring(70, 5); g.lineWidth = 6; for (let i = 0; i < 3; i++) { g.save(); g.rotate(i / 3 * 6.2832); g.beginPath(); g.arc(0, -36, 34, 0, 6.2832); g.stroke(); g.restore(); } }),
  sigilLayer((g, ring, poly) => { ring(190, 7); poly(5, 190, 6, 2); ring(74, 5); poly(3, 74, 6); }),
  sigilLayer((g, ring, poly) => { ring(190, 7); poly(6, 190, 6); poly(3, 190, 5); poly(4, 80, 7, 1, 0); g.fillRect(-20, -20, 40, 40); }),
  sigilLayer((g, ring) => { ring(190, 7); g.lineWidth = 8; for (let i = 0; i < 3; i++) { g.save(); g.rotate(i / 3 * 6.2832); g.beginPath(); for (let k = 0; k <= 40; k++) { const t = k / 40, a = t * 5, r = 8 + t * 172; g[k ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } g.stroke(); g.restore(); } }),
];
const sigilFS = `
  uniform sampler2D tMap; uniform float uK, uA, uTime; uniform vec3 cLine, cCore; varying vec2 vUv;
  void main(){ vec2 p = vUv - 0.5; float r = length(p) * 2.0; if (r > 1.0) discard;
    float a0 = fract(atan(p.y, p.x) / 6.28318 + 0.25), front = uK * 1.12;                    // the lines are drawn on around the circle
    float show = step(a0, front), head = show * smoothstep(0.13, 0.0, front - a0) * step(uK, 0.999);
    float t = texture2D(tMap, vUv).a;
    float glow = texture2D(tMap, vUv, 3.5).a * 0.5;                                          // blurred mip = soft halo around each line
    float pulse = 0.85 + 0.15 * sin(uTime * 9.0 - r * 9.0);
    vec3 col = cLine * (t * 1.5 + glow * 0.9) * pulse + cCore * (t * t * 0.35 + head * (t + glow) * 1.5);
    float a = clamp(t * 0.85 + glow * 0.3, 0.0, 1.0);
    gl_FragColor = vec4(col * show * uA, a * show * uA); }`;
class Sigil {
  constructor(el, R, parent = scene) {
    this.group = new THREE.Group(); this.R = R; this.t = rand(0, 9); this.k = 0; this.a = 1; this.layers = [];
    for (let i = 0; i < 3; i++) {
      const mat = new THREE.ShaderMaterial({ ...PREMUL, vertexShader: flatVS, fragmentShader: sigilFS, uniforms: { tMap: { value: SIGIL_OUTER }, uK: { value: 0 }, uA: { value: 1 }, uTime: { value: 0 }, cLine: { value: new THREE.Color() }, cCore: { value: new THREE.Color() } } });
      const m = new THREE.Mesh(quadGeo, mat); m.renderOrder = 5; m.position.z = i * 0.04; this.group.add(m); this.layers.push(m);
    }
    this.setElem(el); this.group.scale.setScalar(R); parent.add(this.group);
  }
  setElem(i, pal = PAL[ELEM_IDS[i]]) {
    if (this.pal === pal) return; this.pal = pal; const maps = [SIGIL_OUTER, SIGIL_MID[i], SIGIL_IN[i]];
    this.layers.forEach((m, j) => { const u = m.material.uniforms; u.tMap.value = maps[j]; u.cLine.value.copy(pal.body).lerp(pal.hot, 0.45); u.cCore.value.copy(pal.core); });
  }
  update(dt, k, a = 1, spin = 1) {
    this.t += dt;
    this.layers.forEach((m, j) => { const u = m.material.uniforms; m.rotation.z += dt * spin * [0.5, -0.9, 1.5][j]; u.uK.value = clamp(k * 1.35 - j * 0.16, 0, 1); u.uA.value = a; u.uTime.value = this.t; });
    this.group.visible = a > 0.01 && k > 0.01;
  }
  dispose() { this.group.removeFromParent(); this.layers.forEach((m) => m.material.dispose()); }
}
const ELEM_IDS = ['water', 'fire', 'earth', 'wind'];
const sigils = [];
const easeBack = (k) => { const c = 1.9; k = clamp(k, 0, 1) - 1; return 1 + (c + 1) * k * k * k + c * k * k; };
// a circle that snaps open, holds, then bursts outward and fades
function spawnSigil(pos, normal, R, elIdx, hold = 0.35, opt = {}) {
  const s = new Sigil(elIdx, R); if (opt.pal) s.setElem(elIdx, opt.pal);
  s.group.position.copy(pos); s.group.quaternion.setFromUnitVectors(AXIS_Z, normal);
  sigils.push({ s, R, t: -(opt.delay || 0), open: opt.open || 0.16, hold, out: opt.out || 0.22, spin: opt.spin || 3, follow: opt.follow }); return s;
}

/* ---- 3D value noise shared by several shaders ---- */
const N3 = `
  float h3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float vn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }`;

/* ---- a small burst of toon smoke in an element's colours ---- */
const kindOf = (pal) => Object.keys(PAL).find((k) => PAL[k] === pal) || 'earth';
function celBurst(pos, R, pal, dur = 0.55, n = 3) {
  const name = kindOf(pal), hot = name === 'fire' ? 1.1 : name === 'thunder' ? 0.95 : 0, m = Math.round((4 + n + R * 1.6) * PQ), drag = 8;
  for (let i = 0; i < m; i++) { const d = tmpV.randomDirection(), e = R * rand(0.3, 0.75) * drag; puff(pos.x, pos.y, pos.z, d.x * e, d.y * e, d.z * e, { life: dur * rand(1.1, 1.9), s0: R * 0.16, s1: R * rand(0.3, 0.5), grow: 12, drag, rise: 0.8, heat: hot, cool: dur * 0.45, kind: SMOKE[name], tear: 0.35 }); }
}

/* ---- hit flash: a sharp star that exists for three or four frames ---- */
const starTex = (() => {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); g.translate(128, 128); g.fillStyle = '#fff';
  const spike = (a, len, w) => { g.save(); g.rotate(a); g.beginPath(); g.moveTo(-w, 0); g.lineTo(0, -len); g.lineTo(w, 0); g.lineTo(0, len); g.closePath(); g.fill(); g.restore(); };
  spike(Math.PI / 2, 127, 2.6); spike(0, 70, 1.8); spike(0.6, 40, 1.4); spike(-0.9, 34, 1.4);
  const r = g.createRadialGradient(0, 0, 0, 0, 0, 100); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.16, 'rgba(255,255,255,.75)'); r.addColorStop(0.4, 'rgba(255,255,255,.2)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(-128, -128, 256, 256);
  return new THREE.CanvasTexture(c);
})();
const stars = [];
function starFlash(pos, size, pal, dur = 0.16) {
  for (const [k, col] of [[1.5, pal.body], [1, pal.core]]) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex, color: col, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, rotation: rand(-0.06, 0.06), fog: false }));
    s.position.copy(pos); s.renderOrder = 9; s.scale.setScalar(0.01); scene.add(s); stars.push({ s, t: 0, dur: dur * (k > 1 ? 1.3 : 1), size: size * k });
  }
}

/* ---- scorched, glowing cracks left on the ground ---- */
const crackTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.translate(256, 256); g.strokeStyle = '#fff'; g.lineCap = 'round';
  const branch = (x, y, a, len, w) => { if (w < 1 || len < 12) return; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); let k = 0; const n = 4; for (; k < n; k++) { a += rand(-0.45, 0.45); x += Math.cos(a) * len / n; y += Math.sin(a) * len / n; g.lineTo(x, y); if (Math.random() < 0.45) { const px = x, py = y, pa = a + rand(0.5, 1) * (Math.random() < 0.5 ? -1 : 1); pending.push([px, py, pa, len * 0.5, w * 0.55]); } } g.stroke(); };
  const pending = []; for (let i = 0; i < 11; i++) branch(0, 0, i / 11 * 6.28 + rand(-0.2, 0.2), rand(150, 235), rand(7, 12));
  while (pending.length) branch(...pending.pop());
  const r = g.createRadialGradient(0, 0, 0, 0, 0, 90); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(-256, -256, 512, 512);
  return new THREE.CanvasTexture(c);
})();
const decals = [];
function spawnCracks(x, z, R, pal, life = 4) {
  if (wetAt(x, z)) { spawnRipple(x, z, R * 1.3); return; }
  const mat = new THREE.ShaderMaterial({ ...PREMUL, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, vertexShader: flatVS,
    uniforms: { tMap: { value: crackTex }, uK: { value: 0 }, cHot: { value: pal.hot }, cBody: { value: pal.body } },
    fragmentShader: `uniform sampler2D tMap; uniform float uK; uniform vec3 cHot, cBody; varying vec2 vUv;
      void main(){ float r = length(vUv - 0.5) * 2.0, t = texture2D(tMap, vUv).a, g = texture2D(tMap, vUv, 4.0).a; float heat = clamp(1.0 - uK * 1.5, 0.0, 1.0), fade = smoothstep(1.0, 0.7, uK) * smoothstep(1.0, 0.8, r);
        float scorch = smoothstep(1.0, 0.1, r) * 0.55 * fade; vec3 col = (cBody * g * 0.9 + cHot * t * 1.2) * heat * fade; gl_FragColor = vec4(col + vec3(0.02, 0.012, 0.03) * scorch, max(scorch, t * fade * 0.9)); }` });
  const m = new THREE.Mesh(quadGeo, mat); m.rotation.set(-Math.PI / 2, 0, rand(0, 6.28)); m.position.set(x, groundH(x, z) + 0.05, z); m.scale.setScalar(R); m.renderOrder = 1; scene.add(m);
  decals.push({ m, t: 0, life }); if (decals.length > 16) { const d = decals.shift(); scene.remove(d.m); d.m.material.dispose(); }
}

/* ---- vertical shaft of light ---- */
const shafts = [];
const shaftGeo = (() => { const g = new THREE.CylinderGeometry(1, 1, 1, 28, 1, true); g.translate(0, 0.5, 0); return g; })();
function spawnShaft(pos, R, H, pal, dur = 0.5) {
  const mat = new THREE.ShaderMaterial({ ...PREMUL, uniforms: { uTime: { value: rand(0, 5) }, uK: { value: 0 }, tN: { value: noiseTex }, ...palU(pal) }, vertexShader: flatVS,
    fragmentShader: `uniform float uTime, uK; uniform sampler2D tN; varying vec2 vUv; ${CEL_GLSL}
      void main(){ float n = texture2D(tN, vec2(vUv.x * 3.0, vUv.y * 0.6 - uTime * 2.2)).r; float h = (1.0 - vUv.y) * 0.75 + (n - 0.45) * 1.1 - uK * 0.9 + 0.2; float a = aa(0.25, h) * smoothstep(1.0, 0.7, vUv.y) * 0.8; gl_FragColor = vec4(bands(h) * a, a); }` });
  const m = new THREE.Mesh(shaftGeo, mat); m.position.copy(pos); m.renderOrder = 6; scene.add(m); shafts.push({ m, t: 0, dur, R, H });
}

/* ---- hits: one call that stacks every ingredient of an anime impact ---- */
let lastImpact = -1e9, calmFlash = false;
try { const v = localStorage.getItem('mb_calm'); calmFlash = v === null ? matchMedia('(prefers-reduced-motion: reduce)').matches : v === '1'; } catch (e) {}
$('calmChk').checked = calmFlash; $('calmChk').onchange = (e) => { calmFlash = e.target.checked; try { localStorage.setItem('mb_calm', calmFlash ? '1' : '0'); } catch (err) {} };
const FX = { gust: new THREE.Vector3(), rad: 0, lines: 0, center: new THREE.Vector3(), roll: 0, kick: new THREE.Vector3() };
// a two-frame ink drawing at the moment of contact (rate-limited so the screen never strobes)
function impactFrame(pos, dur, color) {
  if (ghost) return;
  const now = performance.now(); FX.center.copy(pos);
  if (calmFlash || now - lastImpact < 700) return;
  lastImpact = now; impactTimer = Math.max(impactTimer, dur); post.uniforms.uImpCol.value.set(color.r, color.g, color.b).clampScalar(0, 1);
}
function punch(dir, amount, zoom = 0) { if (ghost) return; FX.kick.addScaledVector(dir, amount); FX.roll += rand(-1, 1) * amount * 0.12; FX.rad = Math.max(FX.rad, zoom); }
function updateVfx(dt, rawDt) {
  for (let i = sigils.length - 1; i >= 0; i--) {
    const o = sigils[i]; o.t += rawDt; if (o.t < 0) { o.s.group.visible = false; continue; }
    const end = o.open + o.hold, out = Math.max(0, (o.t - end) / o.out);
    if (out >= 1) { o.s.dispose(); sigils.splice(i, 1); continue; }
    if (o.follow) o.follow(o.s.group);
    o.s.group.scale.setScalar(o.R * easeBack(o.t / o.open) * (1 + out * 0.35)); o.s.update(rawDt, Math.min(1, o.t / o.open * 1.2), 1 - out, o.spin);
  }
  for (let i = stars.length - 1; i >= 0; i--) {
    const s = stars[i]; s.t += rawDt; const k = s.t / s.dur; if (k >= 1) { scene.remove(s.s); s.s.material.dispose(); stars.splice(i, 1); continue; }
    s.s.scale.setScalar(s.size * (0.6 + 0.4 * Math.sin(k * 3.14159))); s.s.material.opacity = 1 - k * k; }
  for (let i = decals.length - 1; i >= 0; i--) { const d = decals[i]; d.t += dt; d.m.material.uniforms.uK.value = d.t / d.life; if (d.t > d.life) { scene.remove(d.m); d.m.material.dispose(); decals.splice(i, 1); } }
  for (let i = shafts.length - 1; i >= 0; i--) {
    const s = shafts[i]; s.t += dt; const k = s.t / s.dur; if (k >= 1) { scene.remove(s.m); s.m.material.dispose(); shafts.splice(i, 1); continue; }
    const w = s.R * easeOut(Math.min(1, k * 5)) * (1 - k * 0.45); s.m.scale.set(w, s.H * easeOut(Math.min(1, k * 4)), w); s.m.material.uniforms.uK.value = k; s.m.material.uniforms.uTime.value += dt; }
  FX.rad *= Math.exp(-rawDt * 7); FX.lines *= Math.exp(-rawDt * 4); FX.roll *= Math.exp(-rawDt * 9); FX.kick.multiplyScalar(Math.exp(-rawDt * 10)); FX.gust.multiplyScalar(Math.exp(-rawDt * 2.6));
}

/* ---- charging: circles that grow around the caster while mana gathers ---- */
const castFX = { ground: null, front: null, halo: null, shardT: 0 };
function updateCastFX(rawDt, charging) {
  if (!castFX.ground) { castFX.ground = new Sigil(0, 1); castFX.front = new Sigil(0, 1); castFX.halo = new Sigil(0, 1); }
  const pal = PAL[ELEM_IDS[elem]]; for (const s of [castFX.ground, castFX.front, castFX.halo]) s.setElem(elem);
  const c = charRoot.position, show = clamp(charge * 2.2, 0, 1), o = overcharge, third = viewMode === 'third', q = charRoot.quaternion;
  const spin = 1 + charge * 2 + o * 4;
  castFX.ground.group.position.set(c.x, c.y + 0.06, c.z); castFX.ground.group.rotation.set(-Math.PI / 2, 0, 0); castFX.ground.group.scale.setScalar((1.1 + charge * 0.8 + o * 0.9) * easeBack(show));
  castFX.ground.update(rawDt, show, Math.min(1, charge * 1.6) * 0.42, spin);
  const op = orb.getWorldPosition(tmpA), f = aimFwd(tmpB);
  castFX.front.group.position.copy(op).addScaledVector(f, 0.3); castFX.front.group.quaternion.setFromUnitVectors(AXIS_Z, tmpC.copy(f).negate());
  castFX.front.group.scale.setScalar((third ? 1 : 0.4) * (0.35 + charge * 0.3 + o * 0.25) * easeBack(clamp((charge - 0.2) * 3, 0, 1)));
  const cin = (cine.t >= 0 || phase === 'menu') && third;   // seen from the front during a cut-in: the halo moves behind the caster
  castFX.front.update(rawDt, clamp((charge - 0.2) * 2, 0, 1), cin ? 0 : clamp(o * 2, 0, 1) * 0.5, -spin * 1.2);
  tmpC.set(0, cin ? 1.5 : 1.75, cin ? 0.9 : -0.9).applyQuaternion(q).add(c);
  castFX.halo.group.position.copy(tmpC); castFX.halo.group.quaternion.copy(q); castFX.halo.group.scale.setScalar(1.15 * easeBack(o * 1.6) + o * 0.35);
  castFX.halo.update(rawDt, clamp(o * 1.6, 0, 1), 0, spin * 0.8);
  if (charge > 0.05 && charging) {   // mana streams in from all around; at full power the ground itself starts to lift
    let n = rawDt * (60 + charge * 90 + o * 160) * QF; n = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0);
    for (let i = 0; i < n; i++) { const a = rand(0, 6.28), r = rand(1.4, 2.6 + o), y = rand(0, 0.3); worldFX.spawn(c.x + Math.cos(a) * r, c.y + y, c.z + Math.sin(a) * r, -Math.cos(a) * r * 0.5 - Math.sin(a) * 1.6, rand(1, 2.6 + o * 3), -Math.sin(a) * r * 0.5 + Math.cos(a) * 1.6, rand(0.6, 1.1), rand(0.05, 0.12 + o * 0.08), pal.core, pal.body, 0.6, 0.6); }
    castFX.dust = (castFX.dust || 0) + rawDt * (7 + charge * 9 + o * 16) * PQ; for (; castFX.dust > 1; castFX.dust--) { const a = rand(0, 6.28), r = rand(1.3, 2.5 + o * 1.4); puff(c.x, c.y + 0.12, c.z, 0, 0, 0, { orb: { x: c.x, z: c.z, a, r, w: rand(1.6, 2.6) + o * 2, dr: -0.7, vy: 0.25 + o * 0.9 }, life: rand(0.7, 1.2), s0: 0.04, s1: rand(0.1, 0.2) + o * 0.12, grow: 3, kind: SMOKE.earth, tear: 0.2 }); }
    if (o > 0.2) { castFX.shardT -= rawDt; if (castFX.shardT <= 0) { castFX.shardT = 0.16; spawnShard(c.x + rand(-2.4, 2.4), c.z + rand(-2.2, 1.2)); } FX.lines = Math.max(FX.lines, (o - 0.2) * 0.5); FX.center.copy(op); }
  }
}
// pebbles that float up while an ultimate gathers
const shards = [];
function spawnShard(x, z) { if (shards.length > 18) return; const m = stoneMesh(anyRock(), rockMat2, false); m.scale.setScalar(rand(0.03, 0.11)); m.position.set(x, groundH(x, z), z); scene.add(m); shards.push({ m, t: 0, v: rand(0.5, 1.6), s: rand(-4, 4) }); }
function updateShards(rawDt) { for (let i = shards.length - 1; i >= 0; i--) { const s = shards[i]; s.t += rawDt; if (overcharge > 0.1) s.m.position.y += s.v * rawDt; else { s.v -= 12 * rawDt; s.m.position.y += Math.min(0, s.v) * rawDt; } s.m.rotation.x += s.s * rawDt; s.m.rotation.z += s.s * 0.7 * rawDt; if (s.t > 2.6 || s.m.position.y < groundH(s.m.position.x, s.m.position.z) - 0.1) { scene.remove(s.m); shards.splice(i, 1); } } }
