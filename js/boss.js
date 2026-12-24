/* ======================= 🌩️ Sky lightning: a volley of bolts called down on the aim point ======================= */
function castSkyLightning(source) {
  if (!inGame() || player.dead || skillCd.sky > 0) return false;
  const sk = SKILLS.find((s) => s.key === 'sky');
  if (player.mp < sk.cost) { flashMsg = '💤 魔力不足！'; flashMsgUntil = performance.now() + 700; return false; }
  player.mp -= sk.cost; skillCd.sky = sk.cd; wrote('天');
  const target = getAimHit(), center = target ? target.center(new THREE.Vector3()) : getAimPoint();
  skyVolley(center); if (coop.on) mail('sky', center.x, center.z);
  charCast(2); sfxThunder();
  flashMsg = `🌩️ 天雷！（${source}）`; flashMsgUntil = performance.now() + 900;
  return true;
}
function skyVolley(center) {
  center.y = groundH(center.x, center.z);
  spawnSigil(center.clone().setY(center.y + 18), tmpV.set(0, -1, 0).clone(), 9, 3, 1.4, { pal: PAL.thunder, open: 0.22, spin: 4 });
  let n = 0;
  ults.push({ t: 0, next: 0.18, update(dt) {
    this.t += dt;
    while (n < 7 && this.t >= this.next) {
      const p = n === 0 ? center.clone() : center.clone().add(new THREE.Vector3(rand(-5, 5), 0, rand(-5, 5)));
      p.y = groundH(p.x, p.z); skyStrike(p, n === 0); n++; this.next += 0.16;
    }
    return n < 7;
  } });
}
function skyStrike(p, first) {
  const top = p.clone().add(new THREE.Vector3(rand(-3, 3), 18, rand(-3, 3)));
  p = p.clone(); spawnZap(top, p, first ? 0.24 : 0.16, { arms: first ? 10 : 6, twins: first ? 2 : 1 }); if (first) zapDark = 0.5; delayed(BOLT.lead, () => skyLands(p, top, first));
}
function skyLands(p, top, first) {
  zapCrown(p.clone().setY(p.y + 0.3), first ? 3.2 : 1.8, first ? 12 : 7, 0.05); zapScar(p.x, p.z, first ? 3.4 : 2);
  blast(p.clone().setY(p.y + 0.4), first ? 2.3 : 1.35, 'thunder', { light: 0xc8b8ff }); flash(top.clone().lerp(p, 0.3), 900, 0.16, 0xd8ccff, 80);   // the whole valley lights up for an instant
  for (const h of [...hittables]) {
    if (!h.alive || h.isScarecrow) continue;
    const c = h.center(tmpC); if (Math.hypot(c.x - p.x, c.z - p.z) > 2.6 + h.radius * 0.5) continue;
    damageTarget(h, THUNDER, 24, tmpB.set(c.x - p.x, 0.5, c.z - p.z).normalize(), 4, c.clone());
    if (h.body) h.stun = Math.max(h.stun || 0, 0.8);
  }
  damageStructures(p.clone().setY(p.y + 1), 1.6, 1.0);
  if (first) { impactFrame(p, 0.08, PAL.thunder.hot); hitStop = 0.05; punch(AXIS_Y, 0.35, 0.6); }
  addShake(0.35, p); heard(p, sfxThunder);
}

/* ======================= Boss arena mood: red sky, giant moon, embers, fire at the edges ======================= */
const MOOD = { k: 0, target: 0 };
const moodRed = {
  top: new THREE.Color(0x14040e), mid: new THREE.Color(0x7c1a1c), hor: new THREE.Color(0xc4452c), fog: new THREE.Color(0x64202a),
  hemiSky: new THREE.Color(0xa8688c), hemiGround: new THREE.Color(0x401826), hemiI: 1.35, sun: new THREE.Color(0xff6a3c), sunI: 4.6,
  waterSky: new THREE.Color(1.1, 0.36, 0.26),
};
// the moon: a huge cratered disc low over the cliffs, plus a soft halo
const moonTex = (() => {   // seas in broken brushwork, craters lit from one side, a rim worn soft by the air
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), h = S / 2; g.beginPath(); g.arc(h, h, h - 4, 0, 6.29); g.clip();
  const gr = g.createRadialGradient(h * 0.8, h * 0.72, 20, h, h, h); gr.addColorStop(0, '#ffd2a8'); gr.addColorStop(0.55, '#f0855c'); gr.addColorStop(0.9, '#a83328'); gr.addColorStop(1, '#64141c'); g.fillStyle = gr; g.fillRect(0, 0, S, S); g.lineCap = 'round';
  const seas = [[190, 170, 86], [262, 236, 70], [330, 160, 52], [180, 300, 58], [350, 320, 74], [270, 392, 40]]; for (let i = 0; i < 1500; i++) { const [x, y, r] = seas[i % seas.length], a = rand(0, 6.28), d = Math.sqrt(Math.random()) * r * rand(0.7, 1.25), px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * 0.8, l = rand(6, 22), t = rand(-0.7, 0.3); g.strokeStyle = `rgba(${120 + rand(-20, 30) | 0},${34 + rand(-8, 22) | 0},${34 + rand(-6, 16) | 0},${rand(0.05, 0.20)})`; g.lineWidth = rand(3, 10); g.beginPath(); g.moveTo(px - Math.cos(t) * l, py - Math.sin(t) * l); g.lineTo(px + Math.cos(t) * l, py + Math.sin(t) * l); g.stroke(); }
  for (let i = 0; i < 46; i++) { const r = 3 + 20 * Math.pow(Math.random(), 2.6), a = rand(0, 6.28), d = Math.sqrt(Math.random()) * h * 0.88, x = h + Math.cos(a) * d, y = h + Math.sin(a) * d; g.lineWidth = Math.max(1.2, r * 0.26); g.strokeStyle = 'rgba(92,20,24,0.42)'; g.beginPath(); g.arc(x, y, r, 2.6, 5.4); g.stroke(); g.strokeStyle = 'rgba(255,214,170,0.42)'; g.beginPath(); g.arc(x, y, r, -0.5, 2.2); g.stroke(); }
  for (let i = 0; i < 260; i++) { const a = rand(0, 6.28), d = Math.sqrt(Math.random()) * h, l = rand(4, 18); g.strokeStyle = `rgba(255,${180 + rand(-30, 40) | 0},${130 + rand(-30, 40) | 0},${rand(0.03, 0.12)})`; g.lineWidth = rand(2, 7); const x = h + Math.cos(a) * d, y = h + Math.sin(a) * d; g.beginPath(); g.moveTo(x - l, y + l * 0.3); g.lineTo(x + l, y - l * 0.3); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
const moon = new THREE.Mesh(new THREE.CircleGeometry(80, 48), new THREE.MeshBasicMaterial({ map: moonTex, transparent: true, opacity: 0, fog: false, depthWrite: false }));
moon.position.copy(new THREE.Vector3(-0.35, 0.33, -0.88).normalize().multiplyScalar(480)); moon.lookAt(0, 0, 0); moon.renderOrder = -1; scene.add(moon);
const moonHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: hazeTex, color: 0xff5a2a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
moonHalo.position.copy(moon.position); moonHalo.scale.setScalar(300); scene.add(moonHalo);
const FIRE_SPOTS = Array.from({ length: 10 }, (_, i) => { const a = (i / 10 - 0.5) * 2.6, r = rand(32, 46); return new THREE.Vector3(Math.sin(a) * r * (i % 2 ? 1 : 1.15), 0, -Math.cos(a) * r); });
const _mc = new THREE.Color();
// focus: while a big spell gathers, the whole world dims so the magic is the brightest thing on screen
const FOCUS = { k: 0, target: 0 }, RED_BEAMS = new THREE.Vector3(1.0, 0.28, 0.12);
function updateFocus(rawDt) {
  FOCUS.k += (FOCUS.target - FOCUS.k) * Math.min(1, rawDt * (FOCUS.target > FOCUS.k ? 7 : 3.2));
  const f = 1 - 0.72 * FOCUS.k;
  hemi.intensity *= f; sun.intensity *= 1 - 0.85 * FOCUS.k;
  for (const u of ['top', 'mid']) skyMat.uniforms[u].value.multiplyScalar(f);
  HORIZON.multiplyScalar(f * (1 - 0.15 * FOCUS.k)); scene.fog.color.multiplyScalar(f * (1 - 0.15 * FOCUS.k));
  waterMat.uniforms.uSky.value.multiplyScalar(f); skyMat.uniforms.dayK.value = (1 - FOCUS.k) * (1 - MOOD.k); skyMat.uniforms.uDim.value = f * (place.now.night ?? 1); skyMat.uniforms.uRed.value = MOOD.k; post.uniforms.uSunCol.value.fromArray(place.now.beams).lerp(RED_BEAMS, MOOD.k).multiplyScalar((1 - 0.8 * FOCUS.k) * (1 - 0.4 * MOOD.k));
}
// everything about the light that is set once, on arrival
function dress(p) {
  hueU.value.set(p.hue); skyMat.uniforms.uHalo.value.fromArray(p.halo); skyMat.uniforms.uLobes.value.fromArray(p.lobes); sun.position.fromArray(p.light).add(sun.target.position); puffMat.uniforms.uRimCol.value.set(p.rim);
  for (const [k, u] of [['lit', 'uLit'], ['mid', 'uMid'], ['sh', 'uSh'], ['edge', 'uEdge'], ['top', 'uTop']]) slabMat.uniforms[u].value.set(p.rock[k]); p.scraps.forEach((c, i) => flotsam.mat.uniforms.uB.value[i].fromArray(c));
  moon.position.fromArray(p.moonAt).normalize().multiplyScalar(480); moon.lookAt(0, 0, 0); moonHalo.position.copy(moon.position); updateMood(0, 0);
}
function updateMood(rawDt, dt) {
  MOOD.k += (MOOD.target - MOOD.k) * Math.min(1, rawDt * 0.45);
  const k = MOOD.k, moodBase = place.now.air;   // the ordinary light of wherever we are, turning red
  skyMat.uniforms.top.value.copy(moodBase.top).lerp(moodRed.top, k);
  skyMat.uniforms.mid.value.copy(moodBase.mid).lerp(moodRed.mid, k);
  HORIZON.copy(moodBase.hor).lerp(moodRed.hor, k); scene.fog.color.copy(moodBase.fog).lerp(moodRed.fog, k);
  hemi.color.copy(moodBase.hemiSky).lerp(moodRed.hemiSky, k); hemi.groundColor.copy(moodBase.hemiGround).lerp(moodRed.hemiGround, k);
  hemi.intensity = moodBase.hemiI + (moodRed.hemiI - moodBase.hemiI) * k;
  sun.color.copy(moodBase.sun).lerp(moodRed.sun, k); sun.intensity = moodBase.sunI + (moodRed.sunI - moodBase.sunI) * k;
  waterMat.uniforms.uSky.value.copy(moodBase.waterSky).lerp(moodRed.waterSky, k);
  updateFocus(rawDt);
  moon.material.opacity = k; moonHalo.material.opacity = k * 0.35; moon.visible = moonHalo.visible = k > 0.01;
  if (k < 0.05 || dt <= 0) return;
  // embers drifting up across the battlefield
  let n = rawDt * 45 * k * QF; n = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0);
  for (let i = 0; i < n; i++) {
    const x = rand(-35, 35), z = rand(-45, 4);
    worldFX.spawn(x, groundH(x, z) + rand(0, 3), z, rand(-0.8, 0.8) + 0.6, rand(1.2, 3), rand(-0.8, 0.8), rand(2, 3.5), rand(0.08, 0.16), C(0xffd070), C(0xff3a10), 0.4, 0.3);
  }
  // burning patches at the edges of the field
  if (k > 0.5) for (const f of FIRE_SPOTS) { f.y = groundH(f.x, f.z);
    if (Math.random() < rawDt * 14 * QF) worldFX.spawn(f.x + rand(-2.5, 2.5), f.y + 0.2, f.z + rand(-2.5, 2.5), rand(-0.3, 0.3), rand(1.5, 3.5), rand(-0.3, 0.3), rand(0.5, 1.0), rand(0.6, 1.2), C(0xfff0a0), C(0xff2a00), 1.5, 1.2);
    if (Math.random() < rawDt * 5 * PQ) puff(f.x + rand(-1.6, 1.6), f.y + 0.3, f.z + rand(-1.6, 1.6), rand(0.3, 0.9), rand(1.6, 3), rand(-0.3, 0.3), { life: rand(2.6, 4.2), s0: 0.35, s1: rand(0.6, 1.2), grow: 0.8, drag: 0.25, rise: 0.4, heat: 1.1, cool: 0.9, kind: SMOKE.soot, tear: 0.2, thin: 0.25 });
  }
}

/* ======================= Boss fire pillars (block them with the ward!) ======================= */
const pillars = [];
let pillarT = 6;
function spawnPillarWave(boss) {
  const spots = [PLAYER_POS.clone()];
  for (let i = 0; i < 3; i++) { const a = rand(-1, 1), r = rand(4, 12); spots.push(new THREE.Vector3(Math.sin(a) * r, 0, -Math.cos(a) * r)); }
  for (const p of spots) {
    p.y = groundH(p.x, p.z);
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.7, 2.3, 40), warnMat.clone()); ring.rotation.x = -Math.PI / 2; ring.position.set(p.x, p.y + 0.07, p.z); scene.add(ring);
    spawnSigil(p.clone().setY(p.y + 0.09), AXIS_Y, 2.4, 1, 1.0, { open: 0.3, out: 0.15, spin: 3 }); pillars.push({ p, ring, t: 0, warn: 1.4 });
  }
  flashMsg = '🔥 火柱來襲！開護盾擋住！'; flashMsgUntil = performance.now() + 1600;
}
function updatePillars(dt) {
  if (bossRef && bossRef.alive && !bossRef.def.vast && MOOD.k > 0.5) {
    pillarT -= dt;
    if (pillarT <= 0) { spawnPillarWave(bossRef); pillarT = (bossRef.hp < bossRef.maxHp * 0.5 ? 5.5 : 8) + rand(0, 2); }
  }
  for (let i = pillars.length - 1; i >= 0; i--) {
    const f = pillars[i]; f.t += dt;
    if (f.t < f.warn) { f.ring.material.opacity = 0.35 + 0.35 * Math.sin(f.t * 16); f.ring.scale.setScalar(1 - 0.25 * f.t / f.warn); continue; }
    pillars.splice(i, 1); scene.remove(f.ring); f.ring.material.dispose();   // eruption
    const near = f.p.distanceTo(PLAYER_POS) < 5, pal = PAL.fire;
    for (let i = 0, n = (near ? 16 : 64) * PQ; i < n; i++) {   // many small lumps that thin out towards the top read as one tall column
      const a = rand(0, 6.28), k = i / n, w = near ? 1 : 0.35 + 0.65 * (1 - k); puff(f.p.x + Math.cos(a) * 0.7 * w, f.p.y + 0.2, f.p.z + Math.sin(a) * 0.7 * w, Math.cos(a) * (near ? 7 : 1.5 * w), near ? 1.5 : 44 * (0.1 + k), Math.sin(a) * (near ? 7 : 1.5 * w),
        { life: near ? rand(0.4, 0.8) : rand(0.45, 0.85), s0: 0.25, s1: near ? rand(0.22, 0.4) : rand(0.36, 0.72) * (0.6 + 0.5 * w), grow: 5, drag: near ? 5 : 2.9, rise: near ? 0.4 : 5, heat: near ? 0 : 1.4, cool: rand(0.5, 0.9), kind: near ? SMOKE.earth : SMOKE.soot, tear: near ? 0.1 : 0.22, thin: near ? 0.3 : 0, str: near ? 0 : 0.11 });
    }
    if (!near) { dustRing(f.p.x, f.p.z, 4, SMOKE.earth, 22); shockFront(f.p, 14, 0.4); }
    spawnCracks(f.p.x, f.p.z, 3.4, pal, 4); flash(f.p.clone().setY(f.p.y + 2), near ? 8 : 160, 0.5, 0xff7a30, near ? 16 : 34);
    if (Math.hypot(f.p.x - PLAYER_POS.x, f.p.z - PLAYER_POS.z) < 2.3 && fly.h < 6) hurtPlayer(14, null);
    damageStructures(f.p.clone().setY(f.p.y + 1), 1.5, 0.8); addShake(0.4, f.p); heard(f.p, () => sfxBoom(0.8));
  }
}
function resetBossArena() {
  MOOD.target = 0; MOOD.k = 0; pillarT = 6;
  for (const f of pillars) { scene.remove(f.ring); f.ring.material.dispose(); }
  pillars.length = 0;
}

/* ======================= 💥 Giant explosion ======================= */
function spawnDome(pos, R) { pos.y = groundH(pos.x, pos.z); damageStructures(pos, R * 0.6, 2.2); bigHit(pos, R * 0.72, 'fire', flatDir(PLAYER_POS, pos)); }
