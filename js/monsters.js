/* ======================= Targets: monsters, scarecrow, the boss's ice ======================= */
const hittables = [];
// The keys are old working names; what the player meets is `name`. Bodies and movement are in beasts.js.
const MONSTERS = {
  slime: { name: '墨爪', face: 0, height: 0.95, hp: 22, speed: 3.4, radius: 0.5, weak: 'fire', dmg: 6, range: 1.8, windup: 0.45, recover: 0.9, mass: 1, score: 10 },
  orc: { name: '鎧鬼', face: 1, height: 2.3, hp: 85, speed: 2.1, radius: 0.6, weak: 'earth', dmg: 14, range: 2.4, windup: 0.6, recover: 1.0, mass: 4, score: 30 },
  ghost: { name: '鴉面', face: 2, height: 1.8, hp: 38, speed: 3.0, radius: 0.6, weak: 'wind', dmg: 8, range: 2.0, windup: 0.5, recover: 0.9, mass: 1, fly: 2.4, zigzag: true, score: 20 },
  dragon: { name: '墨蛟', face: 3, height: 1.7, hp: 50, speed: 3.0, radius: 0.7, weak: 'water', dmg: 12, range: 2.3, windup: 0.4, recover: 1.0, mass: 2, fly: 2.0, dash: true, score: 25 },
  yeti: { name: '霜骸王', face: 4, height: 5.4, hp: 1100, speed: 1.5, radius: 1.4, weak: 'fire', dmg: 22, range: 3.6, windup: 0.8, recover: 1.2, mass: 40, boss: true, score: 500 },
};
const monsters = [];
let monstersReady = false;
async function loadMonsters() { for (const k in MONSTERS) { beastProto(k); await new Promise((r) => setTimeout(r)); } monstersReady = true; }   // one body at a time, so the title screen keeps moving
// a leader is one of the ordinary creatures, grown: o has `of`, `name`, `size` and whatever else is different about it. It is as hard to push about as a boss, but fights like its own kind
function leadDef(o) { if (o.def) return o.def; const d = MONSTERS[o.of], k = o.size; return (o.def = { ...d, height: d.height * k, radius: d.radius * k, range: d.range * (0.45 + 0.55 * k), mass: d.mass * k * k * 2, windup: d.windup * 1.25, ...o, boss: true, lead: true, geo: d.geo.clone().scale(k, k, k), rest: Object.fromEntries(Object.entries(d.rest).map(([n, v]) => [n, v.map((q) => q * k)])) }); }
class Monster {
  constructor(type, x, z, own) {
    const def = own || MONSTERS[type]; this.def = def; this.type = type; this.weak = def.weak;
    this.hp = this.maxHp = def.hp;
    const { g, B, mats, skel } = beastModel(def); this.model = g; this.bones = B; this.mats = mats; this.skel = skel; g.position.y = -def.height / 2;
    this.clock = Math.random() * 10; this.seed = Math.random() * 6.28; this.ph = this.seed; this.recoil = 0; this.anim = 'move'; this.animT = 0;
    this.inner = new THREE.Group(); this.inner.add(this.model);
    this.group = new THREE.Group(); this.group.add(this.inner); scene.add(this.group);
    const y = groundH(x, z) + def.height / 2 + (def.fly || 0) + 0.05;
    this.body = physics.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x, y, z).lockRotations()
      .setLinearDamping(0.8).setGravityScale(def.fly ? 0 : 1));
    physics.createCollider(RAPIER.ColliderDesc.capsule(Math.max(0.01, def.height / 2 - def.radius), def.radius).setMass(def.mass).setFriction(0.4).setCollisionGroups(GROUP_MONSTER), this.body);
    this.radius = Math.max(def.radius, def.height * 0.38);
    this.state = 'approach'; this.t = 0; this.stun = 0; this.flash = 0; this.alive = true; this.deadT = 0;
    this.phase = Math.random() * 6.28; this.dashT = 0; this.dashCd = rand(2, 4); this.throwCd = 3; this.yaw = 0;
    this.group.position.set(x, y, z); this.pose(0);
    def.dress?.(this); monsters.push(this); hittables.push(this);
  }
  soak(n, el, dir) { return this.def.soak ? this.def.soak(this, n, el, dir) : 1; }
  center(out) { if (this.gone) return out.copy(this.gone); const p = this.body.translation(); return out.set(p.x, p.y, p.z); }
  play(k) { if (this.anim !== k) { this.anim = k; this.animT = 0; } }
  playOnce(k) { this.anim = k; this.animT = 0; }
  pose(dt) { this.clock += dt; this.animT += dt; this.recoil = Math.max(0, this.recoil - dt * 3.2); const v = this.body.linvel(); POSES[this.type](this, this.bones, this.alive && this.stun <= 0 ? Math.hypot(v.x, v.z) : 0, dt); this.mats.U.uTime.value = this.clock; }
  hit(dmg, dir, kb, el) {
    if (!this.alive) return;
    this.hp -= dmg; this.flash = 1; if (this.steady) kb = 0; this.def.struck?.(this, el);
    const k = this.def.boss ? 0.12 : 1;
    if (kb > 0) { impulse(this.body, dir.x * kb * k, (dir.y * kb + kb * 0.35) * k, dir.z * kb * k); this.stun = Math.max(this.stun, this.def.boss ? 0.15 : 0.45); }
    if (this.hp <= 0) this.die(dir, kb);
    else { this.recoil = this.def.boss ? 0.35 : 1; if (this.state !== 'windup') this.hitAnimT = 0.3; }
  }
  die(dir, kb) {
    this.alive = false; this.state = 'dead'; this.deadT = 0; this.def.fall?.(this);
    const i = hittables.indexOf(this); if (i >= 0) hittables.splice(i, 1);
    // ragdoll-ish: unlock rotation, restore gravity, fling and spin
    this.body.lockRotations(false, true); this.body.setGravityScale(1, true); this.body.setLinearDamping(0.1); this.body.setAngularDamping(0.5);
    const k = this.def.boss ? 0.2 : 1;
    impulse(this.body, dir.x * (kb + 4) * k, (5 + kb * 0.5) * k, dir.z * (kb + 4) * k);
    this.body.setAngvel({ x: rand(-6, 6), y: rand(-3, 3), z: rand(-6, 6) }, true);
    this.play('death'); this.recoil = 1; this.mats.U.uWarn.value = 0; this.mats.U.uFlash.value = 0;
    stats.kills++; score += this.def.score; sfxPop();
    const c = this.center(new THREE.Vector3());
    const pal = PAL[this.weak], S = Math.min(this.def.height, 3); for (let j = 0; j < 26; j++) { tmpV.randomDirection(); worldFX.spawn(c.x, c.y, c.z, tmpV.x * 5, tmpV.y * 5 + 2, tmpV.z * 5, rand(0.4, 0.9), rand(0.08, 0.22), pal.core, pal.body, -5, 2); }
    if (!this.sever && !this.mauled) for (let j = 0; j < 12; j++) { tmpV.randomDirection(); puff(c.x + tmpV.x * 0.2 * S, c.y + tmpV.y * 0.3 * S, c.z + tmpV.z * 0.2 * S, tmpV.x * 3, tmpV.y * 2 + 1.5, tmpV.z * 3, { life: rand(0.7, 1.3), s0: 0.12 * S, s1: rand(0.25, 0.5) * S, drag: 3, rise: 0.8, kind: INK_SMOKE, tear: 0.15 }); }   // it goes back to being ink
    if (this.sever) severBeast(this, this.sever);   // killed by the blade: it comes apart along the stroke
    if (this.def.boss) { bossDead(); }
  }
  remove() {
    if (this.gone) return; this.gone = this.center(new THREE.Vector3()); this.alive = false;   // spells may still hold a reference to it, and ask where it was
    physics.removeRigidBody(this.body); scene.remove(this.group);
    if (this.pieces) for (const p of [...this.pieces]) dropPiece(this, p);
    this.mats.body.dispose(); this.mats.ink.dispose(); this.skel.dispose(); this.def.undress?.(this);
    const i = monsters.indexOf(this); if (i >= 0) monsters.splice(i, 1);
    const j = hittables.indexOf(this); if (j >= 0) hittables.splice(j, 1);
  }
  update(dt, t) {
    const def = this.def, p = this.body.translation();
    if (!this.alive) {
      this.deadT += dt; if (this.pieces) { updatePieces(this, dt); if (this.deadT > (def.boss ? 4.4 : 2.3)) this.remove(); return; } const q = this.body.rotation();
      this.group.position.set(p.x, p.y, p.z); this.group.quaternion.set(q.x, q.y, q.z, q.w);
      const T = def.boss ? 3 : 1.5; this.mats.U.uGone.value = clamp((this.deadT - 0.35) / T, 0, 1); this.pose(dt * 0.3); if (this.grab) this.grab(dt);
      if (this.deadT > T + 0.4) this.remove();
      return;
    }
    if (Math.random() < dt * 5) mistFX.spawn(p.x + rand(-0.5, 0.5) * this.radius * 2, p.y - def.height * 0.3, p.z + rand(-0.5, 0.5) * this.radius * 2, rand(-0.3, 0.3), rand(0.3, 0.9), rand(-0.3, 0.3), rand(0.8, 1.4), this.radius * rand(0.9, 1.6), C(0x120a22), C(0x2a1a44), 0.2, 1, 1.4, 0.4);
    this.t += dt; this.stun -= dt; this.flash *= Math.exp(-dt * 9); this.hitAnimT = (this.hitAnimT || 0) - dt;
    this.slowT = (this.slowT || 0) - dt; this.chill = Math.max(0, (this.chill || 0) - dt * 0.15);
    if (this.frozenT > 0) {   // frozen solid: no movement, no attacks, animation paused
      this.frozenT -= dt; this.stun = Math.max(this.stun, 0.05); this.state = 'approach';
      const fv = this.body.linvel(); this.body.setLinvel({ x: 0, y: this.def.fly ? 0 : fv.y, z: 0 }, true);
      if (this.frozenT <= 0 && this.ice) this.ice.visible = false;
    }
    const toP = tmpB.set(PLAYER_POS.x - p.x, 0, PLAYER_POS.z - p.z); const dist = toP.length(); toP.normalize();
    const warn = this.state === 'windup' ? 0.5 + 0.5 * Math.sin(this.t * 30) : 0;
    { const u = this.mats.U; u.uFlash.value = this.flash * 0.9; u.uWarn.value = warn; u.uFrost.value += ((this.frozenT > 0 ? 1 : this.slowT > 0 ? 0.45 : 0) - u.uFrost.value) * Math.min(1, dt * 8); }
    if (this.wound) updateWound(this, dt);
    const v = this.body.linvel();
    let tx = v.x, tz = v.z, ty = v.y;
    if (this.stun <= 0) {
      tx = 0; tz = 0;
      if (def.brain) [tx, tz] = def.brain(this, dt, dist, toP);
      else if (def.boss && !def.lead) [tx, tz] = this.bossBrain(dt, dist, toP);
      else if (this.state === 'approach') {
        if (dist <= def.range && !inReach(this)) { const s = Math.sin(this.seed) > 0 ? 1 : -1, sp = def.speed * 0.5; tx = -toP.z * sp * s; tz = toP.x * sp * s; if (this.hitAnimT <= 0) this.play('move'); }   // the hero is out of reach: it prowls about below
        else if (dist > def.range) {
          let spd = def.speed * (this.slowT > 0 ? 0.4 : 1); const dir = tmpV2.copy(toP);
          if (def.zigzag) { const s = Math.sin(t * 2.2 + this.phase) * 1.1; dir.x += -toP.z * s; dir.z += toP.x * s; dir.normalize(); }
          if (def.dash) { this.dashCd -= dt; if (dist < 16 && this.dashCd <= 0) { this.dashT = 0.7; this.dashCd = rand(3.5, 5); sfxWind(0.3); } if (this.dashT > 0) { this.dashT -= dt; spd *= 3.3; } }
          tx = dir.x * spd; tz = dir.z * spd;
          if (this.hitAnimT <= 0) this.play('move');
        } else { this.state = 'windup'; this.t = 0; this.playOnce('attack'); }
      } else if (this.state === 'windup') {
        if (this.t > def.windup) { if (dist < def.range + 1.3 && inReach(this)) hurtPlayer(def.dmg, this); this.state = 'recover'; this.t = 0; }
      } else if (this.state === 'recover') {
        if (this.t > def.recover) { this.state = 'approach'; this.play('move'); }
      }
      if (def.fly) { const want = groundH(p.x, p.z) + def.height / 2 + def.fly + Math.sin(t * 2 + this.phase) * 0.4 + fly.h * 0.92; ty = clamp((want - p.y) * 3, -7, 7); }   // what has wings comes up after the hero
      this.body.setLinvel({ x: tx, y: ty, z: tz }, true);
    } else if (def.fly && this.stun < 0.2) {
      const want = groundH(p.x, p.z) + def.height / 2 + def.fly + fly.h * 0.92; this.body.setLinvel({ x: v.x, y: v.y + (want - p.y) * 2 * dt, z: v.z }, true);
    }
    this.yaw = this.face ?? Math.atan2(toP.x, toP.z);
    this.group.position.set(p.x, p.y, p.z); this.group.quaternion.identity(); this.inner.rotation.y = this.yaw;
    this.pose(this.frozenT > 0 ? 0 : dt * (this.slowT > 0 ? 0.5 : 1)); if (this.grab) this.grab(dt);   // something has it in its teeth
  }
  bossBrain(dt, dist, toP) {
    const def = this.def; this.throwCd -= dt;
    if (this.state === 'approach') {
      if (dist < def.range + 1 && inReach(this)) { this.state = 'windup'; this.t = 0; this.playOnce('attack'); }
      else if (this.throwCd <= 0 && dist < 34) { this.state = 'throw'; this.t = 0; this.playOnce('slam'); }
      else if (dist > 10) { this.play('move'); const sp = def.speed * (this.slowT > 0 ? 0.4 : 1); return [toP.x * sp, toP.z * sp]; }
      else this.play('idle');
    } else if (this.state === 'windup') {
      if (this.t > def.windup) { if (dist < def.range + 2 && inReach(this)) hurtPlayer(def.dmg, this); this.state = 'recover'; this.t = 0; addShake(0.5, PLAYER_POS); sfxRock(1); }
    } else if (this.state === 'throw') {
      if (this.t > 0.9 && !this.thrown) { this.thrown = true; spawnSnowball(this); }
      if (this.t > 1.6) { this.thrown = false; this.state = 'recover'; this.t = 0; this.throwCd = rand(4.5, 6.5) * (this.hp < this.maxHp * 0.5 ? 0.6 : 1); }
    } else if (this.state === 'recover') { if (this.t > def.recover) this.state = 'approach'; }
    return [0, 0];
  }
}
function spawnMonster(type, own) {
  let x = 0, z = -42, far = -1;   // somewhere along the far side of the field, but never right in front of a hero who has walked up to it, nor behind something too big to walk through
  for (let i = 0; i < 24 && far < 26; i++) { const th = rand(-1, 1) * place.now.arc * Math.PI / 180, R = (own || MONSTERS[type]).boss ? 40 : rand(38, 50), px = Math.sin(th) * R, pz = -Math.cos(th) * R, ux = PLAYER_POS.x - px, uz = PLAYER_POS.z - pz, d = Math.hypot(ux, uz); if (place.now.bulk.some((b) => { const k = clamp(((b.x - px) * ux + (b.z - pz) * uz) / (d * d + 1e-6), 0, 1); return Math.hypot(px + ux * k - b.x, pz + uz * k - b.z) < b.r; })) continue; if (d > far) { far = d; x = px; z = pz; } }
  return new Monster(type, x, z, own);
}
// boss projectile: a big lump of ice you can shoot down; a red circle shows where it lands
const snowballs = [];
const warnMat = new THREE.MeshBasicMaterial({ color: 0xff2a2a, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide });
const iceLump = (() => { const g = new THREE.IcosahedronGeometry(0.98, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.74 + 0.40 * hash2(Math.round(x * 20) + Math.round(z * 20) * 3, Math.round(y * 20)); p.setXYZ(i, x * k, y * k * 1.12, z * k); } g.computeVertexNormals(); return g; })();   // broken off a glacier, not rolled
function spawnSnowball(boss) {
  const s = boss.center(new THREE.Vector3()); s.y += 2.2;
  const target = new THREE.Vector3(PLAYER_POS.x + rand(-0.5, 0.5), PLAYER_POS.y + 1, PLAYER_POS.z + rand(-0.5, 0.5));
  const T = 2.8, g = -6;
  const vel = new THREE.Vector3().subVectors(target, s).divideScalar(T); vel.y -= 0.5 * g * T;
  const mesh = new THREE.Mesh(iceLump, iceMat); mesh.castShadow = true; mesh.position.copy(s); scene.add(mesh);
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.6, 2.2, 40), warnMat.clone()); ring.rotation.x = -Math.PI / 2; ring.position.set(PLAYER_POS.x, PLAYER_POS.y + 0.06, PLAYER_POS.z); scene.add(ring);
  const sb = { alive: true, radius: 1.2, weak: 'fire', isSnowball: true, mesh, ring, vel, t: 0, T, g,
    center(out) { return out.copy(mesh.position); },
    hit() { if (!this.alive) return; this.alive = false; shatter(this, true); } };
  snowballs.push(sb); hittables.push(sb);
  flashMsg = '⚠️ 冰塊來襲！打落佢！'; flashMsgUntil = performance.now() + 1500;
}
function shatter(sb, shotDown) {
  const p = sb.mesh.position;
  for (let i = 0; i < 60; i++) { tmpV.randomDirection(); const sp = rand(2, 8); worldFX.spawn(p.x, p.y, p.z, tmpV.x * sp, tmpV.y * sp + 2, tmpV.z * sp, rand(0.5, 1.1), rand(0.15, 0.35), C(0xffffff), C(0xbfe8ff), -10, 0.5); }
  spawnDebris(p, 8, 0.9, iceMat, 1.3);
  scene.remove(sb.mesh); scene.remove(sb.ring); sb.ring.material.dispose();
  const i = hittables.indexOf(sb); if (i >= 0) hittables.splice(i, 1);
  if (shotDown) { score += 20; popup('擊落！+20', p.clone(), true); sfxPop(); }
}
function updateSnowballs(dt) {
  for (let i = snowballs.length - 1; i >= 0; i--) {
    const sb = snowballs[i];
    if (!sb.alive && !sb.mesh.parent) { snowballs.splice(i, 1); continue; }
    sb.t += dt; sb.vel.y += sb.g * dt; sb.mesh.position.addScaledVector(sb.vel, dt); sb.mesh.rotation.x += dt * 4;
    sb.ring.material.opacity = 0.3 + 0.3 * Math.sin(sb.t * 12); sb.ring.scale.setScalar(1 - 0.3 * (sb.t / sb.T));
    if (sb.t >= sb.T) {
      sb.alive = false; shatter(sb, false);
      if (Math.hypot(sb.mesh.position.x - PLAYER_POS.x, sb.mesh.position.z - PLAYER_POS.z) < 2.4 && Math.abs(sb.mesh.position.y - PLAYER_POS.y - 1) < 3) hurtPlayer(20, null); else popup('閃開咗！', sb.mesh.position.clone(), false);
      snowballs.splice(i, 1);
    }
  }
}
// tutorial target: a training dummy of bound straw, with a straw hat, a torn scarf and one ink ring to aim at
const scarecrow = (() => {
  const g = new THREE.Group(); const z = -11;
  g.position.set(0, groundH(0, z), z);
  const P = [], N = [], K = [], v = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3();
  // one flat straw in three joints: from p along d, facing out, drooping by its own weight
  const straw = (p, d, out, len, w, droop, tone) => { side.crossVectors(d, out).normalize(); const row = []; for (let q = 0; q <= 3; q++) { const t = q / 3, ww = w * (q === 3 ? 0.12 : 1 - t * 0.35); v.copy(p).addScaledVector(d, len * t).addScaledVector(out, len * t * t * 0.10); v.y -= droop * t * t * len; row.push([v.clone().addScaledVector(side, -ww), v.clone().addScaledVector(side, ww), t]); }
    for (let q = 0; q < 3; q++) { const [a, b, t0] = row[q], [c, e, t1] = row[q + 1]; for (const [m, t] of [[a, t0], [c, t1], [b, t0], [b, t0], [c, t1], [e, t1]]) { P.push(m.x, m.y, m.z); N.push(out.x, out.y + 0.25, out.z); const l = tone * (0.42 + 0.75 * t); K.push(0.50 * l, 0.315 * l, 0.115 * l); } } };
  const p = new THREE.Vector3(), d = new THREE.Vector3(), o = new THREE.Vector3(), tone = () => rand(0.55, 1.25);
  for (const [y, r, len, n, fl] of [[1.10, 0.20, 0.62, 120, 0.26], [1.42, 0.24, 0.56, 130, 0.22], [1.74, 0.25, 0.52, 130, 0.20], [2.00, 0.15, 0.46, 110, 0.44]]) for (let i = 0; i < n; i++) { const a = rand(0, 6.283); o.set(Math.sin(a), 0, Math.cos(a)); p.copy(o).multiplyScalar(r * rand(0.8, 1.05)); p.y = y + rand(-0.03, 0.05); d.copy(o).multiplyScalar(fl * rand(0.4, 1.3)).setY(-1).normalize(); straw(p, d, o, len * rand(0.7, 1.1), rand(0.012, 0.024), 0, tone()); }   // the coat, in four tiers
  for (const k of [-1, 1]) for (const [x0, len, n, r] of [[0.16, 0.62, 90, 0.085], [0.70, 0.40, 80, 0.055]]) for (let i = 0; i < n; i++) { const a = rand(0, 6.283); o.set(0, Math.sin(a), Math.cos(a)); p.copy(o).multiplyScalar(r); p.x = k * (x0 + rand(-0.03, 0.05)); p.y += 1.78; d.copy(o).multiplyScalar(rand(0.02, 0.22)).setX(k).normalize(); straw(p, d, o, len * rand(0.7, 1.1), rand(0.010, 0.018), 0.14, tone()); }   // arms, frayed at the ends
  for (let i = 0; i < 90; i++) { const a = rand(0, 6.283); o.set(Math.sin(a), 0.1, Math.cos(a)).normalize(); p.copy(o).multiplyScalar(0.165); p.y = 2.42; d.copy(o).multiplyScalar(rand(-0.12, 0.02)).setY(-1).normalize(); straw(p, d, o, rand(0.34, 0.46), rand(0.014, 0.026), 0, tone() * 0.8); }   // head
  for (const [y, r0, len, n] of [[2.60, 0.13, 0.52, 170], [2.72, 0.02, 0.40, 130]]) for (let i = 0; i < n; i++) { const a = rand(0, 6.283); o.set(Math.sin(a) * 0.5, 0.86, Math.cos(a) * 0.5).normalize(); p.set(Math.sin(a) * r0, y, Math.cos(a) * r0); d.set(Math.sin(a), -0.52, Math.cos(a)).normalize(); straw(p, d, o, len * rand(0.85, 1.1), rand(0.018, 0.032), 0.06, tone() * 1.05); }   // hat
  const sg = new THREE.BufferGeometry(); for (const [n, a] of [['position', P], ['normal', N], ['color', K]]) sg.setAttribute(n, new THREE.Float32BufferAttribute(a, 3));
  const wood = paint(toon(0x3a2418), { scale: 0.5, relief: 0.8, vary: 0.5, quick: true }), rope = paint(toon(0x6a4a2a), { scale: 0.9, relief: 0.6, vary: 0.5, quick: true });
  const add = (geo, mat, x = 0, y = 0, zz = 0, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, zz); m.scale.set(sx, sy, sz); m.castShadow = true; g.add(m); return m; };
  add(sg, paint(toon(0xffffff, { side: THREE.DoubleSide, vertexColors: true }), { scale: 0.6, relief: 0.35, vary: 0.3, quick: true }));
  add(new THREE.CylinderGeometry(0.055, 0.085, 2.5, 7), wood, 0, 1.2, 0); add(new THREE.CylinderGeometry(0.035, 0.042, 2.05, 7), wood, 0, 1.78, 0).rotation.z = Math.PI / 2 + 0.03;
  add(new THREE.CylinderGeometry(0.17, 0.19, 0.95, 12), rope, 0, 1.52, 0); add(new THREE.SphereGeometry(0.155, 12, 10), rope, 0, 2.26, 0, 1, 1.25, 1);
  for (const [y, r] of [[2.03, 0.155], [2.00, 0.165], [1.40, 0.275], [1.36, 0.285]]) add(new THREE.TorusGeometry(r, 0.017, 6, 26), rope, 0, y, 0).rotation.x = Math.PI / 2 + rand(-0.06, 0.06);
  for (const k of [-1, 1]) for (const x of [0.66, 0.70]) add(new THREE.TorusGeometry(0.085, 0.014, 6, 18), rope, x * k, 1.78, 0).rotation.y = Math.PI / 2 + rand(-0.1, 0.1);
  // the cloth on its chest: a ring in one breath of the brush
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); x.fillStyle = '#cfc4ae'; x.beginPath(); x.moveTo(8, 10); for (let i = 0; i <= 12; i++) x.lineTo(8 + i * 20, 8 + rand(-3, 3)); for (let i = 0; i <= 10; i++) x.lineTo(248 - rand(0, 8), 10 + i * 21); for (let i = 0; i <= 16; i++) x.lineTo(244 - i * 14.8, 246 - (i % 2) * rand(8, 42)); for (let i = 10; i >= 0; i--) x.lineTo(8 + rand(0, 8), 10 + i * 21); x.fill();
  x.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(${rand(70, 130) | 0},${rand(54, 100) | 0},${rand(40, 80) | 0},${rand(0.03, 0.13)})`; x.fillRect(rand(0, S), rand(0, S), rand(10, 60), rand(1, 5)); }
  for (let h = 0; h < 34; h++) { const r = 58 + h * 0.95, a0 = -1.9 + rand(0, 0.10), a1 = a0 + 5.75 - rand(0, 0.2) - Math.pow(Math.random(), 2) * 1.8; x.strokeStyle = `rgba(150,14,26,${rand(0.55, 0.95)})`; x.lineWidth = rand(0.8, 2.4); x.beginPath(); x.arc(128, 118, r, a0, a1); x.stroke(); }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; const cg = new THREE.CylinderGeometry(0.345, 0.43, 0.62, 12, 6, true, -0.72, 1.44); add(cg, toon(0xffffff, { map: tex, alphaTest: 0.5, side: THREE.DoubleSide }), 0, 1.60, 0.02);
  const scarf = add(mergeGeometries([clothGeo(0.042, 0.34, 0, 0, 1), clothGeo(0.028, 0.24, 0.03, 0, 4)]), clothMat, -0.10, 2.06, -0.12, 3.2, 3.2, 3.2); scarf.rotation.y = 0.5; add(new THREE.TorusGeometry(0.17, 0.05, 7, 22), paint(toon(0x5a0a12), { scale: 0.6, relief: 0.7, vary: 0.5, quick: true }), 0, 2.07, 0, 1, 1, 0.8).rotation.x = Math.PI / 2 + 0.08;
  scene.add(g);
  return { group: g, alive: false, radius: 0.85, weak: null, isScarecrow: true, wob: 0,
    center(out) { return out.set(g.position.x, g.position.y + 1.7, g.position.z); },
    hit(dmg, dir, kb, el) { this.wob = 1; onScarecrowHit(el); } };
})();

/* ======================= Damage, player, scoring ======================= */
const player = { hp: 100, mp: 100, maxHp: 100, maxMp: 100, hurt: 0, dead: false };
const stats = { kills: 0, casts: [0, 0, 0, 0], ults: 0, time: 0, marks: {} };
let score = 0;
function damageTarget(h, el, amount, dir, kb, at, quiet = false) {
  if (!h.alive || ghost) return;   // a friend's spell, seen here: what it does is worked out on their computer
  const weak = h.weak === el.id;
  const soak = h.soak ? h.soak(amount, el, dir) : 1, dmg = Math.round(amount * (weak ? 2 : 1) * soak); if (!soak || (h.def?.vast && !dmg)) return;   // nothing gets through
  h.hit(dmg, dir, kb * (weak ? 1.3 : 1), el);
  if (h.isScarecrow || h.isSnowball) return;
  if (!quiet) addCombo();
  applyMark(h, el, at);
  if (!quiet || weak) {
    const p = at.clone(); p.y += 1;
    popup(weak ? `弱點 ${dmg}` : `${dmg}`, p, false, weak ? 'weak' : 'num');
  }
  if (weak && !quiet) { hitStop = Math.max(hitStop, 0.04); sfxDing(); }
}
function damageArea(el, center, radius, amount, kb, excludeSet) {
  for (const h of [...hittables]) {
    if (!h.alive || (excludeSet && excludeSet.has(h))) continue;
    const c = h.center(tmpC); const d = c.distanceTo(center) - h.radius;
    if (d < radius) {
      const f = 1 - clamp(d / radius, 0, 1) * 0.6;
      damageTarget(h, el, amount * f, tmpB.subVectors(c, center).setY(0.3).normalize(), kb * f, c.clone());
    }
  }
}
function hurtPlayer(dmg, src, sure = false) {
  if (player.dead || !inGame() || ghost) return;
  if (!sure && move.iframe > 0) { if (cineOn() || perfectDodge()) return; popup('閃避！', PLAYER_POS.clone().add(tmpV.set(0, 2.2, 0)), false); return; }
  if (!sure && wardBlocks()) { blockHit(src); return; }
  player.hp = Math.max(0, player.hp - dmg); player.hurt = 1;
  addShake(0.6, PLAYER_POS); sfxHurt(); charHit();
  const hud = $('hud'); hud.classList.remove('hit'); void hud.offsetWidth; hud.classList.add('hit');
  popup(`-${dmg}`, camera.position.clone().add(tmpV.set(0, -0.3, 0)).addScaledVector(camera.getWorldDirection(tmpV2), 2), false, 'hurt');
  if (player.hp <= 0) { player.dead = true; charDie(); if (coop.on) goDown(); else setTimeout(() => endGame(false), 1600); }
}
function addShake(amount, at) { shake = Math.min(1, shake + amount * (ghost ? 0.4 : 1) * clamp(14 / Math.max(1, at.distanceTo(camera.position)), 0.3, 1)); }
function popup(text, worldPos, big = false, cls = '') {
  const v = worldPos.clone().project(camera); if (v.z > 1) return;
  const d = document.createElement('div'); d.className = 'pop' + (big ? ' big' : '') + (cls ? ' ' + cls : ''); d.textContent = plain(text); d.style.setProperty('--r', rand(-7, 7).toFixed(1) + 'deg');
  d.style.left = ((v.x * 0.5 + 0.5) * innerWidth) + 'px'; d.style.top = ((-v.y * 0.5 + 0.5) * innerHeight) + 'px';
  document.body.appendChild(d); setTimeout(() => d.remove(), 1050);
}

