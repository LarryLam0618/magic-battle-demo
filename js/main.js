/* ======================= Main loop ======================= */
const clock = new THREE.Clock();
const statusEl = $('status'), fillEl = $('ringFill'), overEl = $('ringOver'), crossEl = $('crosshair'), tierEl = $('ringTier'), hintEl = $('hint');
let lastStatus = '', lastHint = '', visOpen = 0.6, overDinged = false, DEBUG_DT = null, debugPaused = false, dbgCam = null;

function updateStatus(now) {
  let s;
  if (now < flashMsgUntil) s = flashMsg;
  else if (phase === 'menu') s = '準備中…';
  else if (phase === 'won' || phase === 'lost' || phase === 'over') s = phase === 'lost' ? '戰敗…' : '勝利！';
  else if (cast || cine.t >= 0) s = `${ELEMS[elem].icon} …`;
  else if (track.on && !hand.present) s = '🙌 請將右手放入鏡頭範圍';
  else if (overcharge >= 1) s = '⚡ 上級魔法準備好！放手發射';
  else if (charge >= 1) s = '再撐住…上級魔法凝聚中';
  else if (phase === 'tutorial') s = TUT[tutStep].text;
  else if (charge > 0.05) s = `${ELEMS[elem].icon} 凝聚${ELEMS[elem].name}系魔力中…`;
  else if (phase === 'rest') s = `休息中… ${Math.ceil(restT)}`;
  else s = `${ELEMS[elem].icon} ${ELEMS[elem].name}系・張開右手儲氣`;
  if (s !== lastStatus) { statusEl.textContent = plain(s); lastStatus = s; }
  const h = phase === 'tutorial' ? TUT[tutStep].hint : '';
  if (h !== lastHint) { hintEl.textContent = h; lastHint = h; }
}

function spawnHandMana(dt, charging) {
  const e = ELEMS[elem];
  const rate = charging ? 130 + overcharge * 120 : charge * 30;
  let n = rate * dt; n = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, R = rand(0.09, 0.17) * (1 + overcharge * 0.5), h = rand(-0.05, 0.07);
    const px = ORB_POS.x + Math.cos(a) * R, py = ORB_POS.y + Math.sin(a) * R, pz = ORB_POS.z + h;
    const c0 = e.c0[Math.floor(Math.random() * 3)];
    handFX.spawn(px, py, pz, -Math.sin(a) * 0.9 - Math.cos(a) * 0.55, Math.cos(a) * 0.9 - Math.sin(a) * 0.55, -h * 2.5,
      rand(0.3, 0.5), rand(0.008, 0.02) * (0.8 + charge + overcharge), c0, e.c1, 0, 1.8);
  }
  if (charging && Math.random() < dt * 9) {
    const a0 = Math.random() * Math.PI * 2, R0 = rand(0.13, 0.18), h = rand(-0.03, 0.05);
    for (let j = 0; j < 12; j++) {
      const a = a0 + j * 0.11, R = R0 - j * 0.003;
      handFX.spawn(ORB_POS.x + Math.cos(a) * R, ORB_POS.y + Math.sin(a) * R, ORB_POS.z + h, -Math.sin(a) * 1.1 - Math.cos(a) * 0.5, Math.cos(a) * 1.1 - Math.sin(a) * 0.5, -h * 2,
        0.3 + j * 0.01, 0.009, e.c0[0], e.c0[2], 0, 1.5);
    }
  }
}

function explodeFire(p, direct) {
  const R = p.tier === 0 ? 1.9 : 3.5, dmg = TIER_DMG[p.tier];
  if (direct) damageTarget(direct, p.el, dmg * 0.4, p.dir, 2, p.pos.clone());
  damageArea(p.el, p.pos, R, dmg, 4 + p.tier * 3);
  impactFire(p.pos.clone(), p.power, R); damageStructures(p.pos, R * 0.7, p.power);
}

function updateProjectiles(dt, t, now) {
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i]; turnOf(p);
    if (p.dead) {
      p.deadT += dt;
      for (const rb of p.ribbons) rb.update(p.hist, p.dir, t, 0.25, p.r);
      if (p.deadT > 0.3) {
        p.ribbons.forEach((rb) => rb.dispose()); scene.remove(p.visual.group);
        p.visual.dispose();
        projectiles.splice(i, 1);
      }
      continue;
    }
    if (dt > 0) {
      p.life -= dt; p.age += dt; if (p.prey && p.hitSet.has(p.prey)) p.prey = preyAhead(p.pos, p.dir, 0.5, p.hitSet, 26);   // an edge of wind goes on to the next one
      if (p.prey) { if (bendTo(p.dir, p.pos, p.prey, HOMING.turn * p.speed * dt)) p.vel.copy(p.dir).multiplyScalar(p.speed); else p.prey = null; }
      const steps = Math.max(1, Math.ceil(p.speed * dt / 0.12)), sdt = dt / steps;
      let done = false;
      for (let st = 0; st < steps && !done; st++) {
        const x0 = p.pos.x, z0 = p.pos.z; p.pos.addScaledVector(p.vel, sdt); p.travelled += p.speed * sdt; boltThrough(p, x0, z0);
        const gh = groundH(p.pos.x, p.pos.z);
        if (p.pos.y < gh + p.r * 0.6) {
          p.pos.y = gh + p.r * 0.6;
          if (p.el.id === 'water') { impactWater(p.pos.clone(), AXIS_Y, p.power, new THREE.Vector3(p.pos.x, gh, p.pos.z), false); damageArea(p.el, p.pos, 1.4 + p.tier, TIER_DMG[p.tier] * 0.5, 3); }
          else if (p.el.id === 'fire') explodeFire(p);
          else impactWind(p.pos.clone(), p.power);
          done = true; break;
        }
        if (structures.length && hitsStructure(p.pos, p.r)) {
          damageStructures(p.pos, 0.9 + p.tier * 0.8, p.power);
          if (p.el.id === 'water') impactWater(p.pos.clone(), p.dir.clone().negate(), p.power, null, false); else if (p.el.id === 'fire') explodeFire(p); else impactWind(p.pos.clone(), p.power);
          done = true; break;
        }
        if (walls.length && hitsWall(p.pos, p.r)) {
          if (p.el.id === 'water') impactWater(p.pos.clone(), p.dir.clone().negate(), p.power, null, false); else if (p.el.id === 'fire') explodeFire(p); else impactWind(p.pos.clone(), p.power);
          done = true; break;
        }
        for (const h of hittables) {
          if (!h.alive || p.hitSet.has(h)) continue;
          const c = h.center(tmpC);
          if (p.el.id === 'wind') {
            const d = tmpA.subVectors(c, p.pos), along = d.dot(p.dir), lat = d.addScaledVector(p.dir, -along).length();
            if (Math.abs(along) < 0.8 + h.radius * 0.5 && lat < p.r * 2.6 + h.radius) {
              p.hitSet.add(h);
              damageTarget(h, p.el, TIER_DMG[p.tier] * 0.85, p.dir, 2 + p.tier * 2, c.clone());
              impactWind(c.clone(), p.power * 0.7);
              hitStop = Math.max(hitStop, 0.02);
            }
          } else if (p.pos.distanceToSquared(c) < (p.r + h.radius) ** 2) {
            p.hitSet.add(h);
            if (p.el.id === 'water') {
              damageTarget(h, p.el, TIER_DMG[p.tier], p.dir, 3 + p.tier * 4, c.clone());
              damageArea(p.el, p.pos, 1.3 + p.tier * 0.8, TIER_DMG[p.tier] * 0.35, 2, p.hitSet);
              impactWater(p.pos.clone(), p.dir.clone().negate(), p.power, new THREE.Vector3(p.pos.x, groundH(p.pos.x, p.pos.z), p.pos.z), p.tier > 0);
            } else explodeFire(p, h);
            done = true; break;
          }
        }
      }
      p.hist.push({ p: p.pos.clone(), t });
      if (!done && p.life <= 0) {
        if (p.el.id === 'fire') explodeFire(p); else if (p.el.id === 'water') impactWater(p.pos.clone(), p.dir.clone().negate(), p.power * 0.5, null, false);
        done = true;
      }
      if (done) { killProjectile(p); continue; }
      // embers, droplets and leaves shed along the way
      const nd = 3 + Math.round(p.power * 5), pal = PAL[p.el.id];
      for (let j = 0; j < nd; j++) {
        tmpV.randomDirection(); const back = Math.random() * dt, water = p.el.id === 'water';
        worldFX.spawn(p.pos.x - p.vel.x * back + tmpV.x * p.r, p.pos.y - p.vel.y * back + tmpV.y * p.r, p.pos.z - p.vel.z * back + tmpV.z * p.r, tmpV.x * 3 + p.dir.x * 5, tmpV.y * 3 + p.dir.y * 5, tmpV.z * 3 + p.dir.z * 5,
          rand(0.25, 0.6), rand(0.05, 0.14) * (0.7 + p.power), pal.hot, pal.body, water ? -9 : 1.5, 1.2);
      }
      const wat = p.el.id === 'water', gap = p.r * 1.5;
      if (p.el.id !== 'wind') for (p.shed = (p.shed || 0) + p.speed * dt; p.shed > gap; p.shed -= gap) { const b = p.shed + p.r * 2.2; if (b > p.travelled) continue; puff(p.pos.x - p.dir.x * b, p.pos.y - p.dir.y * b, p.pos.z - p.dir.z * b, p.dir.x * 3 + rand(-0.4, 0.4), p.dir.y * 3 + rand(-0.2, 0.5), p.dir.z * 3 + rand(-0.4, 0.4), { life: rand(0.35, 0.75), s0: p.r * 0.45, s1: p.r * rand(0.4, wat ? 0.75 : 1.2), grow: 4, drag: 3, rise: wat ? -5 : 0.6, heat: wat ? 0 : 1.05, cool: 0.13, kind: wat ? SMOKE.water : SMOKE.soot, tear: 0.12, floor: false }); }
      if (p.pos.y - groundH(p.pos.x, p.pos.z) < 1.7 && Math.random() < 0.55) dustKick(p.pos.x, p.pos.z, 0.25 + p.power * 0.25, 1, p.el.id === 'wind' ? SMOKE.wind : SMOKE.earth);
    }
    while (p.hist.length && t - p.hist[0].t > 0.25) p.hist.shift();
    const g = p.visual.group; g.position.copy(p.pos); g.quaternion.copy(aimQ(p.dir)); g.scale.setScalar(p.r * (0.6 + 0.4 * Math.min(1, p.age / 0.12)));
    if (p.el.id === 'wind') g.rotateZ(p.age * 14 + p.spin); p.visual.setLen(p.travelled / p.r + 1.2); p.visual.update(dt);
    if (p.light) { p.light.position.copy(p.pos); p.light.intensity = (30 + p.power * 50) * (0.9 + Math.random() * 0.2); }
    for (const rb of p.ribbons) rb.update(p.hist, p.dir, t, 0.25, p.r);
  }
  turnOf(null);
}

function updateEffects(dt) {
  for (let i = rings.length - 1; i >= 0; i--) {
    const r = rings[i]; r.t += dt; const kk = r.t / r.dur;
    if (kk >= 1) { scene.remove(r.m); r.m.material.dispose(); rings.splice(i, 1); continue; }
    r.m.scale.setScalar(Math.max(0.01, r.max * easeOut(kk))); r.m.material.uniforms.uAlpha.value = Math.pow(1 - kk, 1.5);
  }
  for (let i = spikeBursts.length - 1; i >= 0; i--) {
    const b = spikeBursts[i]; b.t += dt; const kk = b.t / b.dur;
    if (kk >= 1) { b.items.forEach((it) => scene.remove(it.m)); b.mats.forEach((m) => m.dispose()); spikeBursts.splice(i, 1); continue; }
    for (const it of b.items) {
      const lt = Math.max(0, b.t - it.delay) / b.dur;
      const grow = lt < 0.18 ? easeOut(lt / 0.18) : 1 + (lt - 0.18) * 0.4;
      const thin = lt < 0.18 ? 1 : Math.max(0.05, 1 - (lt - 0.18) / 0.82);
      it.m.scale.set(it.w * thin, Math.max(0.001, it.len * grow), it.w * thin);
      it.m.position.copy(b.origin).addScaledVector(it.d, lt > 0.18 ? (lt - 0.18) * it.len * 0.9 : 0);
    }
    b.mats[0].opacity = b.mats[1].opacity = 1 - kk * kk;
  }
  for (let i = ripples.length - 1; i >= 0; i--) {
    const r = ripples[i]; r.t += dt; r.m.visible = r.t > 0;
    const kk = r.t / r.dur;
    if (kk >= 1) { scene.remove(r.m); r.m.material.dispose(); ripples.splice(i, 1); continue; }
    r.m.material.uniforms.uP.value = Math.max(0, easeOut(Math.max(kk, 0)));
  }
  for (let i = splashes.length - 1; i >= 0; i--) {
    const sp = splashes[i]; sp.t += dt;
    const lt = (sp.t - sp.delay) / sp.dur;
    if (lt >= 1) { scene.remove(sp.s); sp.s.material.dispose(); splashes.splice(i, 1); continue; }
    if (lt < 0) continue;
    sp.s.scale.setScalar(sp.size * (lt < 0.2 ? easeOut(lt / 0.2) : 1 + (lt - 0.2) * 0.35));
    sp.s.position.addScaledVector(sp.vel, dt); sp.s.material.rotation += sp.spin * dt;
    sp.s.material.opacity = lt < 0.55 ? 1 : 1 - (lt - 0.55) / 0.45;
  }
  for (const p of puddles) { p.t += dt; p.m.material.opacity = 0.7 * (p.t < 5 ? 1 : Math.max(0, 1 - (p.t - 5) / 3)); }
  for (let i = waves.length - 1; i >= 0; i--) { const w = waves[i]; w.t += dt; if (w.t >= w.dur) waves.splice(i, 1); }
  for (let i = flashes.length - 1; i >= 0; i--) {
    const fl = flashes[i]; fl.t += dt; const kk = 1 - fl.t / fl.dur;
    if (kk <= 0) { freeLight(fl.l); flashes.splice(i, 1); } else fl.l.intensity = fl.I * kk * kk;
  }
  for (let i = ults.length - 1; i >= 0; i--) { turnOf(ults[i]); if (!ults[i].update(dt)) ults.splice(i, 1); } turnOf(null);
}

/* ---- title screen: the hero stands on the right with a spell in hand, and the element turns every few seconds ---- */
const menu = { t: 0, warm: false, met: false, k: 0 };
function menuPose(rawDt) {
  if (!menu.warm && monstersReady && vrmState.vrm) { menu.warm = true; try { warmUp(); } catch (e) { console.warn('warm-up skipped', e); } }
  else if (menu.warm && !map.mat && phase === 'menu' && !curtain.on) readyMap();   // paint the scroll while the title page is up, so it opens at once
  if (!menu.met && !nobody()) { menu.met = true; heroArrives(); }
  menu.t += rawDt; if (menu.t > 5 && !editorOpen) { menu.t = 0; selectElem((elem + 1) % 4); }
  aim.ty = -0.42; aim.tp = 0; const k = clamp(Math.min(menu.t / 0.9, (5 - menu.t) / 0.35), 0, 1); charge = editorOpen ? 0 : 0.45 + 0.5 * k; overcharge = editorOpen ? 0 : 0.75 * k;
}
// out of the waiting circle steps the hero
function heroArrives() {
  const c = charRoot.position, col = ELEMS[elem].c0[0]; spawnRing(c.clone().setY(c.y + 0.1), AXIS_Y, 4.5, 0.7, ELEMS[elem].css); shockFront(c.clone(), 9, 0.4);
  for (let i = 0; i < 90 * QF; i++) { const a = rand(0, 6.28), d = rand(0.15, 0.8); worldFX.spawn(c.x + Math.cos(a) * d, c.y + rand(0, 1.7), c.z + Math.sin(a) * d, Math.cos(a) * rand(0.6, 2.4), rand(0.6, 3), Math.sin(a) * rand(0.6, 2.4), rand(0.5, 1.1), rand(0.04, 0.11), C(0xffffff), col, 0, 2); }
}
function menuCamera(now) {
  const c = charRoot.position, s = now * 0.00025, wide = innerWidth / innerHeight > 1.15, K = 0.4 + 0.6 * (menu.k = menu.k ? menu.k + (hero.k - menu.k) * 0.05 : hero.k), off = wide ? 1.02 * K : 0;   // K: the same framing for a shorter hero
  camera.position.set(c.x + off + 0.35 + Math.sin(s) * 0.12, c.y + 0.95 * K + Math.sin(s * 1.7) * 0.05, c.z - (wide ? 3.5 : 4.4) * K); camera.lookAt(c.x + off, c.y + (wide ? 1.34 : 0.9) * K, c.z); camera.fov = 42; camera.updateProjectionMatrix();
}

// The graphics card works through one queue. With frames of ours piled up in it the tracking thread would wait behind all of them, so while
// that thread is at work a frame is only sent when the one before is finished (not on the next screen refresh, but the moment it is), and no
// more than a couple of frames are drawn for each answer: hands and picture take turns.
const gate = { depth: 1, per: 2, since: 0, q: [], n: 0, at: 0, poll: 0 };
function gateShut() {
  if (!track.worker) return false; const gl = renderer.getContext(); while (gate.q.length && gl.getSyncParameter(gate.q[0], gl.SYNC_STATUS) === gl.SIGNALED) gl.deleteSync(gate.q.shift());
  const now = performance.now(); if (gate.q.length && now - gate.at > 500) gate.q.length = 0;   // never wait for ever
  if (!hand.present && !selector.present) return gate.q.length > gate.depth;   // no hand to follow: the picture comes first
  return gate.q.length >= gate.depth || (track.busy && gate.since >= gate.per && now - track.at < 80);
}
function sendFrame() { gate.n++; gate.since++; if (track.worker) { const gl = renderer.getContext(); gate.at = performance.now(); gate.q.push(gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)); gl.flush(); } }
function openGate() { gate.since = 0; if (gate.poll) { clearTimeout(gate.poll); pollGate(); } }
function pollGate() { gate.poll = 0; if (debugPaused) return; if (gateShut()) gate.poll = setTimeout(pollGate, 1); else frame(); }
function loop() {
  requestAnimationFrame(loop); if (debugPaused) return;
  if (gateShut()) { if (!gate.poll) gate.poll = setTimeout(pollGate, 1); return; }
  clearTimeout(gate.poll); gate.poll = 0; frame();
}
// The time between two frames is measured a little wrong every time, and motion shows it as a tremble: go by the average and pay the difference back bit by bit
const pace = { d: 1 / 60, owe: 0 };
function evenStep(d) { if (Math.abs(d - pace.d) > 0.022) { pace.d = d; pace.owe = 0; return d; } pace.d += (d - pace.d) * 0.12; pace.owe += d - pace.d; const pay = pace.owe * 0.15; pace.owe -= pay; return Math.max(0.002, pace.d + pay); }
function frame() {
  const rawDt = DEBUG_DT ?? evenStep(Math.min(clock.getDelta(), 0.05)), now = performance.now();
  processHands(now);
  if (map.on) { mapFrame(rawDt, now); sendFrame(); return; }   // the scroll is open: the world stands still and is not drawn
  if (DEBUG_DT === null) updatePerf();
  if (DEBUG) updateDebug(rawDt);

  // ---- timing: hit-stop, then, for a boss's fall alone, a moment drawn "on threes" (after every spell it only looked like stutter) ----
  slowmo.t = Math.max(0, slowmo.t - rawDt);
  let dt = rawDt * (cine.t >= 0 ? 0.05 : slowmo.t > 0 ? 0.3 : 1) * (1 - 0.84 * slash.slow) * hollowTime();   // the world all but stops for an ultimate's cut-in, and slows after a perfect dodge
  if (coop.on) { dt = rawDt; hitStop = stepTimer = 0; }   // two computers, one clock: nothing slows down
  else if (hitStop > 0) { hitStop -= rawDt; dt = 0; }
  else if (stepTimer > 0) { stepTimer -= rawDt; stepAccum += dt; if (stepAccum >= 1 / 12) { dt = stepAccum; stepAccum = 0; } else dt = 0; }
  else stepAccum = 0;
  simT += dt;
  const t = simT;

  // ---- charge / overcharge (real time) ----
  const charging = inGame() && !player.dead && !cast && !cineOn() && ((hand.present && hand.gesture === 'open') || keyCharging || mouseCharging);
  if (charging && !wasCharging) sfxBloop();
  wasCharging = charging;
  if (charging) {
    charge = Math.min(1, charge + rawDt / 1.1);
    if (charge >= 1 && player.mp >= TIER_COST[2]) overcharge = Math.min(1, overcharge + rawDt / 1.0);
    if (overcharge >= 1 && !overDinged) { overDinged = true; sfxDing(); }
  } else if (!cast && cine.t < 0) { charge = Math.max(0, charge - rawDt * 0.15); overcharge = Math.max(0, overcharge - rawDt * 0.6); }
  if (overcharge < 1) overDinged = false;
  if (phase === 'menu') menuPose(rawDt);

  // ---- anticipation: the spell pulls back a few frames, then launches ----
  let windK = 0;
  if (cast) {
    cast.t += rawDt; windK = Math.min(cast.t / cast.dur, 1);
    if (cast.t >= cast.dur) { const c = cast; cast = null; windK = 0; release(c.tier, c.source); }
  }
  updateCine(rawDt); if (cine.t >= 0) windK = 0.6 + 0.4 * Math.sin(now * 0.02);

  // ---- aim ----
  const dz = (v, d) => Math.sign(v) * Math.max(Math.abs(v) - d, 0);
  if (hand.present) {
    if (hand.gesture !== 'fist' && hand.gesture !== 'sword' && !pinchHand.both) { aim.ty = -dz(hand.x - AIM_CENTER_X, 0.04) * 1.9; aim.tp = hand.gesture === 'lift' ? -0.04 : clamp(-dz(hand.y - 0.5, 0.04) * 1.0 - 0.04, -0.35, 0.4); }
  } else if (mouseAim && inGame() && !slash.q && !(track.on && now - hand.lostAt < 1500)) {
    aim.ty = -(mouseAim.x - 0.5) * 2.0; aim.tp = clamp(-(mouseAim.y - 0.5) * 0.9 - 0.04, -0.35, 0.4);
  }
  aim.ty = clamp(aim.ty, -1.35, 1.35);
  const k = 1 - Math.exp(-rawDt * 7);
  swingView(rawDt); aim.yaw += (aim.base + aim.ty - aim.yaw) * k; aim.pitch += (aim.tp + fly.look + foe.tilt - aim.pitch) * k;
  camera.rotation.set(aim.pitch + camTilt, aim.yaw, 0);
  shake *= Math.exp(-rawDt * 6);
  updateHop(rawDt); updateMovement(rawDt); updateGates(rawDt);
  if (duo.lie) layDown(charModel, 0); updateCharacter(rawDt, 1 - visOpen, windK); if (duo.lie) { layDown(charModel, duo.lie); charModel.updateMatrixWorld(true); }   // the pose is worked out standing
  camera.position.copy(camBase).add(tmpV2.set((Math.random() - 0.5) * shake * 0.14, (Math.random() - 0.5) * shake * 0.14, 0));
  fovKick *= Math.exp(-rawDt * 8);
  camera.position.add(FX.kick); camera.rotation.z = FX.roll; glideCamera();
  if (duo.lie > 0.01) { const e = smooth01(duo.lie); camera.position.y += 1.5 * e; camera.position.x += Math.sin(aim.yaw) * 1.7 * e; camera.position.z += Math.cos(aim.yaw) * 1.7 * e; camera.rotation.x += (-0.30 - camera.rotation.x) * e; }   // beaten: you see yourself lying there, and who is coming
  camera.fov = camFov + (viewMode === 'third' ? 7 * foe.far - 7 * rival.zoom : 0) + fovKick * 7 - charge * 3 - overcharge * 5;   // leans in while mana gathers, snaps back on release
  applyCineCamera(); arriveCamera(rawDt); camera.updateProjectionMatrix();
  if (editorOpen) updateEditorCamera(now); else if (phase === 'menu' && viewMode === 'third') menuCamera(now);
  if (dbgCam) { const c = charRoot.position; camera.position.set(c.x + dbgCam[0], c.y + dbgCam[1], c.z + dbgCam[2]); camera.lookAt(c.x + dbgCam[3], c.y + dbgCam[4], c.z + dbgCam[5]); camera.fov = dbgCam[6]; camera.updateProjectionMatrix(); }

  // ---- procedural first-person hand ----
  const targetOpen = cast ? 1 : hand.present ? hand.openness : (keyCharging || mouseCharging) ? 1 : 0.55;
  visOpen += (targetOpen - visOpen) * (1 - Math.exp(-rawDt * 14));
  const curl = 1 - visOpen;
  for (const f of fingers) { f.j0.rotation.x = curl * 1.35; f.j1.rotation.x = curl * 1.7; }
  thumb.j0.rotation.x = curl * 0.7; thumb.j1.rotation.x = curl * 1.0;
  recoil *= Math.exp(-rawDt * 7);
  handRoot.position.set(HAND_BASE.x - recoil * 0.06 + windK * 0.02, HAND_BASE.y + Math.sin(now * 0.0022) * 0.008 + recoil * 0.05 - windK * 0.02, HAND_BASE.z - recoil * 0.22 + windK * 0.09);

  // ---- the forming spell: element look, size, overcharge ----
  const e = ELEMS[elem];
  const s = (0.012 + charge * 0.06) * (1 + overcharge * 0.6) * (1 + Math.sin(now * 0.03) * 0.06 * charge) * (1 + windK * 0.3);
  orb.scale.setScalar(s); orb.visible = charge > 0.01;
  const look3 = orbLooks[elem]; orbLooks.forEach((o, i) => { o.group.visible = i === elem; });
  aimFwd(tmpV); if (elem !== 3) tmpV.y -= 1.1; orb.getWorldQuaternion(_cq).invert();      // the flame licks upward, whatever the hand is doing
  look3.group.quaternion.copy(_cq).multiply(aimQ(tmpV)); if (elem === 3) look3.group.rotateZ(now * 0.02);
  look3.update(rawDt * (1 + overcharge));
  palmGlow.material.opacity = Math.min(0.3, charge * 0.35) * (0.8 + 0.2 * Math.sin(now * 0.012));
  handLight.intensity = charge * 0.12;
  if (dt > 0 || phase === 'menu') spawnHandMana(Math.max(dt, rawDt), charging);

  // ---- world simulation ----
  updateFlow(rawDt);
  for (const m of [...monsters]) m.update(dt, t);
  updateFoe(dt, rawDt); updateRival(dt, rawDt);
  stepPhysics(dt);
  if (dt > 0) updateSnowballs(dt);
  if (scarecrow.group.visible) { scarecrow.wob *= Math.exp(-dt * 3); scarecrow.group.rotation.z = Math.sin(t * 18) * 0.18 * scarecrow.wob; }
  updateProjectiles(dt, t, now); updateMissiles(dt, t); updateCuts(dt); updateMarks(dt);
  updateCastFX(rawDt, charging); updateShards(rawDt); updateVfx(dt, rawDt); updateCombo(rawDt); updateHero(rawDt, dt); if (duo.lie) snuff(duo.lie); if (link.state !== 'off') duoFrame(rawDt, dt);
  FOCUS.target = cine.t >= 0 ? 0.92 : Math.max(charge * 0.28 + overcharge * 0.5, ults.length || cine.play ? 0.62 : 0);
  updateEffects(dt);
  place.now.update?.(dt, t, rawDt);
  updateSkills(dt, rawDt, now);
  updateStructures(); updateBlade(rawDt); updateBlank(rawDt, dt); updateAirStrokes(rawDt); updateRifts(dt, rawDt); updateHound(rawDt, dt);
  updateMood(rawDt, dt); if (dt > 0) updatePillars(dt);
  updateSmoke(dt); updateStone(dt); worldFX.update(dt); mistFX.update(dt); handFX.update(dt);
  windUniform.value = t;

  // ---- post uniforms ----
  camera.updateMatrixWorld(true); cullPlantsBehind(); keepLand(); gatherGlows(); for (let i = 0; i < GLOWS; i++) { post.uniforms.uGP.value[i].copy(glowPos[i]); post.uniforms.uGC.value[i].copy(glowCol[i]); }
  { const th = Math.tan(camera.fov * 0.5 * 0.0174533); post.uniforms.uTan.value.set(th * camera.aspect, th); post.uniforms.uNF.value.set(camera.near, camera.far); }
  blankLook(); const op = orb.getWorldPosition(tmpV).project(camera);
  post.uniforms.uOrb.value.set(op.x * 0.5 + 0.5, op.y * 0.5 + 0.5, charge * 0.6 + (charging ? 0.25 : 0) + windK * 0.6 + overcharge * 0.6);
  post.uniforms.uTime.value = now * 0.001;
  post.uniforms.uVig.value = charge * 0.05 + windK * 0.05 + overcharge * 0.09;
  post.uniforms.uVigCol.value.set(...e.vig);
  player.hurt = Math.max(0, player.hurt - rawDt * 2.5);
  post.uniforms.uHurt.value = player.hurt;
  post.uniforms.uLow.value = inGame() && player.hp < 30 ? (0.55 + 0.45 * Math.sin(now * 0.006)) * (1 - player.hp / 30) : 0;
  const fp = tmpV.copy(FX.center).project(camera), fOk = fp.z < 1 && Math.abs(fp.x) < 1.4 && Math.abs(fp.y) < 1.4;
  post.uniforms.uRad.value = FX.rad * 0.45; post.uniforms.uLines.value = calmFlash ? 0 : FX.lines * (cineOn() ? 0.35 : 1);
  post.uniforms.uRadC.value.set(fOk ? fp.x * 0.5 + 0.5 : 0.5, fOk ? fp.y * 0.5 + 0.5 : 0.5); post.uniforms.uLineCol.value.set(PAL[e.id].hot.r, PAL[e.id].hot.g, PAL[e.id].hot.b);
  impactTimer -= rawDt;
  post.uniforms.uImpact.value = impactTimer > 0.045 ? 1 : impactTimer > 0 ? 2 : 0; post.uniforms.uImpD.value = Math.max(2, FX.center.distanceTo(camera.position) * (1 - 0.48 * fly.k));   // from the air the meadow below is nearer than the hit: only the hero turns to ink, not the ground
  for (let i = 0; i < MAX_WAVES; i++) {
    const u = post.uniforms.uWaves.value[i], w = waves[i];
    if (!w) { u.set(0, 0, 0, 0); continue; }
    const sp = tmpV2.copy(w.pos).project(camera), kk = w.t / w.dur;
    if (sp.z > 1) { u.set(0, 0, 0, 0); continue; }
    u.set(sp.x * 0.5 + 0.5, sp.y * 0.5 + 0.5, w.maxR * easeOut(kk), w.strength * (1 - kk));
  }

  // ---- HUD ----
  $('hpFill').style.width = (player.hp / player.maxHp * 100).toFixed(1) + '%'; $('hpText').textContent = Math.ceil(player.hp);
  $('mpFill').style.width = (player.mp / player.maxMp * 100).toFixed(1) + '%'; $('mpText').textContent = Math.floor(player.mp);
  $('scoreVal').textContent = score; $('killVal').textContent = stats.kills;
  const left = spawnQueue.length + monsters.filter((m) => m.alive).length;
  $('waveText').textContent = phase === 'tutorial' ? `修行中（${tutStep + 1}/5）` : phase === 'rest' ? (waveIdx < 0 ? '準備迎戰' : `第 ${waveIdx + 1} 波完成`) : phase === 'wave' ? (foe.on ? '終戰・無字帝' : rival.on ? '終章・硯中人' : `第 ${waveIdx + 1}/${raids().filter((w) => !w.emp && !w.self).length} 波・剩 ${left} 隻`) : '';
  if (bossRef) $('bossFill').style.width = Math.max(0, bossRef.hp / bossRef.maxHp * 100).toFixed(1) + '%';
  if (bossRef === foe) { $('crackFill').style.width = foe.crack.toFixed(1) + '%'; const s = `無字帝<small>弱點：${ELEMS[ELEM_IDS.indexOf(foe.weak)].name}</small>`; if (foe.label !== s) { foe.label = s; $('bossName').innerHTML = s; $('bossName').style.setProperty('--weak', cssOf(foe.weak)); } $('bossBar').classList.toggle('open', foe.down > 0); $('crackName').textContent = '破綻'; }
  if (bossRef === rival) { $('crackFill').style.width = rival.mp.toFixed(1) + '%'; const s = `硯中人${rival.weak ? `<small>弱點：${ELEMS[ELEM_IDS.indexOf(rival.weak)].name}</small>` : ''}`; if (rival.label !== s) { rival.label = s; $('bossName').innerHTML = s; $('bossName').style.setProperty('--weak', rival.weak ? cssOf(rival.weak) : '#fff'); $('crackName').textContent = '佢嘅墨'; } $('bossBar').classList.toggle('open', rival.down > 0); }
  document.body.classList.toggle('cine', cineOn()); document.body.classList.toggle('menu', phase === 'menu'); document.body.classList.toggle('arriving', phase === 'arrive'); document.body.classList.toggle('first', viewMode === 'first');
  elDivs.forEach((d, i) => { d.classList.toggle('on', i === elem); d.classList.toggle('banned', i === foe.ban); d.style.opacity = player.mp >= TIER_COST[0] ? 1 : 0.5; });
  fillEl.style.strokeDasharray = `${(charge * 75).toFixed(1)} 100`; overEl.style.strokeDasharray = `${(overcharge * 25).toFixed(1)} 100`;
  crossEl.classList.toggle('ready', charge >= MIN_CHARGE); crossEl.classList.toggle('on', charge > 0.04); crossEl.classList.toggle('over', overcharge >= 1);
  const tn = charge < MIN_CHARGE ? '' : TIER_NAMES[currentTier()]; if (tierEl.textContent !== tn) { tierEl.textContent = tn; tierEl.classList.remove('up'); void tierEl.offsetWidth; tierEl.classList.add('up'); }
  updateStatus(now);

  drawGates(); renderer.setRenderTarget(rt); renderer.render(scene, camera); scene.matrixWorldAutoUpdate = true; keepSeen();
  renderDaubs(); renderBloom();
  renderer.setRenderTarget(null); renderer.render(postScene, postCam); liftCurtain();
  sendFrame();
}
selectElem(1); selectElem(0);   // initialise element colours
setView(viewMode);
loop();

// debug hooks for automated testing
const DEBUG_HOOKS = {
  coop, link, mate, duo, pup, quarry, openRoom, joinRoom, setEye, turnEye, foe,
  scene, renderer, camera, rt, track, gate, hand, stats, cd: skillCd, refill: () => { player.mp = player.maxMp; player.hp = player.maxHp; }, charge: () => charge, frost: () => frost.active, move, face, selector, slash, wish, coach, HandReader, readHand, giveRoles, HAND_POSE, poseHand, rig: () => vrmState.rig, sign: houndSign, vrm: () => vrmState.vrm, hero, ANI, portrait: () => { renderPortrait(); return heroPortrait; }, lowerQuality, perf, pause: (b) => { debugPaused = b; }, FX, PAL,
  get state() { return { phase, waveIdx, hp: player.hp, mp: player.mp, monsters: monsters.length, alive: monsters.filter((m) => m.alive).length, score, kills: stats.kills, elem, tutStep, view: viewMode, projectiles: projectiles.length, phys: physObjs.length,
    hittables: hittables.length, aimPt: getAimPoint().toArray().map((v) => v.toFixed(1)).join(','), orb: orb.getWorldPosition(new THREE.Vector3()).toArray().map((v) => v.toFixed(2)).join(','),
    rocks: physObjs.filter((o) => o.rock).map((o) => { const p = o.body.translation(), v = o.body.linvel(); return `${p.x.toFixed(1)},${p.y.toFixed(1)},${p.z.toFixed(1)} v=${Math.hypot(v.x, v.y, v.z).toFixed(1)} landed=${o.landed} hits=${o.hitSet.size}`; }),
    proj: projectiles.map((p) => `${p.el.id}${p.dead ? '(dead)' : ''}@${p.pos.toArray().map((v) => v.toFixed(1)).join(',')}`),
    mons: monsters.filter((m) => m.alive).map((m) => `${m.type}${m.frozenT > 0 ? '(frozen)' : m.slowT > 0 ? '(slow)' : ''}:${Math.round(m.hp)}/${m.maxHp}@${m.center(new THREE.Vector3()).toArray().map((v) => v.toFixed(1)).join(',')}`) }; },
  setCharge: (c, o = 0) => { charge = c; overcharge = o; }, elem: (i) => selectElem(i), fire: () => fire('test'),
  emp: () => { buildEmperor(); return { emp, empU, poseEmperor, showEmperor, foe, WORDS, DEEDS }; }, king: () => { endTutorial(); meetKing(); },
  rival, DEED3, shade, faceSelf, rivalSees, act, awaitsYou, player, sea, seaU, seaRing, twin, twinU, lentNums, tMove, tFly, tAim, tSlash, buildTwin, showTwin, placeTwin, stepTwin, twinGhost, twinAt,
  spawn: (type) => spawnMonster(type), spawnAt: (type, x, z) => new Monster(type, x, z), monList: () => monsters,
  react: (a, b, i = 0) => { const h = monsters.filter((m) => m.alive)[i], P = { water: ELEMS[0], fire: ELEMS[1], earth: ELEMS[2], wind: ELEMS[3], thunder: THUNDER, frost: FROST }; for (const e of [a, b]) damageTarget(h, P[e], 5, AXIS_Y, 0, h.center(new THREE.Vector3())); },
  blast: (x, z, R, name, y = 0.5) => blast(new THREE.Vector3(x, groundH(x, z) + y, z), R, name), puffs, post,
  camAt: (...a) => { dbgCam = a.length ? a : null; }, freeze: () => { for (const m of monsters) m.stun = 999; }, wave: (i) => { endTutorial(); startWave(i); }, endTut: () => endTutorial(),
  hurt: (d) => hurtPlayer(d), dodge: (d, f) => dodge(d, 'test', f), see: useFace, aimer: aim, clearMonsters: () => { for (const m of [...monsters]) m.remove(); }, strafe: (x) => { move.target = x; }, pos: () => PLAYER_POS.toArray().map((v) => v.toFixed(2)).join(','), dome: (x, z) => spawnDome(new THREE.Vector3(x, 0, z), 14), sky: () => castSkyLightning('test'), mood: (k) => { MOOD.target = k; MOOD.k = k; }, pillars: () => spawnPillarWave(null), camera, hound, HB, HOUND_POSE, maw, callHound: () => { skillCd.hound = 0; player.mp = player.maxMp; return callHound('test'); }, s2w: (x, y, d) => screenToWorld(x, y, d).toArray(), blade: { glyphs, slash, needles, ov, sword, scars, panes, slits, crack }, pen: { start: slashStart, add: slashAddPoint, end: slashRelease },
  ruins: () => structures.map((st) => `${st.blocks.filter((b) => b.loose).length}/${st.blocks.length}`).join(' '), lightning: () => castLightning('test'), wall: () => raiseWall('test'), wardOn: (b) => { ward.key = b; }, frostOn: (b) => { frost.key = b; },
  shootAt: (el, tier, x, y, z) => { const start = orb.getWorldPosition(new THREE.Vector3()), p = new THREE.Vector3(x, y, z), e = ELEMS[el];
    if (tier === 2) castUlt(e, start, p); else if (e.id === 'earth') spawnRockShot(start, p, tier); else spawnBolt(e, tier, start, p); },
  map, saga, SAGA, openMap, pickPlace, winPlace, endGame: (w) => endGame(w), startGame, curtain, arrive,
  relP, reach, setBoneC, _HX, film: cine, projectiles, castBlank, hollows, ringed, hollowBusy, jumpMate, drain, gather, hold3, clearBlank, trackHold, HUSH, hop, gates, page, openGates, hopGo, pullGates, gateSpots, pinchHand, trackPinch, useHands, landMark, airStrokes, clearGates, GATE,
  THREE, place, PLACES, newPlace, goPlace, newLand, paint, toon,
  fly, inReach, trackLift, preyAhead, preyNear, HOMING, cine: (i, x, z) => startCine(i, new THREE.Vector3(x, 0, z)), volley: (i, x, z) => volley(i, onGround(new THREE.Vector3(x, 0, z)).setY(groundH(x, z) + 1)), muzzle: (i, tier) => { const st = orb.getWorldPosition(new THREE.Vector3()); muzzle(ELEMS[i], tier, st, aimFwd(new THREE.Vector3())); }, fx: () => ({ sigils: sigils.length, missiles: missiles.length, ults: ults.length, cuts: cuts.length, focus: FOCUS.k, cine: cine.t, combo: combo.n }),
  tick: (n, dt = 1 / 30) => { DEBUG_DT = dt; try { for (let i = 0; i < n; i++) frame(); } finally { DEBUG_DT = null; } }, view: (v) => setView(v), aim: (yaw, pitch) => { aim.ty = yaw; aim.tp = pitch; },
};
if (DEBUG) window.__game = DEBUG_HOOKS;
