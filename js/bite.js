/* ======================= 🐕 The bite: teeth, weight and a creature that fights back ======================= */
// A bite is told in five beats: the jaws shut and everything stops; it takes a better grip; it digs in and hauls backwards; it thrashes, unevenly, with the
// creature swinging a moment behind the head; it tears loose. Small prey is pinned, picked up and shaken; what flies is dragged down first; the boss it can only hang on to.
const BITE = { long: { beats: [[0.27, -0.6], [0.41, 1], [0.54, -1.1], [0.69, 0.95], [0.85, -0.75]], end: 0.99 }, quick: { beats: [[0.14, -0.7], [0.26, 1], [0.39, -0.8]], end: 0.5 } };
Object.assign(HOUND_POSE, {
  brace: { ...HP0, pitch: 0.12, y: -0.24, hips: 0.12, chest: -0.12, neck: -0.05, head: 0.02, jaw: 0.4, fL: [0.98, -0.3, -0.25], fR: [0.72, -0.35, 0.0], hL: [0.72, -0.95, 0.55], hR: [0.4, -0.8, 0.5], tail: 0.42, ear: -1.0 },   // hind legs under it, front legs stiff: all its weight goes backwards
  pin: { ...HP0, pitch: -0.22, y: -0.2, hips: 0.06, chest: -0.2, neck: -0.85, head: -0.1, jaw: 0.4, fL: [0.85, -0.55, 0.05], fR: [0.6, -0.7, 0.2], hL: [-0.2, -0.35, 0.35], hR: [0.25, -0.6, 0.4], tail: 0.45, ear: -1.0 },
});
function thrash(t, B) { let a = 0, v = 0; for (const [at, to] of B.beats) { if (t < at) break; v = a + (to - a) * easeBack(clamp((t - at) / 0.1, 0, 1)); a = to; } return v; }   // a whip to one side, a hard stop, and back

/* ---- what comes out: ink, thrown the way the head is going ---- */
const _bi = new THREE.Vector3(), INK_DROP = { lit: C(0x5c2038), sh: C(0x0e0612), hot: hdr(0xff2440, 1.5), liq: 1 };
function biteInk(p, d, n, v, s = 1, wide = 0.5) { let s1; _bi.subVectors(camera.position, p).normalize();   // not into the lens
 
  n = Math.round(n * 1.5); for (let i = 0; i < n; i++) { tmpV.randomDirection().multiplyScalar(wide).add(d).normalize(); const u = tmpV.dot(_bi); if (u > 0.4) tmpV.addScaledVector(_bi, -1.3 * u); const w = v * rand(0.3, 1.15), z = Math.random(); s1 = s * (0.018 + 0.05 * z * z * z); puff(p.x, p.y, p.z, tmpV.x * w, tmpV.y * w + rand(0.5, 2.2), tmpV.z * w, { life: rand(0.5, 1.0), s0: s1 * 1.3, s1, drag: 0.7, rise: -15, kind: INK_DROP, heat: 0.55, cool: 0.14, tear: 0.7, str: 0.05, sink: 0.1 }); }
}
function inkPool(x, z, R, life = 6) {
  const mat = new THREE.ShaderMaterial({ ...PREMUL, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, vertexShader: flatVS, uniforms: { tN: { value: noiseTex }, uK: { value: 0 }, uS: { value: Math.random() } },
    fragmentShader: `uniform sampler2D tN; uniform float uK, uS; varying vec2 vUv; void main(){ vec2 p = vUv * 2.0 - 1.0; float a = atan(p.y, p.x), r = length(p), n = texture2D(tN, p * 0.16 + uS).r, m = texture2D(tN, p * 0.6 + uS * 3.0).g, grow = smoothstep(0.0, 0.06, uK), e = r / max(grow, 0.01) + (n - 0.5) * 1.5 + (m - 0.5) * 0.45, in1 = smoothstep(0.62, 0.58, e), rim = smoothstep(0.50, 0.56, e) * in1, f = 1.0 - smoothstep(0.6, 1.0, uK), al = in1 * f * 0.9;
      vec3 c = mix(vec3(0.022, 0.008, 0.026), vec3(0.42, 0.015, 0.06) + vec3(1.0, 0.08, 0.14) * exp(-uK * 12.0), rim * 0.8); gl_FragColor = vec4(c * al, al); }` });
  const m = new THREE.Mesh(quadGeo, mat); m.rotation.set(-Math.PI / 2, 0, rand(0, 6.28)); m.position.set(x, groundH(x, z) + 0.05, z); m.scale.setScalar(R); m.renderOrder = 1; scene.add(m); decals.push({ m, t: 0, life }); if (decals.length > 16) { const d = decals.shift(); scene.remove(d.m); d.m.material.dispose(); }
}

/* ---- sound: bone, cloth, breath ---- */
const sfxCrunch = (g = 1) => { for (let i = 0; i < 6; i++) noise(rand(0.018, 0.04), 'bandpass', rand(1100, 3000), rand(500, 900), 0.5 * g * rand(0.5, 1), 2.2, i * 0.017 + rand(0, 0.012)); noise(0.16, 'lowpass', 700, 80, 0.55 * g, 1); tone('sine', 104, 36, 0.26, 0.5 * g); };
const sfxRip = (g = 1) => { noise(0.2, 'bandpass', 1700, 420, 0.32 * g, 0.9); noise(0.1, 'highpass', 4200, 2400, 0.14 * g, 1, 0.03); tone('sine', 86, 48, 0.14, 0.26 * g); };
const sfxSnarl = (d, g = 0.15) => { sfxVoice([72, 88, 76, 104, 66], d, g, 470, 31); sfxVoice([144, 170, 150, 196, 128], d, g * 0.35, 1150, 47); };
const sfxCry = (h) => (h.def?.boss ? sfxVoice([84, 132, 70], 0.7, 0.16, 420, 22) : h.def?.height < 2 ? sfxVoice([540, 860, 610, 380], 0.34, 0.08, 1500, 52) : sfxVoice([150, 236, 190, 104], 0.5, 0.13, 760, 36));

/* ---- the creature in the jaws ---- */
// arms beat at the hound, legs kick, wings flap, a long body coils: added on top of whatever pose the creature is in
function struggle(m, k, t) {
  const B = m.bones, add = (n, x, y, z) => { const b = B[n]; if (b) { b.rotation.x += x * k; b.rotation.y += y * k; b.rotation.z += z * k; } };
  for (const [q, s] of [['L', 1], ['R', -1]]) { const a = Math.sin(t * 19 + s * 1.3 + m.seed), b = Math.sin(t * 14.5 - s + m.seed); add('aU' + q, -0.55 - 0.75 * a, 0, (0.75 + 0.35 * b) * s); add('aL' + q, -0.55 + 0.5 * b, 0, 0); add('aH' + q, 0.5 * a, 0, 0); add('lU' + q, 0.45 * b, 0, 0.18 * s); add('lL' + q, 0.4 + 0.4 * a, 0, 0); add('wU' + q, 0, 0.3 * b * s, (0.3 + 0.95 * a) * s); add('wL' + q, 0, 0, 0.7 * b * s); }
  add('head', -0.45 + 0.25 * Math.sin(t * 17), 0.25 * Math.sin(t * 11 + m.seed), 0.35 * Math.sin(t * 13.7)); add('jaw', 0.55, 0, 0); for (let i = 0; i < 7; i++) add('s' + i, 0.2 * Math.sin(t * 15 - i), 0.42 * Math.sin(t * 18 - i * 0.9), 0);
}
const _bq = new THREE.Quaternion(), _bq2 = new THREE.Quaternion(), _ba = new THREE.Vector3(), _bb = new THREE.Vector3(), _bc = new THREE.Vector3(), _bm = new THREE.Matrix4();
function seize(h, grip, f, small) {   // from here on the hound decides where it is, until it is thrown
  const boss = !!h.def?.boss, G = { h, small, f: f.clone(), r: new THREE.Vector3(-f.z, 0, f.x), off: new THREE.Vector3(), lean: 0, leanV: 0, sway: 0, swayV: 0, toLean: 0, toSway: 0, k: 1, give: boss ? 0.16 : 1, spin: 0, spinV: 0, free: false, t: 0 };
  h.center(_ba); G.off.subVectors(grip, _ba); if (!h.bones) return G; const old = h.grab; h.grab = (dt) => holdPose(h, G, dt); if (old) G.sway = 0;
  h.group.updateMatrixWorld(true); _bm.copy(h.model.matrixWorld).invert(); const U = h.mats.U; _bb.copy(grip).applyMatrix4(_bm); U.uBite.value.set(_bb.x, _bb.y, _bb.z, clamp(h.def.height * 0.13, 0.15, 0.42)); U.uBiteD.value.copy(f).transformDirection(_bm); U.uBiteT.value = U.uTime.value;   // the marks of the teeth stay
  return G;
}
function holdPose(h, G, dt) {
  G.t += dt; const K = G.small ? 520 : 270, D = G.small ? 17 : 12, n = Math.max(1, Math.ceil(dt / 0.012)), e = dt / n; for (let i = 0; i < n; i++) { G.leanV += ((G.toLean - G.lean) * K - G.leanV * D) * e; G.lean += G.leanV * e; G.swayV += ((G.toSway - G.sway) * K - G.swayV * D) * e; G.sway += G.swayV * e; }   // it is dead weight on a spring: late, and too far
  const p = h.body.translation(); if (G.free) { G.spin += G.spinV * dt; if (G.landed) { G.k *= Math.exp(-dt * 7); } else if (G.t > 0.25 && p.y - h.def.height * 0.5 < groundH(p.x, p.z) + 0.25 && !h.def.fly) { G.landed = true; const s = Math.min(h.def.height, 3) * 0.4; dustKick(p.x, p.z, s, 6); addShake(0.2, h.center(tmpC)); if (actx) { noise(0.16, 'lowpass', 420, 70, 0.4, 1); tone('sine', 82, 40, 0.18, 0.3); } G.spin = Math.atan2(Math.sin(G.spin), Math.cos(G.spin)); G.spinV = 0; if (h.alive) h.stun = Math.max(h.stun, 0.7); } if (G.t > 1.6 || G.k < 0.03 || !h.alive) { h.grab = null; if (h.alive) h.group.quaternion.identity(); return; } }
  _bq.setFromAxisAngle(G.r, -(G.lean + G.spin) * G.k * G.give).multiply(_bq2.setFromAxisAngle(G.f, G.sway * G.k * G.give)); const g = h.group; _bc.set(p.x, p.y, p.z);
  if (G.small || h.def.fly || G.free) g.position.copy(_bc); else { const y = h.def.height * 0.5; g.position.set(0, y, 0).applyQuaternion(_bq).add(_bc); g.position.y -= y; }   // what stands tips over its feet
  if (h.alive || !G.free) g.quaternion.copy(_bq); if (h.alive || G.small) struggle(h, (h.alive ? 0.9 : 0.4) * G.k * (h.def.boss ? 0.35 : 1), G.t);
}
const gripAt = (G, out) => { const h = G.h; if (!h.bones || G.small) return h.center(out).add(G.off); return out.copy(G.off).applyQuaternion(h.group.quaternion).add(h.group.position); };   // where the teeth are now

/* ---- the hound, step by step ---- */
const biteCentre = (h, small, o) => { h.center(o); if (h.def && !small && !h.def.boss && !h.def.fly) o.y += h.def.height * 0.24; return o; };   // the shoulder, if it can be reached
function biteStart() {
  const H = hound, h = H.prey, first = H.bites === 0, f = houndFwd().clone(), pal = HOUND_PAL(); H.bites++; H.done.add(h); H.small = !!h.def && !h.def.boss && h.def.height < 2 && !h.def.fly; const c = biteCentre(h, H.small, new THREE.Vector3()), big = 1 + Math.min(h.radius, 2.2) * 0.5; H.hitAt = c.clone(); H.hold = c.clone(); H.plan = first ? BITE.long : BITE.quick; houndGo('bite'); H.beat = -1; H.nk = 0; H.breath = 0; H.sw = 0; H.dir = f; maw.shut();
  sfxCrunch(1.1); sfxSnarl(H.plan.end + 0.1); sfxCry(h); if (h.def) h.mauled = true; damageTarget(h, ELEMS[H.el], 28, f.clone().setY(0.15), 0, c); if (h.stun !== undefined && !h.def?.boss) h.stun = Math.max(h.stun, H.plan.end + 0.4); if (h.flash) h.flash = 0.12;
  H.grab = seize(h, c.clone().addScaledVector(f, H.small ? 0 : -h.radius * 0.42), f, H.small); H.grab.leanV = H.small ? 0 : 4.2;   // the weight of the leap goes into it first
  const r = H.grab.r; for (const s of [-1, 1]) biteInk(c, _bb.copy(r).multiplyScalar(s).addScaledVector(f, 0.5).setY(0.35), first ? 16 : 9, 7.5, big, 0.55); biteInk(c, f, 8, 9, big, 0.4); inkPool(c.x + f.x * 0.5, c.z + f.z * 0.5, 0.9 * big, 5);
  starFlash(c, 1.7 * big, pal, 0.09); for (const s of [-1, 1]) needles.add(tmpV.copy(c).setY(c.y + 0.1 * s), 1.5708 + rand(-0.15, 0.15) + s * 0.3, 1.1 * big, 0.07 * big, 0.14, pal, 0); impactFrame(c, 0.07, pal.hot); hitStop = Math.max(hitStop, first ? 0.16 : 0.08); punch(f, -0.22, 0.35); addShake(first ? 0.6 : 0.35, c); dustKick(H.p.x, H.p.z, 0.7, 5);
  if (first && viewMode === 'third' && cine.play) {
    const s = -H.side, R = 3.5 + Math.min(h.radius, 2.4) * 1.25, base = c.clone().addScaledVector(f, -0.7), sp = (a, b, y) => { const v = base.clone().addScaledVector(f, a * R).addScaledVector(r, b * R); v.y = groundH(v.x, v.z) + y; return v; };
    const cand = [[-0.22, s, 0.95], [-0.22, -s, 0.95], [0.12, 1.05 * s, 0.8], [0.12, -1.05 * s, 0.8], [-0.5, 0.9 * s, 1.1], [-0.5, -0.9 * s, 1.1], [0, s, 2.7], [0, -s, 2.7]].map((q) => sp(...q)), block = (v) => hittables.reduce((n, o) => { if (!o.alive || o === h) return n; const q = o.center(tmpC), lx = c.x - v.x, lz = c.z - v.z, t = clamp(((q.x - v.x) * lx + (q.z - v.z) * lz) / (lx * lx + lz * lz), 0, 0.85); return n + (Math.hypot(v.x + lx * t - q.x, v.z + lz * t - q.z) < o.radius + 0.7 ? 1 : 0); }, 0), few = Math.min(...cand.map(block));
    H.shot = pickSpot(cand.filter((v) => block(v) === few), c, 0.2); H.shotD = c.clone().sub(H.shot).setY(0).normalize(); H.look = base.clone(); H.look.y = Math.max(groundH(c.x, c.z) + 1.15, c.y); cutTo('bite'); }
}
function biteShot(k, o) {   // held in the hand, close and low; it flinches with every shake of the head
  const H = hound, s = H.st === 'bite' ? H.sw : 0, t = simT; if (H.st === 'bite') { _bb.copy(H.hold).lerp(H.p, 0.34); _bb.y = Math.max(groundH(H.hold.x, H.hold.z) + 1.05, H.hold.y * 0.7 + H.p.y * 0.3 + 0.35); H.look.lerp(_bb, 0.09); } else if (H.grab?.free && H.t < 0.42 && !H.grab.h.gone) H.look.lerp(H.grab.h.center(_bb), 0.16);   // the eye goes with whatever is thrown
  o.pos.copy(H.shot).addScaledVector(H.shotD, 0.9 * easeOut(k)); o.pos.x += Math.sin(t * 7.1) * 0.03; o.pos.y += Math.sin(t * 9.3) * 0.025 + Math.abs(s) * 0.05; o.look.copy(H.look); o.look.y += Math.sin(t * 8.2) * 0.02; o.fov = 47 - 5 * easeOut(k); o.roll = -s * 0.045 + H.side * 0.03; o.dof = 0.35; o.focus = o.pos.distanceTo(H.look);
}
function biteStep(dt) {
  const H = hound, h = H.prey, G = H.grab, B = H.plan, t = H.t, R = H.rig, f = H.dir, r = G.r, first = B === BITE.long, start = B.beats[0][0], s = thrash(t, B), dead = !h.alive, body = h.body && !h.gone ? h.body : null, boss = !!h.def?.boss; H.sw = s;
  const haul = clamp((t - 0.09) / (start - 0.09), 0, 1), re = first && t > 0.15 && t < 0.21 ? 1 : 0, q = H.small ? (t < start * 0.75 ? HOUND_POSE.pin : HOUND_POSE.brace) : t < 0.09 ? HOUND_POSE.bite : HOUND_POSE.brace, wob = Math.sin(t * 41) * 0.05 * haul;
  if (first && !H.re && t > 0.205) { H.re = 1; sfxCrunch(0.7); biteInk(gripAt(G, _ba), _bb.copy(f).multiplyScalar(-0.5).setY(0.5), 7, 5, 1, 0.8); addShake(0.2, H.hold); } if (t < 0.1) H.re = 0;   // it lets go for an instant to get more between its teeth
  setHoundPose({ ...q, neck: q.neck + H.nk + Math.abs(s) * 0.12, jaw: re ? 0.85 : 0.36 + 0.05 * Math.sin(t * 60), hips: q.hips + wob, fL: [q.fL[0] - s * 0.22, q.fL[1], q.fL[2]], fR: [q.fR[0] + s * 0.22, q.fR[1], q.fR[2]], hL: [q.hL[0] + s * 0.25, q.hL[1], q.hL[2]], hR: [q.hR[0] - s * 0.25, q.hR[1], q.hR[2]] }, dt, t < 0.09 ? 40 : 30, { twist: s * 0.78, yaw: s * 0.5, roll: -s * 0.09 });
  G.toSway = s * (H.small ? 1.5 : 0.42); G.toLean = H.small ? 0 : t < 0.09 ? 0.2 : -0.17 * haul - 0.08 * Math.abs(s);
  if (body && !boss && (!dead || H.small || h.deadT < 1.5)) {
    if (dead) h.deadT = Math.min(h.deadT, 0.12);   // it keeps its shape for as long as it is held
    if (H.small) { placeHound(); const m = R.mouth.getWorldPosition(_ba), low = h.def.height * (t < start * 0.75 ? 0.3 : 0.42); m.y = Math.max(m.y - 0.16, groundH(m.x, m.z) + low); const o = body.translation(), e = Math.min(1, dt * 30); body.setTranslation({ x: o.x + (m.x - o.x) * e, y: o.y + (m.y - o.y) * e, z: o.z + (m.z - o.z) * e }, true); body.setLinvel({ x: 0, y: 0, z: 0 }, true); body.setAngvel({ x: 0, y: 0, z: 0 }, true); }
    else { const p = body.translation(), v = body.linvel(), y = groundH(p.x, p.z) + h.def.height * 0.5 + 0.1, back = -2.1 * haul * (0.55 + 0.45 * Math.sin(t * 13)), side = s * 1.9; body.setLinvel({ x: f.x * back + r.x * side, y: h.def.fly ? clamp((y - p.y) * 9, -11, 4) : Math.min(v.y, 0.5), z: f.z * back + r.z * side }, true); if (h.def.fly && !H.down && p.y < y + 0.35) { H.down = 1; dustKick(p.x, p.z, 0.9, 7); addShake(0.4, H.hold); if (actx) { noise(0.2, 'lowpass', 380, 60, 0.5, 1); tone('sine', 78, 36, 0.22, 0.4); } } }
  }
  if (t < 0.05) H.down = h.def?.fly ? 0 : 1; const c = dead && !body ? H.hold : gripAt(G, H.hold), yaw0 = Math.atan2(f.x, f.z); H.yaw = yaw0 - s * 0.2; placeHound(); R.mouth.getWorldPosition(_hv);
  if (H.small) H.p.y += (groundH(H.p.x, H.p.z) - H.p.y) * Math.min(1, dt * 18); else { H.nk = clamp(H.nk + clamp(c.y - _hv.y, -0.5, 0.5) * dt * 16, -1.0, 0.45); _hv.sub(H.p); H.p.lerp(_hw.copy(c).sub(_hv), Math.min(1, dt * 26)); const g = groundH(H.p.x, H.p.z); H.p.y = Math.max(g, H.down && !boss ? H.p.y + (g - H.p.y) * Math.min(1, dt * 20) : H.p.y); }
  let n = -1; B.beats.forEach((b, i) => { if (t >= b[0]) n = i; }); if (n > H.beat) { H.beat = n; const d = _bb.copy(r).multiplyScalar(Math.sign(B.beats[n][1])).setY(0.45).normalize(), m = R.mouth.getWorldPosition(new THREE.Vector3()), S = 0.8 + Math.min(h.radius, 2) * 0.35;
    if (!dead && n < 4) { damageTarget(h, ELEMS[H.el], 6, AXIS_Y, 0, m, true); if (h.flash) h.flash = 0.03; } sfxRip(0.75 + 0.1 * n); if (n % 2) sfxVoice([130, 92], 0.14, 0.13, 640, 44); addShake(0.2 + 0.05 * n, m); punch(d, 0.1, 0); biteInk(m, d, first ? 13 : 7, 8.5 + n, S, 0.38); for (let i = 0; i < 7; i++) { tmpV.randomDirection(); worldFX.spawn(m.x, m.y, m.z, d.x * 5 + tmpV.x * 3, tmpV.y * 3 + 3, d.z * 5 + tmpV.z * 3, rand(0.25, 0.5), 0.09, HOUND_PAL().core, HOUND_PAL().hot, -9, 1); }
    dustKick(H.p.x - f.x * 0.8, H.p.z - f.z * 0.8, 0.5, 3); if (first && (n === 1 || n === 3)) inkPool(m.x + d.x * rand(0.8, 1.5), m.z + d.z * rand(0.8, 1.5), rand(0.35, 0.6) * S, 5); }
  if ((H.breath -= dt) < 0) { H.breath = 0.07; const m = R.mouth.getWorldPosition(_ba); puff(m.x, m.y + 0.05, m.z, rand(-1, 1) - f.x * 1.6, rand(0.4, 1.4), rand(-1, 1) - f.z * 1.6, { life: rand(0.35, 0.6), s0: 0.04, s1: rand(0.12, 0.24), drag: 4, rise: 0.8, kind: SMOKE.foam, thin: 0.6, tear: 0.2, floor: false }); }   // steam between its teeth
  if (t >= B.end) biteTear(s);
}
function biteTear(s) {   // the head comes round once more and does not stop
  const H = hound, h = H.prey, G = H.grab, f = H.dir, k = s > 0 ? -1 : 1, d = G.r.clone().multiplyScalar(k * 0.75).addScaledVector(f, 0.65).setY(0.72).normalize(), boss = !!h.def?.boss, was = h.alive, c = gripAt(G, new THREE.Vector3()), S = 1 + Math.min(h.radius, 2) * 0.45; H.yaw = Math.atan2(f.x, f.z);
  sfxRip(1.3); sfxCrunch(0.8); sfxBark(); if (was) { damageTarget(h, ELEMS[H.el], 34, d, boss ? 4 : 11, c); if (h.flash) h.flash = 0.12; } damageArea(ELEMS[H.el], c, 3, 10, 5, new Set([h])); damageStructures(c, 1.6, 1.1);
  biteInk(c, d, 26, 13, S, 0.3); biteInk(c, _bb.copy(d).multiplyScalar(-1).setY(0.5), 8, 6, S, 0.6); for (let i = 0; i < 5; i++) { tmpV.randomDirection().multiplyScalar(0.35).add(d); puff(c.x, c.y, c.z, tmpV.x * rand(5, 12), tmpV.y * rand(5, 12), tmpV.z * rand(5, 12), { life: rand(0.4, 0.7), s0: 0.07, s1: rand(0.08, 0.2) * S, drag: 4, kind: INK_SMOKE, heat: 0.7, tear: 0.1, str: 0.04 }); } spawnRing(c, d.clone(), 2.6 * S, 0.28, ELEMS[H.el].color); inkPool(c.x + d.x * 2, c.z + d.z * 2, 0.8 * S, 6);
  starFlash(c, 1.1 * S, HOUND_PAL(), 0.08); punch(d, 0.32, 0.4); hitStop = Math.max(hitStop, 0.07); addShake(0.5, c); G.free = true; G.t = 0; G.toLean = G.toSway = 0; G.spinV = boss || !h.alive ? 0 : -k * 7.4 * (h.def?.fly ? 0.5 : 1); if (h.body && !h.gone && !was) { h.body.setLinvel({ x: d.x * 11, y: 7.5, z: d.z * 11 }, true); h.body.setAngvel({ x: rand(-9, 9), y: rand(-4, 4), z: rand(-9, 9) }, true); }
  if (h.def?.fly && h.alive) { const v = h.body.linvel(); h.body.setLinvel({ x: v.x, y: Math.min(v.y, 4.5), z: v.z }, true); } if (h.def) h.mauled = false; if (!h.alive && h.def) for (let i = 0; i < 5; i++) { tmpV.randomDirection(); puff(c.x, c.y, c.z, d.x * 6 + tmpV.x * 3, d.y * 6 + tmpV.y * 2, d.z * 6 + tmpV.z * 3, { life: rand(0.6, 1.1), s0: 0.08, s1: rand(0.1, 0.24) * Math.min(h.def.height, 3) * 0.6, drag: 3, rise: 0.6, kind: INK_SMOKE, tear: 0.15 }); }
  H.sw = 0; houndGo('flip'); const e = houndFwd(); onGround(H.to.copy(H.p).addScaledVector(e, -3.2).addScaledVector(tmpV2.set(-e.z, 0, e.x), -1.2 * H.side));
}
function biteDrop() { const h = hound.grab?.h; if (h) { h.mauled = false; if (h.grab) { h.grab = null; if (h.alive) h.group?.quaternion.identity(); } } hound.grab = null; }
