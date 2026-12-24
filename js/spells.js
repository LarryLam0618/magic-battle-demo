/* ======================= Physics (Rapier) ======================= */
await RAPIER.init();
const physics = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
// collision groups (membership << 16 | filter): rocks and debris never collide with the player's own body
const GROUP_PLAYER = 0x0002ffff, GROUP_ROCK = 0x0004fffc, GROUP_MONSTER = 0x0001ffff;   // rocks pass through monsters physically; hits are detected by sweep instead
const PLAYER_POS = new THREE.Vector3(0, groundH(0, 0), 0);
let playerBody = null, floorBody = null;   // kinematic: follows the player's strafe
// ground collider: a triangle mesh following the same rise and fall as the visible ground, laid again for every place
function layFloor() {
  if (floorBody) physics.removeCollider(floorBody, true);
  const R = 72, N = 72, verts = [], idx = [];
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
    const x = -R + 2 * R * i / N, z = -R + 2 * R * j / N; verts.push(x, groundH(x, z), z);
  }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; idx.push(a, c, b, b, c, d);
  }
  floorBody = physics.createCollider(RAPIER.ColliderDesc.trimesh(new Float32Array(verts), new Uint32Array(idx)).setFriction(0.9).setRestitution(0.15));
}
layFloor();
{
  // the player: monsters press up against this instead of walking through
  playerBody = physics.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, PLAYER_POS.y + 1.1, 0));
  physics.createCollider(RAPIER.ColliderDesc.capsule(0.5, 0.6).setCollisionGroups(GROUP_PLAYER), playerBody);
}
const physObjs = [];
function addPhysObj(body, mesh, life, extra = {}) { const o = { body, mesh, life, maxLife: life, ...extra }; physObjs.push(o); scene.add(mesh); return o; }
function removePhysObj(i) { const o = physObjs[i]; if (o.onRemove) o.onRemove(); physics.removeRigidBody(o.body); scene.remove(o.mesh); physObjs.splice(i, 1); }
const iceMat = toon(0xa8d8ff, { emissive: 0x1a4c94, emissiveIntensity: 0.8 });
function impulse(body, x, y, z) { const m = body.mass(); body.applyImpulse({ x: x * m, y: y * m, z: z * m }, true); }
function spawnDebris(pos, n, power, mat = rockMat, sizeMul = 1) {
  for (let i = 0; i < n; i++) {
    if (physObjs.length > 110) break;
    const s = rand(0.07, 0.2) * sizeMul;
    const body = physics.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(pos.x + rand(-0.3, 0.3), pos.y + rand(0.1, 0.5), pos.z + rand(-0.3, 0.3)).setAngularDamping(0.4));
    physics.createCollider(RAPIER.ColliderDesc.ball(s).setDensity(2).setRestitution(0.35).setFriction(0.8).setCollisionGroups(GROUP_ROCK), body);
    const d = tmpV.randomDirection(); d.y = Math.abs(d.y) + 0.5;
    impulse(body, d.x * rand(2, 6) * power, d.y * rand(3, 7) * power, d.z * rand(2, 6) * power);
    body.setAngvel({ x: rand(-12, 12), y: rand(-12, 12), z: rand(-12, 12) }, true);
    const mesh = mat === rockMat ? stoneMesh(anyRock(), Math.random() < 0.5 ? rockMat2 : mat, s > 0.12) : new THREE.Mesh(rockGeo, mat); mesh.scale.setScalar(s); mesh.castShadow = true;
    addPhysObj(body, mesh, rand(2.5, 4), { s });
  }
}
function stepPhysics(dt) {
  if (dt <= 0) return;
  let rem = Math.min(dt, 0.1);
  while (rem > 1e-4) { const h = Math.min(rem, 1 / 60); physics.timestep = h; physics.step(); rem -= h; }
  for (let i = physObjs.length - 1; i >= 0; i--) {
    const o = physObjs[i]; o.life -= dt; turnOf(o);
    const p = o.body.translation(), q = o.body.rotation();
    o.mesh.position.set(p.x, p.y, p.z); o.mesh.quaternion.set(q.x, q.y, q.z, q.w);
    if (o.onUpdate && o.onUpdate(o, dt) === false) { removePhysObj(i); continue; }
    if (o.life < 0.6) o.mesh.scale.setScalar((o.s || 1) * Math.max(0.01, o.life / 0.6));
    if (o.life <= 0 || p.y < -20) removePhysObj(i);
  }
  turnOf(null);
}

/* ======================= Elements & spell tiers ======================= */
const ELEMS = [
  { id: 'water', name: '水', icon: '💧', color: 0x3fb2ff, css: '#3fb2ff', c0: [COL.white, COL.mana, COL.cyan], c1: COL.blue, vig: [0.12, 0.5, 1.2] },
  { id: 'fire', name: '火', icon: '🔥', color: 0xff7a1a, css: '#ff8a2a', c0: [C(0xfff3b0), C(0xffd040), C(0xffa040)], c1: C(0xff2a00), vig: [1.2, 0.35, 0.05] },
  { id: 'earth', name: '土', icon: '🪨', color: 0xd09a5a, css: '#d9a86a', c0: [C(0xf0d9a8), C(0xd09a5a), C(0xb07848)], c1: C(0x5a3a20), vig: [0.8, 0.55, 0.25] },
  { id: 'wind', name: '風', icon: '🌪️', color: 0x9effc8, css: '#9effc8', c0: [C(0xffffff), C(0xd8fff0), C(0x9effc8)], c1: C(0x3fd08a), vig: [0.4, 1.1, 0.7] },
];
const TIER_NAMES = ['初級', '中級', '上級'], TIER_COST = [4, 12, 35], TIER_DMG = [12, 26, 70];
let elem = 0;
$('elems').innerHTML = ELEMS.map((e, i) => `<div class="el" data-i="${i}" style="--c:${e.css}"><span>${icon(e.id)}</span><small>${i + 1}</small></div>`).join('');
const elDivs = [...document.querySelectorAll('.el')];

// one look per element, used for the spell in the hand, the bolts and the homing missiles. Flies toward +Z, head radius 1.
const aimQ = (() => { const m = new THREE.Matrix4(), x = new THREE.Vector3(), y = new THREE.Vector3(), z = new THREE.Vector3(), q = new THREE.Quaternion();
  return (dir) => { z.copy(dir).normalize(); x.crossVectors(AXIS_Y, z); if (x.lengthSq() < 1e-4) x.set(1, 0, 0); x.normalize(); y.crossVectors(z, x); return q.setFromRotationMatrix(m.makeBasis(x, y, z)); }; })();
function elemVisual(i, heat = 0, len = 7) {
  const pal = PAL[ELEM_IDS[i]], group = new THREE.Group();
  if (i === 3) {
    const b = makeBlade(pal, [0.5, -0.5]), h = new THREE.Group(); h.rotation.x = Math.PI / 2; h.scale.set(2.7, 2.0, 1); h.add(b.group); group.add(h);
    return { group, mat: b.mat, setLen() {}, update(dt) { b.update(dt); }, dispose() { b.dispose(); } };
  }
  const c = makeComet(pal, i === 0 ? { len, wob: 0.4, rough: 0.5, stripe: 0.15, heat } : i === 1 ? { len, wob: 0.62, rough: 0.85, heat } : { len: len * 0.75, wob: 0.4, rough: 0.95, heat: heat - 0.1 });
  group.add(c.group); let rock = null;
  if (i === 2) { c.group.position.z = -0.75; rock = stoneMesh(coreGeo, seamMat); group.add(rock); for (let k = 0; k < 4; k++) { const b = stoneMesh(rockGeos[k % 3], rockMat, false), an = k * 1.57; b.scale.setScalar(0.17 + (k % 2) * 0.08); b.position.set(Math.cos(an) * 1.45, Math.sin(k * 2.1) * 0.5, Math.sin(an) * 1.45); rock.add(b); } }
  return { group, mat: c.mat, setLen(v) { c.mat.uniforms.uLen.value = Math.min(len, v); }, update(dt) { c.update(dt); if (rock) { rock.rotation.x += dt * 9; rock.rotation.y += dt * 5; } }, dispose() { c.dispose(); } };
}
const orbLooks = [0, 1, 2, 3].map((i) => { const v = elemVisual(i, 0.1, 2.6); v.group.visible = false; orb.add(v.group); return v; });
function selectElem(i, src = '') {
  if (i === elem || i < 0 || i > 3) return;
  elem = i; const e = ELEMS[i];
  flashMsg = `${e.icon} ${e.name}系${src ? '（' + src + '）' : ''}`; flashMsgUntil = performance.now() + 900;
  document.documentElement.style.setProperty('--elem', e.css);
  handLight.color.set(e.color);
  sfxSelect();
}

/* ======================= Projectiles (water / fire / wind bolts) ======================= */
const projectiles = [];
function spawnBolt(el, tier, start, aimPt) {
  const dir = aimPt.clone().sub(start).normalize(), i = elIdx(el), pal = PAL[el.id], power = tier === 0 ? 0.4 : 0.95;
  const speed = el.id === 'wind' ? 46 : el.id === 'fire' ? 32 : 36, r = (tier === 0 ? 0.27 : 0.52) * (el.id === 'wind' ? 1.25 : 1);
  const visual = elemVisual(i, 0, tier ? 9 : 7.5); visual.group.position.copy(start); scene.add(visual.group);
  const ribbons = el.id === 'wind' ? [new Ribbon(24, pal.hot, 'core', 0, 0.3)] : [];
  const light = getLight(); if (light) { light.color.set(el.color); light.position.copy(start); light.intensity = 30 + power * 50; }
  projectiles.push({ el, tier, visual, pos: start.clone(), dir, vel: dir.clone().multiplyScalar(speed), speed, r, power,
    life: el.id === 'wind' ? 1.6 : 2.6, age: 0, light, hist: [], dead: false, deadT: 0, ribbons, hitSet: new Set(), spin: rand(0, 6), travelled: 0, prey: preyAhead(start, dir) });
}
function killProjectile(p) { p.dead = true; p.deadT = 0; p.visual.group.visible = false; freeLight(p.light); p.light = null; }

// the burst at the caster's hand: stacked circles down the barrel, a star, ink spikes
function muzzle(el, tier, start, dir) {
  const pal = PAL[el.id], kind = el.id === 'water' ? SMOKE.water : el.id === 'fire' ? SMOKE.soot : SMOKE[el.id], o = start.clone().addScaledVector(dir, 0.35);
  starFlash(o, 0.8 + tier * 0.6, pal, 0.1);
  for (let i = 0, n = 4 + tier * 5; i < n; i++) { const a = rand(0, 6.28), s = rand(0.5, 1.6); puff(o.x, o.y, o.z, dir.x * rand(2, 9) + Math.cos(a) * s, dir.y * 6 + Math.sin(a) * s, dir.z * rand(2, 9) + rand(-1, 1) * s, { life: rand(0.25, 0.5), s0: 0.05, s1: rand(0.1, 0.22) * (1 + tier * 0.4), drag: 6, heat: el.id === 'fire' ? 1 : 0, cool: 0.12, kind, tear: 0.1, thin: el.id === 'water' ? 0 : 0.35, floor: false }); }
  if (tier > 0) { dustRing(PLAYER_POS.x, PLAYER_POS.z, 1.6 + tier * 0.9, SMOKE.earth, 16 + tier * 12); shockFront(PLAYER_POS.clone(), 7 + tier * 6, 0.25 + tier * 0.12); }   // the ground pushes back
  punch(dir, -(0.1 + tier * 0.12), 0.25 + tier * 0.25); FX.center.copy(start).addScaledVector(dir, 14); FX.lines = Math.max(FX.lines, tier * 0.22);
  spawnWave(start.clone().addScaledVector(dir, 0.6), 0.4 + tier * 0.4, 0.45, 0.35); flash(start.clone().addScaledVector(dir, 0.6), 18 + tier * 24, 0.2, el.color);
}

// earth: a real physics boulder thrown on a ballistic arc
function spawnRockShot(start, aimPt, tier) {
  const r = tier === 0 ? 0.32 : 0.62;
  start = start.clone(); start.y = Math.max(start.y, groundH(start.x, start.z) + r + 0.3);   // never spawn inside the ground
  const body = physics.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(start.x, start.y, start.z).setCcdEnabled(true).setAngularDamping(0.3));
  physics.createCollider(RAPIER.ColliderDesc.ball(r).setDensity(3).setRestitution(0.25).setFriction(0.9).setCollisionGroups(GROUP_ROCK), body);
  const flat = new THREE.Vector3(aimPt.x - start.x, 0, aimPt.z - start.z), prey = preyAhead(start, tmpV.subVectors(aimPt, start).normalize()); let d = flat.length(); flat.normalize();
  if (prey) { const q = prey.center(new THREE.Vector3()); d = Math.hypot(q.x - start.x, q.z - start.z); aimPt = q; }   // the arm finds the distance, the aim gives the direction
  const vh = 24, T = Math.max(d / vh, 0.15), vy = (aimPt.y - start.y + 0.5 * 9.81 * T * T) / T;
  body.setLinvel({ x: flat.x * vh, y: vy, z: flat.z * vh }, true);
  body.setAngvel({ x: rand(-8, 8), y: rand(-8, 8), z: rand(-8, 8) }, true);
  const mesh = new THREE.Group(); mesh.add(stoneMesh(coreGeo, seamMat));
  for (let i = 0; i < 5; i++) { const c = stoneMesh(anyRock(), i % 2 ? rockMat : rockMat2, false), a = i * 1.257; c.scale.setScalar(rand(0.18, 0.34)); c.position.set(Math.cos(a) * 1.25, rand(-0.7, 0.7), Math.sin(a) * 1.25); mesh.add(c); }
  mesh.scale.setScalar(r);
  const trail = makeComet(PAL.earth, { len: 5, wob: 0.4, rough: 1, heat: -0.06 }); trail.group.scale.setScalar(r * 1.25); trail.group.position.copy(start); scene.add(trail.group);
  addPhysObj(body, mesh, 4, { s: r, rock: true, tier, trail, prey, power: tier === 0 ? 0.45 : 1, hitSet: new Set(), landed: false, age: 0, onUpdate: rockUpdate, onRemove() { scene.remove(trail.group); trail.dispose(); } });
}
function rockUpdate(o, dt) {
  o.age += dt; if (o.prey && !o.landed && !o.hitSet.size) {   // thrown, not guided: it drifts over sideways, and falls short or long by itself
    const w = o.body.linvel(), q = o.body.translation(), h = Math.hypot(w.x, w.z); if (h < 5 || !bendTo(tmpV.set(w.x / h, 0, w.z / h), tmpV2.set(q.x, q.y, q.z), o.prey, HOMING.turn * h * dt, true)) o.prey = null; else o.body.setLinvel({ x: tmpV.x * h, y: w.y, z: tmpV.z * h }, true);
  }
  const p = o.body.translation(), v = o.body.linvel(), sp = Math.hypot(v.x, v.y, v.z);
  if (o.trail) { const on = !o.landed && !o.hitSet.size && sp > 6; o.trail.group.visible = on; if (on) { o.trail.group.position.set(p.x, p.y, p.z); o.trail.group.quaternion.copy(aimQ(tmpV.set(v.x, v.y, v.z))); o.trail.update(dt); o.trail.mat.uniforms.uLen.value = Math.min(5, o.age * 40); } }
  if (!o.landed && Math.random() < 0.7) mistFX.spawn(p.x, p.y, p.z, rand(-0.3, 0.3), rand(0, 0.3), rand(-0.3, 0.3), 0.6, o.s * 3, C(0xd8c3a0), C(0xd8c3a0), 0, 1, 1.5, 0.25);
  const cur = tmpA.set(p.x, p.y, p.z), prev = o.prev || cur.clone();
  if (sp > 5 && structures.length && hitsStructure(cur, o.s)) damageStructures(cur.clone(), 1.2 + o.s, o.power);
  if (sp > 5) {
    for (const h of hittables) {
      if (!h.alive || o.hitSet.has(h)) continue;
      const c = h.center(tmpC); const rr = o.s + h.radius;
      // swept test: closest distance from the monster to the segment travelled this frame
      const seg = tmpV2.subVectors(cur, prev), L2 = seg.lengthSq();
      const k = L2 > 1e-6 ? clamp(tmpV.subVectors(c, prev).dot(seg) / L2, 0, 1) : 1;
      if (tmpV.copy(prev).addScaledVector(seg, k).distanceToSquared(c) < rr * rr) {
        o.hitSet.add(h);
        const dir = tmpB.set(v.x, 0, v.z).normalize();
        damageTarget(h, ELEMS[2], TIER_DMG[o.tier] * 1.2, dir, o.tier === 0 ? 5 : 9, tmpA.clone());
        impactEarth(tmpA.clone(), o.power * 0.8, false);
        o.body.setLinvel({ x: v.x * 0.4, y: Math.abs(v.y) * 0.3 + 2, z: v.z * 0.4 }, true);
      }
    }
  }
  o.prev = (o.prev || new THREE.Vector3()).set(p.x, p.y, p.z);
  if (!o.landed && o.age > 0.1 && p.y - groundH(p.x, p.z) < o.s + 0.15) {
    o.landed = true;
    impactEarth(new THREE.Vector3(p.x, groundH(p.x, p.z) + 0.1, p.z), o.power, true);
    damageStructures(new THREE.Vector3(p.x, groundH(p.x, p.z) + 0.5, p.z), 1.4, o.power);
    // splash damage around the landing point
    for (const h of hittables) {
      if (!h.alive || o.hitSet.has(h)) continue;
      const d = h.center(tmpC).distanceTo(tmpA.set(p.x, p.y, p.z));
      if (d < 1.6 + h.radius) { o.hitSet.add(h); damageTarget(h, ELEMS[2], TIER_DMG[o.tier] * 0.6, tmpB.subVectors(tmpC, tmpA).setY(0).normalize(), 5, tmpC.clone()); }
    }
  }
}

/* ======================= Impact effects ======================= */
const groundGap = (p) => p.y - groundH(p.x, p.z);
function impactWater(pos, normal, power, groundPt, big) {
  blast(pos.clone(), 0.75 + power * 1.15, 'water', { dir: normal.clone(), calm: !big, light: 0x5fa8d8 });
  for (let i = 0; i < 34 + power * 50; i++) { const d = tmpV.randomDirection(); if (d.dot(normal) < 0) d.reflect(normal); d.lerp(normal, 0.3).normalize(); const sp = rand(3, 11) * (0.6 + power * 0.6); worldFX.spawn(pos.x, pos.y, pos.z, d.x * sp, d.y * sp + 2, d.z * sp, rand(0.5, 1.1), rand(0.03, 0.09), PAL.water.core, PAL.water.body, -15, 0.4); }
  if (groundPt) { spawnRipple(groundPt.x, groundPt.z, 2.2 + power * 1.5); spawnPuddle(groundPt.x, groundPt.z, 1.0 + power * 0.9); }
  if (big) { hitStop = Math.max(hitStop, 0.06); punch(tmpV.copy(normal).negate(), 0.2, 0.4); }
  addShake(0.2 + power * 0.35, pos); heard(pos, () => sfxSplash(power));
}
function impactFire(pos, power, radius) {
  blast(pos.clone(), radius * 0.85, 'fire'); spawnDebris(pos, Math.round(2 + power * 5), power);
  if (power > 0.8) { hitStop = Math.max(hitStop, 0.06); punch(AXIS_Y, 0.22, 0.5); }
  addShake(0.3 + power * 0.4, pos); heard(pos, () => sfxBoom(power));
}
function impactEarth(pos, power, ground) {
  blast(pos.clone(), 0.7 + power * 1.2, 'earth', { calm: power < 0.8, noCrack: !ground }); if (ground) { spawnDebris(pos, Math.round(3 + power * 6), power * 0.9); heave(pos, 0.7 + power * 1.5, Math.round(6 + power * 5), { size: 0.36, life: 1.6 + power }); }
  if (power > 0.8) { if (!ground) hitStop = Math.max(hitStop, 0.06); }
  addShake(0.2 + power * 0.4, pos); heard(pos, () => sfxRock(power));
}
function impactWind(pos, power) {
  const pal = PAL.wind; slashMarks(pos.clone(), 1.3 + power * 1.6, pal, power > 0.6 ? 3 : 2);
  for (let i = 0, n = (5 + power * 7) * PQ; i < n; i++) { const a = rand(0, 6.28), v = rand(3, 8); puff(pos.x, pos.y, pos.z, Math.cos(a) * v, rand(-1, 3), Math.sin(a) * v, { life: rand(0.35, 0.7), s0: 0.08, s1: rand(0.2, 0.42) * (0.8 + power * 0.5), kind: SMOKE.wind, drag: 4, tear: 0.1, thin: 0.4 }); }
  if (groundGap(pos) < 2.5) dustKick(pos.x, pos.z, 0.6 + power * 0.5, 5); if (power > 0.6) shockFront(pos, 9, 0.35); spawnWave(pos, 0.5 + power * 0.4, 0.3, 0.3); sfxWind(power * 0.5);
}

/* ======================= Ultimate spells (上級): see arcana.js ======================= */
const ults = [];
