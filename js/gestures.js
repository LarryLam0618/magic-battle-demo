/* ======================= ✋ Reading a hand: robust against tilt, trembling and lost frames ======================= */
// 1. every finger is judged twice, by its real bend (3D) and by how far it reaches in the picture (2D); the more the hand
//    is tilted towards the camera, the less the picture is trusted
// 2. gestures are voted on over the last few looks, and the current one keeps a small advantage, so one bad look changes nothing
// 3. a hand that disappears for a moment is still there, and the two hands keep their roles even when one of them drops out

// One Euro filter: steady when slow, quick when fast. `low` is the cutoff at rest in Hz, `gain` how much speed opens it up
class Steady {
  constructor(low, gain) { this.low = low; this.gain = gain; this.t = 0; }
  reset() { this.t = 0; }
  add(v, now) {
    if (!this.t || now - this.t > 400 || now < this.t) { this.t = now; this.y = v; this.d = 0; return v; } const dt = Math.max(0.004, (now - this.t) / 1000), a = (hz) => 1 / (1 + 1 / (2 * Math.PI * hz * dt)); this.t = now;
    this.d += ((v - this.y) / dt - this.d) * a(1.5); this.y += (v - this.y) * a(this.low + this.gain * Math.abs(this.d)); return this.y;
  }
}
const ramp = (x, a, b) => Math.min(1, Math.max(0, (x - a) / (b - a)));
const FINGER = [5, 9, 13, 17];
function readHand(lm, wl, A) {
  const p = lm.map((q) => ({ x: q.x * A, y: q.y, z: 0 })), w = wl && wl.length === 21 ? wl : lm.map((q) => ({ x: q.x * A, y: q.y, z: q.z * A })), D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  const turn = (a, b, c) => { const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z, vx = c.x - b.x, vy = c.y - b.y, vz = c.z - b.z; return Math.acos(Math.min(1, Math.max(-1, (ux * vx + uy * vy + uz * vz) / (Math.hypot(ux, uy, uz) * Math.hypot(vx, vy, vz) + 1e-9)))); };
  const palm = D(w[0], w[9]) + 1e-6, flat = Math.hypot(w[9].x - w[0].x, w[9].y - w[0].y) / palm, trust = 0.55 * ramp(flat, 0.55, 0.92);   // how much of the palm's length the picture shows
  const out = [], curve = [];
  for (const b of FINGER) {
    const reach = D(w[b], w[b + 3]) / (D(w[b], w[b + 1]) + D(w[b + 1], w[b + 2]) + D(w[b + 2], w[b + 3]) + 1e-6), knuckle = turn(w[0], w[b], w[b + 1]);
    const e3 = ramp(reach, 0.7, 0.93) * (1 - ramp(knuckle, 0.95, 1.4)), e2 = ramp(D(p[b + 3], p[0]) / Math.max(D(p[b], p[0]), 1e-4), 1.2, 1.62);
    out.push(e3 * (1 - trust) + e2 * trust); curve.push(Math.min(1 - ramp(reach, 0.9, 0.96), ramp(reach, 0.62, 0.74), 1 - ramp(knuckle, 0.85, 1.2)));   // neither straight nor folded
  }
  const cx = w[17].x - w[5].x, cy = w[17].y - w[5].y, cz = w[17].z - w[5].z, side = ((w[4].x - w[5].x) * cx + (w[4].y - w[5].y) * cy + (w[4].z - w[5].z) * cz) / (cx * cx + cy * cy + cz * cz + 1e-9);   // thumb tip: below 0 it stands out beside the index finger, above 0 it lies across the palm
  const size = Math.max(D(p[0], p[9]), D(p[0], p[5]), D(p[0], p[17]) * 1.08, D(p[5], p[17]) * 1.25);   // the hand's length in the picture, whichever way it is turned
  // how it is carried: hang: how far the fingertips are below the wrist in the picture, in hand lengths (a raised hand is far below zero); stand: how upright the palm is, 1 with the knuckles right above the wrist, 0 when it lies level like a tray, whichever way it points
  const hang = ((p[8].y + p[12].y + p[16].y + p[20].y) / 4 - p[0].y) / size, row = (q) => (q[5].y + q[9].y + q[13].y + q[17].y) / 4, stand = ((p[0].y - row(p)) / size + (w[0].y - row(w)) / palm) / 2;
  return { out, curve, thumbOut: side < -0.42, size, trust, hang, stand };
}
const ranked = (a) => a.slice().sort((x, y) => y - x);
function scoreHand(r, lifting = false) {   // lifting: it was held out level a moment ago, so it may now tilt a good deal further
  const [i, m, n, l] = r.out, mean = (i + m + n + l) / 4, o = ranked(r.out), c = ranked(r.curve), bent = (c[0] + c[1] + c[2] + 0.5 * c[3]) / 3.5;   // one finger may be misread: the other three speak for the hand
  const sword = ramp(Math.min(i, m) - Math.max(n, l) * 0.6 - Math.min(n, l) * 0.4, 0.18, 0.6), point = ramp(i - m * 0.5 - Math.max(n, l) * 0.3 - Math.min(n, l) * 0.2, 0.18, 0.6);
  return {
    lift: 1.35 * (1 - 0.8 * Math.max(sword, point)) * ramp(mean, 0.4, 0.68) * ramp(r.stand, lifting ? 0.8 : 0.67, lifting ? 0.64 : 0.51) * ramp(r.hang, 1.15, 0.8),   // an open hand held out level, as if it carried something. Seen edge-on the tracker cannot tell the palm from the back, so that is not asked; fingers that hang are a hand being put away
    open: ramp(mean, 0.45, 0.85) * (0.35 + 0.65 * ramp(o[3], 0.1, 0.5)) * (1 - 0.75 * ramp(bent, 0.6, 0.85)),
    fist: ramp(1 - 0.6 * o[0] - 0.4 * o[1], 0.55, 0.85),
    sword, point,
    claw: ramp(bent, 0.5, 0.82) * ramp(mean, 0.14, 0.3), half: 0.3 };
}
// the running vote for one hand
class HandReader {
  constructor() { this.reset(); }
  reset() { this.t = 0; this.name = 'none'; this.votes = null; this.out = null; this.since = 0; }
  look(lm, wl, A, now, hound) {
    const r = readHand(lm, wl, A), s = scoreHand(r, this.name === 'lift' && now - this.t < 450), fresh = !this.votes || now - this.t > 450, k = fresh ? 1 : 1 - Math.exp(-(now - this.t) / 55); s.hound = hound ? 1.4 : 0; s.pinch = !hound && pinchSign(lm, wl, A, r, this.name === 'pinch') ? 1.45 : 0; this.t = now;
    if (fresh) { this.votes = { ...s }; this.out = r.out.slice(); this.name = 'half'; this.since = now; } else { for (const g in s) this.votes[g] += (s[g] - this.votes[g]) * k; r.out.forEach((v, i) => { this.out[i] += (v - this.out[i]) * k; }); }
    let best = this.name, top = (this.votes[best] ?? 0) + 0.12; for (const g in this.votes) if (this.votes[g] > top) { best = g; top = this.votes[g]; }
    if (best !== this.name) { this.name = best; this.since = now; } r.now = s;
    return r;
  }
  held(now) { return now - this.since; }
}
// which hand is which: the right one (as in the mirror) casts, the left one picks elements, and they keep those roles while either is near where it was
const roles = { c: null, s: null, ct: -1e9, st: -1e9, crossed: 0 };
const ROLE_MEMORY = 700;
function giveRoles(hs, now) {
  const C = now - roles.ct < ROLE_MEMORY ? roles.c : null, S = now - roles.st < ROLE_MEMORY ? roles.s : null, d = (h, p) => Math.hypot(h.x - p.x, h.y - p.y); let caster = null, picker = null;
  if (hs.length >= 2) {
    const [l, r] = hs.slice(0, 2).sort((a, b) => a.x - b.x); caster = r; picker = l;
    if (C && S && d(l, C) + d(r, S) + 0.05 < d(r, C) + d(l, S)) { roles.crossed = roles.crossed || now; if (now - roles.crossed < 900) { caster = l; picker = r; } } else roles.crossed = 0;   // hands that cross for a moment do not swap jobs
  } else if (hs.length === 1) { const h = hs[0]; if (S && d(h, S) < 0.3 && (!C || d(h, S) < d(h, C) * 0.8) && now - roles.ct < ROLE_MEMORY) picker = h; else caster = h; }
  if (caster) { roles.c = { x: caster.x, y: caster.y }; roles.ct = now; } if (picker) { roles.s = { x: picker.x, y: picker.y }; roles.st = now; }
  return { caster, picker };
}

/* ---- a gesture made a moment too early is remembered instead of thrown away ---- */
const wish = { fn: null, until: 0, told: 0 };
const tell = (msg, ms = 800) => { flashMsg = msg; flashMsgUntil = performance.now() + ms; };
function askFor(key, name, fn) {
  if (fn()) { wish.fn = null; return true; } if (!inGame() || player.dead) return false; const cd = skillCd[key] || 0, sk = SKILLS.find((s) => s.key === key); if (sk && player.mp < sk.cost) return false;   // the skill has already said why
  if (cd > 0.7) { tell(`${name}　認到手勢，仲要等 ${cd.toFixed(1)} 秒`, 700); return false; } wish.fn = fn; wish.until = performance.now() + 750; return false;
}
function grantWish(now) { if (!wish.fn) return; if (now > wish.until || !inGame()) wish.fn = null; else if (wish.fn()) wish.fn = null; }

/* ---- what the camera sees, in words, on the preview ---- */
const SIGN_NAMES = { lift: '🫴 掌心托起・飛行', open: '🖐️ 張開・儲氣', fist: '✊ 握拳・放招', sword: '✌️ 劍指・寫字', point: '☝️ 食指・一揮雷擊', claw: '🦀 爪形・冰霜', half: '🤚 手', pinch: '👌 揀位・瞬移', hound: '🐕 狗仔・神犬', none: '舉高隻手俾鏡頭見到' };
const coach = { text: '', dark: false, next: 0, cv: null };
function handTrouble(lm, size) { const xs = [0, 4, 8, 12, 20].filter((i) => lm[i].x < 0.005 || lm[i].x > 0.995 || lm[i].y < 0.005 || lm[i].y > 0.995).length; return xs > 1 ? '⚠️ 隻手出咗鏡頭' : size < 0.085 ? '⚠️ 坐近啲' : size > 0.52 ? '⚠️ 坐後啲' : ''; }
function coachSay(text, warn = false) { if (text === coach.text) return; coach.text = text; const el = $('camLabel'); el.textContent = text; el.classList.toggle('warn', warn); }
function checkLight(now) {   // every few seconds: is there enough light to see a hand at all?
  if (now < coach.next || video.readyState < 2) return; coach.next = now + 4000; if (!coach.cv) { coach.cv = document.createElement('canvas'); coach.cv.width = 16; coach.cv.height = 12; }
  try { const g = coach.cv.getContext('2d', { willReadFrequently: true }); g.drawImage(video, 0, 0, 16, 12); const d = g.getImageData(0, 0, 16, 12).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]; coach.dark = s / 192 < 38; } catch (e) { /* no picture yet */ }
}
