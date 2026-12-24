/* ======================= ⚡ Thunder: lightning drawn by hand ======================= */
// Real lightning is slower than it looks, and an animator draws just that: a thin leader feels its way to the target, the stroke comes back along it
// ten times as bright, it flickers a few times, each time along another way, and what is left breaks up in the air. Every flicker is a drawing of its
// own, made when the bolt is cast and shown in turn. The line is a flat shape: white heart, violet flame, dark rim, so that it also reads against a bright sky.
const BOLT = { lead: 0.05, beat: 0.042, seq: [0, 0, 1, 4, 2, 3, 6, 3], wide: [1.65, 1.45, 1.15, 0.35, 1.15, 0.8, 0.25, 0.5], fade: 0.26, N: 4 };   // seq: which drawing each beat shows (4 and more: that drawing as a mere thread)
const boltMat = (() => { const m = new THREE.ShaderMaterial({ ...PREMUL, depthWrite: false, side: THREE.DoubleSide,
  uniforms: { tN: { value: noiseTex }, uW: { value: 1 }, uF: { value: 0 }, uHead: { value: 1e4 }, uGone: { value: 0 }, uGlow: { value: 1 }, uFlat: { value: 0 }, uAsh: { value: 0 }, uCore: { value: PAL.thunder.core }, uHot: { value: PAL.thunder.hot }, uBody: { value: PAL.thunder.body }, uEdge: { value: PAL.thunder.edge } },
  vertexShader: `attribute vec3 aD; attribute vec4 aS; attribute vec2 aK; uniform float uW, uF, uFlat; varying vec4 vS; varying float vG;   // aS: which side, half the width, way from the start, a number of its own; aK: drawing, glow or line
    void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vec3 to = cameraPosition - w.xyz, d = normalize(mat3(modelMatrix) * aD), n = normalize(cross(d, mix(normalize(to), vec3(0.0, 1.0, 0.0), uFlat)) + 1e-5); float far = length(to), hw = aS.y * uW * (uFlat < 0.5 ? 0.22 + far * 0.085 : 1.0);   // nearly as thick far away as close by, the way it would be drawn
     
      w.xyz += n * aS.x * hw * (aK.y > 0.5 ? 5.5 : 1.0); vS = aS; vG = aK.y; gl_Position = abs(aK.x - uF) > 0.5 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `uniform sampler2D tN; uniform vec3 uCore, uHot, uBody, uEdge; uniform float uHead, uGone, uGlow, uAsh; varying vec4 vS; varying float vG;
    float aa(float e, float x){ float w = fwidth(x) + 1e-4; return smoothstep(e - w, e + w, x); }
    void main(){ if (vS.z > uHead) discard; float x = abs(vS.x), n = texture2D(tN, vec2(vS.z * 0.33 + vS.w, vS.w * 7.0 + uGone * 0.35)).g; float whole = 1.0 - aa(1.0, x + 0.0) ; if (uGone > 0.0 && n < uGone * 0.95 + 0.05) discard;
      if (vG > 0.5) { float g = exp(-x * x * 5.0) - 0.0067; gl_FragColor = vec4(uBody * g * 0.34 * uGlow, 0.0); return; }
      float near = exp(-max(uHead - vS.z, 0.0) * 1.4); vec3 c = mix(uCore, uHot, aa(0.40, x)); c = mix(c, uBody, aa(0.58, x)); c = mix(c, uEdge * 0.35, aa(0.80, x)); c = mix(c, uCore, near * (1.0 - aa(0.8, x)));
      float cool = clamp(uAsh, 0.0, 1.0); c = mix(c, mix(vec3(0.030, 0.014, 0.060), uBody * 0.55 * (1.0 - smoothstep(1.0, 2.0, uAsh)), 1.0 - aa(0.35, x)), cool);
      gl_FragColor = vec4(c, 1.0) * whole * (1.0 - smoothstep(2.0, 3.0, uAsh)); }` }); m.extensions = { derivatives: true }; return m; })();
// a way from a to b that keeps breaking in the middle
function forkWay(a, b, amp, levels) {
  let pts = [a.clone(), b.clone()]; for (let l = 0; l < levels; l++) { const out = [pts[0]]; for (let i = 1; i < pts.length; i++) { const p = pts[i - 1], q = pts[i], len = p.distanceTo(q), m = p.clone().lerp(q, rand(0.36, 0.64)); tmpV.randomDirection(); tmpV2.subVectors(q, p).normalize(); tmpV.addScaledVector(tmpV2, -tmpV.dot(tmpV2)).normalize(); m.addScaledVector(tmpV, len * amp * rand(0.45, 1.25)); out.push(m, q); } pts = out; } return pts;
}
// it leaves the hand in one narrow stream and only then spreads out
const fromHand = (pts, a, b) => { const d = tmpV2.subVectors(b, a), L = d.length() || 1; d.divideScalar(L); for (const p of pts) { const along = tmpV.subVectors(p, a).dot(d), k = 0.12 + 0.88 * smooth01(along / Math.min(7, L * 0.7)); tmpV.copy(a).addScaledVector(d, along); p.lerpVectors(tmpV, p, k); } return pts; };
class BoltPen {
  constructor() { this.P = []; this.D = []; this.S = []; this.K = []; this.I = []; this.far = 0; }
  // one line of a drawing: w0 to w1 is half its width, s0 how far from the hand it starts
  line(pts, w0, w1, s0, f) {
    const seed = Math.random(), n = pts.length, way = [s0]; for (let i = 1; i < n; i++) way.push(way[i - 1] + pts[i].distanceTo(pts[i - 1])); const L = way[n - 1] - s0 || 1; this.far = Math.max(this.far, way[n - 1]);
    for (const glow of [1, 0]) { const o = this.P.length / 3; for (let i = 0; i < n; i++) { const p = pts[i], d = new THREE.Vector3(), e = new THREE.Vector3(); if (i) d.subVectors(p, pts[i - 1]).normalize(); if (i < n - 1) e.subVectors(pts[i + 1], p).normalize(); const turn = i && i < n - 1 ? 1 / Math.max(0.62, Math.sqrt(Math.max(0.05, (1 + d.dot(e)) / 2))) : 1; d.add(e).normalize();
      const k = (way[i] - s0) / L, w = (w0 + (w1 - w0) * k) * turn * (i % 2 ? 1.12 : 0.9); for (const s of [-1, 1]) { this.P.push(p.x, p.y, p.z); this.D.push(d.x, d.y, d.z); this.S.push(s, w, way[i], seed); this.K.push(f, glow); } if (i) { const a = o + i * 2 - 2; this.I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } }
    return way;
  }
  // a line with arms of its own; dir: which way the arms like to go
  tree(pts, w0, w1, s0, f, arms, depth = 0) {
    const way = this.line(pts, w0, w1, s0, f), L = way[way.length - 1] - s0, n = pts.length; for (let k = 0; k < arms; k++) { const i = 1 + Math.floor(rand(depth ? 0.1 : 0.3, 0.92) * (n - 2)), p = pts[i], d = tmpV2.subVectors(pts[Math.min(n - 1, i + 1)], pts[i - 1]).normalize().clone(), ax = new THREE.Vector3().randomDirection(); ax.addScaledVector(d, -ax.dot(d)).normalize();
      const q = p.clone().addScaledVector(d.applyAxisAngle(ax, rand(0.35, 1.0)), L * rand(0.10, 0.26) * (depth ? 1.5 : 1)), g = groundH(q.x, q.z) + 0.04; if (q.y < g) q.y = g; this.tree(forkWay(p, q, 0.2, 3), (w0 + (w1 - w0) * i / n) * 0.5, 0.004, way[i], f, depth ? 0 : Math.random() < 0.55 ? 1 : 0, depth + 1); }
  }
  done(order = 7) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('aD', new THREE.Float32BufferAttribute(this.D, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(this.S, 4)); g.setAttribute('aK', new THREE.Float32BufferAttribute(this.K, 2)); g.setIndex(this.I);
    const m = new THREE.Mesh(g, boltMat.clone()); m.frustumCulled = false; m.renderOrder = order; for (const k of ['tN', 'uCore', 'uHot', 'uBody', 'uEdge']) m.material.uniforms[k].value = boltMat.uniforms[k].value; m.visible = false; scene.add(m); return m;
  }
}
const zaps = [];   // everything electric that is on show: { m, t, tick(t, uniforms, z) } and tick says false when it is over
const zapAdd = (m, tick, wait = 0) => zaps.push({ m, t: -wait, tick });
// the bolt itself. width: half the width of its line; arms: how many side branches; twins: thinner bolts that wind about it
function spawnZap(a, b, width = 0.07, { arms = 5, twins = 0, wait = 0, hand = false } = {}) {
  const pen = new BoltPen(), L = a.distanceTo(b), lv = L > 14 ? 5 : L > 5 ? 4 : 3, w = width * 1.5, way = (amp) => { const p = forkWay(a, b, amp, lv); return hand ? fromHand(p, a, b) : p; }; for (let f = 0; f < BOLT.N; f++) { pen.tree(way(0.15), w * 0.75, w * 0.95, 0, f, Math.max(1, Math.round(arms * (f ? 0.7 : 1)))); for (let k = 0; k < twins; k++) pen.line(way(0.22), w * 0.32, w * 0.24, 0, f); }
  zapAdd(pen.done(), (t, u) => {
    if (t < BOLT.lead) { u.uF.value = 0; u.uHead.value = pen.far * Math.min(1, t / BOLT.lead); u.uW.value = 0.5; u.uGlow.value = 0.8; return true; }
    const k = (t - BOLT.lead) / BOLT.beat, i = Math.floor(k), n = BOLT.seq.length; u.uHead.value = 1e4; if (i < n) { const f = BOLT.seq[i]; u.uF.value = f % BOLT.N; u.uW.value = calmFlash ? Math.min(1.1, BOLT.wide[i]) : BOLT.wide[i]; u.uGlow.value = (f > 3 ? 0.35 : 1.25 - i * 0.1) * (calmFlash ? 0.5 : 1); return true; }
    const e = (t - BOLT.lead - n * BOLT.beat) / BOLT.fade; u.uF.value = 3; u.uW.value = 0.5 - 0.2 * e; u.uGone.value = 0.18 + 0.82 * e; u.uGlow.value = 0.5 * (1 - e); return e < 1;
  }, wait);
}
// arcs that burst out of a point: at the hand, and where the bolt goes in
function zapCrown(p, R, n = 8, width = 0.05, wait = 0, dir = null) {
  const pen = new BoltPen(); for (let f = 0; f < BOLT.N; f++) for (let i = 0; i < n; i++) { const d = tmpV.randomDirection().clone(); if (dir) d.addScaledVector(dir, 0.7).normalize(); const q = p.clone().addScaledVector(d, R * rand(0.45, 1.15)), g = groundH(q.x, q.z) + 0.03; if (q.y < g) q.y = g; pen.line(forkWay(p, q, 0.22, 3), width * rand(0.6, 1.2), 0.004, 0, f); }
  zapAdd(pen.done(8), (t, u) => { const i = Math.floor(t / 0.036), e = t / 0.3; u.uF.value = i % BOLT.N; u.uW.value = 1.5 - 1.1 * e; u.uGlow.value = 1.1 * (1 - e); u.uGone.value = Math.max(0, e - 0.45) * 1.6; return e < 1; }, wait);
}
// what it leaves on the ground: a burn like the crown of a tree, first glowing, then ash with a little violet in it
function zapScar(x, z, R, wait = 0) {
  if (wetAt(x, z)) { spawnRipple(x, z, R * 1.5, wait); return; }
  const pen = new BoltPen(), c = new THREE.Vector3(x, 0, z), down = (pts) => { pts.forEach((p) => { p.y = groundH(p.x, p.z) + 0.045; }); return pts; }, n = 7, turn = rand(0, 6.28);
  for (let i = 0; i < n; i++) { const a = turn + (i + rand(-0.3, 0.3)) / n * 6.283, L = R * rand(0.6, 1.1), end = c.clone().add(new THREE.Vector3(Math.cos(a) * L, 0, Math.sin(a) * L)), pts = down(forkWay(c, end, 0.17, 4)), way = pen.line(pts, 0.05 * R * 0.7, 0.006, 0, 0);
    for (let k = 0; k < 3; k++) { const j = 3 + Math.floor(Math.random() * 10), b = a + rand(0.4, 0.9) * (k % 2 ? 1 : -1), l = L * rand(0.18, 0.38); pen.line(down(forkWay(pts[j], pts[j].clone().add(new THREE.Vector3(Math.cos(b) * l, 0, Math.sin(b) * l)), 0.2, 2)), 0.022 * R, 0.003, way[j], 0); } }
  const m = pen.done(1); Object.assign(m.material, { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); zapAdd(m, (t, u) => { u.uFlat.value = 1; u.uHead.value = pen.far * Math.min(1, t / 0.09) + 0.001; u.uW.value = 1 + 0.8 * Math.exp(-t * 9); u.uGlow.value = 1.3 * Math.exp(-t * 3.2); u.uAsh.value = clamp((t - 0.25) / 0.7, 0, 1) + clamp((t - 1.0) / 1.2, 0, 1) + clamp((t - 2.4) / 1.1, 0, 1); return t < 3.5; }, wait);
}
// little arcs that keep running over a creature while it is stunned
function zapCrawl(h, dur, wait = 0) {
  const pen = new BoltPen(), R = Math.max(0.35, h.radius * 0.85), H = (h.def?.height || R * 2) * 0.5; for (let f = 0; f < BOLT.N; f++) for (let i = 0; i < 4; i++) { let a = rand(0, 6.28), y = rand(-0.8, 0.8); const pts = [], da = rand(0.35, 0.6) * (Math.random() < 0.5 ? -1 : 1), dy = rand(-0.3, 0.3); for (let j = 0; j < 7; j++) { const r = R * Math.sqrt(Math.max(0.1, 1 - y * y * 0.6)) * rand(0.95, 1.3); pts.push(new THREE.Vector3(Math.cos(a) * r, y * H + rand(-0.08, 0.08), Math.sin(a) * r)); a += da * rand(0.6, 1.4); y = clamp(y + dy * rand(0.2, 1.4), -1, 1); } pen.line(pts, 0.03, 0.006, 0, f); }
  const m = pen.done(8); zapAdd(m, (t, u) => { if (!h.alive && t > 0.25) return false; h.center(m.position); const i = Math.floor(t / 0.06); u.uF.value = (i * 3 + (i >> 2)) % BOLT.N; u.uW.value = i % 5 === 3 ? 0.35 : 1; u.uGlow.value = 0.7; u.uGone.value = clamp((t - dur * 0.6) / (dur * 0.4), 0, 1) * 0.9; return t < dur; }, wait);
}
let zapDark = 0;
function updateZaps(dt) {
  if (zapDark > 0) { zapDark -= dt; slash.ink = Math.max(slash.ink, calmFlash ? 0.25 : 0.82); }
  for (let i = zaps.length - 1; i >= 0; i--) { const z = zaps[i]; z.t += dt; if (z.t < 0) continue; if (z.tick(z.t, z.m.material.uniforms)) { z.m.visible = true; continue; } scene.remove(z.m); z.m.geometry.dispose(); z.m.material.dispose(); zaps.splice(i, 1); }
}

/* ---- the spell: a spear of lightning from the hand, that jumps on to whoever stands near ---- */
function zapOut(start, end, dir) { spawnZap(start, end, 0.13, { arms: 9, twins: 2, hand: true }); zapCrown(start, 0.55, 6, 0.022, 0, dir); spawnSigil(start.clone(), dir.clone(), 0.42, 3, 0.1, { pal: PAL.thunder, open: 0.04, spin: 9 }); starFlash(start, 0.8, PAL.thunder, 0.1); }
function castLightning(source) {
  if (!inGame() || player.dead || skillCd.thunder > 0) return false;
  if (player.mp < SKILLS[0].cost) { flashMsg = '💤 魔力不足！'; flashMsgUntil = performance.now() + 700; return false; }
  player.mp -= SKILLS[0].cost; skillCd.thunder = SKILLS[0].cd; wrote('雷');
  const start = spellOrigin(), far = getAimPoint(), target = getAimHit() || preyAhead(start, tmpA.subVectors(far, start).normalize().clone(), 0.2, null, 60), end = target ? target.center(new THREE.Vector3()) : far, dir = new THREE.Vector3().subVectors(end, start).normalize();
  zapOut(start, end, dir); if (coop.on) mail('zap', ...flat3(start), ...flat3(end));
  zapDark = BOLT.lead + 0.2;   // for a moment the day goes dark, and only the lightning lights it
  recoil = 1; punch(dir, -0.16, 0.25); charCast(0); if (actx) noise(0.05, 'highpass', 5200, 9000, 0.22, 1.5);
  delayed(BOLT.lead, () => strikeHome(start, end, dir, target));
  flashMsg = `⚡ 雷擊！（${source}）`; flashMsgUntil = performance.now() + 600; return true;
}
function strikeHome(start, end, dir, target) {   // the leader has arrived
  const pal = PAL.thunder, g = groundH(end.x, end.z), low = end.y - g < 3; if (target?.alive) target.center(end);
  damageStructures(end, 0.9, 0.7); if (target?.alive) {
    damageTarget(target, THUNDER, 16, tmpB.copy(dir).setY(0).normalize(), 3, end.clone()); if (target.body) { target.stun = Math.max(target.stun || 0, 0.7); zapCrawl(target, 0.8); } if (target.isSnowball) target.hit();
    const near = monsters.filter((m) => m.alive && m !== target).map((m) => ({ m, d: m.center(tmpC).distanceTo(end) })).filter((o) => o.d < 7).sort((x, y) => x.d - y.d).slice(0, 2);
    near.forEach(({ m }, i) => { const c = m.center(new THREE.Vector3()), wait = 0.05 + i * 0.05; spawnZap(end, c, 0.06, { arms: 3, wait }); delayed(wait + BOLT.lead, () => { if (!m.alive) return; const p = m.center(new THREE.Vector3()); damageTarget(m, THUNDER, 9, tmpB.subVectors(p, end).setY(0).normalize(), 2, p.clone()); m.stun = Math.max(m.stun, 0.5); zapCrawl(m, 0.55); zapCrown(p, 0.9, 5, 0.03); starFlash(p, 2.2, pal, 0.14); sfxZap(0.5); }); });
  }
  for (let i = 0; i < 3; i++) { const a = rand(0, 6.28), h = rand(3.5, 7.5); spawnZap(end, end.clone().add(new THREE.Vector3(Math.cos(a) * h * 0.55, h, Math.sin(a) * h * 0.55)), 0.055 - i * 0.01, { arms: 4 }); }   // and from there it climbs back up into the sky
  zapCrown(end, 2.4, 11, 0.055); starFlash(end, 5, pal, 0.16); celBurst(end.clone(), 1.5, pal, 0.34, 4); spawnSpikes(end.clone(), dir.clone().negate(), 0.7, 14, pal.core, pal.body); spawnWave(end, 0.42, 0.36, 0.3);
  if (low) { zapScar(end.x, end.z, 2.5); shockFront(end.clone().setY(g), 9, 0.45); dustRing(end.x, end.z, 2.6, SMOKE.earth, 16); }
  for (let i = 0; i < 46 * QF; i++) { tmpV.randomDirection().addScaledVector(dir, -0.35); if (tmpV.y < 0) tmpV.y *= -0.6; const v = rand(4, 13); worldFX.spawn(end.x, end.y, end.z, tmpV.x * v, tmpV.y * v + 1.5, tmpV.z * v, rand(0.25, 0.7), rand(0.05, 0.16), C(0xffffff), C(0x8f6bff), -13, 1.4); }   // sparks that fall and bounce light
  flash(end, 260, 0.3, 0xc4b0ff, 26); flash(start.clone().lerp(end, 0.35), 70, 0.18, 0xb9a6ff); addShake(0.38, end); punch(dir, 0.22, 0.5); hitStop = Math.max(hitStop, target ? 0.05 : 0); heard(end, () => sfxThunder(0.8));
}
const sfxZap = (g = 1) => { if (!actx) return; for (let i = 0; i < 3; i++) noise(0.022, 'bandpass', rand(2600, 6000), 1800, 0.3 * g, 3, i * 0.022); };
