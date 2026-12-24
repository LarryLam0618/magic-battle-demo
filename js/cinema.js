/* ======================= 🎬 Cinema: the camera work of an ultimate ======================= */
// An ultimate is cut like a scene: a close low shot of the caster with the background out of focus, a far shot that shows
// how small they are against the field, a shot of the spell itself, and the hit seen from behind the caster.
const ULT_NAMES = [['蒼龍怒濤', 'Azure Wyrm'], ['隕炎天墜', 'Falling Star'], ['地裂千牙', 'Thousand Fangs'], ['嵐界輪舞', 'Tempest Waltz']];
const SHOT_FACE = 0.78;
const cine = { t: -1, dur: 1.6, i: 0, aim: new THREE.Vector3(), side: 1, play: null, shot: null, back: 0, dof: 0, focus: 4, pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 50, roll: 0, quat: new THREE.Quaternion(), f: new THREE.Vector3(), r: new THREE.Vector3() };
const cineOn = () => cine.t >= 0 || !!cine.play;
const _cm = new THREE.Matrix4(), _cq = new THREE.Quaternion(), _cs = new THREE.Vector3();

// choose the camera spot with the clearest view: no trunk, ruin or hill between it and the subject
function pickSpot(cands, look, ignore = 0) {
  let best = cands[0], bs = 1e9;
  cands.forEach((c, n) => {
    c.y = Math.max(c.y, groundH(c.x, c.z) + 0.3); let s = n * 0.4; const dx = look.x - c.x, dz = look.z - c.z, L2 = dx * dx + dz * dz + 1e-3;
    const near = (x, z, r) => { const k = clamp(((x - c.x) * dx + (z - c.z) * dz) / L2, 0, 1); if (k > 1 - ignore) return 0; return Math.max(0, r - Math.hypot(c.x + dx * k - x, c.z + dz * k - z)); };
    for (const t of place.now.tall) s += near(t.x, t.z, 2.6) * 5;
    for (const st of structures) s += near(st.cx, st.cz, st.radius + 0.6) * 5;
    for (let i = 1; i < 8; i++) { const k = i / 8, over = groundH(c.x + dx * k, c.z + dz * k) + 0.15 - (c.y + (look.y - c.y) * k); if (over > 0) s += over * 4; }
    if (s < bs) { bs = s; best = c; }
  });
  return best;
}
const off = (o, a, b, h) => { const v = o.clone().addScaledVector(cine.f, a).addScaledVector(cine.r, b); v.y = groundH(v.x, v.z) + h + (o === PLAYER_POS ? fly.h * 0.85 : 0); return v; };   // shots of the hero go up with them

function startCine(i, aimPt) {
  const third = viewMode === 'third', s = Math.random() < 0.5 ? -1 : 1; Object.assign(cine, { t: 0, i, side: s, dur: third && !coop.on ? 1.6 : 0.8, play: null, shot: null, back: 0 }); cine.aim.copy(aimPt);
  cine.f.copy(flatDir(PLAYER_POS, aimPt)); cine.r.set(-cine.f.z, 0, cine.f.x);
  const el = $('cutin'); el.style.setProperty('--elem', ELEMS[i].css); $('cutName').textContent = ULT_NAMES[i][0]; $('cutSub').textContent = ULT_NAMES[i][1]; el.classList.remove('go', 'quick'); void el.offsetWidth; el.classList.add('go');
  if (actx) { tone('sine', 52, 74, 1.5, 0.3); noise(1.5, 'bandpass', 180, 2600, 0.14, 1.4); tone('triangle', 1568, 1568, 0.7, 0.07); }
  if (!third) return;
  const c = PLAYER_POS, chest = c.clone().setY(c.y + 1.3), wide = pickSpot([off(c, -7.5, 3.4 * s, 0.34), off(c, -7.5, -3.4 * s, 0.34), off(c, -5, 5.5 * s, 0.34), off(c, -5, -5.5 * s, 0.34)], chest), ws = Math.sign(wide.clone().sub(c).dot(cine.r)) || 1;
  cine.a1 = (k, o) => {   // close and low, the raised hand against the sky, everything behind them melts
    const q = charRoot.quaternion, K = hero.k, d = (2.35 - 0.3 * k) * K; o.pos.set(s * (0.85 - 0.2 * k) * K, (0.75 + 0.12 * k) * K, -d).applyQuaternion(q).add(charRoot.position); o.pos.y = Math.max(o.pos.y, groundH(o.pos.x, o.pos.z) + 0.2);
    o.look.set(s * 0.42 * K, 1.62 * K, 0).applyQuaternion(q).add(charRoot.position); o.fov = 40; o.roll = s * 0.06; o.dof = 1.5; o.focus = o.pos.distanceTo(charRoot.position) - 0.1; };
  cine.a2 = (k, o) => {   // far and at grass height: one small figure in front of a wide valley
    o.pos.copy(wide).addScaledVector(cine.f, 0.9 * k); o.look.copy(chest).addScaledVector(cine.f, 9).addScaledVector(cine.r, ws * 1.2); o.look.y = c.y + 2.6; o.fov = 46; o.roll = -ws * 0.03; o.dof = 0.55; o.focus = 8; };
}
// each ultimate hands over its own list of shots; the spell calls cutTo(name) when something happens
function playShots(shots) { if (ghost || viewMode !== 'third') return; cine.play = { shots, n: 0, t: 0 }; }
function cutTo(name) { const p = cine.play; if (!p || ghost) return; const n = p.shots.findIndex((s) => s.name === name); if (n > p.n) { p.n = n; p.t = 0; } }
// the hit, seen from low behind the caster: a dark figure and a flying cape against the light
function shotBehind(dur = 2.1, height = 0.75) {
  height += fly.h * 0.15 + 2 * fly.k;   // over the shoulder of a hero in the air, looking down
  const c = PLAYER_POS, s = cine.side, tgt = cine.aim.clone(), D = Math.hypot(tgt.x - c.x, tgt.z - c.z), from = pickSpot([off(c, -3.7, 1.15 * s, height), off(c, -3.7, -1.15 * s, height), off(c, -4.6, 0.7 * s, height + 0.5)], c.clone().setY(c.y + 1.4), 0.3);
  return { name: 'hit', dur, set(k, o) { o.pos.copy(from).addScaledVector(cine.f, -1.1 * easeOut(k)); o.pos.y += 0.35 * k; o.look.copy(c).lerp(tgt, 0.6); o.look.y = groundH(tgt.x, tgt.z) + 2.6 + Math.min(3.4, 40 / D); o.fov = 58; o.roll = 0; o.dof = 0; o.focus = D; } };
}
function updateCine(rawDt) {
  cine.back = Math.max(0, cine.back - rawDt); cine.shot = null;
  if (cineOn()) move.iframe = Math.max(move.iframe, 0.35);
  if (cine.t >= 0) {
    cine.t += rawDt; if (viewMode === 'third' && cine.a1) { const one = cine.t < SHOT_FACE; cine.shot = one ? cine.a1 : cine.a2; cine.sk = one ? cine.t / SHOT_FACE : (cine.t - SHOT_FACE) / (cine.dur - SHOT_FACE); }
    if (cine.t >= cine.dur) {
      cine.t = -1; charge = overcharge = 0; const el = ELEMS[cine.i], start = orb.getWorldPosition(new THREE.Vector3()), dir = cine.aim.clone().sub(start).normalize();
      muzzle(el, 2, start, dir); if (coop.on) mail('ult', cine.i, ...flat3(start), ...flat3(cine.aim)); castUlt(el, start, cine.aim); onUltCast(); if (cine.play) { cine.shot = cine.play.shots[0].set; cine.sk = 0; }
    }
    return;
  }
  const p = cine.play; if (!p) return; p.t += rawDt; let s = p.shots[p.n];
  if (p.t >= s.dur) { p.n++; p.t = 0; s = p.shots[p.n]; if (!s || player.dead || !(inGame() || phase === 'over')) { cine.play = null; cine.back = 0.65; return; } }
  cine.shot = s.set; cine.sk = clamp(p.t / s.dur, 0, 1);
}
function applyCineCamera() {
  post.uniforms.uDof.value = 0;
  if (viewMode !== 'third') return;
  if (cine.shot) {
    cine.dof = 0; cine.roll = 0; cine.shot(cine.sk, cine); const T = performance.now() * 0.001; cine.pos.y = Math.max(cine.pos.y, groundH(cine.pos.x, cine.pos.z) + 0.22);
    cine.quat.setFromRotationMatrix(_cm.lookAt(cine.pos, cine.look, AXIS_Y)); cine.quat.multiply(_cq.setFromEuler(_aimE.set(Math.sin(T * 1.7) * 0.004 + (Math.random() - 0.5) * shake * 0.03, Math.sin(T * 1.3 + 1) * 0.005 + (Math.random() - 0.5) * shake * 0.03, cine.roll + FX.roll, 'YXZ')));   // held by hand, not on rails
    camera.position.copy(cine.pos).addScaledVector(FX.kick, 0.5); camera.quaternion.copy(cine.quat); camera.fov = cine.fov; post.uniforms.uDof.value = cine.dof; post.uniforms.uFocus.value = cine.focus; return;
  }
  if (cine.back > 0) { const k = 1 - cine.back / 0.65, e = k * k * (3 - 2 * k); _cs.copy(camera.position); _cq.copy(camera.quaternion); camera.position.lerpVectors(cine.pos, _cs, e); camera.quaternion.slerpQuaternions(cine.quat, _cq, e); camera.fov = cine.fov + (camera.fov - cine.fov) * e; }
}

// sound is slower than light: far hits flash first and are heard a moment later
function heard(pos, fn) { const d = pos.distanceTo(camera.position); if (d < 16) fn(); else setTimeout(fn, Math.min(700, (d - 8) * 9)); }
