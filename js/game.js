/* ======================= Casting ======================= */
const MIN_CHARGE = 0.15;
const SPELL_NAMES = [['水彈', '炎彈', '岩彈', '風刃'], ['水蛇連彈', '爆炎連鎖', '貫岩槍', '裂地風牙']];
const aimFwd = (out) => out.set(0, 0, -1).applyEuler(_aimE.set(aim.pitch, aim.yaw, 0, 'YXZ'));
const _aimE = new THREE.Euler();
let charge = 0, overcharge = 0, lastFire = -1e9, recoil = 0, started = false;
let keyCharging = false, mouseCharging = false, mouseAim = null, flashMsg = '', flashMsgUntil = 0;
let cast = null;
let simT = 0, stepTimer = 0, stepAccum = 0, hitStop = 0, impactTimer = 0, shake = 0, fovKick = 0, wasCharging = false;
const slowmo = { t: 0 };
const aim = { yaw: 0, pitch: -0.04, ty: 0, tp: -0.04, base: 0, swing: 0, find: false };   // ty, tp: where the hand points, seen from base, the way the camera faces
const raycaster = new THREE.Raycaster();
const _sph = new THREE.Sphere(), _hitPt = new THREE.Vector3();
function getAimPoint() {
  camera.updateMatrixWorld(true);
  raycaster.setFromCamera({ x: 0, y: 0 }, camera);
  const ray = raycaster.ray; let best = Infinity, pt = null;
  for (const h of hittables) {
    if (!h.alive || h.dull) continue;
    _sph.set(h.center(tmpC), h.radius * 1.5 + 0.35 + 0.9 * fly.k);   // gentle aim assist: gesture aiming is never pixel-precise
    if (ray.intersectSphere(_sph, _hitPt)) { const d = _hitPt.distanceTo(ray.origin); if (d < best && d > 2) { best = d; pt = h.center(new THREE.Vector3()); } }
  }
  const g = raycaster.intersectObject(place.now.floor || ground, false)[0];
  if (g && g.distance < best) pt = g.point.clone();
  return pt || ray.at(90, new THREE.Vector3());
}
function currentTier() { return overcharge >= 1 ? 2 : charge >= 0.55 ? 1 : 0; }
function fire(source) {
  const now = performance.now();
  if (!inGame() || player.dead || cast || cineOn() || charge < MIN_CHARGE || now - lastFire < 330) return false;
  if (foe.ban === elem) { charge = overcharge = 0; lastFire = now; tell(`${ELEMS[elem].name}系被禁：轉屬性，或者用墨刃斬爛個「禁」字`, 1500); sfxFizzle(); return false; }
  let tier = currentTier();
  while (tier > 0 && player.mp < TIER_COST[tier]) tier--;
  if (player.mp < TIER_COST[tier]) { flashMsg = '💤 魔力不足！'; flashMsgUntil = now + 900; charge = 0; overcharge = 0; sfxFizzle(); return false; }
  cast = { t: 0, tier, source, dur: tier === 2 ? 0.2 : 0.1 }; lastFire = now;
  return true;
}
function throwSpell(el, tier, start, aimPt) {
  if (tier === 0) { if (el.id === 'earth') spawnRockShot(start, aimPt, tier); else spawnBolt(el, tier, start, aimPt); }
  else if (el.id === 'water') { spawnBolt(el, tier, start, aimPt); volley(0, aimPt); } else if (el.id === 'fire') chainBlast(aimPt); else if (el.id === 'earth') rockLance(start, aimPt); else gale(aimPt);
}
function release(tier, source) {
  const el = ELEMS[elem];
  player.mp -= TIER_COST[tier]; stats.casts[elem]++; wrote(ELEMS[elem].name); if (tier === 2) stats.ults++;
  const start = orb.getWorldPosition(new THREE.Vector3());
  const aimPt = getAimPoint();
  if (tier === 2) { flashMsgUntil = 0; startCine(elem, aimPt); return; }   // the cinematic casts it when the cut-in ends
  charge = 0; overcharge = 0;
  const dir = aimPt.clone().sub(start).normalize();
  throwSpell(el, tier, start, aimPt); muzzle(el, tier, start, dir); if (coop.on) mail('sp', tier, elem, ...flat3(start), ...flat3(aimPt));
  fovKick = 0.6 + tier * 0.4; recoil = 1; shake = Math.min(1, shake + 0.1 + tier * 0.15);
  if (el.id === 'water') sfxLaunch(0.4 + tier * 0.3); else if (el.id === 'fire') sfxFire(0.4 + tier * 0.3); else if (el.id === 'earth') sfxRock(0.3 + tier * 0.2); else sfxWind(0.4 + tier * 0.3);
  flashMsg = `${TIER_NAMES[tier]}・${SPELL_NAMES[tier][elem]}`; flashMsgUntil = performance.now() + 800;
  charCast(tier);
  for (let i = 0; i < 40; i++) {
    tmpV.randomDirection(); const sp = rand(0.4, 1.4);
    handFX.spawn(ORB_POS.x, ORB_POS.y, ORB_POS.z, tmpV.x * sp, tmpV.y * sp, tmpV.z * sp, rand(0.2, 0.4), rand(0.012, 0.03), el.c0[0], el.c1, 0, 3);
  }
}

/* ======================= Game flow: tutorial, waves, end ======================= */
const WAVES = [
  { list: [['slime', 8]], label: '墨爪 ×8', hint: '弱點：🔥 火' },
  { list: [['slime', 6], ['orc', 3]], label: '墨爪 ×6・鎧鬼 ×3', hint: '鎧鬼弱點：🪨 土' },
  { list: [['stag', 2], ['ghost', 4], ['slime', 2]], label: '枯角 ×2・鴉面 ×4', hint: '枯角低頭刨地就係要衝：閃開，或者引佢撞石。弱點：🔥 火' },
  { list: [['stag', 2], ['orc', 3], ['ghost', 2], ['dragon', 4]], label: '混合大軍 + 墨蛟 ×4', hint: '墨蛟會衝撞，弱點：💧 水' },
  { list: [['stag', 2], ['slime', 3]], label: '頭領：鎧鬼大將', hint: '弱點：🪨 土・佢行近就會一拳揼落嚟，向後退！', boss: true, lead: { of: 'orc', name: '鎧鬼大將', size: 1.85, hp: 720, speed: 1.9, dmg: 20, score: 300 } },
];
const TUT = [
  { el: 0, text: '修行 1/5：用 💧 水系打中稻草人', hint: '左手舉 1 隻手指／按 1，右手張開儲氣再握拳' },
  { el: 1, text: '修行 2/5：轉 🔥 火系再打', hint: '左手舉 2 隻手指／按 2' },
  { el: 2, text: '修行 3/5：轉 🪨 土系（會拋物線飛）', hint: '左手舉 3 隻手指／按 3' },
  { el: 3, text: '修行 4/5：轉 🌪️ 風系（又快又貫穿）', hint: '左手舉 4 隻手指／按 4' },
  { ult: true, text: '修行 5/5：儲滿氣再撐 1 秒，放「上級魔法」', hint: '準星個光環儲滿，出現「上級」先放手，咩屬性都得' },
];
let phase = 'menu', tutStep = 0, waveIdx = -1, spawnQueue = [], spawnT = 0, restT = 0, bossRef = null;
const inGame = () => phase === 'tutorial' || phase === 'wave' || phase === 'rest';
function banner(main, sub, ms = 2600) {
  $('bannerMain').textContent = plain(main); $('bannerSub').textContent = plain(sub || '').replace(/(弱點：|弱點)\s*/g, '$1');
  const b = $('banner'); b.classList.add('show'); clearTimeout(banner.t); banner.t = setTimeout(() => b.classList.remove('show'), ms);
}
function clearBattlefield() {
  for (const m of [...monsters]) m.remove();
  for (const sb of [...snowballs]) { if (sb.mesh.parent) { scene.remove(sb.mesh); scene.remove(sb.ring); } }
  snowballs.length = 0; hittables.length = 0;
  for (const w of walls) { physics.removeRigidBody(w.body); scene.remove(w.mesh); } walls.length = 0;
  rebuildRuins(); resetBossArena(); clearArcana(); clearFoe(); clearRival(); clearHop(); clearGates(); clearBlank();
  resetMove();
  for (let i = physObjs.length - 1; i >= 0; i--) removePhysObj(i);
}
const raids = () => place.now.waves || WAVES;
function startGame() { resetBattle(); launch(); }
function resetBattle() {
  clearBattlefield();
  Object.assign(player, { hp: 100, mp: 100, dead: false, hurt: 0 });
  Object.assign(stats, { kills: 0, casts: [0, 0, 0, 0], ults: 0, time: 0, combo: 0, reactions: 0, marks: {} }); score = 0; charge = overcharge = 0; aim.ty = aim.yaw = 0; combo.n = combo.t = 0; $('combo').classList.remove('show'); selectElem(0);
  charRevive(); $('end').style.display = 'none'; $('bossBar').style.display = 'none'; $('skipTut').style.display = 'none'; scarecrow.group.visible = false;
}
// straight to the last fight
function meetKing() { perf.grace = Math.max(perf.grace, 3); scarecrow.group.visible = false; startWave(raids().length - 1); }
function launch() {
  if (map.king) { map.king = false; if (raids().at(-1).emp || coop.on) { meetKing(); return; } }
  perf.grace = Math.max(perf.grace, 3);   // the first seconds in a new place say nothing about how fast this computer is
  if ($('skipTutChk').checked || saga.taught) { scarecrow.group.visible = false; startWave(0); }
  else {
    phase = 'tutorial'; tutStep = 0; scarecrow.group.visible = true; scarecrow.alive = true; hittables.push(scarecrow);
    $('skipTut').style.display = 'block'; banner('修行開始', '先學識四系魔法');
  }
}
function onScarecrowHit(el) {
  if (phase !== 'tutorial') return;
  const step = TUT[tutStep]; const p = scarecrow.center(new THREE.Vector3());
  if (step.ult) return;
  if (ELEMS.indexOf(el) === step.el) { popup('✔ 做得好！', p, true); sfxDing(); nextTut(); }
  else popup(`要用 ${ELEMS[step.el].icon} ${ELEMS[step.el].name}系！`, p, false, 'hurt');
}
function onUltCast() { if (phase === 'tutorial' && TUT[tutStep].ult) { setTimeout(() => banner('上級魔法！', '修行完成'), 300); setTimeout(nextTut, 1800); } }
function nextTut() {
  tutStep++;
  if (tutStep >= TUT.length) endTutorial();
}
function endTutorial() {
  if (phase !== 'tutorial') return;
  $('skipTut').style.display = 'none'; saga.taught = true;
  scarecrow.alive = false; scarecrow.group.visible = false;
  const i = hittables.indexOf(scarecrow); if (i >= 0) hittables.splice(i, 1);
  player.mp = player.maxMp;
  phase = 'rest'; restT = 3; waveIdx = -1;
}
$('skipTut').onclick = endTutorial;
function startWave(i) {
  waveIdx = i; phase = 'wave';
  const w = raids()[i]; spawnQueue = []; if (w.emp) { faceKing(); return; } if (w.self) { faceSelf(); return; }
  for (const [type, n] of w.list) for (let k = 0; k < n; k++) spawnQueue.push(type);
  for (let k = spawnQueue.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [spawnQueue[k], spawnQueue[j]] = [spawnQueue[j], spawnQueue[k]]; }
  if (w.boss) spawnQueue.unshift(...(w.lead ? ['lead'] : spawnQueue.splice(spawnQueue.indexOf('yeti'), 1)));   // the one the others follow comes first
  spawnT = 1.2;
  banner(w.boss ? (i < raids().length - 1 ? '守門之戰' : '⚠️ 最終波 ⚠️') : `第 ${i + 1} 波`, `${w.label}　${w.hint}`, 3200); sfxHorn();
  if (w.boss) { MOOD.target = 1; pillarT = 9; }
}
function bossDead() {
  const bossRef0 = bossRef;
  bossRef = null; $('bossBar').style.display = 'none';
  banner(`${bossRef0 ? bossRef0.def.name : '頭目'}被打倒！`, '', 2000);
  if (bossRef0) { const c = bossRef0.center(new THREE.Vector3()), dx = c.x - PLAYER_POS.x, dz = c.z - PLAYER_POS.z, d = Math.hypot(dx, dz) || 1, lead = bossRef0.def.lead, out = Math.max(0, (lead ? 13 : 0) - d); spawnDome(c.set(c.x + dx / d * out, c.y, c.z + dz / d * out), lead ? 10 : 18); }   // a leader falls at arm's length: the blast is smaller, and a little further off, or it would fill the picture
  hitStop = 0.12; stepTimer = 0.6;
}
function updateFlow(dt) {
  if (phase === 'wave') {
    stats.time += dt;
    spawnT -= dt;
    if (spawnT <= 0 && spawnQueue.length) {
      const type = spawnQueue.shift(); const m = type === 'lead' ? spawnMonster(raids()[waveIdx].lead.of, leadDef(raids()[waveIdx].lead)) : spawnMonster(type);
      if (m.def.boss) { bossRef = m; $('bossName').textContent = m.def.name; $('bossBar').style.display = 'block'; }
      spawnT = raids()[waveIdx].boss ? 3.5 : rand(0.9, 1.6);
    }
    if (!spawnQueue.length && !monsters.some((m) => m.alive) && !foe.alive && !rival.alive) {
      if (waveIdx === raids().length - 1) { phase = 'over'; restT = foe.on ? 11 : rival.on ? 10.5 : place.now.finale || 1.5; }   // counted in the game's own time, so that opening the map meanwhile does no harm
      else { phase = 'rest'; restT = 5; const n = raids()[waveIdx + 1]; if (n.emp) { MOOD.target = 0; banner(n.label, n.hint, 4600); } else banner('擊退成功！', `下一波：${n.label}　${n.hint}`, 4200); }
    }
  } else if (phase === 'rest') {
    stats.time += dt;
    restT -= dt; player.hp = Math.min(player.maxHp, player.hp + dt * 5); player.mp = Math.min(player.maxMp, player.mp + dt * 15);
    if (restT <= 0) startWave(waveIdx + 1);
  } else if (phase === 'over') { restT -= dt; if (restT <= 0) endGame(true); }
  if (inGame() && !player.dead) player.mp = Math.min(player.maxMp, player.mp + dt * 9);
}
function endGame(win) {
  if (phase === 'menu') return;
  phase = win ? 'won' : 'lost';
  keyCharging = mouseCharging = false; charge = overcharge = 0;
  if (win) sfxWin();
  const fav = stats.casts.indexOf(Math.max(...stats.casts));
  const mm = Math.floor(stats.time / 60), ss = String(Math.floor(stats.time % 60)).padStart(2, '0');
  const gift = win ? winPlace(place.now.id, score) : null; $('endTitle').textContent = win ? '勝利' : '戰敗'; $('endPlace').textContent = place.now.name; $('endGift').textContent = gift ? (SAGA.every((p) => saga.won[p.id]) ? `取回最後一寶：${gift}，四寶齊喇` : `取回四寶之一：${gift}`) : ''; const lost = win ? null : raids()[waveIdx], king = !!(lost?.emp || lost?.self), who = lost?.self ? rival : foe; $('btnRetry').textContent = `再戰${who.def.name}`; $('btnRetry').style.display = king ? '' : 'none'; $('btnMap').className = win ? 'primary' : 'secondary'; $('btnAgain').className = win || king ? 'secondary' : 'primary'; $('btnAgain').style.display = lost?.self ? 'none' : ''; $('btnAgain').textContent = king ? '由第一波打過' : '再玩一次';
  $('endStats').innerHTML = `分數：<b>${score}</b><br>擊倒魔物：<b>${stats.kills}</b><br>${win ? '' : king ? `${who.def.name}仲剩：<b>${Math.max(1, Math.ceil(who.hp / who.maxHp * 100))}%</b><br>` : `去到：第 ${Math.max(1, waveIdx + 1)} 波<br>`}最常用屬性：<b>${stats.casts[fav] ? `${ELEMS[fav].name}系` : '—'}</b>${stats.casts[fav] ? `（${stats.casts[fav]} 次）` : ''}<br>上級魔法：<b>${stats.ults}</b> 次<br>最高連擊：<b>${stats.combo}</b>　元素反應：<b>${stats.reactions}</b> 次<br>時間：<b>${mm}:${ss}</b>`;
  $('end').style.display = 'grid'; if (coop.on) duoEnd(win);
}
$('btnAgain').onclick = () => { initAudio(); if (coop.on) againTogether(duo.place === 2 ? 3 : 2); else startGame(); };
$('btnRetry').onclick = () => { initAudio(); if (coop.on) againTogether(duo.place); else { resetBattle(); meetKing(); } };
$('btnMap').onclick = () => { initAudio(); if (coop.on) partWays(); openMap(); };

/* ======================= Stand-in character: Wizard (CC0), fetched only when the hero cannot be loaded ======================= */
const wizard = { root: null, mixer: null, actions: {}, fist: null, cur: null, lockT: 0 };
async function loadWizard() {
  const g = await gltfLoader.loadAsync('./assets/characters/Wizard.gltf');
  const s = g.scene; s.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(s), sc = 1.75 / (box.max.y - box.min.y);
  s.scale.setScalar(sc); s.position.y = -box.min.y * sc;
  s.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; if ('metalness' in o.material) { o.material.metalness = 0; o.material.roughness = Math.max(0.55, o.material.roughness); } } if (/^Fist\.?R$/.test(o.name)) wizard.fist = o; });   // GLTFLoader strips the "." from node names
  wizard.root = s; charModel.add(s);
  wizard.mixer = new THREE.AnimationMixer(s);
  const map = { idle: 'Idle', charge: 'Idle_Attacking', cast: 'Spell1', ult: 'Spell2', hit: 'RecieveHit', death: 'Death' };
  for (const [k, n] of Object.entries(map)) {
    const clip = THREE.AnimationClip.findByName(g.animations, n); if (!clip) continue;
    const a = wizard.mixer.clipAction(clip);
    if (['cast', 'ult', 'hit', 'death'].includes(k)) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; }
    wizard.actions[k] = a;
  }
  wizPlay('idle'); setView('third');
}
function wizPlay(k, fade = 0.15) { const a = wizard.actions[k]; if (!a || wizard.cur === a) return; a.reset().fadeIn(fade).play(); if (wizard.cur) wizard.cur.fadeOut(fade); wizard.cur = a; }
function wizOnce(k, lock) { const a = wizard.actions[k]; if (!a) return; a.reset().fadeIn(0.08).play(); if (wizard.cur && wizard.cur !== a) wizard.cur.fadeOut(0.08); wizard.cur = a; wizard.lockT = lock; }
function charCast(tier) { if (wizard.root) wizOnce(tier === 2 ? 'ult' : 'cast', tier === 2 ? 0.9 : 0.55); }
function charHit() { if (wizard.root && !player.dead) wizOnce('hit', 0.45); }
function charDie() { if (wizard.root) wizOnce('death', 99); }
function charRevive() { if (wizard.root) { wizard.lockT = 0; wizard.cur = null; wizard.mixer.stopAllAction(); wizPlay('idle', 0); } }

/* ======================= View modes and spell-rig placement ======================= */
let viewMode = 'third', camTilt = 0, camFov = 70;
const nobody = () => !vrmState.vrm && !wizard.root;   // the hero is still on the way: the title screen shows their circle, waiting
const PIVOT_ROT = handPivot.rotation.clone();
function applyRig() {
  const v = vrmState.vrm;
  if (wizard.root) wizard.root.visible = !v && viewMode === 'third';
  if (v) {
    handPivot.scale.setScalar(vrmState.rig.scaleBase * (viewMode === 'first' ? 0.75 : 1.6));
    PROC_PARTS.forEach((o) => { o.visible = false; }); handRoot.visible = false; charModel.visible = true;
    return;
  }
  if (viewMode === 'third') {
    scene.add(handPivot); PROC_PARTS.forEach((o) => { o.visible = false; }); handRoot.visible = false; handPivot.scale.setScalar(1.5);
  } else {
    handRoot.add(handPivot); handPivot.position.set(0, 0, 0); handPivot.rotation.copy(PIVOT_ROT); handPivot.scale.setScalar(1);
    PROC_PARTS.forEach((o) => { o.visible = true; }); handRoot.visible = true;
  }
}
function setView(view) {
  viewMode = view;
  const fp = vrmState.vrm?.firstPerson;
  if (fp) {
    if (view === 'first') { camera.layers.enable(fp.firstPersonOnlyLayer); camera.layers.disable(fp.thirdPersonOnlyLayer); }
    else { camera.layers.disable(fp.firstPersonOnlyLayer); camera.layers.enable(fp.thirdPersonOnlyLayer); }
  }
  applyRig();
  $('viewHint').style.display = (vrmState.vrm || wizard.root) ? 'block' : 'none';
}
function toggleView() { setView(viewMode === 'first' ? 'third' : 'first'); flashMsg = viewMode === 'first' ? '👁️ 第一人稱' : '🎥 第三人稱'; flashMsgUntil = performance.now() + 900; }
const _camFwd = new THREE.Vector3();
function updateCharacter(dt, curl, windK) {
  charRoot.rotation.y = aim.yaw; charRoot.updateMatrixWorld(true);
  const v = vrmState.vrm;
  if (v) {
    poseRig(vrmState.rig, aim.pitch, curl, windK, dt); v.update(dt);
    const rig = vrmState.rig, q = charRoot.quaternion;
    camTilt = viewMode === 'first' ? 0 : 0.02; camFov = viewMode === 'first' ? 70 : 60;
    if (viewMode === 'first') {
      rig.B('head').getWorldPosition(camBase);
      camBase.addScaledVector(rig.up, 0.06).addScaledVector(tmpA.copy(rig.fwd).applyQuaternion(q), 0.12);
    } else {
      const c = Math.cos(fly.look), s = Math.sin(fly.look), u = rig.headY * 0.15 + 0.4 + 0.75 * foe.far, b = 3.5 + 0.7 * fly.k + 2.1 * foe.far;   // in the air the camera swings up and round the shoulders as it looks down, so the hero keeps their place in the picture
      camBase.copy(rig.right).multiplyScalar(0.95).addScaledVector(rig.up, rig.headY * 0.8 + u * c - b * s).addScaledVector(rig.fwd, -b * c - u * s).applyQuaternion(q).add(charRoot.position); camBase.x -= move.lx; camBase.z -= move.lz; camBase.y -= fly.lag;
    }
    return;
  }
  camTilt = 0; camFov = 70;
  if (wizard.root) {
    wizard.lockT -= dt;
    if (wizard.lockT <= 0 && !player.dead) wizPlay(charge > 0.05 ? 'charge' : 'idle');
    wizard.mixer.update(dt);
  }
  if (nobody()) { camBase.set(0, 1.62, 0).add(charRoot.position); handPivot.position.copy(charRoot.position); handPivot.position.y += 1.3 + Math.sin(performance.now() * 0.0016) * 0.05; handPivot.quaternion.copy(basisQ(AXIS_Y, tmpB.set(0, 0, 1))); return; }
  if (viewMode === 'third' && wizard.root) {
    camBase.set(0.85, 2.1, 3.1).applyAxisAngle(AXIS_Y, aim.yaw).add(charRoot.position);
    // the spell rig floats in front of the wizard's right fist, facing where you aim
    charRoot.updateMatrixWorld(true);
    // anchor: in front of the right side of the chest (the fist hangs too low while idling)
    const hp = charRoot.localToWorld(tmpA.set(0.38, 1.3, -0.55));
    camera.getWorldDirection(_camFwd);
    const up = tmpB.copy(AXIS_Y).addScaledVector(_camFwd, -_camFwd.y).normalize();
    handPivot.position.copy(hp).addScaledVector(_camFwd, 0.05);
    handPivot.quaternion.copy(basisQ(up, _camFwd));
  } else {
    camBase.set(0, 1.62, 0).add(charRoot.position);
  }
}

