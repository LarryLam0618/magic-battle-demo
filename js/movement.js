/* ======================= 🏃 Movement: lean your body to run about, lean fast to dodge ======================= */
// Webcam: the head in the camera frame (MediaPipe face detector) works like a joystick. To the side is to the side, closer (a bigger face)
// is forward, further away is backward, sitting straight is standing still; a quick sideways lean is a dash with a moment of invulnerability.
// Keyboard: W/A/S/D, Shift dodges, C remembers the sitting position again. With walking about switched off it is the older sideways-only way, where the lean says where to stand.
const MOVE_RANGE = 8.5, RUN_SPEED = 7.6, BRAKE = 34;   // how far the hero can walk is for the place to say (field, see places.js)
let walkFree = true; try { walkFree = localStorage.getItem('mb_walk') !== '0'; } catch (e) { /* private mode */ }
$('walkChk').checked = walkFree; $('walkChk').onchange = (e) => { walkFree = e.target.checked; try { localStorage.setItem('mb_walk', walkFree ? '1' : '0'); } catch (err) { /* private mode */ } };
// vx, vz: speed; going, target, was, tv: the way to a place (sideways-only); run, ph: how much of the running pose shows and where in the stride it is; brake: the planted foot at the end of a run; way: where the hero runs to, as an angle from where they look; lx, lz, lag: how far the camera trails, and the sideways part of it
const move = { x: 0, z: 0, vx: 0, vz: 0, px: 0, pz: 0, ax: 0, az: 0, aR: 0, aF: 0, go: false, target: 0, dashT: 0, dashDir: 0, dashX: 0, dashZ: 0, dashK: 0, iframe: 0, cd: 0, keyL: false, keyR: false, keyF: false, keyB: false, lastDir: 1, tv: 0, was: 0, going: false, run: 0, ph: 0, brake: 0, way: 1.5, side: 1, back: false, lx: 0, lz: 0, lag: 0, tilt: 0, edgeT: 0 };
const DASH_TIME = 0.24;
function resetMove() { for (const k of ['x', 'z', 'vx', 'vz', 'target', 'was', 'tv', 'brake', 'lx', 'lz', 'lag', 'cd', 'iframe', 'dashT', 'edgeT']) move[k] = 0; move.going = false; aim.base = aim.swing = 0; resetFly(); recalibrateLean(); }
// size: how big the face is, as a logarithm, so that closer and further away count the same; sx, ss: x and size without the detector's trembling; r, f: the way the body leans, right and forward
const LEAN = { x: 0.075, fwd: 0.13, back: 0.1 };   // how far to lean before the hero sets off: a share of the picture's width, then of the face's size
const face = { present: false, at: -1e9, x: 0.5, sx: 0.5, size: 0, ss: 0, neutral: null, home: 0, calib: [], hist: [], frame: 0, odd: false, go: false, m: 0, top: 0, r: 0, f: 0, soft: new Steady(1.1, 5), softS: new Steady(1.0, 4) };
let faceDetector = null;
async function initFace(fileset) {
  try { faceDetector = await FaceDetector.createFromOptions(fileset, { ...FACE_OPT, baseOptions: { ...FACE_OPT.baseOptions, delegate: 'GPU' } }); }
  catch (e) { console.warn('Face detector unavailable, lean-to-move disabled', e); faceDetector = null; }
}
function recalibrateLean() { face.neutral = null; face.calib.length = 0; face.go = false; face.top = face.r = face.f = 0; face.soft.reset(); face.softS.reset(); }
// the lean as a stick: nothing inside a small circle, then a direction. It takes less to keep running than to set off, so a trembling head does not stutter
function readLean() {
  const q = face.ss - face.home, lx = (face.sx - 0.5) / Math.exp(q) - (face.neutral - 0.5);   // coming closer also moves the face away from the middle of the picture: take that back out
  const x = lx / LEAN.x, z = q / (q > 0 ? LEAN.fwd : LEAN.back), m = face.m = Math.hypot(x, z); face.top = Math.max(m, face.top * 0.95); face.go = m > (face.go ? Math.max(0.6, face.top * 0.6) : Math.max(1, face.top * 0.8));   // top: the furthest lean of late. On the way back from it the hero stops at once, not only when the head is home
  if (m < 0.55) { face.neutral += (face.sx - face.neutral) * 0.006; face.home += q * 0.006; }   // people drift on their chair: the middle drifts along
  const less = (a, b) => Math.sign(a) * Math.max(Math.abs(a) - 0.4 * Math.abs(b), 0), r = less(x, z), f = less(z, x), l = Math.hypot(r, f) || 1; face.r = face.go ? r / l : 0; face.f = face.go ? f / l : 0;   // nearly straight counts as straight
}
function useFace(b, now) {
  face.present = !!b;
  if (!b) return;
  const vw = video.videoWidth || 640, vh = video.videoHeight || 480, size = Math.log(Math.max(1, Math.hypot(b.width, b.height)) / vh);
  face.x = 1 - (b.originX + b.width / 2) / vw;            // mirrored like the preview
  face.sx = face.soft.add(face.x, now);
  if (Math.abs(size - face.size) > 0.16 && !face.odd && now - face.at < 400) face.odd = true;   // one wild answer (a hand before the face) is not a lean
  else { face.odd = false; face.size = size; face.ss = face.softS.add(size, now); }
  face.at = now;
  if (face.neutral === null) {                            // calibrate: how you naturally sit
    face.calib.push([face.x, size]);
    if (walkFree && face.calib.length === 1) { flashMsg = '🧍 坐直，望住個畫面，記住緊你嘅坐姿…'; flashMsgUntil = performance.now() + 2500; }
    if (face.calib.length >= 20) { const mid = (i) => face.calib.map((c) => c[i]).sort((a, b) => a - b).slice(5, 15).reduce((s, v) => s + v, 0) / 10; face.neutral = mid(0); face.home = mid(1);
      flashMsg = walkFree ? '🧍 記住咗你嘅坐姿：前傾行前、後仰行後、側身行兩邊，坐直就停' : '🧍 已記住你嘅站位，身體左右側就可以走位'; flashMsgUntil = performance.now() + (walkFree ? 4000 : 1600); }
  }
  else if (walkFree) readLean();
  else if (Math.abs(face.sx - face.neutral) < 0.035) face.neutral += (face.sx - face.neutral) * 0.006;
  // quick lean = dodge
  face.hist.push({ t: now, x: face.x }); while (face.hist.length && now - face.hist[0].t > 220) face.hist.shift();
  if (face.neutral !== null && face.hist.length > 2) {
    const o = face.hist[0], dx = face.x - o.x, sp = Math.abs(dx) / Math.max(0.05, (now - o.t) / 1000);
    if (sp > 0.9 && Math.abs(dx) > 0.07) { dodge(Math.sign(dx), '快速側身'); face.hist.length = 0; }
  }
  drawLean(b, vw, vh);
}
// on the preview: a dashed frame where the head stands still, the head itself, and an arrow for the way the hero is sent
function drawLean(b, vw, vh) {
  const c = octx, on = walkFree && face.go, cx = b.originX + b.width / 2, cy = b.originY + b.height / 2; c.save(); c.strokeStyle = on ? '#ffcf5a' : '#9fe6ff'; c.lineWidth = on ? 5 : 2; c.strokeRect(b.originX, b.originY, b.width, b.height);
  if (face.neutral !== null) {
    const nx = (1 - face.neutral) * vw; c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 2;
    if (!walkFree) { c.beginPath(); c.moveTo(nx, 0); c.lineTo(nx, vh); c.stroke(); }
    else { const k = Math.exp(face.home - face.size), w = b.width * k, h = b.height * k; c.setLineDash([10, 8]); c.strokeRect(nx - w / 2, cy - h / 2, w, h); c.setLineDash([]); }
    if (on) { const dx = -face.r, dy = -face.f, L = 58; c.translate(cx, cy); c.strokeStyle = '#ffcf5a'; c.lineWidth = 9; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(-dx * L * 0.6, -dy * L * 0.6); c.lineTo(dx * L, dy * L); c.moveTo(dx * L * 0.45 - dy * 26, dy * L * 0.45 + dx * 26); c.lineTo(dx * L, dy * L); c.lineTo(dx * L * 0.45 + dy * 26, dy * L * 0.45 - dx * 26); c.stroke(); }
  }
  c.restore();
}
// dir: -1 left, 1 right; f: 1 forward, -1 backward, instead of sideways
function dodge(dir, source, f = 0) {
  if (!inGame() || player.dead || move.cd > 0) return false;
  const yaw = walkFree ? aim.yaw : 0, cs = Math.cos(yaw), sn = Math.sin(yaw), r = f ? 0 : dir, dx = cs * r - sn * f, dz = -sn * r - cs * f;
  move.dashT = DASH_TIME; move.dashDir = r; move.dashX = dx; move.dashZ = dz; move.iframe = 0.4; move.cd = 1.2; move.perfect = false; if (r) move.lastDir = r; sawDodge(dx, dz); if (coop.on) mail('dash', dx, dz, r);
  move.target = clamp(move.target + dx * 4, -MOVE_RANGE, MOVE_RANGE);
  fovKick = Math.max(fovKick, 0.5);
  const p = PLAYER_POS;
  for (let i = 0; i < 24; i++) { const v = -rand(3, 7); worldFX.spawn(p.x + rand(-0.4, 0.4), p.y + rand(0.2, 1.6), p.z + rand(-0.4, 0.4), dx * v + rand(-1, 1) * Math.abs(dz), rand(0, 1), dz * v + rand(-1, 1) * Math.abs(dx), rand(0.2, 0.4), rand(0.12, 0.25), C(0xffffff), C(0x9fe6ff), 0, 3); }
  for (let i = 0; i < 5; i++) { const v = -rand(1, 3); mistFX.spawn(p.x, p.y + 0.3, p.z, dx * v, rand(0.2, 0.8), dz * v + rand(-0.5, 0.5), 0.8, rand(0.8, 1.4), C(0xe0d8c8), C(0xf0ece4), 0, 2, 1.5, 0.4); }
  if (actx) noise(0.22, 'bandpass', 1500, 4000, 0.25, 2);
  flashMsg = `💨 閃避！（${source}）`; flashMsgUntil = performance.now() + 600;
  return true;
}
// Sideways only. Either running or standing, never shuffling: a small sway of the head is ignored, a real lean sets off at a run, and the last stretch is a hard stop
function runTo(to, dt) {
  const d = to - move.x, far = Math.abs(d), s = Math.sign(d); move.tv += ((to - move.was) / Math.max(dt, 1e-4) - move.tv) * (1 - Math.exp(-dt * 9)); move.was = to; const drift = Math.abs(move.tv); move.vz = 0;
  if (!move.going && far > (drift > 0.4 && drift < 3.5 ? 1.3 : 0.5)) move.going = true;   // a slow lean is let out in decisive steps instead of a crawl
  if (!move.going) { move.vx = 0; return; }
  const most = Math.min(RUN_SPEED * (foe.kneel > 0 ? 0.42 : 1), Math.sqrt(2 * BRAKE * far) + Math.max(0, s * move.tv) * 0.9), dv = s * most - move.vx; const step = (dv * move.vx >= 0 ? 60 : BRAKE * 1.7) * dt; move.vx += clamp(dv, -step, step);
  const nx = move.x + move.vx * dt, slow = Math.abs(move.vx); if ((far < 0.03 && slow < 1) || (move.vx * s > 0 && (to - nx) * s <= 0.004 && slow < 3.6)) { move.x = to; move.vx = 0; move.going = false; } else move.x = nx;
}
// Keep the hero in the field and out of what is solid. Rocks and walls push back; a creature only stops a step towards it, so that it cannot shove the hero about
function stepAround(dt) {
  const air = fly.h, out = (x, z, r, soft) => { const dx = move.x - x, dz = move.z - z, d = Math.hypot(dx, dz); if (d >= r || d < 1e-4) return; const nx = dx / d, nz = dz / d, into = Math.min(0, move.vx * nx + move.vz * nz), by = soft ? Math.min(r - d, -into * dt) : air > 0 ? Math.min(r - d, 7 * dt) : r - d; move.x += nx * by; move.z += nz * by; move.vx -= into * nx; move.vz -= into * nz; };
  if (air < 3.4) for (const s of place.now.solid) out(s.x, s.z, s.r);   // high enough, there is nothing in the way
  if (air < 3) for (const w of walls) { const ax = Math.cos(w.yaw), az = -Math.sin(w.yaw), k = clamp((move.x - w.c.x) * ax + (move.z - w.c.z) * az, -w.W / 2, w.W / 2); out(w.c.x + ax * k, w.c.z + az * k, w.T / 2 + 0.5); }
  if (move.iframe <= 0) for (const m of monsters) if (m.alive && !m.def.fly && air < m.def.height + 0.3) { const p = m.body.translation(); out(p.x, p.z, m.radius + 0.5, true); }
  if (scarecrow.group.visible && air < 2.9) out(scarecrow.group.position.x, scarecrow.group.position.z, 0.9);
  const F = place.now.field, dx = move.x - F.x, dz = move.z - F.z, d = Math.hypot(dx, dz), over = d - F.r; if (over <= 0) return false;
  const nx = dx / d, nz = dz / d, go = Math.max(0, move.vx * nx + move.vz * nz); move.x -= nx * over; move.z -= nz * over; move.vx -= go * nx; move.vz -= go * nz; return go > 2;
}
// The camera keeps the fight in sight: it swings round when the nearest creature is beyond the reach of the aiming hand, and while running it follows the hand, so the hero can be steered anywhere
const turnBy = (a) => Math.atan2(Math.sin(a), Math.cos(a));   // the short way round
function swingView(dt) {
  let want = 0; if (!walkFree || !inGame()) { aim.base = aim.swing = 0; aim.find = false; return; }
  if (!cineOn() && !slash.drawing) {
    let near = 0, nd = 1e9, seen = false; for (const m of monsters) if (m.alive) { const p = m.body.translation(), x = p.x - move.x, z = p.z - move.z, d = Math.hypot(x, z), a = turnBy(Math.atan2(-x, -z) - aim.base); if (Math.abs(a) < 1.15) seen = true; if (d < nd) { nd = d; near = a; } }
    if (foe.alive) { const a = turnBy(Math.atan2(move.x, 45 + move.z) - aim.base); seen = seen || Math.abs(a) < 1.15; if (nd > 1e8) { nd = 30; near = a; } }
    if (rival.alive) { const x = twin.spot.x - move.x, z = twin.spot.z - move.z; near = turnBy(Math.atan2(-x, -z) + 0.09 - aim.base); nd = Math.hypot(x, z); seen = Math.abs(near) < 1.15; }   // a duel: only one to look at, and the picture is turned so that the hero's back does not cover him
    const slack = rival.alive ? 0.10 : 0.45;
    const e = Math.abs(aim.ty) - 0.7, steer = e > 0 && Math.hypot(move.vx, move.vz) > 2 ? Math.sign(aim.ty) * Math.min(e, 0.6) * 1.8 : 0;
    if (nd > 1e8 || Math.abs(near) < slack || steer * near < 0) aim.find = false; else if ((rival.alive ? near > 0.20 || near < -0.34 : Math.abs(near) > 1.2) && (nd < 14 || !seen || rival.alive)) aim.find = true;   // whoever steers away on purpose is not turned back
    want = aim.find ? clamp(near * 2.4, -2, 2) : steer;
  }
  aim.swing += (want - aim.swing) * (1 - Math.exp(-dt * 6)); aim.base += aim.swing * dt;
}
let mirrored = false;   // true while the double walks: it lives in a world turned left to right
const stepDust = (x, z, s, n) => dustKick(mirrored ? -x : x, z, s, n);
// the running pose follows from how `move` has just moved. The hero's double in the last chapter walks by the same rules (see twin.js)
function takeStride(rawDt, before, asked, air) {
  const ease = (r) => 1 - Math.exp(-rawDt * r);
  // the stride: driven by the ground covered, so the feet do not skate
  const sp = Math.hypot(move.vx, move.vz), ux = sp > 0.01 ? move.vx / sp : 0, uz = sp > 0.01 ? move.vz / sp : 0, cy = Math.cos(aim.yaw), sy = Math.sin(aim.yaw), across = move.vx * cy - move.vz * sy, ahead = -move.vx * sy - move.vz * cy; move.dashK += ((move.dashT > 0 ? 1 : 0) - move.dashK) * ease(move.dashT > 0 ? 30 : 9);
  const L0 = vrmState.rig?.legs ? vrmState.rig.legs[0] + vrmState.rig.legs[1] : 0.75, stop = !air && !asked && move.dashT <= 0 && before > 1.2 && sp < before - 0.02; if (stop && move.brake < 0.1 && before > 5 && !cineOn()) { stepDust(move.x + ux * 0.35, move.z + uz * 0.35 + 0.05, 0.5, 5); if (actx) noise(0.16, 'bandpass', 900, 300, 0.06, 0.9); }
  const go = !air && (sp > 0.6 || stop); if (go && !move.go) gaitStart(across, L0); move.go = go; move.brake += ((stop ? 1 : 0) - move.brake) * ease(stop ? 26 : sp > 2 ? 16 : 6); move.run += ((go ? 1 : 0) - move.run) * ease(go ? 14 : 7);
  move.ax += ((move.vx - move.px) / Math.max(rawDt, 1e-3) - move.ax) * ease(9); move.az += ((move.vz - move.pz) / Math.max(rawDt, 1e-3) - move.az) * ease(9); move.px = move.vx; move.pz = move.vz; move.aR = move.ax * cy - move.az * sy; move.aF = -move.ax * sy - move.az * cy;   // how hard the hero speeds up, to the right and forward: the body leans into it
  if (sp > 0.6) { const to = Math.atan2(across, ahead); let d = to - move.way; if (Math.abs(d) > Math.PI + 0.35) d -= Math.sign(d) * Math.PI * 2; move.way = turnBy(move.run < 0.15 ? to : move.way + d * ease(15)); if (Math.abs(Math.sin(move.way)) > 0.25) move.side = Math.sign(move.way); }   // turning round, the body swings through the front
  const was = move.ph; move.ph += (1 - move.brake) * (1 - move.dashK) * sp * rawDt / gaitLen(gaitV()) * Math.PI * 2;
  if (!air && move.run > 0.5 && move.brake < 0.3 && move.dashK < 0.3 && !cineOn() && Math.floor(was / Math.PI) !== Math.floor(move.ph / Math.PI)) { const F = feet[Math.floor(move.ph / Math.PI) % 2 ? 'right' : 'left'].p; stepDust(F.x - ux * 0.25, F.z - uz * 0.25, 0.13, 3); if (actx) noise(0.07, 'lowpass', 520, 160, 0.05, 0.8); }
  move.tilt += (clamp(across * 0.012 + move.dashDir * move.dashK * 0.1, -0.2, 0.2) - move.tilt) * ease(9);   // leans into the motion
  return { cy, sy, sp };
}
function updateMovement(rawDt) {
  const x0 = move.x, z0 = move.z, before = Math.hypot(move.vx, move.vz), ease = (r) => 1 - Math.exp(-rawDt * r);
  move.cd = Math.max(0, move.cd - rawDt); move.iframe = Math.max(0, move.iframe - rawDt);
  const free = inGame() && !player.dead, on = (k) => (free && move[k] ? 1 : 0), seen = free && face.neutral !== null && (walkFree ? performance.now() - face.at < 450 : face.present);
  let r = on('keyR') - on('keyL'), f = walkFree ? on('keyF') - on('keyB') : 0; const key = !!(r || f);
  if (walkFree && cineOn()) r = f = 0;   // during an ultimate's shots the hero stays where they are
  else if (!key && seen) { if (walkFree) { r = face.r; f = face.f; } else { const lean = face.sx - face.neutral; move.target = clamp(Math.sign(lean) * Math.max(Math.abs(lean) - 0.028, 0) * 45, -MOVE_RANGE, MOVE_RANGE); move.lean = true; } }
  const coast = () => { move.target = move.was = move.x + move.vx * Math.abs(move.vx) / (2 * BRAKE); }, asked = !!(r || f);
  if (move.dashT > 0) { move.dashT -= rawDt; const k = clamp(move.dashT / DASH_TIME, 0, 1), v = 7 + 17 * k; move.vx = move.dashX * v; move.vz = move.dashZ * v; move.x += move.vx * rawDt; move.z += move.vz * rawDt; move.going = true; if (!move.lean) coast(); }   // bursts away, then runs on
  else if (walkFree || key) {
    if (asked) { const yaw = walkFree ? aim.yaw : 0, cs = Math.cos(yaw), sn = Math.sin(yaw), l = Math.hypot(r, f), v = RUN_SPEED * (foe.kneel > 0 ? 0.42 : 1) * (1 + 0.28 * Math.min(0, f / l) + 0.2 * fly.k) / l, k = ease(11 - 6.5 * fly.k); move.vx += ((cs * r - sn * f) * v - move.vx) * k; move.vz += ((-sn * r - cs * f) * v - move.vz) * k; }   // forward is where the camera looks; backwards is a little slower
    else { const k = before > 0 ? Math.max(0, before - BRAKE * (1 - 0.72 * fly.k) * rawDt) / before : 0; move.vx *= k; move.vz *= k; }
    move.x += move.vx * rawDt; move.z += move.vz * rawDt; coast(); move.tv = 0; move.going = true; move.lean = false;
  }
  else runTo(move.target, rawDt);
  if (!walkFree) { if (Math.abs(move.x) > MOVE_RANGE) { move.x = clamp(move.x, -MOVE_RANGE, MOVE_RANGE); move.vx = 0; } }
  else if (stepAround(rawDt) && asked) { move.edgeT += rawDt; if (move.edgeT > 1.1) { move.edgeT = -5; flashMsg = '去到場地邊，望返另一邊再行'; flashMsgUntil = performance.now() + 1800; } } else move.edgeT = Math.min(0, move.edgeT + rawDt);
  walkThrough(x0, z0); updateFlight(rawDt, free); const air = fly.h > 0.25; PLAYER_POS.set(move.x, groundH(move.x, move.z) + fly.h + Math.sin(performance.now() * 0.0021) * 0.07 * fly.k, move.z); charRoot.position.copy(PLAYER_POS);
  if (playerBody) playerBody.setNextKinematicTranslation({ x: PLAYER_POS.x, y: PLAYER_POS.y + 1.1, z: PLAYER_POS.z });
  const { cy, sp, sy } = takeStride(rawDt, before, asked, air); charModel.rotation.z = -move.tilt;
  const trail = Math.min(0.055, 0.75 / Math.max(sp, 0.01)); move.lx += (move.vx * trail - move.lx) * ease(4.5); move.lz += (move.vz * trail - move.lz) * ease(4.5); move.lag = move.lx * cy - move.lz * sy;   // the camera trails a little behind
  skillCd.dodge = move.cd;
}
