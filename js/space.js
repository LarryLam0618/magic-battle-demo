/* ======================= 🖌️ Space: one stroke and you are there, and two paintings you can walk through ======================= */
// 瞬移: the hero lets go of their own outline, a single stroke of the brush crosses the field, and at its far end they are drawn again.
// 傳送門: two hand scrolls, pulled open in the air. Each shows, live, what the other one looks out on. Whoever walks into the picture walks out
// of the other. One scroll is the other one moved, never turned, so the way ahead stays the way ahead and nobody gets dizzy.
const SPACE_PAL = { core: hdr(0xfffaf0, 2.7), hot: hdr(0xffe2a0, 1.7), body: hdr(0xd9a441, 1.15), edge: new THREE.Color(0.020, 0.016, 0.034), smoke: hdr(0x1a1624, 0.6) };
const _s1 = new THREE.Vector3(), _s2 = new THREE.Vector3(), _s3 = new THREE.Vector3();
post.uniforms.tNoise.value = noiseTex;

/* ---- a stroke of the brush in the air: four points it bends between, always broadside to the eye ---- */
const AIR_N = 30, airGeo2 = (() => { const g = new THREE.BufferGeometry(), P = [], B = [], I = []; for (let i = 0; i < AIR_N; i++) for (const s of [-1, 1]) { P.push(0, 0, 0); B.push(i / (AIR_N - 1), s); } for (let i = 0; i < AIR_N - 1; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aB', new THREE.Float32BufferAttribute(B, 2)); g.setIndex(I); return g; })();
const strokeMat = new THREE.ShaderMaterial({ ...PREMUL, uniforms: { tN: { value: noiseTex }, uP0: { value: null }, uP1: { value: null }, uP2: { value: null }, uP3: { value: null }, uW: { value: 0.3 }, uL: { value: 10 }, uGo: { value: 0 }, uK: { value: 0 }, uA: { value: 1 }, uDry: { value: 0.6 }, uSeed: { value: 0 }, ...palU(SPACE_PAL) },
  vertexShader: `attribute vec2 aB; uniform vec3 uP0, uP1, uP2, uP3; uniform float uW, uSeed; varying vec2 vB;
    vec3 bz(float t){ float s = 1.0 - t; return uP0 * s * s * s + uP1 * 3.0 * s * s * t + uP2 * 3.0 * s * t * t + uP3 * t * t * t; }
    void main(){ float u = aB.x; vec3 p = bz(u), T = normalize(bz(min(u + 0.02, 1.0)) - bz(max(u - 0.02, 0.0)) + 1e-5), S = normalize(cross(T, cameraPosition - p) + 1e-5);
      float w = uW * smoothstep(-0.03, 0.10, u) * mix(1.0, 0.30, smoothstep(0.50, 1.0, u)) * (1.0 + 0.16 * sin(u * 9.0 + uSeed) - 0.22 * exp(-pow((u - 0.32) * 7.0, 2.0)));   // pressed down, lifted a little, drawn out
      vB = aB; gl_Position = projectionMatrix * viewMatrix * vec4(p + S * aB.y * w, 1.0); }`,
  fragmentShader: `uniform float uGo, uK, uA, uL, uDry, uSeed; varying vec2 vB; ${INK_GLSL}
    void main(){ float u = vB.x, v = vB.y, L = u * uL + uSeed * 7.0, s1 = uSeed * 5.3;
      float hair = texture2D(tN, vec2(L * 0.010, v * 0.62 + s1)).g, fine = texture2D(tN, vec2(L * 0.022 + 0.3, v * 1.9 + s1)).g, wet = texture2D(tN, vec2(L * 0.05, v * 0.22 + s1)).r;   // hairs of the brush: noise pulled long
      if (u > uGo * 1.16 - 0.16 * hair) discard;   // the hairs do not all arrive together
      float side = 0.86 + (hair - 0.5) * 0.55 + (wet - 0.5) * 0.22 - abs(v), dry = uDry * (0.10 + 0.52 * smoothstep(0.30, 1.0, u) + 0.22 * v * v), h = min(side * 2.4, hair * 0.62 + fine * 0.52 - 0.16 - dry), a = aa(0.0, h);   // run dry: paper shows between the hairs
      float wash = smoothstep(0.0, 0.34, 1.02 - abs(v) + (wet - 0.5) * 0.62) * (0.34 - 0.20 * u) * uDry; float edge = smoothstep(0.10, 0.0, abs(1.02 - abs(v) + (wet - 0.5) * 0.62 - 0.12)) * 0.16;   // water that ran out of the stroke, darker where it stopped
      float g = hair * 0.45 + wet * 0.55, k = uK * 1.3 + uK * (1.0 - u) * 0.30 - 0.05, gone = uK > 0.0 ? smoothstep(k + 0.02, k - 0.02, g) : 0.0, hot = uK > 0.0 ? smoothstep(k + 0.09, k, g) * (1.0 - gone) : 0.0;
      vec3 ink = vec3(0.010, 0.009, 0.020) + vec3(0.075, 0.075, 0.115) * smoothstep(0.62, 0.86, fine) * (1.0 - v * v), c = ink; float al = max(a, clamp(wash + edge, 0.0, 0.5) * (1.0 - uK));
      float thread = smoothstep(0.050, 0.0, abs(v - 0.30 - 0.18 * sin(L * 0.10 + s1))) * smoothstep(0.5, 0.7, fine) + smoothstep(0.035, 0.0, abs(v + 0.36 - 0.14 * sin(L * 0.13 + s1 * 2.0))) * smoothstep(0.55, 0.72, hair); c = mix(c, cHot, clamp(thread, 0.0, 1.0) * a * 0.9);   // two threads of gold dust in the ink
      float tip = smoothstep(0.16, 0.0, uGo - u) * step(uGo, 1.0); c = mix(c, mix(cBody, cCore, tip), tip * a); c = mix(c, cHot, hot * a);
      al *= (1.0 - gone) * uA; if (al < 0.01) discard; gl_FragColor = vec4(c * al, al); }` });
const airStrokes = [];
// o: w half width; draw, hold, fade: seconds; delay; dry 0..1; pal
function airStroke(p0, p1, p2, p3, o = {}) {
  let s = airStrokes.find((v) => !v.on); if (!s) { if (airStrokes.length > 23) return null; const m = new THREE.Mesh(airGeo2, strokeMat.clone()); m.frustumCulled = false; m.renderOrder = 5; scene.add(m); s = { m, u: m.material.uniforms }; s.u.tN.value = noiseTex; airStrokes.push(s); }
  const u = s.u; u.uP0.value = p0.clone(); u.uP1.value = p1.clone(); u.uP2.value = p2.clone(); u.uP3.value = p3.clone(); u.uW.value = o.w ?? 0.3; u.uL.value = (p0.distanceTo(p1) + p1.distanceTo(p2) + p2.distanceTo(p3)) / (o.w ?? 0.3) * 0.5; u.uDry.value = o.dry ?? 0.6; u.uSeed.value = Math.random(); u.uGo.value = u.uK.value = 0; u.uA.value = o.a ?? 1; const P = o.pal || SPACE_PAL; u.cCore.value = P.core; u.cHot.value = P.hot; u.cBody.value = P.body; u.cEdge.value = P.edge;
  Object.assign(s, { on: true, t: -(o.delay || 0), draw: o.draw ?? 0.1, hold: o.hold ?? 0.15, fade: o.fade ?? 0.5, held: !!o.held }); s.m.visible = false; return s;
}
function updateAirStrokes(dt) { for (const s of airStrokes) { if (!s.on) continue; s.t += dt; if (s.t < 0) continue; s.m.visible = true; s.u.uGo.value = Math.min(1.12, s.t / s.draw * 1.12); if (s.held) continue; const k = (s.t - s.draw - s.hold) / s.fade; s.u.uK.value = clamp(k, 0, 1); if (k >= 1) s.on = s.m.visible = false; } }
// a body's worth of brushwork: leaving it is swept along `dir`, arriving it is laid down in three strokes
function inkBody3(p, dir, leaving) {
  const K = hero.k || 1, up = (y) => _s1.copy(p).setY(p.y + y * K).clone(), side = new THREE.Vector3(-dir.z, 0, dir.x), at = (y, a, b) => up(y).addScaledVector(dir, a).addScaledVector(side, b);
  if (leaving) for (const [y, w, l, b] of [[1.38, 0.20, 2.4, 0.05], [0.98, 0.27, 3.0, -0.06], [0.52, 0.17, 2.1, 0.08], [1.62, 0.09, 1.5, -0.10]]) airStroke(at(y, -0.25, b), at(y + 0.12, l * 0.3, b * 2), at(y + 0.05, l * 0.65, b), at(y - 0.03, l, b * 3), { w, draw: 0.07, hold: 0.03, fade: rand(0.24, 0.42), dry: 0.95 });
  else { airStroke(at(1.86, 0, 0.02), at(1.4, -0.10, -0.12), at(0.8, 0.10, 0.06), at(0.02, 0, 0), { w: 0.23, draw: 0.08, hold: 0.04, fade: 0.34, dry: 0.7 }); airStroke(at(1.45, 0, 0.12), at(1.0, 0, 0.45), at(0.5, 0, 0.75), at(0.06, 0, 1.0), { w: 0.13, draw: 0.08, hold: 0.02, fade: 0.3, delay: 0.03, dry: 0.9 }); airStroke(at(1.45, 0, -0.12), at(1.0, 0, -0.45), at(0.5, 0, -0.75), at(0.06, 0, -1.0), { w: 0.15, draw: 0.08, hold: 0.02, fade: 0.3, delay: 0.05, dry: 0.9 }); }
}
function inkSplash(p, R = 1, dir = null) {   // wet ink thrown off, with a glint of gold in it
  for (let i = 0, n = (6 + 8 * R) * PQ; i < n; i++) { const a = rand(0, 6.28), v = rand(0.8, 3.6) * R; puff(p.x + Math.cos(a) * 0.15, p.y + rand(0.1, 1.5), p.z + Math.sin(a) * 0.15, Math.cos(a) * v + (dir ? dir.x * 5 : 0), rand(0.4, 3.4), Math.sin(a) * v + (dir ? dir.z * 5 : 0), { life: rand(0.35, 0.8), s0: 0.03, s1: rand(0.03, 0.10) * Math.sqrt(R), drag: 3.2, rise: -3, kind: SMOKE.ink, tear: 0.12, str: 0.05 }); }
  for (let i = 0; i < 12 * R; i++) { tmpV.randomDirection(); worldFX.spawn(p.x, p.y + rand(0.4, 1.4), p.z, tmpV.x * 4, Math.abs(tmpV.y) * 4, tmpV.z * 4, rand(0.3, 0.7), rand(0.04, 0.10), SPACE_PAL.hot, SPACE_PAL.body, -6, 1.5); }
}

/* ---- the hero is somewhere else now, and so is everything that hangs on them ---- */
function shiftHero(dx, dy, dz) {
  for (const c of hero.cloths) for (const A of [c.p, c.q]) for (let i = 0; i < A.length; i += 3) { A[i] += dx; A[i + 1] += dy; A[i + 2] += dz; } for (const c of hero.cloths) if (c.cx !== undefined) { c.cx += dx; c.cz += dz; }
  for (const t of hero.tails) for (const A of [t.p, t.q]) for (const v of A) { v.x += dx; v.y += dy; v.z += dz; }
  for (const j of vrmState.vrm?.springBoneManager?.joints || []) for (const v of [j._currentTail, j._prevTail]) if (v?.isVector3) { v.x += dx; v.y += dy; v.z += dz; }   // the hair keeps swinging as it did
  for (const s of ['left', 'right']) for (const v of [feet[s].p, feet[s].from, feet[s].at]) { v.x += dx; v.z += dz; }
}
function putHero(x, z) { const dx = x - move.x, dz = z - move.z, dy = groundH(x, z) - groundH(move.x, move.z); move.x = x; move.z = z; move.target += dx; move.was += dx; shiftHero(dx, dy, dz); return _s3.set(dx, dy, dz); }
// the nearest place to (x, z) where somebody can stand. r: how much room they need
function freeSpot(x, z, r = 0.6, edge = 0.8) {
  const F = place.now.field, o = _s2.set(x, 0, z), inside = () => { const dx = o.x - F.x, dz = o.z - F.z, d = Math.hypot(dx, dz); if (d > F.r - edge) { o.x = F.x + dx / d * (F.r - edge); o.z = F.z + dz / d * (F.r - edge); } };
  const out = (X, Z, R) => { const dx = o.x - X, dz = o.z - Z, d = Math.hypot(dx, dz); if (d >= R) return; if (d < 1e-3) { o.x += R; return; } o.x = X + dx / d * R; o.z = Z + dz / d * R; };
  inside(); for (let i = 0; i < 3; i++) { for (const s of place.now.solid) out(s.x, s.z, s.r + r - 0.35); for (const w of walls) { const ax = Math.cos(w.yaw), az = -Math.sin(w.yaw), k = clamp((o.x - w.c.x) * ax + (o.z - w.c.z) * az, -w.W / 2, w.W / 2); out(w.c.x + ax * k, w.c.z + az * k, w.T / 2 + r); } for (const m of monsters) if (m.alive && !m.def.fly) { const p = m.body.translation(); out(p.x, p.z, m.radius + r + 0.5); } if (rival.alive) out(twin.spot.x, twin.spot.z, 1.9); inside(); }
  return o;
}

/* ======================= ⚡ 瞬移: hold to choose the place, let go to be there ======================= */
const HOP = { near: 2.6, far: 15, out: 0.075, in: 0.24 };
const hop = { key: false, hand: false, on: false, k: 0, at: new THREE.Vector3(), t: 0, go: null, glide: new THREE.Vector3(), gk: 0, seen: 0 };
const hopSkill = SKILLS.find((s) => s.key === 'hop'), gateSkill = SKILLS.find((s) => s.key === 'gate');
function hopSpot(out) {
  const P = PLAYER_POS, hit = getAimHit(); let x, z; if (hit) { hit.center(out); const dx = P.x - out.x, dz = P.z - out.z, d = Math.hypot(dx, dz) || 1, r = Math.min(d, hit.radius + 2.0); x = out.x + dx / d * r; z = out.z + dz / d * r; } else { const a = getAimPoint(); x = a.x; z = a.z; }
  const dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz) || 1, r = clamp(d, HOP.near, HOP.far); const s = freeSpot(P.x + dx / d * r, P.z + dz / d * r); return out.set(s.x, groundH(s.x, s.z), s.z);
}
// the landing place: a ring in one breath of the brush, closing while you aim, and one hair of gold standing on it
const landMark = (() => {
  const N = 14, g = new THREE.PlaneGeometry(2, 2, N, N).rotateX(-Math.PI / 2), m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...PREMUL, uniforms: { tN: { value: noiseTex }, uK: { value: 0 }, uTime: { value: 0 }, uFar: { value: 0 }, ...palU(SPACE_PAL) }, vertexShader: 'varying vec2 vP; void main(){ vP = position.xz; vec4 m = modelViewMatrix * vec4(position, 1.0), c = projectionMatrix * m, n = projectionMatrix * vec4(m.xyz - normalize(m.xyz) * min(1.6, length(m.xyz) * 0.3), 1.0); gl_Position = vec4(c.xy, n.z / n.w * c.w, c.w); }',   // over the grass, not under it
   
    fragmentShader: `uniform float uK, uTime, uFar; varying vec2 vP; ${INK_GLSL}
      void main(){ float r = length(vP), a = fract(atan(vP.y, vP.x) / 6.28318 + 0.62 + uTime * 0.05), n = texture2D(tN, vec2(a * 2.0, r * 0.4 + uTime * 0.05)).r - 0.5; if (a > uK * 1.02) discard;
        float w = mix(0.19, 0.07, a) * (1.0 + uFar), v = (r - 0.72 - n * 0.05) / w, h = inkAt(a, v, a * 30.0, 0.9), s = aa(0.06, h); vec3 c = inkBody(a * 30.0, v, h); c = mix(c, cBody, 1.0 - aa(0.42, h)); c = mix(c, cHot, 1.0 - aa(0.24, h));
        float wash = smoothstep(0.72, 0.1, r) * 0.42 * uK * (0.7 + n), dot1 = smoothstep(0.085, 0.06, r) * uK, tick = smoothstep(0.018 * (1.0 + uFar), 0.0, min(abs(vP.x), abs(vP.y))) * smoothstep(0.94, 0.90, r) * smoothstep(0.80, 0.84, r) * uK;
        vec3 o = c * s; float al = s; o = mix(o, vec3(0.012, 0.010, 0.022), wash * (1.0 - al)); al = max(al, wash); o = mix(o, cHot * 1.2, max(dot1, tick)); al = max(al, max(dot1, tick)); if (al < 0.01) discard; gl_FragColor = vec4(o, al); }` }));
  const pole = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), new THREE.ShaderMaterial({ ...PREMUL, uniforms: { uK: { value: 0 }, uTime: { value: 0 }, ...palU(SPACE_PAL) }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; vec4 c = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); vec3 up = (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz; c.xyz += vec3(1.0, 0.0, 0.0) * position.x * (0.10 + 0.006 * -c.z) + up * position.y * 2.6; gl_Position = projectionMatrix * c; }',
    fragmentShader: `uniform float uK, uTime; uniform vec3 cHot, cCore; varying vec2 vUv; void main(){ float x = abs(vUv.x - 0.5) * 2.0, a = (exp(-x * x * 40.0) + exp(-x * x * 5.0) * 0.22) * smoothstep(1.0, 0.25, vUv.y) * uK * (0.75 + 0.25 * sin(uTime * 7.0 - vUv.y * 9.0)); gl_FragColor = vec4(mix(cHot, cCore, exp(-x * x * 60.0)) * a, a * 0.6); }` }));
  m.renderOrder = 2; pole.renderOrder = 6; m.frustumCulled = pole.frustumCulled = false; m.visible = pole.visible = false; scene.add(m, pole); const base = g.attributes.position.array.slice();
  return { m, pole, u: m.material.uniforms, v: pole.material.uniforms, set(p, k, far) {   // it lies on the ground, whatever the ground is like
    const A = g.attributes.position, S = 1.2 + far * 0.7; m.position.copy(p); for (let i = 0; i < A.count; i++) { const x = base[i * 3], z = base[i * 3 + 2]; A.array[i * 3 + 1] = (groundH(p.x + x * S, p.z + z * S) - p.y + 0.07) / S; } A.needsUpdate = true; m.scale.setScalar(S); pole.position.copy(p); this.u.uK.value = this.v.uK.value = k; this.u.uFar.value = far; m.visible = pole.visible = k > 0.01; }, hide() { m.visible = pole.visible = false; } };
})();
let hopLine = null;
const hopAsked = () => (hop.key || hop.hand) && inGame() && !player.dead && !cineOn() && !hop.go;
function hopGo(source) {
  if (!inGame() || player.dead || cineOn() || hop.go || skillCd.hop > 0) return false; if (player.mp < hopSkill.cost) { tell('魔力不足！', 700); return false; }
  if (hop.seen < 0.04) hopSpot(hop.at); player.mp -= hopSkill.cost; skillCd.hop = hopSkill.cd; const to = hop.at.clone(), from = PLAYER_POS.clone(); to.y += fly.h; const dir = to.clone().sub(from).setY(0).normalize(); hop.go = { t: 0, to, dir, done: false }; move.iframe = Math.max(move.iframe, 0.42); move.perfect = false; if (dir.x || dir.z) sawDodge(dir.x, dir.z);
  hopFrom(from, to, dir); if (coop.on) mail('hop', to.x, to.z); punch(dir, 0.05, calmFlash ? 0 : 0.55); FX.center.copy(to).setY(to.y + 1.2); fovKick = Math.max(fovKick, 0.9); tell(`瞬移（${source}）`, 600); return true;
}
function hopFrom(from, to, dir) {   // seen by both players
  const a = from.clone().setY(from.y + 1.05), b = to.clone().setY(to.y + 1.05), L = a.distanceTo(b), side = new THREE.Vector3(-dir.z, 0, dir.x), s = Math.random() < 0.5 ? -1 : 1;
  inkBody3(from, dir, true); inkSplash(from, 0.8, dir); airStroke(a, a.clone().lerp(b, 0.3).addScaledVector(side, s * L * 0.05).setY(a.y + 0.25), a.clone().lerp(b, 0.7).addScaledVector(side, -s * L * 0.04).setY(b.y + 0.1), b, { w: 0.52, draw: 0.11, hold: 0.06, fade: 0.66, dry: 0.9 });
  if (actx) { noise(0.13, 'highpass', 1800, 7000, 0.26, 1.1); noise(0.20, 'bandpass', 900, 2600, 0.20, 1.6, 0.02); tone('triangle', 1320, 2640, 0.10, 0.06); }
}
function hopTo(to, dir) { inkBody3(to, dir, false); inkSplash(to, 0.9); if (to.y - groundH(to.x, to.z) < 0.6) { spawnRing(to.clone().setY(to.y + 0.1), AXIS_Y, 3.4, 0.35, 0xffdf9a); dustKick(to.x, to.z, 0.5, 6); if (rival.on) seaRing(to.x, to.z, 1); } if (actx) { noise(0.14, 'lowpass', 900, 120, 0.34, 1); tone('sine', 150, 52, 0.18, 0.22); tone('triangle', 1760, 1175, 0.22, 0.05, 0.02); } }
function updateHop(raw) {
  const ask = hopAsked(); if (ask && !hop.on) { hop.on = true; hop.seen = 0; } if (!ask && hop.on) hop.on = false;
  if (hop.on) { hop.seen += raw; hopSpot(_s3); if (hop.k < 0.05) hop.at.copy(_s3); else hop.at.lerp(_s3, 1 - Math.exp(-raw * 16)); hop.at.y = groundH(hop.at.x, hop.at.z); }
  hop.k += ((hop.on ? 1 : 0) - hop.k) * (1 - Math.exp(-raw * (hop.on ? 9 : 16))); const ready = skillCd.hop <= 0 && player.mp >= hopSkill.cost; landMark.u.uTime.value = landMark.v.uTime.value = performance.now() * 0.001;
  if (hop.k > 0.02 && !cineOn()) landMark.set(hop.at, hop.k * (ready ? 1 : 0.35), clamp(hop.at.distanceTo(camera.position) / 22 - 0.25, 0, 0.6)); else landMark.hide();
  // one thread of ink from the hand to the place
  if (hop.on && hop.k > 0.1 && ready) { if (!hopLine) hopLine = airStroke(PLAYER_POS, PLAYER_POS, hop.at, hop.at, { w: 0.030, draw: 0.12, held: true, dry: 0.5 }); if (hopLine) { const u = hopLine.u, o = spellOrigin(); u.uP0.value.copy(o); u.uP3.value.copy(hop.at).y += 0.12; const h = 0.6 + o.distanceTo(hop.at) * 0.10; u.uP1.value.lerpVectors(o, u.uP3.value, 0.33).y += h; u.uP2.value.lerpVectors(o, u.uP3.value, 0.75).y += h; u.uL.value = 60; } }
  else if (hopLine) { hopLine.held = false; hopLine.t = hopLine.draw + hopLine.hold; hopLine.fade = 0.16; hopLine = null; }
  const G = hop.go; if (G) {
    G.t += raw; if (!G.done) { ANI.gone.value = Math.min(1, G.t / HOP.out); if (G.t >= HOP.out) { G.done = true; const d = putHero(G.to.x, G.to.z); hop.glide.copy(d).negate(); hop.gk = 1; move.vx = G.dir.x * 3; move.vz = G.dir.z * 3; hopTo(G.to, G.dir); } }
    else { const k = (G.t - HOP.out) / HOP.in; ANI.gone.value = 1 - smooth01(k); if (k >= 1) { ANI.gone.value = 0; hop.go = null; } }
  }
  if (hop.gk > 0) hop.gk = Math.max(0, hop.gk - raw / 0.20);
}
// the eye follows the brush: it does not cut, it runs after the stroke
function glideCamera() { if (hop.gk <= 0) return; const e = hop.gk * hop.gk * (3 - 2 * hop.gk); camera.position.addScaledVector(hop.glide, e * e); }
function clearHop() { hop.go = null; hop.gk = 0; hop.on = hop.hand = false; hop.k = 0; ANI.gone.value = 0; landMark.hide(); for (const s of airStrokes) s.on = s.m.visible = false; hopLine = null; }

/* ======================= 🚪 傳送門: two scrolls ======================= */
const GATE = { w: 1.32, h: 3.34, low: 0.17, top: 0.24, life: 15, open: 0.55, shut: 0.40 };   // w: half the width of the picture; low, top: the silk under and over it
const gates = [], GATE_PX = QUALITY === 'high' ? [1152, 864] : [896, 672];
// 「此岸」 and 「彼岸」, this shore and the other one, with the seal of whoever painted them
const gateSign = (text) => { const c = document.createElement('canvas'); c.width = 128; c.height = 384; const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#f00'; g.font = '700 104px "Kaiti TC","STKaiti","BiauKai","DFKai-SB","KaiTi","Songti TC",serif'; [...text].forEach((ch, i) => g.fillText(ch, 64, 66 + i * 112)); g.fillStyle = '#0f0'; g.beginPath(); g.roundRect(34, 262, 60, 60, 7); g.fill(); g.globalCompositeOperation = 'destination-out'; g.font = '700 25px "Songti TC","Noto Serif TC",serif'; g.fillText('執筆', 64, 280); g.fillText('之印', 64, 305); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; };
const GATE_VS = `uniform float uTime; varying vec2 vL; varying vec3 vW; void main(){ vL = position.xy; vec3 p = position; p.z += (sin(p.x * 2.4 + uTime * 1.3) * 0.022 + sin(p.y * 1.7 - uTime * 0.9) * 0.014); vec4 w = modelMatrix * vec4(p, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const GATE_FS = `uniform sampler2D tView, tN, tB, tSign; uniform mat4 uVP; uniform vec3 uShift, uKey; uniform vec2 uUv; uniform float uTime, uHalf, uLive, uClear, uWide, uHeat; varying vec2 vL; varying vec3 vW;
  float aa(float e, float x){ float w = max(fwidth(x), 1e-4) * 0.8; return smoothstep(e - w, e + w, x); }
  void main(){ float hx = uHalf - abs(vL.x); if (hx < 0.0) discard; float y0 = ${GATE.low.toFixed(3)}, y1 = ${(GATE.h - GATE.top).toFixed(3)}; vec2 p = vL; if (!gl_FrontFacing) p.x = -p.x;
    float n = texture2D(tN, p * 0.31 + 0.1).r, n2 = texture2D(tN, p * 1.35 + 0.3).g, b = texture2D(tB, p * 0.7).b;
    if (uWide > 0.0 && n * 0.6 + n2 * 0.4 < uWide * 1.1) discard;
    if (vL.y < y0 || vL.y > y1) {   // silk: small lozenges of gold on indigo, between two gold lines
      float yy = vL.y < y0 ? vL.y / y0 : (vL.y - y1) / ${GATE.top.toFixed(3)}; vec2 q = vec2(p.x, vL.y < y0 ? vL.y : vL.y - y1) * 13.0; vec2 c = abs(fract(vec2(q.x + q.y, q.x - q.y) * 0.5) - 0.5); float loz = aa(0.40, max(c.x, c.y)) + (1.0 - aa(0.075, length(c))), line = 1.0 - aa(0.085, min(yy, 1.0 - yy));
      vec3 s = vec3(0.030, 0.036, 0.095) * (0.8 + b * 0.5) * (0.85 + 0.3 * sin(p.x * 60.0) * 0.2); s = mix(s, vec3(0.62, 0.41, 0.13), clamp(loz * 0.55 + line, 0.0, 1.0)); gl_FragColor = vec4(s * uKey, 1.0); return; }
    if (uClear > 0.5) discard;   // the eye stands behind the picture, the hero before it: only the frame is left
    float e = min(hx, min(vL.y - y0, y1 - vL.y)), in0 = e + (n - 0.5) * 0.46 + (n2 - 0.5) * 0.13, wash = smoothstep(0.05, 0.13, in0);   // where the painting begins, a wet uneven edge on bare paper
    vec3 d = normalize(vW - cameraPosition); vec2 rip = (vec2(n, n2) - 0.5) * (0.010 + 0.05 * (1.0 - uLive)); vec4 q = uVP * vec4(vW + d * 9.0 + uShift, 1.0); vec2 uv = q.xy / q.w * 0.5 + 0.5 + rip * smoothstep(0.55, 0.1, e); vec4 s = texture2D(tView, clamp(uv, 0.004, 0.996) * uUv);
    vec3 paper = vec3(0.80, 0.735, 0.62) * uKey * (0.90 + 0.22 * b + 0.10 * n2); float lum = dot(min(s.rgb, vec3(1.0)), vec3(0.3, 0.59, 0.11)); vec3 ink = paper * mix(0.06, 1.0, smoothstep(0.01, 0.50, lum + (b - 0.5) * 0.12));
    float come = smoothstep(0.0, 1.0, uLive * 1.9 - 0.9 * (length(vec2(vL.x, vL.y - 1.5)) / 2.1) - 0.25 * n); vec3 v = mix(ink, s.rgb * 1.10, come); float pool = smoothstep(0.02, 0.10, in0) * smoothstep(0.24, 0.11, in0); v *= 1.0 - 0.72 * pool;   // first the drawing, then its colours; pigment gathers at the edge of the wash
    vec3 c = mix(paper, v, wash); float al = mix(1.0, mix(1.0, s.a, come), smoothstep(0.10, 0.22, in0));
    vec2 sg = vec2((p.x - (uHalf - 0.36)) / 0.26 + 0.5, (vL.y - 2.02) / 0.78); if (sg.x > 0.0 && sg.x < 1.0 && sg.y > 0.0 && sg.y < 1.0) { vec4 t = texture2D(tSign, sg); float hi = max(t.r, t.g) * t.a; float pl = smoothstep(0.02, 0.10, min(min(sg.x, 1.0 - sg.x) * 0.26, min(sg.y, 1.0 - sg.y) * 0.78) + (n2 - 0.5) * 0.05); c = mix(c, paper, pl * 0.82); al = mix(al, 1.0, pl); c = mix(c, t.g > t.r ? vec3(0.66, 0.035, 0.022) * uKey : vec3(0.012, 0.010, 0.020), hi); al = max(al, hi); }
    float rim = exp(-hx * 26.0) + exp(-abs(e - 0.012) * 90.0) * 0.6; c += vec3(1.25, 0.82, 0.34) * rim * (0.35 + uHeat * 2.4); c += vec3(2.2, 1.9, 1.4) * uHeat * smoothstep(0.5, 0.0, e) * 0.5;
    gl_FragColor = vec4(c, al); }`;
let gateParts = null;
function gateKit() {
  if (gateParts) return gateParts; const still = true, lac = aniToon(0x1b1418, { still }), gold = aniToon(0xd6a245, { metal: true, still }), paper = aniToon(0xe6d8bc, { side: THREE.DoubleSide, still }), silk = aniToon(0x232a58, { still }), ink = new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normal * 0.012, 1.0); }', fragmentShader: 'void main(){ gl_FragColor = vec4(0.010, 0.008, 0.018, 1.0); }' });
  const rod = new THREE.CylinderGeometry(0.050, 0.050, GATE.h + 0.34, 14).translate(0, GATE.h / 2 + 0.03, 0), roll = new THREE.CylinderGeometry(1, 1, GATE.h, 22, 1).translate(0, GATE.h / 2, 0), P = [[0, 0.16], [0.075, 0.15], [0.090, 0.10], [0.060, 0.055], [0.085, 0.02], [0.080, -0.03], [0.050, -0.05]].map(([x, y]) => new THREE.Vector2(x, y)), cap = new THREE.LatheGeometry(P.reverse(), 16), band = new THREE.CylinderGeometry(1.02, 1.02, 0.055, 22, 1, true);
  return (gateParts = { lac, gold, paper, silk, ink, rod, roll, cap, band, face: new THREE.PlaneGeometry(GATE.w * 2, GATE.h, 24, 6).translate(0, GATE.h / 2, 0) });
}
// one scroll: two rollers, and the picture between them
function newGate(text) {
  const K = gateKit(), g = new THREE.Group(), mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, blending: THREE.NoBlending, vertexShader: GATE_VS, fragmentShader: GATE_FS, uniforms: { tView: { value: null }, tN: { value: noiseTex }, tB: { value: brushTex }, tSign: { value: gateSign(text) }, uVP: { value: new THREE.Matrix4() }, uShift: { value: new THREE.Vector3() }, uKey: ANI.key, uUv: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 }, uHalf: { value: 0 }, uLive: { value: 0 }, uClear: { value: 0 }, uWide: { value: 0 }, uHeat: { value: 0 } } }), face = new THREE.Mesh(K.face, mat); face.frustumCulled = false; g.add(face);
  const rolls = [-1, 1].map((s) => { const r = new THREE.Group(), add = (geo, m, y = 0, sx = 1, sy = 1, line = true) => { const o = new THREE.Mesh(geo, m); o.position.y = y; o.scale.set(sx, sy, sx); o.castShadow = geo !== K.band; r.add(o); if (line) { const l = new THREE.Mesh(geo, K.ink); l.position.y = y; l.scale.copy(o.scale); r.add(l); } return o; };
    add(K.rod, K.lac); add(K.cap, K.gold, GATE.h + 0.20); add(K.cap, K.gold, -0.14, 1, -1, false).visible = false; const paper = new THREE.Group(); r.add(paper); const p1 = new THREE.Mesh(K.roll, K.paper), p2 = new THREE.Mesh(K.roll, K.ink); p1.castShadow = true; paper.add(p1, p2); for (const [y, m] of [[0.03, K.gold], [0.14, K.gold], [0.085, K.silk], [GATE.h - 0.03, K.gold], [GATE.h - 0.21, K.gold], [GATE.h - 0.12, K.silk]]) { const b = new THREE.Mesh(K.band, m); b.position.y = y; if (m === K.silk) b.scale.y = 1.6; else b.scale.y = 0.34; paper.add(b); }
    g.add(r); return { r, paper, s }; });
  g.visible = false; scene.add(g); return { g, face, u: mat.uniforms, rolls, pos: new THREE.Vector3(), rt: null, seenN: -99, area: 0, wide: 0 };
}
function newPair() { const p = { on: false, mine: true, t: 0, k: 0, shut: 0, pull: 0, yaw: 0, f: new THREE.Vector3(), r: new THREE.Vector3(), T: new THREE.Vector3(), d: [newGate('此岸'), newGate('彼岸')], used: 0 }; gates.push(p); return p; }
const pairFor = (mine) => gates.find((p) => p.mine === mine) || Object.assign(newPair(), { mine });
// where they would stand: the near one a few steps ahead of the hero, the far one where they point. null: no room
// at the edge of the field, or in front of something large, they turn aside until there is room for both
const GATE_TURNS = [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, 3.14];
function gateSpots() {
  const P = PLAYER_POS, aimAt = getAimHit()?.center(new THREE.Vector3()) || getAimPoint(), f0 = flatDir(P, aimAt); if (!(f0.lengthSq() > 0.5)) return null; const F = place.now.field, room = (v, m) => Math.hypot(v.x - F.x, v.z - F.z) < F.r - m && !place.now.solid.some((s) => Math.hypot(v.x - s.x, v.z - s.z) < s.r + 1.0) && !walls.some((w) => Math.hypot(v.x - w.c.x, v.z - w.c.z) < 3);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), want = clamp(Math.hypot(aimAt.x - P.x, aimAt.z - P.z), 10, 30), at = (v, t, d, s) => { const c = Math.cos(t), n = Math.sin(t), x = f0.x * c + f0.z * n, z = f0.z * c - f0.x * n; return v.set(P.x + x * d - z * s, P.y, P.z + z * d + x * s); };
  for (const ta of GATE_TURNS) {
    if (![[3.3, -0.35], [2.7, -0.2], [3.3, -1.6], [3.3, 1.2], [2.2, 0]].some(([d, s]) => room(at(a, ta, d, s), 0.4))) continue; const c = Math.cos(ta), n = Math.sin(ta), yaw = Math.atan2(-(f0.x * c + f0.z * n), -(f0.z * c - f0.x * n));
    for (const tb of GATE_TURNS) for (let d = want; d >= 7; d -= 0.5) for (const s of [0, 1.6, -1.6]) if (room(at(b, tb, d, s), 1.9) && b.distanceTo(a) > 5) return { a: onGround(a), b: onGround(b), yaw };
  } return null;
}
function setPair(p, a, b, yaw) {
  Object.assign(p, { on: true, t: 0, k: 0, shut: 0, pull: 0, yaw, used: 0 }); p.f.set(-Math.sin(yaw), 0, -Math.cos(yaw)); p.r.set(Math.cos(yaw), 0, -Math.sin(yaw)); p.T.subVectors(b, a);
  p.d.forEach((D, i) => { D.pos.copy(i ? b : a); D.g.position.copy(D.pos); D.g.position.y += 0.02; D.g.rotation.y = yaw; D.u.uShift.value.copy(p.T).multiplyScalar(i ? -1 : 1); D.u.uLive.value = 0; D.u.uHeat.value = 1; D.seenN = -99; D.wide = 0; D.u.uClear.value = 0; D.g.visible = true; });
}
function openGates(source) {
  if (!inGame() || player.dead || cineOn() || skillCd.gate > 0) return false; if (player.mp < gateSkill.cost) { tell('魔力不足！', 700); return false; }
  const p = pairFor(true), S = p.pull > 0 && p.spots ? p.spots : gateSpots(); if (!S) { tell('呢邊唔夠位：望返場內再開門', 1400); return false; }
  player.mp -= gateSkill.cost; skillCd.gate = gateSkill.cd; const k = p.pull > 0 ? p.k : 0; setPair(p, S.a, S.b, S.yaw); p.k = k; p.t = k * GATE.open; charCast(1); recoil = 1; gateBurst(p); if (coop.on) mail('gate', ...[S.a.x, S.a.z, S.b.x, S.b.z, S.yaw].map((v) => +v.toFixed(3))); tell(`傳送門：行入幅畫（${source}）`, 1600); return true;
}
function gateBurst(p) {
  for (const D of p.d) { const c = D.pos; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const y = 0.5 + i * 1.1, a = c.clone().addScaledVector(p.r, s * 0.15).setY(c.y + y), b = c.clone().addScaledVector(p.r, s * rand(1.9, 2.7)).setY(c.y + y + rand(-0.3, 0.5)); airStroke(a, a.clone().lerp(b, 0.35).addScaledVector(p.f, rand(-0.5, 0.2)), a.clone().lerp(b, 0.7).setY(b.y + 0.15), b, { w: rand(0.07, 0.17), draw: 0.16, hold: 0.04, fade: rand(0.3, 0.6), dry: 0.95, delay: rand(0, 0.10) }); } inkSplash(c, 1.1); flash(c.clone().setY(c.y + 1.8).addScaledVector(p.f, -0.8), 34, 0.6, 0xffdf9a, 12); if (rival.on) seaRing(c.x, c.z, 1.2); }
  if (actx) { noise(0.55, 'bandpass', 700, 3400, 0.22, 1.2); noise(0.42, 'highpass', 3600, 1800, 0.10, 1, 0.08); tone('triangle', 392, 784, 0.4, 0.09); tone('triangle', 587, 1175, 0.5, 0.06, 0.12); tone('sine', 98, 60, 0.5, 0.20); }
}
function shutPair(p) { if (!p.on || p.shut > 0) return; p.shut = 0.001; if (actx) { noise(0.35, 'bandpass', 2600, 700, 0.16, 1.2); tone('triangle', 784, 392, 0.3, 0.06); } }
function clearGates() { for (const p of gates) { p.on = false; p.pull = 0; p.spots = null; for (const D of p.d) D.g.visible = false; } post.uniforms.uPageK.value = 0; page.t = 0; }
// both hands hold the scroll: it opens as far as they are apart. pull 0..1
function pullGates(pull) { const p = pairFor(true); if (p.on && p.pull <= 0 && p.shut <= 0 && pull > 0) return; if (pull <= 0) { if (p.pull > 0) { p.pull = 0; p.on = false; p.spots = null; for (const D of p.d) D.g.visible = false; } return; } if (p.pull <= 0) { p.spots = gateSpots(); if (!p.spots) return; setPair(p, p.spots.a, p.spots.b, p.spots.yaw); } p.pull = pull; }
const gateOn = () => gates.some((p) => p.on);
function updateGates(raw) {
  for (const p of gates) {
    if (!p.on) continue; const T = performance.now() * 0.001;
    if (p.pull > 0) { p.t = 0; p.k += (0.10 + 0.38 * p.pull - p.k) * (1 - Math.exp(-raw * 14)); }
    else { p.t += raw; if (p.shut > 0) { p.shut += raw; p.k = Math.max(0, 1 - smooth01(p.shut / GATE.shut)); if (p.shut > GATE.shut) { p.on = false; for (const D of p.d) { D.g.visible = false; inkSplash(D.pos, 0.6); } continue; } } else { const k = clamp(p.t / GATE.open, 0, 1); p.k = Math.max(p.k, Math.min(1, k)) >= 1 ? 1 : Math.max(p.k, smooth01(k)); if (p.t > GATE.life) shutPair(p); } }
    const half = Math.max(0.02, GATE.w * p.k), end = p.shut > 0 ? 0 : clamp((GATE.life - p.t) / 2.2, 0, 1);
    p.d.forEach((D) => { const u = D.u; u.uTime.value = T; u.uHalf.value = half; u.uLive.value += ((p.pull > 0 ? 0.25 : p.k > 0.6 ? 1 : 0) - u.uLive.value) * (1 - Math.exp(-raw * 5)); u.uHeat.value += ((p.pull > 0 ? 0.6 : 0.10 + (1 - end) * (0.35 + 0.3 * Math.sin(T * 9))) - u.uHeat.value) * (1 - Math.exp(-raw * 4)); const R = 0.085 + 0.10 * (1 - p.k);
      D.wide += (D.u.uClear.value - D.wide) * (1 - Math.exp(-raw * (D.u.uClear.value ? 11 : 6))); u.uWide.value = D.wide < 0.01 ? 0 : D.wide;   // the hero has gone on and the eye is still behind it: it stands aside
      for (const L of D.rolls) { L.r.visible = D.wide < 0.96; L.r.position.x = L.s * (half + R * 0.55 + D.wide * 2.4); L.paper.scale.set(R, 1, R); L.paper.rotation.y = -L.s * half / 0.10; } D.g.position.y = D.pos.y + 0.02 + 0.03 * Math.sin(T * 1.1 + D.pos.x);
      if (p.shut <= 0 && Math.random() < raw * 9) { const s = Math.random() < 0.5 ? -1 : 1, x = s * half; worldFX.spawn(D.pos.x + p.r.x * x, D.pos.y + rand(0.2, 3.2), D.pos.z + p.r.z * x, rand(-0.3, 0.3), rand(0.2, 0.7), rand(-0.3, 0.3), rand(0.7, 1.4), rand(0.03, 0.07), SPACE_PAL.hot, SPACE_PAL.body, 0.1, 0.6); } });
  }
  if (page.t > 0) { page.t += raw; const k = page.t / 0.55; if (k >= 1) { page.t = 0; post.uniforms.uPageK.value = 0; } else post.uniforms.uPageK.value = Math.max(0.001, k); }
}
// did somebody go through? (x0,z0) to (x1,z1), with their feet h above the ground. Gives the pair and which of its two
function gateCrossed(x0, z0, x1, z1, h) {
  if (h > GATE.h - 0.9) return null; for (const p of gates) { if (!p.on || p.pull > 0 || p.shut > 0 || p.k < 0.85) continue; for (let i = 0; i < 2; i++) { const c = p.d[i].pos, a = (x0 - c.x) * p.f.x + (z0 - c.z) * p.f.z, b = (x1 - c.x) * p.f.x + (z1 - c.z) * p.f.z; if (a * b > 0 || a === b) continue; const k = a / (a - b), x = x0 + (x1 - x0) * k - c.x, z = z0 + (z1 - z0) * k - c.z; if (Math.abs(x * p.r.x + z * p.r.z) < GATE.w - 0.12) return { p, i }; } } return null;
}
function walkThrough(x0, z0) {   // called after every step of the hero
  if (!gates.length || !inGame() || player.dead || Math.hypot(move.x - x0, move.z - z0) > 3) return; const hit = gateCrossed(x0, z0, move.x, move.z, fly.h); if (!hit) return; const { p, i } = hit, s = i ? -1 : 1;
  turnPage(p.d[i]); const d = putHero(move.x + p.T.x * s, move.z + p.T.z * s); camera.position.add(d); move.iframe = Math.max(move.iframe, 0.5); p.used++; const c = p.d[1 - i].pos; for (const D of p.d) D.u.uHeat.value = 1.2; inkSplash(_s1.copy(PLAYER_POS).add(d).clone(), 0.8, p.f.clone().multiplyScalar(Math.sign(move.vx * p.f.x + move.vz * p.f.z) || 1)); spawnRing(c.clone().setY(c.y + 0.1), AXIS_Y, 3.6, 0.4, 0xffdf9a); if (rival.on) seaRing(c.x, c.z, 1);
  if (coop.on) mail('thru', +move.x.toFixed(2), +move.z.toFixed(2)); if (actx) { noise(0.42, 'bandpass', 500, 2600, 0.26, 1.3); noise(0.25, 'highpass', 4200, 2400, 0.10, 1, 0.06); tone('sine', 220, 440, 0.4, 0.10); tone('triangle', 880, 1318, 0.5, 0.05, 0.05); }
}

// what is thrown into the one picture flies out of the other
function boltThrough(p, x0, z0) {
  if (!gates.length) return; const hit = gateCrossed(x0, z0, p.pos.x, p.pos.z, p.pos.y - groundH(p.pos.x, p.pos.z) - 0.9); if (!hit) return; const d = _s1.copy(hit.p.T).multiplyScalar(hit.i ? -1 : 1); p.pos.add(d); for (const h of p.hist) h.p.add(d); p.prey = preyAhead(p.pos, p.dir, 0.5, p.hitSet, 26); for (const D of hit.p.d) D.u.uHeat.value = 1; if (actx) noise(0.18, 'bandpass', 900, 2600, 0.12, 1.4);
}

/* ---- the page turns: what you leave is torn away from around the picture you walked into ---- */
const page = { t: 0 }, pageRT = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
const pageMat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.NoBlending, vertexShader: fsVS, uniforms: { tScene: { value: rt.texture }, tPaint: post.uniforms.tPaint }, fragmentShader: `uniform sampler2D tScene, tPaint; varying vec2 vUv; void main(){ vec4 s = texture2D(tScene, vUv); gl_FragColor = vec4(mix(texture2D(tPaint, vUv).rgb, s.rgb, smoothstep(0.12, 0.7, s.a)), 1.0); }` });
post.uniforms.tOld.value = pageRT.texture;
const gateRect = (D, cam, out) => { let x0 = 9, x1 = -9, y0 = 9, y1 = -9, near = false; for (const s of [-1, 1]) for (const y of [0, GATE.h]) { _s1.set(s * (GATE.w + 0.02), y, 0).applyAxisAngle(AXIS_Y, D.g.rotation.y).add(D.g.position).applyMatrix4(cam.matrixWorldInverse); if (_s1.z > -0.25) { near = true; _s1.z = -0.25; } _s1.applyMatrix4(cam.projectionMatrix); x0 = Math.min(x0, _s1.x); x1 = Math.max(x1, _s1.x); y0 = Math.min(y0, _s1.y); y1 = Math.max(y1, _s1.y); } if (near) { x0 = y0 = -1; x1 = y1 = 1; } out.set(Math.max(-1, x0), Math.max(-1, y0), Math.min(1, x1), Math.min(1, y1)); return out; };
const _gr = new THREE.Vector4();
function turnPage(D) {
  if (pageRT.width !== rt.width || pageRT.height !== rt.height) pageRT.setSize(rt.width, rt.height); const old = renderer.getRenderTarget(); fsPass(pageMat, pageRT); renderer.setRenderTarget(old); gateRect(D, camera, _gr); page.t = 0.001;
  post.uniforms.uPage.value.set((_gr.x + _gr.z) * 0.25 + 0.5, (_gr.y + _gr.w) * 0.25 + 0.5, (_gr.z - _gr.x) * 0.25, (_gr.w - _gr.y) * 0.25); post.uniforms.uPageK.value = 0.001;
}

/* ---- the picture in a scroll: the same scene, seen from as far beyond the other scroll as the eye is from this one ---- */
// Only the part of it that the scroll covers on the screen is drawn, so nearly everything outside it is skipped; and nothing in front of the other scroll.
const gateCam = new THREE.PerspectiveCamera(); gateCam.matrixAutoUpdate = gateCam.matrixWorldAutoUpdate = false; const _gc = new THREE.Matrix4(), _gp4 = new THREE.Vector4(), _gq = new THREE.Vector4(), _gpl = new THREE.Plane(); let gateTurn = 0;
function drawGates() {
  if (!gates.length || !gateOn()) return; gateTurn++; const eye = _s2.setFromMatrixPosition(camera.matrixWorld), list = [];
  for (const p of gates) { if (!p.on) continue; for (let i = 0; i < 2; i++) {
    const D = p.d[i], ex = eye.x - D.pos.x, ez = eye.z - D.pos.z, a = ex * p.f.x + ez * p.f.z, hx = PLAYER_POS.x - D.pos.x, hz = PLAYER_POS.z - D.pos.z, b = hx * p.f.x + hz * p.f.z, k = a / (a - b), across = ex * p.r.x + ez * p.r.z + (hx * p.r.x + hz * p.r.z - ex * p.r.x - ez * p.r.z) * k;
    D.u.uClear.value = a * b < 0 && Math.abs(across) < GATE.w + 0.6 && viewMode === 'third' && !cineOn() ? 1 : 0; if (D.u.uClear.value || p.k < 0.05) continue; gateRect(D, camera, _gr); const w = _gr.z - _gr.x, h = _gr.w - _gr.y; if (w <= 0.004 || h <= 0.004) continue; const ahead = _s1.copy(D.pos).setY(D.pos.y + 1.6).applyMatrix4(camera.matrixWorldInverse); if (ahead.z > 1.5) continue; D.area = w * h; list.push({ p, D, i, rect: _gr.clone() }); } }
  if (!list.length) return; list.sort((x, y) => y.D.area - x.D.area); const first = list[0], work = [first]; if (list.length > 1) { const rest = list.slice(1).sort((x, y) => x.D.seenN - y.D.seenN); if (gateTurn - rest[0].D.seenN > 3 || rest[0].D.seenN < 0) work.push(rest[0]); } if (first.D.area < 0.35 && gateTurn - first.D.seenN < 2) work.shift();   // a small picture is drawn every other time, the far one now and then
  scene.updateMatrixWorld(); scene.matrixWorldAutoUpdate = false; for (const o of work) viewThrough(o);   // everything stands where it stands: worked out once, for these pictures and the big one after them
}
function viewThrough({ p, D, i, rect }) {
  if (!D.rt) { D.rt = new THREE.WebGLRenderTarget(GATE_PX[0], GATE_PX[1], { type: THREE.HalfFloatType, samples: QUALITY === 'high' ? 2 : 0 }); D.u.tView.value = D.rt.texture; }
  const s = i ? -1 : 1, other = p.d[1 - i], w = rect.z - rect.x, h = rect.w - rect.y, fine = perf.step > 1 ? 0.6 : 0.8, pw = Math.min(GATE_PX[0], Math.ceil(rt.width * w * 0.5 * fine)), ph = Math.min(GATE_PX[1], Math.ceil(rt.height * h * 0.5 * fine)); D.seenN = gateTurn;
  gateCam.matrixWorld.copy(camera.matrixWorld); gateCam.matrixWorld.elements[12] += p.T.x * s; gateCam.matrixWorld.elements[13] += p.T.y * s; gateCam.matrixWorld.elements[14] += p.T.z * s; gateCam.matrixWorldInverse.copy(gateCam.matrixWorld).invert(); gateCam.layers.mask = camera.layers.mask; gateCam.near = camera.near; gateCam.far = camera.far;
  _gc.set(2 / w, 0, 0, -(rect.x + rect.z) / w, 0, 2 / h, 0, -(rect.y + rect.w) / h, 0, 0, 1, 0, 0, 0, 0, 1); gateCam.projectionMatrix.multiplyMatrices(_gc, camera.projectionMatrix); D.u.uVP.value.multiplyMatrices(gateCam.projectionMatrix, gateCam.matrixWorldInverse); D.u.uUv.value.set(pw / GATE_PX[0], ph / GATE_PX[1]);
  // the near side of the view is the other scroll itself (an oblique near plane)
  _s1.setFromMatrixPosition(gateCam.matrixWorld); const sd = Math.sign((other.pos.x - _s1.x) * p.f.x + (other.pos.z - _s1.z) * p.f.z) || 1; _gpl.setFromNormalAndCoplanarPoint(_s3.copy(p.f).multiplyScalar(sd), other.pos).applyMatrix4(gateCam.matrixWorldInverse); const C4 = _gp4.set(_gpl.normal.x, _gpl.normal.y, _gpl.normal.z, _gpl.constant - 0.02), E = gateCam.projectionMatrix.elements;
  if (C4.w < -0.4) { _gq.set((Math.sign(C4.x) + E[8]) / E[0], (Math.sign(C4.y) + E[9]) / E[5], -1, (1 + E[10]) / E[14]); C4.multiplyScalar(2 / C4.dot(_gq)); E[2] = C4.x; E[6] = C4.y; E[10] = C4.z + 1; E[14] = C4.w; } gateCam.projectionMatrixInverse.copy(gateCam.projectionMatrix).invert();
  const hide = [landMark.m, landMark.pole, handRoot, ...gates.flatMap((q) => q.d.map((d) => d.g))].filter((o) => o.visible), S = renderer.shadowMap, auto = S.autoUpdate, need = S.needsUpdate, on = seenU.uSeenOn.value, pts = [worldFX, mistFX], sc = pts.map((q) => q.mat.uniforms.uScale.value);
  const beyond = ((PLAYER_POS.x - other.pos.x) * p.f.x + (PLAYER_POS.z - other.pos.z) * p.f.z) * sd > 0; if (!beyond) { hide.push(...[charRoot].filter((o) => o.visible)); for (const c of [...hero.cloths, ...hero.tails]) for (const m of c.meshes) if (m.visible) hide.push(m); }
  for (const o of hide) o.visible = false; S.autoUpdate = S.needsUpdate = false; seenU.uSeenOn.value = 0; pts.forEach((q, n) => { q.mat.uniforms.uScale.value = sc[n] * ph / (rt.height * h * 0.5); }); const old = renderer.getRenderTarget();
  D.rt.viewport.set(0, 0, pw, ph); D.rt.scissor.set(0, 0, pw, ph); D.rt.scissorTest = true; renderer.setRenderTarget(D.rt); renderer.render(scene, gateCam); renderer.setRenderTarget(old);
  for (const o of hide) o.visible = true; S.autoUpdate = auto; S.needsUpdate = need; seenU.uSeenOn.value = on; pts.forEach((q, n) => { q.mat.uniforms.uScale.value = sc[n]; });
}

/* ---- the signs: 👌 thumb and first finger together. One hand chooses a place, two hands hold a scroll ---- */
// true while the two fingertips touch and the other three stand up: neither a fist nor a claw nor the hound does that
function pinchSign(lm, wl, A, r, was) {
  const D = (a, b, k) => Math.hypot((a.x - b.x) * k, a.y - b.y), s = Math.max(D(lm[0], lm[5], A), D(lm[0], lm[9], A), D(lm[0], lm[17], A), D(lm[5], lm[17], A) * 1.1, 1e-4), d2 = D(lm[4], lm[8], A) / s; if (d2 > (was ? 0.46 : 0.30)) return false;
  if (wl?.length === 21) { const E = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z); if (E(wl[4], wl[8]) / (E(wl[0], wl[9]) + 1e-6) > (was ? 0.62 : 0.46)) return false; }
  const o = r.out, up = (o[1] > 0.5) + (o[2] > 0.5) + (o[3] > 0.5); return up >= 2 && o[1] + o[2] + o[3] > (was ? 1.3 : 1.7) && r.hang < 0.2;
}
const pinchHand = { t: 0, from: 0, off: 0, used: false, both: 0, near: 9, pull: 0, k: 0 };
function trackPinch(c, p, now) {   // c, p: what the right and the left hand show, or null
  const H = pinchHand, dt = Math.min(now - H.t, 120), far = video.videoWidth / video.videoHeight || 4 / 3; H.t = now; const cp = !!c && hand.gesture === 'pinch', pp = !!p && pickerRead.name === 'pinch';
  if (cp && pp) { const s = ((hand.size || 0.2) + (H.size || hand.size || 0.2)) / 2, d = Math.hypot((c.x - p.x) * far, c.y - p.y) / s; if (!H.both) { H.near = d; H.pull = 0; } H.both = now; hop.hand = false; H.from = 0; H.near = Math.min(H.near, d); H.pull = clamp((d - H.near) / 1.25, 0, 1); if (!H.used && inGame() && !player.dead && !cineOn() && skillCd.gate <= 0 && player.mp >= gateSkill.cost) pullGates(Math.max(0.02, H.pull)); if (H.pull >= 1 && !H.used) { H.used = true; if (!askFor('gate', '傳送門', () => openGates('雙手拉開'))) pullGates(0); } return; }
  if (H.both) { if (now - H.both < 320) return; H.both = 0; H.pull = 0; pullGates(0); H.used = true; }   // a hand that is lost for a look or two still holds on
  if (cp) { H.off = 0; if (H.used) return; if (!H.from) H.from = now; hop.hand = now - H.from > 110; return; }
  if (H.from) { H.off += dt; if (c && hand.gesture !== 'half' && H.off > 45 || H.off > 130) { const held = now - H.from - H.off > 170; H.from = 0; hop.hand = false; if (c && held && hand.gesture !== 'fist' && hand.gesture !== 'hound') askFor('hop', '瞬移', () => hopGo('放開手指')); } return; }
  if (!pp) H.used = false; hop.hand = false;
}
