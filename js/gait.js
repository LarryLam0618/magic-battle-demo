/* ======================= 🦶 Gait: feet that hold the ground ======================= */
// A foot is either on the ground, and then it does not move in the world at all, or it is on its way through the air to the next place.
// Running, the stride is driven by the ground covered, so the standing foot stays where it is while the body passes over it. Standing, both feet
// keep their place while the hero turns or takes a stance, until one of them is too far off: then it is lifted and set down, one foot at a time.
const GAIT = { step: 0.21, far: 0.11, turn: 0.42 };   // step: how long one small step takes; far, turn: how far off (metres, radians) a standing foot may be before it is moved
const gaitLen = (v) => 1.0 + 0.27 * v;                // metres for a whole cycle, both feet
const gaitV = () => (move.back ? 5.4 : Math.max(5.6, Math.min(RUN_SPEED, Math.hypot(move.vx, move.vz))));   // the stride does not shrink while speeding up: that would drag the standing foot along
const gaitReach = (L, v) => L * (0.62 + 0.36 * clamp((v - 1.5) / 5.5, 0, 1));                               // how far the body passes over a standing foot
const feet = { w: 1, first: true, yaw: 0, left: null, right: null };
const newFoot = () => ({ p: new THREE.Vector3(), yaw: 0, from: new THREE.Vector3(), fy: 0, t: -1, at: new THREE.Vector3(), pitch: 0, y: 0 });
feet.left = newFoot(); feet.right = newFoot();
// where one foot is in the running cycle. p: 0 is the moment it lands. x: ahead of the hips; y: ankle above where it stands flat; pitch: heel up is positive
function gaitFoot(p, L, foot, v, out) {
  const back = move.back, S = gaitReach(L, v), Ls = gaitLen(v), duty = S / Ls, f = S * 0.35, off = back ? 0.35 : 0.95, K = L * (0.14 + 0.38 * clamp((v - 1.5) / 5.5, 0, 1)) * (back ? 0.6 : 1); p -= Math.floor(p);
  if (p < duty) { const u = p / duty, r = off * Math.pow(clamp((u - 0.4) / 0.6, 0, 1), 1.8); out.x = f - S * u; out.pitch = r - 0.16 * (1 - smooth01(u / 0.22)); out.y = foot * Math.sin(r); out.x += foot * (1 - Math.cos(r)); out.on = true; return out; }   // the heel comes up over the toes
  const u = (p - duty) / (1 - duty), x0 = f - S + foot * (1 - Math.cos(off)), m = -Ls * (1 - duty) * 0.42, u2 = u * u, u3 = u2 * u;   // leaves the way it was going and is already coming back when it lands
  out.x = (2 * u3 - 3 * u2 + 1) * x0 + (u3 - 2 * u2 + u) * m + (3 * u2 - 2 * u3) * f + (u3 - u2) * m; const s = Math.sin(Math.PI * Math.pow(u, 0.74));
  out.y = foot * Math.sin(off) * (1 - u) * (1 - u) + K * Math.pow(Math.max(0, s), 1.25); out.pitch = off + (-0.16 - off) * smooth01((u - 0.12) / 0.83) + (back ? 0.1 : 0.4) * Math.sin(Math.PI * u) * (1 - u); out.on = false; return out;
}
// setting off: one foot pushes from where it stands while the other one swings through
function gaitStart(across, L) { const v = gaitV(), duty = gaitReach(L, v) / gaitLen(v), left = across > 0.2 || (across > -0.2 && feet.left.p.distanceToSquared(charRoot.position) > feet.right.p.distanceToSquared(charRoot.position)); move.ph = Math.PI * 2 * duty * 0.38 + (left ? 0 : Math.PI); }
const _gw = new THREE.Vector3(), _gt = new THREE.Vector3(), _gd = new THREE.Vector3(), _gp = new THREE.Vector3(), _gu = new THREE.Vector3(), _gLo = new THREE.Vector3(), _gf = { x: 0, y: 0, pitch: 0, on: false };
// Standing feet. want: where each foot would like to be, in character space (x, z); yaw: which way it would like to point, in the world
function standFeet(want, yaws, dt) {
  const c = charRoot.position, q = charRoot.quaternion; let busy = null; for (const s of ['left', 'right']) if (feet[s].t >= 0) busy = s;
  const off = {}; for (const s of ['left', 'right']) { const F = feet[s]; F.at.copy(want[s]).applyQuaternion(q).add(c); const d = Math.hypot(F.at.x - F.p.x, F.at.z - F.p.z); if (feet.first || d > 1.3) { F.p.copy(F.at); F.yaw = yaws[s]; F.t = -1; } off[s] = F.t >= 0 ? -1 : Math.max(d / GAIT.far, Math.abs(turnBy(yaws[s] - F.yaw)) / GAIT.turn); } feet.first = false;
  if (!busy || feet[busy].t > 0.72) { const s = off.left > off.right ? 'left' : 'right'; if (off[s] > 1) { const F = feet[s]; F.t = 0; F.from.copy(F.p); F.fy = F.yaw; } }
  for (const s of ['left', 'right']) { const F = feet[s]; F.y = F.pitch = 0; if (F.t < 0) continue; const hurry = 1 + clamp((Math.hypot(F.at.x - F.from.x, F.at.z - F.from.z) - 0.25) * 0.8, 0, 0.7);
    F.t += dt / GAIT.step / hurry; const k = smooth01(F.t); F.p.x = F.from.x + (F.at.x - F.from.x) * k; F.p.z = F.from.z + (F.at.z - F.from.z) * k; F.yaw = F.fy + turnBy(yaws[s] - F.fy) * k; const up = Math.sin(Math.PI * clamp(F.t, 0, 1)); F.y = up * (0.055 + 0.05 * (hurry - 1)); F.pitch = up * 0.45 * (1 - F.t); if (F.t >= 1) { F.t = -1; if (actx && inGame()) noise(0.05, 'lowpass', 420, 150, 0.018, 0.8); } }
}
// two bones from the hip to the ankle, the knee towards `pole`; near its full length the leg gives a little instead of snapping straight
function solveLeg(hip, ankle, pole, a, b, u, l) {
  _gd.subVectors(ankle, hip); const L = a + b, d0 = _gd.length(), soft = 0.93 * L, D = clamp(d0 > soft ? soft + (L * 0.998 - soft) * (1 - Math.exp(-(d0 - soft) / (L * 0.998 - soft))) : d0, Math.abs(a - b) + 0.03, L * 0.998); _gd.multiplyScalar(1 / Math.max(d0, 1e-4));
  const cosA = clamp((a * a + D * D - b * b) / (2 * a * D), -1, 1); _gp.copy(pole).addScaledVector(_gd, -pole.dot(_gd)).normalize(); u.copy(_gd).multiplyScalar(cosA).addScaledVector(_gp, Math.sqrt(1 - cosA * cosA)); l.copy(_gd).multiplyScalar(D).addScaledVector(u, -a).normalize(); return D;
}
