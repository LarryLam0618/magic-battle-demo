/* ======================= 🌌 Arcana: homing volleys, ultimates and their cinematics ======================= */
const elIdx = (el) => Math.max(0, ELEMS.indexOf(el));
const flatDir = (a, b) => new THREE.Vector3(b.x - a.x, 0, b.z - a.z).normalize();
const onGround = (v) => { v.y = groundH(v.x, v.z); return v; };

/* ---- 中級 volley: circles open around the caster and each one looses a homing bolt ---- */
const missiles = [];
function launchMissile(i, from, target, to, outward, size, dmg) {
  const vis = elemVisual(i, 0, 5), rib = new Ribbon(34, PAL[ELEM_IDS[i]].body, 'core', 0, 0.7);
  vis.group.position.copy(from); vis.group.scale.setScalar(size); scene.add(vis.group);
  const p3 = target ? target.center(new THREE.Vector3()) : to.clone(), d = from.distanceTo(p3);
  missiles.push({ i, vis, rib, target, to: p3, p0: from.clone(), c1: from.clone().addScaledVector(outward, 2.5 + d * 0.22), off: new THREE.Vector3(rand(-3, 3), rand(1.5, 4.5), rand(-1, 1)), t: 0, T: clamp(d / 34, 0.32, 0.9), size, dmg, hist: [], pos: from.clone(), dir: outward.clone(), dead: 0 });
}
function volley(i, aimPt) {
  const prey = besideAim(aimPt, 11); if (prey) aimPt = prey.center(new THREE.Vector3());
  const near = hittables.filter((h) => h.alive).map((h) => ({ h, d: h.center(tmpC).distanceTo(aimPt) })).filter((o) => o.d < 11).sort((a, b) => a.d - b.d).map((o) => o.h);
  const third = viewMode === 'third', q = charRoot.quaternion, spots = [[-0.95, 2.35], [1.5, 2.4], [-1.75, 1.6], [2.35, 1.65]];
  spots.forEach(([x, y], n) => {
    const p = new THREE.Vector3(x, y, third ? -1.1 : -2.2).applyQuaternion(q).add(charRoot.position), dir = aimPt.clone().sub(p).normalize();
    for (let k = 0; k < 5; k++) { const a = rand(0, 6.28); worldFX.spawn(p.x + Math.cos(a) * 0.7, p.y + Math.sin(a) * 0.7, p.z, -Math.cos(a) * 4, -Math.sin(a) * 4, 0, 0.18, 0.08, PAL.water.core, PAL.water.hot); }
    const out = new THREE.Vector3(Math.sign(x) * 0.8, 0.45, -0.5).applyQuaternion(q).normalize();
    delayed(0.16 + n * 0.06, () => { launchMissile(i, p, near[n % Math.max(1, near.length)] || null, aimPt.clone().add(new THREE.Vector3(rand(-1.4, 1.4), 0, rand(-1.4, 1.4))), out, 0.26, 7); starFlash(p, 0.7, PAL[ELEM_IDS[i]], 0.12); sfxLaunch(0.15); });
  });
}

/* ---- 中級 fire: explosions that march away from the caster, each one bigger, until they reach the target ---- */
const acts = [];   // short spell scripts: return false when done
function chainBlast(aimPt) {
  const O = PLAYER_POS.clone(), prey = besideAim(aimPt, 6), a = prey ? prey.center(new THREE.Vector3()) : aimPt.clone(), n = clamp(Math.round((Math.min(Math.hypot(a.x - O.x, a.z - O.z), 46) - 5) / 3.6), 2, 7), f = new THREE.Vector3(), r = new THREE.Vector3();
  for (let i = 0; i <= n; i++) delayed(0.02 + i * 0.085, () => {
    if (prey?.alive) prey.center(a); f.copy(flatDir(O, a)); r.set(-f.z, 0, f.x); const D = Math.hypot(a.x - O.x, a.z - O.z), far = Math.min(D, 46);   // the row bends after a target that walks
    const k = i / n, last = i === n, d = 5 + (far - 5) * k, p = O.clone().addScaledVector(f, d).addScaledVector(r, last ? 0 : (i % 2 ? 1 : -1) * (0.6 + k * 1.4)), R = last ? 4.2 : 1.4 + k * 1.5; p.y = groundH(p.x, p.z) + 0.5; if (last && D < 47) p.y = Math.max(p.y, a.y);
    blast(p, R, 'fire', { ring: last ? 2.1 : 1.6 }); damageArea(ELEMS[1], p, last ? 3.7 : 1.7 + k * 1.1, last ? 40 : 13, last ? 10 : 4); damageStructures(p, R, last ? 1 : 0.6); addShake(last ? 0.7 : 0.25, p); heard(p, () => sfxBoom(last ? 1.1 : 0.3));
    if (last) { spawnDebris(p, 8, 1.1); hitStop = Math.max(hitStop, 0.07); punch(AXIS_Y, 0.25, 0.7); }
  });
}
/* ---- 中級 earth: rubble tears loose, packs itself into a spike and leaves almost too fast to see ---- */
function rockLance(start, aimPt) {
  const dir = aimPt.clone().sub(start).normalize(), hold = start.clone().addScaledVector(dir, 0.9).setY(start.y + 0.25), len = Math.min(70, hold.distanceTo(aimPt)), G = 0.3, mat = stoneMat({ heat: 0.2, strata: 3.2, seam: 0.55, lit: 0xd09c68 }), m = new THREE.Group(), side = new THREE.Vector3(-dir.z, 0, dir.x).normalize();
  m.add(stoneMesh(lanceGeo, mat)); const kids = Array.from({ length: 5 }, (_, i) => { const k = stoneMesh(lanceGeo, mat); k.scale.setScalar(rand(0.26, 0.38)); k.userData.a = i * 1.257; m.add(k); return k; });
  m.position.copy(hold); m.quaternion.copy(aimQ(dir)); m.scale.setScalar(0.01); const tm = temp(m, () => mat.dispose()), sheath = makeComet(PAL.earth, { len: 9, wob: 0.5, rough: 1.1, heat: 0.05 }); sheath.group.visible = false; sheath.group.scale.setScalar(0.62); const ts = temp(sheath.group, () => sheath.dispose());
  heave(PLAYER_POS, 1.7, 9, { size: 0.2, life: 1.1 });
  const bits = Array.from({ length: 16 }, (_, i) => { const b = stoneMesh(anyRock(), i % 2 ? rockMat : rockMat2, i % 3 === 0), a = rand(0, 6.28), r = rand(1.2, 3.2), x = PLAYER_POS.x + Math.cos(a) * r, z = PLAYER_POS.z + Math.sin(a) * r; b.scale.setScalar(rand(0.07, 0.24)); b.position.set(x, groundH(x, z), z); b.userData.p = b.position.clone(); b.userData.d = rand(0, 0.1); b.userData.tm = temp(b); dustKick(x, z, 0.35, 1); return b; });
  let t = 0, gone = 0, dust = 0, plow = 0, out = false; const hit = new Set(), was = new THREE.Vector3(), prey = preyAhead(start, dir), chase = (max) => { was.copy(dir); if (bendTo(dir, m.position, prey?.alive && !hit.has(prey) ? prey : null, max)) m.quaternion.premultiply(_seekQ.setFromUnitVectors(was, dir)); }; sfxRock(0.4);
  acts.push((dt) => {
    t += dt; kids.forEach((k) => { const a = k.userData.a + t * 9, r = out ? 0.95 : 1.5 - t * 1.8; k.position.set(Math.cos(a) * r, Math.sin(a) * r, -0.5 + Math.sin(a * 2) * 0.25); }); mat.uniforms.uHeat.value = Math.min(1, 0.25 + t * 2.6);
    chase(t < G ? 4 * dt : 2.4 * dt); if (t < G) { for (const b of bits) { const k = clamp((t - b.userData.d) / (G - 0.1), 0, 1), e = k * k; b.position.lerpVectors(b.userData.p, m.position, e); b.position.y += Math.sin(k * Math.PI) * 0.7; b.rotation.x += dt * 14; } m.scale.setScalar(0.1 + 0.9 * easeOut(t / G)); m.rotateZ(dt * 10); return true; }
    if (!out) { out = true; bits.forEach((b) => b.userData.tm.end()); recoil = 1; punch(dir, -0.34, 0.7); addShake(0.4, start); dustRing(PLAYER_POS.x, PLAYER_POS.z, 2.8, SMOKE.earth, 20); shockFront(hold, 14, 0.55); airShell(hold.clone(), 2.6, 0.25); starFlash(hold, 2.2, PAL.earth, 0.1); sheath.group.visible = true; for (let i = 0; i < 9; i++) puff(hold.x, hold.y, hold.z, dir.x * rand(1, 7) + rand(-2, 2), rand(-1, 1.5), dir.z * rand(1, 7) + rand(-2, 2), { life: rand(0.4, 0.8), s0: 0.1, s1: rand(0.2, 0.45), kind: SMOKE.earth, drag: 5, thin: 0.5 }); sfxLaunch(0.9); }
    const old = tmpA.copy(m.position), step = Math.min(len - gone, 84 * dt); gone += step; m.position.addScaledVector(dir, step); m.rotateZ(dt * 26); m.scale.set(1, 1, 1.35); sheath.group.position.copy(m.position); sheath.group.quaternion.copy(aimQ(dir)); sheath.update(dt); sheath.mat.uniforms.uLen.value = Math.min(9, gone * 0.7);
    for (dust += step; dust > 1.2; dust -= 1.2) { const p = tmpB.copy(m.position).addScaledVector(dir, -dust), g = groundH(p.x, p.z); puff(p.x, p.y, p.z, rand(-0.4, 0.4), rand(-0.2, 0.5), rand(-0.4, 0.4), { life: rand(0.35, 0.7), s0: 0.1, s1: rand(0.16, 0.3), kind: SMOKE.earth, drag: 2, tear: 0.1, thin: 0.35, floor: false }); if (p.y - g < 4) dustKick(p.x, p.z, rand(0.3, 0.6), 2); }
    for (plow += step; plow > 0.95; plow -= 0.95) { const p = tmpB.copy(m.position).addScaledVector(dir, -plow); if (p.y - groundH(p.x, p.z) < 3.2) furrow(p.clone(), dir, 0.55 + Math.min(gone, 26) * 0.022, 0.34 + Math.min(gone, 26) * 0.012, 0.02); }   // the field is ripped open under it
    for (const h of [...hittables]) { if (!h.alive || hit.has(h)) continue; const c = h.center(tmpC), k = clamp(tmpV.subVectors(c, old).dot(dir), 0, step); if (tmpV.copy(old).addScaledVector(dir, k).distanceTo(c) < 0.8 + h.radius) { hit.add(h); damageTarget(h, ELEMS[2], 40, dir, 12, c.clone()); blast(c.clone(), 1.5, 'earth', { calm: true, noCrack: true }); spawnDebris(c.clone(), 4, 1.1); hitStop = Math.max(hitStop, 0.07); } }
    if (gone < len - 0.01 && !hitsStructure(m.position, 0.4)) return true;
    const p = m.position.clone(), low = p.y - groundH(p.x, p.z) < 3; tm.end(); ts.end(); blast(p, 2.7, 'earth'); damageArea(ELEMS[2], p, 3.2, 22, 9, hit); damageStructures(p, 2, 1.3); spawnDebris(p, 14, 1.35); if (low) { heave(p, 3, 13, { size: 0.34, life: 2.4 }); burstSpires(p, 9, 2.3, 2.9); } impactFrame(p, 0.07, PAL.earth.hot); hitStop = Math.max(hitStop, 0.08); addShake(0.7, p); heard(p, () => { sfxRock(1); sfxBoom(0.6); }); return false;
  });
}
/* ---- 中級 wind: three edges of air skim the field; you see them by the dust and the grass they cut ---- */
function gale(aimPt) {
  const f = flatDir(PLAYER_POS, aimPt), D = Math.min(60, Math.hypot(aimPt.x - PLAYER_POS.x, aimPt.z - PLAYER_POS.z) + 9), pal = PAL.wind; shockFront(PLAYER_POS.clone(), 26, 0.6);
  const taken = new Set(); for (const s of [0, -1, 1]) {   // each edge looks for a creature of its own
    const dir = f.clone().applyAxisAngle(AXIS_Y, s * 0.13), b = makeBlade(pal, [0]), hit = new Set(), level = PLAYER_POS.clone().setY(aimPt.y), mine = preyAhead(level, dir, 0.4, taken) || preyAhead(level, dir, 0.4); if (mine) taken.add(mine); let prey = mine; const p = PLAYER_POS.clone().addScaledVector(dir, 1.6); let gone = 0, dust = 0, wait = Math.abs(s) * 0.07; b.group.visible = false; scene.add(b.group);
    acts.push((dt) => {
      if ((wait -= dt) > 0) return true; b.group.visible = true; if (prey && (hit.has(prey) || !bendTo(dir, p, prey, 4 * dt, true))) prey = hit.has(prey) ? preyAhead(p, dir, 0.45, hit, 20) : null; const step = 40 * dt; gone += step; p.addScaledVector(dir, step); const g = groundH(p.x, p.z); p.y = g + 0.75; b.group.position.copy(p); b.group.quaternion.copy(basisQ(dir, tmpV2.set(-dir.z * s * 0.4, 1, dir.x * s * 0.4).normalize())); b.group.scale.setScalar(1.1 + Math.min(1.5, gone * 0.06)); b.update(dt);
      const w = 0.9 + Math.min(1.7, gone * 0.05); for (dust += step; dust > 0.9; dust -= 0.9) for (const e of [-1, 1]) { const x = p.x - dir.x * dust - dir.z * e * w * rand(0.4, 1), z = p.z - dir.z * dust + dir.x * e * w * rand(0.4, 1); puff(x, groundH(x, z) + 0.1, z, dir.x * 7 - dir.z * e * 3, rand(0.6, 2.2), dir.z * 7 + dir.x * e * 3, { life: rand(0.5, 1), s0: 0.08, s1: rand(0.12, 0.34), kind: SMOKE.wind, drag: 3, tear: 0.1, thin: 0.42 }); if (Math.random() < 0.6) worldFX.spawn(x, g + 0.2, z, dir.x * 9 + rand(-2, 2), rand(2, 5), dir.z * 9 + rand(-2, 2), rand(0.5, 1), 0.07, C(0xcfe89a), C(0x5f8a4a), -6, 1); }
      for (const h of [...hittables]) { if (!h.alive || hit.has(h)) continue; const c = h.center(tmpC); if (Math.hypot(c.x - p.x, c.z - p.z) < 1.3 + w * 0.6 + h.radius && c.y - g < 4.5) { hit.add(h); damageTarget(h, ELEMS[3], 19, dir, 6, c.clone()); slashMarks(c.clone(), 1.8, pal, 2); impactWind(c.clone(), 0.5); } }
      if (gone < D) { b.mat.uniforms.uA.value = clamp((D - gone) / 5, 0, 1); return true; } scene.remove(b.group); b.dispose(); return false;
    });
  }
}
const delays = [];
const delayed = (t, fn) => delays.push({ t, fn });
function updateMissiles(dt, t) {
  for (let i = delays.length - 1; i >= 0; i--) { delays[i].t -= dt; if (delays[i].t <= 0) { const d = delays[i]; delays.splice(i, 1); turnOf(d); d.fn(); } }
  for (let i = acts.length - 1; i >= 0; i--) { turnOf(acts[i]); if (!acts[i](dt)) acts.splice(i, 1); }
  for (let i = missiles.length - 1; i >= 0; i--) {
    const m = missiles[i]; turnOf(m);
    if (m.dead) { m.dead += dt; m.rib.update(m.hist, m.dir, t, 0.22, m.size); if (m.dead > 0.26) { m.rib.dispose(); missiles.splice(i, 1); } continue; }
    if (dt <= 0) continue;
    m.t += dt; if (m.target && m.target.alive) m.target.center(m.to);
    const k = Math.min(1, m.t / m.T), e = k * k * 0.55 + k * 0.45, u = 1 - e, c2 = tmpA.copy(m.to).add(m.off), old = tmpB.copy(m.pos);
    m.pos.set(0, 0, 0).addScaledVector(m.p0, u * u * u).addScaledVector(m.c1, 3 * u * u * e).addScaledVector(c2, 3 * u * e * e).addScaledVector(m.to, e * e * e);
    const step = tmpV.subVectors(m.pos, old); if (step.lengthSq() > 1e-6) m.dir.copy(step).normalize();
    m.vis.group.position.copy(m.pos); m.vis.group.quaternion.copy(aimQ(m.dir)); m.vis.update(dt);
    m.hist.push({ p: m.pos.clone(), t }); while (m.hist.length && t - m.hist[0].t > 0.22) m.hist.shift(); m.rib.update(m.hist, m.dir, t, 0.22, m.size);
    if (k >= 1) {
      const el = ELEMS[m.i], pal = PAL[ELEM_IDS[m.i]];
      if (m.target && m.target.alive) damageTarget(m.target, el, m.dmg, m.dir, 2, m.pos.clone()); else damageArea(el, m.pos, 1.5, m.dmg, 2);
      blast(m.pos.clone(), 0.95, ELEM_IDS[m.i], { calm: true }); damageStructures(m.pos, 0.7, 0.4);
      addShake(0.12, m.pos); if (m.i === 1) sfxBoom(0.15); else if (m.i === 0) sfxSplash(0.1); else sfxRock(0.2);
      scene.remove(m.vis.group); m.vis.dispose(); m.dead = 0.001;
    }
  }
  turnOf(null);
}
function clearArcana() { for (const m of missiles) { scene.remove(m.vis.group); m.vis.dispose(); m.rib.dispose(); } missiles.length = 0; for (const u of ults) u.end?.(); ults.length = 0; delays.length = 0; acts.length = 0; cine.t = -1; cine.play = cine.shot = null; cine.back = 0; clearSmoke(); clearStone(); clearBlade(); clearHound(); }

let heroPortrait = null;
function castUlt(el, start, aimPt) { return [ultDragon, ultMeteor, ultFangs, ultStorm][elIdx(el)](aimPt, start); }

/* ---- 🔥 a burning meteor falls out of a circle in the sky ---- */
const meteorMat = stoneMat({ pal: PAL.fire, heat: 0.75, strata: 0.7, seam: 0.075, lit: 0x8a5a4c, mid: 0x4c2c34, sh: 0x26162a, edge: 0xffb070 }), meteorGeo = boulderGeo(40, 5, 19);
function ultMeteor(aimPt) {
  const c = onGround(aimPt.clone()), f = flatDir(PLAYER_POS, c), r = new THREE.Vector3(-f.z, 0, f.x), sd = cine.side, sky = c.clone().addScaledVector(f, 105).addScaledVector(r, sd * 40).add(new THREE.Vector3(0, 66, 0)), pal = PAL.fire, FALL = 1.55;
  const dir = c.clone().sub(sky).normalize(), rock = stoneMesh(meteorGeo, meteorMat), g = new THREE.Group(); g.add(rock); scene.add(g);
  const hunt = pursue(c, 1, 6.5); const light = getLight(); if (light) { light.color.set(0xff9448); light.distance = 90; } noise(1.7, 'lowpass', 90, 1500, 0.45); tone('sine', 40, 95, 1.6, 0.3); let trail = 0; const prev = sky.clone();
  const low = pickSpot([off(c, -9, 4.2 * sd, 0.4), off(c, -9, -4.2 * sd, 0.4), off(c, -11, 1.5 * sd, 0.4)], c.clone().setY(c.y + 1.5), 0.3);
  playShots([{ name: 'fall', dur: 2.2, set(k, o) { o.pos.copy(low); o.look.copy(c).setY(c.y + 2).lerp(g.position, 0.36); o.fov = 64; o.roll = sd * 0.05; o.dof = 0.35; o.focus = 9; } }, shotBehind(2.3)]);
  ults.push({ t: 0, end() { hunt.end(); scene.remove(g); freeLight(light); }, update(dt) {
    this.t += dt; const k = clamp(this.t / FALL, 0, 1), e = k * k * 0.45 + k * 0.55; hunt.step(dt, k);
    g.position.lerpVectors(sky, c, e); g.scale.setScalar(4.2); rock.rotation.x += dt * 3;
    if (dt > 0) { const L = prev.distanceTo(g.position); for (trail += L; trail > 0.85; trail -= 0.85) { const far = 0.75 + 0.5 * (1 - e), n = tmpV2.randomDirection(), w = rand(3.4, 5), q = tmpA.copy(g.position).addScaledVector(dir, -trail + rand(-1, 2.5)).addScaledVector(n, w).addScaledVector(dir, -n.dot(dir) * w), sm = Math.random() < 0.45;
      puff(q.x, q.y, q.z, dir.x * 14, dir.y * 14, dir.z * 14, { life: sm ? rand(2, 3.4) : rand(0.6, 1.2), s0: 1.5 * far, s1: (sm ? rand(2.2, 3.6) : rand(1.2, 2.2)) * far, grow: 2, drag: 1.6, rise: 0.4, heat: 1.35, cool: sm ? 0.3 : 0.55, kind: sm ? SMOKE.soot : SMOKE.fire, tear: 0.35, floor: false }); } prev.copy(g.position); }
    if (light) { light.position.copy(g.position); light.intensity = 260 + 1300 * k * k; } addShake(0.03 + 0.06 * k, c); FX.center.copy(g.position);
    if (k > 0.8 && Math.random() < 0.8) { const a = rand(0, 6.28), R = rand(4, 9); puff(c.x + Math.cos(a) * R, c.y, c.z + Math.sin(a) * R, -Math.cos(a) * 9, 0.4, -Math.sin(a) * 9, { life: 0.4, s0: 0.1, s1: 0.4, kind: SMOKE.earth, tear: 0.1 }); }   // the air is drawn in just before the hit
    if (k < 1) return true;
    this.end(); cutTo('hit');
    damageArea(ELEMS[1], c.clone().setY(c.y + 1), 10, 90, 16); damageStructures(c, 9, 2); bigHit(c, 9.5, 'fire', f); return false;
  } });
}
// everything a finishing blow shares: white-out, one held drawing, slow motion, then the blast and its sound rolling in
function bigHit(c, R, name, f) {
  blast(c.clone().setY(c.y + 1), R, name); spawnDebris(c.clone().setY(c.y + 0.5), 16, 2.1); punch(f, -0.3, 0.5); impactFrame(c, 0.1, PAL[name].hot); hitStop = Math.max(hitStop, 0.13); slowmo.t = Math.max(slowmo.t, 0.45); shake = Math.min(1, shake + 0.5);
  const wo = $('whiteout'); wo.style.transition = 'none'; wo.style.opacity = calmFlash ? 0 : 0.14; void wo.offsetWidth; wo.style.transition = 'opacity .45s ease-out'; wo.style.opacity = 0;
  if (actx) noise(0.12, 'highpass', 3000, 900, 0.25); heard(c, () => { sfxBoom(1.8); if (actx) { noise(3.2, 'lowpass', 420, 40, 0.6, 1, 0.05); tone('sine', 58, 24, 1.8, 0.5); } });
}

/* ---- 💧 a wyrm of living water: coils up out of a circle, then dives through the enemy line ---- */
const wyrmFS = `uniform float uTime, uA; uniform sampler2D tN; varying vec2 vUv; varying vec3 vN, vV; ${CEL_GLSL}
  void main(){ float face = abs(dot(normalize(vN), normalize(vV))); vec2 u = vUv; float n = texture2D(tN, vec2(u.x * 2.0 + u.y * 3.0, u.y * 5.0 + uTime * 1.6)).r;
    vec2 s = vec2(u.x * 14.0, u.y * 62.0); s.x += mod(floor(s.y), 2.0) * 0.5; vec2 f = fract(s) - vec2(0.5, 0.1); float scale = aa(0.47, length(f * vec2(1.0, 0.8)));     // overlapping scales
    float flow = aa(0.86, sin(u.x * 12.566 + u.y * 40.0 + uTime * 13.0)); float h = face * 0.72 + (n - 0.5) * 0.55 - scale * 0.2 + flow * 0.3 - 0.06;
    gl_FragColor = vec4(bands(h) * uA, uA); }`;
const wyrmVS = `varying vec2 vUv; varying vec3 vN, vV; void main(){ vUv = uv; vN = normalMatrix * normal; vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`;
const finFS = `uniform float uTime, uA; varying vec2 vUv; varying vec3 vN, vV; ${CEL_GLSL} void main(){ float saw = fract(vUv.x * 26.0), top = 0.35 + 0.65 * saw; float d = top - vUv.y; float a = aa(0.0, d) * uA; if (a < 0.01) discard; gl_FragColor = vec4(bands(1.05 - d * 1.1) * a, a); }`;
const wyrmHeadGeo = (() => {
  const parts = [], add = (g, x, y, z, rx = 0, ry = 0, rz = 0, s = [1, 1, 1]) => { g = g.toNonIndexed(); g.scale(...s); g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); g.translate(x, y, z); parts.push(g); };
  const cone = (r, h, n = 7) => new THREE.ConeGeometry(r, h, n), F = Math.PI / 2;   // F turns +Y into +Z (forward)
  add(new THREE.SphereGeometry(0.72, 14, 10), 0, 0, 0, 0, 0, 0, [0.92, 0.78, 1.15]);
  add(new THREE.CylinderGeometry(0.2, 0.52, 1.35, 8), 0, 0.12, 1.05, F, 0, 0, [1, 1, 0.62]); add(new THREE.CylinderGeometry(0.13, 0.4, 1.15, 8), 0, -0.44, 0.75, F + 0.42, 0, 0, [1, 1, 0.45]);
  for (const s of [-1, 1]) {
    add(cone(0.15, 1.7), s * 0.42, 0.75, -0.75, -F + 0.55, s * -0.22); add(cone(0.1, 1.0), s * 0.6, 0.35, -0.7, -F + 0.2, s * -0.5);
    for (let i = 0; i < 3; i++) add(cone(0.16, 1.1 - i * 0.2, 4), s * 0.68, 0.05 - i * 0.24, -0.55 + i * 0.1, -F - 0.1 - i * 0.2, s * -(0.55 + i * 0.12), 0, [1, 1, 0.35]);
    add(cone(0.055, 0.3, 5), s * 0.17, -0.14, 1.55, Math.PI); add(cone(0.05, 0.24, 5), s * 0.25, -0.12, 1.2, Math.PI); add(cone(0.1, 0.4, 5), s * 0.28, 0.42, 0.42, 0.9); add(cone(0.07, 0.35, 5), s * 0.12, 0.38, 1.55, -0.5);
  }
  return mergeGeometries(parts);
})();
function ultDragon(aimPt) {
  const a = onGround(aimPt.clone()), P = PLAYER_POS, f = flatDir(P, a), r = new THREE.Vector3(-f.z, 0, f.x), pal = PAL.water, up = (v, h) => v.setY(groundH(v.x, v.z) + h);
  const O = P.clone().addScaledVector(f, 8), pts = [up(O.clone().addScaledVector(r, 2.6), -2.5)];
  for (let i = 0; i <= 7; i++) { const th = i / 7 * 8.6; pts.push(up(O.clone().addScaledVector(r, Math.cos(th) * (2.9 - i * 0.16)).addScaledVector(f, Math.sin(th) * (2.9 - i * 0.16)), 0.6 + i * 1.0)); }
  const hunt = pursue(a, 0, 5), dive = [[-3, 3.2], [0, 1.1], [7, 1.2], [14, 6], [19, 15], [22, 27]].map(([d, h]) => ({ d, h, v: new THREE.Vector3() })), lay = () => dive.forEach((o) => up(o.v.copy(a).addScaledVector(f, o.d), o.h)); lay();   // the second half of its way: it can still be laid elsewhere while the wyrm is climbing
  pts.push(up(O.clone().addScaledVector(f, 4), 9.2), ...dive.map((o) => o.v));
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); curve.arcLengthDivisions = 300; let len = curve.getLength(); const findHit = () => { let b = 0, bd = 1e9; for (let i = 0; i <= 200; i++) { const d = curve.getPointAt(i / 200).distanceTo(a); if (d < bd) { bd = d; b = i / 200; } } return b * len; }; let hitS = findHit();
  const N = 72, SEG = 14, body = 17, mk = (cols) => { const n = (N + 1) * cols, g = new THREE.BufferGeometry(), idx = []; for (const [k, s] of [['position', 3], ['normal', 3], ['uv', 2]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * s), s).setUsage(THREE.DynamicDrawUsage)); for (let i = 0; i < N; i++) for (let j = 0; j < cols - 1; j++) { const q = i * cols + j, w = q + cols; idx.push(q, w, q + 1, w, w + 1, q + 1); } g.setIndex(idx); return g; };
  const U = { uTime: { value: 0 }, uA: { value: 1 }, tN: { value: noiseTex }, ...palU(pal) }, mat = new THREE.ShaderMaterial({ ...PREMUL, depthWrite: true, uniforms: U, vertexShader: wyrmVS, fragmentShader: wyrmFS }), finMat = new THREE.ShaderMaterial({ ...PREMUL, uniforms: U, vertexShader: wyrmVS, fragmentShader: finFS });
  const tube = new THREE.Mesh(mk(SEG + 1), mat), fin = new THREE.Mesh(mk(2), finMat), head = new THREE.Group(), skull = new THREE.Mesh(wyrmHeadGeo, mat); head.add(skull);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(ballGeo, new THREE.MeshBasicMaterial({ color: hdr(0xfff2b0, 4) })); e.scale.set(0.09, 0.07, 0.16); e.position.set(s * 0.4, 0.3, 0.62); head.add(e); }
  for (const m of [tube, fin]) { m.frustumCulled = false; m.renderOrder = 6; } skull.renderOrder = 6; head.scale.setScalar(1.35); scene.add(tube, fin, head);
  const whisk = [new Ribbon(40, 0x7fe6ff, 'core', 0, 0.16), new Ribbon(40, 0x7fe6ff, 'core', 0, 0.16)], hist = [[], []];
  blast(up(O.clone().addScaledVector(r, 2.6), 0.4), 2.6, 'water', { calm: true }); sfxSplash(1.2); cine.aim.copy(a); noise(2.4, 'lowpass', 700, 2200, 0.35);
  if (actx) { tone('sawtooth', 95, 48, 1.4, 0.16, 0.5); tone('sawtooth', 142, 70, 1.3, 0.1, 0.55); }
  const hitSet = new Set(), light = getLight(); if (light) light.color.set(0x4fb8ff); let struck = false, simTime = 0;
  const T = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), q = new THREE.Vector3(), H = new THREE.Vector3(); let s = 0;
  const frame = (d) => { const k = clamp(d / len, 0, 1); curve.getPointAt(k, q); curve.getTangentAt(k, T); X.crossVectors(AXIS_Y, T); if (X.lengthSq() < 0.01) X.copy(r); X.normalize(); Y.crossVectors(T, X); };
  const sd = cine.side, camA = pickSpot([off(P, -2.6, 5.6 * sd, 0.35), off(P, -2.6, -5.6 * sd, 0.35)], O.clone().setY(O.y + 3), 0.4), spotB = () => pickSpot([off(a, 1, 10 * sd, 0.4), off(a, 1, -10 * sd, 0.4), off(a, -3, 9 * sd, 0.6)], a.clone().setY(a.y + 1.5), 0.3), eye = H.clone().copy(O).setY(O.y + 2); let spray = 0, camB = spotB();
  playShots([{ name: 'rise', dur: 1.25, set(k, o) { eye.lerp(H, 0.16); o.pos.copy(camA); o.look.copy(eye).lerp(O, 0.35); o.look.y += 0.8; o.fov = 62; o.roll = sd * 0.05; o.dof = 0.3; o.focus = 9; } }, { name: 'dive', dur: 1.6, set(k, o) { eye.lerp(H, 0.3); o.pos.copy(camB); o.look.copy(a).setY(a.y + 1.6).lerp(eye, 0.5); o.fov = 58; o.roll = -sd * 0.05; o.dof = 0.3; o.focus = 10; } }, shotBehind(1.9)]);
  ults.push({ t: 0, end() { hunt.end(); scene.remove(tube, fin, head); tube.geometry.dispose(); fin.geometry.dispose(); mat.dispose(); finMat.dispose(); whisk.forEach((w) => w.dispose()); freeLight(light); }, update(dt) {
    this.t += dt; simTime += dt; U.uTime.value += dt;
    if (!hunt.done) { if (hunt.step(dt, s / len)) { lay(); curve.updateArcLengths(); len = curve.getLength(); cine.aim.copy(a); } else { hitS = findHit(); camB = spotB(); } }
    if (s > len * 0.52) cutTo('dive'); const climb = Math.min(1, this.t / 1.05); s += dt * (climb < 1 ? 17 + climb * 16 : 40);
    const pa = tube.geometry.attributes, fa = fin.geometry.attributes;
    for (let i = 0; i <= N; i++) {
      const v = i / N, d = s - v * body; frame(d); const rad = (d < 0 ? 0.001 : 1) * (v < 0.08 ? 0.62 : 0.62 + 0.3 * Math.sin(Math.min(1, (v - 0.08) * 3) * 1.57)) * Math.pow(1 - v, 0.55) * 1.12;
      const wob = Math.sin(v * 16 - U.uTime.value * 9) * 0.16; q.addScaledVector(X, wob);
      for (let j = 0; j <= SEG; j++) { const th = j / SEG * 6.2832, cs = Math.cos(th), sn = Math.sin(th), o = i * (SEG + 1) + j, nx = X.x * cs + Y.x * sn, ny = X.y * cs + Y.y * sn, nz = X.z * cs + Y.z * sn; pa.position.setXYZ(o, q.x + nx * rad, q.y + ny * rad, q.z + nz * rad); pa.normal.setXYZ(o, nx, ny, nz); pa.uv.setXY(o, j / SEG, v); }
      const h = rad * 1.05; for (let j = 0; j < 2; j++) { const o = i * 2 + j, R = rad * 0.9 + h * j; fa.position.setXYZ(o, q.x + Y.x * R - T.x * j * 0.4, q.y + Y.y * R - T.y * j * 0.4, q.z + Y.z * R - T.z * j * 0.4); fa.normal.setXYZ(o, X.x, X.y, X.z); fa.uv.setXY(o, v, j); }
    }
    for (const g of [pa, fa]) for (const k of ['position', 'normal', 'uv']) g[k].needsUpdate = true;
    frame(s + 0.5); H.copy(q); head.position.copy(q); head.quaternion.setFromRotationMatrix(_cm.makeBasis(X, Y, T)); if (light) { light.position.copy(H); light.intensity = 90; light.distance = 24; }
    if (dt > 0) for (spray += dt * 150 * PQ; spray > 1; spray--) { const d = s - Math.random() * body * 0.95; if (d < 0) continue; frame(d); const an = rand(0, 6.28), cs = Math.cos(an), sn = Math.sin(an), e = rand(0.5, 1); puff(q.x + (X.x * cs + Y.x * sn) * e, q.y + (X.y * cs + Y.y * sn) * e, q.z + (X.z * cs + Y.z * sn) * e, T.x * 9 + X.x * cs * 3, T.y * 9 + 1.5, T.z * 9 + X.z * cs * 3, { life: rand(0.35, 0.8), s0: 0.1, s1: rand(0.12, 0.42), grow: 6, drag: 1.6, rise: -14, kind: SMOKE.water, tear: 0.15, floor: false }); } frame(s + 0.5);
    if (dt > 0) for (let k = 0; k < 2; k++) { hist[k].push({ p: H.clone().addScaledVector(X, (k ? 1 : -1) * 0.7).addScaledVector(T, 1.4), t: simTime }); while (hist[k].length && simTime - hist[k][0].t > 0.4) hist[k].shift(); whisk[k].update(hist[k], T, simTime, 0.4, 1); }
    for (let k = 0; k < 7 * QF + 2; k++) { frame(s - rand(0, body)); tmpV.randomDirection(); worldFX.spawn(q.x + tmpV.x, q.y + tmpV.y, q.z + tmpV.z, tmpV.x * 4, tmpV.y * 4 + 1, tmpV.z * 4, rand(0.4, 0.8), rand(0.04, 0.11), PAL.water.core, PAL.water.body, -11, 0.6); }
    const gy = groundH(H.x, H.z); if (H.y - gy < 3 && s > 4 && Math.random() < 0.6) { spawnRipple(H.x, H.z, 3); impactMist(H, 2); }
    for (const h of [...hittables]) { if (!h.alive || hitSet.has(h)) continue; const c = h.center(tmpC); if (c.distanceTo(H) < 2.9 + h.radius) { hitSet.add(h); damageTarget(h, ELEMS[0], 60, tmpV2.copy(f).setY(0.8).normalize(), 13, c.clone()); blast(c.clone(), 1.2, 'water', { calm: true, noCrack: true }); } }
    if (s > len * 0.3) damageStructures(H, 2.2, 1.2);
    if (!struck && s >= hitS) { struck = true; damageArea(ELEMS[0], a, 6, 45, 12); cutTo('hit'); spawnRipple(a.x, a.z, 9); spawnPuddle(a.x, a.z, 4); bigHit(a, 6.5, 'water', f); heard(a, () => sfxSplash(2)); }
    U.uA.value = s > len - 5 ? clamp((len + body * 0.3 - s) / (5 + body * 0.3), 0, 1) : 1;
    if (s < len + body * 0.3) return true;
    this.end(); return false;
  } });
}
function impactMist(p, n) { for (let i = 0; i < n; i++) mistFX.spawn(p.x + rand(-1, 1), groundH(p.x, p.z) + 0.4, p.z + rand(-1, 1), rand(-2, 2), rand(0.5, 2), rand(-2, 2), 1.1, rand(1.2, 2.4), COL.mist, COL.mist, 0, 1.4, 1.5, 0.4); }

/* ---- 🪨 fangs of stone tear up out of the ground in a charging line, then close like a jaw ---- */
function ultFangs(aimPt) {
  const a = onGround(aimPt.clone()), f = flatDir(PLAYER_POS, a), r = new THREE.Vector3(-f.z, 0, f.x), D = Math.min(PLAYER_POS.distanceTo(a), 60), pal = PAL.earth, list = [], add = (o) => { onGround(o.p); o.w = o.h * (o.fat || 0.4) * rand(0.9, 1.12); list.push(o); };
  const steps = Math.max(3, Math.round((D - 5) / 1.7)), T0 = clamp(steps * 0.06, 0.35, 0.95), slant = f.clone();
  for (let i = 0; i < steps; i++) { const k = i / steps, d = 3.5 + (D - 5) * k; for (let j = -1; j < 2; j++) { slant.copy(f).addScaledVector(r, j * 0.9).normalize(); add({ p: PLAYER_POS.clone().addScaledVector(f, d + rand(-0.5, 0.5)).addScaledVector(r, j * (0.8 + k * 1.5) + rand(-0.4, 0.4)), h: (1.2 + k * 2.6) * rand(0.7, 1.25) * (j === 0 ? 1.35 : 0.85), q: leanQ(slant, rand(0.18, 0.5)), t: k * T0 + Math.abs(j) * 0.02, run: true, side: j }); } }   // every fang leans into the charge
  for (let i = 0; i < 16; i++) { const th = i / 16 * 6.2832, outer = i % 2, R = outer ? 5.2 : 3.5, o = new THREE.Vector3(Math.cos(th), 0, Math.sin(th)); add({ p: a.clone().addScaledVector(o, R), h: (outer ? 6.6 : 4.9) * rand(0.85, 1.25), q: leanQ(o, outer ? -0.44 : -0.34), jaw: th, t: T0 + 0.12 + outer * 0.05, fat: 0.34 }); }
  add({ p: a.clone(), h: 13, q: leanQ(f, 0.06), t: T0 + 0.26, big: true, fat: 0.3, g: 0 }); for (let i = 0; i < 6; i++) { const th = i / 6 * 6.2832 + 0.4, o = new THREE.Vector3(Math.cos(th), 0, Math.sin(th)); add({ p: a.clone().addScaledVector(o, 1.5), h: rand(5.5, 8.5), q: leanQ(o, rand(0.22, 0.4)), t: T0 + 0.28 + i * 0.012, big: true, fat: 0.28 }); }
  const set = spireSet(list), hunt = pursue(a, 2, 5.5), from = a.clone(), late = () => { const x = a.x - from.x, z = a.z - from.z; if (x * x + z * z < 1e-6) return; from.copy(a); for (const s of list) { if (s.done) continue; const k = s.run ? clamp(PLAYER_POS.distanceTo(s.p) / Math.max(D, 1), 0, 1) : 1; s.p.x += x * k; s.p.z += z * k; onGround(s.p); } };   // those still under the ground can be moved
  const sd = cine.side, face = pickSpot([off(a, 4.5, 2.4 * sd, 0.45), off(a, 4.5, -2.4 * sd, 0.45)], PLAYER_POS.clone().setY(PLAYER_POS.y + 1), 0.4), spotS = () => pickSpot([off(a, -7.5, 12.5 * sd, 0.5), off(a, -7.5, -12.5 * sd, 0.5), off(a, -12, 6.5 * sd, 0.5)], a.clone().setY(a.y + 3), 0.45); let sideS = spotS(); cine.aim.copy(a);
  playShots([{ name: 'run', dur: T0 + 0.3, set(k, o) { o.pos.copy(face).addScaledVector(f, k * 1.2); o.look.copy(PLAYER_POS).lerp(a, 0.35); o.look.y = groundH(o.look.x, o.look.z) + 1.5; o.fov = 44; o.roll = sd * 0.06; o.dof = 0.3; o.focus = 9; } }, { name: 'hit', dur: 2.35, set(k, o) { o.pos.copy(sideS); o.pos.y += 0.7 * k; o.look.copy(a).setY(a.y + 4 + k * 0.7); o.fov = 62; o.roll = -sd * 0.04; o.dof = 0; o.focus = 12; } }]);
  sfxRumble(); const hitSet = new Set(); let closed = false, broke = false; const life = T0 + 1.75, fall = 0.7;
  late(); ults.push({ t: 0, end() { hunt.end(); set.end(); }, update(dt) {
    this.t += dt; if (!hunt.done) { if (hunt.step(dt, this.t / (T0 + 0.27))) late(); else { late(); sideS = spotS(); cine.aim.copy(a); } } const t = this.t, flare = clamp((t - life + 0.45) / 0.4, 0, 1);   // all the seams light up just before it lets go
    list.forEach((s, i) => {
      const lt = t - s.t, away = clamp((t - life - (s.run ? 0 : 0.1) - (i % 5) * 0.03) / fall, 0, 1); set.set(s, lt <= 0 ? 0 : easeBack(lt / 0.13), away, lt <= 0 ? 0 : Math.max(clamp(1.15 - lt * 1.7, 0, 1), flare));
      if (away > 0 && !s.gone) { s.gone = true; crumble(s, s.big ? 5 : s.jaw !== undefined ? 3 : i % 2); }
      if (lt > 0 && !s.done) { s.done = true;
        if (s.run) { addSlab(s.p.x + r.x * s.side * 0.9, s.p.z + r.z * s.side * 0.9, tmpV.set(f.x * (s.side || (i % 2 ? 1 : -1)), 0, f.z * (s.side || 1)).normalize().clone(), rand(0.4, 1), 0.45 + s.h * 0.13, rand(0.7, 1), 0, life - t + rand(0.4, 1)); if (i % 2) dustKick(s.p.x, s.p.z, 0.4 + s.h * 0.2, 2); if (i % 4 === 0) spawnDebris(s.p, 2, 1.1); }
        else { dustKick(s.p.x, s.p.z, 0.6 + s.h * 0.2, 3); if (i % 3 === 0) streamer(s.p.clone().setY(s.p.y + 0.5), new THREE.Vector3(rand(-4, 4), rand(6, 11), rand(-4, 4)), 0.26, SMOKE.earth, 0); }
        addShake(0.12, s.p); if (i % 2) sfxRock(0.25);
        for (const h of [...hittables]) { if (!h.alive || hitSet.has(h)) continue; const c = h.center(tmpC); if (Math.hypot(c.x - s.p.x, c.z - s.p.z) < 1.7 + h.radius && c.y - s.p.y < s.h + 1.5) { hitSet.add(h); damageTarget(h, ELEMS[2], 48, tmpV2.set(f.x * 0.3, 1, f.z * 0.3), 9, c.clone()); } } damageStructures(s.p, 1.1, 0.8); }
    });
    set.flush();
    if (!closed && t > T0 + 0.27) { closed = true; damageArea(ELEMS[2], a.clone().setY(a.y + 1), 6.5, 52, 12); cutTo('hit'); damageStructures(a, 6, 1.6); bigHit(a, 4.6, 'earth', f); heave(a, 7.4, 26, { size: 0.17, life: life - t + 1.4 }); spawnCracks(a.x, a.z, 10, pal, 6); sfxRumble(); }
    if (!broke && t > life) { broke = true; blast(a.clone().setY(a.y + 2.5), 3.4, 'earth', { noCrack: true }); dustRing(a.x, a.z, 11, SMOKE.earth, 60); spawnDebris(a.clone().setY(a.y + 5), 14, 1.5, rockMat, 1.8); addShake(0.6, a); punch(AXIS_Y, -0.3, 0.6); sfxRock(1.3); sfxBoom(0.8); }
    if (t < life + fall + 0.25) return true;
    this.end(); return false;
  } });
}

/* ---- 🌪️ a storm wall with orbiting blades; it gathers everything up, then cuts it all at once ---- */
// The funnel is a surface of revolution bent by a slow sway; the wind itself is streaks wound around it in a helix.
const stormMat = new THREE.ShaderMaterial({ ...PREMUL, depthWrite: true, uniforms: { uTime: { value: 0 }, uA: { value: 0 }, uSp: { value: 1 }, uCov: { value: 0.3 }, uR: { value: 1 }, uSun: { value: new THREE.Vector3(0.55, 0.6, 0.4).normalize() }, tN: { value: noiseTex } },
  vertexShader: `uniform float uTime, uSp, uR; uniform sampler2D tN; varying vec2 vUv; varying vec3 vN, vV; varying float vK;
    void main(){ float k = uv.y, th = uv.x * 6.2831853, lump = texture2D(tN, vec2(uv.x * 2.0 - uTime * uSp * 0.8, k * 1.6 - uTime * 0.25)).r - 0.5;
      float r = (0.75 + 4.6 * pow(k, 1.6) + 0.5 * exp(-k * 14.0)) * uR * (1.0 + lump * 0.34), slope = 7.4 * pow(k, 0.6) / 14.0;
      vec3 p = vec3(cos(th) * r + sin(k * 2.9 + uTime * 1.9) * 1.25 * k, k * 14.0, sin(th) * r + cos(k * 2.3 + uTime * 1.5) * 1.0 * k);
      vN = normalize(vec3(cos(th), -slope, sin(th))); vK = k; vUv = uv; vec4 w = modelMatrix * vec4(p, 1.0); vV = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `uniform float uTime, uA, uSp, uCov; uniform vec3 uSun; uniform sampler2D tN; varying vec2 vUv; varying vec3 vN, vV; varying float vK;
    float st(float e, float x){ float w = max(fwidth(x), 1e-4) * 0.8; return smoothstep(e - w, e + w, x); }
    void main(){ float x = vUv.x - uTime * uSp, y = vK * 1.5;
      float n = texture2D(tN, vec2(x * 2.0, y * 2.6 + x)).r, fine = texture2D(tN, vec2(x * 3.0 + 0.4, y * 8.0 + x * 3.0)).g, wide = texture2D(tN, vec2(x, y * 0.9 + x * 2.0 + 0.7)).g, m = n * 0.5 + fine * 0.28 + wide * 0.22;
      vec3 N = normalize(vN); float face = abs(dot(N, normalize(vV)));
      float need = uCov + smoothstep(0.68, 1.0, vK) * 0.5 + smoothstep(0.05, 0.0, vK) * 0.3 + (1.0 - smoothstep(0.0, 0.42, face)) * 0.2 + (1.0 - uA) * 0.6, a = st(need, m); if (a < 0.4) discard;
      float l = dot(N, uSun) * (gl_FrontFacing ? 1.0 : -1.0) * 0.42 + 0.5 + (m - 0.5) * 1.5 + (gl_FrontFacing ? 0.0 : -0.3);
      vec3 col = mix(vec3(0.13, 0.17, 0.25), vec3(0.34, 0.40, 0.47), st(0.3, l)); col = mix(col, vec3(0.62, 0.66, 0.66), st(0.55, l)); col = mix(col, vec3(0.93, 0.95, 0.9), st(0.82, l));
      col = mix(col, vec3(1.05, 1.12, 1.06), st(0.7, fine) * st(0.45, l) * 0.8); gl_FragColor = vec4(col * a, a); }` });
const stormGeo = new THREE.CylinderGeometry(1, 1, 1, 72, 44, true);
function ultStorm(aimPt) {
  const c = onGround(aimPt.clone()), group = new THREE.Group(), pal = PAL.wind, mats = []; group.position.copy(c); scene.add(group);
  for (const [R, cov, sp] of [[0.78, 0.3, 1.5], [1, 0.47, 1.15], [1.28, 0.6, 0.85]]) { const m = stormMat.clone(); m.uniforms.tN.value = noiseTex; m.uniforms.uR.value = R; m.uniforms.uCov.value = cov; m.uniforms.uSp.value = sp; mats.push(m); const mesh = new THREE.Mesh(stormGeo, m); mesh.renderOrder = 5; mesh.frustumCulled = false; group.add(mesh); }
  const blades = Array.from({ length: 9 }, (_, i) => { const b = makeBlade(pal, [0]); scene.add(b.group); return { b, a: i / 9 * 6.28, y: rand(0.8, 6), r: rand(3, 5.2), sp: rand(6, 9) * (i % 2 ? 1 : 1.2), s: rand(0.9, 1.6) }; });
  const hunt = pursue(c, 3, 5.5, 5.5), f = flatDir(PLAYER_POS, c), sd = cine.side, low = pickSpot([off(c, -10, 6 * sd, 0.4), off(c, -10, -6 * sd, 0.4), off(c, -12, 2 * sd, 0.4)], c.clone().setY(c.y + 4), 0.45); let swirl = 0; cine.aim.copy(c); shockFront(c.clone(), 40, 0.7);
  playShots([{ name: 'spin', dur: 1.55, set(k, o) { o.pos.copy(low).addScaledVector(f, k * 0.8); o.look.copy(c).setY(c.y + 3.2 + 2.2 * easeOut(k)); o.fov = 66; o.roll = sd * (0.07 - 0.04 * k); o.dof = 0.2; o.focus = 11; } }, shotBehind(2.5, 1.0)]); sfxWind(1.5); noise(3.6, 'bandpass', 300, 1100, 0.3, 2); const caught = new Set(), life = 2.75; let cut = false;
  ults.push({ t: 0, end() { hunt.end(); scene.remove(group); mats.forEach((m) => m.dispose()); blades.forEach((o) => { scene.remove(o.b.group); o.b.dispose(); }); }, update(dt) {
    this.t += dt; hunt.step(dt, this.t / life); group.position.copy(c); const t = this.t, a = t < 0.35 ? t / 0.35 : t > life ? Math.max(0, 1 - (t - life) / 0.35) : 1;
    mats.forEach((m) => { m.uniforms.uTime.value = t; m.uniforms.uA.value = a; }); group.scale.set(0.5 + 0.5 * a, a, 0.5 + 0.5 * a);
    for (const o of blades) { o.a += dt * o.sp; const x = Math.cos(o.a), z = Math.sin(o.a); o.b.group.position.set(c.x + x * o.r, c.y + o.y + Math.sin(t * 3 + o.r) * 0.6, c.z + z * o.r); o.b.group.quaternion.copy(basisQ(tmpV.set(-z, 0.15, x), tmpV2.set(x, 0.5, z).normalize())); o.b.group.scale.setScalar(o.s * a + 0.001); o.b.update(dt); }
    for (let i = 0; i < 10 * QF + 2; i++) { const ang = rand(0, 6.28), y = rand(0, 10), r = 1 + y * 0.42; worldFX.spawn(c.x + Math.cos(ang) * r, c.y + y, c.z + Math.sin(ang) * r, -Math.sin(ang) * 12, rand(2, 5), Math.cos(ang) * 12, rand(0.25, 0.5), rand(0.08, 0.22), pal.core, pal.body, 0, 1.5); }
    if (dt > 0 && t < life) for (swirl += dt * 190 * PQ; swirl > 1; swirl--) {   // a skirt of dust is drawn in along the ground, a little of it is carried up
      const base = Math.random() < 0.8, an = rand(0, 6.28), r0 = base ? rand(1.6, 7.5) : rand(0.9, 1.6);
      puff(c.x + Math.cos(an) * r0, c.y + 0.2, c.z + Math.sin(an) * r0, 0, 0, 0, { orb: { x: c.x, z: c.z, a: an, r: r0, w: base ? rand(2, 3.4) : rand(5, 7), dr: base ? -1.7 : rand(1.4, 2.2), vy: base ? rand(0.1, 0.9) : rand(4, 8) }, life: base ? rand(0.8, 1.3) : rand(0.8, 1.2), s0: 0.15, s1: base ? rand(0.25, 0.7) : rand(0.15, 0.35), grow: 2.4, kind: base ? SMOKE.earth : SMOKE.wind, tear: 0.2, thin: base ? rand(0.15, 0.35) : 0.35, str: 0.045 });
    }
    for (const st of structures) for (const b of st.blocks) { const bp = b.body.translation(), dist = Math.hypot(bp.x - c.x, bp.z - c.z); if (dist > 9) continue; if (!b.loose) { if (dist < 6) loosen(b, 0, 2, 0); else continue; } const v = b.body.linvel(), tx = -(bp.z - c.z) / dist, tz = (bp.x - c.x) / dist; b.body.setLinvel({ x: v.x + (-(bp.x - c.x) / dist * 10 + tx * 12) * dt, y: v.y + (c.y + 5 - bp.y) * 3 * dt + 9.81 * dt, z: v.z + (-(bp.z - c.z) / dist * 10 + tz * 12) * dt }, true); }
    for (const h of [...hittables]) {
      if (!h.alive || !h.body) continue; const p = h.center(tmpC), d = tmpB.subVectors(c, p); d.y = 0; const dist = d.length(); if (dist > 11 || t > life) continue;
      caught.add(h); h.stun = Math.max(h.stun, 0.3); const tang = tmpV2.set(-d.z, 0, d.x).normalize(); d.normalize(); const lift = c.y + 3.6 + Math.sin(t * 3 + dist) * 1.5 - p.y, v = h.body.linvel(), k = h.def?.boss ? 0.1 : 1;
      h.body.setLinvel({ x: v.x + (d.x * 16 + tang.x * 11) * dt * k, y: v.y + (lift * 4 + 9.81) * dt * k, z: v.z + (d.z * 16 + tang.z * 11) * dt * k }, true);
      if (Math.random() < dt * 5) { damageTarget(h, ELEMS[3], 6, tang, 0, p.clone(), true); slashMarks(p.clone(), 1.6, pal, 1); }
    }
    if (!cut && t > life) { cut = true; const mid = c.clone().setY(c.y + 3); slashMarks(mid, 9, pal, 5); starFlash(mid, 18, pal, 0.25); for (const p of puffs.list) if (p.orb && !p.orb.me) { const o = p.orb; p.vx = Math.cos(o.a) * 26 - Math.sin(o.a) * 10; p.vz = Math.sin(o.a) * 26 + Math.cos(o.a) * 10; p.vy = 2; p.drag = 3; p.orb = null; } bigHit(c, 5, 'wind', f); sfxWind(2);
      for (const h of caught) if (h.alive && h.body) { const p = h.center(tmpC), out = tmpB.subVectors(p, c).setY(0).normalize(); impulse(h.body, out.x * 9, 7, out.z * 9); damageTarget(h, ELEMS[3], 42, out, 0, p.clone()); } }
    if (t < life + 0.35) return true;
    this.end(); return false;
  } });
}
// quick crossing cuts on a target
const cuts = [];
function slashMarks(pos, R, pal, n = 3) { for (let i = 0; i < n; i++) { const b = makeBlade(pal, [0]); b.group.position.copy(pos); b.rz = rand(0, 6.28); b.group.visible = false; scene.add(b.group); cuts.push({ b, t: -i * 0.045, R: R * rand(0.8, 1.15) }); } }
function updateCuts(dt) { for (let i = cuts.length - 1; i >= 0; i--) { const c = cuts[i]; c.t += dt; const k = c.t / 0.2; if (k < 0) continue; if (k >= 1) { scene.remove(c.b.group); c.b.dispose(); cuts.splice(i, 1); continue; } c.b.group.visible = true; c.b.group.quaternion.copy(camera.quaternion).multiply(_cq.setFromAxisAngle(AXIS_Z, c.b.rz + k * 0.5)); c.b.group.scale.set(c.R * (0.7 + 0.5 * easeOut(k)), c.R * (0.8 - 0.55 * k), 1); c.b.mat.uniforms.uA.value = 1 - k * k; c.b.update(dt); } }

/* ---- combo counter ---- */
const combo = { n: 0, t: 0 };
function addCombo() { combo.n++; combo.t = 2.6; stats.combo = Math.max(stats.combo || 0, combo.n); if (combo.n % 10 === 0) { player.mp = Math.min(player.maxMp, player.mp + 15); popup(`${combo.n} 連擊　MP +15`, PLAYER_POS.clone().add(tmpV.set(0, 2.4, 0)), true, 'gold'); sfxDing(); } if (combo.n < 2) return; const el = $('combo'); $('comboN').textContent = combo.n; el.classList.add('show'); el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); }
function updateCombo(rawDt) { if (combo.t > 0) { combo.t -= rawDt; if (combo.t <= 0) { combo.n = 0; $('combo').classList.remove('show'); } } }
