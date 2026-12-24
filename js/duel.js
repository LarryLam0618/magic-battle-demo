/* ======================= ⚔️ The fight with 無字帝 ======================= */
// He presses down with two hands and with words. Every blow is first shown on the ground, every word is written in the air stroke by stroke,
// and the only thing that undoes a word is another stroke: the hero's own ink blade. Cut his orders and strike the hand that is caught in the
// ice, and he loses his bearing for a while: then his face comes down to where it can be reached.
const STAGES = [   // from: the part of his strength at which it begins; shadow + lock: seconds of warning before the palm; lead: how far ahead of a running hero the shadow is laid; stick: how long the hand stays caught; gap: breath between two attacks
  { from: 1, weak: 'water', shadow: 1.0, lock: 0.50, lead: 0.10, stick: 2.8, gap: 1.2, sweep: 1.35, seal: 1.45, line: 1.2, deck: ['palm', 'sweep', 'palms', 'seal', 'ban', 'palm', 'line'] },
  { from: 0.6, weak: 'wind', shadow: 0.85, lock: 0.46, lead: 0.24, stick: 2.4, gap: 0.8, sweep: 1.2, seal: 1.3, line: 1.1, deck: ['palms', 'cross', 'kneel', 'broom', 'seal', 'ban', 'palms', 'lines'] },
  { from: 0.3, weak: 'fire', shadow: 0.68, lock: 0.42, lead: 0.34, stick: 2.0, gap: 0.5, sweep: 1.05, seal: 1.15, line: 1.0, deck: ['doom', 'palms', 'broom', 'cross', 'kneel', 'storm', 'palms', 'ban', 'sweeps'] },
];
const foe = { on: false, alive: false, hp: 1, maxHp: 1, stage: 0, crack: 0, down: 0, guard: 0, kneel: 0, ban: -1, banT: 0, tilt: 0, far: 0, dt: 0, t: 0, run: [], marks: [], seals: [], words: [], parts: [], told: new Set(), deck: [], flash: 0, warn: 0, swarm: 0, hitAt: -1, hitBy: null, blink: 3, tap: 2, peril: 0,
  def: { name: '無字帝', hp: 11000, score: 1500, boss: true, vast: true, height: 20 }, get weak() { return STAGES[this.stage].weak; }, center: (o) => facePos(o) };
const now3 = () => STAGES[foe.stage], tellOnce = (k, s, ms = 2200) => { if (foe.told.has(k)) return; foe.told.add(k); tell(s, ms); };
// at the end his hand is heavier
const smite = (n) => hurtPlayer(Math.round(n * (foe.stage > 1 ? 1.25 : 1)), null);
// a plan of what he does is a list of steps that waits; everything here runs in the game's own time
function* pause(s) { for (let t = 0; t < s; t += foe.dt) yield; }
function* during(s, f) { for (let t = 0; t < s;) { t += foe.dt; f(clamp(t / s, 0, 1)); yield; } }

/* ---- where he can be hit ---- */
const facePos = (o) => o.set(0, -0.3, 1.6).applyMatrix4(emp.head.matrixWorld), chestPos = (o) => o.set(0, 7.4, 5.0).applyMatrix4(emp.body.matrixWorld), palmPos = (h, o) => o.set(0, 0, 0.92 * EMP.hand).applyEuler(h.rot).add(h.pos);
const NIL = { x: 0, y: 0, z: 0 }, STILL = { x: 0, y: 0, z: 0, w: 1 };
function newPart(kind, radius, center, hand = null) {
  const p = { kind, radius, hand, center, stun: 0, at: new THREE.Vector3(), dull: kind === 'robe', def: { name: '無字帝', boss: true, vast: true, fly: true, height: radius * 2 }, get alive() { return foe.alive; }, get weak() { return foe.weak; },
    // the robe turns most spells; the great ones go through it. One blast that reaches several parts of him counts in full only once
    soak(n) { if (foe.guard > 0) return 0; const k = kind === 'face' ? (foe.down > 0 ? 1.15 : 0.5) : kind === 'hand' ? (hand.stuck > 0 ? 0.9 : 0.4) : foe.down > 0 ? 0.6 : n >= 40 ? 0.75 : 0.28, again = simT === foe.hitAt && foe.hitBy !== p; foe.hitAt = simT; foe.hitBy = p; return again ? k * 0.25 : k; },
    hit(dmg, dir, kb, el) { hurtFoe(p, el ? dmg : dmg * 0.6); }, numb() { p.chill = 0; if (hand && hand.stuck > 0) { hand.stuck += 1.2; popup('凍住隻手！', p.center(new THREE.Vector3()).setY(4), false, 'weak'); if (coop.on) mail('numb', hand.k); } } };
  p.body = { translation: () => p.center(p.at), linvel: () => NIL, rotation: () => STILL, mass: () => 1, setLinvel() {}, setAngvel() {}, setTranslation() {}, applyImpulse() {}, setGravityScale() {}, lockRotations() {}, setLinearDamping() {}, setAngularDamping() {} }; return p;
}
function hurtFoe(p, dmg) {
  if (!foe.alive || foe.guard > 0 || !(dmg > 0)) return; foe.hp -= dmg; foe.flash = Math.max(foe.flash, clamp(dmg / 170, 0.05, 0.26)); if (p.hand && p.hand.stuck > 0) { p.hand.pain = 1; loosenHim(dmg * 0.17); }
  const next = STAGES[foe.stage + 1]; if (coop.guest) { duo.owed += dmg; foe.hp = Math.max(foe.hp, next ? foe.maxHp * next.from : 1); return; }
  if (next && foe.hp <= foe.maxHp * next.from) { cue('change', foe.stage + 1); changeTo(foe.stage + 1); } else if (foe.hp <= 0) { cue('falls'); falls(); }
}
function changeTo(n) { foe.hp = foe.maxHp * STAGES[n].from; foe.stage = n; takeBack(20, 40); drop(); foe.run = [change()]; }
// strength taken back from him
function takeBack(hp, mp) { player.hp = Math.min(player.maxHp, player.hp + hp); player.mp = Math.min(player.maxMp, player.mp + mp); popup(`+${hp} HP`, PLAYER_POS.clone().add(tmpV.set(0, 2.3, 0)), false, 'gold'); for (let i = 0; i < 26 * QF; i++) { const a = rand(0, 6.28), r = rand(0.4, 1.4); worldFX.spawn(PLAYER_POS.x + Math.cos(a) * r, PLAYER_POS.y + rand(0, 1), PLAYER_POS.z + Math.sin(a) * r, -Math.cos(a), rand(1.5, 4), -Math.sin(a), rand(0.5, 1), rand(0.05, 0.12), C(0xfff4d0), C(0xffb84a), 0.5, 1); } }
function loosenHim(v) { if (foe.down > 0 || foe.guard > 0 || !foe.alive) return; if (coop.guest) { duo.crack += v; return; } foe.crack = Math.min(100, foe.crack + v * (coop.on ? 0.7 : 1)); if (foe.crack >= 100) { cue('slump'); drop(); foe.run = [slump()]; } }
// whatever he was doing is broken off
function drop() { for (const m of foe.marks) m.end(); foe.marks.length = 0; for (const s of foe.seals) { s.on = false; s.g.visible = false; } for (const w of foe.words) if (w.alive) w.fade(); foe.kneel = 0; foe.ban = -1; foe.warn = 0; for (const h of emp.hands) { h.stuck = 0; h.wall = null; h.manual = h.hot = false; rest(h); } }

/* ---- what is going to happen is drawn on the ground first ---- */
const sealTex = (() => { const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), r = seeded(12); g.fillStyle = '#000'; g.fillRect(0, 0, n, n); g.fillStyle = '#fff'; g.fillRect(8, 8, n - 16, n - 16); g.fillStyle = g.strokeStyle = '#000'; g.lineWidth = 7; g.strokeRect(24, 24, n - 48, n - 48); g.font = '900 176px "Hiragino Mincho ProN","Songti TC","Noto Serif TC",serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('敕', n / 2, n / 2 + 8); for (let i = 0; i < 700; i++) { g.globalAlpha = r() * 0.7; g.beginPath(); g.arc(r() * n, r() * n, 0.5 + r() * 2.4, 0, 6.3); g.fill(); } return new THREE.CanvasTexture(c); })();
const MARK_KIND = { palm: 0, strip: 1, square: 2, line: 3, print: 4, ring: 5 }, markGeo = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
const markMat = new THREE.ShaderMaterial({ ...PREMUL, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  uniforms: { uKind: { value: 0 }, uT: { value: 0 }, uLock: { value: 0 }, uSide: { value: 1 }, uA: { value: 1 }, uTime: { value: 0 }, uPale: { value: 0 }, uS: { value: new THREE.Vector2(1, 1) }, tN: { value: noiseTex }, tSeal: { value: sealTex } },
  fragmentShader: `uniform float uKind, uT, uLock, uSide, uA, uTime, uPale; uniform vec2 uS; uniform sampler2D tN, tSeal; varying vec2 vUv;
    float cap(vec2 p, vec2 a, vec2 b, float r0, float r1){ vec2 d = b - a; float h = clamp(dot(p - a, d) / dot(d, d), 0.0, 1.0); return length(p - a - d * h) - mix(r0, r1, h); }
    void main(){ vec2 q = vec2(vUv.x - 0.5, 0.5 - vUv.y) * 2.0 * uS; float n = texture2D(tN, q * 0.11 + 0.3).r - 0.5, n2 = texture2D(tN, q * 0.47).g - 0.5, w = fwidth(q.x) + fwidth(q.y), on = 0.0, line = 0.0, ink = 0.0;
      if (uKind < 0.5) { vec2 h = q / ${EMP.hand.toFixed(1)} / mix(1.35, 1.0, uT) * vec2(uSide, 1.0) + vec2(0.0, 0.78); float d = cap(h, vec2(0.0, 0.05), vec2(0.0, 0.88), 0.36, 0.50); d = min(d, cap(h, vec2(-0.36, 1.0), vec2(-0.44, 2.05), 0.15, 0.09)); d = min(d, cap(h, vec2(-0.12, 1.0), vec2(-0.15, 2.22), 0.15, 0.09)); d = min(d, cap(h, vec2(0.13, 1.0), vec2(0.16, 2.14), 0.15, 0.09)); d = min(d, cap(h, vec2(0.36, 0.97), vec2(0.43, 1.85), 0.14, 0.08)); d = min(d, cap(h, vec2(-0.24, 0.24), vec2(-0.98, 0.96), 0.17, 0.10)); d = d * ${EMP.hand.toFixed(1)} + n2 * 0.16;
        ink = smoothstep(0.55 - 0.4 * uT, -0.35, d) * (0.30 + 0.42 * uT); line = 1.0 - smoothstep(0.06, 0.06 + w * 1.5, abs(d - 0.10) - 0.05); on = smoothstep(0.0, -w, d) * uLock * (0.42 + 0.22 * sin(uTime * 34.0)); line *= 0.45 + 0.55 * uLock; }
      else if (uKind < 1.5) { float d = max(abs(q.x) - uS.x + 0.5, abs(q.y) - uS.y + 0.4) + n2 * 0.25, go = (q.x * uSide / uS.x) * 0.5 + 0.5; if (d > 0.3) discard; line = 1.0 - smoothstep(0.09, 0.09 + w, abs(d + 0.1)); float ch = fract((q.x * uSide - abs(q.y) * 0.9) * 0.17 - uTime * 1.5); on = smoothstep(0.0, -w, d) * (0.13 + 0.30 * step(go, uT) + 0.22 * smoothstep(0.42, 0.50, ch) * smoothstep(0.72, 0.62, ch)); }
      else if (uKind < 2.5) { float m = max(abs(q.x), abs(q.y)) + n2 * 0.12, R = uS.x * 0.92; if (m > R + 0.1) discard; line = max(1.0 - smoothstep(0.10, 0.10 + w, abs(m - R + 0.12)), 0.7 * (1.0 - smoothstep(0.04, 0.04 + w, abs(m - R + 0.42)))); on = 0.10 + 0.40 * step(m, R * uT); float ch = 1.0 - texture2D(tSeal, vec2(q.x, -q.y) / R * 0.5 + 0.5).r; on += ch * step(m, R - 0.6) * 0.45 * uT; }
      else if (uKind < 3.5) { float t = (q.y / uS.y) * 0.5 + 0.5, dry = texture2D(tN, vec2(q.x * 0.9, q.y * 0.035)).g, wid = (0.85 + n * 0.9) * (0.35 + 0.65 * smoothstep(0.0, 0.05, t)) * mix(1.0, 1.35, uLock); float d = abs(q.x + n * 0.5) - wid; float at = min(1.0, uT * 1.7); if (t > at) discard; on = smoothstep(w, -w, d) * (0.55 + 0.45 * step(0.42 + 0.25 * smoothstep(0.3, 1.0, t), dry + 0.25)); on *= 0.80 + 0.35 * uLock * sin(uTime * 30.0); line = smoothstep(0.035, 0.0, at - t) * step(at, 0.995) * smoothstep(w, -w, d); }
      else if (uKind > 4.5) { float r = length(q) + n2 * 0.10, R = uS.x * 0.95, dry = texture2D(tN, vec2(atan(q.y, q.x) * 1.4, r * 0.8)).g; if (r > R + 0.15) discard; line = (1.0 - smoothstep(0.09, 0.09 + w, abs(r - R + 0.12) - 0.05 * dry)) * smoothstep(0.24, 0.34, dry + 0.15 + 0.3 * uT); on = 0.10 + 0.32 * smoothstep(w, -w, r - R * uT) * (0.75 + 0.5 * dry) + uLock * (0.16 + 0.12 * sin(uTime * 34.0)); }
      else { vec2 u = vec2(q.x, -q.y) / uS.x * 0.5 + 0.5; on = texture2D(tSeal, u).r * (0.72 + n2 * 0.5) * smoothstep(0.0, 0.25, uA + n * 0.6 - 0.1) * 0.85; }
      vec3 red = mix(vec3(0.62, 0.012, 0.012), vec3(1.55, 0.13, 0.05), clamp(line + uLock * 0.5, 0.0, 1.0)); if (uKind < 3.5) red = mix(red, mix(vec3(0.95, 0.50, 0.14), vec3(1.75, 1.45, 0.90), line), uPale); float a = clamp(max(on, line), 0.0, 1.0) * min(uA * 4.0, 1.0); vec3 c = red * a; float k = ink * (1.0 - a) * min(uA * 4.0, 1.0); gl_FragColor = vec4(c + vec3(0.012, 0.006, 0.02) * k, a + k); }` });
const markPool = [];
function mark(kind, x, z, w, l, o = {}) {
  const m = markPool.find((v) => !v.on) || (() => { const v = { on: false, mesh: new THREE.Mesh(markGeo, markMat.clone()) }; v.u = v.mesh.material.uniforms; v.u.tN.value = noiseTex; v.u.tSeal.value = sealTex; v.mesh.renderOrder = 1; scene.add(v.mesh); markPool.push(v); return v; })();
  m.on = m.mesh.visible = true; m.end = () => { m.on = m.mesh.visible = false; }; m.fade = 0; m.u.uKind.value = MARK_KIND[kind]; m.u.uS.value.set(w, l); m.u.uT.value = 0; m.u.uLock.value = 0; m.u.uA.value = 1; m.u.uSide.value = o.side ?? 1; m.u.uPale.value = 0; m.mesh.scale.set(w, 1, l);
  m.at = (X, Z, yaw = 0) => { m.mesh.position.set(X, groundH(X, Z) + 0.055, Z); m.mesh.rotation.y = yaw; }; m.at(x, z, o.yaw || 0); (o.list || foe.marks).push(m); return m;
}

/* ---- his hands: each is always on its way to somewhere ---- */
const REST = [0.34, 0.30, 0.36, 0.42], OPEN = [0.10, 0.06, 0.10, 0.16], POINT = [0.04, 1.15, 1.25, 1.3], handOf = (k) => emp.hands[k > 0 ? 0 : 1];
function goTo(h, x, y, z, rx = 0, ry = 0, rz = 0, curl = REST, rate = 5, spread = 0.10, thumb = 0.2) { h.to.set(x, y, z); h.turn = [rx, ry, rz]; h.want = curl; h.rate = rate; h.wide = spread; h.toe = thumb; }
function rest(h, rate = 3.4) { goTo(h, 14 * h.k, 1.85, -30.5, 0, -0.12 * h.k, 0, REST, rate); h.busy = false; }
function moveHands(dt) {
  if ((foe.tap -= dt) < -0.9) foe.tap = rand(4, 8);   // while nothing asks for his hands, his fingers drum on the edge of the cliff
  for (const h of emp.hands) {
    h.pain = Math.max(0, (h.pain || 0) - dt * 3); const e = 1 - Math.exp(-dt * h.rate); if (!h.manual) { h.pos.lerp(h.to, e); h.rot.x += (h.turn[0] - h.rot.x) * e; h.rot.y += (h.turn[1] - h.rot.y) * e; h.rot.z += (h.turn[2] - h.rot.z) * e; }
    const drum = !h.busy && foe.tap < 0 && h.k > 0; h.curl.forEach((c, i) => { let w = h.want[i]; if (drum) w += Math.max(0, Math.sin((-foe.tap * 1.1 - (3 - i) * 0.16) * 9)) * (-foe.tap - (3 - i) * 0.16 > 0 && -foe.tap - (3 - i) * 0.16 < 0.35 ? -0.35 : 0); if (h.stuck > 0) w += Math.sin(foe.t * 17 + i * 1.9) * 0.05 + h.pain * 0.35; h.curl[i] = c + (w - c) * (1 - Math.exp(-dt * (drum ? 30 : 9))); }); h.spread += (h.wide - h.spread) * e; h.thumb += (h.toe - h.thumb) * e; h.U2.uWarn.value += ((h.hot ? 0.6 : 0) + h.pain * 0.5 - h.U2.uWarn.value) * Math.min(1, dt * 12);
  }
}

/* ---- blows ---- */
const sfxHand = () => { if (!actx) return; noise(0.8, 'lowpass', 160, 420, 0.34, 1); tone('sine', 46, 70, 0.8, 0.26); }, sfxLock = () => { if (actx) { tone('square', 1320, 1320, 0.05, 0.05); tone('sine', 220, 110, 0.18, 0.16); } }, sfxSlam = () => { if (!actx) return; sfxBoom(1.1); noise(0.5, 'lowpass', 2600, 120, 0.6); tone('sine', 78, 24, 0.9, 0.55); noise(1.4, 'lowpass', 300, 50, 0.3, 1, 0.12); };
const sfxKing = (g = 0.2, d = 1.6) => { sfxVoice([46, 58, 52, 38], d, g, 260, 13); sfxVoice([92, 118, 104, 74], d, g * 0.5, 620, 19); if (actx) noise(d, 'lowpass', 240, 90, g * 0.9); }, sfxGong = (g = 1) => { if (!actx) return; for (const [f, a, d] of [[62, 0.40, 3.2], [98, 0.24, 2.8], [147.6, 0.15, 2.4], [211, 0.10, 2.0], [283, 0.07, 1.6], [397, 0.05, 1.1]]) tone('sine', f * 1.01, f, d, a * g); noise(0.3, 'bandpass', 900, 300, 0.2 * g, 1.2); };
function* palm(h) {   // the shadow of a hand comes after the hero, stands still, and then the hand itself is there
  cue('palm', h.k); const S = now3(), Q = quarry(), P = Q.p, a = { x: P.x, z: P.z }, m = mark('palm', a.x, a.z, 4.6, 6.4, { side: h.k }), all = S.shadow + S.lock; h.busy = true; let yaw = 0; sfxHand(); tellOnce('palm', '⚠️ 地上嘅掌影跟住你：佢一停定就閃開', 2400);
  const over = (y, back, tip, rate) => { yaw = Math.atan2(a.x - EMP.shoulder[0] * EMP.size * h.k, a.z - EMP.z); m.at(a.x, a.z, yaw); goTo(h, a.x - Math.sin(yaw) * back, y, a.z - Math.cos(yaw) * back, tip, yaw, 0, OPEN, rate, 0.24, 0.05); };   // held up like a wall, with the palm towards the hero
  for (let t = 0; t < S.shadow; t += foe.dt) { const e = 1 - Math.exp(-foe.dt * 7); const L = S.lead * 2 * t / S.shadow; a.x += (P.x + Q.vx * L - a.x) * e; a.z += (P.z + Q.vz * L - a.z) * e; m.u.uT.value = t / all; over(8.6, 11.5, -1.12, 6); yield; }
  m.u.uLock.value = 1; h.hot = true; sfxLock(); for (let t = 0; t < S.lock; t += foe.dt) { m.u.uT.value = (S.shadow + t) / all; over(10.6, 13, -1.35, 7); yield; }
  h.manual = true; const p0 = h.pos.clone(), r0 = h.rot.x, X = a.x - Math.sin(yaw) * 2.6, Z = a.z - Math.cos(yaw) * 2.6; yield* during(0.17, (k) => { const e = Math.pow(k, 1.6); h.pos.set(p0.x + (X - p0.x) * e, p0.y + (1.1 - p0.y) * e + 5 * Math.sin(k * Math.PI) * (1 - k), p0.z + (Z - p0.z) * e); h.rot.set(r0 * (1 - e), yaw, 0); });
  h.manual = h.hot = false; goTo(h, h.pos.x, 1.1, h.pos.z, 0, yaw, 0, [0.02, 0.02, 0.02, 0.05], 20, 0.26, 0.0); m.end();
  const c = new THREE.Vector3(a.x, groundH(a.x, a.z), a.z), dx = PLAYER_POS.x - a.x, dz = PLAYER_POS.z - a.z, cs = Math.cos(yaw), sn = Math.sin(yaw), u = dx * cs - dz * sn, v = dx * sn + dz * cs; if (Math.abs(u) < 2.6 && v > -3.4 && v < 5.2) smite(24); h.wall = { x: a.x, z: a.z, cs, sn };
  sfxSlam(); addShake(0.9, c); punch(tmpV.set(0, -1, 0), 0.3, 0.5); dustRing(a.x, a.z, 5.5, SMOKE.snow, 44); shockFront(c, 18, 0.8); spawnCracks(a.x, a.z, 6.5, PAL[foe.weak], 5); spawnDebris(c.clone().setY(c.y + 0.4), 12, 1.0, iceMat, 1.3); damageStructures(c.clone().setY(c.y + 1), 3.6, 2); spawnWave(c, 0.6, 0.5, 0.4);
  h.stuck = S.stick; tellOnce('stuck', '✋ 隻手卡咗喺冰入面，快啲打佢！', 2200); while (h.stuck > 0) { h.stuck -= foe.dt; yield; }
  h.stuck = 0; h.wall = null; if (actx) noise(0.35, 'bandpass', 700, 1800, 0.2, 1); dustKick(a.x, a.z, 0.8, 8, SMOKE.snow); rest(h);
}
function* palms() { const a = Math.random() < 0.5 ? 1 : -1, n = foe.stage > 1 ? 3 : 2; for (let i = 0; i < n; i++) { const h = handOf(i % 2 ? -a : a); while (h.busy) yield; foe.run.push(palm(h)); yield* pause(foe.stage > 1 ? 1.15 : 1.45); } while (emp.hands.some((h) => h.busy)) yield; }
function* sweep(h, z = clamp(quarry().p.z, -23, 3)) {   // the whole forearm, from one side of the pool to the other
  cue('sweep', h.k, z); const S = now3(), s = h.k, m = mark('strip', 0, z, 20.5, 3.3, { side: -s }); h.busy = true; sfxHand(); tellOnce('sweep', '⚠️ 橫掃：飛起，或者行出紅色地帶', 2400);
  const put = (x, r) => goTo(h, x * s, 2.7, z - 3.4, 0.05, 0, -s * 1.35, [0.12, 0.10, 0.12, 0.16], r, 0.07, 0.1); put(24, 5); yield* during(S.sweep, (k) => { m.u.uT.value = k; h.hot = k > 0.6; if (k > 0.75) put(26, 7); }); m.u.uLock.value = 1;
  if (actx) { noise(0.75, 'bandpass', 220, 1500, 0.55, 0.8); tone('sine', 60, 42, 0.7, 0.4); } h.manual = true; const x0 = h.pos.x; let hit = false, trail = 0;
  yield* during(0.62, (k) => { const e = k * k * (3 - 2 * k), was = h.pos.x; h.pos.x = x0 + (-23 * s - x0) * e; h.pos.y = 2.4; if (!hit && Math.min(Math.abs(h.pos.x - PLAYER_POS.x), Math.abs(was - PLAYER_POS.x)) < 2.6 && Math.abs(PLAYER_POS.z - z) < 3.5 && fly.h < 3.6) { hit = true; smite(22); }
    for (trail += Math.abs(h.pos.x - was); trail > 0.8; trail -= 0.8) { for (let i = 0; i < 3; i++) puff(h.pos.x, rand(0.1, 0.5), z + rand(-3, 3.4), -s * rand(4, 11), rand(1, 4), rand(-1.5, 1.5), { life: rand(0.7, 1.4), s0: 0.2, s1: rand(0.45, 1.0), drag: 2.2, thin: 0.25, tear: 0.15, kind: SMOKE.snow }); } damageStructures(tmpV.set(h.pos.x, 1.2, z).clone(), 2.6, 1.6); addShake(0.05, PLAYER_POS); });
  h.manual = h.hot = false; m.end(); rest(h);
}
// two things at once: from the second mask on he no longer waits for one hand to be done before he uses the other
function* cross() { const s = Math.random() < 0.5 ? 1 : -1; foe.run.push(palm(handOf(s))); yield* pause(0.55); yield* lines(handOf(-s)); }
function* broom() { const s = Math.random() < 0.5 ? 1 : -1; foe.run.push(sweep(handOf(s))); yield* pause(foe.stage > 1 ? 0.9 : 1.3); yield* palm(handOf(-s)); }
function* storm() { const s = Math.random() < 0.5 ? 1 : -1; foe.run.push(seals(handOf(s))); yield* pause(1.1); yield* palm(handOf(-s)); }
function* sweeps() { const a = Math.random() < 0.5 ? 1 : -1; yield* sweep(handOf(a)); yield* pause(0.15); yield* sweep(handOf(-a)); }
/* a seal of jade, as large as a house */
const sealGeo = () => { const S = new EmpShape(), J = EK.jade; S.put(new THREE.BoxGeometry(5.2, 3.0, 5.2), eAt(0, 0.1, 0), J, [-2, 0]); S.put(new THREE.BoxGeometry(5.5, 0.35, 5.5), eAt(0, -1.35, 0), EK.gold); S.put(new THREE.BoxGeometry(5.0, 0.3, 5.0), eAt(0, -1.62, 0), EK.red, [0, 0]); S.put(new THREE.BoxGeometry(4.4, 0.4, 4.4), eAt(0, 1.8, 0), EK.gold);
  const c = [[-1.2, 2.2], [-1.0, 3.2], [-0.1, 3.7], [0.7, 3.1], [1.4, 3.6], [1.7, 2.6]]; for (let i = 0; i < 40; i++) { const t = i / 39 * (c.length - 1), k = Math.min(c.length - 2, Math.floor(t)), f = t - k, x = c[k][0] + (c[k + 1][0] - c[k][0]) * f, y = c[k][1] + (c[k + 1][1] - c[k][1]) * f; S.put(new THREE.IcosahedronGeometry(0.5 + 0.25 * Math.sin(i / 39 * 3.14), 1), eAt(x, y, Math.sin(i * 0.35) * 0.35), J, [-1, 0]); if (i % 4 === 0) S.put(new THREE.ConeGeometry(0.2, 0.7, 5), eAt(x, y + 0.7, Math.sin(i * 0.35) * 0.35), EK.gold); } return S.geo(); };   // a coiled beast for a handle
function newSeal() { let s = foe.seals.find((v) => !v.on); if (!s) { const U = { uGone: { value: 0 }, uWarn: { value: 0 } }, g = new THREE.Group(), ms = empMats(EMP_VS, U, THREE.DoubleSide); foe.sealGeo ||= sealGeo(); for (const m of ms) { const o = new THREE.Mesh(foe.sealGeo, m); o.frustumCulled = false; g.add(o); } g.scale.setScalar(0.88); scene.add(g); s = { g, U, on: false }; foe.seals.push(s); } s.on = true; s.U.uGone.value = 0; s.g.visible = true; return s; }
function* oneSeal(x, z) {
  cue('seal', x, z);
  const T = now3().seal, m = mark('square', x, z, 3.0, 3.0), s = newSeal(), y0 = 30, spin = rand(-0.2, 0.2); s.g.rotation.y = 0; if (actx) tone('sine', 1500, 340, T, 0.05);
  yield* during(T, (k) => { m.u.uT.value = k; const e = k < 0.78 ? k * 0.12 : 0.0936 + Math.pow((k - 0.78) / 0.22, 2) * 0.9064; s.g.position.set(x, y0 + (1.6 - y0) * e, z); s.g.rotation.y = spin * (1 - e); }); m.end(); const under = Math.abs(PLAYER_POS.x - x) < 3.0 && Math.abs(PLAYER_POS.z - z) < 3.0 && fly.h < 5.5; if (under) smite(22);
  const c = new THREE.Vector3(x, groundH(x, z), z); sfxSlam(); sfxRock(1); addShake(0.8, c); dustRing(x, z, 5, SMOKE.snow, 36); shockFront(c, 14, 0.7); spawnDebris(c.clone().setY(c.y + 0.3), 8, 0.9, iceMat, 1.2); damageStructures(c.clone().setY(c.y + 1), 3.2, 2); const p = mark('print', x, z, 2.7, 2.7); p.fade = 6;
  yield* pause(under ? 0.12 : 0.9); yield* during(under ? 0.4 : 0.8, (k) => { s.U.uGone.value = k; }); s.on = false; s.g.visible = false;
}
function* seals(h = handOf(Math.random() < 0.5 ? 1 : -1)) {
  cue('seals', h.k); const n = foe.stage + 1; h.busy = true; goTo(h, 9 * h.k, 15, -36, -0.9, 0, 0, OPEN, 4, 0.2); sfxHand(); tellOnce('seal', '⚠️ 玉璽要蓋落嚟：行出紅框！', 2200); yield* pause(0.45);
  for (let i = 0; i < n; i++) { const a = rand(0, 6.28), r = i ? rand(3.5, 6) : 0, Q = quarry(); if (!coop.guest) foe.run.push(oneSeal(clamp(Q.p.x + Q.vx * 0.35 + Math.cos(a) * r, -16, 16), clamp(Q.p.z + Q.vz * 0.35 + Math.sin(a) * r, -27, 8))); yield* pause(0.6); } goTo(h, 9 * h.k, 4, -33, 0.1, 0, 0, OPEN, 7, 0.2); yield* pause(now3().seal); rest(h);
}
function* oneLine(ox, ang, T) {   // a stroke of red, from his side of the pool right through the hero and out behind
  cue('line', ox, ang, T); const oz = -31, L = 23, dx = Math.sin(ang), dz = Math.cos(ang), m = mark('line', ox + dx * L, oz + dz * L, 2.0, L, { yaw: ang }); if (actx) noise(T * 0.6, 'bandpass', 900, 2600, 0.16, 1.4); yield* during(T, (k) => { m.u.uT.value = k; m.u.uLock.value = k > 0.8 ? 1 : 0; }); m.end();
  const u = PLAYER_POS.x - ox, v = PLAYER_POS.z - oz, along = u * dx + v * dz, off = Math.abs(u * dz - v * dx); if (off < 1.6 && along > 0 && along < L * 2 && fly.h < 4.4) smite(16);
  const pts = Array.from({ length: SCAR_N }, (_, i) => { const t = i / (SCAR_N - 1) * L * 2, w = Math.sin(t * 0.8) * 0.12; return { x: ox + dx * t + dz * w, z: oz + dz * t - dx * w, w: Math.min(1, i / 3) }; }); carve(pts, 0.5, 220); sfxSlash(2); if (actx) noise(0.5, 'lowpass', 1800, 140, 0.4); addShake(0.35, PLAYER_POS);
  for (let i = 0; i < 15; i++) { const t = (i + 0.5) / 15 * L * 2, p = new THREE.Vector3(ox + dx * t, 0.1, oz + dz * t); if (i % 3 === 0) spawnSpikes(p, AXIS_Y, 0.8, 9, INK_PAL.core, INK_PAL.body); for (let j = 0; j < 3 * PQ; j++) puff(p.x + rand(-0.6, 0.6), 0.1, p.z + rand(-0.6, 0.6), rand(-1, 1), rand(4, 11), rand(-1, 1), { life: rand(0.5, 1.0), s0: 0.15, s1: rand(0.3, 0.7), drag: 3.4, heat: 0.8, cool: 0.25, kind: INK_SMOKE, tear: 0.2 }); }
}
function* lines(h = handOf(Math.random() < 0.5 ? 1 : -1)) {
  cue('lines', h.k); const n = foe.stage + 1; h.busy = true; goTo(h, 8 * h.k, 9, -34, 0.25, 0, 0, POINT, 6, 0.05, 0.9); tellOnce('line', '⚠️ 朱批：行開條紅線，或者開護盾', 2200); yield* pause(0.35);
  for (let i = 0; i < n; i++) { const ox = i % 3 === 0 ? 0 : i % 3 === 1 ? -9 : 9; goTo(h, 8 * h.k + ox * 0.2, 5.5, -33, 0.45, 0, 0, POINT, 9, 0.05, 0.9); if (!coop.guest) foe.run.push(oneLine(ox, Math.atan2(quarry().p.x - ox, quarry().p.z + 31), now3().line)); yield* pause(0.5); } yield* pause(now3().line * 0.7); rest(h);
}

/* ---- words. Each is kept as a picture: red says where there is ink, green how late in the writing it comes ---- */
const WORDS = {
  ban: { ch: '禁', name: '敕令・禁', dur: [3.6, 3.1, 2.7], hp: 70, size: 4.3, strokes: [[.08, .17, .46, .15], [.27, .04, .27, .46], [.26, .18, .06, .40], [.28, .19, .45, .36], [.53, .16, .94, .15], [.73, .04, .73, .47], [.72, .18, .52, .38], [.74, .18, .96, .40], [.22, .53, .78, .52], [.08, .67, .92, .66], [.50, .67, .50, .93, .41, .93], [.28, .73, .12, .90], [.68, .73, .88, .88]] },
  kneel: { ch: '跪', name: '敕令・跪', dur: [3.6, 3.2, 2.8], hp: 70, size: 4.3, strokes: [[.10, .10, .10, .36], [.10, .10, .39, .10, .39, .34], [.10, .35, .39, .34], [.26, .36, .26, .84], [.27, .57, .42, .56], [.11, .52, .12, .86], [.04, .89, .44, .78], [.62, .04, .44, .28], [.58, .12, .78, .12, .70, .26], [.48, .28, .96, .27], [.55, .29, .53, .65, .42, .94], [.64, .42, .86, .41, .85, .62, .76, .62], [.65, .43, .65, .90, .94, .90, .95, .76]] },
  doom: { ch: '滅', name: '天威・滅', dur: [7, 7, 7], hp: 160, size: 6.0, strokes: [[.08, .10, .20, .20], [.04, .34, .16, .43], [.07, .92, .21, .58], [.30, .22, .96, .21], [.32, .22, .31, .60, .21, .94], [.40, .38, .62, .37], [.42, .50, .39, .62], [.64, .46, .57, .60], [.52, .42, .50, .66, .35, .90], [.52, .64, .66, .86], [.68, .04, .74, .50, .92, .92, .97, .76], [.90, .36, .80, .62, .60, .92], [.78, .06, .90, .14]] },
};
function wordTex(W) {
  const n = 320, mk = () => { const c = document.createElement('canvas'); c.width = c.height = n; return c.getContext('2d', { willReadFrequently: true }); }, A = mk(), B = mk(); for (const g of [A, B]) { g.fillStyle = '#000'; g.fillRect(0, 0, n, n); } A.fillStyle = '#fff'; A.font = `900 ${n * 0.9 | 0}px "Hiragino Mincho ProN","Songti TC","Noto Serif TC",serif`; A.textAlign = 'center'; A.textBaseline = 'middle'; A.fillText(W.ch, n / 2, n * 0.53);
  B.fillStyle = '#fff'; B.fillRect(0, 0, n, n); B.lineCap = 'round'; const S = W.strokes; for (const wide of [0.30, 0.17, 0.10]) S.forEach((s, i) => { const P = []; for (let k = 0; k < s.length - 2; k += 2) for (let j = 0; j < 12; j++) P.push([s[k] + (s[k + 2] - s[k]) * j / 12, s[k + 1] + (s[k + 3] - s[k + 1]) * j / 12]); P.push(s.slice(-2)); for (let j = 0; j < P.length - 1; j++) { const v = Math.round((i + j / P.length) / S.length * 250); B.strokeStyle = `rgb(${v},${v},${v})`; B.lineWidth = wide * n; B.beginPath(); B.moveTo((0.05 + P[j][0] * 0.9) * n, (0.06 + P[j][1] * 0.9) * n); B.lineTo((0.05 + P[j + 1][0] * 0.9) * n, (0.06 + P[j + 1][1] * 0.9) * n); B.stroke(); } });
  const a = A.getImageData(0, 0, n, n), b = B.getImageData(0, 0, n, n); for (let i = 0; i < a.data.length; i += 4) a.data[i + 1] = b.data[i]; A.putImageData(a, 0, 0); const t = new THREE.CanvasTexture(A.canvas); t.anisotropy = 4; return t;
}
const wordMat = new THREE.ShaderMaterial({ ...PREMUL, side: THREE.DoubleSide, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', uniforms: { tW: { value: null }, tN: { value: noiseTex }, tB: { value: brushTex }, uGo: { value: 0 }, uDone: { value: 0 }, uCut: { value: 0 }, uAng: { value: 0 }, uA: { value: 1 }, uTime: { value: 0 }, uHurt: { value: 0 } },
  fragmentShader: `uniform sampler2D tW, tN, tB; uniform float uGo, uDone, uCut, uAng, uA, uTime, uHurt; varying vec2 vUv;
    void main(){ vec2 p = (vUv - 0.5) * 2.6, d = vec2(cos(uAng), sin(uAng)), nn = vec2(-d.y, d.x); float s = dot(p, nn) >= 0.0 ? 1.0 : -1.0, gap = abs(dot(p, nn)); p -= (d * s * 0.42 + nn * s * 0.30) * uCut; float side = dot(p, nn) * s; bool lost = uCut > 0.0 && side < 0.0;
      float n = texture2D(tN, p * 0.33 + uTime * 0.02).r, n2 = texture2D(tN, p * 1.3 - uTime * 0.05).g, b = texture2D(tB, p * 0.45).b; vec2 q = p * 0.5 + 0.5 + (vec2(n, n2) - 0.5) * 0.012; bool in1 = q.x > 0.0 && q.x < 1.0 && q.y > 0.0 && q.y < 1.0; vec4 t = in1 ? texture2D(tW, q) : vec4(0.0); if (lost) t = vec4(0.0);
      float w = fwidth(t.r) + 0.02, ink = smoothstep(0.42 - w, 0.42 + w, t.r + (b - 0.5) * 0.25) * step(t.g, uGo), wet = ink * smoothstep(0.10, 0.0, uGo - t.g) * (1.0 - uDone); float r = length(p) + (n - 0.5) * 0.9 + (n2 - 0.5) * 0.25, blot = smoothstep(1.16, 0.92, r) * smoothstep(0.0, 0.12, uGo) * (lost ? 0.0 : 1.0);
      float halo = in1 && !lost ? texture2D(tW, q, 4.0).r * step(texture2D(tW, q, 4.0).g * 0.9, uGo) : 0.0; float gone = uCut * 1.15 + (1.0 - uA) * 1.2; float keep = smoothstep(gone - 0.02, gone + 0.06, n * 0.75 + n2 * 0.35 + 0.02); if (gone <= 0.0) keep = 1.0;
      vec3 red = mix(vec3(0.95, 0.035, 0.030), vec3(2.3, 0.42, 0.14), max(wet, uDone * (0.45 + 0.25 * sin(uTime * 7.0)))); red = mix(red, vec3(2.6, 2.3, 2.0), uHurt * 0.8); float al = blot * 0.80; vec3 c = vec3(0.012, 0.006, 0.020) * al; c += vec3(0.75, 0.03, 0.02) * halo * 0.55 * (0.7 + 0.5 * uDone); c = mix(c, red, ink); al = max(al, ink); float edge = uCut > 0.0 ? smoothstep(0.05, 0.0, abs(side)) * step(uCut, 0.7) * step(length(p), 1.1) : 0.0; c += vec3(2.4, 1.1, 0.8) * edge; al = max(al, edge); gl_FragColor = vec4(c, al) * keep; }` });
function newWord(kind, x, y, z) {
  const W = WORDS[kind]; W.tex ||= wordTex(W); let w = foe.words.find((v) => !v.on); if (!w) { w = { m: new THREE.Mesh(quadGeo, wordMat.clone()) }; w.u = w.m.material.uniforms; w.u.tN.value = noiseTex; w.u.tB.value = brushTex; w.m.renderOrder = 5; w.m.frustumCulled = false; scene.add(w.m); foe.words.push(w); }
  w.u.tW.value = W.tex; Object.assign(w, { on: true, alive: true, isSnowball: true, isWord: true, weak: null, radius: W.size * 0.62, kind, W, t: 0, hp: W.hp, done: false, cut: 0, ang: undefined, a: 1, hurt: 0, pos: new THREE.Vector3(x, y, z), center: (o) => o.copy(w.pos),
    hit(dmg = 0, dir, kb, el) { if (!w.alive) return; w.hurt = 1; w.hp -= el === BLADE ? 85 : dmg; if (w.hp > 0) { popup(el === BLADE ? '再斬！' : '用墨刃斬！', w.pos.clone().setY(w.pos.y + 2.5), false, 'weak'); return; } broken(w, dir); },
    fade() { w.alive = false; w.a = 0.999; unlist(w); } });
  w.u.uGo.value = 0; w.u.uDone.value = 0; w.u.uCut.value = 0; w.u.uA.value = 1; w.m.scale.setScalar(W.size * 1.3); w.m.visible = true; hittables.push(w); return w;
}
const unlist = (h) => { const i = hittables.indexOf(h); if (i >= 0) hittables.splice(i, 1); };
function broken(w, dir, theirs = false) {   // the stroke that undoes a stroke
  if (coop.on && !theirs) mail('broke', w.kind);
  w.alive = false; w.cut = 0.001; unlist(w); w.u.uAng.value = w.ang ?? (dir ? Math.atan2(dir.y, dir.x) : -0.6); const p = w.pos.clone(); if (w.kind === 'ban') foe.ban = -1; if (w.kind === 'kneel') foe.kneel = 0;
  popup(`斬破「${w.W.ch}」！`, p.clone().setY(p.y + 2), true, 'gold'); score += 60; takeBack(w.kind === 'doom' ? 15 : 8, 18); starFlash(p, 8, INK_PAL, 0.2); spawnWave(p, 0.9, 0.7, 0.5); slowmo.t = Math.max(slowmo.t, 0.45); hitStop = Math.max(hitStop, 0.09); addShake(0.4, p); sfxCut(); sfxGong(0.35); if (actx) [1568, 2093, 2637].forEach((f, i) => tone('triangle', f, f * 0.97, 0.5, 0.07, i * 0.05));
  for (let i = 0; i < 22 * PQ + 6; i++) { tmpV.randomDirection(); puff(p.x + tmpV.x * 2, p.y + tmpV.y * 2, p.z, tmpV.x * 7, tmpV.y * 7 + 1, tmpV.z * 4 + 2, { life: rand(0.5, 1.1), s0: 0.2, s1: rand(0.4, 1.0), drag: 4, kind: INK_SMOKE, heat: 0.6, tear: 0.12, floor: false }); }
  sfxKing(0.10, 0.6); emp.jolt = 1; if (!coop.guest) loosenHim(w.kind === 'doom' ? 50 : 30);
}
function* write(kind, x, y, z, k, free = false) {   // his finger goes along every stroke
  cue('word', kind, x, y, z, k); const W = WORDS[kind], T = W.dur[foe.stage], w = newWord(kind, x, y, z), h = handOf(k), S = W.strokes; while (h.busy) yield; h.busy = true; let last = -1; sfxGong(0.5); tell(`✍️ 佢寫緊「${W.ch}」：用墨刃斬爛個字！`, Math.min(2600, T * 800));
  while (w.t < T && w.alive) { w.t += foe.dt; const go = Math.min(0.9999, w.t / T), i = Math.floor(go * S.length), s = S[i], f = go * S.length - i, n = s.length / 2 - 1, j = Math.min(n - 1, Math.floor(f * n)), g = f * n - j, u = s[j * 2] + (s[j * 2 + 2] - s[j * 2]) * g, v = s[j * 2 + 1] + (s[j * 2 + 3] - s[j * 2 + 1]) * g; w.u.uGo.value = go; goTo(h, x + (u - 0.5) * 2 * W.size + 1.4 * k, y + (0.5 - v) * 2 * W.size, z - 7.8, -0.02, 0, 0, POINT, 15, 0.03, 0.9);
    if (i !== last) { last = i; if (actx) { noise(0.24, 'bandpass', 480 + i * 45, 1500 + i * 80, 0.24, 1.1); tone('sine', 74, 52, 0.25, kind === 'doom' ? 0.34 : 0.18); } if (kind === 'doom') addShake(0.06 + 0.02 * i, PLAYER_POS); } yield; }
  if (!w.alive) { goTo(h, h.pos.x + 3 * k, h.pos.y + 4, h.pos.z - 4, -0.7, 0, 0, OPEN, 9, 0.3); yield* pause(0.5); rest(h); return; } rest(h); w.done = true; w.u.uGo.value = 1.01; ORDERS[kind](w);
}
const ORDERS = {
  ban(w) { const c = stats.casts, i = c[elem] > 0 && Math.random() < 0.35 ? elem : c.indexOf(Math.max(...c)); foe.ban = i; foe.banT = 16; w.life = 16; banner(`${ELEMS[i].name}系被禁`, '轉第二個屬性，或者用墨刃斬爛個「禁」字', 2600); sfxGong(0.8); addShake(0.3, PLAYER_POS); if (elem === i) { charge = overcharge = 0; } },
  kneel(w) { foe.kneel = 10; w.life = 10; banner('跪下', '行得慢、飛唔起：用墨刃斬爛個「跪」字', 2600); sfxGong(0.9); addShake(0.6, PLAYER_POS); fly.v = Math.min(fly.v, -4); dustRing(PLAYER_POS.x, PLAYER_POS.z, 3, SMOKE.snow, 22); spawnSigil(PLAYER_POS.clone().setY(groundH(PLAYER_POS.x, PLAYER_POS.z) + 0.08), AXIS_Y, 2.6, 1, 1.6, { open: 0.15, spin: -2 }); },
  doom(w) { w.fade(); const c = PLAYER_POS.clone(); impactFrame(c, 0.12, INK_PAL.body); sfxSlam(); sfxGong(1.2); sfxKing(0.22, 1.6); blast(c.clone().setY(c.y + 0.6), 4.2, 'fire', { light: 0xff5030 }); spawnCracks(c.x, c.z, 9, PAL.fire, 5); damageStructures(c, 14, 2); shockFront(c, 30, 1); addShake(1, c); hurtPlayer(55, null, true); banner('滅', '下次一見佢寫呢個字，就要斬爛佢', 2200); },
};
function* ban() { const s = Math.random() < 0.5 ? 1 : -1; if (foe.stage) foe.run.push(palm(handOf(-s))); yield* write('ban', 7.4 * s, 9.8, -21, s); }
function* kneel() { const s = Math.random() < 0.5 ? 1 : -1; yield* write('kneel', 7.4 * s, 9.8, -21, s); if (foe.kneel > 0) { yield* pause(0.3); yield* palm(handOf(-s)); } }
function* doom() { const s = 1; foe.run.push((function* () { yield* pause(2.4); const h = handOf(-s); if (!h.busy) yield* palm(h); })()); yield* write('doom', 0, 10.6, -22, s); }
function updateWords(dt) {
  for (const w of foe.words) { if (!w.on) continue; const u = w.u; u.uTime.value += dt; w.hurt = Math.max(0, w.hurt - dt * 5); u.uHurt.value = w.hurt; w.m.position.copy(w.pos); w.m.position.y += Math.sin(u.uTime.value * 1.3) * 0.12; w.m.lookAt(camera.position); u.uDone.value += ((w.done ? 1 : 0) - u.uDone.value) * Math.min(1, dt * 6);
    if (w.cut > 0) { w.cut += dt * 1.5; u.uCut.value = 1 - Math.pow(1 - Math.min(1, w.cut), 3); if (w.cut >= 1) w.on = w.m.visible = false; } else if (!w.alive) { w.a -= dt * 2.2; u.uA.value = Math.max(0, w.a); if (w.a <= 0) w.on = w.m.visible = false; } else if (w.done && (w.life -= dt) <= 0) { w.fade(); if (w.kind === 'ban') foe.ban = -1; if (w.kind === 'kneel') foe.kneel = 0; } }
}

/* ---- how he rules: one thing after the other, never the same twice ---- */
const DEEDS = { palm: () => palm(handOf(quarry().p.x + rand(-6, 6) > 0 ? 1 : -1)), palms, sweep: () => sweep(handOf(Math.random() < 0.5 ? 1 : -1)), sweeps, cross, broom, storm, seal: () => seals(), line: () => lines(), lines: () => lines(), ban, kneel, doom };
// once the mask has cracked there is no standing still any more: whatever his hands are doing, red strokes keep coming down where the hero is going to be
function* pester() { for (;;) { yield* pause(foe.stage > 1 ? rand(2.6, 3.6) : rand(3.8, 5.2)); if (foe.marks.filter((m) => m.on && m.u.uKind.value === MARK_KIND.line).length > 1) continue; const ox = rand(-13, 13), T = now3().line, Q = quarry(); foe.run.push(oneLine(ox, Math.atan2(Q.p.x + Q.vx * T * 0.55 - ox, Q.p.z + Q.vz * T * 0.55 + 31), T)); } }
function* reign() { if (coop.guest) return; yield* pause(0.9); if (foe.stage > 0) foe.run.push(pester()); foe.deck = []; for (;;) { if (!foe.deck.length) foe.deck = [...now3().deck]; const d = foe.deck.shift(); turnEye(); yield* DEEDS[d](); while (emp.hands.some((h) => h.busy && h.stuck <= 0)) yield; yield* pause(now3().gap); } }
// his bearing breaks: the face comes down to the edge of the cliff
function* slump() {
  foe.down = 7; takeBack(12, 30); banner('破綻！', '佢塊面跌咗落嚟，趁而家打！', 2200); slowmo.t = Math.max(slowmo.t, 0.6); sfxKing(0.2, 1.2); sfxGong(0.6); for (const h of emp.hands) { h.busy = true; goTo(h, 17.5 * h.k, 1.2, -27, 0, 0.5 * h.k, 0, [0.6, 0.55, 0.6, 0.7], 3.5, 0.2); } emp.bow = 1; yield* pause(0.55); { const c = facePos(new THREE.Vector3()); sfxSlam(); addShake(0.9, c); dustRing(c.x, c.z, 8, SMOKE.snow, 50); shockFront(c.clone().setY(0), 22, 0.8); }
  while (foe.down > 0) { foe.down -= foe.dt; foe.crack = Math.max(0, foe.down / 7 * 100); yield; } foe.crack = 0; foe.down = 0; emp.bow = 0; foe.guard = 1.1; sfxKing(0.24, 1.4); shockFront(new THREE.Vector3(0, 0, -30), 30, 0.9); for (const h of emp.hands) rest(h, 4); yield* pause(1.1); foe.guard = 0; foe.run.push(reign());
}
// what is under the mask; and after that, what is under the calm
const BLINK = (k) => (viewMode === 'third' && !calmFlash ? playShots(k) : 0);
function* change() {
  const s = foe.stage, face = facePos(new THREE.Vector3()); foe.crack = 0; foe.down = 0; emp.bow = 0; foe.guard = 9; for (const h of emp.hands) { h.busy = true; goTo(h, 15 * h.k, 1.9, -30, 0, -0.1 * h.k, 0, [0.7, 0.65, 0.7, 0.8], 5, 0.16); } emp.nod = 0.4; if (actx) tone('sine', 90, 40, 1.4, 0.4);
  if (cine.t < 0 && !hound.on) BLINK([{ name: 'face', dur: s === 1 ? 2.9 : 3.0, set(k, o) { facePos(face); o.pos.set(face.x + 5.5 - 2 * k, face.y - 6 + k, face.z + 17 - 5 * k); o.look.copy(face); o.look.y += 0.4; o.fov = 46 - 8 * k; o.roll = 0.05 * (1 - k); o.dof = 0; o.focus = 14; } }]);
  yield* pause(0.75); emp.nod = -0.28;
  if (s === 1) { sfxCrunch(1.4); sfxKing(0.26, 2.2); spawnDebris(facePos(face).clone(), 16, 1.4, iceMat, 1.5); starFlash(face, 9, PAL[foe.weak], 0.2); addShake(0.7, PLAYER_POS); yield* during(0.55, (k) => { empU.uCrack.value = k; }); yield* pause(0.25); if (actx) tone('sawtooth', 58, 44, 1.5, 0.12); yield* during(0.22, (k) => { empU.uEyes.value = k; }); MOOD.target = 0.46; banner('面具裂開', `弱點轉咗：${ELEMS[ELEM_IDS.indexOf(foe.weak)].name}系`, 3000); }
  else { emp.snap = 0.001; sfxCrunch(0.8); if (actx) for (let i = 0; i < 18; i++) tone('sine', rand(1800, 3600), 900, 0.06, 0.04, rand(0.05, 1.2)); yield* pause(0.4); sfxKing(0.30, 2.6); MOOD.target = 1; addShake(1, PLAYER_POS); shockFront(new THREE.Vector3(0, 0, -30), 36, 1); yield* during(1.0, (k) => { empU.uBurn.value = k; }); banner('天威', `弱點轉咗：${ELEMS[ELEM_IDS.indexOf(foe.weak)].name}系・見到「滅」字即刻斬爛佢`, 3400); }
  emp.nod = 0; yield* pause(1.0); foe.guard = 0; for (const h of emp.hands) rest(h); foe.run.push(reign());
}

/* ---- the character in the sky, struck out ---- */
const strikeOut = (() => { const mat = new THREE.ShaderMaterial({ ...PREMUL, side: THREE.DoubleSide, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', uniforms: { uGo: { value: 0 }, uGone: { value: 0 }, tN: { value: noiseTex } },
  fragmentShader: `uniform float uGo, uGone; uniform sampler2D tN; varying vec2 vUv; void main(){ float x = vUv.x, y = (vUv.y - 0.5) * 2.0, h = texture2D(tN, vec2(x * 0.5, vUv.y * 2.3)).g, n = texture2D(tN, vec2(x * 1.6, vUv.y * 0.6)).r; if (x > uGo) discard; float e = abs(y) + (n - 0.5) * 0.5 - (0.62 + 0.25 * smoothstep(0.0, 0.08, x) - 0.35 * smoothstep(0.55, 1.0, x)); float a = smoothstep(0.03, -0.03, e) * step(0.30 + 0.42 * smoothstep(0.35, 1.0, x), h + 0.32); if (uGone > 0.0) a *= smoothstep(uGone - 0.05, uGone + 0.05, n * 0.8 + h * 0.3); vec3 c = mix(vec3(0.80, 0.022, 0.016), vec3(2.4, 0.5, 0.15), smoothstep(0.05, 0.0, uGo - x) * step(uGo, 0.995) + (uGone > 0.0 ? 0.8 : 0.0)); gl_FragColor = vec4(c * a, a); }` });
  const m = new THREE.Mesh(quadGeo, mat); m.renderOrder = 2; m.visible = false; m.frustumCulled = false; scene.add(m); return { m, u: mat.uniforms }; })();
/* ---- the names go home ---- */
const homing2 = (() => { const N = 110, r = seeded(5), g = new THREE.InstancedBufferGeometry(); g.index = quadGeo.index; g.setAttribute('position', quadGeo.attributes.position); g.setAttribute('uv', quadGeo.attributes.uv); const cell = new Float32Array(N * 2), at = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < N; i++) { cell[i * 2] = Math.floor(r() * 8); cell[i * 2 + 1] = Math.floor(r() * 16); } g.setAttribute('iCell', new THREE.InstancedBufferAttribute(cell, 2)); g.setAttribute('iAt', at); g.instanceCount = N;
  const mat = new THREE.ShaderMaterial({ ...PREMUL, uniforms: { tName: { value: nameTex } }, vertexShader: 'attribute vec2 iCell; attribute vec4 iAt; varying vec2 vUv; varying vec2 vC; void main(){ vUv = uv; vC = iCell; vec4 v = viewMatrix * vec4(iAt.xyz, 1.0); v.xy += position.xy * iAt.w; gl_Position = projectionMatrix * v; }', fragmentShader: 'uniform sampler2D tName; varying vec2 vUv, vC; void main(){ float t = texture2D(tName, (vC + 0.03 + vUv * 0.94) / vec2(8.0, 16.0)).r, a = smoothstep(0.25, 0.55, t); gl_FragColor = vec4(vec3(1.9, 1.35, 0.72) * a, a); }' });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.visible = false; m.renderOrder = 6; scene.add(m); const L = Array.from({ length: N }, () => ({ a: new THREE.Vector3((r() - 0.5) * 22, 1 + r() * 14, -45 + r() * 3), b: new THREE.Vector3((r() - 0.5) * 60, 22 + r() * 24, -52 - r() * 26), c: new THREE.Vector3(21 + (r() - 0.5) * 24, 34 + (r() - 0.5) * 30, -104), w: r() * 1.7, s: 0.5 + r() * 0.6 })), p = new THREE.Vector3();
  return { m, set(t) { m.visible = t > 0 && t < 5.4; if (!m.visible) return; L.forEach((o, i) => { const k = smooth01((t - o.w) / 3.4), u = 1 - k; p.set(0, 0, 0).addScaledVector(o.a, u * u).addScaledVector(o.b, 2 * u * k).addScaledVector(o.c, k * k); const s = o.s * (1 + k * 1.6) * smooth01((t - o.w) * 2.5) * (1 - smooth01((k - 0.92) / 0.08)); at.setXYZW(i, p.x + Math.sin(t * 1.3 + i) * 0.7 * u, p.y + Math.sin(t * 1.7 + i * 2) * 0.5, p.z, s); }); at.needsUpdate = true; } }; })();

/* ---- his coming ---- */
// the name of whoever has come, written down the side. struck: with a red stroke through it
function nameCard(name, says, struck = true) { const c = $('kingCard'); c.querySelector('b').textContent = name; c.querySelector('small').textContent = says; c.querySelector('i').style.display = struck ? '' : 'none'; c.classList.remove('go'); void c.offsetWidth; c.classList.add('go'); }
function* enter(brief) {
  const P = PLAYER_POS, G = PK.glyph; foe.guard = 1e9; emp.rise = 0; emp.nod = 0; MOOD.target = 0; peak.calm = 1; strikeOut.m.position.set(G.x + 1, G.y + 1, G.z + 12); strikeOut.m.rotation.set(0, -0.12, 0.42); strikeOut.m.scale.set(33, 3.6, 1); strikeOut.u.uGone.value = 0; strikeOut.u.uGo.value = brief ? 1 : 0; strikeOut.m.visible = true;
  for (const h of emp.hands) { h.manual = true; h.busy = true; h.pos.set(14 * h.k, -16, -40); h.rot.set(-1.1, 0, 0); h.want = OPEN; } const slapDown = (h) => during(0.78, (k) => { const e = k * k, up = Math.min(1, k / 0.72), dn = Math.max(0, (k - 0.72) / 0.28); h.pos.set(14 * h.k, -16 + 28 * Math.sin(up * 1.5708) - 10.15 * dn * dn, -40 + 9.5 * e); h.rot.set(-1.1 * (1 - dn * dn), -0.12 * h.k * e, 0); });
  const land = (h) => { h.manual = false; h.pos.set(14 * h.k, 1.85, -30.5); h.rot.set(0, -0.12 * h.k, 0); rest(h, 8); h.busy = true; const q = palmPos(h, new THREE.Vector3()).setY(0); sfxSlam(); addShake(1, PLAYER_POS); dustRing(q.x, q.z, 6, SMOKE.snow, 46); shockFront(q, 20, 0.9); spawnDebris(q.clone().setY(0.6), 12, 1.1, iceMat, 1.5); damageStructures(q.clone().setY(1), 4, 2); };
  if (!brief) {
    const seen = { name: 'sky', dur: 2.5, set(k, o) { o.pos.set(P.x - 3.4, P.y + 0.5, P.z + 5.2); o.look.set(G.x * 0.72, 15 + 7 * smooth01(k * 1.6), -60); o.fov = 52 - 6 * k; o.roll = -0.04; o.dof = 0; o.focus = 10; } }, low = { name: 'hands', dur: 2.6, set(k, o) { const s = k < 0.42 ? -1 : 1; o.pos.set(s * 4.5, 1.1 + 0.3 * k, -18.5); o.look.set(s * 13.4, 3.2 - (k % 0.5) * 1.4, -31); o.fov = 54; o.roll = s * 0.07; o.dof = 0; o.focus = 12; } };
    const up = { name: 'rise', dur: 3.9, set(k, o) { const e = smooth01(k * 1.25), n = smooth01((k - 0.12) * 1.2); o.pos.set(P.x + 1.7 + 0.5 * n, P.y + 0.42 + 0.5 * n, P.z + 4.8 - 15 * n); o.look.set(0, 2.5 + 12.5 * e, -44); o.fov = 58 + 6 * e; o.roll = 0; o.dof = 0; o.focus = 20; } }, near = { name: 'mask', dur: 2.0, set(k, o) { facePos(o.look); o.pos.set(o.look.x - 6 + 1.6 * k, o.look.y - 6.5, o.look.z + 20 - 2.5 * k); o.look.y += 0.9; o.fov = 38; o.roll = -0.05; o.dof = 0; o.focus = 13; } };
    BLINK([seen, low, up, near]); if (actx) { noise(0.5, 'lowpass', 900, 60, 0.3); tone('sine', 48, 46, 3.4, 0.22); } yield* pause(1.05); sfxSlash(3); sfxGong(0.7); yield* during(0.42, (k) => { strikeOut.u.uGo.value = k; }); strikeOut.u.uGo.value = 1; addShake(0.3, PLAYER_POS); yield* pause(1.0); yield* slapDown(handOf(-1)); land(handOf(-1)); yield* pause(0.72); yield* slapDown(handOf(1)); land(handOf(1)); yield* pause(0.55);
  } else { BLINK([{ name: 'rise', dur: 2.5, set(k, o) { const e = smooth01(k * 1.2); o.pos.set(P.x + 1.7, P.y + 0.42, P.z + 5.4); o.look.set(0, 5 + 9 * e, -44); o.fov = 62; o.roll = 0; o.dof = 0; o.focus = 20; } }]); for (const h of emp.hands) { yield* slapDown(h); land(h); } }
  sfxKing(0.26, 2.6); if (actx) noise(2.4, 'lowpass', 120, 500, 0.4); yield* during(brief ? 1.1 : 2.5, (k) => { emp.rise = 1 - Math.pow(1 - k, 2.4); if (Math.random() < 0.8) puff(rand(-15, 15), rand(-2, 1), -46 + rand(-2, 4), rand(-3, 3), rand(2, 7), rand(1, 5), { life: rand(1.2, 2.4), s0: 0.6, s1: rand(1.2, 2.6), drag: 1.4, thin: 0.3, tear: 0.1, kind: SMOKE.snow }); addShake(0.03, PLAYER_POS); }); emp.rise = 1;
  nameCard('無字帝', '長卷寫到呢度，夠喇。'); sfxGong(1.2); peak.calm = 0; if (!brief) { yield* pause(1.3); emp.nod = 0.14; yield* pause(1.5); } else yield* pause(0.7);
  emp.nod = 0; for (const h of emp.hands) rest(h); foe.guard = 0; bossRef = foe; $('bossBar').style.display = 'block'; $('bossBar').classList.add('king'); saga.foe = true; keepSaga(); foe.run.push(reign());
}
function faceKing() {
  buildEmperor(); showEmperor(true); foe.told.clear(); const full = foe.def.hp * (coop.on ? DUO_HP.emp : 1); Object.assign(foe, { on: true, alive: true, stage: 0, crack: 0, down: 0, guard: 1e9, kneel: 0, ban: -1, hp: full, maxHp: full, flash: 0, t: 0, fall: 0 }); Object.assign(emp, { snap: 0, bow: 0, bowK: 0, nod: 0, nodK: 0, jolt: 0 }); for (const k of ['uCrack', 'uEyes', 'uGone', 'uBurn', 'uFlash', 'uWarn']) empU[k].value = 0; empU.uHot.value.copy(PAL.water.hot); empU.uGlow.value.copy(PAL.water.body);
  if (!foe.parts.length) foe.parts = [newPart('face', 3.3, facePos), ...emp.hands.map((h) => newPart('hand', 2.7, (o) => palmPos(h, o), h)), newPart('robe', 6.6, chestPos)]; for (const p of foe.parts) { p.mark = null; p.chill = 0; hittables.push(p); } foe.run = [enter(coop.on ? coop.brief : !!saga.foe && foe.met)]; foe.met = true;
}
function clearFoe() {   // nothing of him is left lying about
  if (!foe.on && !foe.fall) return; drop(); for (const w of foe.words) { w.on = false; w.m.visible = false; } for (const s of foe.seals) s.g.visible = false; Object.assign(foe, { on: false, alive: false, run: [], fall: 0, stage: 0 }); peak.calm = 0; strikeOut.m.visible = false; homing2.m.visible = false; showEmperor(false); $('bossBar').classList.remove('king'); $('kingCard').classList.remove('go');
}

/* ---- his end ---- */
function falls() {
  drop(); foe.alive = false; foe.fall = 0.001; for (const p of foe.parts) unlist(p); bossRef = null; $('bossBar').style.display = 'none'; $('bossBar').classList.remove('king'); stats.kills++; score += foe.def.score; slowmo.t = 1.2; hitStop = 0.16; peak.hold = 4.6; MOOD.target = 0; foe.run = [collapse()]; const f = facePos(new THREE.Vector3()); impactFrame(f, 0.12, PAL.fire.hot); starFlash(f, 16, PAL.fire, 0.3); sfxKing(0.32, 3); sfxGong(1);
  const P = PLAYER_POS, G = PK.glyph; if (cine.t >= 0) cine.t = -1; BLINK([{ name: 'fall', dur: 2.7, set(k, o) { o.pos.set(P.x + 2.6, P.y + 0.6, P.z + 5.6); facePos(o.look); o.look.lerp(tmpV.set(0, 7, -40), 0.35); o.fov = 58; o.roll = 0.05 * k; o.dof = 0; o.focus = 20; } }, { name: 'names', dur: 3.6, set(k, o) { const e = smooth01(k); o.pos.set(P.x - 2.4, P.y + 0.45, P.z + 5.4); o.look.set(4 + 12 * e, 9 + 15 * e, -56); o.fov = 60 - 6 * e; o.roll = -0.03; o.dof = 0; o.focus = 20; } }, { name: 'word', dur: 4.2, set(k, o) { o.pos.set(P.x - 2.4, P.y + 0.45, P.z + 5.4); o.look.set(16, 24, -56); o.fov = 54 - 5 * smooth01(k); o.roll = -0.03 * (1 - k); o.dof = 0; o.focus = 20; } }]);
}
function* collapse() {
  for (const h of emp.hands) { h.busy = true; goTo(h, 10 * h.k, 13, -34, -0.9, 0, 0, OPEN, 3, 0.3); } emp.nod = -0.7; yield* pause(0.9); emp.bow = 1; emp.nod = 0; for (const h of emp.hands) goTo(h, 17 * h.k, 1.2, -29, 0, 0.6 * h.k, 0, [0.5, 0.5, 0.5, 0.5], 4); yield* pause(0.6); const c = new THREE.Vector3(0, 0, -31); sfxSlam(); addShake(1, PLAYER_POS); dustRing(0, -31, 11, SMOKE.snow, 60); shockFront(c, 34, 1); banner('無字帝被打倒！', '佢劃走嘅名，一個一個返嚟', 3000); foe.swarm = 0.001;
  yield* during(2.6, (k) => { empU.uGone.value = k; }); showEmperor(false); yield* during(1.2, (k) => { strikeOut.u.uGone.value = 0.05 + k * 1.1; }); strikeOut.m.visible = false; if (actx) [392, 523, 659, 784, 1046].forEach((f, i) => tone('triangle', f, f, 1.6, 0.07, i * 0.22)); yield* pause(3);
}

/* ---- every frame ---- */
const _fa = new THREE.Vector3(), perilEl = $('peril');
// is the hero standing where a blow is going to land? At the edge of the picture it shows even when the ground cannot be seen
function inPeril() {
  for (const m of foe.marks) { const k = m.u.uKind.value; if (!m.on || k > 3.5) continue; const p = m.mesh.position, a = m.mesh.rotation.y, s = m.u.uS.value, dx = PLAYER_POS.x - p.x, dz = PLAYER_POS.z - p.z, u = Math.abs(dx * Math.cos(a) - dz * Math.sin(a)), v = dx * Math.sin(a) + dz * Math.cos(a);
    if (k < 0.5 ? u < 2.6 && v > -3.4 && v < 5.2 : k < 1.5 ? Math.abs(dz) < 3.5 && fly.h < 3.6 : k < 2.5 ? Math.abs(dx) < 3 && Math.abs(dz) < 3 && fly.h < 5.5 : u < 1.6 && Math.abs(v) < s.y && fly.h < 4.4) return m.u.uLock.value > 0.5 || m.u.uT.value > 0.6 ? 2 : 1; } return 0;
}
function updateFoe(dt, raw) {
  const here = foe.on && foe.alive && inGame(); foe.tilt += ((here && emp.rise > 0.9 ? (foe.down > 0 ? 0.0 : viewMode === 'third' ? 0.11 : 0.16) : rival.big && rival.alive ? 0.10 : 0) - foe.tilt) * (1 - Math.exp(-raw * 2)); foe.far += ((here && emp.rise > 0.9 ? 1 : 0) - foe.far) * (1 - Math.exp(-raw * 1.8)); if (dt > 0 || !here) { const d = here && !player.dead && !cineOn() ? inPeril() : 0; if (d !== foe.peril) { foe.peril = d; perilEl.className = d > 1 ? 'on now' : d ? 'on' : ''; } } if (!foe.on || dt <= 0) return; foe.dt = dt; foe.t += dt;
  if (allDown() && foe.run.length && foe.alive) { drop(); foe.run = []; emp.nod = 0.1; }
  for (const g of [...foe.run]) { const i = foe.run.indexOf(g); if (i < 0) continue; if (g.next().done) { const j = foe.run.indexOf(g); if (j >= 0) foe.run.splice(j, 1); } }
  foe.kneel = Math.max(0, foe.kneel - dt); if (foe.ban >= 0 && (foe.banT -= dt) <= 0) foe.ban = -1; if (foe.crack > 0 && foe.down <= 0) foe.crack = Math.max(0, foe.crack - dt * 1.6); if (foe.guard > 0 && foe.guard < 1e8) foe.guard = Math.max(0, foe.guard - dt);
  foe.flash *= Math.exp(-dt * 9); empU.uFlash.value = foe.flash; for (const m of foe.marks) { m.u.uTime.value += dt; m.u.uPale.value = foe.stage > 1 ? 1 : 0; if (m.fade > 0) { m.fade -= dt; m.u.uA.value = Math.min(1, m.fade / 2.5); if (m.fade <= 0) m.end(); } } foe.marks = foe.marks.filter((m) => m.on);
  const to = PAL[foe.weak], e = 1 - Math.exp(-dt * 2.2); empU.uHot.value.lerp(to.hot, e); empU.uGlow.value.lerp(to.body, e); if (foe.stage > 0) { foe.blink -= dt; if (foe.guard <= 0 && foe.alive) empU.uEyes.value = foe.blink < 0.16 ? 0.12 + 0.88 * Math.abs(foe.blink - 0.08) / 0.08 : 1; if (foe.blink <= 0) foe.blink = rand(1.6, 5); }
  // he looks at the hero, always
  const f = facePos(_fa), dx = quarry().p.x - f.x, dz = quarry().p.z - f.z, l = 1 - Math.exp(-dt * 2.4); emp.look.x += (clamp(Math.atan2(dx, dz) * 0.8, -0.5, 0.5) - emp.look.x) * l; emp.look.y += (0.16 - emp.look.y) * l; emp.bowK += (emp.bow - emp.bowK) * (1 - Math.exp(-dt * (emp.bow ? 5.5 : 3))); emp.nodK += (emp.nod - emp.nodK) * (1 - Math.exp(-dt * 7)); emp.jolt = Math.max(0, emp.jolt - dt * 2.5); if (emp.snap > 0) emp.snap += dt;
  for (const h of emp.hands) if (h.wall && fly.h < 3) { const w = h.wall, dx = PLAYER_POS.x - w.x, dz = PLAYER_POS.z - w.z, u = dx * w.cs - dz * w.sn, v = dx * w.sn + dz * w.cs, R = 3.1 * Math.sqrt(Math.max(0, 1 - Math.pow((v - 0.6) / 5.2, 2))); if (Math.abs(u) < R) { const s = Math.abs(PLAYER_POS.x + Math.sign(u || 1) * 3) > (walkFree ? 26 : MOVE_RANGE) ? -Math.sign(u || 1) : Math.sign(u || 1), by = Math.min(R - u * s, 15 * raw); move.x += s * by * w.cs; move.z -= s * by * w.sn; move.target = move.was = move.x; } }   // a hand that size is a wall: whoever is under it is pushed out at the side
  const reach = emp.hands.reduce((a, h) => Math.max(a, h.pos.z), -40); emp.lean = (emp.lean || 0) + (clamp((reach + 30) / 34, 0, 1) * 0.12 - (emp.lean || 0)) * (1 - Math.exp(-dt * 3)); moveHands(dt); poseEmperor(dt); updateWords(dt); if (foe.swarm > 0) { foe.swarm += dt; homing2.set(foe.swarm); if (foe.swarm > 6) foe.swarm = 0; }
}
// everything of his is made while the curtain is still down, so that nothing stands still when he comes
PEAK.ready = () => {
  buildEmperor(); const m = mark('palm', 0, -200, 1, 1), p = mark('print', 0, -200, 1, 1), s = newSeal(), w = newWord('doom', 0, -200, 0); for (const k of ['ban', 'kneel']) renderer.initTexture(WORDS[k].tex ||= wordTex(WORDS[k])); for (const t of [WORDS.doom.tex, nameTex, sealTex]) renderer.initTexture(t);
  const old = renderer.getRenderTarget(), was = emp.root.visible; emp.root.visible = strikeOut.m.visible = homing2.m.visible = true; renderer.setRenderTarget(rt); renderer.compile(scene, camera); renderer.setRenderTarget(old); emp.root.visible = was; strikeOut.m.visible = homing2.m.visible = false;
  m.end(); p.end(); foe.marks.length = 0; s.on = s.g.visible = false; w.on = w.alive = w.m.visible = false; unlist(w);
};
