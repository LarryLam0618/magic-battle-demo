/* ======================= ⚪ 留白: the part of the picture nobody painted ======================= */
// In an ink painting the bare paper is part of the picture: mist, water, sky, whatever is too large to draw. This is that paper as a weapon.
// The hero holds a ball of nothing between two hands. The colours leave the world, the ball flies and rubs out what it passes, and where it stops
// it opens: first only the outlines of things are left inside, then not even those, one white circle with a single stroke of the brush around it.
// Then the ink comes back, all at once. The picture is made in the last pass (render.js, uVoid): it knows how far away every point is.
const blankSkill = SKILLS.find((s) => s.key === 'blank'), HUSH = { form: 0.95, swell: 0.62, still: 0.85, snap: 0.16, seep: 2.4, R: 9, hurt: 140, near: 12, far: 44 }, VOID = { id: 'void', name: '空', icon: '⚪', color: 0xf4efe6 };
const BLANK_PAL = { hot: hdr(0xfff6e4, 1.6), core: hdr(0xf2e8d2, 1.1), body: new THREE.Color(0.030, 0.026, 0.045), edge: new THREE.Color(0.006, 0.005, 0.010) };
const V3 = () => new THREE.Vector3(), newHollow = () => ({ st: '', t: 0, T: 0.5, R: HUSH.R, p: V3(), from: V3(), to: V3(), tail: V3(), r: 0, tr: 0, solid: 1, line: 1, ring: 0, turn: 0, red: 0, mate: false, held: new Set(), tick: 0 });
// [0]: yours. [1]: your friend's. [2]: the one your own reflection writes, with a red ring. The last pass can draw two of them at once
const hollows = [newHollow(), newHollow(), newHollow()], ringed = hollows[2], drain = { k: 0, want: 0, wet: 0, c: V3() }, _hzl = V3(), _hzm = V3(), _hzn = V3();
const hollowBusy = (V) => V.st && V.st !== 'seep' && V.st !== 'hint';
// alone, the world waits for it. Two computers have one clock, so there nothing waits
const hollowTime = () => coop.on ? 1 : ({ form: 0.10, fly: 0.30, swell: 0.12, still: 0.04, snap: 0.04 })[hollows[0].st] ?? 1;
function palmsMid(rig, o) { const a = rig?.B('rightHand'), b = rig?.B('leftHand'); if (!a || !b) return false; a.getWorldPosition(_hzm); b.getWorldPosition(_hzn); (rig.B('rightMiddleProximal') || a).getWorldPosition(o); _hzm.lerp(o, 0.8); (rig.B('leftMiddleProximal') || b).getWorldPosition(o); _hzn.lerp(o, 0.8); o.addVectors(_hzm, _hzn).multiplyScalar(0.5); return true; }
function heldAt(V, o) { const third = V.mate || viewMode === 'third'; if (!third || !palmsMid(V.mate ? mate.dress?.rig : vrmState.rig, o)) { if (V.mate) o.copy(mate.p).setY(mate.p.y + 1.3); else { camera.getWorldDirection(o); o.multiplyScalar(0.9).add(camera.position); o.y -= 0.22; } } return o; }

function castBlank(source) {
  const V = hollows[0]; if (!inGame() || player.dead || cineOn() || hollowBusy(V)) return false;
  if (skillCd.blank > 0) { tell(`留白休息緊，仲有 ${Math.ceil(skillCd.blank)} 秒`, 900); return false; }
  if (player.mp < blankSkill.cost) { tell('💤 魔力不足！', 700); return false; }
  player.mp -= blankSkill.cost; skillCd.blank = blankSkill.cd; wrote('空'); charge = overcharge = 0; const h = getAimHit() || besideAim(getAimPoint(), 6), to = h ? h.center(V3()) : getAimPoint().clone(), c = PLAYER_POS;
  let dx = to.x - c.x, dz = to.z - c.z, d = Math.hypot(dx, dz); if (d < 0.5) { aimFwd(tmpV); dx = tmpV.x; dz = tmpV.z; d = Math.hypot(dx, dz) || 1; } const D = clamp(d, HUSH.near, HUSH.far); to.x = c.x + dx / d * D; to.z = c.z + dz / d * D; to.y = Math.max(to.y, groundH(to.x, to.z) + 1.1);
  const e = $('cutin'); e.style.setProperty('--elem', '#efe6d2'); $('cutName').textContent = '留白'; $('cutSub').textContent = 'What Was Never Painted'; e.classList.remove('go', 'quick'); void e.offsetWidth; e.classList.add('go'); if (viewMode !== 'third') e.classList.add('quick');
  if (coop.on) mail('blank', to.x, to.y, to.z); openHollow(V, to, { R: roomFor(D) }); filmBlank(V, D); return true;
}
const roomFor = (D) => clamp(D * 0.40, HUSH.R, 13);   // far away it has to be larger to look as large
function openHollow(V, to, o = {}) {
  if (!o.red && breakHollow(ringed) && !ghost) { popup('以空破空！', ringed.p.clone(), true, 'gold'); score += 80; stagger(1.4, true); }   // two of them cannot be: yours undoes the other's
  Object.assign(V, { st: 'form', t: 0, tick: 0, r: V.st === 'hint' ? V.r : 0, tr: 0, solid: 1, line: 1, ring: 0, turn: rand(-2.4, -1.4), red: 0, R: HUSH.R, mate: ghost }, o); V.held.clear(); V.to.copy(to); V.T = 0.5; if (!V.red) { const G = V.mate ? mate.bags[7][1] : gather; G.t = HUSH.form + 0.1; G.go = 0; }
  drain.want = 1; drain.wet = 0; sfxHush();
}
// everything grows quiet: a low breath in, one small bell, and nothing
function sfxHush() { if (!actx) return; noise(0.9, 'bandpass', 2400, 180, 0.16, 0.8); tone('sine', 74, 38, 1.0, 0.26); tone('sine', 1976, 1968, 1.6, 0.045, 0.5); tone('sine', 2963, 2950, 1.1, 0.018, 0.5); }
function sfxOpen() { if (!actx) return; noise(0.5, 'lowpass', 160, 1500, 0.22, 0.8); tone('sine', 40, 92, 0.5, 0.30); }
function sfxInkFalls() { if (!actx) return; tone('sine', 82, 24, 1.5, 0.62); noise(0.10, 'highpass', 2600, 5200, 0.42, 0.9); noise(1.5, 'lowpass', 1100, 60, 0.62, 0.9, 0.02); for (let i = 0; i < 9; i++) noise(0.05, 'bandpass', rand(500, 1900), rand(200, 500), 0.12, 3, 0.35 + i * rand(0.05, 0.10)); }

/* ---- how it is filmed: the two hands, the flight from behind, then a small figure in front of a very large circle ---- */
function filmBlank(V, D) {
  const c = PLAYER_POS.clone(), s = Math.random() < 0.5 ? -1 : 1; cine.f.copy(flatDir(c, V.to)); cine.r.set(-cine.f.z, 0, cine.f.x); cine.side = s; cine.aim.copy(V.to);
  const back = Math.max(4.4, 21 - D), low = [off(c, -back, 2.0 * s, 0.7), off(c, -back, -2.0 * s, 0.7), off(c, -back - 1.5, 0.9 * s, 1.5), off(c, -back - 1.5, -0.9 * s, 1.5)], far = pickSpot(low, V.to, 0.3), over = pickSpot([off(c, -3.1, 1.25 * s, 1.35), off(c, -3.1, -1.25 * s, 1.35)], V.to, 0.3), up = fly.h > 0.5 ? fly.h * 0.9 : 0, eye = groundH(c.x, c.z) + fly.h * 0.55 + 5.2; far.y += up; over.y += up;
  playShots([{ name: 'hold', dur: HUSH.form, set(k, o) { heldAt(V, o.look); o.pos.copy(c).addScaledVector(cine.f, 1.75 - 0.25 * k).addScaledVector(cine.r, s * (0.78 - 0.12 * k)); o.pos.y = c.y + 1.06 + 0.08 * k; o.look.y += 0.13; o.fov = 37 - 3 * k; o.roll = s * 0.03; o.dof = 0.9; o.focus = o.pos.distanceTo(V.p); } },
    { name: 'fly', dur: 1.2, set(k, o) { o.pos.copy(over).addScaledVector(cine.f, -0.5 * k); o.look.copy(V.p).lerp(V.to, 0.35); o.fov = 55; o.roll = -s * 0.02; o.dof = 0; o.focus = 10; } },
    { name: 'open', dur: HUSH.swell + HUSH.still + 0.3, set(k, o) { o.pos.copy(far).addScaledVector(cine.f, -0.9 * k); o.look.copy(c).lerp(V.to, 0.75); o.look.y = eye; o.fov = 58 - 2 * k; o.roll = 0; o.dof = 0; o.focus = D; } },
    { name: 'fall', dur: 1.05, set(k, o) { o.pos.copy(far).addScaledVector(cine.f, -0.9 - 0.5 * easeOut(k)); o.look.copy(c).lerp(V.to, 0.75); o.look.y = eye - 2.4 * smooth01(k * 1.4); o.fov = 56; o.roll = 0; o.dof = 0; o.focus = D; } }]);
}

/* ---- what it does ---- */
const canHold = (h) => h.alive && h.body && !h.isSnowball && !h.isScarecrow && !h.def?.vast && h instanceof Monster;
// things that have no weight any more: drawn towards the middle, a little off the ground
function carry(V, raw, R, rate) {
  for (const h of hittables) { if (!canHold(h)) continue; const c = h.center(tmpC), d = c.distanceTo(V.p); if (d - h.radius > R) continue; const w = h.def.boss ? 0.2 : 1; if (!V.held.has(h)) { V.held.add(h); if (V.st === 'fly') damageTarget(h, VOID, 16, tmpB.subVectors(V.to, V.from).setY(0).normalize(), 0, c.clone()); if (!h.alive) continue; h.stun = 0; }
    h.stun = Math.max(h.stun, 0.9); const k = (1 - Math.exp(-raw * rate * w)), keep = 1.2 + h.radius, u = Math.max(0, d - keep) / Math.max(d, 0.01) * k, x = c.x + (V.p.x - c.x) * u, z = c.z + (V.p.z - c.z) * u, y = c.y + (groundH(x, z) + h.def.height / 2 + Math.min(4.5 * w, Math.max(0.5 * w, V.p.y - groundH(x, z) - 1.2)) - c.y) * k * 0.8; h.body.setTranslation({ x, y, z }, true); h.body.setLinvel({ x: 0, y: 0, z: 0 }, true); }
}
// a red one draws the hero in as well, slower than they can run
function draws(V, dt) { if (player.dead || hop.go || move.dashT > 0) return; const dx = V.p.x - move.x, dz = V.p.z - move.z, d = Math.hypot(dx, dz); if (d > V.R + 1.5 || d < 0.3) return; const s = Math.min(d, 3.4 * dt) / d; move.x += dx * s; move.z += dz * s; move.target += dx * s; move.was += dx * s; }
function inkComes(V) {   // it closes, and all the ink it kept out falls back in
  const p = V.p, g = groundH(p.x, p.z), at = p.clone().setY(Math.max(g + 0.3, Math.min(p.y, g + 4)));
  if (V.red) { if (Math.hypot(PLAYER_POS.x - p.x, PLAYER_POS.y + 1 - p.y, PLAYER_POS.z - p.z) < V.R + 0.2) hurtPlayer(20, null); }
  else { if (!V.mate) { rival.iframe = 0; if (foe.on && foe.parts.some((h) => h.center(V3()).distanceTo(p) - h.radius < V.R + 1.5)) loosenHim(22); } for (const h of [...hittables]) { if (!h.alive) continue; const c = h.center(V3()); if (c.distanceTo(p) - h.radius < V.R + 1.5) damageTarget(h, VOID, HUSH.hurt, tmpB.subVectors(c, p).setY(0.3).normalize(), 15, c); } damageStructures(at, 4.5, 1.6); }   // all of it at once: nobody in there is nearer or further
  inkBurst(at, 1.5); shockFront(at, 34, 0.9); airShell(p.clone(), V.R * 0.8, 0.32); spawnWave(p, 1.2, 0.9, 0.7); impactFrame(p, 0.09, BLANK_PAL.hot); punch(AXIS_Y, 0.4, 0.8); addShake(0.9, p); spawnDebris(at, 10, 1.4); FX.lines = Math.max(FX.lines, 0.7); FX.center.copy(p); heard(p, sfxInkFalls); if (!ghost && !coop.on) hitStop = Math.max(hitStop, 0.10);
  const n = QUALITY === 'high' ? 13 : 8; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rand(-0.2, 0.2), L = rand(6, 13), h = rand(2.4, 9) * (i % 2 ? 1 : 0.4), dx = Math.cos(a), dz = Math.sin(a), q = (k, y) => { const v = V3().set(at.x + dx * L * k, 0, at.z + dz * L * k); v.y = Math.max(groundH(v.x, v.z) + 0.05, at.y + y); return v; }; airStroke(q(0.05, 0.4), q(0.35, h), q(0.75, h * 0.9), q(1, -0.2), { w: rand(0.55, 1.25), draw: 0.12, hold: 0.09, fade: rand(0.45, 0.85), delay: rand(0, 0.05), dry: rand(0.35, 0.8) }); }
  for (let i = 0; i < 70 * PQ; i++) { const a = rand(0, 6.28), v = rand(4, 17); puff(at.x + Math.cos(a) * 0.6, at.y + rand(0, 1.2), at.z + Math.sin(a) * 0.6, Math.cos(a) * v, rand(2, 13), Math.sin(a) * v, { life: rand(0.4, 0.95), s0: 0.09, s1: rand(0.05, 0.24), drag: 1.7, rise: -9, kind: SMOKE.ink, heat: 0, tear: 0.14, str: 0.05 }); }
}
function stepHollow(V, raw) {
  V.t += raw; const T = performance.now() * 0.001, k = (d) => clamp(V.t / d, 0, 1), go = (st) => { V.st = st; V.t = 0; V.tick = 0; }, cut = (n) => { if (V === hollows[0] && !V.mate) cutTo(n); };
  if (V.st === 'hint') { V.solid = 1; V.line = 1; V.ring = hold3.k * 0.7; heldAt(V, V.p); V.tail.copy(V.p); V.r += (0.17 * hold3.k - V.r) * (1 - Math.exp(-raw * 9)); if (hold3.k <= 0 && V.r < 0.02) V.st = ''; return; }
  if (V.st === 'form') {
    const e = k(V.red ? 0.6 : HUSH.form); if (!V.red) heldAt(V, V.p); V.from.copy(V.p); V.tail.copy(V.p).addScaledVector(tmpV.set(V.to.x - V.p.x, 0, V.to.z - V.p.z).normalize(), 2.3); V.tail.y = groundH(V.tail.x, V.tail.z) + 0.4; const big = V.red ? 0.5 : 0.17; V.r += (big * (0.35 + 0.65 * easeOut(e)) * (1 + 0.025 * Math.sin(T * 31)) - V.r) * (1 - Math.exp(-raw * 14)); V.ring = smooth01(e * 1.12); V.solid = 1;
    for (V.tick += raw; V.tick > 0.075 && e < 0.86; V.tick -= 0.075) { const a = rand(0, 6.283), b = rand(-0.5, 1.1), R = rand(1.3, 2.9), s = V3().set(V.p.x + Math.cos(a) * R, V.p.y + b * R * 0.6, V.p.z + Math.sin(a) * R); s.y = Math.max(s.y, groundH(s.x, s.z) + 0.05); const m = s.clone().lerp(V.p, 0.5).add(tmpV.set(-Math.sin(a), 0.25, Math.cos(a)).multiplyScalar(R * 0.35)); airStroke(s, s.clone().lerp(m, 0.7), m, V.p.clone(), { w: rand(0.025, 0.07), draw: 0.26, hold: 0, fade: 0.16, dry: 0.8 }); }   // the ink of the world runs into it and is gone
    if (e >= 1) { const D = V.from.distanceTo(V.to); V.T = clamp(D / 34, 0.34, 0.85); go('fly'); if (!V.red) { const G = V.mate ? mate.bags[7][1] : gather; G.t = 0.75; G.go = 1; if (V.mate) mate.nums.recoil = 1; else recoil = 1; punch(tmpV.subVectors(V.to, V.from).normalize(), -0.22, 0.2); } cut('fly'); if (actx) { noise(V.T + 0.2, 'bandpass', 260, 1500, 0.24, 1.1); tone('sine', 58, 120, V.T, 0.2); } }
  } else if (V.st === 'fly') {
    const e = k(V.T), s = e * e * (0.45 + 0.55 * e); V.p.lerpVectors(V.from, V.to, s); V.r = 0.17 + 1.08 * smooth01(e * 1.3); V.p.y = Math.max(V.p.y, groundH(V.p.x, V.p.z) + V.r * 0.62); V.tr = 1.75 * smooth01(e * 3) * (V.p.distanceTo(V.from) > 2.4 ? 1 : 0); V.ring = 1; V.turn += raw * 3; if (!V.mate && !V.red) carry(V, raw, V.r + 1.5, 16); if (e >= 1) { go('swell'); V.ring = 0; V.turn = rand(-2.2, -1.2); cut('open'); sfxOpen(); addShake(0.35, V.p); }
  } else if (V.st === 'swell') {
    const e = k(HUSH.swell), g = 1 - Math.pow(2, -8 * e); V.r = 1.25 + (V.R - 1.25) * (e >= 1 ? 1 : g); V.p.y = V.to.y + (Math.max(V.to.y, groundH(V.to.x, V.to.z) + V.R * (V.red ? 0.25 : 0.70)) - V.to.y) * smooth01(e); V.solid = 1 - smooth01((e - 0.10) / 0.45); V.ring = smooth01(e * 1.05); if (V.red) draws(V, raw); else if (!V.mate) carry(V, raw, V.R + 3.5, 6); if (e >= 1) go('still');
  } else if (V.st === 'still') {
    const e = k(HUSH.still * (coop.on ? 0.7 : 1)); V.r = V.R * (1 + 0.012 * Math.sin(V.t * 7)); V.line = 1 - smooth01((e - 0.22) / 0.45) * (V.red ? 0.35 : 1); V.solid = 0; V.ring = 1; if (V.red) draws(V, raw); else if (!V.mate) carry(V, raw, V.R + 0.5, 5); if (e >= 1) { go('snap'); cut('fall'); }
  } else if (V.st === 'snap') {
    const e = k(HUSH.snap); V.r = V.R * (1 - e * e) + 0.05; V.p.y += (V.to.y - V.p.y) * e; V.tr = 1.75 * (1 - e); if (e >= 1) { inkComes(V); const p = V.p; p.y = groundH(p.x, p.z); V.tail.copy(p); V.solid = 1; V.ring = 0; V.tr = 0; go('seep'); drain.c.copy(p); drain.wet = 0.01; }
  } else if (V.st === 'seep') { const e = k(HUSH.seep); V.r = V.R * 1.15 * easeOut(clamp(V.t / 0.16, 0, 1)) * (1 - 0.6 * smooth01((e - 0.35) / 0.65)); V.solid = 1 - smooth01((e - 0.45) / 0.55); if (e >= 1) { V.st = ''; V.r = 0; } }   // the ink lies there for a moment, then the ground drinks it
}
function updateBlank(raw, dt) {
  if (gather.t > 0) gather.t -= raw; if (tGather.t > 0) tGather.t -= dt; const V0 = hollows[0]; if (hold3.k > 0 && !V0.st) V0.st = 'hint';
  if (V0.st === 'form' && V0.t > 0 && player.dead) closeHollow(V0);
  for (const V of hollows) if (V.st) { turnOf(V); stepHollow(V, V.red ? dt : raw); } turnOf(null); if (hollowBusy(V0)) move.iframe = Math.max(move.iframe, 0.3);
  const busy = hollows.some(hollowBusy); if (!busy) drain.want = 0; if (drain.wet > 0) { drain.wet += raw * (22 + drain.wet * 2.4); if (drain.wet > 170) { drain.wet = 0; drain.k = 0; } } else if (busy || drain.k > 0) { drain.k += (drain.want - drain.k) * (1 - Math.exp(-raw * (drain.want ? 5.5 : 4))); if (!busy && drain.k < 0.01) drain.k = 0; }
}
function breakHollow(V) { if (!hollowBusy(V)) return false; const p = V.p.clone(); closeHollow(V); inkSplash(p.clone().setY(p.y - 0.8), 1.8); starFlash(p, 5, INK_PAL, 0.18); sfxCut(); return true; }
function closeHollow(V) { V.st = ''; V.r = V.tr = V.solid = V.ring = 0; V.held.clear(); }
function clearBlank() { hollows.forEach(closeHollow); Object.assign(drain, { k: 0, want: 0, wet: 0 }); gather.t = gather.k = gather.go = 0; hold3.k = 0; blankLook(); }
function blankLook() {   // hand the picture over to the last pass
  const u = post.uniforms, on = drain.k > 0 || hollows.some((V) => V.st); u.uVoidOn.value = on ? 1 : 0; if (!on) return;
  u.uCam.value.copy(camera.matrixWorld); u.uDrain.value.set(drain.k, drain.wet, calmFlash ? 0.86 : 1); u.uDrainC.value.copy(drain.c); u.uWho.value[0].set(PLAYER_POS.x, PLAYER_POS.y, PLAYER_POS.z, 1.7); if (mate.on) u.uWho.value[1].set(mate.p.x, mate.p.y, mate.p.z, 1.7); else u.uWho.value[1].set(0, -999, 0, 1.7);
  const L = hollows.filter((V) => V.st && V.st !== 'hint'); while (L.length < 2) L.push(hollows.find((V) => !L.includes(V))); L.slice(0, 2).forEach((V, i) => { const live = !!V.st; u.uVoid.value[i].set(V.p.x, V.p.y, V.p.z, live ? V.r : 0); u.uVoidB.value[i].set(V.tail.x, V.tail.y, V.tail.z, live ? V.tr : 0); u.uVoidS.value[i].set(V.solid, V.line, V.ring, V.turn); u.uVoidC.value[i].setRGB(V.red ? 0.60 : 0.022, V.red ? 0.035 : 0.018, V.red ? 0.05 : 0.036); });
}

/* ---- the sign: two open hands, one opposite the other, as if they held a ball ---- */
const hold3 = { k: 0, t: 0, since: 0, off: 0, used: false };
const sideways = (w) => { if (w?.length !== 21) return 0; const a = w[5], b = w[17], o = w[0], x = (a.y - o.y) * (b.z - o.z) - (a.z - o.z) * (b.y - o.y), y = (a.z - o.z) * (b.x - o.x) - (a.x - o.x) * (b.z - o.z), z = (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x); return x / (Math.hypot(x, y, z) || 1); };   // how far a palm looks to the side. Two palms that look at each other give the same sign
function holdSign(c, p, far) {   // c, p: the two hands. True while the palms look at each other about a ball's width apart, level, and neither says something else
  if (!c || !p || c.hound || p.hound) return false; const no = { fist: 1, pinch: 1, point: 1, sword: 1, lift: 1, hound: 1 }; if (no[hand.gesture] || no[pickerRead.name]) return false;
  const a = hand.size || 0.2, b = pinchHand.size || a, s = (a + b) / 2, dx = Math.abs(c.x - p.x) * far / s, dy = Math.abs(c.y - p.y) / s, open = (r) => r.out ? r.out.reduce((n, v) => n + v, 0) / 4 : 0, on = hold3.k > 0; if (Math.max(a, b) / Math.min(a, b) > 1.6 || dx < 0.5 || dy > (on ? 0.7 : 0.45) || open(casterRead) < 0.5 || open(pickerRead) < 0.5) return false;
  const face = Math.abs(sideways(c.wl) + sideways(p.wl)) / 2; return face > (on ? 0.12 : 0.20) && dx < (on ? 0.5 : 0) + 1.5 + 4.6 * Math.min(face, 0.63);   // the more they look at each other, the further apart they may be
}
function trackHold(c, p, now) {
  const H = hold3, dt = Math.min(now - H.t, 120), far = video.videoWidth / video.videoHeight || 4 / 3; H.t = now; const can = inGame() && !player.dead && !cineOn() && skillCd.blank <= 0 && player.mp >= blankSkill.cost;
  if (holdSign(c, p, far)) { H.off = 0; H.since += dt; if (H.used || H.since < 260) return; if (!can) { if (inGame() && !cineOn() && !hollowBusy(hollows[0]) && !H.told) { H.told = true; castBlank('雙手抱圓'); } return; } H.k = Math.min(1, H.k + dt / 850); gather.t = Math.max(gather.t, 0.25); gather.go = 0; ward.hand = false; selector.last = -1; hand.scaleHist = []; if (H.k >= 1) { H.used = true; H.k = 0; castBlank('雙手抱圓'); } }
  else { H.off += dt; if (H.off > 220) { H.since = 0; H.used = H.told = false; H.k = Math.max(0, H.k - dt / 260); } }   // a look or two that goes wrong does not let it go
}
