/* ======================= ⚔️ The fight with 硯中人, the one in the inkstone ======================= */
// Your own reflection. It looks like the hero, moves like the hero, and it can do only what the hero has shown it: every spell you cast is
// written on its page (rival.log), and from then on it is its spell too. The page is short, so it forgets the oldest line for each new one.
//   A move it has never seen always lands, and hurts.             (new)
//   A move that stands on its page three times is seen through.   (broken)
//   While you gather a spell it may brace itself for that very one: change the element before you let go and it has guessed wrong. (feint / held)
// It pays for its spells with ink, as you do. When the ink runs out it has to wait, and that is the time to strike. What it writes in the air
// before a spell can be cut through with the ink blade. Its weak side is always the element you use least.
// All of this is counting and remembering; nothing is guessed by a machine, so it costs next to nothing.
const PAGE = [6, 8, 10], TIMES_KNOWN = 3, RIVAL_AT = [1, 0.66, 0.33], RIVAL_PACE = [1, 0.88, 0.78], NAME_OF = { water: '水', fire: '火', earth: '土', wind: '風', frost: '冰', blade: '斬', hound: '犬', void: '空' }, FOUR = ['水', '火', '土', '風'];
const rival = { on: false, alive: false, hp: 1, maxHp: 1, mp: 100, stage: 0, weak: null, strong: null, radius: 0.95, stun: 0, chill: 0, mark: null, dt: 0, t: 0, run: [], marks: [], shots: [], signs: [], log: [], known: new Set(), tally: {}, sides: [], near: 12, guard: 0, iframe: 0, down: 0, stagT: 0, stagCd: 0, poise: 0, brace: null, braceCd: 0, dodgeCd: 0, strafe: 1, strafeT: 0, still: 0, vx: 0, vz: 0, face: 0, copy: false, met: false, last: 0, told: new Set(), just: '', cd: {}, reply: 0, noteT: 0, weakT: 0, peril: 0, hand: 0, slowT: 0, pushX: 0, pushZ: 0, gone: 0, big: 0, zoom: 0, casts: [], woke: false, placedT: 0,
  def: { name: '硯中人', hp: 6400, score: 2500, boss: true, vast: true, height: 1.9 }, center: (o) => o.copy(twin.spot).setY(twin.spot.y + 1.15), at: new THREE.Vector3(),
  soak: (n, el) => rivalSoak(n, el), hit(dmg, dir, kb, el) { hurtRival(el ? dmg : dmg * 0.6, dir, kb); }, numb() { rival.chill = 0; if (rival.guard <= 0) { rival.slowT = 2.4; popup('凍住佢對腳！', rival.center(new THREE.Vector3()).setY(3), false, 'weak'); } } };
rival.body = { translation: () => rival.center(rival.at), linvel: () => NIL, rotation: () => STILL, mass: () => 1, setLinvel() {}, setAngvel() {}, setTranslation() {}, applyImpulse() {}, setGravityScale() {}, lockRotations() {}, setLinearDamping() {}, setAngularDamping() {} };
const sayOnce = (k, s, ms = 2400) => { if (rival.told.has(k)) return false; rival.told.add(k); tell(s, ms); return true; }, over = (dy = 2.35) => rival.center(new THREE.Vector3()).setY(twin.spot.y + dy), quick3 = () => RIVAL_PACE[rival.stage];
function* wait3(s) { for (let t = 0; t < s; t += rival.dt) yield; }
function* span(s, f) { for (let t = 0; t < s;) { t += rival.dt; f(clamp(t / s, 0, 1)); yield; } }

/* ---- the page: what it has seen, newest last ---- */
const timesOn = (ch) => rival.log.reduce((n, o) => n + (o.ch === ch), 0);
function rivalSees(ch) {
  const R = rival; if (R.last > 0.9) R.ended = true; if (!R.alive || R.last) return; const n = timesOn(ch); let v = 'plain';
  if (coop.on && coop.eye !== coop.me) { R.casts.push({ ch, v, t: R.t, seen: R.t, used: true }); return; }   // two of you: it can only read the one it is looking at
  if (!R.known.has(ch)) v = 'new'; else if (R.brace && R.brace.ch !== ch) v = 'feint'; else if (n >= TIMES_KNOWN) v = 'broken'; else if (R.brace) v = 'held';
  if (R.down > 0 && v !== 'new') v = 'plain';   // on its knees it can only watch
  const o = { ch, v, t: R.t, seen: R.t, used: false }; writeDown(o); if (coop.on) { R.casts.push(o); if (R.casts.length > 14) R.casts.shift(); if (coop.guest) mail('saw', ch, v); }
}
// a line on its page. o.v: how the spell stood when it was cast
function writeDown(o) {
  const R = rival, { ch, v } = o; R.log.push(o); while (R.log.length > PAGE[R.stage]) R.log.shift(); R.known.add(ch); R.tally[ch] = (R.tally[ch] || 0) + 1; paintPage(true); if (R.brace) endBrace(); if (v === 'new' && R.known.size === 1) sayOnce('page', `佢學識咗「${ch}」：你用過嘅招，佢都會用`, 2600);
  if (coop.guest) return; if (v === 'broken') foresee(ch); if (R.copy) { R.run.push(mimic(ch)); cue('mim', ch); } tellPage();
}
const tellPage = () => cue('page', rival.log.map((o) => o.ch).join(''), [...rival.known].join(''));
const pageEl = $('page');
function paintPage(fresh) {
  const L = rival.log, gaps = Math.max(0, PAGE[rival.stage] - L.length); pageEl.innerHTML = '<em>佢記住</em>' + L.map((o, i) => `<b class="${timesOn(o.ch) >= TIMES_KNOWN ? 'read' : ''}${fresh && i === L.length - 1 ? ' in' : ''}">${o.ch}</b>`).join('') + '<b class="void"></b>'.repeat(gaps);
}
// it knows which side you like, once you have gone that way often enough
function sawDodge(dx, dz) { const R = rival; if (!R.alive || (coop.on && coop.eye !== coop.me)) return; const x = twin.spot.x - PLAYER_POS.x, z = twin.spot.z - PLAYER_POS.z, s = Math.sign(x * dz - z * dx); if (Math.abs(x * dz - z * dx) < 0.3 * Math.hypot(x, z)) return; sideSeen(s); if (coop.on) mail('side', s); }
const sideSeen = (s) => { rival.sides.push(s); if (rival.sides.length > 4) rival.sides.shift(); };
const habit = () => { const L = rival.sides, n = L.reduce((a, b) => a + b, 0); return rival.stage > 0 && L.length > 2 && Math.abs(n) >= 2 ? Math.sign(n) : 0; };
// where the hero will be: s seconds from now, and further off to the usual side when it has learned one
function ahead3(s, out, lean = 0) { const Q = quarry(), p = Q.p, x = twin.spot.x - p.x, z = twin.spot.z - p.z, d = Math.hypot(x, z) || 1, h = lean * habit(); return out.set(p.x + Q.vx * s * 0.75 - z / d * h, p.y, p.z + Q.vz * s * 0.75 + x / d * h); }
function pickWeak(shout) {   // it leans on what you use most, and stands open to what you leave aside
  if (coop.guest) return; const R = rival, n = (c) => R.tally[c] || 0, L = [...FOUR].sort((a, b) => n(a) - n(b) || Math.random() - 0.5), id = (c) => ELEM_IDS[FOUR.indexOf(c)]; const w = id(L[0]); R.strong = n(L[3]) > 2 ? id(L[3]) : null; R.weakT = 16; if (w === R.weak) return; openTo(w, shout); cue('weak', w, R.strong);
}
function openTo(w, shout) { const R = rival; R.weak = w; twinU.uHot.value.copy(PAL[w].body).lerp(INK_PAL.body, 0.25); if (shout && !R.signs.length) popup(`弱點：${FOUR[ELEM_IDS.indexOf(w)]}`, over(2.8), false, 'weak'); }

/* ---- being hit ---- */
const lineOf = (el) => { const L = coop.on ? rival.casts : rival.log; if (!el) return null; for (let i = L.length - 1; i >= 0; i--) { const c = L[i].ch; if (el.id === 'thunder' ? c === '雷' || c === '天' : c === NAME_OF[el.id]) return rival.t - L[i].t < 9 ? L[i] : null; } return null; };
function note(o, text, cls, big = false) { if (o ? o.said : rival.noteT > 0) return; if (o) o.said = true; else rival.noteT = 0.7; popup(text, over(2.5), big, cls); }
function rivalSoak(n, el) {
  const R = rival; if (R.last) { if (R.last > 0.9 && (R.ended || el === FROST)) lastStroke(el); return 0; } if (R.guard > 0) return 0; if (el === FROST) { const f = lineOf(el); if (!f || R.t - f.seen > 2.5) rivalSees('冰'); const g = lineOf(el); if (g) g.seen = R.t; return 1; }
  const o = lineOf(el); if (R.iframe > 0 && o?.v !== 'new') { note(null, o?.v === 'broken' ? '識破咗！' : '佢避開咗', 'hurt'); return 0; }
  let k = R.down > 0 ? 1.5 : 1; if (el && el.id === R.strong) k *= 0.65; if (!o) return k * 0.85;
  if (o.v === 'broken') { const great = n >= 40 || el === THUNDER && o.ch === '天'; note(o, `識破「${o.ch}」！`, 'hurt'); sfxInkGuard(); return great ? 0.3 * k : 0; }
  if (o.v === 'held') { note(o, '佢預咗你！', 'hurt'); sfxInkGuard(); return 0.3 * k; }
  if (o.v === 'plain') return k;
  if (!o.used) { o.used = true; const c = rival.center(new THREE.Vector3()); starFlash(c, 4.2, INK_PAL, 0.16); slowmo.t = Math.max(slowmo.t, 0.32); hitStop = Math.max(hitStop, 0.07); score += 40; player.mp = Math.min(player.maxMp, player.mp + 10); note(o, o.v === 'new' ? `未見過「${o.ch}」！` : '騙到佢！', 'gold', true); if (o.v === 'feint') R.mp = Math.max(0, R.mp - 18); stagger(o.v === 'new' ? 0.9 : 1.3); }
  return k * (o.v === 'new' ? 1.7 : 1.6);
}
function hurtRival(dmg, dir, kb = 0) {
  const R = rival; if (!R.alive || R.guard > 0 || R.last || !(dmg > 0)) return; R.hp -= dmg; twinU.uFlash.value = Math.max(twinU.uFlash.value, clamp(dmg / 70, 0.12, 0.75)); if (dir && kb > 1) { const l = Math.hypot(dir.x, dir.z) || 1, p = Math.min(kb, 9) * (R.down > 0 ? 0.3 : 0.6); R.pushX += dir.x / l * p; R.pushZ += dir.z / l * p; }
  if (coop.guest) duo.owed += dmg; if (R.copy) { R.hp = Math.max(R.hp, R.maxHp * 0.93); return; } const c = R.center(tmpC); for (let i = 0; i < 4 * PQ; i++) puff(c.x + rand(-0.2, 0.2), c.y + rand(-0.4, 0.4), c.z, (dir?.x || 0) * 3 + rand(-2, 2), rand(0.5, 3), (dir?.z || 0) * 3 + rand(-2, 2), { life: rand(0.4, 0.8), s0: 0.05, s1: rand(0.08, 0.2), drag: 4, kind: SMOKE.ink, tear: 0.15, str: 0.03 });
  const next = RIVAL_AT[R.stage + 1]; if (coop.guest) R.hp = Math.max(R.hp, next ? R.maxHp * next : 1); else if (next && R.hp <= R.maxHp * next) { cue('turn', R.stage + 1); turnTo(R.stage + 1); } else if (R.hp <= 0) { cue('wait'); standsStill(); }
}
function turnTo(n) { const R = rival; R.hp = R.maxHp * RIVAL_AT[n]; R.stage = n; leaveOff(); R.run = [turnOver()]; }
function standsStill() { rival.hp = 1; leaveOff(); rival.run = [awaitsYou()]; }
// thrown off balance: whatever it was doing is over
// each stumble soon after another is shorter and rarer, so nobody can hold him in one place with a single trick
// sure: it cannot be too soon after the last one
function stagger(s, sure = false) { const R = rival; if (sure) R.stagCd = 0; if (R.stagCd > 0 || R.guard > 0 || R.last || R.copy || R.down > 0) return; if (coop.guest) { mail('push', s, sure); return; } const firm = R.poise + R.stage * 0.6; s /= 1 + 0.4 * firm; R.stagCd = 2.6 + s + firm * 1.6; R.poise = Math.min(4, R.poise + 1); cue('stag', s); reel(s); }
function reel(s) { const R = rival; leaveOff(); R.stagT = s; R.run = [(function* () { sfxGasp(); const x = twin.spot.x - quarry().p.x, z = twin.spot.z - quarry().p.z, d = Math.hypot(x, z) || 1; R.pushX += x / d * 5; R.pushZ += z / d * 5; twin.pitch = 0.5; yield* wait3(s); twin.pitch = 0; yield* mind(); })()]; }
function leaveOff() { const R = rival; for (const m of R.marks) m.end(); R.marks.length = 0; for (const s of R.signs) if (s.alive) s.fade(); for (const a of R.shots) if (a.wait) a.end(); R.still = 0; R.hand = 0; lentNums.overcharge = 0; R.big = 0; endBrace(); shade.stop(); breakHollow(ringed); if (twin.y < 0 && R.guard < 1e8) twin.y = 0; }

/* ---- it stands ready for the spell you are gathering ---- */
const braceSigil = { s: null, el: 0 };
function endBrace() { if (rival.brace) { cue('ease'); rival.brace = null; rival.braceCd = 3.2 - rival.stage * 0.6; } if (braceSigil.s) { braceSigil.s.hold = 0; braceSigil.s = null; } }
function watchHero(dt) {
  if (coop.guest) return; const R = rival, Q = quarry(); R.braceCd = Math.max(0, R.braceCd - dt); if (R.brace) { R.brace.t += dt; if (R.brace.t > 2.6 || Q.charge < 0.06 && R.brace.t > 0.5) endBrace(); return; }
  if (R.braceCd > 0 || R.copy || R.stagT > 0 || R.down > 0 || R.guard > 0 || R.still > 0 || R.last || Q.charge < 0.32) return; const ch = ELEMS[Q.elem].name; if (timesOn(ch) < (R.stage > 0 ? 1 : 2)) return; cue('brace', Q.elem); braceFor(Q.elem);
}
function braceFor(e) {
  const R = rival, ch = ELEMS[e].name; R.brace = { ch, t: 0 }; const c = twin.spot.clone(); spawnSigil(c.setY(0.08), AXIS_Y, 1.5, e, 9, { open: 0.14, out: 0.2, spin: 3 }); braceSigil.s = sigils[sigils.length - 1]; const mine = !coop.on || coop.eye === coop.me; popup(`佢等緊${mine ? '你' : '隊友'}嘅「${ch}」`, over(2.6), false, 'hurt'); if (actx) { tone('triangle', 520, 780, 0.16, 0.08); noise(0.14, 'highpass', 3800, 6200, 0.10, 1.2); }
  if (mine) sayOnce('brace', '佢預咗你呢一招：放手之前轉第二個屬性，就會騙到佢', 3000);
}
// it knew what was coming before it was let go
function foresee(ch) {
  const R = rival; if (R.guard > 0 || R.stagT > 0) return; R.iframe = Math.max(R.iframe, 0.55); sayOnce('broken', `「${ch}」喺佢張紙上面有三個喇：轉第二招，等佢唔記得`, 3200); R.mp = Math.min(100, R.mp + 6);
  if (R.still <= 0) sidestep(Math.random() < 0.5 ? 1 : -1, true); if (R.reply <= 0) { R.reply = 2.4; cue('rip'); R.run.push(riposte()); }
}
function sidestep(s, free) { const R = rival; if (!twin.rig) return; if (!free) { if (R.dodgeCd > 0 || R.mp < 8) return false; R.mp -= 5; } cue('step', s); R.dodgeCd = [3, 2.3, 1.7][R.stage]; const x = quarry().p.x - twin.spot.x, z = quarry().p.z - twin.spot.z, d = Math.hypot(x, z) || 1, F = place.now.field; let dx = -z / d * s, dz = x / d * s; if (Math.hypot(twin.spot.x + dx * 4 - F.x, twin.spot.z + dz * 4 - F.z) > F.r - 1) { dx = -dx; dz = -dz; s = -s; }
  tMove.dashT = DASH_TIME; tMove.dashX = -dx; tMove.dashZ = dz; tMove.dashDir = -s; R.iframe = Math.max(R.iframe, 0.34); R.ghost = 0.3; seaRing(twin.spot.x, twin.spot.z, 0.8); if (actx) noise(0.2, 'bandpass', 1200, 3400, 0.16, 2); return true; }
function dodgeShots() {   // it steps aside from what flies at it, when it is free to
  if (coop.guest) return; const R = rival; if (R.still > 0 || R.dodgeCd > 0 || R.stagT > 0 || R.down > 0 || R.copy || R.guard > 0 || R.slowT > 0) return; const c = R.center(tmpC);
  for (const p of projectiles) { if (p.dead || p.judged) continue; const d = tmpA.subVectors(c, p.pos), l = d.length(); if (l > p.speed * 0.34 || d.dot(p.dir) < l * 0.9) continue; p.judged = true; if (Math.random() < [0.28, 0.42, 0.55][R.stage]) sidestep(Math.random() < 0.5 ? 1 : -1); return; }
}

/* ---- its colours: ink with a red heart. When the world turns over, bare paper with a red heart ---- */
const RIP = { core: hdr(0xffe6d8, 2.0), hot: hdr(0xe01c20, 1.5), body: new THREE.Color(0.020, 0.018, 0.032), edge: new THREE.Color(0.004, 0.004, 0.008), smoke: hdr(0x1a1020, 0.6) }, RIP_DAY = [RIP.body.clone(), RIP.edge.clone()], RIP_NIGHT = [new THREE.Color(0.92, 0.89, 0.84), new THREE.Color(0.42, 0.40, 0.42)];
const sfxInkGuard = () => { if (!actx) return; noise(0.10, 'highpass', 5200, 2200, 0.24, 1); tone('triangle', 1240, 860, 0.22, 0.09); tone('sine', 220, 120, 0.2, 0.16); }, sfxGasp = () => { if (!actx) return; noise(0.3, 'bandpass', 900, 2600, 0.20, 1.4); tone('sine', 160, 60, 0.3, 0.26); }, sfxInk = (g = 1) => { if (!actx) return; noise(0.18, 'lowpass', 1500, 260, 0.34 * g, 1.1); tone('sine', 130, 52, 0.2, 0.22 * g); }, sfxBrush = (T) => { if (actx) noise(T, 'bandpass', 700, 2100, 0.15, 1.2); };
// a burst of ink where something of its lands
function inkBurst(p, R = 1, ring = true) {
  for (let i = 0, n = (5 + R * 7) * PQ; i < n; i++) { const a = rand(0, 6.28), v = rand(1, 4.5) * R; puff(p.x, Math.max(p.y, 0.1), p.z, Math.cos(a) * v, rand(1, 6) * Math.sqrt(R), Math.sin(a) * v, { life: rand(0.45, 0.95), s0: 0.06, s1: rand(0.07, 0.22) * Math.sqrt(R), drag: 3.0, rise: -3, kind: SMOKE.ink, heat: 0.4, cool: 0.2, tear: 0.12, str: 0.06 }); }
  for (let i = 0; i < 10 * R; i++) { tmpV.randomDirection(); worldFX.spawn(p.x, p.y + 0.1, p.z, tmpV.x * 6, Math.abs(tmpV.y) * 7, tmpV.z * 6, rand(0.25, 0.6), rand(0.05, 0.13), RIP.hot, RIP.body, -12, 1); } if (ring && p.y < 1.4) seaRing(p.x, p.z, Math.min(1.3, 0.45 + R * 0.35));
}

/* ---- what flies ---- */
const shotPool = [];
function newShot(kind) { let s = shotPool.find((v) => !v.on && v.kind === kind); if (!s) { const v = kind === 'arc' ? makeBlade(RIP, [0]) : makeComet(RIP, { len: 6, wob: 0.5, rough: 0.7, heat: -0.05 }), g = new THREE.Group(); if (kind === 'arc') { const h = new THREE.Group(); h.rotation.x = Math.PI / 2; h.add(v.group); g.add(h); s = { kind, look: v, g, h }; } else { g.add(v.group); s = { kind, look: v, g }; } scene.add(g); shotPool.push(s); } s.on = true; s.g.visible = true; return s; }
// o: from, vel, r, dmg, g (how hard it falls), life, arc (half width of a crescent), tall, land(p)
function fling(o) {
  const s = newShot(o.arc ? 'arc' : 'drop'); Object.assign(s, { p: o.from.clone(), v: o.vel.clone(), r: o.r || 0.3, dmg: o.dmg, fall: o.g || 0, life: o.life || 2.4, t: 0, arc: o.arc || 0, tall: o.tall || 0, land: o.land || null, ringT: 0 });
  s.end = () => { s.on = false; s.g.visible = false; }; if (s.h) s.h.scale.set(s.arc * 1.05, 1.9, 1); else s.look.mat.uniforms.uLen.value = 1; rival.shots.push(s); return s;
}
function shoot(to, speed, o = {}) { const from = handOut(new THREE.Vector3()), vel = new THREE.Vector3(to.x, to.y + (o.up ?? 1.05), to.z).sub(from).normalize().multiplyScalar(speed); lentNums.recoil = 1; starFlash(from, 0.8, INK_PAL, 0.09); sfxInk(0.6); return fling({ from, vel, ...o }); }
const handOut = (o) => { twinAt(rival.hand ? 'leftHand' : 'rightHand', o); if (!Number.isFinite(o.x) || o.distanceTo(twin.spot) > 4) o.copy(twin.spot).setY(twin.spot.y + 1.3); return o; };
function updateShots(dt) {
  const P = PLAYER_POS, L = rival.shots; for (let i = L.length - 1; i >= 0; i--) {
    const s = L[i]; if (!s.on) { L.splice(i, 1); continue; } s.t += dt; s.v.y -= s.fall * dt; tmpA.copy(s.p); s.p.addScaledVector(s.v, dt); const sp = s.v.length(); let done = s.t > s.life;
    if (s.arc) {   // a wide low crescent: jump over it, step through it, or stand behind something
      const dx = s.v.x / sp, dz = s.v.z / sp, a0 = (P.x - tmpA.x) * dx + (P.z - tmpA.z) * dz, a1 = (P.x - s.p.x) * dx + (P.z - s.p.z) * dz, side = Math.abs((P.x - s.p.x) * dz - (P.z - s.p.z) * dx); if (a0 > -0.3 && a1 <= 0.5 && !s.past) { s.past = true; if (side < s.arc && P.y < s.tall && P.y + 1.7 > s.p.y - 0.5) { if (hitsWall(tmpB.set(P.x - dx * 1.5, 1, P.z - dz * 1.5), 1.2)) done = true; else hurtPlayer(s.dmg, null); } }
      if ((s.ringT -= dt) < 0) { s.ringT = 0.07; if (s.p.y < 1.5) seaRing(s.p.x, s.p.z, 0.5); for (const k of [-0.8, -0.3, 0.3, 0.8]) puff(s.p.x + dz * k * s.arc, 0.15, s.p.z - dx * k * s.arc, dx * 3, rand(1, 3), dz * 3, { life: rand(0.3, 0.6), s0: 0.06, s1: rand(0.12, 0.26), drag: 4, kind: SMOKE.ink, tear: 0.1 }); }
    } else {
      const y = clamp(s.p.y, P.y + 0.15, P.y + 1.65), seg = tmpB.subVectors(s.p, tmpA), k = clamp(tmpV.set(P.x, y, P.z).sub(tmpA).dot(seg) / Math.max(seg.lengthSq(), 1e-6), 0, 1); if (!s.land && tmpV2.copy(tmpA).addScaledVector(seg, k).distanceTo(tmpV.set(P.x, y, P.z)) < s.r + 0.42) { hurtPlayer(s.dmg, null); inkBurst(tmpV2.clone(), 0.6, false); done = true; }
      else if (coop.on && !s.land && !mate.down && Math.hypot(s.p.x - mate.p.x, s.p.z - mate.p.z) < s.r + 0.4 && Math.abs(s.p.y - mate.p.y - 0.95) < 0.95) { inkBurst(s.p.clone(), 0.6, false); done = true; }   // whether it hurt is for their own computer to say
      else if (s.p.y < 0.12 && s.v.y < 0) { if (s.land) s.land(s.p.clone().setY(0)); else inkBurst(s.p.clone().setY(0.1), 0.6); done = true; } else if (walls.length && hitsWall(s.p, s.r)) { inkBurst(s.p.clone(), 0.9, false); damageStructures(s.p.clone(), 1, 0.5); done = true; }
    }
    if (done) { s.end(); L.splice(i, 1); continue; } s.g.position.copy(s.p); s.g.quaternion.copy(aimQ(s.v)); if (!s.arc) { s.g.scale.setScalar(s.r); s.look.mat.uniforms.uLen.value = Math.min(s.land ? 5 : 8, 1 + s.t * sp / s.r * 0.8); } s.look.update(dt);
  }
}

/* ---- the sign it writes before a spell. One stroke of the ink blade undoes it ---- */
const SWEEP = Array.from({ length: 6 }, (_, i) => [0, 0.06 + i * 0.176, 1, 0.06 + i * 0.176]), ME_STROKES = [[.40, .06, .14, .18], [.06, .36, .94, .33], [.30, .16, .31, .86, .20, .80], [.08, .62, .46, .50], [.54, .06, .62, .56, .90, .92, .94, .74], [.82, .46, .66, .72, .46, .88], [.74, .10, .88, .24]], signTex = {};
const signOf = (ch) => (signTex[ch] ||= wordTex({ ch, strokes: ch === '我' ? ME_STROKES : SWEEP })), signPool = [];
function newSign(ch, size) {
  let s = signPool.find((v) => !v.on); if (!s) { s = { m: new THREE.Mesh(quadGeo, wordMat.clone()) }; s.u = s.m.material.uniforms; s.u.tN.value = noiseTex; s.u.tB.value = brushTex; s.m.renderOrder = 5; s.m.frustumCulled = false; scene.add(s.m); signPool.push(s); }
  s.u.tW.value = signOf(ch); Object.assign(s, { on: true, alive: true, isSnowball: true, isWord: true, dull: true, weak: null, radius: size * 0.75, size, ch, t: 0, cut: 0, a: 1, done: false, ang: undefined, pos: new THREE.Vector3(), center: (o) => o.copy(s.pos), fade() { s.alive = false; s.a = 0.999; unlist(s); },
    hit(dmg, dir, kb, el) { if (!s.alive || el !== BLADE) return; s.alive = false; s.cut = 0.001; unlist(s); s.u.uAng.value = s.ang ?? -0.6; const p = s.pos.clone(); popup(`斬破「${ch}」！`, p.clone().setY(p.y + 0.9), true, 'gold'); score += 50; player.mp = Math.min(player.maxMp, player.mp + 14); starFlash(p, 4, INK_PAL, 0.18); slowmo.t = Math.max(slowmo.t, 0.3); sfxCut(); sfxGong(0.3); inkBurst(p, 1.2, false); rival.mp = Math.max(0, rival.mp - (ch === '我' ? 45 : 12)); if (coop.on) mail('cut', ch); stagger(ch === '我' ? 2.6 : 1.5, true); } });
  s.u.uGo.value = s.u.uDone.value = s.u.uCut.value = 0; s.u.uA.value = 1; s.m.scale.setScalar(size * 1.3); s.m.visible = true; hittables.push(s); rival.signs.push(s); return s;
}
function updateSigns(dt) { for (const s of rival.signs) { const u = s.u; u.uTime.value += dt; if (s.alive) s.pos.set(twin.spot.x, twin.spot.y + 2.55 + s.size * 0.62 + s.size * 0.14 * Math.sin(u.uTime.value * 2), twin.spot.z); s.m.position.copy(s.pos); s.m.lookAt(camera.position); u.uDone.value += ((s.done ? 1 : 0) - u.uDone.value) * Math.min(1, dt * 12); if (s.cut > 0) { s.cut += dt * 1.7; u.uCut.value = 1 - Math.pow(1 - Math.min(1, s.cut), 3); if (s.cut >= 1) s.on = s.m.visible = false; } else if (!s.alive) { s.a -= dt * 3.4; u.uA.value = Math.max(0, s.a); if (s.a <= 0) s.on = s.m.visible = false; } } rival.signs = rival.signs.filter((s) => s.on); }
// raise the hand and write. True once the sign is whole
function* writes3(ch, T, size = 1.05) {
  const R = rival, s = newSign(ch, size); R.still++; sfxBrush(T); lentNums.elem = Math.max(0, FOUR.indexOf(ch)); sayOnce('sign', '佢寫字嘅時候企定定：用墨刃斬爛個字，佢就出唔到招', 2800);
  while (s.t < T && s.alive) { s.t += R.dt; const k = Math.min(1, s.t / T); s.u.uGo.value = k; lentNums.charge = Math.min(1, k * 1.4); lentNums.overcharge = size > 1.5 ? k : 0; twin.pitch = 0.12 * k; yield; }
  R.still = Math.max(0, R.still - 1); lentNums.overcharge = 0; twin.pitch = 0; if (!s.alive) { lentNums.charge = 0; return false; } s.u.uGo.value = 1.01; s.done = true; R.run.push((function* () { yield* wait3(0.16); if (s.alive) s.fade(); })()); lentNums.charge = 0; return true;
}
const ground3 = (kind, x, z, w, l, yaw = 0) => mark(kind, x, z, w, l, { yaw, list: rival.marks });

/* ---- its spells: yours, in ink ---- */
const COST3 = { 墨: 5, 水: 15, 火: 19, 土: 17, 風: 15, 雷: 18, 天: 28, 斬: 20, 犬: 26, 冰: 12, 沉: 14, 空: 26, 我: 42 }, _r1 = new THREE.Vector3(), _r2 = new THREE.Vector3();
const DEED3 = {
  *墨() { const T = 0.42 * quick3(); yield* span(T, (k) => { lentNums.charge = k; }); lentNums.charge = 0; for (let i = 0; i < 3; i++) { shoot(ahead3(0.30, _r1, i === 2 ? 2.2 : 0), 21, { r: 0.24, dmg: 7 }); yield* wait3(0.15); } },
  *水() { if (!(yield* writes3('水', 0.8 * quick3()))) return; const n = 3 + rival.stage, h = habit(); if (h) sayOnce('side', '佢睇穿咗你鍾意向邊邊閃：試下閃第二邊', 2800); for (let i = 0; i < n; i++) { shoot(ahead3(0.36, _r1, i > 0 && h ? 3.2 : 0), 28 + rival.stage * 2, { r: 0.32, dmg: 8 }); yield* wait3(0.19); } },
  *火() { if (!(yield* writes3('火', 0.85 * quick3()))) return; for (let i = 0; i <= rival.stage; i++) { rival.run.push(lob(ahead3(0.5, _r1, i ? 3.4 : 0).clone())); lentNums.recoil = 1; yield* wait3(0.42); } },
  *土() { if (!(yield* writes3('土', 0.8 * quick3()))) return; rival.run.push(furrow3(0)); if (rival.stage > 1) { yield* wait3(0.4); rival.run.push(furrow3(3)); } yield* wait3(0.5); },
  *風() { if (!(yield* writes3('風', 0.72 * quick3()))) return; gust3(0.8); if (rival.stage > 0) { yield* wait3(0.62); gust3(quarry().h > 1.2 ? 1.2 + quarry().h : 0.8); } },
  *雷() { if (!(yield* writes3('雷', 0.65 * quick3()))) return; for (let i = 0; i < (rival.stage > 1 ? 2 : 1); i++) { rival.run.push(bolt3()); yield* wait3(0.45); } yield* wait3(0.3); },
  *天() { if (!(yield* writes3('天', 1.0 * quick3()))) return; sayOnce('sky', '天雷跟住你腳步：一路行，唔好停', 2400); lentNums.charge = 1; for (let i = 0; i < 5 + rival.stage; i++) { rival.run.push(strike3(ahead3(0.28, _r1, i % 3 === 2 ? 2.4 : 0).clone())); yield* wait3(0.46 * quick3()); } lentNums.charge = 0; },
  *斬() {
    const line = ground3('line', 0, 0, 1.6, 15), A = {}, aim3 = () => { A.x = twin.spot.x; A.z = twin.spot.z; ahead3(0.1, _r1); A.a = Math.atan2(_r1.x - A.x, _r1.z - A.z); line.at(A.x + Math.sin(A.a) * 15, A.z + Math.cos(A.a) * 15, A.a); }, T = 0.95 * quick3(); aim3(); let t = 0; rival.run.push((function* () { while (line.on && t < T) { t += rival.dt; const k = t / T; if (k < 0.66) aim3(); line.u.uT.value = k; line.u.uLock.value = k > 0.66 ? 1 : 0; yield; } })());
    tSlash.poseT = T + 0.2; const swing = span(T, (k) => { tSlash.px = Math.sin(k * 9) * 0.9; tSlash.py = Math.cos(k * 7) * 0.7; }); rival.run.push(swing); if (!(yield* writes3('斬', T))) { line.end(); return; } line.end(); yield* mirrorCut(A.a);
  },
  *冰() { if (!(yield* writes3('冰', 0.55 * quick3()))) return; if (actx) noise(0.9, 'highpass', 2600, 5200, 0.16, 1); let hit = false; rival.still++; yield* span(0.85, () => { const f = rival.face, fx = -Math.sin(f), fz = -Math.cos(f), o = handOut(_r2); lentNums.charge = 1; for (let i = 0; i < 4 * PQ; i++) { const a = rand(-0.42, 0.42), c = Math.cos(a), s = Math.sin(a), v = rand(8, 13); puff(o.x, o.y, o.z, (fx * c - fz * s) * v, rand(-1.4, 0.8), (fz * c + fx * s) * v, { life: rand(0.45, 0.8), s0: 0.08, s1: rand(0.25, 0.6), drag: 1.6, thin: 0.4, tear: 0.1, kind: SMOKE.snow }); }
      const x = PLAYER_POS.x - o.x, z = PLAYER_POS.z - o.z, d = Math.hypot(x, z); if (!hit && d < 7.6 && (x * fx + z * fz) > d * 0.86) { hit = true; const hp = player.hp; hurtPlayer(8, null); if (player.hp < hp) { foe.kneel = 2.6; tell('凍到隻腳郁唔到', 1500); } } }); rival.still = Math.max(0, rival.still - 1); lentNums.charge = 0; },
  *犬() { if (!(yield* writes3('犬', 0.95 * quick3()))) return; rival.run.push(shade.hunt()); yield* wait3(0.5); },
  *沉() {   // down into the ink, and up again where the hero stands
    const R = rival; R.guard = 1e9; endBrace(); seaRing(twin.spot.x, twin.spot.z, 1); sfxInk(1.2); inkBurst(twin.spot.clone().setY(0.1), 0.8); yield* span(0.42, (k) => { twin.y = -2.3 * k * k; }); showSelf(false); R.still++; const T = 0.95 * quick3(), m = ground3('ring', quarry().p.x, quarry().p.z, 2.9, 2.9), at = new THREE.Vector3(); sayOnce('sink', '佢沉咗落墨海：腳底個圈一到就閃', 2200);
    yield* span(T, (k) => { if (k < 0.62) { ahead3(0.22, at, 1.5); m.at(at.x, at.z); } m.u.uT.value = k; m.u.uLock.value = k > 0.62 ? 1 : 0; if (Math.random() < R.dt * 9) seaRing(at.x + rand(-1, 1), at.z + rand(-1, 1), 0.4); });
    m.end(); R.placedT = 0.6; { const y = quarry().yaw, F = place.now.field, X = at.x + Math.cos(y) * 1.4 - Math.sin(y) * 0.9, Z = at.z - Math.sin(y) * 1.4 - Math.cos(y) * 0.9, l = Math.hypot(X - F.x, Z - F.z), k = Math.min(1, (F.r - 0.5) / Math.max(l, 0.1)); placeTwin(F.x + (X - F.x) * k, F.z + (Z - F.z) * k, R.face); } showSelf(true); R.guard = 0; sfxInk(1.4); sfxSlash(1); inkBurst(at.clone().setY(0.2), 1.8); shockFront(at, 9, 0.5); addShake(0.4, at); tSlash.poseT = 0.5; tSlash.px = 1; tSlash.py = 0.4; slashMarks(at.clone().setY(1.2), 2.4, RIP, 3); if (Math.hypot(PLAYER_POS.x - at.x, PLAYER_POS.z - at.z) < 2.9 && fly.h < 2.6) hurtPlayer(16, null);
    yield* span(0.16, (k) => { twin.y = -2.0 * (1 - k); }); twin.y = 0; yield* wait3(0.75); R.still = Math.max(0, R.still - 1);
  },
  *空() {   // what nobody painted, with a red ring about it. It draws you in, then the ink comes back
    if (!(yield* writes3('空', 0.9 * quick3()))) return; const V = ringed, W = 5.2 + 0.4 * rival.stage, at = ahead3(0.45, _r1).clone(), m = ground3('ring', at.x, at.z, W, W); at.y = groundH(at.x, at.z) + 1.2; V.p.copy(twin.spot).setY(twin.spot.y + 2.7); openHollow(V, at, { R: W, red: 1 }); sayOnce('hollow', '紅圈會扯你入去：瞬移、閃避，或者自己都用留白', 2800);
    rival.run.push((function* () { for (let t = 0; hollowBusy(V) && m.on; t += rival.dt) { m.u.uT.value = Math.min(1, t / 2.5); m.u.uLock.value = V.st === 'still' || V.st === 'snap' ? 1 : 0; if (Math.random() < rival.dt * 8) { const a = rand(0, 6.28), r = rand(1, W); seaRing(at.x + Math.cos(a) * r, at.z + Math.sin(a) * r, 0.4); } yield; } m.end(); })());
    yield* span(0.6, () => { Object.assign(tGather, { t: 0.2, go: 0 }); }); Object.assign(tGather, { t: 0.6, go: 1 }); lentNums.recoil = 1; yield* wait3(2.0 * quick3());
  },
  *我() {   // the great one: its own name. Cut it, or get out of the ring
    const R = rival, T = R.stage > 1 ? 4.3 : 5.0, m = ground3('ring', twin.spot.x, twin.spot.z, 12.5, 12.5); R.big = 1; banner('佢寫緊「我」', '用墨刃斬爛個字，或者跑出個圈', 2600); sfxGong(0.8); sea.warm = 1; let live = true; R.run.push((function* () { for (let t = 0; t < T && live && m.on; t += R.dt) { m.u.uT.value = t / T; m.u.uLock.value = t / T > 0.8 ? 1 : 0; if (Math.random() < R.dt * 5) { addShake(0.05, PLAYER_POS); seaRing(twin.spot.x + rand(-9, 9), twin.spot.z + rand(-9, 9), 0.5); } yield; } sea.warm = 0; })());
    const ok = yield* writes3('我', T, 1.9); live = false; sea.warm = 0; R.big = 0; m.end(); if (!ok) return; const c = twin.spot.clone().setY(0); impactFrame(c.clone().setY(1.2), 0.1, INK_PAL.body); sfxSlam(); sfxGong(1.1); addShake(1, PLAYER_POS); shockFront(c, 30, 1); for (let i = 0; i < 26 * PQ; i++) { const a = i / 26 / PQ * 6.283, r = rand(2, 11.5); inkBurst(new THREE.Vector3(c.x + Math.cos(a * 5) * r, 0.1, c.z + Math.sin(a * 5) * r), 1.1, i % 6 === 0); } spawnShaft(c, 5, 22, INK_PAL, 0.7); seaRing(c.x, c.z, 2); if (Math.hypot(PLAYER_POS.x - c.x, PLAYER_POS.z - c.z) < 12.3) hurtPlayer(40, null); yield* wait3(1.1);
  },
};
function* lob(to) {   // a blot thrown high, its place on the ground marked first
  const T = 1.15 * quick3(), R = 3.1, m = ground3('ring', to.x, to.z, R, R), from = handOut(new THREE.Vector3()), G = 16, v = new THREE.Vector3((to.x - from.x) / T, (0 - from.y + 0.5 * G * T * T) / T, (to.z - from.z) / T); sfxInk(0.8);
  const s = fling({ from, vel: v, r: 0.62, dmg: 0, g: G, life: T + 0.4, land: (p) => { m.end(); inkBurst(p.clone().setY(0.2), 2.4); blast(p.clone().setY(0.5), 1.7, 'fire', { calm: true, light: 0xff4030 }); shockFront(p, 10, 0.5); addShake(0.4, p); heard(p, () => sfxBoom(0.6)); damageStructures(p.clone().setY(0.6), 2.4, 1); if (Math.hypot(PLAYER_POS.x - p.x, PLAYER_POS.z - p.z) < R && fly.h < 3.4) hurtPlayer(16, null); } }); s.wait = true; yield* span(T + 0.3, (k) => { m.u.uT.value = Math.min(1, k * 1.25); m.u.uLock.value = k > 0.66 ? 1 : 0; }); m.end();
}
function* furrow3(side) {   // the ink splits in a line, and stone comes up out of it
  const o = twin.spot.clone(), to = ahead3(0.35, new THREE.Vector3(), side), a = Math.atan2(to.x - o.x, to.z - o.z), L = 14, dx = Math.sin(a), dz = Math.cos(a), m = ground3('line', o.x + dx * (L + 1), o.z + dz * (L + 1), 2.0, L, a), T = 0.85 * quick3(); yield* span(T, (k) => { m.u.uT.value = k; m.u.uLock.value = k > 0.72 ? 1 : 0; }); m.end();
  const x = PLAYER_POS.x - o.x, z = PLAYER_POS.z - o.z, al = x * dx + z * dz, offs = Math.abs(x * dz - z * dx); sfxRock(0.8); addShake(0.35, PLAYER_POS); for (let i = 0; i < 6; i++) { const t = 3 + i * 4.4, p = new THREE.Vector3(o.x + dx * t, 0, o.z + dz * t); delayed(i * 0.03, () => { if (i % 2) burstSpires(p, 5, 1.2, 1.9, 0.6); inkBurst(p.clone().setY(0.1), 1.2, i % 2 === 0); }); } if (al > 0 && al < L * 2 + 1 && offs < 1.75 && fly.h < 2.6 && !hitsWall(tmpA.set(PLAYER_POS.x - dx * 1.4, 1, PLAYER_POS.z - dz * 1.4), 1.1)) hurtPlayer(15, null);
}
function gust3(y) { const to = ahead3(0.2, _r1), from = twin.spot.clone().setY(y), v = new THREE.Vector3(to.x - from.x, 0, to.z - from.z).normalize().multiplyScalar(19 + rival.stage * 2.5); lentNums.recoil = 1; tSlash.poseT = 0.35; tSlash.px = 1; sfxWind(0.7); sfxSlash(1); sayOnce('gust', '橫斬貼住地面飛：飛起、閃避或者舉石牆', 2400); return fling({ from, vel: v, r: 0.5, dmg: 13, life: 2.0, arc: 4.4, tall: y + 0.75 }); }
function* bolt3() { const to = ahead3(0.12, new THREE.Vector3(), 0), o = twin.spot.clone(), a = Math.atan2(to.x - o.x, to.z - o.z), dx = Math.sin(a), dz = Math.cos(a), L = 15, m = ground3('line', o.x + dx * L, o.z + dz * L, 1.1, L, a), T = 0.72 * quick3(); if (actx) tone('square', 1900, 2400, 0.08, 0.03); yield* span(T, (k) => { m.u.uT.value = 1; m.u.uLock.value = k > 0.75 ? 1 : 0; m.u.uA.value = k < 0.5 && Math.floor(k * 8) % 2 ? 0.05 : 0.5; }); m.end();
  const x = PLAYER_POS.x - o.x, z = PLAYER_POS.z - o.z, al = x * dx + z * dz, offs = Math.abs(x * dz - z * dx), from = handOut(new THREE.Vector3()), end = new THREE.Vector3(o.x + dx * L * 2, PLAYER_POS.y + 1.0, o.z + dz * L * 2); lentNums.recoil = 1; spawnZap(from, end, 0.09, { arms: 6, twins: 1 }); sfxThunder(0.7); addShake(0.3, PLAYER_POS); if (al > 0 && offs < 1.15) hurtPlayer(14, null); }
function* strike3(at) { const m = ground3('ring', at.x, at.z, 1.9, 1.9); yield* span(0.78 * quick3(), (k) => { m.u.uT.value = k; m.u.uLock.value = k > 0.6 ? 1 : 0; }); m.end(); spawnZap(new THREE.Vector3(at.x + rand(-3, 3), 24, at.z - 4), at.clone().setY(0.05), 0.14, { arms: 7, twins: 1 }); heard(at, () => sfxThunder(0.55)); addShake(0.3, at); inkBurst(at.clone().setY(0.1), 1.0); if (Math.hypot(PLAYER_POS.x - at.x, PLAYER_POS.z - at.z) < 1.9) hurtPlayer(12, null); }
// the strokes the hero wrote last come back, seen from behind. Two cuts that meet undo each other
const cutBack = { S: null, t: 0, T: 0, from: new THREE.Vector3(), f: new THREE.Vector3() };
function* mirrorCut(a) {
  const Q = quarry(), P = Q.p, S = (Q === mate ? mate.kept : slash.kept) || [smoothPath(Array.from({ length: 12 }, (_, i) => ({ x: innerWidth * (0.3 + i * 0.036), y: innerHeight * (0.36 + i * 0.022), w: 1 })), STROKE_N)], n = S.length, L = S.reduce((s, q) => s + q.L, 0) / innerHeight; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const s of S) for (const p of s.p) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
  const tall = Math.max((y1 - y0) / innerHeight, (x1 - x0) / innerHeight, 0.1), size = clamp(3.4 / tall, 2.6, 7), f = new THREE.Vector3(Math.sin(a), 0, Math.cos(a)), P0 = twin.spot.clone().setY(1.45).addScaledVector(f, 0.9), up = (P.y + 0.1) / Math.max(4, twin.spot.distanceTo(P)); f.y = clamp(up, 0, 0.6); f.normalize(); const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(P0, P0.clone().add(f), AXIS_Y)), D = Math.max(1, P0.distanceTo(tmpA.copy(P).setY(P.y + 1.2)));
  sfxSlash(n); tSlash.poseT = 0.4; tSlash.px = -1.1; flyGlyph(S, (x0 + x1) / 2, (y0 + y1) / 2, P0, f, q, (go) => size * (1 + go * 0.06), 0, { dist: 30 }, new THREE.Vector3(1, 0, 0).applyQuaternion(q), null, L); const C = cutBack; Object.assign(C, { S, t: 0, T: inkWhen(D, n) }); C.from.copy(P0); C.f.copy(f); sayOnce('clash', '你嘅墨刃返轉頭斬你：同佢一齊斬，可以對消', 2600);
  while (C.S && C.t < C.T) { C.t += rival.dt; yield; } if (!C.S) return; C.S = null; const x = PLAYER_POS.x - P0.x, z = PLAYER_POS.z - P0.z, l = Math.hypot(f.x, f.z), offs = Math.abs(x * f.z - z * f.x) / l; if (offs < Math.min(2.1, 0.7 + size * tall * 0.34) && (Q !== mate || x * f.x + z * f.z > 0 && Math.abs(Math.hypot(x, z) - D) < 4) && !hitsWall(tmpA.copy(PLAYER_POS).addScaledVector(f, -1.4).setY(1), 1.1)) { hurtPlayer(18, null); needles.add(PLAYER_POS.clone().setY(PLAYER_POS.y + 1.2), rand(-0.8, 0.8), 3, 0.1, 0.3, INK_PAL); }
}
function meetCut() {   // called when the hero's own blade is let go
  const C = cutBack, w = C.S && C.t < C.T + 0.1; if (!w) return false; if (coop.on) mail('clash'); cutsMeet(); stagger(1.6, true); return true;
}
function cutsMeet() {
  const C = cutBack; if (!C.S) return; const G = glyphs.find((o) => o.on && o.S === C.S); C.S = null; const p = G ? G.body.position.clone() : C.from.clone().lerp(PLAYER_POS, 0.5).setY(1.4); G?.end?.(); popup('對斬！', p.clone().setY(p.y + 1.4), true, 'gold'); starFlash(p, 7, INK_PAL, 0.2); impactFrame(p, 0.08, INK_PAL.body); sfxCut(); sfxGong(0.4); slowmo.t = Math.max(slowmo.t, 0.5); inkBurst(p, 2, false); airShell(p.clone(), 3, 0.3); shockFront(p.clone().setY(0), 14, 0.7); player.mp = Math.min(player.maxMp, player.mp + 15);
}

/* ---- the hound's shadow: the same animal, black, with its own bones ---- */
// one more hound: the same animal and the same skin, black or white, with bones of its own
function inkHound(uGone, uFlip, uRed) {
    const K = houndRig(), bones = HOUND_BONES.map(([n]) => { const b = new THREE.Bone(); b.name = n; return b; }), g = new THREE.Group(); HOUND_BONES.forEach(([, par, x, y, z], i) => { const p = par ? HOUND_BONES[HB[par]] : [0, 0, 0, 0, 0]; bones[i].position.set(x - p[2], y - p[3], z - p[4]); (par ? bones[HB[par]] : g).add(bones[i]); });
    const mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...houndU, uGone, uInk: { value: 0 }, uFlip, uRed, tN: { value: noiseTex } }, vertexShader: HOUND_VS, fragmentShader: `uniform sampler2D tN; uniform float uGone, uFlip, uTime; uniform vec3 uRed; varying vec3 vN, vW, vO; varying vec4 vP; varying float vT; ${HOUND_GONE}
      void main(){ float g = goneK(); if (uGone > 0.0 && g < uGone * 1.25) discard; vec3 n = normalize(vN), V = normalize(cameraPosition - vW); if (dot(n, V) < 0.0) n = -n; float nv = dot(n, V), dry = texture2D(tN, vec2(vO.z * 0.9 + vO.x, vO.y * 2.6)).g, rim = smoothstep(0.55, 0.85, 1.0 - nv + (dry - 0.5) * 0.4), st = smoothstep(0.56, 0.68, dry + n.y * 0.08);
        vec3 ink = vec3(0.006, 0.006, 0.012) + vec3(0.13, 0.135, 0.165) * st * (0.4 + 0.6 * max(n.y, 0.0)) + vec3(0.40, 0.42, 0.50) * rim * 0.6, pap = mix(vec3(0.74, 0.72, 0.70), vec3(0.03, 0.03, 0.045), max(rim, st * 0.8)); vec3 c = mix(ink, pap, uFlip); if (vP.z > 0.5) c = vec3(3.0, 0.30, 0.12); float fl = texture2D(tN, vec2(vO.x * 1.5 + vO.z, vO.y * 1.2 - uTime * 0.9)).r; c = mix(c, uRed, smoothstep(0.62, 0.85, vT + (fl - 0.5) * 0.5) * 0.8); c += vec3(1.6, 0.2, 0.08) * smoothstep(uGone * 1.25 + 0.08, uGone * 1.25, g) * step(0.001, uGone); gl_FragColor = vec4(c, 1.0); }` });
    const skel = new THREE.Skeleton(bones.slice()), body = new THREE.SkinnedMesh(K.geo, mat); body.frustumCulled = false; g.add(body); g.updateMatrixWorld(true); skel.calculateInverses(); body.bind(skel, new THREE.Matrix4()); g.scale.setScalar(HOUND_SIZE); g.visible = false; scene.add(g); return { g, bones, skel, body, ghosts: [], cur: HOUND_BONES.map(() => [0, 0, 0]), rootY: 0 };
}
function inkHoundPose(S, o, dt, rate, ex) { const keep = hound.rig, v = hound.yawV; hound.rig = S.rig; hound.yawV = 0; try { setHoundPose(o, dt, rate, ex); } finally { hound.rig = keep; hound.yawV = v; } const g = S.rig.g; g.position.copy(S.p); g.rotation.set(0, S.yaw, 0); }
const shade = { on: false, rig: null, hp: 0, p: new THREE.Vector3(), yaw: 0, alive: false, isSnowball: true, weak: null, radius: 0.8, center: (o) => o.copy(shade.p).setY(shade.p.y + 1.0), uGone: { value: 0 },
  hit(dmg) { if (!shade.alive) return; shade.hp -= dmg; if (shade.hp <= 0) { popup('趕走咗佢隻犬！', shade.p.clone().setY(2.4), false, 'gold'); score += 40; if (coop.on) mail('shade'); shade.stop(); } },
  make: () => (shade.rig ||= inkHound(shade.uGone, twinU.uFlip, { value: new THREE.Color(0.85, 0.05, 0.03) })), pose: (o, dt, rate, ex) => inkHoundPose(shade, o, dt, rate, ex),
  stop() { if (shade.alive) { shade.alive = false; unlist(shade); inkBurst(shade.p.clone().setY(0.6), 1.2); shade.fadeT = 0.001; } },
  *hunt() {
    const S = shade, K = S.make(); if (S.alive) return; const f = rival.face, side = Math.random() < 0.5 ? 1 : -1; S.p.set(twin.spot.x + Math.cos(f) * 1.6 * side, 0, twin.spot.z - Math.sin(f) * 1.6 * side); S.yaw = Math.atan2(quarry().p.x - S.p.x, quarry().p.z - S.p.z); S.hp = 60; S.alive = true; S.fadeT = 0; S.uGone.value = 0; K.g.visible = true; hittables.push(S); sfxGrowl(0.7); inkBurst(S.p.clone().setY(0.1), 1.4); houndU.uTime.value = simT;
    yield* span(0.5, (k) => { S.p.y = -1.5 * (1 - k) * (1 - k); S.pose(HOUND_POSE.howl, rival.dt, 16); }); let ph = 0, ringT = 0; sayOnce('hound', '墨犬撲埋嚟：佢蹲低嗰下就閃，或者打散佢', 2400);
    for (let t = 0, tries = 0; t < 7 && S.alive;) {
      t += rival.dt; const dt = rival.dt, Q = quarry(), P = Q.p, dx = P.x - S.p.x, dz = P.z - S.p.z, d = Math.hypot(dx, dz), to = Math.atan2(dx, dz); S.yaw += Math.atan2(Math.sin(to - S.yaw), Math.cos(to - S.yaw)) * Math.min(1, dt * 5); const v = 11.5; S.p.x += Math.sin(S.yaw) * v * dt; S.p.z += Math.cos(S.yaw) * v * dt; S.p.y = 0; ph += dt * 15; S.pose(gallop(ph), dt, 30); if ((ringT -= dt) < 0) { ringT = 0.2; seaRing(S.p.x, S.p.z, 0.5); }
      if (d < 4.4) { const m = ground3('ring', P.x, P.z, 1.7, 1.7), at = new THREE.Vector3(); sfxSnarl(0.4); yield* span(0.42, (k) => { if (k < 0.55) { at.copy(P); m.at(at.x, at.z); } m.u.uT.value = k; m.u.uLock.value = k > 0.55 ? 1 : 0; S.pose(HOUND_POSE.crouch, rival.dt, 26); }); m.end(); if (!S.alive) break; const from = S.p.clone(), h = Math.min(Q.h, 4); let bit = false; S.yaw = Math.atan2(at.x - from.x, at.z - from.z);
        yield* span(0.30, (k) => { S.p.lerpVectors(from, at, k * 1.15); S.p.y = Math.sin(Math.min(1, k * 1.1) * Math.PI) * (1.1 + h); S.pose(HOUND_POSE.leap, rival.dt, 34); if (!bit && k > 0.45 && Math.hypot(S.p.x - PLAYER_POS.x, S.p.z - PLAYER_POS.z) < 1.55 && PLAYER_POS.y < S.p.y + 2.2) { bit = true; hurtPlayer(17, null); sfxSnap(); } }); S.p.y = 0; seaRing(S.p.x, S.p.z, 0.8); if (bit || ++tries > rival.stage) break; yield* span(0.35, () => S.pose(HOUND_POSE.stand, rival.dt, 14)); } yield;
    } S.stop();
  },
  update(dt) { if (shade.fadeT > 0) { shade.fadeT += dt * 1.9; shade.uGone.value = Math.min(1, shade.fadeT); if (shade.fadeT >= 1) { shade.fadeT = 0; shade.rig.g.visible = false; } } } };

/* ---- how it thinks: one thing after another, out of what it has learned ---- */
function choose() {
  const R = rival, Q = quarry(), d = Math.hypot(Q.p.x - twin.spot.x, Q.p.z - twin.spot.z), up = Q.h > 1.8, W = { 墨: R.known.size > 3 ? 0.5 : 1.3 }, own = (c, w) => { if (R.known.has(c)) W[c] = w; }; let fav = '', n = 0; for (const c in R.tally) if (R.tally[c] > n) { n = R.tally[c]; fav = c; }
  own('水', 1); own('火', up ? 0.3 : 1.1); own('土', up ? 0.2 : 1); own('風', d < 9 ? 1.4 : 0.9); own('雷', up ? 2 : d > 11 ? 1.5 : 0.9); own('天', up ? 2.2 : d > 11 ? 1.4 : 0.8); own('斬', 1.4); own('犬', up ? 0.4 : 1.1); own('冰', d < 7 ? 3 : 0); own('空', hollows.some(hollowBusy) ? 0 : 1.5); if (R.stage > 0) { W.沉 = up ? 0 : d > 13 ? 2 : 1; if (!(R.cd.我 > 0)) W.我 = 1.6; } if (fav && W[fav]) W[fav] *= 1.5;
  let sum = 0; for (const c in W) { if (c === R.just || COST3[c] > R.mp || R.cd[c] > 0) W[c] = 0; sum += W[c]; } let x = Math.random() * sum; for (const c in W) if ((x -= W[c]) < 0) return c; return '墨';
}
function* act(c) { const R = rival; cue('act', c); R.just = c; R.mp = Math.max(0, R.mp - COST3[c]); R.cd[c] = { 我: R.stage > 1 ? 24 : 32, 天: 12, 犬: 13, 空: 16, 沉: 9, 斬: 6, 冰: 6 }[c] || 3; yield* DEED3[c](); }
function* mind() {
  if (coop.guest) return;   // the one who opened the room does its thinking; here it only acts
  const R = rival; yield* wait3(0.6); for (;;) { turnEye(); if (R.mp < 16) { yield* dry(); continue; } yield* act(choose()); if (R.stage > 1 && R.mp > 40 && Math.random() < 0.45) { yield* wait3(0.15); yield* act(choose()); } yield* wait3([1.25, 0.85, 0.6][R.stage] * rand(0.8, 1.25)); }
}
function* dry() {   // out of ink, like anybody
  const R = rival; cue('dry'); R.down = 3.6; R.still++; endBrace(); banner('墨乾喇！', '佢冇晒墨，趁而家打', 1800); sfxGasp(); seaRing(twin.spot.x, twin.spot.z, 0.9); for (let t = 0; R.down > 0;) { t += R.dt; R.down -= R.dt; const k = Math.min(1, t * 4) * Math.min(1, R.down * 3); twin.y = -0.42 * k; twin.pitch = -0.55 * k; R.mp = Math.min(100, R.mp + R.dt * 14); if (Math.random() < R.dt * 6) seaRing(twin.spot.x + rand(-0.6, 0.6), twin.spot.z + rand(-0.6, 0.6), 0.3); yield; } R.down = 0; twin.y = 0; twin.pitch = 0; R.still = Math.max(0, R.still - 1); R.mp = Math.max(R.mp, 74); yield* wait3(0.4);
}
function* riposte() { yield* wait3(0.28); for (let i = 0; i < 2 + (rival.stage > 1); i++) { if (rival.stagT > 0 || rival.down > 0 || rival.last) return; shoot(ahead3(0.28, _r1, i ? 2 : 0), 25, { r: 0.28, dmg: 8 }); yield* wait3(0.16); } }
function* mimic(ch) { yield* wait3(0.42); const s = newSign(ch, 0.7); s.u.uGo.value = 1.01; lentNums.charge = 1; yield* wait3(0.22); lentNums.charge = 0; if (s.alive) s.fade(); for (let i = 0; i < 2; i++) { shoot(quarry().p, 17, { r: 0.24, dmg: 5 }); yield* wait3(0.14); } }
// at first it does nothing but copy: it stands where your reflection would stand, and does what you do
function* copying() {
  const R = rival; R.copy = true; R.guard = 0; yield* wait3(0.6); sayOnce('copy', '佢跟住你郁。用唔同嘅招打佢，睇下佢學得幾快', 3400); for (let t = 0; coop.guest ? !R.woke : t < 18 && R.known.size < 3; t += R.dt) yield; cue('woke'); yield* wait3(1.1); R.copy = false; banner('佢開始諗嘢', '同一招寫到三次，佢就識破', 2600); pickWeak(true); yield* wait3(1.0); yield* mind();
}

/* ---- from one part of the fight to the next ---- */
const LOOK3 = (k) => (viewMode === 'third' && !calmFlash ? playShots(k) : 0);
function* turnOver() {
  const R = rival, s = R.stage, P = PLAYER_POS; R.guard = 1e9; R.down = 0; R.stagT = 0; twin.y = 0; twin.pitch = 0; R.mp = 100; R.copy = false; R.still++; takeBack(30, 40); pageEl.classList.add('turn'); setTimeout(() => pageEl.classList.remove('turn'), 700); paintPage(false); const c = twin.spot.clone();
  const face = { name: 'face', dur: 1.7, set(k, o) { const f = R.face; o.look.copy(twin.spot).setY(twin.spot.y + 1.45); o.pos.set(o.look.x - Math.sin(f) * (2.5 - 0.5 * k) + Math.cos(f) * 0.7, o.look.y - 0.15 + 0.1 * k, o.look.z - Math.cos(f) * (2.5 - 0.5 * k) - Math.sin(f) * 0.7); o.fov = 40; o.roll = 0.05; o.dof = 0.6; o.focus = 2.5; } };
  if (s === 1) { if (cine.t < 0 && !hound.on) LOOK3([face]); sfxGong(0.9); sea.warm = 1; yield* span(0.9, (k) => { twinU.uEyes.value = 1 + k * 1.2; if (Math.random() < 0.5) seaRing(c.x + rand(-4, 4), c.z + rand(-4, 4), 0.7); }); banner('佢背熟咗', '記多兩招・識得估你向邊閃・會喺墨入面走', 3200); sea.warm = 0; yield* wait3(0.8); }
  else { if (cine.t < 0 && !hound.on) LOOK3([face, { name: 'turn', dur: 2.0, set(k, o) { const e = smooth01(k); o.pos.set(P.x + 2.2, P.y + 0.7 + 1.6 * e, P.z + 7.5); o.look.set(twin.spot.x * 0.5, 2.5 + 3 * e, twin.spot.z); o.fov = 62; o.roll = -0.16 * (1 - e); o.dof = 0; o.focus = 14; } }]);
    yield* wait3(1.35); sfxSlam(); sfxGong(1.2); if (actx) noise(2, 'lowpass', 2400, 90, 0.4); impactFrame(c.clone().setY(1.2), 0.14, INK_PAL.body); addShake(0.9, P); shockFront(c.clone().setY(0), 34, 1); seaRing(c.x, c.z, 2); sea.turn = 1; banner('天地倒轉', '紙變黑，墨變白：佢開始連環出招', 3400); yield* wait3(1.5); }
  twinU.uEyes.value = 1; R.still = 0; pickWeak(true); R.guard = 0; yield* mind();
}
// beaten, it stops. The last stroke has to be yours
function* awaitsYou() {
  const R = rival; R.last = 0.001; R.guard = 0; R.still++; R.brace = null; shade.stop(); for (const s of R.shots) s.end(); sfxGong(0.6); slowmo.t = Math.max(slowmo.t, 0.8); $('bossFill').style.width = '0%'; sea.warm = 0.55; yield* wait3(0.7); R.last = 1; R.ended = false; banner('佢停低咗', '最後一筆，由你寫：出一招就得', 3600); lentNums.charge = 0; twin.pitch = 0; for (let t = 0; t < 14; t += R.dt) yield; lastStroke();
}
function lastStroke() { const R = rival; if (!R.alive) return; if (coop.on) mail('last'); R.alive = false; R.gone = 0.001; unlist(R); bossRef = null; $('bossBar').style.display = 'none'; $('bossBar').classList.remove('self'); stats.kills++; score += R.def.score; slowmo.t = 1.1; hitStop = 0.14; const c = R.center(new THREE.Vector3()); impactFrame(c, 0.12, INK_PAL.body); starFlash(c, 9, INK_PAL, 0.26); sfxCut(); sfxGong(1); R.run = [goesHome()]; }
function* goesHome() {   // the ink runs out of it, and the ring in the sky is closed at last
  const R = rival, P = PLAYER_POS, f = R.face, fx = -Math.sin(f), fz = -Math.cos(f); if (cine.t >= 0) cine.t = -1; sea.turn = 0; sea.warm = 0.8; const S = twin.spot, side = new THREE.Vector3(fz, 0, -fx);
  LOOK3([{ name: 'last', dur: 3.0, set(k, o) { o.look.copy(S).setY(S.y + 1.35); o.pos.copy(S).addScaledVector(side, 1.3).add(tmpV.set(fx, 0, fz).multiplyScalar(3.2 - 0.7 * k)); o.pos.y = S.y + 1.0 + 0.3 * k; o.pos.y = Math.max(0.35, o.pos.y); o.fov = 42; o.roll = 0.03; o.dof = 0.5; o.focus = 3; } }, { name: 'ring', dur: 4.0, set(k, o) { const e = smooth01(k); o.pos.set(P.x + 1.9 - 0.6 * e, P.y + 0.42, P.z + 4.6 + 1.2 * e); o.look.set(0, 13 + 7 * e, -60); o.fov = 64; o.roll = 0; o.dof = 0; o.focus = 20; } }, { name: 'self', dur: 2.6, set(k, o) { const e = easeOut(k); o.pos.set(P.x + 0.7, P.y + 0.55, P.z - 3.4 - 0.5 * e); o.look.set(P.x, P.y + 0.45, P.z); o.fov = 50; o.roll = 0; o.dof = 0; o.focus = 4; } }]);
  yield* wait3(0.8); twin.pitch = -0.35; if (actx) [392, 523, 659, 784].forEach((q, i) => tone('triangle', q, q, 1.6, 0.06, i * 0.3)); yield* span(2.1, (k) => { twinU.uGone.value = k; R.gone = 0.001 + k; if (Math.random() < 0.6) { const c = R.center(tmpC); puff(c.x + rand(-0.3, 0.3), c.y + rand(-0.8, 0.6), c.z + rand(-0.3, 0.3), rand(-0.4, 0.4), -rand(0.4, 1.6), rand(-0.4, 0.4), { life: rand(0.4, 0.8), s0: 0.03, s1: rand(0.03, 0.07), drag: 0.6, rise: -5, kind: SMOKE.ink, tear: 0.05 }); } if (Math.random() < 0.25) seaRing(S.x, S.z, 0.4); }); showSelf(false); sea.ringTo = 1.07; sfxGong(0.8); yield* wait3(1.6); sea.warm = 0; if (actx) [523, 659, 784, 1046, 1318].forEach((q, i) => tone('triangle', q, q, 2, 0.06, i * 0.18)); banner('終章寫完', '最後一件寶物：硯', 4200); yield* wait3(4);
}

/* ---- its coming: your reflection goes for a walk ---- */
function* comes(brief) {
  const R = rival, P = PLAYER_POS, X = 0, Z = -14; R.guard = 1e9; R.still = 1; showSelf(false); twin.y = -2.4; placeTwin(X, Z, Math.atan2(X - P.x, Z - P.z)); R.face = twin.yaw; sea.ringTo = 0.86;
  if (!brief) {
    LOOK3([{ name: 'look', dur: 2.3, set(k, o) { const e = smooth01(k); o.pos.set(P.x + 1.5 - 0.3 * k, P.y + 1.15 - 0.25 * e, P.z - 3.5); o.look.set(P.x, P.y + 1.25 - 1.25 * e, P.z); o.fov = 48; o.roll = 0.03; o.dof = 0; o.focus = 3.6; } }, { name: 'walk', dur: 2.2, set(k, o) { const e = smooth01(k); o.pos.set(P.x + 1.6, P.y + 1.35, P.z + 3.4 - 1.2 * e); o.look.set(X, 0.2 + 0.9 * e, P.z - 5 - 9 * e); o.fov = 54; o.roll = 0; o.dof = 0; o.focus = 8; } }, { name: 'rise', dur: 2.9, set(k, o) { const e = smooth01(k); o.pos.set(X + 1.5 - 0.6 * e, 0.42 + 0.25 * e, Z + 4.4 - 0.7 * e); o.look.set(X, 0.35 + 1.0 * e, Z); o.fov = 48; o.roll = -0.05 + 0.05 * e; o.dof = 0.4; o.focus = 4; } }, { name: 'name', dur: 1.8, set(k, o) { o.pos.set(X - 1.0 + 0.2 * k, 1.35, Z + 2.3 - 0.2 * k); o.look.set(X + 0.42, 1.45, Z); o.fov = 40; o.roll = 0.04; o.dof = 0.7; o.focus = 2.3; } }]);
    yield* wait3(1.0); if (actx) tone('sine', 62, 58, 2.6, 0.2); seaRing(P.x, P.z, 1.0); yield* wait3(1.1); for (let i = 1; i <= 7; i++) { const k = i / 7; seaRing(P.x + (X - P.x) * k + (i % 2 ? 0.25 : -0.25), P.z + (Z - P.z) * k, 0.85); if (actx) { noise(0.10, 'lowpass', 700, 180, 0.22, 1); tone('sine', 96, 60, 0.12, 0.14); } yield* wait3(0.24); } yield* wait3(0.5);
  } else { LOOK3([{ name: 'rise', dur: 1.8, set(k, o) { const e = smooth01(k); o.pos.set(X + 1.5 - 0.6 * e, 0.5, Z + 4.6); o.look.set(X, 0.3 + 1.0 * e, Z); o.fov = 50; o.roll = 0; o.dof = 0.3; o.focus = 4; } }]); yield* wait3(0.2); }
  showSelf(true); twinU.uEyes.value = 0; sfxInk(1.3); inkBurst(new THREE.Vector3(X, 0.1, Z), 1.6); yield* span(brief ? 1.0 : 2.2, (k) => { twin.y = -2.2 * Math.pow(1 - k, 1.7); twin.pitch = -0.5 * (1 - k); if (Math.random() < 0.7) puff(X + rand(-0.4, 0.4), Math.max(0.1, twin.y + rand(0.6, 1.9)), Z + rand(-0.3, 0.3), rand(-0.3, 0.3), -rand(0.2, 1.4), rand(-0.3, 0.3), { life: rand(0.3, 0.6), s0: 0.03, s1: rand(0.03, 0.06), drag: 0.6, rise: -5, kind: SMOKE.ink, tear: 0.05 }); if (Math.random() < 0.16) seaRing(X, Z, 0.6); }); twin.y = 0; twin.pitch = 0;
  yield* span(0.25, (k) => { twinU.uEyes.value = k; }); if (actx) { tone('sawtooth', 84, 62, 1.0, 0.10); tone('sine', 1244, 1244, 0.9, 0.04); } nameCard('硯中人', '你寫過嘅，佢全部記得。', false); sfxGong(1); yield* wait3(brief ? 0.7 : 1.7);
  R.still = 0; R.guard = 0; bossRef = R; $('bossBar').style.display = 'block'; $('bossBar').classList.add('self'); document.body.classList.add('inkduel'); paintPage(false); if (brief) { banner('佢仲記得你', '轉吓招，唔好俾佢估到', 2200); pickWeak(true); yield* mind(); } else yield* copying();
}
function showSelf(on) { showTwin(on && !!twin.rig); stand.visible = on && !twin.rig; }
// for a hero without joints (the plain stand-in figure) the reflection is a plain figure too
const stand = (() => { const g = new THREE.Group(), m = twinMat(), a = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.45, 14), m), b = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), m); for (const o of [a, b]) o.geometry.setAttribute('aK', new THREE.Float32BufferAttribute(new Float32Array(o.geometry.attributes.position.count * 2).fill(0.2).map((v, i) => (i % 2 ? 0 : v)), 2)); a.position.y = 0.73; b.position.y = 1.62; g.add(a, b); g.visible = false; scene.add(g); return g; })();
function faceSelf() {
  buildTwin(); shade.make(); for (const c of ['水', '火', '土', '風', '雷', '天', '斬', '犬', '冰', '空', '我']) renderer.initTexture(signOf(c)); const R = rival, full = R.def.hp * (coop.on ? DUO_HP.self : 1); Object.assign(R, { on: true, alive: true, hp: full, maxHp: full, casts: [], woke: false, placedT: 0, mp: 100, stage: 0, weak: null, strong: null, log: [], tally: {}, sides: [], known: new Set(), guard: 1e9, iframe: 0, down: 0, stagT: 0, stagCd: 0, poise: 0, brace: null, braceCd: 0, dodgeCd: 0, still: 0, copy: false, last: 0, just: '', cd: { 我: 14 }, reply: 0, gone: 0, slowT: 0, pushX: 0, pushZ: 0, label: '', big: 0, t: 0 }); if (!R.met) R.told.clear();
  Object.assign(sea, { turn: 0, warm: 0, ringTo: 0.86, ring: Math.min(sea.ring, 0.86) }); twinU.uGone.value = 0; twinU.uFlash.value = 0; hittables.push(R); const brief = coop.on ? coop.brief : R.met; R.met = true; if (brief && R.memory) { for (const c of R.memory) R.known.add(c); }   // the second time it still knows what you showed it
  R.run = [comes(brief)]; tellPage();
}
function clearRival() { const R = rival; if (!R.on) return; if (R.known.size) R.memory = [...R.known]; leaveOff(); for (const s of R.shots) s.end(); R.shots.length = 0; for (const s of R.signs) { s.on = false; s.m.visible = false; } R.signs.length = 0; cutBack.S = null; if (shade.rig) shade.rig.g.visible = false; shade.fadeT = 0; Object.assign(R, { on: false, alive: false, run: [], last: 0, stage: 0 }); seaU.uHim.value.z = 0; foe.kneel = 0; twin.y = 0; showSelf(false); Object.assign(sea, { turn: 0, warm: 0, ringTo: 0.86, ring: Math.min(sea.ring, 0.86) }); $('bossBar').classList.remove('self', 'open'); document.body.classList.remove('inkduel'); $('kingCard').classList.remove('go'); if (R.peril) { R.peril = 0; perilEl.className = ''; } }

/* ---- every frame ---- */
function inInk() { let w = 0; for (const m of rival.marks) { if (!m.on) continue; const k = m.u.uKind.value, p = m.mesh.position, s = m.u.uS.value, a = m.mesh.rotation.y, x = PLAYER_POS.x - p.x, z = PLAYER_POS.z - p.z; if (k > 4.5 ? Math.hypot(x, z) < s.x : Math.abs(x * Math.cos(a) - z * Math.sin(a)) < 1.5 && Math.abs(x * Math.sin(a) + z * Math.cos(a)) < s.y) w = Math.max(w, m.u.uLock.value > 0.5 || m.u.uT.value > 0.7 && k > 4.5 ? 2 : 1); } return w; }
function roam(dt) {   // it keeps its distance, circles, and never quite stands still
  if (coop.guest) return followTwin(); const R = rival, P = quarry().p, S = twin.spot, F = place.now.field, x = P.x - S.x, z = P.z - S.z, d = Math.hypot(x, z) || 1; R.near += (d - R.near) * Math.min(1, dt * 0.4);
  if (R.copy) { const zc = SEA_CZ + 1.5, tx = P.x, tz = clamp(2 * zc - P.z, F.z - F.r + 1.5, zc - 2.5), k = 4.5; return [clamp((tx - S.x) * k, -7.5, 7.5), clamp((tz - S.z) * k, -7.5, 7.5)]; }   // where your reflection would stand
  if (R.still > 0 || R.stagT > 0 || R.down > 0 || R.last) return [0, 0]; const front = !walkFree && !coop.on; if ((R.strafeT -= dt) < 0) { R.strafeT = rand(1.2, 3.0); R.strafe = Math.random() < 0.18 ? 0 : Math.random() < 0.5 ? 1 : -1; } const want = [11.5, 10.5, 9.5][R.stage], r = clamp((d - want) * 0.6, -1, 1), v = (4.4 + R.stage * 0.7) * (R.slowT > 0 ? 0.35 : 1); let vx = x / d * r - z / d * R.strafe * 0.8, vz = z / d * r + x / d * R.strafe * 0.8;
  const ox = S.x - F.x, oz = S.z - F.z, o = Math.hypot(ox, oz); if (o > F.r - 3.5) { const k = clamp((o - F.r + 3.5) / 3, 0, 1); vx -= ox / o * k * 1.6; vz -= oz / o * k * 1.6; if ((vx * ox + vz * oz) > 0) R.strafe = -R.strafe; } if (front) { const a = Math.atan2(x, z), side = Math.abs(a) - 0.75; if (side > 0) vx += Math.sign(a) * Math.min(1, side * 2.5) * 2; if (S.z > P.z - 5) vz -= 2; } const l = Math.hypot(vx, vz); return l < 0.25 ? [0, 0] : [vx * v / Math.max(1, l), vz * v / Math.max(1, l)];
}
function updateRival(dt, raw) {
  const R = rival; R.zoom += ((R.alive && bossRef === R && inGame() ? 1 : 0) - R.zoom) * (1 - Math.exp(-raw * 1.6)); if (!R.on) return; if (dt <= 0) return; R.dt = dt; R.t += dt; for (const k of ['iframe', 'stagT', 'stagCd', 'dodgeCd', 'reply', 'noteT', 'slowT']) R[k] = Math.max(0, R[k] - dt); R.poise = Math.max(0, R.poise - dt / 11); for (const k in R.cd) R.cd[k] -= dt; foe.kneel = Math.max(0, foe.kneel - dt);
  R.placedT = Math.max(0, R.placedT - dt); if (allDown() && R.alive && R.run.length) { leaveOff(); R.run = []; twin.pitch = -0.2; R.still = 1; }
  for (const g of [...R.run]) { const i = R.run.indexOf(g); if (i < 0) continue; if (g.next().done) { const j = R.run.indexOf(g); if (j >= 0) R.run.splice(j, 1); } }
  if (R.alive && !allDown()) { watchHero(dt); dodgeShots(); if (!R.copy && R.guard <= 0 && R.down <= 0) { R.mp = Math.min(100, R.mp + dt * (3.8 + R.stage * 1.1)); if ((R.weakT -= dt) <= 0) pickWeak(true); } }
  // moving, always turned towards the hero
  const x = quarry().p.x - twin.spot.x, z = quarry().p.z - twin.spot.z, to = Math.atan2(-x, -z), da = turnBy(to - R.face); if (R.gone <= 0) R.face += da * (1 - Math.exp(-dt * 9)); const [vx, vz] = R.gone > 0 ? [0, 0] : roam(dt); R.pushX *= Math.exp(-dt * 7); R.pushZ *= Math.exp(-dt * 7); tMove.x -= R.pushX * dt; tMove.z += R.pushZ * dt;
  { const d = Math.hypot(x, z); if (d < 1.1 && R.alive) { tMove.x += x / (d || 1) * (1.1 - d); tMove.z -= z / (d || 1) * (1.1 - d); } }
  if (twin.rig) stepTwin(dt, raw, vx, vz, R.face); else { twin.spot.set(-(tMove.x -= vx * dt), twin.y, tMove.z += vz * dt); stand.position.copy(twin.spot); stand.rotation.y = R.face; twinU.uTime.value += dt; twinU.uFlash.value *= Math.exp(-dt * 9); }
  if (tMove.dashT > 0 && (R.ghost = (R.ghost || 0) - dt) < 0) { R.ghost = 0.055; twinGhost(); } if (tMove.dashT <= 0) R.ghost = 0;
  { const h = seaU.uHim.value, on = twin.on || stand.visible; h.x = twin.spot.x; h.y = twin.spot.z; h.z += ((on && R.gone <= 0 ? 1.45 + 0.12 * Math.sin(R.t * 2.1) : 0) - h.z) * Math.min(1, dt * (on ? 7 : 12)); }
  const f = seaU.uFlip.value; RIP.body.copy(RIP_DAY[0]).lerp(RIP_NIGHT[0], f); RIP.edge.copy(RIP_DAY[1]).lerp(RIP_NIGHT[1], f); twinU.uHotK.value += ((R.big ? 1.6 : R.down > 0 ? 0.02 : 0.16 + lentNums.charge * 0.7 + R.stage * 0.12) - twinU.uHotK.value) * Math.min(1, dt * 6);
  updateShots(dt); updateSigns(dt); shade.update(dt); if (braceSigil.s) braceSigil.s.s.group.position.set(twin.spot.x, 0.08, twin.spot.z); for (const m of R.marks) m.u.uTime.value += dt; R.marks = R.marks.filter((m) => m.on);
  const p = R.alive && inGame() && !player.dead && !cineOn() ? inInk() : 0; if (p !== R.peril) { R.peril = p; perilEl.className = p > 1 ? 'on now' : p ? 'on' : ''; }
}
