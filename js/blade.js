/* ======================= 🗡️ Ink Blade: whatever you write becomes the slash ======================= */
// The sword is a brush. Each stroke hangs in the air as wet ink, thick where the hand was slow and dry where it was fast. Write one
// stroke or a whole character; when the hand rests, the ink catches fire and the writing itself, stroke for stroke, tears loose and
// flies through the field. Everything it passes is cut along the same strokes in the same order, and the writing is burnt into the ground.
// The blade has its own three colours (ink, crimson, white heat). It has nothing to do with the four elements.
const BLADE = { id: 'blade', name: '劍', icon: '🗡️', color: 0xffe4e0 };
const INK_PAL = { core: hdr(0xfff8f0, 2.7), hot: hdr(0xffd9cc, 1.7), body: hdr(0xff1436, 1.35), edge: new THREE.Color(0.03, 0.012, 0.045), smoke: hdr(0x1a1020, 0.6) };
const INK_SMOKE = { lit: C(0x5a4458), sh: C(0x120c1a), hot: hdr(0xff2440, 1.5) };
const MAX_STROKES = 8, STROKE_N = 72, STROKE_GAP = 0.045, WAIT = { mouse: 0.42, hand: 0.75 };
const smooth01 = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const slash = { drawing: false, src: '', pts: [], strokes: [], wait: 0, wait0: 1, burn: null, q: false, px: 0, py: 0, tx: 0, ty: 0, poseT: 0, t: 0, len: 0, slow: 0, ink: 0, inkTo: 0, note: 0, able: true, timers: [], cuts: [] };
const GOLD_SPARK = hdr(0xffcf6a, 2.2);
const after = (t, fn) => slash.timers.push({ t, fn }), sx = (x) => x / innerHeight, sy = (y) => 1 - y / innerHeight;   // screen heights, y up
const strokeCost = (n) => SKILLS[4].cost + (n - 1) * 3;

/* ---- reading the hand: an even path, with the pressure of the brush kept along it ---- */
function smoothPath(src, n) {
  let p = src; for (let k = 0; k < 2; k++) { const q = [p[0]]; for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1], m = (t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, w: a.w + (b.w - a.w) * t }); q.push(m(0.25), m(0.75)); } q.push(p[p.length - 1]); p = q; }
  const d = [0]; for (let i = 1; i < p.length; i++) d.push(d[i - 1] + Math.hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y)); const L = d[d.length - 1], out = []; let j = 1;
  for (let i = 0; i < n; i++) { const t = L * i / (n - 1); while (j < p.length - 1 && d[j] < t) j++; const k = clamp((t - d[j - 1]) / Math.max(d[j] - d[j - 1], 1e-4), 0, 1), a = p[j - 1], b = p[j]; out.push({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, w: a.w + (b.w - a.w) * k }); }
  for (let r = 0; r < 3; r++) for (let i = 1; i < n - 1; i++) out[i].w = (out[i - 1].w + out[i].w * 2 + out[i + 1].w) / 4;
  const gap = Math.hypot(out[0].x - out[n - 1].x, out[0].y - out[n - 1].y); return { p: out, L, closed: gap < L * 0.22 && L > innerHeight * 0.4, flick: clamp(1.25 - out[n - 1].w, 0, 1) };
}
// a brush lands with a blunt press and leaves with a flick: the faster the hand left, the longer the tail
const brushW = (sm, i) => { const v = i / (sm.p.length - 1), tail = 0.07 + sm.flick * 0.38, land = Math.min(1, 0.55 + v / 0.05 * 0.45) * (1 + 0.35 * Math.exp(-Math.pow((v - 0.045) / 0.035, 2))); return sm.closed || sm.link ? sm.p[i].w : sm.p[i].w * land * Math.pow(clamp((1 - v) / tail, 0, 1), 0.7); };

// the thread a brush draws through the air from the end of one stroke to the start of the next: it holds a character together
function linkPath(a, b) {   // a: a finished stroke, b: the points of the next one
  const p = a.p, e = p[STROKE_N - 1], d = p[STROKE_N - 7], s = b[0], g = b[Math.min(b.length - 1, 6)], D = Math.hypot(s.x - e.x, s.y - e.y) || 1, u = (x, y) => { const l = Math.hypot(x, y) || 1; return [x / l * D * 0.42, y / l * D * 0.42]; }, [ax, ay] = u(e.x - d.x, e.y - d.y), [bx, by] = u(g.x - s.x, g.y - s.y), out = []; let L = 0;
  for (let i = 0; i < STROKE_N; i++) { const t = i / (STROKE_N - 1), v = 1 - t, x = v * v * v * e.x + 3 * v * v * t * (e.x + ax) + 3 * v * t * t * (s.x - bx) + t * t * t * s.x, y = v * v * v * e.y + 3 * v * v * t * (e.y + ay) + 3 * v * t * t * (s.y - by) + t * t * t * s.y; if (i) L += Math.hypot(x - out[i - 1].x, y - out[i - 1].y); out.push({ x, y, w: 0.085 + 0.24 * Math.pow(Math.abs(t - 0.5) * 2, 5) }); }
  return { p: out, L, closed: false, link: true, flick: 0 };
}
const linksOf = (S) => S.slice(1).map((s, i) => linkPath(S[i], s.p));

/* ---- wet ink on the glass of the screen: what you see while you write ---- */
const INK_GLSL = `uniform sampler2D tN; ${CEL_GLSL}
  // how much ink sits here: u along the stroke, v across it (-1..1), L its length in brush widths, dry 0..1
  float inkAt(float u, float v, float L, float dry){ float q = abs(v), n = texture2D(tN, vec2(L * 0.06, v * 0.11)).r, hair = texture2D(tN, vec2(L * 0.018 + 0.3, v * 0.62 + 0.2)).g, split = texture2D(tN, vec2(L * 0.05 + 0.7, v * 1.4)).g;
    return (1.0 - q) * 1.6 + (n - 0.5) * 0.34 - dry * smoothstep(0.45, 1.0, u) * max(0.0, hair * 0.62 + split * 0.38 - 0.42) * 4.2; }   // the body never breaks; only the tail runs dry
  // the surface of it: ridges left by the hairs of the brush, all running along the stroke, and a wet light lying on them
  float ridge(float L, float v){ return texture2D(tN, vec2(L * 0.013 + 0.17, v * 1.15 + 0.31)).g * 0.6 + texture2D(tN, vec2(L * 0.022 + 0.6, v * 2.7)).r * 0.4 - 0.5; }
  vec3 inkBody(float L, float v, float h){ float r = ridge(L, v); vec3 c = mix(vec3(0.004, 0.002, 0.009), vec3(0.018, 0.009, 0.028), aa(0.05, r)); c = mix(c, vec3(0.062, 0.038, 0.092), aa(0.15, r) * 0.6);
    float g = abs(v + 0.30 + r * 0.55), k = texture2D(tN, vec2(L * 0.07, 0.83)).r; return mix(c, vec3(0.92, 0.88, 1.12), (1.0 - aa(0.008 + 0.10 * smoothstep(0.40, 0.72, k), g)) * aa(0.40, h)); }`;
const makeBrush = () => {
  const n = STROKE_N, g = new THREE.BufferGeometry(), pos = new THREE.BufferAttribute(new Float32Array(n * 6), 3).setUsage(THREE.DynamicDrawUsage), b = new THREE.BufferAttribute(new Float32Array(n * 8), 4).setUsage(THREE.DynamicDrawUsage), idx = [];
  for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setAttribute('position', pos); g.setAttribute('aB', b); g.setIndex(idx);
  const mat = new THREE.ShaderMaterial({ ...PREMUL, depthTest: false, uniforms: { tN: { value: noiseTex }, uTime: { value: 0 }, uK: { value: 0 }, uHeat: { value: 0 }, uA: { value: 1 }, ...palU(INK_PAL) },
    vertexShader: `attribute vec4 aB; varying vec4 vB; void main(){ vB = aB; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: `uniform float uTime, uK, uHeat, uA; varying vec4 vB; ${INK_GLSL}
      void main(){ float h = inkAt(vB.x, vB.y * 1.15, vB.z, vB.w), a = aa(0.06, h); float g = texture2D(tN, vec2(vB.z * 0.05, vB.y * 0.3 + 0.4)).g, gone = uK > 0.0 ? 1.0 - aa(uK * 1.3 - 0.15, g) : 0.0;
        float fl = texture2D(tN, vec2(vB.z * 0.05 - uTime * 0.9, vB.y * 0.35)).r - 0.5, front = aa(vB.x + fl * 0.3, uHeat * 1.35 - 0.15);                                    // fire runs along the stroke while the hand rests
        vec3 c = inkBody(vB.z, vB.y, h); c = mix(c, cBody, 1.0 - aa(0.22, h)); c = mix(c, cHot, (1.0 - aa(0.12, h)) * 0.8);                         // black ink with a lit wet edge
        vec3 f = mix(cBody, cHot, aa(0.42, h + fl * 0.6)); f = mix(f, cCore, aa(0.78, h + fl * 0.6)); c = mix(c, f, front); c = mix(c, cCore, uK > 0.0 ? 1.0 - aa(uK * 1.3 - 0.05, g) : 0.0);
        a *= (1.0 - gone) * uA; if (a < 0.01) discard; gl_FragColor = vec4(c * a, a); }` });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 30; m.visible = false; scene.add(m);
  return { m, u: mat.uniforms, build(sm, k = 1) { const p = sm.p, W = innerWidth, H = innerHeight; for (let i = 0; i < n; i++) { const a = p[Math.max(0, i - 1)], c = p[Math.min(n - 1, i + 1)], l = Math.hypot(c.x - a.x, c.y - a.y) || 1, nx = -(c.y - a.y) / l, ny = (c.x - a.x) / l, r = (brushW(sm, i) * BRUSH * k + 0.0012) * H; for (let s = 0; s < 2; s++) { const e = s ? 1 : -1; pos.setXYZ(i * 2 + s, (p[i].x + nx * r * e) / W * 2 - 1, 1 - (p[i].y + ny * r * e) / H * 2, 0); b.setXYZW(i * 2 + s, i / (n - 1), e, i / (n - 1) * sm.L / H / BRUSH, dryAt(sm, i)); } } pos.needsUpdate = b.needsUpdate = true; m.visible = true; } };
};
const BRUSH = 0.026, dryAt = (sm, i) => clamp((1.02 - sm.p[i].w) * 1.5, 0, 1) * smooth01(i / STROKE_N * 5) * 0.8 + 0.25 * i / STROKE_N * sm.flick;
const brushes = Array.from({ length: MAX_STROKES }, makeBrush), threads = Array.from({ length: MAX_STROKES - 1 }, makeBrush);

/* ---- small things on the glass: glyphs, sparks, ink drops, rings ---- */
const glyphTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = g.lineJoin = 'round'; for (let i = 0; i < 16; i++) { g.save(); g.translate((i % 4) * 128 + 64, Math.floor(i / 4) * 128 + 64); runes(g, 0, 1, 84, 991 + i * 577); g.restore(); } const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; })();
const OV_MAX = 260, ov = (() => {
  const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 2), at = (n, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(OV_MAX * k), k).setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }; g.setAttribute('position', q.attributes.position); g.setIndex(q.index);
  const A = { a: at('iA', 4), b: at('iB', 4), c: at('iC', 3) }, mat = new THREE.ShaderMaterial({ ...PREMUL, depthTest: false, uniforms: { tG: { value: glyphTex }, tN: { value: noiseTex }, uAs: { value: 1.7 } },
    vertexShader: `attribute vec4 iA, iB; attribute vec3 iC; uniform float uAs; varying vec2 vP; varying vec4 vB; varying vec3 vC;
      void main(){ vP = position.xy; vB = iB; vC = iC; vec2 q = position.xy * iA.z * vec2(iB.w, 1.0); float s = sin(iA.w), c = cos(iA.w); q = vec2(c * q.x - s * q.y, s * q.x + c * q.y) + iA.xy; gl_Position = vec4(q.x / uAs * 2.0 - 1.0, q.y * 2.0 - 1.0, 0.0, 1.0); }`,
    fragmentShader: `uniform sampler2D tG, tN; varying vec2 vP; varying vec4 vB; varying vec3 vC; float aa(float e, float x){ float w = max(fwidth(x), 1e-4) * 0.8; return smoothstep(e - w, e + w, x); }
      void main(){ float t = vB.x, a = 0.0; vec3 c = vC; vec2 p = vP; float r = length(p);
        if (t < 0.5) { float d = 1.0 - abs(p.y) / max(1.0 - p.x * p.x, 0.02); a = smoothstep(0.0, 0.5, d); c = mix(vC, vec3(3.0), smoothstep(0.45, 0.8, d)); }                                         // spark
        else if (t < 1.5) { vec2 cell = vec2(mod(vB.y, 4.0), 3.0 - floor(vB.y / 4.0)), u = (cell + clamp(p * 0.5 + 0.5, 0.02, 0.98)) * 0.25; float k = texture2D(tG, u).a, s = texture2D(tG, u, 3.5).a; a = max(k, s * 0.5); c = mix(vC * 0.7, vC * 1.6 + 0.6, k); }   // glyph with its own glow
        else if (t < 2.5) { float w = 0.72 + (texture2D(tN, p * 0.16 + vB.y).r - 0.5) * 0.9 - r; a = aa(0.0, w); c = mix(vC * 0.9, vec3(0.035, 0.02, 0.10), aa(0.10, w)); }                                       // drop of ink with a lit rim
        else { float w = atan(p.y, p.x) / 6.28318 * 24.0, k = 1.0 - aa(0.022, abs(r - 0.94)), k2 = (1.0 - aa(0.012, abs(r - 0.78))) , tk = step(0.80, r) * step(r, 0.90) * step(0.42, abs(fract(w) - 0.5)); a = max(max(k, k2), tk); c = vC * 1.4; }   // ring
        a *= vB.z; if (a < 0.01) discard; gl_FragColor = vec4(c * a, a); }` }), m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 31; scene.add(m); g.instanceCount = 0;
  const list = []; return { list, add(o) { if (list.length >= OV_MAX) list.shift(); list.push(Object.assign({ t: 0, vx: 0, vy: 0, s0: 0.02, s1: 0.02, rot: 0, w: 0, type: 0, id: 0, st: 1, life: 0.5, g: 0, drag: 0, col: INK_PAL.hot, pop: 0 }, o)); },
    update(dt) { mat.uniforms.uAs.value = innerWidth / innerHeight; let n = 0; for (let i = list.length - 1; i >= 0; i--) { const o = list[i]; o.t += dt; if (o.t >= o.life) { list.splice(i, 1); continue; } if (o.t < 0) continue; const e = Math.exp(-o.drag * dt); o.vx *= e; o.vy = o.vy * e - o.g * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.rot += o.w * dt; const k = o.t / o.life, s = (o.s0 + (o.s1 - o.s0) * easeOut(k)) * (o.pop ? easeBack(o.t / o.pop) : 1);
      A.a.setXYZW(n, o.x, o.y, s, o.type === 0 && (o.vx || o.vy) ? Math.atan2(o.vy, o.vx) : o.rot); A.b.setXYZW(n, o.type, o.id, o.type === 2 ? 1 - k * k * k : Math.min(1, (1 - k) * 2.2), o.st); A.c.setXYZ(n, o.col.r, o.col.g, o.col.b); n++; } g.instanceCount = n; m.visible = n > 0; A.a.needsUpdate = A.b.needsUpdate = A.c.needsUpdate = true; } };
})();

/* ---- needles: hair-thin cuts of light standing in the world ---- */
const ND_MAX = 120, needles = (() => {
  const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 2), at = (n, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(ND_MAX * k), k).setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }; g.setAttribute('position', q.attributes.position); g.setIndex(q.index);
  const A = { p: at('iP', 4), r: at('iR', 3), c: at('iC', 3) }, mat = new THREE.ShaderMaterial({ ...PREMUL, depthTest: false, vertexShader: `attribute vec4 iP; attribute vec3 iR, iC; varying vec2 vP; varying vec3 vC; varying float vA; void main(){ vP = position.xy; vC = iC; vA = iR.z; vec4 c = viewMatrix * vec4(iP.xyz, 1.0); float s = sin(iR.x), k = cos(iR.x); vec2 q = position.xy * vec2(iP.w, iR.y); c.xy += vec2(k * q.x - s * q.y, s * q.x + k * q.y); gl_Position = projectionMatrix * c; }`,
    fragmentShader: `varying vec2 vP; varying vec3 vC; varying float vA; void main(){ float x = abs(vP.x), d = 1.0 - abs(vP.y) / max(pow(1.0 - x, 0.8), 0.01); if (d <= 0.0) discard; float ink = smoothstep(0.0, 0.12, d), b = smoothstep(0.18, 0.3, d), w = smoothstep(0.42, 0.55, d); vec3 c = mix(vec3(0.035, 0.02, 0.10), vC * 1.5, b); c = mix(c, vC * 1.5 + 1.1, w); gl_FragColor = vec4(c * ink * vA, ink * vA); }` }), m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 12; scene.add(m); g.instanceCount = 0;
  const list = []; return { list, add(p, ang, len, wid, life, pal, delay = 0) { if (list.length >= ND_MAX) list.shift(); list.push({ p: p.clone(), ang, len, wid, life, c: pal.hot, t: -delay }); },
    update(dt) { let n = 0; for (let i = list.length - 1; i >= 0; i--) { const o = list[i]; o.t += dt; if (o.t >= o.life) { list.splice(i, 1); continue; } if (o.t < 0) continue; const k = o.t / o.life; A.p.setXYZW(n, o.p.x, o.p.y, o.p.z, o.len * (0.75 + 0.35 * easeOut(Math.min(1, k * 3)))); A.r.setXYZ(n, o.ang, o.wid * (1 - k) * (1 - k) + 0.004, 1); A.c.setXYZ(n, o.c.r, o.c.g, o.c.b); n++; } g.instanceCount = n; m.visible = n > 0; A.p.needsUpdate = A.r.needsUpdate = A.c.needsUpdate = true; } };
})();

/* ---- the writing, torn off the glass: a solid body of ink and fire in the shape you wrote, dragging sheets of light behind it ---- */
const glyphVS = `attribute vec4 aS; attribute vec4 aK; uniform vec3 uBack; uniform float uFat, uEdge; varying vec4 vS, vK;
  void main(){ vS = aS; vK = aK; vec3 p = position; float kind = fract(aS.w), lens = pow(max(sin(3.14159 * clamp(aS.x, 0.0, 1.0)), 0.0), 0.55) * (aS.y > 0.0 ? 1.55 : 0.95) + 0.02; p.xy += aK.zw * aS.y * uFat * mix(1.0, lens, kind < 0.1 ? uEdge : 0.0);   // leaving the glass, the brush mark draws out into a blade with two points
    p += uBack * aS.z; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`;   // aS: along, across, how far back, stroke; aK: length in widths, dryness, side
const glyphMat = (echo) => new THREE.ShaderMaterial({ ...PREMUL, uniforms: { tN: { value: noiseTex }, uTime: { value: 0 }, uT: { value: 0 }, uGone: { value: 0 }, uA: { value: 1 }, uFat: { value: 1 }, uEdge: { value: 0 }, uEcho: { value: echo }, uBack: { value: new THREE.Vector3() }, ...palU(INK_PAL) }, vertexShader: glyphVS,
  fragmentShader: `uniform float uTime, uT, uGone, uA, uEcho, uEdge; varying vec4 vS, vK; ${INK_GLSL}
    void main(){ float t = uT - vS.w * ${STROKE_GAP.toFixed(3)}, head = t / 0.07; if (vS.x > head || t < 0.0) discard; float fresh = exp(-max(t - vS.x * 0.07, 0.0) * 15.0);
      float g = texture2D(tN, vec2(vK.x * 0.045 + vS.w * 0.37, vS.y * 0.3)).g * 0.75 + texture2D(tN, vec2(vK.x * 0.012, 0.3)).r * 0.25; if (g < uGone * 1.15 - 0.1) discard; float ember = 1.0 - aa(uGone * 1.15 + 0.02, g); ember *= step(0.01, uGone);
      if (vS.z > 0.0005 || vK.y < -0.5) {                                                                                                     // the sheets it drags: streaks that thin out with distance
        if (uEcho > 0.5) discard; if (fract(vS.w) > 0.5) discard; float th = texture2D(tN, vec2(vK.x * 0.40 + vS.w * 0.3, vS.z * 0.045)).r * 0.6 + texture2D(tN, vec2(vK.x * 0.97, vS.z * 0.03 + 0.5)).g * 0.4, k = texture2D(tN, vec2(vK.x * 0.08, vS.z * 0.22 - uTime * 1.2)).g, e = 1.0 - vS.z, ends = smoothstep(0.0, 0.10, vS.x) * smoothstep(1.0, 0.90, vS.x);   // threads, each as long as the sheet: thick as cloth at the blade, single hairs at the end
        float h = e * 1.55 - 0.30 + (th - 0.5) * 2.3 * smoothstep(0.30, 1.0, vS.z) + (k - 0.5) * 0.30 - (1.0 - ends) * 0.8, a = aa(0.10, h);
        vec3 c = mix(cBody * 0.55, vec3(0.030, 0.008, 0.035), aa(0.62, e + (th - 0.5) * 0.9)); c = mix(c, cBody * 1.05, (1.0 - aa(0.10, abs(h - 0.22))) * 0.9); c = mix(c, cHot, (1.0 - aa(0.028, abs(h - 0.14))) * e); c = mix(c, c * 0.55, aa(0.06, th - 0.5) * 0.6); a *= (0.26 + 0.70 * e) * uA; if (a < 0.01) discard; gl_FragColor = vec4(c * a, a); return; }
      float h = inkAt(vS.x, vS.y * 1.08, vK.x, vK.y * 0.9 * (1.0 - uEdge * 0.75)), a = aa(0.04, h), fl = texture2D(tN, vec2(vK.x * 0.05 - uTime * 1.7, vS.y * 0.35)).r - 0.5;
      float sharp = smoothstep(0.0, 0.25, vS.y) * uEdge, rim = mix(0.15, 0.46, sharp); vec3 c = inkBody(vK.x, vS.y, h); c = mix(cBody * (1.0 + 0.4 * sharp), c, aa(rim, h + fl * 0.10)); c = mix(cHot, c, aa(rim * 0.66, h)); c = mix(cCore, c, max(aa(rim * 0.52, h), 1.0 - aa(0.5, sharp)));   // black ink with a skin of light: a thin one behind, and in front the white-hot edge that does the cutting
      c = mix(c, cCore, aa(0.5, fresh + (h - 0.6) * 0.3)); c = mix(c, cCore, ember);
      if (uEcho > 0.5) { a *= 1.0 - aa(0.15, h); c = mix(cBody, cHot, sharp); }
      a *= uA; if (a < 0.01) discard; gl_FragColor = vec4(c * a, a); }` });
const GV = STROKE_N * 6, SLOTS = MAX_STROKES * 2 - 1, glyphs = Array.from({ length: 3 }, () => {   // per point: two edges of the face, then each edge again at the front and at the far end of the sheets
  const g = new THREE.BufferGeometry(), n = GV * SLOTS, at = (k) => new THREE.BufferAttribute(new Float32Array(n * k), k).setUsage(THREE.DynamicDrawUsage), A = { position: at(3), aS: at(4), aK: at(4) }, idx = []; for (const k in A) g.setAttribute(k, A[k]);
  const face = (o) => { for (let i = 0; i < STROKE_N - 1; i++) { const a = o + i * 6, b = a + 6; idx.push(a, a + 1, b, a + 1, b + 1, b); } }, sheet = (o) => { for (let i = 0; i < STROKE_N - 1; i++) for (const e of [2, 4]) { const a = o + i * 6 + e, b = a + 6; idx.push(a, a + 1, b, a + 1, b + 1, b); } };
  for (let s = 0; s < SLOTS; s++) sheet(s * GV); for (let s = 0; s < SLOTS; s++) face(s * GV); g.setIndex(idx);
  const mk = (echo) => { const m = new THREE.Mesh(g, glyphMat(echo)); m.frustumCulled = false; m.renderOrder = echo ? 6 : 8; m.visible = false; scene.add(m); return m; };
  return { g, A, on: false, body: mk(0), echoes: Array.from({ length: 3 }, () => ({ m: mk(1), t: 9, life: 1 })), light: null };
});
function buildGlyph(G, strokes, cx, cy) {
  const H = innerHeight, { position: P, aS: S, aK: K } = G.A; S.array.fill(0); P.array.fill(0);
  const all = strokes.concat(linksOf(strokes)), n = strokes.length;
  for (let s = 0; s < SLOTS; s++) { const sm = all[s], id = s < n ? s + (sm.closed ? 0.25 : 0) : s - n + 0.6; let turn = 0; if (sm) for (let i = 6; i < STROKE_N - 6; i += 6) { const a = sm.p[i - 6], b = sm.p[i], c = sm.p[i + 6]; turn += (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x); }
    const out = !sm ? 1 : Math.abs(turn) > sm.L * sm.L * 0.0006 ? Math.sign(turn) : sm.p[STROKE_N - 1].x >= sm.p[0].x ? -1 : 1;   // the sharp side: outwards on a curve, downwards on a straight cut
    for (let i = 0; i < STROKE_N; i++) { const o = s * GV + i * 6; if (!sm) { for (let e = 0; e < 6; e++) { P.setXYZ(o + e, 0, 0, 0); K.setXYZW(o + e, 0, 0, 0, 0); S.setXYZW(o + e, 0, 0, 0, 99); } continue; }
    const p = sm.p, a = p[Math.max(0, i - 1)], c = p[Math.min(STROKE_N - 1, i + 1)], l = Math.hypot(c.x - a.x, c.y - a.y) || 1, w = (brushW(sm, i) * BRUSH * 1.3 + 0.001) * out, nx = (c.y - a.y) / l * w, ny = (c.x - a.x) / l * w, x = (p[i].x - cx) / H, y = (cy - p[i].y) / H, u = i / (STROKE_N - 1), L = u * sm.L / H / BRUSH, dry = dryAt(sm, i);
    for (let e = 0; e < 6; e++) { const side = e < 2 ? e * 2 - 1 : e < 4 ? -0.72 : 0.72, z = e < 2 ? 0 : (e % 2 ? 1 : 0); P.setXYZ(o + e, x, y, 0); K.setXYZW(o + e, L, e < 2 ? dry : -1, nx, ny); S.setXYZW(o + e, u, side, z, id); } } }
  for (const k in G.A) G.A[k].needsUpdate = true; G.g.setDrawRange(0, Infinity);
}

/* ---- a glowing wound in the ground: the writing, carved where it lands ---- */
const setPal = (u, p) => { u.cCore.value = p.core; u.cHot.value = p.hot; u.cBody.value = p.body; u.cEdge.value = p.edge; };
const SCAR_N = 48, scars = Array.from({ length: 10 }, () => { const g = new THREE.BufferGeometry(), idx = [], uv = new Float32Array(SCAR_N * 4); for (let i = 0; i < SCAR_N; i++) { uv.set([i / (SCAR_N - 1), 0, i / (SCAR_N - 1), 1], i * 4); if (i < SCAR_N - 1) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SCAR_N * 6), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
  const mat = new THREE.ShaderMaterial({ ...PREMUL, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: { uHead: { value: 0 }, uAge: { value: 0 }, uLen: { value: 30 }, tN: { value: noiseTex }, ...palU(INK_PAL) }, vertexShader: flatVS,
    fragmentShader: `uniform float uHead, uAge, uLen; uniform sampler2D tN; varying vec2 vUv; ${CEL_GLSL} void main(){ if (vUv.x > uHead) discard; float n = texture2D(tN, vec2(vUv.x * uLen * 0.12, vUv.y * 0.3)).r, y = abs(vUv.y - 0.5) * 2.0 + (n - 0.5) * 0.7, w = 1.0 - smoothstep(0.8, 1.0, vUv.x), s = smoothstep(0.0, 0.04, vUv.x); y /= max(w * s, 0.02);
      float cut = 1.0 - aa(0.42, y), soot = smoothstep(1.0, 0.35, y) * 0.6, heat = clamp(1.25 - uAge * 1.1 + (uHead < 0.999 ? 0.3 : 0.0), 0.0, 1.3), fade = smoothstep(1.0, 0.75, uAge * 0.35); vec3 c = mix(vec3(0.03, 0.02, 0.05), mix(cBody, mix(cHot, cHot * 1.7 + 0.3, aa(0.95, heat - y)), aa(0.35, heat - y * 0.6)), clamp(heat * 1.6, 0.0, 1.0) * cut); float a = max(cut, soot) * fade; if (a < 0.01) discard; gl_FragColor = vec4(c * a, a); }` }), m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 1; m.visible = false; scene.add(m); return { m, g, mat, t: 9 }; });
function carve(pts, wid, sp) {   // pts: points on the ground
  const s = scars.reduce((a, b) => (b.t > a.t ? b : a)), P = s.g.attributes.position; let len = 0; for (let i = 0; i < SCAR_N; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(SCAR_N - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1, nx = -(b.z - a.z) / l, nz = (b.x - a.x) / l, q = pts[i]; if (i) len += Math.hypot(q.x - pts[i - 1].x, q.z - pts[i - 1].z); for (let k = 0; k < 2; k++) { const e = (k ? 1 : -1) * wid * (0.5 + 0.5 * (q.w || 1)); P.setXYZ(i * 2 + k, q.x + nx * e, groundH(q.x + nx * e, q.z + nz * e) + 0.06, q.z + nz * e); } }
  P.needsUpdate = true; s.mat.uniforms.uLen.value = len; s.t = 0; s.dur = Math.max(0.05, len / sp); s.m.visible = true;
}

/* ---- the sword of light in the hero's hand, and the arc it leaves in the air ---- */
const sword = (() => {
  const g = new THREE.BufferGeometry(), R = [[0, 0.05], [0.06, 1], [0.16, 0.8], [0.8, 0.62], [1, 0]], pos = [], uv = [], idx = []; R.forEach(([z, r]) => { for (let j = 0; j <= 4; j++) { const a = j / 4 * 6.2832; pos.push(Math.cos(a) * r * 0.05, Math.sin(a) * r * 0.016, z); uv.push(j / 4, z); } }); for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < 4; j++) { const a = i * 5 + j, b = a + 5; idx.push(a, b, a + 1, a + 1, b, b + 1); } g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const mat = new THREE.ShaderMaterial({ ...PREMUL, side: THREE.DoubleSide, uniforms: { uTime: { value: 0 }, uA: { value: 1 }, tN: { value: noiseTex }, ...palU(INK_PAL) }, vertexShader: flatVS, fragmentShader: `uniform float uTime, uA; uniform sampler2D tN; varying vec2 vUv; ${CEL_GLSL} void main(){ float e = abs(fract(vUv.x * 2.0 + 0.5) - 0.5) * 2.0, n = texture2D(tN, vec2(vUv.x, vUv.y * 0.5 - uTime * 2.0)).r; vec3 c = mix(cHot * 1.5, cCore * 1.9, aa(0.35, e + (n - 0.5) * 0.5)); c = mix(c, cBody, aa(0.9, vUv.y + (n - 0.5) * 0.3) * 0.5); gl_FragColor = vec4(c * uA, uA * 0.95); }` });
  const m = new THREE.Mesh(g, mat); m.renderOrder = 7; m.frustumCulled = false; m.visible = false; scene.add(m);
  const N = 26, tg = new THREE.BufferGeometry(), tp = new THREE.BufferAttribute(new Float32Array(N * 6), 3).setUsage(THREE.DynamicDrawUsage), tu = new Float32Array(N * 4), ti = []; for (let i = 0; i < N; i++) { tu.set([i / (N - 1), 0, i / (N - 1), 1], i * 4); if (i < N - 1) { const a = i * 2; ti.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } tg.setAttribute('position', tp); tg.setAttribute('uv', new THREE.BufferAttribute(tu, 2)); tg.setIndex(ti);
  const tm = new THREE.ShaderMaterial({ ...PREMUL, side: THREE.DoubleSide, uniforms: { tN: { value: noiseTex }, ...palU(INK_PAL) }, vertexShader: flatVS, fragmentShader: `uniform sampler2D tN; varying vec2 vUv; ${CEL_GLSL} void main(){ float n = texture2D(tN, vec2(vUv.x * 0.5, vUv.y * 1.4)).r, h = vUv.y * 1.15 - vUv.x * 1.05 + (n - 0.5) * 0.6; float a = aa(0.12, h) * smoothstep(0.0, 0.1, vUv.y); if (a < 0.01) discard; vec3 c = mix(cBody, cHot * 1.3, aa(0.42, h)); c = mix(c, cHot * 1.8 + 0.4, aa(0.84, h)); gl_FragColor = vec4(c * a * 0.9, a * 0.9); }` });
  const t = new THREE.Mesh(tg, tm); t.renderOrder = 6; t.frustumCulled = false; t.visible = false; scene.add(t);
  const hist = [], base = new THREE.Vector3(), tip = new THREE.Vector3(), d = new THREE.Vector3(); let k = 0;
  return { base, tip, grown: () => k, update(dt, pal) {
    const want = slash.drawing || slash.wait > 0 || slash.poseT > 0.08; k = clamp(k + (want ? dt * 8 : -dt * 5), 0, 1); if (k <= 0) { hist.length = 0; m.visible = t.visible = false; return; }
    const B = vrmState.rig && vrmState.rig.B, h = B && B('rightHand'), f = B && (B('rightIndexDistal') || B('rightIndexProximal')); if (h && f) { h.getWorldPosition(base); f.getWorldPosition(tip); d.subVectors(tip, base).normalize(); base.copy(tip).addScaledVector(d, -0.02); } else { handPivot.getWorldPosition(base); camera.getWorldDirection(d); d.y += slash.py * 0.6; d.x += slash.px * 0.4; d.normalize(); }
    const fp = viewMode === 'first', len = (fp ? 0.62 : 1.35) * easeBack(k), th = (fp ? 0.22 : 1) * (1.5 - 0.5 * k); m.position.copy(base); m.quaternion.setFromUnitVectors(AXIS_Z, d); m.scale.set(th, th, len); m.visible = true; mat.uniforms.uTime.value += dt; mat.uniforms.uA.value = Math.min(1, k * 2); setPal(mat.uniforms, pal); setPal(tm.uniforms, pal);
    tip.copy(base).addScaledVector(d, len); hist.unshift({ a: base.clone().addScaledVector(d, len * 0.25), b: tip.clone(), t: 0 }); for (const o of hist) o.t += dt; while (hist.length > 1 && (hist.length > N || hist[hist.length - 1].t > 0.2)) hist.pop();
    const n = hist.length; for (let i = 0; i < N; i++) { const o = hist[Math.min(i, n - 1)]; tp.setXYZ(i * 2, o.a.x, o.a.y, o.a.z); tp.setXYZ(i * 2 + 1, o.b.x, o.b.y, o.b.z); } tp.needsUpdate = true; t.visible = !fp && n > 2 && hist[0].b.distanceTo(hist[n - 1].b) > 0.12; } };
})();

/* ---- sound ---- */
const SLASH_SCALE = [659, 784, 880, 1047, 1175, 1319, 1568, 1760, 2093, 2349];
function sfxGlyph() { if (!actx) return; const f = SLASH_SCALE[Math.min(slash.note++, SLASH_SCALE.length - 1)]; tone('triangle', f, f, 0.35, 0.05); tone('sine', f * 2, f * 2, 0.5, 0.02, 0.02); }
function sfxDraw() { if (!actx) return; noise(0.22, 'highpass', 2500, 9500, 0.12, 2); tone('sine', 3300, 3520, 0.5, 0.03); }
function sfxSlash(n) { if (!actx) return; noise(0.1, 'highpass', 9000, 2500, 0.4, 1); noise(0.34, 'bandpass', 6200, 700, 0.5, 1.6, 0.02); for (const [f, g] of [[2637, 0.05], [3951, 0.04], [5274, 0.022]]) tone('sine', f, f * 0.995, 0.9, g, 0.02); tone('sine', 130, 40, 0.35, 0.4, 0.03); for (let i = 1; i < n; i++) noise(0.22, 'bandpass', 5600 + i * 500, 900, 0.32, 1.8, 0.02 + i * STROKE_GAP); }
function sfxCut() { if (!actx) return; noise(0.14, 'bandpass', 5200, 900, 0.36, 1.2); noise(0.1, 'lowpass', 900, 120, 0.4, 1, 0.01); tone('triangle', 1760, 620, 0.14, 0.07); }

/* ---- writing ---- */
function slashStart(src) {
  if (!inGame() || player.dead) return; const more = slash.wait > 0 && slash.strokes.length > 0 && slash.strokes.length < MAX_STROKES; if (!more) { slash.strokes = []; slash.t = 0; slash.note = 0; }
  slash.wait = 0; Object.assign(slash, { drawing: true, src, pts: [], len: 0, gLen: 0, last: performance.now(), able: skillCd.slash <= 0 && player.mp >= strokeCost(slash.strokes.length + 1) }); if (slash.able) sfxDraw();
}
function slashAddPoint(x, y, now = performance.now()) {
  if (!slash.drawing) return; const last = slash.pts[slash.pts.length - 1]; 
  const d = last ? Math.hypot(x - last.x, y - last.y) : 0; if (last && d <= 4) return; const D = d / innerHeight, sp = D / Math.max(0.008, (now - slash.last) / 1000), w = last ? last.w + (clamp(1.45 - sp * 0.3, 0.5, 1.4) - last.w) * 0.35 : 1.1; slash.last = now;   // a slow hand presses, a fast one skims
  slash.pts.push({ x, y, w }); if (slash.pts.length > 220) slash.pts.shift(); slash.tx = clamp(x / innerWidth * 2 - 1, -1, 1); slash.ty = clamp(1 - y / innerHeight * 2, -1, 1);
  const X = sx(x), Y = sy(y); if (!last) { ov.add({ x: X, y: Y, type: 3, s0: 0.02, s1: 0.085, life: 0.7, w: 2.4 }); return; } if (!slash.able) return;
  slash.len += D; slash.gLen += D; const a = Math.atan2(last.y - y, x - last.x); if (slash.gLen > 0.1) { slash.gLen = 0; sfxGlyph(); }
  for (let i = 0; i < 1 + D * 22; i++) { const k = Math.random(), v = rand(0.05, 0.45), b = a + Math.PI + rand(-1, 1); ov.add({ x: X - Math.cos(a) * D * k, y: Y - Math.sin(a) * D * k, vx: Math.cos(b) * v, vy: Math.sin(b) * v, g: 0.5, drag: 2, type: 0, s0: rand(0.0015, 0.0035), s1: 0.001, st: rand(2, 6), life: rand(0.2, 0.55), col: Math.random() < 0.3 ? GOLD_SPARK : INK_PAL.body }); }
  if (Math.random() < 0.55) ov.add({ x: X, y: Y, vx: Math.cos(a) * sp * 0.12 + rand(-0.1, 0.1), vy: Math.sin(a) * sp * 0.12 + rand(-0.04, 0.12), g: 0.6, type: 2, id: Math.random(), s0: rand(0.003, 0.012), s1: 0.002, life: rand(0.35, 0.7), col: INK_PAL.body });   // drops flung off the brush
}
function slashRelease(source) {   // the brush lifts: the stroke stays in the air, and the writing waits a moment for the next one
  if (!slash.drawing) return; slash.drawing = false; const pts = slash.pts; slash.pts = []; slash.source = source; const first = !slash.strokes.length;
  if (slash.able && pts.length > 1) { const sm = smoothPath(pts, STROKE_N); if (sm.L > innerHeight * 0.03) slash.strokes.push(sm); }
  if (!slash.strokes.length) return; slash.wait = slash.wait0 = slash.strokes.length >= MAX_STROKES ? 0.08 : WAIT[slash.src] || 0.5; if (first && !slash.able) slash.wait = 0;
}
function distToPolyline(x, y, pts) {
  let best = Infinity;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], dx = b.x - a.x, dy = b.y - a.y, L2 = dx * dx + dy * dy || 1;
    const t = clamp(((x - a.x) * dx + (y - a.y) * dy) / L2, 0, 1);
    best = Math.min(best, Math.hypot(x - (a.x + dx * t), y - (a.y + dy * t)));
  }
  return best;
}
const toScreen = (v) => { const p = v.clone().project(camera); return { x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight, z: p.z }; };
function screenToWorld(x, y, depth) {
  const eye = new THREE.Vector3().setFromMatrixPosition(camera.matrixWorld), far = new THREE.Vector3((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1, 0.99).unproject(camera);   // both from the same matrix: a shaking camera must not bend the ray
  return eye.addScaledVector(far.sub(eye).normalize(), depth);
}

/* ---- the strike ---- */
const INK_SPEED = 62, INK_REACH = 48, inkGo = (t, n = 1) => { const T = 0.40, v0 = 2.2; t = Math.max(0, t - (n - 1) * STROKE_GAP * 0.7); return t < T ? v0 * t + (INK_SPEED - v0) * t * t / (2 * T) : v0 * T + (INK_SPEED - v0) * T / 2 + INK_SPEED * (t - T); }, inkWhen = (d, n) => { let t = 0; while (t < 2.2 && inkGo(t, n) < d) t += 0.008; return t; };
const inside = (x, y, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i].y > y) !== (p[j].y > y) && x < (p[j].x - p[i].x) * (y - p[i].y) / (p[j].y - p[i].y) + p[i].x) c = !c; return c; };
const NUM_ZH = ['', '一', '二', '三', '四', '五', '六', '七', '八'];
function slashStrike() {
  const S = slash.strokes; slash.strokes = []; slash.wait = 0; if (!S.length) return; const L = S.reduce((a, q) => a + q.L, 0), n = S.length; slash.burn = { S, K: linksOf(S), t: 0, soft: true };
  if (L < innerHeight * 0.12 || !inGame() || player.dead || skillCd.slash > 0) return; if (player.mp < strokeCost(n)) { flashMsg = '💤 魔力不足！'; flashMsgUntil = performance.now() + 700; return; }
  player.mp -= strokeCost(n); skillCd.slash = SKILLS[4].cd; slash.burn.soft = false; slash.poseT = 0.65; slash.inkTo = 1; slash.ink = Math.max(slash.ink, 0.8);
  const e = S[n - 1].p[STROKE_N - 1], b = S[n - 1].p[STROKE_N - 8], l = Math.hypot(e.x - b.x, e.y - b.y) || 1; slash.tx = clamp(slash.tx + (e.x - b.x) / l * 0.9, -1.2, 1.2); slash.ty = clamp(slash.ty - (e.y - b.y) / l * 0.9, -1.1, 1.1);   // the arm follows through
  hitStop = Math.max(hitStop, 0.07); for (const a of [0.2, 1.77]) ov.add({ x: sx(e.x), y: sy(e.y), type: 0, s0: 0.012, s1: 0.03, st: 9, life: 0.12, rot: a, col: INK_PAL.core });   // the glint before the cut
  wrote('斬'); slash.kept = S; after(0.07, () => strike(S, L, slash.source));
}
function strike(S, L, source) {
  meetCut();
  camera.updateMatrixWorld(true); const H = innerHeight, W = innerWidth, n = S.length, eye = new THREE.Vector3().setFromMatrixPosition(camera.matrixWorld), q = camera.getWorldQuaternion(new THREE.Quaternion()), R = new THREE.Vector3(1, 0, 0).applyQuaternion(q), U = new THREE.Vector3(0, 1, 0).applyQuaternion(q), F = new THREE.Vector3(0, 0, -1).applyQuaternion(q), tanH = Math.tan(camera.fov * 0.5 * 0.0174533), d0 = eye.distanceTo(PLAYER_POS) + 1.4;
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const s of S) for (const p of s.p) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); } const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, size = 2 * tanH * d0;
  const P0 = eye.clone().addScaledVector(F, d0).addScaledVector(R, (cx / H - W / H / 2) * size).addScaledVector(U, (0.5 - cy / H) * size), ray = P0.clone().sub(eye).normalize(); slash.inkTo = 0; sfxSlash(n);
  // it flies where the middle of the writing points, and leans towards whatever the strokes are written across
  const seen = hittables.filter((h) => h.alive).map((h) => { const c = h.center(new THREE.Vector3()), s = toScreen(c), dist = c.distanceTo(eye); return s.z > 1 || dist > INK_REACH + 6 ? null : { h, c, s, dist, r: h.radius / dist * H * 0.75 + 24 }; }).filter(Boolean), crossed = (o, k, ox, oy) => S.map((s) => { const x = (o.s.x - ox) / k + cx, y = (o.s.y - oy) / k + cy; return distToPolyline(x, y, s.p) < o.r / k || (s.closed && inside(x, y, s.p)); });
  for (const o of seen) o.on = crossed(o, 1, cx, cy); const aim = seen.filter((o) => !o.h.dull && (o.on.some(Boolean) || Math.hypot(o.s.x - cx, o.s.y - cy) < H * 0.2)).sort((a, b) => Math.hypot(a.s.x - cx, a.s.y - cy) + a.dist * 6 - Math.hypot(b.s.x - cx, b.s.y - cy) - b.dist * 6)[0], f = aim ? aim.c.clone().sub(P0).normalize() : ray.clone(); if (!aim && f.y < 0 && fly.h < 1) f.setY(f.y * 0.35).normalize();
  const grow = (go) => size * (1 + go * 0.12), base = 24 + Math.min(L / H, 2.4) * 13, hits = new Set(); let first = true, tear = null;
  const cutThrough = (o, push, dx, dy) => { const w = 2 * tanH * Math.max(1, o.c.clone().sub(eye).dot(F)) / H, out = o.c.clone().sub(eye).normalize(), nn = new THREE.Vector3().crossVectors(push, out).normalize(); if (nn.y < 0) nn.negate(); return { n: nn, T: push.clone(), f: out, off: nn.clone().multiplyScalar(clamp(R.dot(nn) * dx * w - U.dot(nn) * dy * w, -0.4 * o.h.radius, 0.4 * o.h.radius)) }; };   // the plane the stroke draws through a creature, as seen from here
  for (const o of seen) { const go = Math.max(0, o.c.clone().sub(P0).dot(f)), at = toScreen(P0.clone().addScaledVector(f, go)), k = grow(go) / (2 * tanH * Math.max(1, (at.d = P0.clone().addScaledVector(f, go).sub(eye).dot(F)))), on2 = crossed(o, k, at.x, at.y); o.cut = o.on.map((v, i) => v || on2[i]); if (!o.cut.some(Boolean)) continue; hits.add(o.h);
    const t0 = inkWhen(go, n), lead = first; first = false; S.forEach((s, i) => { let j = 0, m = 1e9; const X = (o.s.x - (o.on[i] ? cx : at.x)) / (o.on[i] ? 1 : k) + cx, Y = (o.s.y - (o.on[i] ? cy : at.y)) / (o.on[i] ? 1 : k) + cy; for (let z = 0; z < STROKE_N; z++) { const d = Math.hypot(s.p[z].x - X, s.p[z].y - Y); if (d < m) { m = d; j = z; } } const a = s.p[Math.max(0, j - 5)], b = s.p[Math.min(STROKE_N - 1, j + 5)], ang = Math.atan2(a.y - b.y, b.x - a.x), push = new THREE.Vector3().addScaledVector(R, b.x - a.x).addScaledVector(U, a.y - b.y).normalize();
      delayed(t0 + i * STROKE_GAP, () => cutHit(o.h, ang, push, (n > 1 ? base * (0.42 + 0.5 / n) : base) * (o.cut[i] ? 1 : 0.35), lead && i === 0, i === n - 1, o.cut[i] ? cutThrough(o, push, (s.p[j].x - X) * (o.on[i] ? 1 : k), (s.p[j].y - Y) * (o.on[i] ? 1 : k)) : null));
      if (lead && i === 0) tear = { go, at: o, ang }; }); }
  S.forEach((s, i) => after(i * STROKE_GAP, () => { const a = s.p[0], b = s.p[STROKE_N - 1], l = Math.hypot(b.x - a.x, b.y - a.y), push = new THREE.Vector3().addScaledVector(R, b.x - a.x).addScaledVector(U, a.y - b.y).normalize(); if (l > s.L * 0.93) openCut(sx((a.x + b.x) / 2), sy((a.y + b.y) / 2), Math.atan2(a.y - b.y, b.x - a.x), (n > 1 ? 0.009 : 0.016) * clamp(l / H * 1.6, 0.5, 1.2)); FX.center.copy(P0); punch(push, 0.13, 0.32); FX.roll += (push.dot(R) > 0 ? -1 : 1) * 0.03; addShake(0.2, eye); }));   // a straight stroke also splits the picture
  for (const st of structures) for (const b of st.blocks) { if (b.loose) continue; const p = b.body.translation(), v = tmpC.set(p.x, p.y, p.z), s = toScreen(v), dist = v.distanceTo(eye); if (s.z > 1 || dist > 44) continue; const i = S.findIndex((q) => distToPolyline(s.x, s.y, q.p) < b.half / dist * H * 0.9 + 10); if (i >= 0) delayed(inkWhen(Math.max(0, dist - d0), n) + i * STROKE_GAP, () => { if (!b.loose) loosen(b, f.x * 5 + rand(-2, 2), 3, f.z * 5); }); }   // ruins the writing crosses are cut loose
  flyGlyph(S, cx, cy, P0, f, q, grow, d0, aim, R, tear, L / H); if (coop.on) sendInk(S, cx, cy, P0, f, q, size, aim ? aim.dist - d0 : 15);
  if (fly.h < 1.2 && f.y < 0.25) { const fl = Math.hypot(f.x, f.z) || 1, far = clamp(aim ? aim.dist - d0 : 15, 4, 26), pts = []; for (let i = 0; i < SCAR_N; i++) { const u = i / (SCAR_N - 1), wob = Math.sin(u * 7 + cx) * 0.05 + (i % 2 ? 0.02 : -0.02); pts.push({ x: PLAYER_POS.x + f.x / fl * (1.6 + u * far) - f.z / fl * wob, z: PLAYER_POS.z + f.z / fl * (1.6 + u * far) + f.x / fl * wob, w: Math.min(1, u * 3) * 0.8 }); } after(0.16, () => carve(pts, 0.2, far / 0.34)); }   // the ground splits under it, all the way from the hero's feet
  const hero3 = viewMode === 'third' ? PLAYER_POS : eye; dustKick(hero3.x, hero3.z, 0.5, 5); shockFront(PLAYER_POS.clone().setY(PLAYER_POS.y + 0.5), 9, 0.35);
  for (const s of S) { const p = s.p, m = Math.ceil(40 / n) + 6; for (let i = 0; i < m; i++) { const k = Math.floor(rand(0, STROKE_N - 1)), a = p[k], b = p[k + 1], l = Math.hypot(b.x - a.x, b.y - a.y) || 1, dx = (b.x - a.x) / l, dy = -(b.y - a.y) / l, v = rand(0.3, 1.7), ink = i % 4 === 0; ov.add({ x: sx(a.x), y: sy(a.y), vx: dx * v + rand(-0.25, 0.25), vy: dy * v + rand(-0.25, 0.25), drag: 2.5, g: ink ? 0.9 : 0.35, type: ink ? 2 : 0, id: Math.random(), s0: ink ? rand(0.005, 0.016) : rand(0.002, 0.005), s1: 0.001, st: ink ? 1 : rand(4, 13), life: rand(0.25, 0.7), col: i % 3 ? INK_PAL.body : GOLD_SPARK }); } }
  const el = $('cutin'), zh = `墨刃・${n === 1 ? (S[0].closed ? '圓' : '一閃') : NUM_ZH[n] + '畫'}`; if (cine.t < 0 && !cine.play) { el.style.setProperty('--elem', '#ff2a48'); $('cutName').textContent = zh; $('cutSub').textContent = n > 1 ? `Ink Blade, ${n} strokes` : 'Ink Blade'; el.classList.remove('go', 'quick'); void el.offsetWidth; el.classList.add('go', 'quick'); }
  recoil = 1; charCast(1); flashMsg = `🗡️ ${zh}${hits.size ? `　命中 ${hits.size}` : ''}（${source}）`; flashMsgUntil = performance.now() + 900;
}
const openCut = (x, y, a, amt) => { slash.cuts.unshift({ x, y, a, amt: amt * (calmFlash ? 0.4 : 1), t: 0 }); slash.cuts.length = Math.min(slash.cuts.length, 3); };
function flyGlyph(S, cx, cy, P0, f, q, grow, d0, aim, R, tear, L) {
  const G = glyphs.find((o) => !o.on) || glyphs[0]; G.end?.(); G.on = true; buildGlyph(G, S, cx, cy); const u = G.body.material.uniforms, back = f.clone().negate().applyQuaternion(q.clone().invert()), H = innerHeight, land = clamp(aim ? aim.dist - d0 : 15, 5, 26), rip = Math.min(tear ? tear.go : land, INK_REACH * 0.98); Object.assign(G, { S, cx, cy, n: S.length, riftT: -1 }); let torn = false, gone = 0, t = 0, go = 0, mark = 0, echo = 0.4, carved = false;
  G.end = () => { G.on = false; G.body.visible = false; if (G.rift) G.rift.visible = false; G.riftT = -1; for (const o of G.echoes) { o.t = 9; o.m.visible = false; } if (G.light) freeLight(G.light); G.light = null; G.end = null; }; if ((G.light = getLight())) { G.light.color.setRGB(1, 0.16, 0.2); G.light.distance = 24; }
  G.body.visible = true; G.body.quaternion.copy(q); u.uGone.value = 0; for (const o of G.echoes) { o.t = 9; o.m.visible = false; }
  acts.push((dt) => {
    if (!G.on) return false; t += dt; const g1 = Math.min(inkGo(t, S.length), INK_REACH), step = g1 - go; go = g1; const k = go / INK_REACH, s = grow(go), p = tmpV.copy(P0).addScaledVector(f, go), gy = groundH(p.x, p.z) + s * 0.1; if (p.y < gy) p.y = gy;
    G.body.position.copy(p); G.body.scale.setScalar(s * (1 + 0.12 * Math.exp(-t * 16))); u.uT.value = t; u.uTime.value = t; u.uFat.value = 1.12 + 0.6 * Math.exp(-t * 11) + k * 0.6; u.uEdge.value = smooth01((t - 0.04) / 0.16); u.uBack.value.copy(back).multiplyScalar(Math.min(go * 0.85, 8.5) / s + 0.03); u.uGone.value = clamp((k - 0.62) / 0.38, 0, 1); u.uA.value = 1;
    if (G.light && !torn) { G.light.position.copy(p); G.light.intensity = 55 * (1 - k); }
    if (!torn && go >= rip) { torn = true; const e = S[0].p[STROKE_N - 1], b = S[0].p[0]; openRift(G, p, q, s, tmpA.copy(f).negate(), tear?.at, tear ? tear.ang : Math.atan2(b.y - e.y, e.x - b.x), L); } const open = G.riftT >= 0; if (torn) u.uA.value = Math.max(0, 1 - (gone += dt) * 6);   // the writing goes into the tear it has made
    if (go > echo && k < 0.8) { const o = G.echoes.find((v) => v.t >= v.life); echo += 4.5 + go * 0.2; if (o) { o.t = 0; o.life = 0.3; o.m.visible = true; o.m.position.copy(p); o.m.quaternion.copy(q); o.m.scale.copy(G.body.scale); o.m.material.uniforms.uT.value = 9; o.m.material.uniforms.uFat.value = u.uFat.value; o.m.material.uniforms.uEdge.value = u.uEdge.value; } }   // it leaves its own shape behind, again and again
    for (const o of G.echoes) { if (o.t >= o.life) { o.m.visible = false; continue; } o.t += dt; const e = o.t / o.life, m = o.m.material.uniforms; m.uGone.value = 0.12 + e * 0.88; m.uA.value = 0.85 * (1 - e * e); m.uTime.value += dt; o.m.scale.multiplyScalar(1 + dt * 0.25); }
    for (mark += step; mark > 1.5; mark -= 1.5) { const j = S[Math.floor(Math.random() * S.length)].p[Math.floor(rand(4, STROKE_N - 4))], a = tmpA.set((j.x - cx) / H, (cy - j.y) / H, 0).multiplyScalar(s).applyQuaternion(q).add(p), y = groundH(a.x, a.z); if (a.y < y) continue; worldFX.spawn(a.x, a.y, a.z, -f.x * 4 + rand(-1, 1), rand(-1, 2), -f.z * 4 + rand(-1, 1), rand(0.25, 0.6), rand(0.08, 0.2), INK_PAL.core, INK_PAL.body, -3, 1.5); if (Math.random() < 0.5) puff(a.x, a.y, a.z, -f.x * 2, 0.4, -f.z * 2, { life: rand(0.4, 0.8), s0: 0.08, s1: rand(0.2, 0.45), drag: 4, kind: INK_SMOKE, heat: 0.5, tear: 0.15, floor: false }); if (a.y - y < 2) dustKick(a.x, a.z, rand(0.25, 0.5), 1); }
    if (!carved && go >= land) { carved = true; const fl = Math.hypot(f.x, f.z) || 1, fx = f.x / fl, fz = f.z / fl, w = clamp(s * 0.75, 7, 13); S.forEach((st, i) => delayed(i * STROKE_GAP, () => { const pts = []; for (let z = 0; z < SCAR_N; z++) { const v = st.p[Math.round(z * (STROKE_N - 1) / (SCAR_N - 1))], X = (v.x - cx) / H * w, Z = (cy - v.y) / H * w * 1.5; pts.push({ x: p0.x + -fz * X + fx * Z, z: p0.z + fx * X + fz * Z, w: v.w }); } carve(pts, w * 0.045, 95); const m = pts[SCAR_N >> 1]; dustKick(m.x, m.z, 0.6, 3); spawnDebris(new THREE.Vector3(m.x, groundH(m.x, m.z) + 0.2, m.z), 3, 0.6); })); const p0 = p.clone(); }
    if (k < 1 || open || G.echoes.some((o) => o.t < o.life)) { if (k >= 1) G.body.visible = false; return true; } G.end(); return false;
  });
}
function cutHit(h, ang, push, dmg, first, last, cut) {
  if (!h.body && !h.center) return; const c = h.center(new THREE.Vector3()), big = 1 + Math.min(h.radius, 2.2) * 0.8, beast = !!h.mats, was = h.alive;
  if (h.isWord) h.ang = ang; if (was) { if (beast) h.sever = cut; damageTarget(h, BLADE, dmg, push.clone().setY(Math.max(push.y, 0.2)), last ? 8 : 1.2, c); if (beast) { h.sever = null; if (h.alive && cut) woundBeast(h, cut); } } else if (h.pieces && cut) severAgain(h, cut); sfxCut();
  if (cut) c.add(cut.off); if (cut && !first && was) openSlit(tmpV.copy(c).addScaledVector(cut.f, Math.min(h.radius, 2) * 0.95), ang, 3.2 * big); if (was && !h.alive && beast) slowmo.t = Math.max(slowmo.t, 0.3);   // time to see it come apart
  needles.add(c, ang, 3.6 * big, 0.13 * big, 0.4, INK_PAL); needles.add(tmpV.copy(c).add(tmpA.randomDirection().multiplyScalar(0.3 * big)), ang + rand(-0.12, 0.12), rand(2, 3) * big, 0.05 * big, 0.26, INK_PAL, 0.05);   // the stroke, cut into it at the angle it was written
  starFlash(c, (last ? 2.4 : 1.5) * big, INK_PAL, 0.13); if (last) airShell(c.clone(), 1.5 * big, 0.22); for (let i = 0; i < (was && !h.alive ? 0 : 4); i++) { const s = i % 2 ? 1 : -1, v = rand(3, 8); puff(c.x, c.y, c.z, push.x * v * s, push.y * v * s + 1, push.z * v * s, { life: rand(0.3, 0.6), s0: 0.08, s1: rand(0.12, 0.28) * big, drag: 6, kind: INK_SMOKE, tear: 0.1, heat: 0.9, str: 0.03 }); }
  for (let i = 0; i < 20; i++) { tmpV.randomDirection(); const s = i % 4 ? 1 : -0.7, v = rand(5, 15) * s; worldFX.spawn(c.x, c.y, c.z, push.x * v + tmpV.x * 2.2, push.y * v + tmpV.y * 2.2 + 1.5, push.z * v + tmpV.z * 2.2, rand(0.25, 0.6), rand(0.1, 0.26), INK_PAL.core, i % 3 ? INK_PAL.body : GOLD_SPARK, -9, 1.6); }
  hitStop = Math.max(hitStop, first ? 0.11 : 0.025); addShake(0.25, c); if (first) { impactFrame(c, 0.09, INK_PAL.body); spawnWave(c, 0.7, 0.45, 0.4); }
}

/* ---- every frame ---- */
function updateBlade(rawDt) {
  const s = slash, u = post.uniforms; if (s.drawing && (!inGame() || player.dead)) { s.drawing = false; s.pts = []; s.strokes = []; s.wait = 0; } const tw = (s.drawing && s.able && (s.len > 0.05 || s.strokes.length)) || s.wait > 0 ? 1 : 0; s.t += tw ? rawDt : 0; if (s.poseT > 0) s.poseT -= rawDt;
  for (let i = s.timers.length - 1; i >= 0; i--) { const o = s.timers[i]; o.t -= rawDt; if (o.t <= 0) { s.timers.splice(i, 1); o.fn(); } }
  if (!s.drawing && s.wait > 0 && (s.wait -= rawDt) <= 0) slashStrike();
  const hold = tw && s.t < 1.5 + s.strokes.length * 1.1 ? 1 : 0; s.slow += (hold - s.slow) * (1 - Math.exp(-rawDt * (hold ? 16 : 24))); s.ink += (Math.max(s.inkTo, hold * 0.72) - s.ink) * (1 - Math.exp(-rawDt * (s.inkTo || hold ? 14 : 9))); if (s.ink < 0.004) s.ink = 0;   // the held breath cannot be held forever
  const pose = s.drawing || s.wait > 0 || s.poseT > 0; { const k = 1 - Math.exp(-rawDt * (s.poseT > 0 ? 30 : 18)); s.px += ((pose ? s.tx : 0) - s.px) * k; s.py += ((pose ? s.ty : 0) - s.py) * k; }
  const B = s.burn, heat = s.wait > 0 ? 1 - s.wait / s.wait0 : 0; if (B) { B.t += rawDt; if (B.t > 0.45) s.burn = null; }
  brushes.forEach((b, i) => { b.u.uTime.value += rawDt; const live = i < s.strokes.length ? s.strokes[i] : null; b.m.visible = false; b.u.uK.value = 0; b.u.uA.value = 1;
    if (live) { b.build(live); b.u.uHeat.value = heat * heat; } else if (i === s.strokes.length && s.drawing && s.pts.length > 1) { b.build(Object.assign(smoothPath(s.pts, STROKE_N), { flick: 0.15, closed: false })); b.u.uHeat.value = 0; b.u.uA.value = s.able ? 1 : 0.35; }
    else if (s.burn && !s.strokes.length && !s.drawing && B.S[i]) { b.build(B.S[i], B.soft ? 1 : 1 + Math.exp(-B.t * 14) * 0.5); b.u.uHeat.value = B.soft ? 0 : 1.2; b.u.uK.value = clamp((B.t - (B.soft ? 0 : 0.06)) / (B.soft ? 0.4 : 0.2), 0, 1); } });
  threads.forEach((b, i) => { const S = s.strokes, now = s.drawing && s.pts.length > 3 && i === S.length - 1, live = i < S.length - 1 ? S[i + 1].p : now ? s.pts : null, old = B && !S.length && !s.drawing && B.K[i]; b.m.visible = false; b.u.uTime.value += rawDt; b.u.uK.value = 0; b.u.uA.value = 1; b.u.uHeat.value = heat * heat;
    if (live) b.build(linkPath(S[i], live)); else if (old) { b.build(old); b.u.uHeat.value = B.soft ? 0 : 1.2; b.u.uK.value = clamp((B.t - (B.soft ? 0 : 0.06)) / (B.soft ? 0.4 : 0.2), 0, 1); } });
  sword.update(rawDt, INK_PAL); ov.update(rawDt); needles.update(rawDt);
  for (const o of scars) { if (!o.m.visible) continue; o.t += rawDt; o.mat.uniforms.uHead.value = Math.min(1, o.t / o.dur); o.mat.uniforms.uAge.value = Math.max(0, o.t - 0.6) * 0.8; if (o.t > 4.2) o.m.visible = false; }
  u.uInk.value = s.ink; u.uCutCol.value.set(INK_PAL.hot.r, INK_PAL.hot.g, INK_PAL.hot.b);
  for (let i = 0; i < 3; i++) { const c = s.cuts[i], v = u.uCut.value[i], w = u.uCutW.value[i]; if (!c || (c.t += rawDt) > 0.6) { v.set(0, 0, 1, 0); w.set(0, 0); continue; } v.set(c.x, c.y, Math.cos(c.a), Math.sin(c.a)); const k = clamp((c.t - 0.09) / 0.38, 0, 1); w.set(c.amt * Math.min(1, c.t / 0.035) * (1 - k * k * (3 - 2 * k)), 0.0035 * Math.pow(clamp(1 - c.t / 0.16, 0, 1), 2)); }
  while (s.cuts.length && s.cuts[s.cuts.length - 1].t > 0.6) s.cuts.pop();
}
function clearBlade() { Object.assign(slash, { drawing: false, pts: [], strokes: [], wait: 0, burn: null, inkTo: 0, ink: 0, slow: 0, poseT: 0 }); slash.timers.length = slash.cuts.length = 0; for (const g of glyphs) g.end?.(); for (const b of [...brushes, ...threads]) b.m.visible = false; for (const s of scars) s.m.visible = false; ov.list.length = needles.list.length = 0; clearRifts(); }
