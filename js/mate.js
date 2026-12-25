/* ======================= 🤝 The friend who fights beside you ======================= */
// Their computer says twenty times a second where they are, where they aim and what they gather. Here the same body language is asked for a
// pose as for your own hero (lend(), see twin.js), in the clothes and colours they chose. Their spells are cast again here with the same code,
// but as ghosts: they burn, crack the ground and make noise, and hurt nobody. What they really hit is worked out on their own computer.
const mate = { on: false, key: '', dress: null, root: new THREE.Group(), model: new THREE.Group(), bags: selfBags(), nums: selfNums(), p: new THREE.Vector3(), vx: 0, vz: 0, h: 0, yaw: 0, pitch: -0.04, curl: 0, charge: 0, elem: 0, hp: 100, mp: 100, down: false, up: 0, hidden: false, ward: 0, frost: false, fallen: 0, asked: false,
  net: { x: 0, z: 0, h: 0, yaw: 0, pitch: 0, vx: 0, vz: 0, charge: 0, over: 0, at: 0, n: -1 } };
mate.model.rotation.y = Math.PI; mate.root.add(mate.model); mate.root.visible = false; scene.add(mate.root);
// whom the boss is after. Alone, that is always you
const self3 = { p: PLAYER_POS, get vx() { return move.vx; }, get vz() { return move.vz; }, get h() { return fly.h; }, get yaw() { return aim.yaw; }, get charge() { return charge; }, get elem() { return elem; } };
const quarry = () => (coop.on && coop.eye !== coop.me ? mate : self3);

/* ---- their hero is loaded the way yours is, then lifted off the stage in one piece, clothes, colours and all ---- */
const BARE = () => ({ on: false, parts: [], cloths: [], crystals: [], gem: [], glow: [], tails: [], dyed: {}, halo: null, hy: 1.69, w: 1, k: 1, waistZ: 0, flare: null, capeMat: null, blinkT: 3, exprK: 0, irises: [], legs: [], key: null, glareOf: null, glare: null });
function liftOff() {
  const d = { hero: { ...hero }, ani: { ...ANI }, vrm: vrmState.vrm, rig: vrmState.rig, cast: vrmState.cast, paint: [...paintCache], mats: { ...lookMats } };
  Object.assign(hero, BARE()); for (const k in ANI) if (ANI[k] && 'value' in ANI[k]) { const v = ANI[k].value; ANI[k] = { value: v?.clone && !v.isTexture ? v.clone() : v }; } ANI.fringeRT = null;
  paintCache.clear(); for (const k in lookMats) delete lookMats[k]; Object.assign(vrmState, { vrm: null, rig: null, cast: null }); return d;
}
function putBack(d) {
  Object.assign(hero, BARE(), d.hero); Object.assign(ANI, d.ani); Object.assign(vrmState, { vrm: d.vrm, rig: d.rig, cast: d.cast }); paintCache.clear(); for (const [k, v] of d.paint) paintCache.set(k, v); for (const k in lookMats) delete lookMats[k]; Object.assign(lookMats, d.mats); readLook();
}
function wear(d, fn) {
  const h = { ...hero }, a = { ...ANI }, was = { vrm: vrmState.vrm, rig: vrmState.rig, cast: vrmState.cast }, view = viewMode; Object.assign(hero, d.hero); Object.assign(ANI, d.ani); Object.assign(vrmState, { vrm: d.vrm, rig: d.rig, cast: d.cast }); viewMode = 'third';
  try { return fn(); } finally { Object.assign(d.hero, hero); Object.assign(hero, h); Object.assign(ANI, a); Object.assign(vrmState, was); viewMode = view; }
}
function dropMate() { const d = mate.dress; if (!d) return; wear(d, () => { undressHero(); }); d.vrm.scene.removeFromParent(); VRMmods.VRMUtils.deepDispose(d.vrm.scene); for (const [, t] of d.paint) t.dispose(); d.ani.fringeRT?.dispose(); mate.dress = null; mate.key = ''; }
async function dressMate(id, colours) {   // behind the curtain
  const c = CAST[id] || CAST.him, tidy = {}; for (const k of ['hair', 'top', 'bottom', 'eyes']) if (/^#[0-9a-f]{6}$/i.test(colours?.[k] || '')) tidy[k] = colours[k]; const key = c.id + JSON.stringify(tidy);
  for (let i = 0; vrmState.loading && i < 200; i++) await new Promise((r) => setTimeout(r, 100));
  if (mate.key === key && mate.dress) return; dropMate();
  const mine = liftOff(), view = viewMode, off = [...charModel.children, ...charRoot.children.filter((o) => o !== charModel)].filter((o) => o.visible); let theirs = null; off.forEach((o) => { o.visible = false; });   // you step aside while their portrait is taken
  try { await loadVRM(c.file, '隊友', { ...c, own: tidy }); if (vrmState.vrm) { const x = $('mateFace').getContext('2d'); x.clearRect(0, 0, 176, 176); x.drawImage($('hudFace'), 0, 0, 176, 176); theirs = liftOff(); } } finally {
    if (theirs) {
      const v = theirs.vrm, fp = v.firstPerson; mate.model.add(v.scene); for (const p of theirs.hero.parts) if (p.parent === charRoot) mate.root.add(p); theirs.hero.key = null;
      v.scene.traverse((o) => { if (!o.isMesh || !fp) return; if (o.layers.mask === 1 << fp.firstPersonOnlyLayer) o.visible = false; else o.layers.set(0); if (o.geometry.index?.count < 1350) o.castShadow = false; }); mate.dress = theirs; mate.key = key;
    }
    off.forEach((o) => { o.visible = true; }); putBack(mine); if (mine.rig) attachCastRig(mine.rig); setView(view); if (mine.vrm) renderPortrait();
  }
}
// if their model cannot be had: a plain figure is better than nobody
const mateStand = (() => { const g = new THREE.Group(), m = new THREE.MeshLambertMaterial({ color: 0xf4efe6 }), a = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.45, 14), m), b = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), m); a.position.y = 0.73; b.position.y = 1.62; g.add(a, b); g.visible = false; mate.root.add(g); return g; })();
function mateShown(on) { mate.root.visible = on; if (mate.dress) for (const c of [...mate.dress.hero.cloths, ...mate.dress.hero.tails]) c.meshes.forEach((m) => { m.visible = on; }); }
const _mv = new THREE.Frustum(), _mm = new THREE.Matrix4(), _ms = new THREE.Sphere();
function showMate(on) {
  mate.on = on; mate.go = null; mate.hold = 0; if (mate.dress) mate.dress.ani.gone.value = 0; mate.wait = mate.turn = 0; mateShown(on); mateStand.visible = on && !mate.dress; if (!on) { mateGlow.g.visible = false; if (mateFrost.beam) mateFrost.beam.group.visible = false; pup.stop(); }
}
function placeMate(x, z) { freshSelf(mate.bags, mate.nums); const M = mate.bags[0][1]; M.x = x; M.z = z; Object.assign(mate.net, { x, z, h: 0, yaw: 0, pitch: -0.04, vx: 0, vz: 0, charge: 0, over: 0, at: performance.now(), n: -1 }); Object.assign(mate, { vx: 0, vz: 0, h: 0, yaw: 0, hp: 100, mp: 100, down: false, up: 0, ward: 0, frost: false, fallen: 0, charge: 0, asked: false }); mate.p.set(x, groundH(x, z), z); if (mate.dress) for (const c of mate.dress.hero.cloths) c.cx = c.cz = undefined; }

/* ---- the spell in their hand, their ward, their breath of frost ---- */
const mateGlow = (() => { const g = new THREE.Group(), core = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff })), halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: hazeTex, color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); halo.scale.setScalar(6); g.add(core, halo); g.visible = false; scene.add(g); return { g, core, halo }; })();
const mateWard = (() => { const m = new THREE.Mesh(wardGeo, wardMat.clone()), g = new THREE.Group(); g.add(m); g.position.set(0.15, 1.25, -1.3); g.rotation.y = Math.PI; g.visible = false; mate.root.add(g); return { g, u: m.material.uniforms }; })();
const mateFrost = { beam: null, k: 0 }, _mh = new THREE.Vector3(), _mf = new THREE.Vector3();
function mateHand(o) { const h = mate.dress?.rig.B('rightHand'); if (h) h.getWorldPosition(o); else o.copy(mate.p).setY(mate.p.y + 1.3); return o; }
function mateLights(raw) {
  const N = mate.nums, pal = PAL[ELEM_IDS[mate.elem]], h = mateHand(_mh), f = _mf.set(0, 0, -1).applyEuler(_aimE.set(mate.pitch, mate.yaw, 0, 'YXZ')), t = performance.now() * 0.001;
  mateGlow.g.visible = N.charge > 0.02 && !mate.down; if (mateGlow.g.visible) { mateGlow.g.position.copy(h).addScaledVector(f, 0.12 + 0.1 * N.charge); mateGlow.g.scale.setScalar((0.012 + 0.06 * N.charge) * (1 + N.overcharge * 0.6)); mateGlow.core.material.color.copy(pal.hot); mateGlow.halo.material.color.copy(pal.body); mateGlow.halo.material.opacity = 0.35 + 0.4 * N.charge; if (Math.random() < raw * 30 * N.charge) worldFX.spawn(h.x + rand(-0.4, 0.4), h.y + rand(-0.4, 0.4), h.z + rand(-0.4, 0.4), 0, 0.2, 0, 0.35, 0.06, pal.hot, pal.body, 0, 2); }
  mateWard.u.uK.value += (mate.ward - mateWard.u.uK.value) * Math.min(1, raw * 10); mateWard.g.visible = mateWard.u.uK.value > 0.02; mateWard.g.scale.setScalar(0.4 + 0.6 * mateWard.u.uK.value); mateWard.u.uTime.value = t;
  mateFrost.k += ((mate.frost ? 1 : 0) - mateFrost.k) * Math.min(1, raw * 9); if (mateFrost.k > 0.03) { const F = mateFrost; F.beam ||= (() => { const b = makeComet(PAL.frost, { len: 8.5, wob: 0.55, rough: 0.95, stripe: 0.2, heat: 0.05 }); scene.add(b.group); return b; })(); const w = 0.62 * F.k; F.beam.group.visible = true; F.beam.group.position.copy(h).addScaledVector(f, 0.4 + 8.2 * w); F.beam.group.quaternion.copy(aimQ(f)); F.beam.group.scale.set(w, w, w * 1.15); F.beam.update(raw * 1.6); for (let i = 0; i < 5 * QF; i++) { tmpV.randomDirection().multiplyScalar(0.28).add(f).normalize().multiplyScalar(rand(9, 15)); worldFX.spawn(h.x, h.y, h.z, tmpV.x, tmpV.y, tmpV.z, rand(0.4, 0.7), rand(0.1, 0.22), C(0xffffff), C(0x8fdcff), -1, 1.5); } } else if (mateFrost.beam) mateFrost.beam.group.visible = false;
}

/* ---- they are somewhere else now, and so is everything that hangs on them ---- */
function jumpMate(x, z) {   // hold: what was sent before the leap may still arrive after it
  const N = mate.net, M = mate.bags[0][1], dx = x - M.x, dz = z - M.z, dy = groundH(x, z) - groundH(M.x, M.z); M.x = N.x = mate.hx = x; M.z = N.z = mate.hz = z; mate.hold = performance.now() + 400; mate.p.set(x, groundH(x, z) + mate.h, z);
  if (mate.dress) wear(mate.dress, () => lend(mate.bags, mate.nums, hero.legs, false, () => shiftHero(dx, dy, dz)));
}
function mateLeaps(raw) { const G = mate.go; if (!G) return; const g = mate.dress?.ani.gone || {}; G.t += raw; if (!G.done) { g.value = Math.min(1, G.t / HOP.out); if (G.t >= HOP.out) { G.done = true; jumpMate(G.to.x, G.to.z); hopTo(G.to, G.dir); } } else { const k = (G.t - HOP.out) / HOP.in; g.value = 1 - smooth01(k); if (k >= 1) { g.value = 0; mate.go = null; } } }

/* ---- one step of their life here ---- */
function stepMate(raw, dt) {
  if (!mate.on) return; mateLeaps(raw); const N = mate.net, [M, F, , P, H, , A] = mate.bags.map((b) => b[1]), n = mate.nums, age = Math.min((performance.now() - N.at) / 1000, 0.25), ez = (r) => 1 - Math.exp(-raw * r), before = Math.hypot(M.vx, M.vz);
  M.vx += (N.vx - M.vx) * ez(16); M.vz += (N.vz - M.vz) * ez(16); const ex = N.x + N.vx * age - M.x, ez2 = N.z + N.vz * age - M.z; if (Math.hypot(ex, ez2) > 6) { M.x += ex; M.z += ez2; mate.bags[2][1].first = true; } else { M.x += M.vx * raw + (ex - M.vx * raw) * ez(8); M.z += M.vz * raw + (ez2 - M.vz * raw) * ez(8); }
  const was = F.h; F.h += (N.h - F.h) * ez(12); F.v += (clamp((F.h - was) / Math.max(raw, 1e-3), -8, 8) - F.v) * ez(8); const air = F.h > 0.25; F.k += ((air ? 1 : 0) - F.k) * ez(6); F.lean += (clamp(Math.hypot(M.vx, M.vz) * 0.05, 0, 0.4) - F.lean) * ez(5);
  A.yaw += turnBy(N.yaw - A.yaw) * ez(14); A.pitch += (N.pitch - A.pitch) * ez(12); n.charge += (N.charge - n.charge) * ez(14); n.overcharge += (N.over - n.overcharge) * ez(14); n.elem = mate.elem; n.recoil *= Math.exp(-raw * 7); P.poseT = Math.max(0, P.poseT - raw); H.poseT = Math.max(0, H.poseT - raw); if (mate.bags[7][1].t > 0) mate.bags[7][1].t -= raw; if (M.dashT > 0) M.dashT -= raw;
  mate.fallen += ((mate.down ? 1 : 0) - mate.fallen) * ez(mate.down ? 7 : 4); Object.assign(mate, { vx: M.vx, vz: M.vz, h: F.h, yaw: A.yaw, pitch: A.pitch, charge: N.charge }); mate.p.set(M.x, groundH(M.x, M.z) + F.h, M.z); const R = mate.root; R.position.copy(mate.p); R.rotation.set(0, A.yaw, 0);
  // out of the picture, shadow and all: only where they are is kept. Just outside it: a third of the work, for the shadow
  _mv.setFromProjectionMatrix(_mm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); _ms.center.copy(mate.p).y += 1; _ms.radius = 8; const near = _mv.intersectsSphere(_ms); _ms.radius = 2.2; const seen = near && _mv.intersectsSphere(_ms); if (R.visible !== near) mateShown(near);
  mate.wait += raw; if (!mate.dress || !near || (!seen && ++mate.turn % 3)) { mateLights(raw); pup.update(dt); return; } raw = seen ? raw : Math.min(mate.wait, 0.1); mate.wait = 0;
  wear(mate.dress, () => lend(mate.bags, n, hero.legs, false, () => {
    charRoot.position.copy(mate.p); charRoot.rotation.set(0, aim.yaw, 0); charRoot.updateWorldMatrix(false, false); mate.model.rotation.x = 0; mate.model.position.y = 0; mate.model.rotation.z = -move.tilt; R.updateMatrixWorld(true);
    takeStride(raw, before, mate.asked, air); poseRig(vrmState.rig, aim.pitch, mate.curl, 0, raw); layDown(mate.model, mate.fallen); vrmState.vrm.update(raw); if (mate.fallen > 0.01) mate.model.updateMatrixWorld(true); updateHero(raw, dt); snuff(mate.fallen);
  }));
  mateLights(raw); pup.update(dt);
}
// whoever is beaten lies on their back until somebody helps them up
function layDown(model, k) { const e = smooth01(k); model.rotation.x = e * 1.45; model.position.y = e * 0.16; }
// and the ring of ink and the four slips of paper about them go out
function snuff(k) { if (k < 0.12) return; if (hero.halo) hero.halo.visible = false; for (const c of hero.crystals) c.m.visible = false; }

/* ---- ghosts: whatever a ghost starts is a ghost too, for as long as it lasts ---- */
let ghost = false; const _own = new THREE.Vector3(); let ownRecoil = 0;
for (const L of [projectiles, missiles, ults, delays, acts, physObjs]) { const push = L.push; L.push = function (o) { if (ghost) o.mate = true; return push.call(this, o); }; }
// before a thing is moved on: whose is it? While it is the friend's, "here" is where they stand
function turnOf(o) { const g = !!o?.mate; if (g === ghost) return; ghost = g; if (g) { _own.copy(PLAYER_POS); PLAYER_POS.copy(mate.p); ownRecoil = recoil; } else { PLAYER_POS.copy(_own); recoil = ownRecoil; } }
const THEIRS = { mate: true };
function asGhost(fn) { if (!mate.on) return; _tp2.copy(charRoot.position); _te2.copy(charRoot.rotation); turnOf(THEIRS); charRoot.position.copy(mate.p); charRoot.rotation.set(0, mate.yaw, 0); charRoot.updateWorldMatrix(false, false); mate.nums.recoil = 1; try { fn(); } catch (e) { console.warn('ghost spell', e); } finally { turnOf(null); charRoot.position.copy(_tp2); charRoot.rotation.copy(_te2); charRoot.updateWorldMatrix(false, false); } }
const _tp2 = new THREE.Vector3(), _te2 = new THREE.Euler();   // angles, not a quaternion: only the one about y is ever written anew

/* ---- their hound: the same animal, in white paper with the colour of its element ---- */
const pup = { rig: null, on: false, p: new THREE.Vector3(), yaw: 0, t: 0, ph: 0, uGone: { value: 0 }, uHot: { value: new THREE.Color() }, to: () => null, bites: 0, st: '',
  make() { if (!pup.rig) { pup.rig = inkHound(pup.uGone, { value: 1 }, pup.uHot); } return pup.rig; },
  go(el, to) { const f = Math.atan2(to.x - mate.p.x, to.z - mate.p.z); pup.make(); pup.uHot.value.copy(PAL[ELEM_IDS[el]].body); Object.assign(pup, { on: true, t: 0, ph: 0, bites: 0, st: 'rise', yaw: f }); pup.p.set(mate.p.x + Math.cos(f) * 1.4, 0, mate.p.z - Math.sin(f) * 1.4); pup.target = to.clone(); pup.uGone.value = 0; pup.rig.g.visible = true; mate.bags[4][1].poseT = 1.2; sfxGrowl(0.4); },
  stop() { pup.on = false; if (pup.rig) pup.rig.g.visible = false; },
  update(dt) {
    if (!pup.on || dt <= 0) return; const S = pup, T = rival.alive ? rival.center(S.target) : S.target, dx = T.x - S.p.x, dz = T.z - S.p.z, d = Math.hypot(dx, dz); S.t += dt; const g = groundH(S.p.x, S.p.z), pose = (o, r) => inkHoundPose(S, o, dt, r);
    if (S.st === 'rise') { S.p.y = g - 1.5 * (1 - Math.min(1, S.t / 0.5)) ** 2; pose(HOUND_POSE.howl, 16); if (S.t > 0.6) { S.st = 'run'; S.t = 0; } }
    else if (S.st === 'run') { S.yaw += turnBy(Math.atan2(dx, dz) - S.yaw) * Math.min(1, dt * 7); S.p.x += Math.sin(S.yaw) * 14 * dt; S.p.z += Math.cos(S.yaw) * 14 * dt; S.p.y = g; S.ph += dt * 17; pose(gallop(S.ph), 30); if (d < 3.6 || S.t > 3) { S.st = S.t > 3 ? 'bye' : 'leap'; S.t = 0; S.from = S.p.clone(); S.end = S.p.clone().set(T.x + dx * 0.3, 0, T.z + dz * 0.3); } }
    else if (S.st === 'leap') { const k = Math.min(1, S.t / 0.34); S.p.lerpVectors(S.from, S.end, k); S.p.y = g + Math.sin(k * Math.PI) * clamp(T.y - g, 1, 4); pose(HOUND_POSE.leap, 34); if (k > 0.5 && !S.bit) { S.bit = true; sfxSnap(); starFlash(T, 2, PAL[ELEM_IDS[mate.elem]], 0.12); inkBurst(T.clone(), 0.7, false); } if (k >= 1) { S.bit = false; S.t = 0; S.st = ++S.bites > 2 ? 'bye' : 'run'; } }
    else { pose(HOUND_POSE.stand, 14); S.uGone.value = Math.min(1, S.t * 1.8); if (S.t > 0.6) S.stop(); }
  } };

/* ---- where they are, for whoever has lost sight of them ---- */
const mateTag = $('mateTag'), mateBar = $('mateBar'); let mateSaid = '';
function mateHud() {
  const on = mate.on && coop.on; mateBar.classList.toggle('on', on && !cineOn()); mateTag.classList.toggle('on', on && inGame() && !cineOn() && phase !== 'arrive'); if (!on) return;
  $('mateFill').style.width = `${clamp(mate.hp, 0, 100).toFixed(0)}%`; const near = Math.hypot(mate.p.x - PLAYER_POS.x, mate.p.z - PLAYER_POS.z), say = mate.down ? (mate.up > 0 ? `救緊佢 ${Math.round(mate.up * 100)}%` : '跌低咗，行埋去救佢') : ''; if (say !== mateSaid) { mateSaid = say; $('mateSay').textContent = say; mateBar.classList.toggle('down', !!say); mateTag.classList.toggle('down', !!say); }
  const v = tmpV.copy(mate.p).setY(mate.p.y + (mate.down ? 1.1 : 2.25)).project(camera), back = v.z > 1; let x = back ? -v.x : v.x, y = back ? -1 : v.y; const out = back || Math.abs(x) > 0.94 || Math.abs(y) > 0.9; if (out) { x = back ? (Math.sign(x) || 1) * 0.94 : clamp(x, -0.94, 0.94); y = back ? -0.1 : clamp(y, -0.8, 0.8); if (x > 0.65) y = Math.max(y, -0.38); }   // clear of the wheel of elements
  mateTag.classList.toggle('far', out); mateTag.style.transform = `translate(-50%, -100%) translate(${((x * 0.5 + 0.5) * innerWidth).toFixed(1)}px, ${((-y * 0.5 + 0.5) * innerHeight).toFixed(1)}px)`; mateTag.dataset.way = !out ? '' : !back && Math.abs(v.x) <= 0.94 ? (v.y > 0 ? '▲' : '▼') : x < 0 ? '◀' : '▶'; mateTag.style.opacity = near < 3 && !mate.down && !out ? 0 : 1;
}
