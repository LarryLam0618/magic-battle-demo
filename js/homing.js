/* ======================= 🎯 Homing: spells lean towards the creature they were meant for ======================= */
// A hand in front of a webcam never points exactly. 初級 and 中級 spells bend after their target, but can only turn so fast, so a wild shot
// still misses. 上級 magic keeps after its target for the first half of its way; then a circle closes on the ground and it lands there, whoever is left in it.
const HOMING = { cone: 0.44, turn: 0.11, ult: 11, reach: 9 };   // cone: how far off the line (radians) a target may be; turn: radians for every metre flown; ult: metres a second; reach: metres from where it was aimed
const _seekA = new THREE.Vector3(), _seekB = new THREE.Vector3(), _seekQ = new THREE.Quaternion();
// the creature nearest to the line of flight; a farther one has to be better aimed at
function preyAhead(from, dir, cone = HOMING.cone, skip = null, far = 62) {
  let best = cone, prey = null; for (const h of hittables) { if (!h.alive || h.dull || skip?.has(h)) continue; h.center(_seekA).sub(from); const d = _seekA.length(); if (d > far || d < 0.5) continue; const a = Math.max(0, _seekA.angleTo(dir) - Math.atan2(h.radius, d)) + d * 0.0015; if (a < best) { best = a; prey = h; } } return prey;
}
function preyNear(at, reach = HOMING.reach, skip = null) { let best = reach, prey = null; for (const h of hittables) { if (!h.alive || h.dull || skip?.has(h)) continue; h.center(_seekA); const d = Math.hypot(_seekA.x - at.x, _seekA.z - at.z) - h.radius; if (d < best) { best = d; prey = h; } } return prey; }
// what a 中級 spell cast at `aimPt` is meant for: whatever stands near that point, or else just beside the line to it (a hand that points past a creature aims far behind it)
const besideAim = (aimPt, reach) => preyNear(aimPt, reach) || preyAhead(PLAYER_POS.clone().setY(PLAYER_POS.y + 1.2), aimPt.clone().sub(PLAYER_POS).normalize(), 0.24);
// turn the unit vector `dir` towards the target by at most `max` radians; false when there is nothing (more) to follow
function bendTo(dir, from, prey, max, level = false) {
  if (!prey || !prey.alive) return false; prey.center(_seekA).sub(from); if (level) _seekA.y = 0; const d = _seekA.length(); if (d < 0.6) return true; _seekA.multiplyScalar(1 / d); const a = dir.angleTo(_seekA); if (a > 1.25) return false;   // it has gone past: it does not come back
  if (a > 1e-4) { _seekB.crossVectors(dir, _seekA); if (_seekB.lengthSq() > 1e-10) dir.applyQuaternion(_seekQ.setFromAxisAngle(_seekB.normalize(), Math.min(a, max))).normalize(); } return true;
}
// 上級: `c`, the place it will strike, runs after the target until half of the way is done
function pursue(c, el, R = 3, speed = HOMING.ult) {
  const prey = preyNear(c), go = (max) => { prey.center(_seekA); const x = _seekA.x - c.x, z = _seekA.z - c.z, d = Math.hypot(x, z), s = d > 1e-3 ? Math.min(1, max / d) : 0; c.x += x * s; c.z += z * s; onGround(c); }; if (prey) go(99);   // it may have walked on during the cut-in
  const mark = prey ? spawnSigil(c.clone().setY(c.y + 0.1), AXIS_Y, R, el, 9, { open: 0.25, spin: 2.2 }) : null, own = mark && sigils[sigils.length - 1];
  return { prey, done: !prey, step(dt, k) {   // k: 0 to 1 on its way; true while it still follows
    if (this.done) return false; if (k < 0.5) { if (prey.alive) go(speed * dt); mark.group.position.set(c.x, c.y + 0.1, c.z); return true; }
    this.done = true; own.hold = Math.max(0, own.t - own.open) + 0.35; spawnRing(c.clone().setY(c.y + 0.14), AXIS_Y, R * 1.5, 0.3, ELEMS[el].css); if (actx) { tone('square', 1240, 1240, 0.05, 0.05); tone('square', 1660, 1660, 0.08, 0.05, 0.07); } return false;
  }, end() { if (own && !this.done) { this.done = true; own.hold = 0; } } };
}
