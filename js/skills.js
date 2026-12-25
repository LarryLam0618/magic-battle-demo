/* ======================= Extra skills: lightning, ward, stone wall, frost ======================= */
const THUNDER = { id: 'thunder', name: '雷', icon: '⚡', color: 0xb9a6ff };
const FROST = { id: 'frost', name: '冰', icon: '❄️', color: 0xbfefff };
const SKILLS = [
  { key: 'thunder', kb: 'G', icon: '⚡', name: '雷擊', keys: 'G／輕按左鍵', gesture: '右手食指指住再一揮', cost: 6, cd: 0.45 },
  { key: 'ward', kb: '右鍵', icon: '🛡️', name: '護盾', keys: '按住右鍵', gesture: '左手五指全開（包括拇指）', cost: 12, cd: 0 },
  { key: 'wall', kb: 'F', icon: '🧱', name: '石牆', keys: 'F', gesture: '雙手一齊向下壓', cost: 20, cd: 4 },
  { key: 'frost', kb: 'E', icon: '❄️', name: '冰霜', keys: '按住 E', gesture: '右手爪形', cost: 14, cd: 0 },
  { key: 'slash', kb: 'Q', icon: '🗡️', name: '墨刃', keys: '按住 Q 寫一筆，放開再撳寫下一筆', gesture: '右手劍指（食指＋中指）喺空中寫字', cost: 10, cd: 0.6 },
  { key: 'sky', kb: 'T', icon: '🌩️', name: '天雷', keys: 'T', gesture: '右手食指指天，再向下一劈', cost: 30, cd: 6 },
  { key: 'hound', kb: 'R', icon: '🐕', name: '神犬', keys: 'R', gesture: '狗仔手勢：食指同尾指豎起，中指、無名指同拇指掂埋', cost: 40, cd: 14 },
  { key: 'dodge', kb: 'Shift', icon: '💨', name: '閃避', keys: 'WASD 走位・Shift 閃避', gesture: '前傾行前、後仰行後、側身行兩邊，快速側身閃避', cost: 0, cd: 1.2 },
  { key: 'fly', kb: 'X', icon: '🕊️', name: '飛行', keys: '按住 X', gesture: '掌心向上，手指打橫，好似拎起嘢咁；停定就一路升，收返隻手就滑翔落嚟', cost: 1, cd: 0 },
  { key: 'hop', kb: 'Z', icon: '🖌️', name: '瞬移', keys: '按住 Z 揀位，放手就到', gesture: '右手拇指同食指掂埋、其餘三指豎起（👌）揀位，放開就到', cost: 14, cd: 3 },
  { key: 'gate', kb: 'B', icon: '🚪', name: '傳送門', keys: 'B', gesture: '雙手都做 👌，好似揸住幅畫咁向兩邊拉開', cost: 24, cd: 9 },
  { key: 'blank', kb: 'H', icon: '⚪', name: '留白', keys: 'H', gesture: '雙手張開、掌心相對，好似抱住個波，停一停', cost: 60, cd: 22 },
];
const skillCd = { thunder: 0, ward: 0, wall: 0, frost: 0, slash: 0, sky: 0, hound: 0, dodge: 0, fly: 0, hop: 0, gate: 0, blank: 0 };
$('skills').innerHTML = SKILLS.map((s) => `<div class="sk" data-k="${s.key}" title="${s.gesture}｜${s.keys}"><span>${icon(s.key)}</span><i></i><b>${s.kb}</b><small>${s.name}</small></div>`).join('');
const skDivs = Object.fromEntries([...document.querySelectorAll('.sk')].map((d) => [d.dataset.k, d]));
// a dry crack that tears into three, the body of the thunder under it, and a tail that rolls away
function sfxThunder(g = 1) { if (!actx) return; for (let i = 0; i < 4; i++) noise(rand(0.02, 0.05), 'highpass', rand(2200, 4200), rand(6000, 9500), 0.5 * g * (1 - i * 0.16), 1.2, i * rand(0.018, 0.04)); noise(0.16, 'bandpass', 1900, 320, 0.5 * g, 0.7, 0.01); noise(0.55, 'lowpass', 900, 70, 0.5 * g, 1, 0.02); tone('sine', 96, 30, 0.42, 0.42 * g, 0.01); noise(1.3, 'lowpass', 260, 45, 0.24 * g, 1, 0.18); for (let i = 0; i < 5; i++) noise(0.018, 'bandpass', rand(3500, 7000), 2600, 0.12 * g, 4, 0.12 + i * rand(0.03, 0.07)); }
function sfxShield() { if (!actx) return; tone('sine', 880, 1320, 0.15, 0.12); tone('triangle', 440, 660, 0.2, 0.08, 0.03); }
function sfxRumble() { if (!actx) return; noise(0.9, 'lowpass', 400, 60, 0.6); tone('sine', 60, 30, 0.8, 0.35); }

// helper: the hittable under the crosshair (same gentle aim assist as normal casting)
function getAimHit() {
  camera.updateMatrixWorld(true); raycaster.setFromCamera({ x: 0, y: 0 }, camera);
  const ray = raycaster.ray; let best = Infinity, hit = null;
  for (const h of hittables) {
    if (!h.alive || h.isScarecrow || h.dull) continue;
    _sph.set(h.center(tmpC), h.radius * 1.5 + 0.35 + 0.9 * fly.k);
    if (ray.intersectSphere(_sph, _hitPt)) { const d = _hitPt.distanceTo(ray.origin); if (d < best && d > 2 && d < 70) { best = d; hit = h; } }
  }
  return hit;
}
const spellOrigin = () => orb.getWorldPosition(new THREE.Vector3());

/* ---- 🛡️ ward: a hex barrier in front of the caster that blocks hits while held ---- */
const wardMat = new THREE.ShaderMaterial({
  uniforms: { uTime: { value: 0 }, uK: { value: 0 }, uHit: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `uniform float uTime, uK, uHit; varying vec2 vUv;
    vec2 cell(vec2 p) { const vec2 s = vec2(1.0, 1.7320508); vec4 h = vec4(floor(p / s) + 0.5, floor((p - vec2(0.5, 0.8660254)) / s) + 0.5), d = vec4(p - h.xy * s, p - (h.zw - 0.5) * s - vec2(1.0, 1.7320508)); return dot(d.xy, d.xy) < dot(d.zw, d.zw) ? d.xy : d.zw; }
    void main(){
      vec2 p = (vUv - 0.5) * 2.0; float r = length(p); if (r > 1.0) discard;
      vec2 h = abs(cell(p * 4.5)); float e = max(h.x, dot(h, vec2(0.5, 0.8660254))), line = smoothstep(0.455, 0.49, e);   // thin honeycomb
      float band = fract(uTime * 0.35), sweep = exp(-pow((p.y * 0.5 + p.x * 0.25 + 0.75 - band * 1.6) * 7.0, 2.0));      // a glint slides over the glass
      float ripple = exp(-pow((r - (1.0 - uHit) * 1.1) * 9.0, 2.0)) * uHit;                                                // a hit rings outwards
      float rim = pow(r, 7.0), a = (0.035 + rim * 0.75 + line * (0.05 + rim * 0.25 + sweep * 0.55 + uHit * 0.5) + sweep * 0.1) * uK + ripple * 1.1 + uHit * (1.0 - r) * 0.35;
      gl_FragColor = vec4(mix(vec3(0.28, 0.62, 1.0), vec3(0.85, 0.96, 1.0), clamp(a * 1.1, 0.0, 1.0)) * a * 1.3, a);
    }`,
});
const wardGeo = new THREE.RingGeometry(0.001, 1.25, 64, 10); for (let i = 0, p = wardGeo.attributes.position; i < p.count; i++) p.setZ(i, 0.42 * (1 - (p.getX(i) ** 2 + p.getY(i) ** 2) / 1.5625));   // curved like a lens, bulging towards the enemy
const wardMesh = new THREE.Mesh(wardGeo, wardMat);
const wardCircle = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 2.8), makeCircleMat());
const wardGroup = new THREE.Group(); wardGroup.add(wardMesh, wardCircle); wardGroup.visible = false; charRoot.add(wardGroup);
const ward = { k: 0, hit: 0, hand: false, key: false, mouse: false };
function wardBlocks() { return ward.k > 0.6; }
function blockHit(src) {
  ward.hit = 1; player.mp = Math.max(0, player.mp - 3); sfxShield();
  const p = wardMesh.getWorldPosition(new THREE.Vector3());
  for (let i = 0; i < 24; i++) { tmpV.randomDirection(); worldFX.spawn(p.x, p.y, p.z, tmpV.x * 5, tmpV.y * 5, tmpV.z * 5, rand(0.2, 0.4), rand(0.12, 0.25), C(0xffffff), C(0x5fd4ff), 0, 3); }
  popup('格擋！', p.clone().add(tmpV.set(0, 0.6, 0)), false);
  if (src && src.body) { const c = src.center(tmpC); const out = tmpB.set(c.x - PLAYER_POS.x, 0, c.z - PLAYER_POS.z).normalize(); impulse(src.body, out.x * 6, 2, out.z * 6); src.stun = Math.max(src.stun, 0.5); }
}
function updateWard(rawDt, now) {
  const want = inGame() && !player.dead && (ward.hand || ward.key || ward.mouse) && player.mp > 1;
  ward.k += ((want ? 1 : 0) - ward.k) * Math.min(1, rawDt * 10);
  if (want) player.mp = Math.max(0, player.mp - SKILLS[1].cost * rawDt);
  ward.hit *= Math.exp(-rawDt * 6);
  wardGroup.visible = ward.k > 0.02;
  const dist = viewMode === 'first' ? 1.6 : 1.3;
  wardGroup.position.set(0.15, 1.25, -dist); wardGroup.rotation.set(0, Math.PI, 0); wardGroup.scale.setScalar(0.4 + 0.6 * easeOut(ward.k));
  wardMat.uniforms.uTime.value = now * 0.001; wardMat.uniforms.uK.value = ward.k; wardMat.uniforms.uHit.value = ward.hit;
  wardCircle.material.opacity = ward.k * 0.45; wardCircle.rotation.z = now * 0.0015;
}

/* ---- 🧱 stone wall: a kinematic Rapier wall that rises at the aim point ---- */
const walls = [];
function raiseWall(source) {
  if (!inGame() || player.dead || skillCd.wall > 0) return false;
  if (player.mp < SKILLS[2].cost) { flashMsg = '💤 魔力不足！'; flashMsgUntil = performance.now() + 700; return false; }
  const aimPt = getAimPoint();
  const flat = new THREE.Vector3(aimPt.x - PLAYER_POS.x, 0, aimPt.z - PLAYER_POS.z); let d = flat.length(); flat.normalize();
  d = clamp(d, 5, 24);
  const c = PLAYER_POS.clone().addScaledVector(flat, d); c.y = groundH(c.x, c.z);
  player.mp -= SKILLS[2].cost; skillCd.wall = SKILLS[2].cd;
  const yaw = Math.atan2(flat.x, flat.z); stoneWall(c, yaw); if (coop.on) mail('wall', c.x, c.z, yaw);
  addShake(0.5, c); charCast(1);
  flashMsg = `🧱 石牆！（${source}）`; flashMsgUntil = performance.now() + 700;
  return true;
}
function stoneWall(c, yaw) {
  const q = new THREE.Quaternion().setFromAxisAngle(AXIS_Y, yaw);
  const W = 8, H = 3.6, T = 1.2;
  const body = physics.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(c.x, c.y - H / 2, c.z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }));
  physics.createCollider(RAPIER.ColliderDesc.cuboid(W / 2, H / 2, T / 2).setFriction(0.8), body);
  const mesh = new THREE.Group(), mat = stoneMat({ heat: 1, strata: 2.1, seam: 0.3, lit: 0xd2a878, mid: 0x946650, sh: 0x4e3246 });   // two staggered rows of basalt columns, tallest in the middle
  for (let i = 0; i < 15; i++) { const back = i > 7, x = back ? -W / 2 + (i - 7.5) * W / 7 : -W / 2 + (i + 0.5) * W / 8, mid = 1 - Math.abs(x) / (W / 2), h = H * (0.72 + mid * 0.34 + (back ? 0.2 : 0) + rand(-0.1, 0.1)), b = stoneMesh(pillarGeos[i % 3], mat);
    b.scale.set(W / 8 * rand(1.02, 1.2), h / 2, rand(0.95, 1.2)); b.rotation.set(rand(-0.05, 0.05), rand(-0.5, 0.5), rand(-0.07, 0.07)); b.position.set(x, 0, back ? 0.42 : -0.32); b.userData = { y: -H / 2 + h / 2 - 0.15, h, d: Math.abs(x) * 0.035 + rand(0, 0.03) }; b.receiveShadow = false; mesh.add(b); }
  for (let i = 0; i < 9; i++) for (const k of [-1, 1]) { const x = -W / 2 + (i + 0.5) * W / 9 + rand(-0.2, 0.2), p = new THREE.Vector3(x, 0, k * 1.15).applyQuaternion(q).add(c); addSlab(p.x, p.z, new THREE.Vector3(k, 0, 0).applyQuaternion(q), rand(0.5, 0.95), rand(0.45, 0.7), rand(0.7, 1), Math.abs(x) * 0.035, 6.6); dustKick(p.x, p.z, 0.6, 1); }
  mesh.quaternion.copy(q); scene.add(mesh);
  walls.push({ body, mesh, mat, c, H, W, T, yaw, q, t: 0, life: 7 });
  spawnRing(c.clone().setY(c.y + 0.1), AXIS_Y, 6, 0.4, 0xd8b080);
  impactEarth(c.clone().setY(c.y + 0.2), 1.2, true);
  sfxRumble();
}
function updateWalls(dt) {
  for (let i = walls.length - 1; i >= 0; i--) {
    const w = walls[i]; w.t += dt;
    const up = easeOut(Math.min(w.t / 0.35, 1)), down = w.t > w.life - 0.6 ? Math.min(1, (w.t - (w.life - 0.6)) / 0.6) : 0;
    const y = w.c.y - w.H / 2 + w.H * up * (1 - down) - 0.05;
    w.body.setNextKinematicTranslation({ x: w.c.x, y, z: w.c.z });
    w.mesh.position.set(w.c.x, w.c.y + w.H / 2 - 0.05, w.c.z); for (const b of w.mesh.children) { const u = b.userData; b.position.y = u.y - (u.h + 0.4) * (1 - easeBack((w.t - u.d) / 0.2) * (w.t > u.d ? 1 : 0) * (1 - down * down)); } w.mat.uniforms.uHeat.value = Math.max(0.12, 1 - w.t * 0.9);
    if (w.t < 0.35 && Math.random() < 0.6) mistFX.spawn(w.c.x + rand(-4, 4), w.c.y + 0.3, w.c.z + rand(-1, 1), rand(-1, 1), rand(0.5, 2), rand(-1, 1), 1.2, rand(1, 2), C(0xcdb48c), C(0xe0d2b8), 0, 2, 1.5, 0.45);
    if (w.t >= w.life) { physics.removeRigidBody(w.body); scene.remove(w.mesh); w.mat.dispose(); walls.splice(i, 1); }
  }
}
// bolts (water / fire / wind) stop against a wall
function hitsWall(p, r) {
  for (const w of walls) {
    tmpA.copy(p).sub(w.mesh.position).applyQuaternion(tmpQ.copy(w.q).invert());
    if (Math.abs(tmpA.x) < w.W / 2 + r && Math.abs(tmpA.y) < w.H / 2 + r && Math.abs(tmpA.z) < w.T / 2 + r) return true;
  }
  return false;
}
const tmpQ = new THREE.Quaternion();

/* ---- ❄️ frost: hold to spray a freezing cone; slows, then freezes monsters solid ---- */
const frost = { hand: false, key: false, active: false, sfxT: 0, k: 0, iceT: 0, beam: null, sigil: null };
const iceBlockMat = new THREE.MeshToonMaterial({ color: 0xbfe8ff, gradientMap: paintRamp, transparent: true, opacity: 0.55, emissive: 0x2a5a80, emissiveIntensity: 0.4 });
function updateFrost(dt, rawDt) {
  const want = inGame() && !player.dead && !cast && (frost.hand || frost.key) && player.mp > 1;
  frost.active = want; frost.k += ((want ? 1 : 0) - frost.k) * Math.min(1, rawDt * 9);
  if (!frost.beam) { frost.beam = makeComet(PAL.frost, { len: 8.5, wob: 0.55, rough: 0.95, stripe: 0.2, heat: 0.05 }); frost.sigil = new Sigil(0, 1); frost.sigil.setElem(0, PAL.frost); scene.add(frost.beam.group); }
  frost.beam.group.visible = frost.k > 0.03;
  if (frost.k > 0.03) {   // a roaring column of cold out of a circle at the palm
    const o = spellOrigin(), d = aimFwd(tmpV2), w = 0.62 * frost.k * (1 + 0.08 * Math.sin(performance.now() * 0.04));
    frost.beam.group.position.copy(o).addScaledVector(d, 0.4 + 8.2 * w); frost.beam.group.quaternion.copy(aimQ(d)); frost.beam.group.scale.set(w, w, w * 1.15); frost.beam.update(rawDt * 1.6);
    frost.sigil.group.position.copy(o).addScaledVector(d, 0.45); frost.sigil.group.quaternion.setFromUnitVectors(AXIS_Z, tmpA.copy(d).negate()); frost.sigil.group.scale.setScalar(0.6 * frost.k);
  }
  frost.sigil.update(rawDt, frost.k, frost.k, 6);
  if (!want) return;
  player.mp = Math.max(0, player.mp - SKILLS[3].cost * rawDt);
  const start = spellOrigin(); camera.getWorldDirection(_camFwd);
  const dir = _camFwd.clone(); dir.y = clamp(dir.y, -0.25, 0.25); dir.normalize();
  for (let i = 0; i < Math.round(10 * QF + 4); i++) {
    const v = dir.clone().add(tmpV.randomDirection().multiplyScalar(0.28)).normalize().multiplyScalar(rand(9, 15));
    worldFX.spawn(start.x, start.y, start.z, v.x, v.y, v.z, rand(0.5, 0.8), rand(0.1, 0.25), C(0xffffff), C(0x8fdcff), -1, 1.5);
  }
  if (Math.random() < 0.7) { const v = dir.clone().multiplyScalar(rand(4, 7)); mistFX.spawn(start.x, start.y, start.z, v.x + rand(-1, 1), v.y + rand(-0.5, 0.5), v.z + rand(-1, 1), rand(0.8, 1.3), rand(0.8, 1.5), C(0xe8f8ff), C(0xffffff), 0, 1.5, 2, 0.35); }
  frost.sfxT -= rawDt; if (frost.sfxT <= 0 && actx) { frost.sfxT = 0.25; noise(0.3, 'highpass', 4000, 7000, 0.08, 1); }
  if (dt <= 0) return;
  frost.iceT -= dt; if (frost.iceT <= 0) { frost.iceT = 0.09; const r = rand(2.5, 10), g = start.clone().addScaledVector(dir, r).add(tmpA.set(rand(-1, 1) * r * 0.22, 0, rand(-0.5, 0.5))); g.y = groundH(g.x, g.z); spawnSpikes(g, AXIS_Y, 0.06, 5, PAL.frost.core, PAL.frost.body); }
  for (const m of foe.alive ? foe.parts : rival.alive ? [rival] : monsters) {
    if (!m.alive) continue;
    const c = m.center(tmpC), v = tmpA.subVectors(c, start), dist = v.length();
    if (dist > 11 || v.normalize().dot(dir) < Math.cos(0.5)) continue;
    m.slowT = 0.35; m.chill = (m.chill || 0) + dt * (m.def.boss ? 0.25 : 0.75);
    if (Math.random() < dt * 3) damageTarget(m, FROST, 3, dir, 0, c.clone(), true);   // ~9 dps
    if (m.chill >= 1 && !(m.frozenT > 0)) freezeMonster(m);
  }
}
function freezeMonster(m) {
  if (m.numb) { m.numb(); return; }
  m.chill = 0; m.frozenT = m.def.boss ? 1.2 : 2.6;
  if (!m.ice) { m.ice = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), iceBlockMat); m.group.add(m.ice); }
  m.ice.scale.set(m.radius * 1.3, m.def.height * 0.6, m.radius * 1.3); m.ice.visible = true;
  const c = m.center(new THREE.Vector3());
  for (let i = 0; i < 20; i++) { tmpV.randomDirection(); worldFX.spawn(c.x, c.y, c.z, tmpV.x * 3, tmpV.y * 3, tmpV.z * 3, rand(0.3, 0.6), rand(0.15, 0.3), C(0xffffff), C(0xbfefff), -3, 2); }
  popup('凍結！', c.clone().add(tmpV.set(0, 1, 0)), false, 'weak'); sfxShield();
}

/* ---- hand-shape bookkeeping ---- */
const handTrack = { casterHist: [], selHist: [], lastWall: 0, lastFlick: 0 };
function trackBothHandsDown(now, casterY, selY) {
  const push = (arr, y) => { if (y != null) arr.push({ t: now, y }); while (arr.length && now - arr[0].t > 400) arr.shift(); };   // fast hands blur and drop out for a look: go on with the others
  push(handTrack.casterHist, casterY); push(handTrack.selHist, selY);
  const drop = (arr) => arr.length > 2 ? arr[arr.length - 1].y - Math.min(...arr.map((h) => h.y)) : 0;
  if (drop(handTrack.casterHist) > 0.12 && drop(handTrack.selHist) > 0.12 && now - handTrack.lastWall > 1200) {
    handTrack.lastWall = now; handTrack.casterHist.length = 0; handTrack.selHist.length = 0;
    askFor('wall', '🧱 石牆', () => raiseWall('雙手下壓'));
  }
}
function updateSkills(dt, rawDt, now) {
  grantWish(now);
  for (const k in skillCd) skillCd[k] = Math.max(0, skillCd[k] - rawDt);
  updateZaps(rawDt); updateWard(rawDt, now); updateWalls(dt); updateFrost(dt, rawDt);
  for (const s of SKILLS) {
    const d = skDivs[s.key], cd = skillCd[s.key];
    d.classList.toggle('on', (s.key === 'ward' && ward.k > 0.5) || (s.key === 'frost' && frost.active) || (s.key === 'fly' && fly.h > 0.1) || (s.key === 'hop' && hop.on) || (s.key === 'gate' && gateOn()));
    d.classList.toggle('low', player.mp < s.cost);
    d.style.setProperty('--cd', s.cd ? (cd / s.cd).toFixed(3) : 0);
  }
}

/* ======================= Destructible ruins (Rapier: fixed blocks that come loose and collapse) ======================= */
const structures = [];
// one block of old masonry: worn corners, a chipped edge, no two faces quite flat
const blockGeo = (() => { const g = new THREE.BoxGeometry(1, 1, 1, 3, 3, 3), p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const kx = Math.round(v.x * 6) + 5, ky = Math.round(v.y * 6) + 5, kz = Math.round(v.z * 6) + 5, e = (Math.abs(v.x) > 0.49) + (Math.abs(v.y) > 0.49) + (Math.abs(v.z) > 0.49), w = (e > 1 ? 0.028 * e : 0.012) * (0.4 + 1.4 * hash2(kx * 3.1 + ky, kz * 5.7 + ky * 2)); v.multiplyScalar(1 - w); p.setXYZ(i, v.x, v.y, v.z); } const f = g.toNonIndexed(); f.computeVertexNormals(); return f; })();
const ruinCols = [C(0xd8d2e6), C(0xb4aec8), C(0x918ca8), C(0xc9b7ae)];
// every block is one instance of a single mesh, so the ruins cost one draw (plus one for shadows)
const RUIN_MAX = 320;
const ruinMesh = new THREE.InstancedMesh(blockGeo, paint(toon(0xffffff), { scale: 0.34, relief: 0.6, vary: 0.45, color: `vec3 k = c; ${ROCK_GLSL} c *= 0.35 + k * 1.15;` }), RUIN_MAX);
ruinMesh.castShadow = true; ruinMesh.receiveShadow = true; ruinMesh.frustumCulled = false; ruinMesh.count = 0;
ruinMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(ruinMesh);
const heaps = [ruinMesh];   // one instanced mesh for every kind of thing that can be broken; places add their own (see town.js)
const syncBlock = (b) => { b.mesh.updateMatrix(); b.im.setMatrixAt(b.idx, b.mesh.matrix); b.im.instanceMatrix.needsUpdate = true; };
const quatY = (yaw) => ({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) });
// o: im (what it is drawn with), scale (its size there, when not the size of the block), col, light (how heavy), lamp: a flame inside
function addBlock(st, x, y, z, sx, sy, sz, yaw, o = {}) {
  const im = o.im || ruinMesh;
  const body = physics.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(x, y, z).setRotation(quatY(yaw)).setCcdEnabled(true));
  physics.createCollider(RAPIER.ColliderDesc.cuboid(sx / 2, sy / 2, sz / 2).setDensity(o.light || 2.2).setFriction(0.8).setRestitution(0.05), body);
  if (im.count >= im.instanceMatrix.count) { physics.removeRigidBody(body); return; }
  const mesh = new THREE.Object3D();      // transform holder; drawn as an instance of its heap
  if (o.scale) mesh.scale.set(...o.scale); else mesh.scale.set(sx, sy, sz); mesh.position.set(x, y, z); mesh.rotation.y = yaw;
  const b = { body, mesh, im, lamp: o.lamp, idx: im.count++, loose: false, gone: false, half: o.half || Math.max(sx, sy, sz) / 2, hitSet: null }; im.visible = true;
  im.setColorAt(b.idx, o.col || ruinCols[Math.floor(Math.random() * 4)]); im.instanceColor.needsUpdate = true;
  if (o.light) body.setLinearDamping(o.damp || 0.1);
  syncBlock(b); st.blocks.push(b); return b;
}
function buildTower(cx, cz, r, layers) {
  const st = { cx, cz, cy: groundH(cx, cz), radius: r + 1.5, blocks: [] };
  const n = 10, w = 2 * Math.PI * r / n * 0.97, h = 0.7, base = st.cy - 0.1;
  for (let i = 0; i < layers; i++) for (let k = 0; k < n; k++) {
    const a = (k + (i % 2) * 0.5) / n * Math.PI * 2;
    const top = layers - Math.floor(fbm(a * 1.3 + cx, 2.2) * 5);            // ruined, ragged top
    if (i >= top || (i > 2 && k === 3 && i < 5)) continue;                    // plus a doorway-like gap
    addBlock(st, cx + Math.cos(a) * r, base + h / 2 + i * h, cz + Math.sin(a) * r, w, h * 0.98, 0.75, -a + Math.PI / 2);
  }
  structures.push(st);
}
function buildWall(cx, cz, len, rows, yaw) {
  const st = { cx, cz, cy: groundH(cx, cz), radius: len / 2 + 1.5, blocks: [] };
  const bw = 1.25, bh = 0.62, cols = Math.round(len / bw), dx = Math.cos(yaw), dz = -Math.sin(yaw);
  for (let i = 0; i < rows; i++) for (let k = 0; k < cols; k++) {
    const top = rows - Math.floor(fbm(k * 0.4 + cx, 5.1) * 4);
    if (i >= top) continue;
    const off = -len / 2 + bw / 2 + k * bw + (i % 2 ? bw / 2 : 0);
    if (off > len / 2) continue;
    addBlock(st, cx + dx * off, groundH(cx, cz) - 0.05 + bh / 2 + i * bh, cz + dz * off, bw * 0.97, bh * 0.98, 0.8, yaw);
  }
  structures.push(st);
}
MEADOW.ruins = () => { buildTower(-17, -24, 1.7, 11); buildTower(19, -31, 1.5, 9); if (QF > 0.6) { buildWall(-29, -40, 9, 6, 0.5); buildWall(30, -16, 7, 5, -0.7); } };
MEADOW.map.foot(-17, -24, 3.2, 0.8); MEADOW.map.foot(19, -31, 2.9, 0.8); if (QF > 0.6) for (const [x, z, len, yaw] of [[-29, -40, 9, 0.5], [30, -16, 7, -0.7]]) for (let i = 0; i < 8; i++) { const o = ((i + 0.5) / 8 - 0.5) * len; MEADOW.map.foot(x + Math.cos(yaw) * o, z - Math.sin(yaw) * o, 1.5, 0.5); }
function rebuildRuins() {
  for (const st of structures) for (const b of st.blocks) physics.removeRigidBody(b.body);
  structures.length = 0; for (const im of heaps) { im.count = 0; im.visible = false; } place.now.ruins?.();
}
place.now.ruins();

function loosen(b, ix, iy, iz) {
  if (b.loose) return;
  b.loose = true; b.hitSet = new Set(); if (b.lamp) { b.lamp(b); return; }
  b.body.setBodyType(RAPIER.RigidBodyType.Dynamic, true);
  impulse(b.body, ix, iy, iz);
  b.body.setAngvel({ x: rand(-4, 4), y: rand(-4, 4), z: rand(-4, 4) }, true);
}
// knock blocks loose around a point; whatever was resting on them comes down too
function damageStructures(pos, radius, power) {
  let any = false;
  for (const st of structures) {
    if (Math.hypot(pos.x - st.cx, pos.z - st.cz) > st.radius + radius + 1) continue;
    let minY = Infinity;
    for (const b of st.blocks) {
      if (b.loose) continue;
      const p = b.body.translation(), d = Math.hypot(p.x - pos.x, p.y - pos.y, p.z - pos.z);
      if (d < radius + b.half) {
        const k = (power * 7 + 2) / Math.max(0.6, d);
        loosen(b, (p.x - pos.x) * k * 0.4, 2 + power * 3, (p.z - pos.z) * k * 0.4); minY = Math.min(minY, p.y); any = true;
      }
    }
    if (minY < Infinity) for (const b of st.blocks) {
      if (b.loose) continue;
      const p = b.body.translation();
      if (p.y > minY - 0.1 && Math.hypot(p.x - pos.x, p.z - pos.z) < radius + 1.4) loosen(b, rand(-1, 1), 0, rand(-1, 1));   // only what sat on the broken part falls
    }
  }
  if (any && place.now.crash) { place.now.crash(pos); return any; }
  if (any) { sfxRumble(); addShake(0.35, pos); for (let i = 0; i < 12; i++) mistFX.spawn(pos.x + rand(-1.5, 1.5), pos.y + rand(-1, 1), pos.z + rand(-1.5, 1.5), rand(-1, 1), rand(0.3, 1.5), rand(-1, 1), rand(1.2, 2), rand(1, 2), C(0xd8ccb0), C(0xe8e0d0), -0.2, 1.5, 1.6, 0.45); }
  return any;
}
// does a moving sphere touch an intact block?
function hitsStructure(pos, r) {
  for (const st of structures) {
    if (Math.hypot(pos.x - st.cx, pos.z - st.cz) > st.radius + r + 1) continue;
    for (const b of st.blocks) { if (b.loose) continue; const p = b.body.translation(); if (Math.hypot(p.x - pos.x, p.y - pos.y, p.z - pos.z) < b.half + r * 0.8) return true; }
  }
  return false;
}
function updateStructures() {
  for (const st of structures) for (const b of st.blocks) {
    if (!b.loose || b.gone) continue;
    const p = b.body.translation(), q = b.body.rotation(), v = b.body.linvel();
    b.mesh.position.set(p.x, p.y, p.z); b.mesh.quaternion.set(q.x, q.y, q.z, q.w); syncBlock(b);
    if (Math.hypot(v.x, v.y, v.z) > 5) {   // falling stone hurts monsters
      for (const m of monsters) {
        if (!m.alive || b.hitSet.has(m)) continue;
        const c = m.center(tmpC);
        if (Math.hypot(c.x - p.x, c.y - p.y, c.z - p.z) < m.radius + b.half + 0.3) { b.hitSet.add(m); damageTarget(m, ELEMS[2], 12, tmpB.set(v.x, 0, v.z).normalize(), 3, c.clone()); }
      }
    }
  }
}
