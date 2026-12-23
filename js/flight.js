/* ======================= 🕊️ Flight: a hand held out level, palm up, lifts the hero, and goes on lifting for as long as it stays there ======================= */
// Webcam: either hand held out like a tray, as if picking something up; raising it as it opens is quicker still. Keyboard: hold X.
// Let go and the hero glides down; while a spell is being gathered, written or cast they keep their height, so it can all be done from the air.
const FLY = { top: 10, rise: 4.9, sink: 2.6, burst: 8, cost: 13, hover: 9 };   // cost, hover: MP a second. Hovering only eats what comes back by itself, climbing eats a little more
// h, v: height above the ground and its speed; k: how much of the flying pose shows; up: being lifted now; rest: seconds since it was let go; look: how far the view is bent down to the fight; hands: c the casting one, s the other
const fly = { h: 0, v: 0, k: 0, up: false, key: false, rest: 9, look: 0, lag: 0, lean: 0, bank: 0, acc: 0, hum: 0, told: 0, best: 0, hands: { c: { k: 0, held: false, t: -1e9, x: 0, y: 0, sink: 0 }, s: { k: 0, held: false, t: -1e9, x: 0, y: 0, sink: 0 } } };
function resetFly() { Object.assign(fly, { h: 0, v: 0, k: 0, up: false, rest: 9, look: 0, lag: 0, lean: 0, bank: 0 }); for (const s of Object.values(fly.hands)) { s.k = 0; s.held = false; } }

// A hand on its way down to the lap also lies level for a moment, and both hands pushed down raise the wall: one that sinks does not count, one that rises counts double
function trackLift(slot, level, x, y, now) {
  const s = fly.hands[slot], gap = now - s.t, dt = Math.min(gap, 120); if (gap > 450) { s.k = 0; s.held = false; s.sink = 0; } else if (gap > 0) s.sink += ((y - s.y) / gap * 1000 - s.sink) * 0.45;   // sink: how fast it moves down, in pictures a second
  s.t = now; s.x = x; s.y = y; s.k = clamp(s.k + (!level ? -dt * 0.8 : s.held || (s.sink < 0.45 && y < 0.92 && now - handTrack.lastWall > 900) ? dt * (s.sink < -0.25 ? 2 : 1) : -dt * 0.5), 0, 260); s.held = s.k > (s.held ? 0 : 110);
}
const inReach = (m) => Math.abs(PLAYER_POS.y + 1.1 - m.body.translation().y) < m.def.height / 2 + (m.def.boss ? 2.4 : m.def.fly ? 2.3 : 1.3);   // can this creature touch the hero up there?

function updateFlight(dt, free) {
  const now = performance.now(), busy = cineOn(), held = (s) => s.held && now - s.t < 650, ask = free && !busy && !(foe.kneel > 0) && (fly.key || held(fly.hands.c) || held(fly.hands.s)), able = player.mp > 0.5, ease = (r) => 1 - Math.exp(-dt * r), ground = fly.h <= 0;
  if (ask && !able && ground && now - fly.told > 1500) { fly.told = now; tell('💤 魔力不足，飛唔起', 900); }
  fly.up = ask && (able || !ground); if (fly.up && ground && fly.v <= 0) { fly.v = FLY.burst; takeOff(); }
  const work = wasCharging || cast || slash.drawing || slash.wait > 0 || slash.poseT > 0 || frost.active || ward.k > 0.4; fly.rest = fly.up || busy ? 0 : work ? Math.min(fly.rest, 0.4) : fly.rest + dt;
  const want = busy ? 0 : fly.up ? (able ? FLY.rise * clamp((FLY.top - fly.h) / 3, 0, 1) : 0) : -FLY.sink * (work ? 0.08 : smooth01((fly.rest - 0.25) / 1.1));
  if (!free && fly.h > 0) fly.v -= 16 * dt; else fly.v += (want - fly.v) * ease(fly.up ? 3.2 : 4);
  if (fly.h > 0 || fly.v > 0) fly.h += fly.v * dt; if (fly.up) player.mp = Math.max(0, player.mp - (fly.v > 0.6 ? FLY.cost : FLY.hover) * dt);
  fly.best = Math.max(fly.best, fly.h); if (fly.h <= 0) { if (!ground) touchDown(-fly.v); fly.h = 0; fly.v = Math.max(0, fly.up ? fly.v : 0); fly.best = 0; }
  fly.k += ((fly.h > 0.25 ? 1 : 0) - fly.k) * ease(fly.h > 0.25 ? 7 : 11); if (fly.k < 0.002) fly.k = 0;
  // the view bends to whoever is being fought, so the hand can go on pointing the way it did on the ground
  let to = 0; if (fly.h > 0.4) {
    let best = 1e9; to = -Math.atan2(fly.h, 34); const see = (x, y, z, w = 0) => { const dx = x - PLAYER_POS.x, dz = z - PLAYER_POS.z, d = Math.hypot(dx, dz), off = Math.abs(turnBy(Math.atan2(-dx, -dz) - aim.yaw)); if (off < 0.8 && d + off * 9 + w < best && d < 48) { best = d + off * 9 + w; to = Math.atan2(y - camBase.y, Math.max(Math.hypot(x - camBase.x, z - camBase.z), 2.5)) + 0.04; } };   // seen from the camera, so that a hand held level aims right at them
    for (const m of monsters) if (m.alive) { const p = m.body.translation(); see(p.x, p.y, p.z); } if (scarecrow.alive) see(scarecrow.group.position.x, scarecrow.group.position.y + 1.6, scarecrow.group.position.z, 4);
  }
  fly.look += (clamp(to, -0.8, 0.25) * fly.k - fly.look) * ease(2.4); fly.lag += (fly.v * 0.055 - fly.lag) * ease(5);
  const cs = Math.cos(aim.yaw), sn = Math.sin(aim.yaw), ahead = -move.vx * sn - move.vz * cs, across = move.vx * cs - move.vz * sn; fly.lean += (clamp(ahead * 0.05, -0.26, 0.42) - fly.lean) * ease(5); fly.bank += (clamp(across * 0.045, -0.34, 0.34) - fly.bank) * ease(5);
  flyFX(dt);
}

/* ---- what is seen and heard of it: a circle under the feet, and the ink it stands on being drawn down in strokes ---- */
const flySig = new Sigil(3, 1.05); flySig.group.rotation.x = -Math.PI / 2; flySig.group.visible = false; flySig.a = 0;
const draftMat = new THREE.ShaderMaterial({ ...PREMUL, side: THREE.DoubleSide, uniforms: { uTime: { value: 0 }, uA: { value: 0 }, uUp: { value: 0 }, tN: { value: noiseTex }, uBody: { value: new THREE.Color() }, uHot: { value: new THREE.Color() } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `varying vec2 vUv; uniform float uTime, uA, uUp; uniform sampler2D tN; uniform vec3 uBody, uHot;
  void main(){ float d = 1.0 - vUv.y, a = vUv.x + d * 0.55 - uTime * 0.55;   // d: 0 at the feet, 1 at the far end
    float n = texture2D(tN, vec2(a * 2.0, d * 0.22 - uTime * (0.5 + 0.7 * uUp))).r, hair = texture2D(tN, vec2(a * 11.0, d * 0.10 - uTime * 0.4)).r;   // broad strokes, and the hairs of the brush in them
    float s = n * 0.72 + hair * 0.34, cut = mix(0.44, 0.74, d * d) + (1.0 - uA) * 0.22 - uUp * 0.05, w = fwidth(s) + 0.01;
    float on = smoothstep(cut - w, cut + w, s), rim = on * (1.0 - smoothstep(cut + 0.045, cut + 0.045 + w, s)); on *= smoothstep(0.0, 0.05, d);
    vec3 c = mix(vec3(0.030, 0.016, 0.045), uBody * 0.75, rim * 0.85); c = mix(c, uHot, rim * step(0.62, hair));
    float al = on * (0.80 - 0.45 * d) * min(uA * 2.0, 1.0); gl_FragColor = vec4(c * al, al); }` });
const draft = (() => { const g = new THREE.CylinderGeometry(0.2, 1.05, 3.2, 40, 6, true); g.translate(0, -1.6, 0); const m = new THREE.Mesh(g, draftMat); m.visible = false; m.renderOrder = 4; m.frustumCulled = false; scene.add(m); return m; })();
function takeOff() {
  const p = PLAYER_POS; dustRing(p.x, p.z, 3.4, SMOKE.earth, 24); shockFront(p.clone(), 14, 0.5); spawnRing(p.clone().setY(p.y + 0.12), AXIS_Y, 4.6, 0.55, ELEMS[elem].css); spawnSigil(p.clone().setY(p.y + 0.1), AXIS_Y, 1.9, elem, 0.3, { open: 0.1, out: 0.3, spin: 4 }); fovKick = Math.max(fovKick, 0.7); addShake(0.12, p);
  for (let i = 0; i < 34 * QF; i++) { const a = rand(0, 6.28), r = rand(0.1, 0.5); worldFX.spawn(p.x + Math.cos(a) * r, p.y + 0.1, p.z + Math.sin(a) * r, Math.cos(a) * rand(1, 4), rand(1.5, 7), Math.sin(a) * rand(1, 4), rand(0.4, 0.9), rand(0.05, 0.13), C(0xffffff), ELEMS[elem].c0[0], -3, 1.6); }
  if (actx) { noise(0.55, 'bandpass', 260, 2600, 0.3, 1.1); noise(0.3, 'lowpass', 300, 60, 0.35); tone('sine', 170, 520, 0.45, 0.1); }
}
function touchDown(speed) {
  const p = PLAYER_POS, hard = clamp(speed / 6, 0.25, 1); if (fly.best < 0.5) return; dustKick(p.x, p.z, 0.35 + 0.4 * hard, 6); spawnRing(p.clone().setY(p.y + 0.1), AXIS_Y, 1.8 + 2 * hard, 0.45, ELEMS[elem].css); if (hard > 0.5) { dustRing(p.x, p.z, 2.4 * hard, SMOKE.earth, 14); shockFront(p.clone(), 8, 0.3 * hard); addShake(0.25 * hard, p); }
  if (Math.hypot(move.vx, move.vz) < 2) { move.run = 0.9; move.brake = 1; move.way = 0.35 * move.side; }   // down on one planted foot
  if (actx) { noise(0.2, 'lowpass', 420, 90, 0.22); noise(0.16, 'bandpass', 900, 300, 0.07, 0.9); }
}
function flyFX(dt) {
  const k = fly.k, p = PLAYER_POS, pal = PAL[ELEM_IDS[elem]], up = clamp(fly.v / FLY.rise, 0, 1), third = viewMode === 'third';
  flySig.setElem(elem); flySig.group.position.set(p.x, p.y - 0.16, p.z); flySig.a += ((k > 0.3 ? 1 : 0) - flySig.a) * (1 - Math.exp(-dt * 9)); flySig.update(dt, flySig.a, flySig.a * (0.55 + 0.45 * up), 1.2 + 3 * up); flySig.group.scale.setScalar(0.85 + 0.25 * up);
  const D = draftMat.uniforms; draft.visible = k > 0.02 && fly.h > 0.1; if (draft.visible) { draft.position.set(p.x, p.y - 0.12, p.z); draft.rotation.set(move.vz * 0.045, 0, -move.vx * 0.045); draft.scale.set(1, Math.min(1, fly.h / 2.9) * (0.55 + 0.45 * up), 1); D.uTime.value += dt * (0.8 + up); D.uA.value += ((k * (0.62 + 0.38 * up)) - D.uA.value) * (1 - Math.exp(-dt * 8)); D.uUp.value = up; D.uBody.value.copy(pal.body); D.uHot.value.copy(pal.hot); }
  if (k < 0.1 || fly.h < 0.1) return;
  for (fly.acc += dt * (12 + 34 * up) * QF; fly.acc > 1; fly.acc--) { const a = rand(0, 6.28), r = rand(0.05, 0.6); worldFX.spawn(p.x + Math.cos(a) * r, p.y - 0.1, p.z + Math.sin(a) * r, Math.cos(a) * 0.8 + move.vx * 0.3, -rand(2, 6), Math.sin(a) * 0.8 + move.vz * 0.3, rand(0.35, 0.8), rand(0.03, 0.085), pal.hot, pal.body, 0, 1.4); }
  if (fly.h < 3 && Math.random() < dt * 9 * up) dustKick(p.x + rand(-0.6, 0.6), p.z + rand(-0.6, 0.6), 0.32 * (1 - fly.h / 3) + 0.1, 2);   // the grass and dust below are still blown about
  if (third && Math.random() < dt * (3 + 8 * up)) puff(p.x + rand(-0.2, 0.2), p.y - 0.3, p.z + rand(-0.2, 0.2), rand(-0.8, 0.8), -rand(2, 4), rand(-0.8, 0.8), { life: rand(0.35, 0.65), s0: 0.05, s1: rand(0.12, 0.26), drag: 3, kind: INK_SMOKE, tear: 0.1, thin: 0.25 });
  if (actx && (fly.hum -= dt) <= 0) { fly.hum = 0.3; noise(0.5, 'bandpass', 380 + 300 * up, 520 + 600 * up, 0.03 + 0.05 * up, 0.8); }
}
