/* ======================= 🌫️ Smoke, fire and dust with real volume ======================= */
// Every puff is a round, lumpy solid: it is lit from one side, dark on the other, glows from inside its creases while hot,
// writes depth (so puffs bite into each other, the ground and the trees) and finally tears open into holes.
// Shapes change on twos (12 drawings a second) like hand-drawn effects animation.
const PUFF_MAX = QUALITY === 'high' ? 1100 : 520, PQ = QUALITY === 'high' ? 1 : 0.6;

// tiling 3D cell noise: round bumps with sharp creases, the shape of billowing smoke. rgb = slope, a = height
const lumpTex = (() => {
  const S = 48, v = new Float32Array(S * S * S), oct = [[3, 0.62], [6, 0.38]];
  for (const [p, w] of oct) {
    const pts = new Float32Array(p * p * p * 3).map(() => Math.random()), id = (i, j, k) => (((k % p + p) % p) * p + (j % p + p) % p) * p + (i % p + p) % p;
    for (let z = 0, o = 0; z < S; z++) for (let y = 0; y < S; y++) for (let x = 0; x < S; x++, o++) {
      const X = x / S * p, Y = y / S * p, Z = z / S * p, xi = Math.floor(X), yi = Math.floor(Y), zi = Math.floor(Z); let best = 9;
      for (let k = -1; k < 2; k++) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const c = id(xi + i, yi + j, zi + k) * 3, dx = xi + i + pts[c] - X, dy = yi + j + pts[c + 1] - Y, dz = zi + k + pts[c + 2] - Z, d = dx * dx + dy * dy + dz * dz; if (d < best) best = d; }
      v[o] += w * Math.max(0, 1 - best * 0.95);
    }
  }
  const d = new Uint8Array(S * S * S * 4), at = (x, y, z) => v[(((z + S) % S) * S + (y + S) % S) * S + (x + S) % S], enc = (g) => clamp(g * S / 2 / 12 * 127 + 128, 0, 255);
  for (let z = 0, o = 0; z < S; z++) for (let y = 0; y < S; y++) for (let x = 0; x < S; x++, o += 4) { d[o] = enc(at(x + 1, y, z) - at(x - 1, y, z)); d[o + 1] = enc(at(x, y + 1, z) - at(x, y - 1, z)); d[o + 2] = enc(at(x, y, z + 1) - at(x, y, z - 1)); d[o + 3] = at(x, y, z) * 255; }
  const t = new THREE.Data3DTexture(d, S, S, S); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t;
})();

// the strongest lights of the moment, shared by the smoke and by the glow in the air (see render.js)
const GLOWS = 3, glowPos = Array.from({ length: GLOWS }, () => new THREE.Vector4()), glowCol = Array.from({ length: GLOWS }, () => new THREE.Vector3());
const puffMat = new THREE.ShaderMaterial({
  uniforms: { tL: { value: lumpTex }, uTime: { value: 0 }, uAmb: { value: 1 }, uSunL: { value: new THREE.Vector3(0.5, 0.78, 0.34).normalize() }, uRim: { value: SUN_DIR }, uRimCol: { value: new THREE.Color(0xff9a5c) },
    uFog: { value: scene.fog.color }, uFogD: { value: scene.fog.density }, uGP: { value: glowPos }, uGC: { value: glowCol } },
  alphaToCoverage: true,
  vertexShader: `
    attribute vec4 iPos, iA; attribute vec3 iLit, iSh, iHot; attribute vec2 iG; attribute vec3 iVel;
    uniform vec3 uSunL, uRim; varying vec2 vP; varying vec3 vC, vLit, vSh, vHot, vL, vR; varying vec4 vA; varying float vS, vG, vQ; varying mat3 vM;
    mat3 rot(vec3 a, float g){ float s = sin(g), c = cos(g), o = 1.0 - c; return mat3(o*a.x*a.x+c, o*a.x*a.y+a.z*s, o*a.z*a.x-a.y*s, o*a.x*a.y-a.z*s, o*a.y*a.y+c, o*a.y*a.z+a.x*s, o*a.z*a.x+a.y*s, o*a.y*a.z-a.x*s, o*a.z*a.z+c); }
    void main(){
      vec4 c = viewMatrix * vec4(iPos.xyz, 1.0); vS = iPos.w; vG = (iPos.y - iG.x) / vS; vQ = iG.y; vA = iA; vLit = iLit; vSh = iSh; vHot = iHot; vP = position.xy * 1.1; vC = c.xyz;
      vec3 ax = normalize(vec3(sin(iA.w * 12.9), cos(iA.w * 7.3) + 0.4, sin(iA.w * 4.1))); mat3 S = rot(ax, iA.w * 9.0 + iA.x * 1.1);   // each puff rolls slowly around its own axis
      vM = S * transpose(mat3(viewMatrix)); vL = S * uSunL; vR = S * uRim;
      vec2 v2 = (viewMatrix * vec4(iVel, 0.0)).xy; float sp = length(v2), st = 1.0 + sp; vec2 u = sp > 1e-3 ? v2 / sp : vec2(1.0, 0.0), w = vec2(-u.y, u.x);   // fast things are drawn out along their path
      vec2 off = u * dot(vP, u) * st + w * dot(vP, w) / sqrt(st); c.xy += off * vS; gl_Position = projectionMatrix * c; }`,
  fragmentShader: `
    precision highp sampler3D;
    #define STEPS ${QUALITY === 'high' ? 7 : 5}
    uniform sampler3D tL; uniform float uTime, uAmb, uFogD; uniform vec3 uFog, uRimCol, uGC[${GLOWS}]; uniform vec4 uGP[${GLOWS}]; uniform mat4 projectionMatrix;
    varying vec2 vP; varying vec3 vC, vLit, vSh, vHot, vL, vR; varying vec4 vA; varying float vS, vG, vQ; varying mat3 vM;
    float aa(float e, float x){ float w = max(fwidth(x), 1e-4) * 0.8; return smoothstep(e - w, e + w, x); }
    void main(){
      float r = length(vP); if (r > 1.09) discard;
      float F = 0.34 * clamp(pow(vS, 0.55), 0.75, 2.6); vec3 sd = vA.w * vec3(3.1, 5.7, 1.9) + vec3(0.0, -uTime * 0.05, 0.0);
      // walk through the lumpy ball from front to back, so bulges really overlap each other
      float zt = sqrt(1.1881 - r * r), st = (zt + 0.25) / float(STEPS), z = zt, f = 1.0, fp = 1.0, fm = 9.0, zh = zt; bool hit = false; vec3 q = vec3(0.0); vec4 a = vec4(0.0);
      for (int i = 0; i <= STEPS; i++) { vec3 p = vec3(vP, z); float l = max(length(p), 0.05); a = texture(tL, (vM * p) / l * F + sd); f = l - (0.36 + 0.78 * a.a);
        if (f < fm) { fm = f; if (!hit) zh = z; } if (f < 0.0) { zh = z + st * clamp(-f / max(fp - f, 1e-3), 0.0, 1.0); hit = true; break; } fp = f; z -= st; }
      vec3 ph = vec3(vP, zh); q = (vM * ph) / max(length(ph), 0.05); vec3 o = q * F + sd; a = texture(tL, o); vec4 b = texture(tL, o * 2.3 + 0.37); b = mix(b, vec4(0.502, 0.502, 0.502, 0.42), smoothstep(0.012, 0.05, fwidth(r))); float d = a.a * 0.72 + b.a * 0.34;
      float body = d * 0.75 + (1.0 - r) * 0.4, edge = hit ? 1.0 : 0.5 - fm / max(fwidth(r) * 1.6, 1e-4), tear = (body - vA.z) / max(fwidth(body), 1e-4) + 0.5;   // holes open at the thin spots first
      float al = clamp(min(edge, tear), 0.0, 1.0); if (vQ < 0.0) al *= -vQ; if (al < 0.03) discard;   // dust is see-through, solid smoke is not
      float R = length(ph); vec3 g = (a.rgb - 0.502) * 24.0 * F * 0.72 + (b.rgb - 0.502) * 24.0 * F * 2.3 * 0.16; g -= q * dot(g, q);
      vec3 n = normalize(q * R - g * 0.9);
      float lit = dot(n, vL) * 0.5 + 0.5; lit = lit * 0.72 + d * 0.5 - 0.12;                                   // bumps catch the light, creases stay dark
      vec3 col = mix(vSh * 0.62, vSh, aa(0.3, lit)); col = mix(col, mix(vSh, vLit, 0.62), aa(0.5, lit)); col = mix(col, vLit, aa(0.72, lit));
      vec3 vp = vC + ph * vS, nv = n * vM;
      if (vQ > 0.5) {   // water: deep body, bright crest, one hard glint
        float up = nv.y * 0.5 + 0.5; col = mix(vSh * 0.5, vSh, aa(0.36, lit)); col = mix(col, vLit, aa(0.62, lit * 0.7 + up * 0.35)); col = mix(col, vec3(0.86, 0.97, 1.02), aa(0.80, d * 0.62 + up * 0.42 - nv.z * 0.10)); col *= mix(0.45, 1.0, uAmb); }                          // n * M = transpose(M) * n: back to view space
      col = col * uAmb + uRimCol * aa(0.62, pow(1.0 - max(nv.z, 0.0), 1.6) * (dot(n, vR) * 0.5 + 0.7)) * 0.42 * uAmb;
      for (int i = 0; i < ${GLOWS}; i++) { vec3 L = uGP[i].xyz - vp; float D2 = dot(L, L), k = dot(nv, L) / sqrt(D2 + 0.01); col += uGC[i] * (vLit * 0.8 + 0.06) * (aa(0.05, k) * 0.45 + aa(0.5, k) * 0.55) * uGP[i].w / (D2 + 14.0) * 0.07; }
      float gy = vG + dot(ph, vec3(viewMatrix[1][0], viewMatrix[1][1], viewMatrix[1][2])); col = mix(vec3(0.045, 0.05, 0.04) * uAmb + col * 0.35, col, smoothstep(0.0, 0.9, gy));   // the foot of the cloud sinks into shadow and grass
      float h = vA.y * 1.55 - d * 0.95 + nv.z * 0.22;                                                          // heat shows in the creases last
      vec3 fire = mix(vHot * vec3(0.16, 0.08, 0.14), vHot * vec3(0.62, 0.45, 0.5), aa(0.30, h)); fire = mix(fire, vHot * vec3(1.15, 1.5, 1.2), aa(0.48, h)); fire = mix(fire, vHot * vec3(1.6, 3.3, 5.0), aa(0.72, h)); fire = mix(fire, vec3(3.4, 3.1, 2.5), aa(1.0, h));   // soot, ember, flame, yellow, white
      col = mix(col, fire, aa(0.17, h));
      float dist = length(vp); col = mix(uFog, col, exp(-dist * dist * uFogD * uFogD));
      vec4 cp = projectionMatrix * vec4(vp, 1.0); gl_FragDepth = clamp(cp.z / cp.w * 0.5 + 0.5, 0.0, 1.0);
      gl_FragColor = vec4(col, al); }`,
});
const puffs = (() => {
  const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 2); g.setAttribute('position', q.attributes.position); g.setIndex(q.index);
  const at = (n, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(PUFF_MAX * k), k).setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; };
  const A = { pos: at('iPos', 4), a: at('iA', 4), lit: at('iLit', 3), sh: at('iSh', 3), hot: at('iHot', 3), g: at('iG', 2), v: at('iVel', 3) };
  const mesh = new THREE.Mesh(g, puffMat); mesh.frustumCulled = false; mesh.renderOrder = 1; scene.add(mesh); g.instanceCount = 0;
  return { g, A, mesh, list: [] };
})();
const SMOKE = {
  fire: { lit: C(0xa88480), sh: C(0x352434), hot: hdr(0xff6a14, 1.6) }, soot: { lit: C(0x64505a), sh: C(0x1a1422), hot: hdr(0xff6a14, 1.6) },
  earth: { lit: C(0xc89a70), sh: C(0x5c3e4c), hot: hdr(0xffa040, 1.2) }, water: { lit: C(0x62b8e0), sh: C(0x1a5c9c), hot: hdr(0x9fe4ff, 1), liq: 1 }, foam: { lit: C(0xeaf6fc), sh: C(0x6c9cc8), hot: hdr(0x9fe4ff, 1) },
  wind: { lit: C(0xd6d2c8), sh: C(0x868c94), hot: hdr(0xdfffee, 1) }, thunder: { lit: C(0xb8a8d8), sh: C(0x2c2248), hot: hdr(0x8a5cff, 1.9) }, frost: { lit: C(0xffffff), sh: C(0x8cb8e6), hot: hdr(0xc8f4ff, 1) },
};
const dirt = (k, x, z) => (k && k !== SMOKE.earth ? k : place.now.dust ? place.now.dust(x, z) : SMOKE.earth);   // dust has the colour of the ground it came from
// o: life, s0 -> s1 (start and end radius), drag, rise, heat, cool (seconds until cold), delay, tear (0..1 of life when it starts to break up), kind
function puff(x, y, z, vx, vy, vz, o) {
  if (puffs.list.length >= PUFF_MAX) { let k = 0, m = -1; for (let i = 0; i < 24; i++) { const j = Math.floor(Math.random() * puffs.list.length), q = puffs.list[j]; if (q.t / q.life > m) { m = q.t / q.life; k = j; } } puffs.list.splice(k, 1); }
  puffs.list.push({ x, y, z, vx, vy, vz, t: -(o.delay || 0), life: o.life || 1.2, s0: o.s0 ?? 0.2, s1: o.s1 ?? 1, grow: o.grow || 5, drag: o.drag ?? 4, rise: o.rise || 0, heat: o.heat || 0, cool: o.cool || 0.4, tear: o.tear ?? 0.45, seed: Math.random() * 6.28, kind: dirt(o.kind, x, z), floor: o.floor !== false, sink: o.sink ?? 0.2, thin: o.thin || 0, str: o.str || 0, orb: o.orb || null });
}
function updatePuffs(dt) {
  const { A, g, list } = puffs; let n = 0; puffMat.uniforms.uTime.value = Math.floor(simT * 12) / 12;
  for (let i = list.length - 1; i >= 0; i--) {
    const p = list[i]; p.t += dt; if (p.t >= p.life) { list[i] = list[list.length - 1]; list.pop(); continue; } if (p.t < 0) continue;
    const k = p.t / p.life, dr = Math.exp(-p.drag * dt); p.vx *= dr; p.vz *= dr; p.vy = p.vy * dr + p.rise * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.orb) { const q = p.orb; q.a += q.w * dt; q.r = Math.max(0.15, q.r + q.dr * dt); p.x = q.x + Math.cos(q.a) * q.r; p.z = q.z + Math.sin(q.a) * q.r; p.y += q.vy * dt; p.vx = -Math.sin(q.a) * q.w * q.r; p.vz = Math.cos(q.a) * q.w * q.r; }
    const s = (p.s0 + (p.s1 - p.s0) * (1 - Math.exp(-p.t * p.grow))) * (1 - 0.25 * k * k); if (p.G === undefined || Math.random() < 0.2) p.G = groundH(p.x, p.z); const G = p.G; if (p.floor && p.y < G + s * p.sink) p.y = G + s * p.sink; A.g.array[n * 2] = G; A.g.array[n * 2 + 1] = p.thin ? -(0.62 - 0.45 * k) : p.kind.liq || 0; const q3 = n * 3, sf = p.str ? p.str : p.orb ? 0.1 : p.kind.liq ? 0.12 : p.thin ? 0.035 : 0.012, sv = Math.hypot(p.vx, p.vy, p.vz) * sf, sc = sf * Math.min(1, 2.4 / Math.max(sv, 1e-3)); A.v.array[q3] = p.vx * sc; A.v.array[q3 + 1] = p.vy * sc; A.v.array[q3 + 2] = p.vz * sc;
    p.s = s; const o4 = n * 4, o3 = n * 3, e = k < p.tear ? 0 : (k - p.tear) / (1 - p.tear);
    A.pos.array[o4] = p.x; A.pos.array[o4 + 1] = p.y; A.pos.array[o4 + 2] = p.z; A.pos.array[o4 + 3] = s;
    A.a.array[o4] = Math.floor(p.t * 12) / 12; A.a.array[o4 + 1] = p.heat * Math.exp(-p.t / p.cool); A.a.array[o4 + 2] = -0.1 + p.thin + e * (1.25 - p.thin); A.a.array[o4 + 3] = p.seed;
    const K = p.kind; A.lit.array[o3] = K.lit.r; A.lit.array[o3 + 1] = K.lit.g; A.lit.array[o3 + 2] = K.lit.b; A.sh.array[o3] = K.sh.r; A.sh.array[o3 + 1] = K.sh.g; A.sh.array[o3 + 2] = K.sh.b; A.hot.array[o3] = K.hot.r; A.hot.array[o3 + 1] = K.hot.g; A.hot.array[o3 + 2] = K.hot.b;
    n++;
  }
  g.instanceCount = n; puffs.mesh.visible = n > 0; for (const k in A) { A[k].needsUpdate = true; }
  puffMat.uniforms.uAmb.value = (1 - 0.68 * FOCUS.k) * place.now.dim;
}
// which lights are strongest right now (view space): they light the smoke and the air around them
const _gl = new THREE.Vector3();
function gatherGlows() {
  const on = lightPool.filter((l) => l.intensity > 0.5 && l !== hero.key).sort((a, b) => b.intensity * (b.distance || 16) - a.intensity * (a.distance || 16));
  for (let i = 0; i < GLOWS; i++) { const l = on[i]; if (!l) { glowPos[i].set(0, 0, 1e4, 0); glowCol[i].set(0, 0, 0); continue; } _gl.copy(l.position).applyMatrix4(camera.matrixWorldInverse); glowPos[i].set(_gl.x, _gl.y, _gl.z, l.intensity); glowCol[i].set(l.color.r, l.color.g, l.color.b); }
}

/* ---- things thrown out of a blast on an arc, each dragging its own tail of smoke ---- */
const streamers = [];
function streamer(pos, vel, size, kind, heat = 1) { const m = stoneMesh(anyRock(), rockMat2); m.scale.setScalar(size * 0.5); m.position.copy(pos); scene.add(m); streamers.push({ m, p: pos.clone(), v: vel.clone(), size, kind, heat, t: 0, acc: 0, sp: rand(4, 11) }); }
function updateStreamers(dt) {
  if (dt <= 0) return;
  for (let i = streamers.length - 1; i >= 0; i--) {
    const s = streamers[i]; s.t += dt; s.v.y -= 13 * dt; s.p.addScaledVector(s.v, dt); s.m.position.copy(s.p); s.m.rotation.x += s.sp * dt; s.m.rotation.y += s.sp * 0.6 * dt; s.acc += s.v.length() * dt;
    const fade = Math.max(0.25, 1 - s.t * 0.55); while (s.acc > s.size * 0.42) { s.acc -= s.size * 0.42; const j = s.size * 0.3; puff(s.p.x - s.v.x * dt * Math.random() + rand(-j, j), s.p.y - s.v.y * dt * Math.random() + rand(-j, j), s.p.z - s.v.z * dt * Math.random() + rand(-j, j), rand(-0.3, 0.3), rand(0, 0.5), rand(-0.3, 0.3), { life: rand(0.45, 1.0), s0: s.size * 0.6 * fade, s1: s.size * rand(0.6, 1.5) * fade, grow: 3, drag: 2, rise: 0.5, heat: s.heat * fade, cool: 0.2, kind: s.kind, tear: 0.25, floor: false }); }
    const gy = groundH(s.p.x, s.p.z); if (s.p.y < gy || s.t > 3) { if (s.p.y < gy) dustKick(s.p.x, s.p.z, s.size * 1.6, 3); scene.remove(s.m); streamers.splice(i, 1); }
  }
}

/* ---- dust ---- */
function dustKick(x, z, s, n = 4, kind = SMOKE.earth) { const y = groundH(x, z); for (let i = 0; i < n; i++) { const a = rand(0, 6.28); puff(x, y + s * 0.2, z, Math.cos(a) * s * rand(1, 3), rand(0.5, 2) * s, Math.sin(a) * s * rand(1, 3), { life: rand(0.7, 1.3), s0: s * 0.2, s1: s * rand(0.5, 0.9), drag: 4, rise: 0.3, kind, tear: 0.1, thin: rand(0.36, 0.52), sink: rand(-0.4, 0.1) }); } }
// a wall of dust racing outward over the ground; the part that comes at the camera is what sells the distance
function dustRing(x, z, R, kind, n) {
  const y = groundH(x, z), cx = camera.position.x - x, cz = camera.position.z - z, cd = Math.hypot(cx, cz), ca = Math.atan2(cz, cx); n = Math.round(n * PQ);
  for (let i = 0; i < n; i++) {
    const a = rand(0, 6.2832), lead = Math.random(), drag = 2.8, s = Math.min(0.9, R * rand(0.03, 0.095)) * (0.5 + lead * 0.6); let d = R * (0.45 + 0.7 * Math.sqrt(lead)) * (1 + 0.16 * Math.sin(a * 3 + x) + 0.1 * Math.sin(a * 7));
    if (Math.cos(a - ca) > 0.8) d = Math.min(d, Math.max(R * 0.3, cd - 5 - rand(0, 4)));   // it rolls up to the lens, not over it

    puff(x + Math.cos(a) * R * 0.15, y + 0.15, z + Math.sin(a) * R * 0.15, Math.cos(a) * d * drag, rand(0.3, 2.2) * Math.sqrt(R) * 0.4, Math.sin(a) * d * drag, { life: rand(0.8, 1.9) * (0.8 + R * 0.035), s0: s * 0.35, s1: s * rand(0.9, 1.7), grow: 2.6, drag, rise: 0.2, kind, tear: rand(0.02, 0.25), thin: rand(0.3, 0.5), sink: rand(-0.4, 0.1) }); }
}

/* ---- shock fronts: a ring that travels through the world. Grass bows as it passes; when it reaches the camera you feel it ---- */
const shockU = { value: [new THREE.Vector4(0, 0, 0, 0), new THREE.Vector4(0, 0, 0, 0)] }, shocks = [];
function shockFront(pos, reach, power) { shocks.push({ x: pos.x, z: pos.z, y: pos.y, r: 0.5, reach, power, t: 0, hit: false }); if (shocks.length > 2) shocks.shift(); }
function updateShocks(dt) {
  for (let i = shocks.length - 1; i >= 0; i--) {
    const s = shocks[i]; s.t += dt; s.r += dt * Math.max(9, 46 * (1 - s.r / s.reach)); const k = 1 - s.r / s.reach; if (k <= 0) { shocks.splice(i, 1); continue; }
    const cx = camera.position.x - s.x, cz = camera.position.z - s.z, d = Math.hypot(cx, cz);
    if (!s.hit && s.r >= d) { s.hit = true; const p = s.power * Math.sqrt(k); shake = Math.min(1, shake + p * 0.9); FX.kick.x += cx / (d || 1) * p * 0.35; FX.kick.z += cz / (d || 1) * p * 0.35; FX.gust.set(cx / (d || 1), 0.25, cz / (d || 1)).multiplyScalar(p * 26);
      if (p > 0.3 && !cineOn()) for (let j = 0; j < 9 * PQ; j++) { const a = rand(-1.2, 1.2), l = 2.4 + rand(0, 3), ux = -cx / (d || 1), uz = -cz / (d || 1), px = camera.position.x + (ux * Math.cos(a) - uz * Math.sin(a)) * l, pz = camera.position.z + (uz * Math.cos(a) + ux * Math.sin(a)) * l; puff(px, groundH(px, pz) + 0.1, pz, -ux * 7 * p, 0.8, -uz * 7 * p, { life: rand(0.5, 0.9), s0: 0.04, s1: rand(0.08, 0.2), drag: 2.5, kind: s.kind || SMOKE.earth, tear: 0.1, thin: 0.45, sink: 0 }); } }
  }
  for (let i = 0; i < 2; i++) { const s = shocks[i]; if (s) shockU.value[i].set(s.x, s.z, s.r, s.power * Math.sqrt(Math.max(0, 1 - s.r / s.reach)) * 1.6); else shockU.value[i].set(0, 0, 0, 0); }
}
// grass and plants: bend away from passing shock fronts, in world space
const bowPatch = (sh) => {
  sh.uniforms.uShock = shockU; sh.vertexShader = 'uniform vec4 uShock[2];\n' + sh.vertexShader.replace('#include <project_vertex>', `
    vec4 mvPosition = vec4(transformed, 1.0);
    #ifdef USE_INSTANCING
    mvPosition = instanceMatrix * mvPosition; float hg = max(0.0, mvPosition.y - instanceMatrix[3].y); vec2 bow = vec2(0.0);
    for (int i = 0; i < 2; i++) { vec2 dd = instanceMatrix[3].xz - uShock[i].xy; float L = length(dd), w = (L - uShock[i].z) / (L > uShock[i].z ? 1.2 : 5.0); bow += dd / max(L, 0.1) * uShock[i].w * exp(-w * w); }
    float bl = min(length(bow), 1.4); mvPosition.xz += bow * hg; mvPosition.y -= hg * bl * 0.45;
    #endif
    mvPosition = modelViewMatrix * mvPosition; gl_Position = projectionMatrix * mvPosition;`);
};

/* ---- a thin shell of squeezed air ---- */
const airMat = new THREE.ShaderMaterial({ ...PREMUL, side: THREE.FrontSide, uniforms: { uA: { value: 1 } }, vertexShader: `varying vec3 vN, vV; void main(){ vN = normalMatrix * normal; vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `uniform float uA; varying vec3 vN, vV; void main(){ float f = 1.0 - abs(dot(normalize(vN), normalize(vV))); float a = (pow(f, 9.0) * 0.5 + pow(f, 3.0) * 0.05) * uA; gl_FragColor = vec4(vec3(0.95, 0.92, 0.9) * a, a * 0.5); }` });
const airShells = [], airGeo = new THREE.SphereGeometry(1, 96, 48);
function airShell(pos, R, dur = 0.35) { const m = new THREE.Mesh(airGeo, airMat.clone()); m.position.copy(pos); m.renderOrder = 6; m.scale.setScalar(0.1); scene.add(m); airShells.push({ m, R, dur, t: 0 }); }
function updateAir(dt) { for (let i = airShells.length - 1; i >= 0; i--) { const a = airShells[i]; a.t += dt; const k = a.t / a.dur; if (k >= 1) { scene.remove(a.m); a.m.material.dispose(); airShells.splice(i, 1); continue; } a.m.scale.setScalar(a.R * easeOut(k)); a.m.material.uniforms.uA.value = (1 - k) * (1 - k); } }

/* ---- lingering fires and smoke after a big hit ---- */
const smoulders = [];
function smoulder(pos, R, kind, life, heat = 0.7) { smoulders.push({ x: pos.x, z: pos.z, R, kind, life, heat, t: 0, acc: 0 }); if (smoulders.length > 5) smoulders.shift(); }
function updateSmoulders(dt) {
  for (let i = smoulders.length - 1; i >= 0; i--) {
    const s = smoulders[i]; s.t += dt; if (s.t > s.life) { smoulders.splice(i, 1); continue; } s.acc += dt * (3 + s.R * 0.5) * PQ * (1 - s.t / s.life * 0.7);
    while (s.acc > 1) { s.acc--; const a = rand(0, 6.28), r = Math.sqrt(Math.random()) * s.R * 0.55, x = s.x + Math.cos(a) * r, z = s.z + Math.sin(a) * r; puff(x, groundH(x, z), z, rand(0.1, 0.5), rand(0.6, 1.4), rand(-0.3, 0.1), { life: rand(1.6, 2.8), s0: s.R * 0.05, s1: s.R * rand(0.1, 0.2), grow: 1.1, drag: 0.4, rise: 0.5, heat: s.heat * (1 - s.t / s.life) * rand(0.5, 1), cool: 0.35, kind: s.kind, tear: 0.2 }); if (s.heat > 0.2 && Math.random() < 0.7) worldFX.spawn(x, groundH(x, z) + 0.2, z, rand(-0.4, 0.8), rand(1.5, 4), rand(-0.4, 0.4), rand(1, 2.2), rand(0.05, 0.11), C(0xffc060), C(0xff3a08), 0.2, 0.3); }
  }
}

/* ---- water does not billow: it is thrown up in heavy sheets, hangs, and comes down as rain ---- */
function splash(pos, R, dir, big) {
  const gy = groundH(pos.x, pos.z), low = pos.y - gy < R, G = 17, side = tmpV2.copy(dir); if (Math.abs(side.y) > 0.6) side.set(0, 0, 0);
  for (let i = 0, n = Math.round((20 + R * 16) * PQ); i < n; i++) {   // a crown that opens outward and a taller jet in the middle
    const a = rand(0, 6.2832), k = Math.random(), jet = i % 5 < 2, h = R * (jet ? 0.5 + 1.5 * k : 0.3 + 0.65 * k), v = Math.sqrt(2 * G * h) * 1.12, o = R * (jet ? rand(0.05, 0.35) : rand(0.6, 1.25)), T = 2 * v / G, s = R * rand(0.06, 0.13) * (jet ? 1.15 - k * 0.5 : 1);
    puff(pos.x + Math.cos(a) * R * 0.18, Math.max(pos.y, gy + 0.1), pos.z + Math.sin(a) * R * 0.18, Math.cos(a) * o / T * 1.9 + side.x * 4, v, Math.sin(a) * o / T * 1.9 + side.z * 4, { life: Math.min(2.1, T * rand(0.6, 0.95)), s0: s * 0.7, s1: s * 1.35, grow: 5, drag: 0.35, rise: -G, kind: SMOKE.water, tear: rand(0.08, 0.3), delay: k * 0.05, sink: -0.5 });
  }
  for (let i = 0, n = Math.round((8 + R * 7) * PQ); i < n; i++) { const d = tmpV.randomDirection(), v = Math.sqrt(R) * rand(5, 9); puff(pos.x, Math.max(pos.y, gy + 0.2), pos.z, d.x * v + side.x * 5, Math.abs(d.y) * v + 3, d.z * v + side.z * 5, { life: rand(0.6, 1.3), s0: R * 0.03, s1: R * rand(0.03, 0.07), drag: 0.3, rise: -G, kind: SMOKE.water, tear: 0.5, sink: -0.5 }); }
  if (low) for (let i = 0, n = Math.round((8 + R * 9) * PQ); i < n; i++) { const a = rand(0, 6.2832), d = R * rand(0.8, 1.7), s = Math.min(0.8, R * rand(0.06, 0.13)); puff(pos.x + Math.cos(a) * R * 0.2, gy, pos.z + Math.sin(a) * R * 0.2, Math.cos(a) * d * 2.6, 0.4, Math.sin(a) * d * 2.6, { life: rand(0.7, 1.4), s0: s * 0.4, s1: s * 1.5, grow: 3, drag: 2.6, kind: i % 3 ? SMOKE.foam : SMOKE.water, tear: 0.15, sink: rand(-0.6, -0.2) }); }
  if (big) for (let i = 0, n = Math.round(R * 3 * PQ); i < n; i++) { const a = rand(0, 6.2832), r = R * rand(0.2, 0.9); puff(pos.x + Math.cos(a) * r, gy + rand(0.2, R * 0.5), pos.z + Math.sin(a) * r, Math.cos(a) * 1.5, rand(0.5, 2), Math.sin(a) * 1.5, { delay: rand(0.1, 0.4), life: rand(1.4, 2.6), s0: R * 0.05, s1: R * rand(0.1, 0.18), grow: 1.5, drag: 1, rise: 0.2, kind: SMOKE.foam, tear: 0.05 }); }
}

/* ---- the blast: flash, fireball, streamers, dust wall, then a column that hangs in the air ---- */
// Distances matter: the flash is instant, the shock front and the sound arrive later the further away it was.
function blast(pos, R, name = 'fire', o = {}) {
  const kind = SMOKE[name], hot = o.heat ?? (name === 'fire' ? 1.15 : name === 'thunder' ? 0.9 : 0), gy = groundH(pos.x, pos.z), low = pos.y - gy < R * 0.9, slow = 0.75 + R * 0.09, drag = 7.5 / (0.7 + R * 0.06);
  const wet = name === 'water', up = o.dir || AXIS_Y, n = wet ? 0 : Math.round(Math.min(48, 16 + R * 5.5) * PQ); if (wet) splash(pos, R, up, R > 3);
  for (let i = 0; i < n; i++) {
    const d = tmpV.randomDirection(); if (low && d.y < -0.1) d.y *= -0.7; if (o.dir) d.lerp(up, 0.35).normalize(); const e = R * Math.cbrt(Math.random()) * 0.74;
    puff(pos.x + d.x * R * 0.12, pos.y + d.y * R * 0.12, pos.z + d.z * R * 0.12, d.x * e * drag, d.y * e * drag, d.z * e * drag, { life: rand(0.75, 1.25) * slow, s0: R * 0.1, s1: R * rand(0.19, 0.34), grow: 10 / slow, drag, rise: 0.9, heat: hot * rand(0.85, 1.1), cool: (0.4 + R * 0.06) * rand(0.7, 1.4), kind: name === 'fire' && i % 3 === 0 ? SMOKE.soot : kind, tear: rand(0.3, 0.5), delay: i < n * 0.4 ? 0 : rand(0, 0.05 * slow) });
  }
  if (low && R > 1 && !wet) dustRing(pos.x, pos.z, R * (o.ring || 2.1), name === 'fire' ? SMOKE.earth : kind, Math.min(120, 34 + R * 15));
  if (R > 1.4 && !o.calm && !wet) for (let i = 0, m = Math.round((2 + R * 0.6) * PQ + 1); i < m; i++) { const a = rand(0, 6.28), e = rand(0.5, 1.15), v = (5 + R * 1.5) * rand(0.7, 1.15); streamer(pos.clone().setY(Math.max(pos.y, gy + 0.3)), new THREE.Vector3(Math.cos(a) * Math.cos(e) * v, Math.sin(e) * v, Math.sin(a) * Math.cos(e) * v), 0.12 + R * 0.05, kind, hot); }
  if (R > 3.5 && !wet) for (let i = 0, m = Math.round(R * 3 * PQ); i < m; i++) { const k = i / m, a = rand(0, 6.28), r = R * (k > 0.6 ? 0.42 : 0.16) * rand(0.3, 1); puff(pos.x + Math.cos(a) * r, gy + R * 0.2, pos.z + Math.sin(a) * r, Math.cos(a) * r * (k > 0.6 ? 0.9 : 0.1), R * (0.45 + k * 1.15) * 1.1, Math.sin(a) * r * (k > 0.6 ? 0.9 : 0.1), { delay: 0.1 + (1 - k) * 0.25, life: rand(2.6, 4), s0: R * 0.16, s1: R * (k > 0.6 ? rand(0.23, 0.36) : rand(0.15, 0.22)), grow: 1.7, drag: 1.1, rise: 0.35, heat: hot * 0.95, cool: 0.55 + k * 0.35, kind: name === 'fire' ? (i % 2 ? kind : SMOKE.soot) : kind, tear: 0.5 }); }
  const dist = pos.distanceTo(camera.position), pal = PAL[name] || PAL.wind;
  starFlash(pos, R * 3.2, pal, 0.1 + R * 0.008); flash(pos.clone().setY(Math.max(pos.y, gy + R * 0.35)), (name === 'fire' || name === 'thunder' ? 95 : 26) * Math.pow(R, 1.35) + 20, 0.35 + R * 0.09, o.light ?? (name === 'fire' ? 0xff9a48 : pal.body.getHex()), 12 + R * 7);
  for (let i = 0, m = (8 + R * 9) * (hot > 0 ? 1 : 0.4) * QF; i < m; i++) { tmpV.randomDirection(); const s = rand(4, 9) * Math.sqrt(R) * 0.9; worldFX.spawn(pos.x, pos.y, pos.z, tmpV.x * s, Math.abs(tmpV.y) * s + 1, tmpV.z * s, rand(0.5, 1.4), rand(0.04, 0.1) * (0.8 + R * 0.08), pal.hot, pal.body, -7, 0.7); }
  if (R > 1.1) shockFront(pos, 9 + R * 5.5, Math.min(1, 0.1 + R * 0.1)); if (R > 2.4) airShell(pos.clone(), R * 2.6, 0.28 + R * 0.02);
  spawnWave(pos, Math.min(1.6, 0.25 + R * 0.16), 0.3 + R * 0.06, 0.4 + R * 0.03);
  if (low && !o.noCrack && R > 0.9 && !wet) spawnCracks(pos.x, pos.z, R * 0.95, pal, 3 + R * 0.5); if (low && R > 3 && !wet) smoulder(pos, R, name === 'fire' ? SMOKE.soot : kind, 3 + R * 0.35, name === 'fire' ? 0.8 : 0);
  return dist / 95;   // seconds until the sound should be heard
}
function updateSmoke(dt) { updateShocks(dt); updateStreamers(dt); updateSmoulders(dt); updateAir(dt); updatePuffs(dt); }
function clearSmoke() { puffs.list.length = 0; for (const s of streamers) scene.remove(s.m); streamers.length = 0; smoulders.length = 0; shocks.length = 0; }
