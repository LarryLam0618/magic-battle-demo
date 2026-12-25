/* ======================= Elemental reactions and the perfect dodge ======================= */
// Every spell leaves its element on whatever it hits for a few seconds. Hit it again with the right second element
// and the two react, so switching elements beats repeating one.
const MARK_LIFE = 5;
const REACTIONS = {
  'thunder+water': { name: '感電', a: 'water', b: 'thunder', run(h, c) {
    const near = hittables.filter((o) => o !== h && o.alive && o.body && o.center(tmpA).distanceTo(c) < 9).slice(0, 4);
    for (const o of near) { const p = o.center(new THREE.Vector3()); spawnZap(c, p, 0.07); starFlash(p, 2.4, PAL.thunder); reactHit(o, 16, tmpB.subVectors(p, c), 2); o.stun = Math.max(o.stun, 0.7); }
    reactHit(h, 20, AXIS_Y, 1); h.stun = Math.max(h.stun, 0.9); blast(c, 1.5, 'thunder', { calm: true }); starFlash(c, 6, PAL.thunder); sfxThunder(); } },
  'fire+wind': { name: '炎嵐', a: 'fire', b: 'wind', run(h, c) { blast(c, 2.7, 'fire'); firestorm(c, 3); slashMarks(c, 3.4, PAL.wind, 3); reactArea(c, 5, 26, 7); sfxFire(1); sfxWind(1); } },
  'fire+water': { name: '蒸氣爆發', a: 'water', b: 'fire', run(h, c) { steam(c, 3); splash(c, 1.8, AXIS_Y, false); shockFront(c, 20, 0.7); airShell(c.clone(), 5.5, 0.3); spawnWave(c, 0.8, 0.7, 0.4); reactArea(c, 4.5, 20, 11); sfxSplash(1); sfxBoom(0.6); } },
  'earth+frost': { name: '碎冰', a: 'frost', b: 'earth', run(h, c) { h.frozenT = 0; if (h.ice) h.ice.visible = false; blast(c, 1.6, 'frost', { calm: true, noCrack: true }); spawnDebris(c, 8, 0.8, iceMat, 1.2); reactHit(h, 48, AXIS_Y, 6); sfxRock(1); sfxPop(); } },
  'fire+thunder': { name: '雷爆', a: 'fire', b: 'thunder', run(h, c) { blast(c, 2.9, 'fire', { light: 0xd8b0ff }); starFlash(c, 9, PAL.thunder); for (let i = 0; i < 5; i++) { const a = rand(0, 6.28), r = rand(3, 5.5), x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r; spawnZap(c, new THREE.Vector3(x, groundH(x, z) + 0.1, z), 0.05); } reactArea(c, 4, 28, 9); sfxThunder(); sfxBoom(0.7); } },
  'frost+water': { name: '冰封', a: 'water', b: 'frost', run(h, c) { if (h.def) freezeMonster(h); blast(c, 1.4, 'frost', { calm: true, noCrack: true }); reactHit(h, 10, AXIS_Y, 0); } },
};
/* a short spinning pillar of flame, and a bank of steam that rolls out and rises */
function firestorm(c, R) {
  const g = groundH(c.x, c.z);
  for (let i = 0, n = 70 * PQ; i < n; i++) { const k = i / n, h = k * R * 2.6; puff(c.x, g + h, c.z, 0, 0, 0, { life: rand(0.7, 1.3), delay: k * 0.3, s0: 0.15, s1: (0.28 + k * 0.4) * rand(0.8, 1.3), grow: 6, heat: 1.35, cool: rand(0.5, 0.9), kind: SMOKE.fire, tear: 0.25, floor: false, orb: { x: c.x, z: c.z, a: rand(0, 6.28), r: 0.35 + k * R * 0.55, w: rand(7, 10) * (1 - k * 0.4), dr: 0.5, vy: rand(1.5, 3) } }); }
}
function steam(c, R) {
  const g = groundH(c.x, c.z);
  for (let i = 0, n = 75 * PQ; i < n; i++) { const a = rand(0, 6.28), up = i % 3 === 0, v = R * (up ? rand(0.3, 1.2) : rand(2, 4.6)); puff(c.x + Math.cos(a) * 0.4, Math.max(g + 0.3, c.y), c.z + Math.sin(a) * 0.4, Math.cos(a) * v, up ? rand(5, 13) : rand(0.4, 2.4), Math.sin(a) * v, { life: rand(1, 2.1), s0: 0.3, s1: R * rand(0.14, 0.34), grow: 4, drag: 3.2, rise: 1.4, kind: SMOKE.foam, tear: 0.1, thin: rand(0.2, 0.4) }); }
}
const reactHit = (h, dmg, dir, kb) => { if (h.alive) h.hit(dmg, tmpV2.copy(dir).setY(Math.max(0.2, dir.y)).normalize(), kb, null); };
function reactArea(c, R, dmg, kb) { for (const h of [...hittables]) { if (!h.alive || !h.body) continue; const p = h.center(tmpA), d = p.distanceTo(c) - h.radius; if (d < R) reactHit(h, Math.round(dmg * (1 - clamp(d / R, 0, 1) * 0.5)), tmpB.subVectors(p, c), kb); } }
function applyMark(h, el, at) {
  if (!h.body || !PAL[el.id]) return; const m = h.mark;
  if (m && m.t > 0 && m.id !== el.id && !(h.reactT > simT)) {
    const r = REACTIONS[[m.id, el.id].sort().join('+')];
    if (r) {
      h.mark = null; h.reactT = simT + 0.8; const c = h.center(new THREE.Vector3());
      reactionTitle(r, c); r.run(h, c.clone()); hitStop = Math.max(hitStop, 0.07); FX.lines = Math.max(FX.lines, 0.6); FX.center.copy(c); addShake(0.45, c); score += 15; stats.reactions = (stats.reactions || 0) + 1; return;
    }
  }
  h.mark = { id: el.id, t: MARK_LIFE };
}
function reactionTitle(r, c) {
  const v = tmpV.copy(c).setY(c.y + 3).project(camera); if (v.z > 1) return;
  const d = document.createElement('div'); d.className = 'react'; d.textContent = r.name; d.style.setProperty('--a', cssOf(r.a)); d.style.setProperty('--b', cssOf(r.b));
  d.style.left = clamp((v.x * 0.5 + 0.5) * 100, 14, 86) + '%'; d.style.top = clamp((-v.y * 0.5 + 0.5) * 100, 18, 70) + '%'; document.body.appendChild(d); setTimeout(() => d.remove(), 1150);
}
const cssOf = (id) => ({ water: '#4db8ff', fire: '#ff7a2a', earth: '#e0a860', wind: '#8dffc0', thunder: '#b9a0ff', frost: '#c4f1ff' })[id];
function updateMarks(dt) {   // a few motes in the element's colour rise from a marked enemy
  for (const h of hittables) { const m = h.mark; if (!m) continue; m.t -= dt; if (m.t <= 0) { h.mark = null; continue; }
    if (Math.random() < dt * 16) { const c = h.center(tmpA), a = rand(0, 6.28), p = PAL[m.id]; worldFX.spawn(c.x + Math.cos(a) * h.radius, c.y + rand(-0.4, 0.4), c.z + Math.sin(a) * h.radius, 0, rand(0.8, 1.8), 0, rand(0.5, 0.9), rand(0.08, 0.16), p.hot, p.body, 0.4, 0.6); } }
}

/* ---- dodging through an attack at the last moment: time slows and mana comes back ---- */
function perfectDodge() {
  if (move.perfect || (move.cd < 0.75 && !hop.go)) return false; move.perfect = true;
  slowmo.t = 0.95; player.mp = Math.min(player.maxMp, player.mp + 20); FX.lines = 1; FX.center.copy(PLAYER_POS).setY(PLAYER_POS.y + 1.3); spawnWave(FX.center.clone(), 0.7, 0.7, 0.5);
  popup('完美閃避', PLAYER_POS.clone().add(tmpV.set(0, 2.3, 0)), true, 'gold'); if (actx) { tone('sine', 1760, 880, 0.5, 0.14); noise(0.5, 'lowpass', 2400, 200, 0.25); }
  return true;
}
