/* ======================= Character look editor (recolours a VRoid VRM) ======================= */
// Recolouring works by material name (VRoid naming: *_HAIR, *EyeIris*, *_SKIN, *Tops*, *Bottoms*).
// Tinted parts swap their texture for a greyscale copy and multiply it by the chosen colour.
const LOOK_PARTS = [
  { key: 'hair', name: '頭髮', re: /_HAIR/i, mode: 'tint', presets: ['#2b2a33', '#e6e8f0', '#e8c870', '#8a5a3a', '#3a5fb0', '#e89ab8'] },
  { key: 'eyes', name: '瞳孔', re: /EyeIris/i, mode: 'tint', presets: ['#3fa0ff', '#e0b040', '#d04040', '#9060d0', '#40b070', '#8a9aa8'] },
  { key: 'top', name: '上衣', re: /Tops/i, mode: 'tint', presets: ['#f2f0ea', '#2a2a30', '#3a5a9a', '#b03a3a', '#3a7a5a', '#6a4a9a'] },
  { key: 'bottom', name: '下身', re: /Bottoms/i, mode: 'tint', presets: ['#24242a', '#6a6a72', '#6a4a32', '#2a3a5a', '#e8e6e0', '#3a5a3a'] },
  { key: 'skin', name: '皮膚', re: /_SKIN/i, mode: 'mul', presets: ['#ffffff', '#f6e2d2', '#e8c8ae', '#c99a7a'] },
];
let look = {};   // each hero remembers their own colours
const lookKey = () => vrmState.cast?.lookKey || 'mb_look';
const readLook = () => { if (vrmState.cast?.own) { look = { ...vrmState.cast.own }; return; } try { look = JSON.parse(localStorage.getItem(lookKey()) || '{}') || {}; } catch (e) { look = {}; } };
const saveLook = () => { try { localStorage.setItem(lookKey(), JSON.stringify(look)); } catch (e) { /* private mode */ } };
const lookMats = {};
let editorOpen = false, editorT0 = 0;
function collectLookMats(vrm) {
  for (const part of LOOK_PARTS) {
    const list = [];
    vrm.scene.traverse((o) => {
      if (!o.isMesh) return;
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        if (!m || !m.isMToonMaterial || m.isOutline || !part.re.test(m.name || '') || list.some((e) => e.m === m)) continue;
        list.push({ m, orig: { map: m.map, color: m.color.clone(), shade: m.shadeColorFactor ? m.shadeColorFactor.clone() : null, shadeTex: m.shadeMultiplyTexture || null } });
      }
    });
    lookMats[part.key] = list;
  }
}
const grayCache = new Map();
function grayOf(tex) {
  if (!tex || !tex.image) return tex;
  if (grayCache.has(tex)) return grayCache.get(tex);
  const img = tex.image, w = img.width, h = img.height;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, w, h), a = d.data;
  let max = 1;
  for (let i = 0; i < a.length; i += 4) if (a[i + 3] > 10) max = Math.max(max, 0.3 * a[i] + 0.59 * a[i + 1] + 0.11 * a[i + 2]);
  const k = 255 / max;
  for (let i = 0; i < a.length; i += 4) { const l = Math.min(255, (0.3 * a[i] + 0.59 * a[i + 1] + 0.11 * a[i + 2]) * k); a[i] = a[i + 1] = a[i + 2] = l; }
  g.putImageData(d, 0, 0);
  const t = tex.clone(); t.image = c; t.needsUpdate = true;
  grayCache.set(tex, t); return t;
}
const SHADE_TINT = new THREE.Color(0.62, 0.6, 0.78);
function applyLook() {
  for (const [key, mats] of Object.entries(hero.dyed)) for (const m of mats) m.uniforms.uCol.value.set(look[key] || baseLook()[key] || '#ffffff');   // hair and cloth that are not part of the model follow by hand
  for (const part of LOOK_PARTS) {
    const col = look[part.key] || baseLook()[part.key];
    for (const e of lookMats[part.key] || []) {
      const m = e.m;
      if (col && animeLook(part.key, e, col)) { m.needsUpdate = true; continue; }
      if (!col) {
        m.map = e.orig.map; m.color.copy(e.orig.color);
        if (e.orig.shade) m.shadeColorFactor.copy(e.orig.shade);
        if ('shadeMultiplyTexture' in m) m.shadeMultiplyTexture = e.orig.shadeTex;
      } else if (part.mode === 'mul') {
        const c = new THREE.Color(col);
        m.color.copy(e.orig.color).multiply(c); if (e.orig.shade) m.shadeColorFactor.copy(e.orig.shade).multiply(c);
      } else {
        m.map = grayOf(e.orig.map); m.color.set(col);
        if ('shadeMultiplyTexture' in m && e.orig.shadeTex) m.shadeMultiplyTexture = grayOf(e.orig.shadeTex);
        if (m.shadeColorFactor) m.shadeColorFactor.set(col).multiply(SHADE_TINT);
      }
      m.needsUpdate = true;
    }
  }
}
function buildEditorRows() {
  const hasVrm = !!vrmState.vrm;
  $('edRows').innerHTML = LOOK_PARTS.map((p) => {
    const ok = hasVrm && (lookMats[p.key] || []).length > 0, cur = look[p.key] || '';
    return `<div class="edRow${ok ? '' : ' off'}" data-k="${p.key}">
      <b>${p.name}</b>
      <span class="sw orig${cur ? '' : ' sel'}" data-c="" title="原樣">↺</span>
      ${p.presets.map((c) => `<span class="sw${cur === c ? ' sel' : ''}" data-c="${c}" style="background:${c}"></span>`).join('')}
      <input type="color" value="${cur || p.presets[0]}" ${ok ? '' : 'disabled'}>
      ${ok ? '' : '<small>呢個模型冇呢個部位</small>'}
    </div>`;
  }).join('');
  $('edNote').textContent = hasVrm ? '' : (vrmState.loading ? '角色載入緊，請稍等…' : '而家係後備 Wizard 角色，載入 VRM 角色先可以改顏色。');
}
function setLookPart(k, c) { if (c) look[k] = c; else delete look[k]; saveLook(); applyLook(); buildEditorRows(); }
$('edRows').addEventListener('click', (e) => {
  const sw = e.target.closest('.sw'); const row = e.target.closest('.edRow');
  if (!sw || !row || row.classList.contains('off')) return;
  setLookPart(row.dataset.k, sw.dataset.c);
});
$('edRows').addEventListener('input', (e) => {
  if (e.target.type !== 'color') return; const row = e.target.closest('.edRow'); if (!row || row.classList.contains('off')) return;
  look[row.dataset.k] = e.target.value; saveLook(); applyLook();
});
$('edRows').addEventListener('change', (e) => { if (e.target.type === 'color') buildEditorRows(); });
$('btnLook').onclick = () => { editorOpen = true; editorT0 = performance.now(); document.body.classList.add('editing'); $('start').style.display = 'none'; $('editor').style.display = 'grid'; buildEditorRows(); };
$('btnCredits').onclick = () => { $('start').style.display = 'none'; $('credits').style.display = 'grid'; };
$('creditsDone').onclick = () => { $('credits').style.display = 'none'; $('start').style.display = 'grid'; };
$('edDone').onclick = () => { editorOpen = false; document.body.classList.remove('editing'); $('editor').style.display = 'none'; $('start').style.display = 'grid'; renderPortrait(); };
$('edReset').onclick = () => { look = {}; saveLook(); applyLook(); buildEditorRows(); };
function updateEditorCamera(now) {
  const c = charRoot.position, h = vrmState.rig ? vrmState.rig.headY : 1.5, a = Math.max(0, now - editorT0) * 0.00035 + Math.PI;   // slow turntable, starting from the front
  const ox = Math.cos(a) * 0.5, oz = -Math.sin(a) * 0.5;   // shift towards the camera's right, so the panel never covers the character
  camera.position.set(c.x + Math.sin(a) * 2.6 + ox, c.y + h * 0.62, c.z + Math.cos(a) * 2.6 + oz);
  camera.lookAt(c.x + ox, c.y + h * 0.55, c.z + oz);
}

// Many VRoid files mark face and hair as visible in first person, which hangs your own fringe in front of the camera.
function hideOwnHead(vrm) {
  const layer = vrm.firstPerson?.thirdPersonOnlyLayer; if (layer === undefined) return;
  vrm.scene.traverse((o) => { if (o.isMesh && /hair|_face|_eye/i.test((Array.isArray(o.material) ? o.material[0] : o.material).name || '')) o.layers.set(layer); });
}

/* ======================= VRM character (optional, e.g. made in VRoid Studio) ======================= */
// The character stands at the origin facing the targets. Directions are worked out from the model's own
// rest-pose bone positions, so VRM 0.x and 1.0 files both pose correctly without hard-coded angles.
const VRM_LIB = 'https://cdn.jsdelivr.net/npm/@pixiv/three-vrm@2.1.0/lib/three-vrm.module.js';
const charRoot = new THREE.Group(); charRoot.position.set(0, groundH(0, 0), 0); scene.add(charRoot);
const charModel = new THREE.Group(); charModel.rotation.y = Math.PI; charRoot.add(charModel);   // VRM faces +Z -> turn to face the targets (-Z)
const camBase = new THREE.Vector3(0, 1.7, 0);
const vrmState = { vrm: null, rig: null, view: 'third', loading: false };
let VRMmods = null;
const vrmStatusEl = $('vrmStatus');
const setVrmStatus = (msg, err = false) => { vrmStatusEl.textContent = msg; vrmStatusEl.classList.toggle('err', err); };

const _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion();
function relQ(node) { charRoot.getWorldQuaternion(_qb).invert(); return _qb.clone().multiply(node.getWorldQuaternion(_qa)); }  // orientation in character space
function relP(node) { return charRoot.worldToLocal(node.getWorldPosition(new THREE.Vector3())); }
function basisQ(f, n) {   // frame with Y = f (fingers), Z = n (palm normal)
  const y = f.clone().normalize(), x = new THREE.Vector3().crossVectors(y, n).normalize(), z = new THREE.Vector3().crossVectors(x, y);
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
}
function setBoneC(bone, qc) { bone.quaternion.copy(relQ(bone.parent).invert().multiply(qc)); bone.updateMatrixWorld(true); }

function buildRig(vrm) {
  const B = (n) => vrm.humanoid.getNormalizedBoneNode(n);
  const need = ['rightUpperArm', 'rightLowerArm', 'rightHand', 'leftUpperArm', 'leftLowerArm', 'leftHand', 'head'];
  for (const n of need) if (!B(n)) throw new Error('模型缺少骨骼：' + n);
  charRoot.updateMatrixWorld(true);
  const rig = { B, rest: {} };
  for (const n of [...need, 'hips', 'spine', 'chest', 'leftUpperLeg', 'leftLowerLeg', 'rightUpperLeg', 'rightLowerLeg', 'leftFoot', 'rightFoot', 'leftToes', 'rightToes']) if (B(n)) rig.rest[n] = relQ(B(n));
  rig.hipsY = B('hips')?.position.y; if (B('leftFoot') && B('leftLowerLeg') && B('leftUpperLeg')) { rig.legs = [relP(B('leftUpperLeg')).distanceTo(relP(B('leftLowerLeg'))), relP(B('leftLowerLeg')).distanceTo(relP(B('leftFoot')))]; const an = relP(B('leftFoot')), toe = B('leftToes') && relP(B('leftToes')); rig.ankle = an.y; rig.foot = toe ? clamp(Math.hypot(toe.x - an.x, toe.z - an.z), 0.07, 0.17) : 0.12; rig.hipW = Math.abs(relP(B('leftUpperLeg')).x); }
  const pRUA = relP(B('rightUpperArm')), pLUA = relP(B('leftUpperArm'));
  rig.up = new THREE.Vector3(0, 1, 0);
  rig.right = pRUA.clone().sub(pLUA).setY(0).normalize();
  rig.fwd = new THREE.Vector3().crossVectors(rig.up, rig.right).normalize();
  rig.armRest = relP(B('rightHand')).sub(pRUA).normalize();
  rig.lArmRest = relP(B('leftHand')).sub(pLUA).normalize();
  rig.palmRest = new THREE.Vector3(0, -1, 0);                     // T-pose: palms face down
  rig.handBasisRest = basisQ(rig.armRest, rig.palmRest); rig.lHandBasisRest = basisQ(rig.lArmRest, rig.palmRest);
  rig.headY = relP(B('head')).y;
  buildHands(rig);
  return rig;
}

function attachCastRig(rig) {
  // move the whole spell rig (orb, magic circles, palm glow, particles) onto the character's right hand
  const hand = rig.B('rightHand');
  hand.add(handPivot);
  handPivot.position.set(0, 0, 0);
  handPivot.quaternion.copy(rig.rest.rightHand.clone().invert().multiply(basisQ(rig.armRest, rig.palmRest)));
  rig.scaleBase = 1 / hand.getWorldScale(new THREE.Vector3()).x;
  PROC_PARTS.forEach((o) => { o.visible = false; });
  handRoot.visible = false;
}

const _qs = new THREE.Quaternion(), _qa3 = new THREE.Quaternion(), _down = new THREE.Vector3(0, -1, 0);
const gather = { t: 0, k: 0, go: 0 };   // a ball held between two hands (blank.js); go: thrown
let poseK = 0, poseO = 0, poseM = 0, poseS = 0;   // smoothed: casting stance, full-power brace, title-screen pose, blade hand
const _HX = (rig, side, F, n) => basisQ(F, n).multiply((side === 'right' ? rig.handBasisRest : rig.lHandBasisRest).clone().invert()).multiply(rig.rest[side + 'Hand']);   // hand turned so its fingers point along F and its palm faces n
function poseRig(rig, pitch, curl, windK, dt = 1 / 60) {
  const { B, rest, fwd, right, up } = rig, now = performance.now(), V = (r, u, f) => new THREE.Vector3().addScaledVector(right, r).addScaledVector(up, u).addScaledVector(fwd, f), aa = (ax, a) => new THREE.Quaternion().setFromAxisAngle(ax, a);
  const drawing = slash.drawing || slash.poseT > 0, sign = hound.poseT > 0, want = drawing || sign || gather.t > 0 ? 1 : clamp(Math.max(charge * 2.5, recoil, cast ? 1 : 0), 0, 1), menu = phase === 'menu' && !editorOpen ? 1 : 0;
  const ez = (r) => 1 - Math.exp(-dt * r); poseK += (want - poseK) * ez(12); poseO += ((!drawing && cine.t < 0 ? clamp(overcharge * 1.6, 0, 1) : 0) - poseO) * ez(9); poseM += (menu - poseM) * ez(7.7); poseS += ((drawing ? 1 : 0) - poseS) * ez(26);
  const k = poseK, o = poseO, m = poseM * (1 - k), cin = cine.t >= 0 ? clamp(Math.min(cine.t / 0.25, (cine.dur - cine.t) / 0.12), 0, 1) : 0;   // ultimate: hand to the sky, then thrown forward
  const sway = Math.sin(now * 0.0019), idle = 1 - k, her = vrmState.cast?.her ? 1 : 0;   // she stands closer, runs lighter and keeps one hand at her sash
  // stance: feet apart, knees bent, right shoulder leading; at rest the weight sits on one hip
  // running: the hips turn part of the way, the legs swing along the way of travel, a dodge is one long lunge
  const R = rig.legs ? move.run : 0, dash = move.dashK * R, halt = move.brake * (1 - dash), way = move.way; if (Math.abs(way) > 2.1) move.back = true; else if (Math.abs(way) < 1.75) move.back = false;
  const hy = (move.back ? way - Math.sign(way) * Math.PI : way) * 0.66 * R, D = V(Math.sin(way), 0, Math.cos(way)), Fh = V(Math.sin(hy), 0, Math.cos(hy)), over = new THREE.Vector3().crossVectors(D, up), overF = new THREE.Vector3().crossVectors(Fh, up), gv = gaitV(), v01 = clamp((gv - 1.5) / 5.5, 0, 1), LL = rig.legs ? rig.legs[0] + rig.legs[1] : 0.75, mid = Math.PI * gaitReach(LL, gv) / gaitLen(gv);   // mid: the middle of a step on the ground
  const lead = move.side > 0 ? 'right' : 'left', beat = Math.cos(move.ph) * (1 - dash) * (1 - halt), live = R * (1 - dash) * (1 - halt);   // beat: 1 as the left foot lands, -1 as the right one does
  // in the air: one knee drawn up, the other leg trailing with the toes down, straighter the faster it goes up; the body leans the way it flies
  const A = rig.legs ? fly.k : 0, rush = clamp(fly.v / FLY.rise, 0, 1), sink = clamp(-fly.v / FLY.sink, 0, 1), tip = aa(right, -fly.lean * A).multiply(aa(fwd, fly.bank * A)), hover = { left: [0.86 - 0.55 * rush + 0.05 * sway - 0.2 * sink, 1.5 - 0.7 * rush - 0.55 * sink], right: [-0.02 - 0.16 * rush + 0.16 * sink, 0.42 - 0.18 * rush + 0.2 * sink - 0.05 * sway] };
  const hang = (s, a) => up.clone().multiplyScalar(-Math.cos(a)).addScaledVector(fwd, Math.sin(a)).addScaledVector(right, s === 'left' ? -0.06 : 0.07).applyQuaternion(tip).normalize();
  // u, l: how thigh and shin hang when standing. From them, or from the stride, comes a place for the ankle; the leg is then bent to reach it
  const legs = (idle) => {
    const [a, b] = rig.legs, want = {}, yaws = {}, hipOf = {}, me = aim.yaw; for (const s of ['left', 'right']) { const h = hipOf[s] = relP(B(s + 'UpperLeg')), [u, l] = idle[s]; want[s] = h.clone().addScaledVector(u.normalize(), a).addScaledVector(l.normalize(), b); want[s].y = 0; yaws[s] = me + (s === 'left' ? 0.22 : -0.3) - 0.1 * twist0; }
    if (!move.go && A < 0.5) standFeet(want, yaws, dt); feet.w = A > 0.5 ? 1 : move.go ? feet.w + (1 - feet.w) * ez(17) : 0;
    for (const s of ['left', 'right']) { const F = feet[s], sg = s === 'left' ? -1 : 1, w = feet.w, h = hipOf[s], P = _gt, c = charRoot.position; let pitch = F.pitch, y = F.y, turn = turnBy(F.yaw - me);
      P.copy(F.p).sub(c).applyQuaternion(_qs.copy(charRoot.quaternion).invert()); P.y = 0;
      if (w > 0.001) { const g = gaitFoot(move.ph / (Math.PI * 2) + (s === 'left' ? 0 : 0.5), LL, rig.foot, gv, _gf), first = s === lead; let x = g.x, gy = g.y, gp = g.pitch;
        x += ((first ? 0.52 * LL : -0.40 * LL) - x) * halt; gy += ((first ? 0 : 0.10) - gy) * halt; gp += ((first ? -0.12 : 0.85) - gp) * halt;   // a stop: the front foot is planted straight ahead, the other one drags on its toes
        x += ((first ? 0.66 * LL : -0.80 * LL) - x) * dash; gy += ((first ? 0.10 : 0.17) - gy) * dash; gp += ((first ? 0.1 : 1.15) - gp) * dash;
        _gw.set(0, 0, 0).addScaledVector(D, x).addScaledVector(V(Math.cos(hy), 0, -Math.sin(hy)), sg * rig.hipW * (0.42 + 0.5 * halt + 0.4 * dash)); P.lerp(_gw, w); y += (gy - y) * w; pitch += (gp - pitch) * w; turn += turnBy(-hy + sg * -0.06 - turn) * w; }
      if (move.go || A > 0.5) { F.p.copy(P).applyQuaternion(charRoot.quaternion).add(c); F.yaw = me + turn; F.t = -1; }   // so that standing begins from wherever the stride left the foot
      const wx = P.x, wz = P.z; _gw.copy(P).applyQuaternion(charRoot.quaternion).add(c); P.set(wx, rig.ankle + y + (A > 0.01 ? 0 : clamp(groundH(_gw.x, _gw.z) - groundH(c.x, c.z), -0.12, 0.12)), wz);
      const u = _gu, l = _gLo; solveLeg(h, P, V(sg * 0.16 * (1 - R), 0, 1).applyQuaternion(aa(up, (turn * 0.5) * (1 - w) - hy * w)), a, b, u, l); const [ta, ka] = hover[s]; if (A > 0.002) { u.lerp(hang(s, ta), A).normalize(); l.lerp(hang(s, ta - ka), A).normalize(); }
      const tq = aa(up, turn), bend = aa(up, turn * 0.6 * (1 - w) - hy * w); for (const [n, d] of [[s + 'UpperLeg', u], [s + 'LowerLeg', l]]) setBoneC(B(n), _qa3.setFromUnitVectors(_down, d).multiply(bend).multiply(rest[n]));
      const toe = B(s + 'Toes'), ax = _gd.crossVectors(_gp.copy(fwd).applyQuaternion(tq), up).normalize(), flat = tq.clone(), roll = aa(ax, -pitch).multiply(flat); if (rest[s + 'Foot'] && B(s + 'Foot')) setBoneC(B(s + 'Foot'), roll.slerp(tip.clone().multiply(aa(right, clamp((ta - ka) * 0.55 - 0.5, -1.15, 0))), A).multiply(rest[s + 'Foot']));
      if (toe && rest[s + 'Toes']) { const down = clamp(pitch, 0, 0.7) * (y < 0.16 ? 1 : 0.35) * (1 - A); toe.quaternion.identity(); if (down > 0.01) setBoneC(toe, aa(ax, -(pitch - down)).multiply(flat).multiply(rest[s + 'Toes'])); }   // the toes stay flat while the heel comes up
    } };
  const twist0 = 0.34 * k - recoil * 0.3 - poseS * slash.px * 0.35;
  const lf = clamp(move.aF * 0.006, -0.16, 0.2) * R * (1 - halt), lr = clamp(move.aR * 0.006, -0.16, 0.16) * R * (1 - halt), push = (q) => aa(right, -lf * q).multiply(aa(fwd, lr * q));   // leaning into the start of a run and into its turns
  if (rig.hipsY) { const h = B('hips'); let y = -(0.07 - 0.02 * her + o * 0.035) * k * (vrmState.cast ? 1 : 0.5) - 0.006 * idle + sway * 0.004;
    if (R > 0.002) { let run = -LL * (0.075 + 0.02 * v01) - (0.012 + 0.024 * v01) * Math.cos(2 * (move.ph - mid)); run += (-0.17 * LL - run) * halt; run += (-0.30 * LL - run) * dash; y += (run - y) * R; }   // lowest in the middle of a step, highest between two of them
    y *= 1 - A; h.position.y = rig.hipsY + y; if (rig.hipsX === undefined) rig.hipsX = h.position.x; h.position.x = rig.hipsX; if (rest.hips) setBoneC(h, tip.clone().multiply(aa(over, -0.07 * R - 0.12 * dash)).multiply(push(0.4)).multiply(aa(fwd, 0.055 * Math.cos(move.ph - mid) * live)).multiply(aa(up, -hy - 0.15 * beat * R)).multiply(rest.hips)); }
  const fw = 1 - 0.65 * her, cw = 1 - 0.3 * her; if (rig.legs) legs({ left: [V(-0.09 * fw - 0.14 * k * cw - 0.05 * m * fw, -1, 0.05 + (0.5 + o * 0.12) * k), V(-0.05 * fw - 0.02 * m * fw, -1, -0.03 - 0.16 * k)], right: [V(0.09 * fw + 0.16 * k * cw + 0.02 * m * fw, -1, -0.03 - (0.24 + o * 0.1) * k), V(0.07 * fw, -1, -0.07 - 0.44 * k - 0.1 * her * idle)] });
  const twist = twist0;
  for (const n of ['spine', 'chest']) if (B(n) && rest[n]) setBoneC(B(n), tip.clone().multiply(aa(right, (n === 'spine' ? 0.05 : 0.1) * A * (1 - k))).multiply(aa(over, -(0.17 - 0.03 * her + 0.2 * dash - 0.31 * halt) * R * (n === 'spine' ? 0.6 : 1))).multiply(aa(up, (n === 'spine' ? 0.45 : 1) * twist - 0.1 * m - hy * (n === 'spine' ? 0.55 : 0.2) + (n === 'spine' ? 0.04 : 0.17) * beat * R * (1 - 0.7 * k))).multiply(push(n === 'spine' ? 0.5 : 0.35)).multiply(aa(right, -(0.09 + o * 0.07 + pitch * 0.2) * k + cin * 0.1 + 0.03 * m + sway * 0.008)).multiply(aa(fwd, (n === 'spine' ? 1 : -0.4) * 0.05 * (idle + m))).multiply(rest[n]));
  // head: always on the target; on the title screen it turns to whoever is watching
  if (B('head') && rest.head) { let yaw = 0; if (poseM > 0.01) { tmpV.copy(camera.position).sub(charRoot.position).applyQuaternion(_qa.copy(charRoot.quaternion).invert()); yaw = clamp(Math.atan2(-tmpV.x, -tmpV.z), -0.5, 0.5) * poseM * 0.85; }
    setBoneC(B('head'), aa(up, yaw).multiply(aa(right, pitch * 0.5 * k + (fly.look * 0.55 - 0.08) * A * idle - 0.05 * k - 0.045 * m + cin * 0.06)).multiply(aa(fwd, -0.05 * m + sway * 0.006)).multiply(rest.head)); }
  // right arm: relaxed  ->  thrust at the aim point; while drawing it follows the stroke like a brush
  const Tcast = fwd.clone().addScaledVector(right, 0.2 + poseS * slash.px * 0.9).addScaledVector(up, 0.12 + pitch * 0.9 - windK * 0.15 * (1 - cin) + recoil * 0.12 + cin * 2.6 + poseS * slash.py * 0.8).normalize();
  // running: bent arms beat against the legs. A lunge sweeps them back, a stop throws them out for balance
  const Fa = fwd.clone().addScaledVector(D, 0.55).normalize(), armR = 0.86 - 0.12 * her, pump = (side, fore) => { const b = -side * Math.cos(move.ph - 0.25), at = -0.30 + armR * 0.86 * -b * (move.back ? 0.6 : 1), th = at + (fore ? 1.55 + 0.25 * -b : 0), d = V(side * (fore ? -0.12 : 0.30), 0, 0).addScaledVector(up, -Math.cos(th)).addScaledVector(Fa, Math.sin(th)).normalize();
    d.lerp(V(side * 0.72, -0.60, 0).addScaledVector(D, fore ? 0.42 : 0.05).normalize(), halt); return d.lerp(V(side * 0.40, -0.45, 0).addScaledVector(D, -0.95).normalize(), dash).normalize(); };
  const spread = 0.62 - 0.22 * rush + 0.28 * sink + 0.05 * Math.sin(now * 0.0024), press = (side) => [V(side * spread, -0.78, -0.12).applyQuaternion(tip).normalize(), V(side * spread * 0.62, -0.72, 0.42 - 0.3 * rush).applyQuaternion(tip).normalize(), _HX(rig, side > 0 ? 'right' : 'left', V(side * 0.55, 0.16, 0.8).applyQuaternion(tip).normalize(), V(0, -1, 0.1).applyQuaternion(tip).normalize())];   // both palms push down on the air
  const Tidle = V(0.2, -0.95, 0.12).normalize().lerp(pump(1, false), R * 0.96).normalize(), T = Tidle.clone().lerp(Tcast, k).normalize(), toQ = (rst, d) => new THREE.Quaternion().setFromUnitVectors(rst, d);
  let qU = toQ(rig.armRest, T), qL = toQ(rig.armRest, T.clone().add(V(-0.05, 0.05, 0.42 * idle * (1 - R))).normalize().lerp(pump(1, true), R * idle * 0.96).normalize());
  const F = up.clone().addScaledVector(T, -up.dot(T)).normalize().addScaledVector(T, 0.28).addScaledVector(right, 0.12).normalize();
  const qBlade = _HX(rig, 'right', T.clone().addScaledVector(up, 0.12).normalize(), right.clone().negate().addScaledVector(up, -0.5).normalize());   // sword fingers point along the arm
  let qH = qL.clone().multiply(rest.rightHand).slerp(_HX(rig, 'right', F, T).slerp(qBlade, poseS), k);
  if (A * idle > 0.01) { const [u, l, h] = press(1); qU.slerp(toQ(rig.armRest, u), A * idle); qL.slerp(toQ(rig.armRest, l), A * idle); qH.slerp(h, A * idle); }
  if (m > 0.01) { const w = relP(B('rightUpperArm')).add(her ? V(0.075, -0.08 + sway * 0.006, 0.27) : V(0.13, -0.17 + sway * 0.006, 0.3)), [u, l] = reach(rig, 'right', w, V(0.55, -0.8, -0.3)); qU.slerp(u, m); qL.slerp(l, m); qH.slerp(_HX(rig, 'right', V(0.42, 0.3, 0.8).normalize(), V(-0.1, 1, 0.15).normalize()), m); }
  gather.k += ((gather.t > 0 ? 1 : 0) - gather.k) * ez(gather.t > 0 ? 15 : 8); const Hk = gather.k, holdArm = (side) => {   // a ball between the two palms, then both of them pushed forward
    const sg = side === 'right' ? 1 : -1, go = gather.go, w = relP(B('upperChest') || B('chest')).add(V(sg * (0.205 - 0.09 * go), -0.10 + 0.13 * go + (viewMode === 'first' ? 0.18 : 0) + sway * 0.004, 0.30 + 0.17 * go)), [u, l] = reach(rig, side, w, V(sg * 0.75, -0.8, -0.1));
    return [u, l, _HX(rig, side, V(-sg * 0.10, 0.80 - 0.05 * go, 0.60 - 0.35 * go).normalize(), V(-sg * (1 - 0.9 * go), 0.05, 0.10 + 1.1 * go).normalize())]; };
  if (Hk > 0.01) { const [u, l, h] = holdArm('right'); qU.slerp(u, Hk); qL.slerp(l, Hk); qH.slerp(h, Hk); }
  setBoneC(B('rightUpperArm'), qU.multiply(rest.rightUpperArm)); setBoneC(B('rightLowerArm'), qL.multiply(rest.rightLowerArm)); setBoneC(B('rightHand'), qH);
  // left arm: relaxed  ->  swept back for balance  ->  at full power it braces the casting wrist
  const lu = V(-0.2 - 0.36 * k, -0.95 + 0.25 * k, 0.08 - 0.62 * k).normalize(), ll = V(-0.14 - 0.62 * k, -0.9 + 0.55 * k, 0.4 - 0.75 * k).normalize(); if (R > 0.002) { lu.lerp(pump(-1, false), R * 0.94).normalize(); ll.lerp(pump(-1, true), R * 0.94).normalize(); } let pU = toQ(rig.lArmRest, lu), pL = toQ(rig.lArmRest, ll), pH = pL.clone().multiply(rest.leftHand);
  if (k > 0.01) pH.slerp(_HX(rig, 'left', V(-0.75, 0.1, -0.5).normalize(), V(-0.2, -0.8, 0.5).normalize()), k * 0.8);
  if (A > 0.01) { const w = A * (1 - 0.35 * k), [u, l, h] = press(-1); pU.slerp(toQ(rig.lArmRest, u), w); pL.slerp(toQ(rig.lArmRest, l), w); pH.slerp(h, w); }
  if (o > 0.01) { const wr = relP(B('rightHand')).addScaledVector(T, -0.09).addScaledVector(up, -0.055).addScaledVector(right, -0.02), [u, l] = reach(rig, 'left', wr, V(-0.5, -0.85, 0)); pU.slerp(u, o); pL.slerp(l, o); pH.slerp(_HX(rig, 'left', V(0.7, 0.35, 0.45).normalize(), V(0.25, 0.9, -0.1).normalize()), o); }
  const calm = her * idle * (1 - R) * (1 - A) * (1 - o); if (her ? calm > 0.01 : m > 0.01) {   // his left hand rests on the hip; hers waits at the sash, and on the title screen it carries the writing arm
    const q = her ? calm : m, w = her ? relP(B('leftUpperArm')).add(V(0.075, -0.255 + sway * 0.003, 0.185)).lerp(relP(B('leftUpperArm')).add(V(0.2, -0.17 + sway * 0.006, 0.2)), m) : relP(B('leftUpperArm')).add(V(-0.13, -0.42, 0.06)), [u, l] = reach(rig, 'left', w, her ? V(-0.75, -0.6, -0.15) : V(-0.8, -0.1, -0.6)); pU.slerp(u, q); pL.slerp(l, q); pH.slerp(her ? _HX(rig, 'left', V(0.9, 0.12 + 0.2 * m, 0.25).normalize(), V(0.15, -0.35 + 0.9 * m, -0.9).normalize()) : l.clone().multiply(rest.leftHand), q); }
  if (Hk > 0.01) { const [u, l, h] = holdArm('left'); pU.slerp(u, Hk); pL.slerp(l, Hk); pH.slerp(h, Hk); }
  setBoneC(B('leftUpperArm'), pU.multiply(rest.leftUpperArm)); setBoneC(B('leftLowerArm'), pL.multiply(rest.leftLowerArm)); setBoneC(B('leftHand'), pH);
  // fingers: each element is held its own way, and a real fist in front of the camera closes the hero's fist too
  const P = HAND_POSE, cp = sign ? P.hound : poseS > 0.5 ? P.wind : Hk > 0.4 ? P.cup : P[ELEM_IDS[elem]];
  poseHand(rig, 'right', m > 0.5 ? P.cup : P.relax, cp, k, drawing || sign ? 0 : clamp(curl * 2 - 1, 0, 1) * k, 0); poseHand(rig, 'left', P.relax, o > 0.5 || Hk > 0.4 ? P.cup : P.fire, k * (0.75 + 0.25 * o), o * 0.25, 2.4);
}

async function loadVRM(url, label, cast = null) {   // cast: one of our own heroes, or null for a file the player brought
  if (vrmState.loading) return;
  vrmState.loading = true; setVrmStatus(`載入緊 ${label}…`);
  try {
    if (!VRMmods) {
      const lib = await import(VRM_LIB);
      VRMmods = { GLTFLoader, ...lib };
    }
    const loader = new VRMmods.GLTFLoader();
    loader.register((parser) => new VRMmods.VRMLoaderPlugin(parser));
    const gltf = await loader.loadAsync(url, (e) => { if (!started && $('btnMouse').disabled) setLoading(`載入緊角色… ${e.total ? Math.round(e.loaded / e.total * 100) + '%' : (e.loaded / 1e6).toFixed(0) + ' MB'}`); });
    const vrm = gltf.userData.vrm;
    if (!vrm) throw new Error('呢個檔案唔係 VRM 模型');
    VRMmods.VRMUtils.removeUnnecessaryVertices(gltf.scene);
    mergeHair(vrm);
    VRMmods.VRMUtils.removeUnnecessaryJoints(gltf.scene);
    VRMmods.VRMUtils.rotateVRM0(vrm);
    if (vrmState.vrm) { undressHero(); charModel.remove(vrmState.vrm.scene); VRMmods.VRMUtils.deepDispose(vrmState.vrm.scene); }
    vrm.scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
    charModel.add(vrm.scene);
    vrm.firstPerson?.setup(); hideOwnHead(vrm);
    vrmState.vrm = vrm; vrmState.cast = cast; readLook();
    vrmState.rig = buildRig(vrm);
    animeStyle(vrm, cast);
    collectLookMats(vrm); applyLook();
    if (editorOpen) buildEditorRows();
    attachCastRig(vrmState.rig);
    hero.irises = (lookMats.eyes || []).map((e) => e.m); dressHero(cast);
    setView('third'); renderPortrait();
    $('viewHint').style.display = 'block';
    setVrmStatus(cast ? `而家用緊${label}。揀檔案或者拖入你自己嘅 .vrm 就會取代佢。` : `已載入角色：${label}（遊戲中按 V 切換第一／第三人稱）`);
  } catch (e) {
    console.error(e);
    setVrmStatus('載入 VRM 失敗：' + (e.message || e), true);
  }
  vrmState.loading = false; markHero(); if (!cast) heroReady();   // our own heroes: pickHero says when the one that was asked for is here
}
$('vrmFile').addEventListener('change', (e) => { const f = e.target.files[0]; if (f) loadVRM(URL.createObjectURL(f), f.name); });
addEventListener('dragover', (e) => e.preventDefault());
addEventListener('drop', (e) => {
  e.preventDefault();
  const f = [...e.dataTransfer.files].find((x) => x.name.toLowerCase().endsWith('.vrm'));
  if (f) loadVRM(URL.createObjectURL(f), f.name);
});
{ // one of our two heroes, or ?vrm=<url>
  const qp = new URLSearchParams(location.search).get('vrm');
  if (qp) loadVRM(qp, qp.split('/').pop());
  else if (location.protocol.startsWith('http')) {
    const ours = () => pickHero(castId);   // one of our two heroes (CC0 bodies); the Wizard stays as a fallback
    setTimeout(ours, 0);   // once every file has been read: the heroes are listed further on
  } else heroReady();
}

