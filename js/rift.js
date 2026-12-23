/* ======================= 🌌 Rift: the ink blade cuts space itself, and whatever stood there ======================= */
// Where the writing lands, one still moment: a hair of light in the shape of the strokes. Then the picture cracks like glass along it, the
// strokes tear open onto a dark sky full of ink and stars, splinters of the world fly off, and the rift pulls them back in as it closes.
// A creature that dies by the blade comes apart along the very stroke that hit it; one that survives shows the glowing cut, and slips along it for a blink.
const RIFT = { wait: 0.17, hold: 1.45, shut: 0.40, more: 0.32 };   // seconds: the still moment, when it starts to close, how long that takes; more: how much wider it still grows while it is open
const riftOpen = (t) => (t < RIFT.wait ? 0 : easeBack((t - RIFT.wait) / 0.13) * (1 + RIFT.more * smooth01((t - RIFT.wait) / (RIFT.hold - RIFT.wait))) * (1 - smooth01((t - RIFT.hold) / (RIFT.shut * 0.8))));
// Inside is not a pattern but a place: a night with a great moon over mountains of ink, far behind the tear, so it slides against the edges when either moves.
const RIFT_W = 3.0;   // the mesh is this much wider than the opening, for the light that spills out
const riftMat = () => new THREE.ShaderMaterial({ ...PREMUL, uniforms: { tN: { value: noiseTex }, uT: { value: 0 }, uTime: { value: 0 }, uWide: { value: 0.05 }, uH: { value: 720 }, uZ: { value: 1 }, uC: { value: new THREE.Vector2() }, ...palU(INK_PAL) },
  vertexShader: `attribute vec4 aS, aK; uniform float uT, uWide; uniform sampler2D tN; varying vec4 vR;
    float opened(float t){ float a = clamp((t - ${RIFT.wait}) / 0.13, 0.0, 1.0) - 1.0; return t < ${RIFT.wait} ? 0.0 : (1.0 + 2.9 * a * a * a + 1.9 * a * a) * (1.0 + ${RIFT.more} * smoothstep(${RIFT.wait}, ${RIFT.hold}, t)); }
    void main(){ float t = uT - aS.w * ${STROKE_GAP.toFixed(3)}, kind = fract(aS.w); if (aK.y < -0.5 || aS.w > 90.0 || t < 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }   // only the faces of the strokes, not the sheets they drag
      float ends = min(aS.x, 1.0 - aS.x) * 2.0, z = smoothstep(${RIFT.hold.toFixed(2)}, ${(RIFT.hold + RIFT.shut * 0.8).toFixed(2)}, t) * 1.2, keep = kind > 0.2 && kind < 0.3 ? 1.0 - min(z, 1.0) : smoothstep(z - 0.2, z, ends + 0.001) * (1.0 - smoothstep(1.0, 1.2, z)), hair = 1.0 - smoothstep(${(RIFT.hold + RIFT.shut * 0.6).toFixed(2)}, ${(RIFT.hold + RIFT.shut).toFixed(2)}, t);   // it closes like a seam, from both ends to the middle, and leaves a hair of light
      float taper = kind > 0.2 && kind < 0.3 ? 0.8 : pow(max(sin(3.14159 * clamp(aS.x, 0.0, 1.0)), 0.0), 0.95), n = texture2D(tN, vec2(aK.x * 0.022 + aS.w * 0.31, 0.4)).r, thick = kind > 0.5 ? 0.07 : 1.0;
      float w = uWide * thick * (0.055 * min(taper * 4.0, 1.0) * hair + opened(t) * taper * (0.80 + 0.42 * n) * keep); vec2 d = aK.zw / max(length(aK.zw), 1e-5); vR = vec4(aS.x, aS.y * ${RIFT_W.toFixed(1)} * w / uWide, aK.x + aS.w * 3.7, w / uWide);   // divided again for every pixel, or the edge would come out as the teeth of a saw
     
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position + vec3(d * aS.y * w * ${RIFT_W.toFixed(1)}, 0.0), 1.0); }`,
  fragmentShader: `uniform sampler2D tN; uniform float uT, uTime, uH, uZ; uniform vec2 uC; varying vec4 vR; ${CEL_GLSL} float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float stars(vec2 q, float n, float rare, float sz){ vec2 g = q * n, id = floor(g); float r = h2(id), d = length(fract(g) - 0.5 - (vec2(h2(id + 3.1), h2(id + 7.7)) - 0.5) * 0.6); return step(rare, r) * (1.0 - aa(sz * (0.5 + (r - rare) / (1.0 - rare)), d)) * (0.65 + 0.35 * sin(uTime * 7.0 + r * 90.0)); }
    vec3 beyond(vec2 q){   // q: from the middle of the tear, in lengths of the writing
      float y = q.y, cl = texture2D(tN, q * vec2(0.34, 1.25) + vec2(uTime * 0.012, 0.1)).r * 0.65 + texture2D(tN, q * vec2(0.9, 2.6) - vec2(uTime * 0.02, 0.0)).g * 0.35;
      vec3 c = mix(vec3(0.72, 0.13, 0.34), vec3(0.120, 0.035, 0.340), smoothstep(-0.10, -0.01, y + (cl - 0.5) * 0.08)); c = mix(c, vec3(0.012, 0.012, 0.075), smoothstep(-0.03, 0.09, y + (cl - 0.5) * 0.14)); c += vec3(0.06, 0.30, 0.42) * smoothstep(0.05, 0.0, abs(y - 0.075 - (texture2D(tN, vec2(q.x * 0.5 + uTime * 0.02, 0.7)).r - 0.5) * 0.22)) * 0.8;   // dusk under a deep sky, and a slow green light
      c += vec3(2.4, 2.2, 2.6) * (stars(q + 0.31, 34.0, 0.72, 0.13) + stars(q * 0.8 + 0.7, 78.0, 0.80, 0.16) * 0.6) * smoothstep(-0.07, 0.05, y);
      vec2 m = q - vec2(0.045, 0.035); float r = length(m), mr = 0.074; c += vec3(0.60, 0.36, 0.72) * exp(-max(r - mr, 0.0) * 26.0) * 0.6; float cr = texture2D(tN, m * 2.6 + 0.2).r; c = mix(c, mix(vec3(1.95, 1.80, 1.62), vec3(1.30, 1.10, 1.22), aa(0.54, cr)), 1.0 - aa(mr, r)); c = mix(c, vec3(0.34, 0.10, 0.36), aa(0.60, cl) * 0.6 * smoothstep(0.11, 0.0, abs(y - 0.02)));   // cloud drawn across the moon
      for (int i = 0; i < 3; i++) { float k = float(i), x = q.x * (1.0 + k * 0.35) + k * 3.7, rg = (texture2D(tN, vec2(x * 0.42, 0.21 + k * 0.23)).r - 0.5) * 0.34 + (texture2D(tN, vec2(x * 1.9, 0.55 + k * 0.1)).g - 0.5) * 0.06 - 0.030 - k * 0.050, in1 = aa(0.0, rg - y); c = mix(c, mix(vec3(0.150, 0.045, 0.210) / (1.0 + k * 2.2), vec3(0.42, 0.11, 0.27) / (1.0 + k * 1.2), smoothstep(0.0, 0.13, rg - y)), in1); }   // ridge behind ridge, mist at their feet
      return c; }
    void main(){ float Y = vR.y / max(vR.w, 1e-4), s = step(0.0, Y), bite = abs(texture2D(tN, vec2(vR.z * 0.05, s * 0.5 + 0.13)).r - 0.5) * 0.85, e = 1.0 - abs(Y) - bite * 0.36, heat = 1.0 + 1.3 * exp(-max(uT - ${RIFT.wait}, 0.0) * 8.0) + smoothstep(${RIFT.hold.toFixed(2)}, ${(RIFT.hold + RIFT.shut).toFixed(2)}, uT) * 0.9;   // long clean facets, like the edge of broken glass
      float o = max(-e, 0.0), ray = smoothstep(0.45, 0.62, texture2D(tN, vec2(vR.z * 0.075 + uTime * 0.02, s * 0.4 + 0.2)).r), out1 = (exp(-o * 7.0) * 0.50 + ray * exp(-o * 3.2) * 0.42) * smoothstep(1.05, 0.55, o) * min(vR.w * 1.6, 1.0) * smoothstep(0.0, 0.06, min(vR.x, 1.0 - vR.x)); vec3 far = mix(cBody, vec3(0.70, 0.30, 1.40), 0.6) * ray * exp(-o * 1.5) * smoothstep(2.0, 0.9, o) * 0.55 * min(vR.w * 1.6, 1.0) * smoothstep(0.0, 0.10, min(vR.x, 1.0 - vR.x)); vec3 spill = far * heat + mix(cBody, vec3(0.62, 0.34, 1.50), 0.45) * out1 * heat;
      float a = aa(0.0, e); if (a < 0.01) { gl_FragColor = vec4(spill, 0.0); return; }
      vec2 q = (gl_FragCoord.xy / uH - uC) / uZ; q += uC * 0.30; q.x -= 0.27; q.y -= 0.12; vec3 c = beyond(q);
      float wall = s > 0.5 ? 0.27 : 0.11, st = texture2D(tN, vec2(vR.z * 0.16, e * 0.12)).g - 0.5, dp = clamp(e / wall, 0.0, 1.0); vec3 w = mix(cBody * 0.75, vec3(0.055, 0.008, 0.075), smoothstep(0.0, 0.85, dp + st * 0.7)); w += vec3(0.55, 0.20, 0.85) * (1.0 - aa(0.05, abs(st))) * (1.0 - dp) * 0.6;   // the world has a thickness here: more of it shows on the upper side
      c *= 0.55 + 0.45 * smoothstep(0.0, 0.28, e - wall); c = mix(w, c, aa(wall, e)); c = mix(c, vec3(1.15, 0.62, 1.35), (1.0 - aa(0.012, abs(e - wall))) * 0.6); c = mix(cHot * heat, c, aa(0.075, e)); c = mix(cCore * heat, c, aa(0.05, e));
      gl_FragColor = vec4(c * a + spill * (1.0 - a), a); }` });

/* ---- splinters of the world: panes of glass with a lit edge, thrown out by the tear and sucked back when it closes ---- */
const PANE_MAX = 150, panes = (() => {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 0, -0.87, -0.5, 0, 0.87, -0.5, 0], 3)); g.setAttribute('aB', new THREE.Float32BufferAttribute([1, 0, 0, 0, 1, 0, 0, 0, 1], 3)); const at = (n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(PANE_MAX * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }, A = { p: at('iP'), r: at('iR') };
  const mat = new THREE.ShaderMaterial({ ...PREMUL, uniforms: { ...palU(INK_PAL) }, vertexShader: `attribute vec3 aB; attribute vec4 iP, iR; varying vec3 vB; varying vec2 vG;
      void main(){ vB = aB; vec3 p = position; p.y *= 0.55 + iR.z * 1.3; p.x += p.y * (iR.z - 0.5) * 0.9; float c = cos(iR.x), s = sin(iR.x), d = cos(iR.y), e = sin(iR.y); p = vec3(c * p.x - s * p.y, s * p.x + c * p.y, 0.0); vec3 n = vec3(0.0, 0.0, 1.0); p = vec3(d * p.x, p.y, -e * p.x); n = vec3(e, 0.0, d);
        vG = vec2(abs(dot(n, normalize(vec3(0.5, 0.4, 0.75)))), iR.w); gl_Position = projectionMatrix * viewMatrix * vec4(iP.xyz + p * iP.w, 1.0); }`,
    fragmentShader: `varying vec3 vB; varying vec2 vG; ${CEL_GLSL} void main(){ float b = min(vB.x, min(vB.y, vB.z)), rim = 1.0 - aa(0.055, b), gl = aa(0.90, vG.x) + 0.4 * aa(0.55, vG.x) * aa(0.35, vB.x + vB.y * 0.4); vec3 c = mix(vec3(0.10, 0.07, 0.24), vec3(0.62, 0.66, 1.05), min(gl, 1.0)); c = mix(c, mix(cHot, cCore, gl), rim); float a = mix(0.34 + 0.5 * min(gl, 1.0), 1.0, rim) * vG.y; gl_FragColor = vec4(c * a, a); }` });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 10; m.visible = false; scene.add(m); g.instanceCount = 0; const list = [];
  return { list, add(p, dir, size, life) { if (list.length >= PANE_MAX) list.shift(); list.push({ p: p.clone(), d: dir.clone(), size, life, t: 0, a: rand(0, 6.28), b: rand(0, 6.28), wa: rand(-5, 5), wb: rand(-7, 7), s: Math.random() }); },
    update(dt) { let n = 0; for (let i = list.length - 1; i >= 0; i--) { const o = list[i]; o.t += dt; const k = o.t / o.life; if (k >= 1) { list.splice(i, 1); continue; } const out = easeOut(Math.min(1, k * 1.9)) * (1 - Math.pow(clamp((k - 0.58) / 0.42, 0, 1), 2)), w = 1 - k * 0.6; o.a += o.wa * dt * w; o.b += o.wb * dt * w;
      A.p.setXYZW(n, o.p.x + o.d.x * out, o.p.y + o.d.y * out, o.p.z + o.d.z * out, o.size * Math.min(1, k * 14) * (k > 0.8 ? (1 - k) * 5 : 1)); A.r.setXYZW(n, o.a, o.b, o.s, 1); n++; } g.instanceCount = n; m.visible = n > 0; A.p.needsUpdate = A.r.needsUpdate = true; } };
})();

/* ---- short straight tears, for everything else the same stroke runs through ---- */
const slits = Array.from({ length: 6 }, () => { const n = 40, g = new THREE.BufferGeometry(), P = [], S = [], K = [], I = []; for (let i = 0; i < n; i++) for (const e of [-1, 1]) { const u = i / (n - 1); P.push(u - 0.5, 0, 0); S.push(u, e, 0, 0); K.push(u * 26, 0, 0, 1); } for (let i = 0; i < n - 1; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(S, 4)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 4)); g.setIndex(I); const m = new THREE.Mesh(g, riftMat()); m.frustumCulled = false; m.renderOrder = 9; m.visible = false; m.userData.slit = true; scene.add(m); return { m, t: 9 }; });
const _rz = new THREE.Quaternion(), _rp = new THREE.Vector3();
function openSlit(c, ang, len) { const s = slits.reduce((a, b) => (b.t > a.t ? b : a)); s.t = 0; s.m.visible = true; s.m.position.copy(c); s.m.quaternion.copy(camera.quaternion).multiply(_rz.setFromAxisAngle(AXIS_Z, ang)); s.m.scale.setScalar(len); s.m.material.uniforms.uWide.value = 0.10; }

/* ---- the great tear, in the shape that was written ---- */
const crack = { t: 9, p: new THREE.Vector3(), a: 0, len: 0.2, amt: 1, seed: 0 };   // the glass of the picture around it
function sfxStill() { if (!actx) return; tone('sine', 6200, 6100, 0.3, 0.05); noise(0.08, 'highpass', 9000, 7000, 0.2, 1); }
function sfxRift() { if (!actx) return; for (let i = 0; i < 6; i++) noise(0.05 + 0.03 * i, 'highpass', 5200 + i * 700, 2600, 0.24 - i * 0.03, 1, i * 0.028); for (const f of [3136, 4186, 5588]) tone('triangle', f, f * 0.93, 0.5, 0.03, 0.02); tone('sine', 98, 22, 1.5, 0.6); tone('triangle', 55, 31, 1.3, 0.16, 0.05); noise(0.9, 'lowpass', 800, 50, 0.55, 1); noise(1.2, 'bandpass', 180, 900, 0.16, 0.8, 0.2); noise(0.5, 'bandpass', 300, 4200, 0.2, 1.2, RIFT.hold - 0.35); tone('sine', 60, 190, 0.24, 0.24, RIFT.hold - 0.12); }
// G: the writing in flight; p, q, s: where it is, how it is turned, how large; toEye: back towards the camera; at: the point it lands on; ang: the way the stroke runs there
function openRift(G, p, q, s, toEye, at, ang, L) {
  if (!G.rift) { G.rift = new THREE.Mesh(G.g, riftMat()); G.rift.frustumCulled = false; G.rift.renderOrder = 9; scene.add(G.rift); } const m = G.rift, near = at ? -Math.min(at.h.radius, 2) * 0.95 : 0;   // it opens just behind the creature, whose halves then part in front of the stars
  m.position.copy(p).addScaledVector(toEye, near); m.quaternion.copy(q); m.scale.setScalar(s * 1.34); m.visible = true; m.material.uniforms.uWide.value = [0.150, 0.100, 0.078][Math.min(G.n, 3) - 1]; Object.assign(G, { riftT: 0, burst: false, at: (at ? at.c : p).clone().addScaledVector(toEye, near), ang, len: clamp(L / G.n * 0.4, 0.1, 0.4) }); sfxStill();
}
function stepRift(G, dt) {   // in real time: neither the hit-stop nor slow motion holds it up
  if (!(G.riftT >= 0) || !G.rift?.visible) return; G.riftT += dt; const m = G.rift, t = G.riftT, end = RIFT.hold + RIFT.shut + (G.n - 1) * STROKE_GAP;
  if (!G.burst && t >= RIFT.wait) { G.burst = true; riftBurst(G); } if (t >= end) { m.visible = false; closeRift(G); return; }
  const u = m.material.uniforms; u.uT.value = t; if (G.light) { G.light.position.copy(G.at); G.light.color.setRGB(1, 0.34, 0.72); G.light.distance = 42; G.light.intensity = 210 * riftOpen(t); }
  if (t > RIFT.wait && t < RIFT.hold) riftPull(G, dt, t);
  if (Math.random() < dt * 60 && t > 0.2 && t < RIFT.hold) { const e = G.pts[Math.floor(Math.random() * G.pts.length)]; tmpV.randomDirection().multiplyScalar(rand(0.8, 2.2)); worldFX.spawn(e.x + tmpV.x, e.y + tmpV.y, e.z + tmpV.z, -tmpV.x * 2.6, -tmpV.y * 2.6, -tmpV.z * 2.6, 0.36, rand(0.05, 0.13), INK_PAL.core, INK_PAL.body, 0, 0); }   // loose sparks fall in
}
function riftBurst(G) {
  const m = G.rift, S = G.S, H = innerHeight, k = Math.min(1, 2 / G.n + 0.25); m.updateMatrixWorld(true); G.pts = []; for (const st of S) for (let i = 4; i < STROKE_N - 3; i += 5) G.pts.push(new THREE.Vector3((st.p[i].x - G.cx) / H, (G.cy - st.p[i].y) / H, 0).applyMatrix4(m.matrixWorld)); { const a = toScreen(G.at); openCut(sx(a.x), sy(a.y), G.ang, G.n > 1 ? 0.024 : 0.048); }   // and the two sides of the picture part along it
  const back = _rp.set(0, 0, 1).applyQuaternion(m.quaternion).clone(), big = m.scale.x * 0.1;
  for (const st of S) for (let i = 0, n = Math.ceil(46 / G.n) + 5; i < n; i++) { const j = Math.floor(rand(3, STROKE_N - 4)), a = st.p[j - 2], b = st.p[j + 2], l = Math.hypot(b.x - a.x, b.y - a.y) || 1, sd = Math.random() < 0.5 ? -1 : 1, v = rand(0.5, 2.6) * big; const p = tmpA.set((st.p[j].x - G.cx) / H, (G.cy - st.p[j].y) / H, 0).applyMatrix4(m.matrixWorld).clone(), d = tmpB.set((b.y - a.y) / l * sd + rand(-0.5, 0.5), (b.x - a.x) / l * sd + rand(-0.3, 0.6), 0).applyQuaternion(m.quaternion).multiplyScalar(v).addScaledVector(back, rand(-0.1, 1.1) * big); panes.add(p, d, rand(0.07, 0.26) * Math.min(big, 1.4) * (Math.random() < 0.15 ? 1.9 : 1), rand(0.62, 0.98)); }
  const lens = tmpA.copy(camera.position).sub(G.at).normalize().clone(), far = camera.position.distanceTo(G.at); for (let i = 0; i < (calmFlash ? 3 : 12); i++) panes.add(G.pts[Math.floor(Math.random() * G.pts.length)], tmpB.randomDirection().multiplyScalar(far * 0.3).addScaledVector(lens, far * rand(0.45, 0.8)), rand(0.12, 0.34), rand(0.7, 1.05));   // some of the glass flies past the viewer
  for (const e of G.pts) if (Math.random() < 0.3 * k) { tmpV.randomDirection(); puff(e.x, e.y, e.z, tmpV.x * 3, tmpV.y * 3, tmpV.z * 3, { life: rand(0.3, 0.55), s0: 0.06, s1: rand(0.12, 0.28), drag: 5, kind: INK_SMOKE, tear: 0.12, heat: 0.7, floor: false }); }
  Object.assign(crack, { t: 0, a: G.ang, len: G.len, amt: calmFlash ? 0.35 : 1, seed: Math.random() * 40 }); crack.p.copy(G.at); FX.center.copy(G.at); FX.rad = Math.max(FX.rad, calmFlash ? 0.1 : 0.5); spawnWave(G.at, 1.5, 1.2, 0.6); airShell(G.at.clone(), 7, 0.4); addShake(0.95, G.at); hitStop = Math.max(hitStop, 0.06); FX.roll += rand(-1, 1) * 0.03; fovKick = Math.max(fovKick, 0.8); slash.ink = Math.max(slash.ink, 0.55); shockFront(G.at.clone().setY(groundH(G.at.x, G.at.z)), 16, 0.8); if (G.at.y - groundH(G.at.x, G.at.z) < 4) dustRing(G.at.x, G.at.z, 4.5, SMOKE.earth, 22); sfxRift();
}
// While it is open it swallows whatever lies about: earth, grass and petals come off the ground and spiral in, and creatures are dragged towards it
function riftPull(G, dt, t) {
  const c = G.at, g = groundH(c.x, c.z), air = c.y - g; G.pull = (G.pull || 0) + dt * 110 * QF * (air < 7 ? 1 : 0.25);
  for (; G.pull > 1; G.pull--) { const a = rand(0, 6.28), r = rand(2, 10), x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r, to = G.pts[Math.floor(Math.random() * G.pts.length)]; flotsam.add(tmpA.set(x, groundH(x, z) + 0.05, z), to, Math.min(rand(0.5, 1.05), RIFT.hold + 0.24 - t)); }
  if (Math.random() < dt * 26 && air < 7) { const a = rand(0, 6.28), r = rand(2.5, 6), x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r, y = groundH(x, z) + 0.15; puff(x, y, z, (c.x - x) * 1.9, (c.y - y) * 1.3 + 0.5, (c.z - z) * 1.9, { life: rand(0.4, 0.65), s0: 0.10, s1: rand(0.25, 0.5), drag: 1, kind: Math.random() < 0.5 ? INK_SMOKE : SMOKE.earth, tear: 0.12, thin: 0.3 }); }
  for (const h of monsters) { if (!h.alive || !h.body || h.def.boss) continue; const p = h.center(tmpA), dx = c.x - p.x, dz = c.z - p.z, d = Math.hypot(dx, dz); if (d > 9 || d < 0.9) continue; const f = 26 * dt * (1 - d / 10) / d; impulse(h.body, dx * f, 0, dz * f); h.stun = Math.max(h.stun || 0, 0.12); }
}
// and when it shuts, everything it drew in comes back out as one blow
function closeRift(G) {
  const c = G.at, g = groundH(c.x, c.z), low = c.y - g < 4.5, big = G.rift.scale.x; if (G.light) G.light.intensity = 0; G.riftT = -1; starFlash(c, 6.5, INK_PAL, 0.2); needles.add(c, G.ang, Math.min(16, big * 1.7), 0.16, 0.34, INK_PAL); spawnWave(c, -0.9, 0.5, 0.22); spawnWave(c, 1.3, 1.1, 0.55); airShell(c.clone(), 6, 0.34); shockFront(c.clone().setY(g), 15, 0.8); addShake(0.7, c); FX.center.copy(c); punch(AXIS_Y, 0.2, calmFlash ? 0.1 : 0.4); flash(c, 240, 0.28, 0xff8ec0, 30);
  if (low) { dustRing(c.x, c.z, 5, SMOKE.earth, 26); spawnDebris(new THREE.Vector3(c.x, g + 0.3, c.z), 5, 1); } for (let i = 0; i < 44 * QF; i++) { tmpV.randomDirection(); const v = rand(5, 15); worldFX.spawn(c.x, c.y, c.z, tmpV.x * v, tmpV.y * v + 1, tmpV.z * v, rand(0.3, 0.75), rand(0.06, 0.2), INK_PAL.core, i % 3 ? INK_PAL.body : C(0xb48cff), -6, 1.8); } damageArea(BLADE, c, 4, 10, 7); sfxShut();
}
function sfxShut() { if (!actx) return; noise(0.03, 'highpass', 5200, 8800, 0.3, 1); tone('sine', 82, 24, 1.1, 0.55); noise(0.32, 'lowpass', 1200, 70, 0.55, 1); noise(1.2, 'lowpass', 220, 40, 0.26, 1, 0.08); for (const f of [2093, 3136]) tone('triangle', f, f * 0.98, 0.8, 0.02, 0.03); }

/* ---- what is torn off the ground: clods, blades of grass and petals, lit by the rift they fall into ---- */
const FLOT_MAX = 130, flotsam = (() => {
  const src = new THREE.IcosahedronGeometry(1, 0), g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', src.attributes.position); const at = (n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(FLOT_MAX * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }, A = at('iP'), Q = at('iQ'), LV = new THREE.Vector3();
  const mat = new THREE.ShaderMaterial({ uniforms: { uL: { value: LV }, uB: { value: DUSK.scraps.map((c) => new THREE.Vector3(...c)) } }, extensions: { derivatives: true }, vertexShader: `attribute vec4 iP, iQ; varying vec3 vW; varying float vK;   // iP: where, how large; iQ: how it is turned, what it is
      void main(){ vec3 p = position * (iQ.w < 0.5 ? vec3(1.0, 0.75, 0.9) : iQ.w < 1.5 ? vec3(0.16, 2.1, 0.06) : vec3(0.8, 1.1, 0.10)); float a = iQ.x, b = iQ.y; p.xy = mat2(cos(a), sin(a), -sin(a), cos(a)) * p.xy; p.yz = mat2(cos(b), sin(b), -sin(b), cos(b)) * p.yz; vW = iP.xyz + p * iP.w; vK = iQ.w; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }`,
    fragmentShader: `uniform vec3 uL, uB[3]; varying vec3 vW; varying float vK; void main(){ vec3 n = normalize(cross(dFdx(vW), dFdy(vW))), l = uL - vW; float d = length(l), s = dot(n, l / d), near = 1.0 / (1.0 + d * d * 0.06); vec3 b = vK < 0.5 ? uB[0] : vK < 1.5 ? uB[1] : uB[2];
      gl_FragColor = vec4(b * 0.55 + (b + 0.12) * vec3(2.6, 0.9, 2.2) * smoothstep(0.10, 0.16, s) * near + vec3(1.6, 0.8, 1.5) * smoothstep(0.78, 0.82, s) * near * 0.5, 1.0); }` });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 9; m.visible = false; scene.add(m); g.instanceCount = 0; const list = [];
  return { list, mat, light: LV, add(p, to, life) { if (list.length >= FLOT_MAX || life < 0.2) return; const k = Math.random(), kind = k < 0.34 ? 0 : k < 0.72 ? 1 : 2; list.push({ p: p.clone(), to, life, t: 0, kind, size: kind === 0 ? rand(0.05, 0.19) : rand(0.07, 0.13), a: rand(0, 6.28), b: rand(0, 6.28), wa: rand(-9, 9), wb: rand(-9, 9), up: rand(0.5, 2.2), w: rand(0.7, 1.7) }); },
    update(dt) { let n = 0; for (let i = list.length - 1; i >= 0; i--) { const o = list[i]; o.t += dt; const k = o.t / o.life; if (k >= 1) { list.splice(i, 1); continue; } const e = k * k * k, r = 1 - e, w = o.w * e * 1.5, cs = Math.cos(w), sn = Math.sin(w), dx = (o.p.x - o.to.x) * r, dz = (o.p.z - o.to.z) * r; o.a += o.wa * dt * (0.3 + k); o.b += o.wb * dt * (0.3 + k);
      A.setXYZW(n, o.to.x + dx * cs - dz * sn, o.p.y + (o.to.y - o.p.y) * e + o.up * Math.sin(Math.min(1, k * 1.15) * Math.PI) * 0.7, o.to.z + dx * sn + dz * cs, o.size * Math.min(1, k * 8) * (k > 0.86 ? (1 - k) * 7 : 1)); Q.setXYZW(n, o.a, o.b, 0, o.kind); n++; } g.instanceCount = n; m.visible = n > 0; A.needsUpdate = Q.needsUpdate = true; } };
})();
/* ---- night falls while the rift is open: a veil over all that is already drawn. The rift comes after it and keeps its light, and whoever stands before it is a black shape ---- */
const veil = (() => {
  const mat = new THREE.ShaderMaterial({ ...PREMUL, depthTest: false, uniforms: { uA: { value: 0 }, uC: { value: new THREE.Vector2(0.5, 0.5) }, uAsp: { value: 1.78 }, uR: { value: 1 } }, vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy * 2.0, 0.0, 1.0); }`,
    fragmentShader: `uniform float uA, uAsp, uR; uniform vec2 uC; varying vec2 vUv; void main(){ vec2 d = (vUv - uC) * vec2(uAsp, 1.25) / uR; float near = exp(-dot(d, d) * 3.2); gl_FragColor = vec4(vec3(0.010, 0.006, 0.032) * uA + vec3(0.34, 0.07, 0.36) * near * near * uA * 0.55, uA * (1.0 - 0.42 * near)); }` });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat); m.frustumCulled = false; m.renderOrder = 8; m.visible = false; scene.add(m); return { m, u: mat.uniforms, k: 0 };
})();
function updateRifts(dt, rawDt) {
  let dark = 0, G0 = null; for (const G of glyphs) if (G.riftT > RIFT.wait - 0.1 && G.rift?.visible) { const t = G.riftT, k = smooth01((t - RIFT.wait + 0.1) / 0.1) * (1 - smooth01((t - RIFT.hold - 0.12) / (RIFT.shut + 0.1))); if (k > dark) { dark = k; G0 = G; } }
  veil.k += ((calmFlash ? 0.45 : 0.80) * dark - veil.k) * (1 - Math.exp(-rawDt * (dark > 0 ? 30 : 7))); if (veil.k < 0.004) veil.k = 0; veil.m.visible = veil.k > 0; veil.u.uA.value = veil.k; post.uniforms.uVeil.value = veil.k; if (G0) { _rp.copy(G0.at).project(camera); veil.u.uC.value.set(_rp.x * 0.5 + 0.5, _rp.y * 0.5 + 0.5); veil.u.uAsp.value = camera.aspect; veil.u.uR.value = clamp(7 / camera.position.distanceTo(G0.at), 0.35, 1.3); flotsam.light.copy(G0.at); } flotsam.update(rawDt);
  const h = rt.height; panes.update(rawDt); for (const G of glyphs) stepRift(G, rawDt); const place = (m) => { const u = m.material.uniforms; u.uH.value = h; u.uTime.value += rawDt; _rp.copy(m.position).project(camera); u.uC.value.set((_rp.x * 0.5 + 0.5) * camera.aspect, _rp.y * 0.5 + 0.5); u.uZ.value = Math.max(0.1, m.scale.x * (m.userData.slit ? 1.5 : 1) * camera.projectionMatrix.elements[5] * 0.5 / Math.max(0.5, _rp.copy(m.position).applyMatrix4(camera.matrixWorldInverse).z * -1)); };
  for (const G of glyphs) if (G.rift?.visible) place(G.rift);
  for (const s of slits) { if (!s.m.visible) continue; s.t += rawDt; if (s.t >= RIFT.hold + RIFT.shut) { s.m.visible = false; continue; } s.m.material.uniforms.uT.value = s.t; place(s.m); }
  const c = crack, u = post.uniforms; c.t += rawDt; if (c.t > 0.80) { u.uCrack.value.z = 0; return; } _rp.copy(c.p).project(camera); u.uCrack.value.set((_rp.x * 0.5 + 0.5) * camera.aspect, _rp.y * 0.5 + 0.5, _rp.z < 1 ? c.amt * (1 - smooth01((c.t - 0.26) / 0.52)) : 0, 0); u.uCrackD.value.set(Math.cos(c.a), Math.sin(c.a), c.len, c.seed);
}
function clearRifts() { for (const s of slits) { s.m.visible = false; s.t = 9; } panes.list.length = flotsam.list.length = 0; veil.k = 0; veil.m.visible = false; post.uniforms.uVeil.value = 0; crack.t = 9; post.uniforms.uCrack.value.z = 0; }

/* ---- a creature cut in two ---- */
// cut: { n: across the cut, T: along the stroke, f: away from the camera, off: from the creature's middle to the stroke }
const _vq = new THREE.Quaternion(), _vm = new THREE.Matrix4(), _vo = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1);
const cutPlane = (m, i, cut) => { const U = m.mats.U; U.uCP.value[i].copy(m.group.position).add(cut.off); U.uCN.value[i].copy(cut.n); };
function woundBeast(m, cut) { m.wound = { cut, t: 0 }; m.flash = Math.min(m.flash, 0.4); updateWound(m, 0); }
function updateWound(m, dt) {   // still in one piece: the halves slip along the cut and snap back, and the cut glows until it has closed
  const w = m.wound, U = m.mats.U; w.t += dt; cutPlane(m, 0, w.cut); U.uHeat.value.set(Math.max(0, 1 - w.t / 1.3), 0); const k = Math.min(1, w.t / 0.045) * (1 - smooth01((w.t - 0.13) / 0.15)); U.uSlip.value.copy(w.cut.T).multiplyScalar(k * 0.2 * Math.sqrt(m.def.height)); if (w.t > 1.3) { m.wound = null; U.uSlip.value.set(0, 0, 0); }
}
function makePiece(m, a, b, from) {
  const own = { uSide: { value: new THREE.Vector2(a, b) }, uHalf: { value: new THREE.Matrix4() }, uEye: { value: new THREE.Vector3() } }, U = m.mats.U, H = m.def.height, half = (n) => Math.abs(n.y) * H * 0.5 + Math.sqrt(Math.max(0, 1 - n.y * n.y)) * m.def.radius;
  const meshes = [m.mats.body, m.mats.ink].map((src) => { const s = new THREE.SkinnedMesh(m.def.geo, new THREE.ShaderMaterial({ side: src.side, uniforms: { ...src.uniforms, ...own }, vertexShader: src.vertexShader, fragmentShader: src.fragmentShader })); s.bind(m.skel, new THREE.Matrix4()); s.frustumCulled = false; m.model.add(s); return s; });   // the same shader as before the cut, so nothing has to be compiled in the middle of a fight
  const [n0, n1] = U.uCN.value, pivot = U.uCP.value[0].clone().addScaledVector(n0, a * half(n0) * 0.5); if (b) pivot.addScaledVector(n1, b * half(n1) * 0.4);
  const p = { a, b, own, meshes, pivot, pos: new THREE.Vector3(), q: new THREE.Quaternion(), vel: new THREE.Vector3(), axis: new THREE.Vector3(0, 0, 1), rate: 0, low: Math.min(H * 0.24, m.def.radius * 0.9), landed: false }; if (from) { p.pos.copy(from.pos); p.q.copy(from.q); p.vel.copy(from.vel); p.axis.copy(from.axis); p.rate = from.rate; } m.pieces.push(p); return p;
}
const dropPiece = (m, p) => { for (const s of p.meshes) { s.removeFromParent(); s.material.dispose(); } const i = m.pieces.indexOf(p); if (i >= 0) m.pieces.splice(i, 1); };
function severBeast(m, cut) {
  const U = m.mats.U, big = Math.sqrt(m.def.height / 1.7), { n, f } = cut, T = cut.T.clone().multiplyScalar(cut.T.y > 0 ? -1 : 1); m.pieces = []; m.wound = null; cutPlane(m, 0, cut); U.uHeat.value.set(1, 0); U.uSlip.value.set(0, 0, 0); U.uFlash.value = 0; if (m.ice) m.ice.visible = false;
  for (const o of m.model.children) if (o.isSkinnedMesh) o.visible = false; m.body.collider(0)?.setCollisionGroups(0); m.body.setGravityScale(0, true); m.body.setLinvel({ x: 0, y: 0, z: 0 }, true); m.body.setAngvel({ x: 0, y: 0, z: 0 }, true);   // the halves fall by themselves
  for (const s of [1, -1]) {   // the upper half slides down along the cut, the lower one is pushed back; cut upright, they fall open to both sides
    const p = makePiece(m, s, 0), upper = clamp(n.y * s * 1.6, -1, 1), down = Math.max(0, upper); p.vel.copy(n).multiplyScalar(s * (0.8 + 0.7 * (1 - Math.abs(upper)))).addScaledVector(T, down * 2.5 - Math.max(0, -upper) * 0.5).addScaledVector(f, 0.7 + Math.max(0, -upper) * 0.9); p.vel.y = p.vel.y * 0.6 + down * 0.5; p.vel.multiplyScalar(big);
    const h = _vo.set(p.vel.x, 0, p.vel.z); if (h.lengthSq() < 0.01) h.copy(f).setY(0); h.normalize(); p.axis.set(h.z, 0, -h.x); p.rate = (upper > 0 ? 2.1 : 1.1) * rand(0.85, 1.15) / big; }   // each topples the way it is going
}
function severAgain(m, cut) {   // the next stroke of the same writing goes through both halves
  if (m.pieces.length !== 2 || m.deadT > 0.6 || monsters.reduce((a, o) => a + (o.pieces?.length || 0), 0) > 20) return; cutPlane(m, 1, cut); m.mats.U.uHeat.value.y = 1; const big = Math.sqrt(m.def.height / 1.7);
  for (const p of [...m.pieces]) { for (const s of [1, -1]) { const o = makePiece(m, p.a, s, p); o.vel.addScaledVector(cut.n, s * 1.3 * big); o.rate *= rand(0.8, 1.5); } dropPiece(m, p); }
}
function updatePieces(m, dt) {
  const t = m.deadT, U = m.mats.U, go = smooth01((t - 0.05) / 0.32), slow = m.def.boss ? 1.9 : 1; U.uHeat.value.x = Math.max(0.25, 1 - t * 0.55); if (U.uHeat.value.y) U.uHeat.value.y = U.uHeat.value.x; U.uGone.value = clamp((t - 0.9 * slow) / (1.25 * slow), 0, 1); U.uTime.value += dt;
  for (const p of m.pieces) {
    p.vel.y -= 13 * go * go * dt; p.pos.addScaledVector(p.vel, dt * go); if (p.rate) p.q.premultiply(_vq.setFromAxisAngle(p.axis, p.rate * dt * go)); const x = p.pivot.x + p.pos.x, z = p.pivot.z + p.pos.z, y = groundH(x, z) + p.low;
    if (p.pivot.y + p.pos.y < y) { if (!p.landed) { p.landed = true; dustKick(x, z, 0.35 * Math.min(m.def.height, 4) * 0.6, 5); if (m.def.boss) { addShake(0.5, p.pivot); sfxRock(0.8); } } p.pos.y = y - p.pivot.y; p.vel.y = Math.abs(p.vel.y) > 2 ? -p.vel.y * 0.22 : 0; const k = Math.exp(-7 * dt); p.vel.x *= k; p.vel.z *= k; p.rate *= Math.exp(-6 * dt); }
    p.own.uHalf.value.compose(_vo.copy(p.pivot).negate().applyQuaternion(p.q).add(p.pivot).add(p.pos), p.q, ONE); p.own.uEye.value.copy(camera.position).applyMatrix4(_vm.copy(p.own.uHalf.value).invert());
    if (go > 0.1 && t < 1 && Math.random() < dt * 14) { const n = U.uCN.value[0]; tmpV.randomDirection().addScaledVector(n, -tmpV.dot(n)).multiplyScalar(m.def.radius * 0.8); tmpA.copy(U.uCP.value[0]).add(tmpV).applyMatrix4(p.own.uHalf.value); puff(tmpA.x, tmpA.y, tmpA.z, rand(-0.5, 0.5), rand(0, 1), rand(-0.5, 0.5), { life: rand(0.35, 0.7), s0: 0.03, s1: rand(0.05, 0.12) * big3(m), drag: 3, rise: 0.9, kind: INK_SMOKE, heat: 0.4, tear: 0.15 }); }   // ink boils off the cut
  }
}
const big3 = (m) => Math.min(m.def.height, 3) / 1.7;
