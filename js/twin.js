/* ======================= 🪞 The double: the hero once more, left to right, and all of ink ======================= */
// It is not a second character that somebody animated. The double borrows the hero's own body language: for a moment in every frame the state
// the pose is made from (stride, feet, aim, charge ...) is swapped for the double's, the same poseRig() is asked for a pose, and everything is
// put back. So it runs, stops, flies and casts exactly as the hero does. It lives in a world turned round: everything here is worked out with x
// the other way, and only the drawing turns it back. That is why it casts with the other hand and wears its cloak over the other shoulder.
// To draw it costs little: body, hair and everything worn stiffly are welded into one mesh with one paint; only what really hangs stays cloth.
const twin = { on: false, of: null, rig: null, body: null, cloths: [], tails: [], legs: [], names: [], bones: [], spot: new THREE.Vector3(), yaw: 0, y: 0, pitch: 0, curl: 0, wind: 0, asked: false, h: 0, ghosts: [], gi: 0, seenAt: 0 };
// what the hero's pose is made from, and the double's own set of it
const selfBags = () => [[move, {}], [fly, {}], [feet, {}], [slash, {}], [hound, {}], [cine, {}], [aim, {}], [gather, {}]], selfNums = () => ({ charge: 0, overcharge: 0, recoil: 0, cast: null, elem: 0, poseK: 0, poseO: 0, poseM: 0, poseS: 0 });
const LENT = selfBags(), lentNums = selfNums(), [tMove, tFly, tFeet, tSlash, tHound, tCine, tAim, tGather] = LENT.map((p) => p[1]);
function freshSelf(bags, nums) {
  const [tMove, tFly, tFeet, tSlash, tHound, tCine, tAim, tGather] = bags.map((p) => p[1]); Object.assign(tMove, { x: 0, z: 0, vx: 0, vz: 0, px: 0, pz: 0, ax: 0, az: 0, aR: 0, aF: 0, go: false, dashT: 0, dashDir: 0, dashX: 0, dashZ: 0, dashK: 0, run: 0, ph: 0, brake: 0, way: 1.5, side: 1, back: false, tilt: 0, lx: 0, lz: 0, lag: 0 });
  Object.assign(tFly, { h: 0, v: 0, k: 0, look: 0, lean: 0, bank: 0, lag: 0 }); Object.assign(tFeet, { w: 1, first: true, yaw: 0, left: newFoot(), right: newFoot() }); Object.assign(tSlash, { drawing: false, poseT: 0, px: 0, py: 0 }); Object.assign(tHound, { poseT: 0 }); Object.assign(tCine, { t: -1, dur: 1 }); Object.assign(tAim, { yaw: 0, pitch: 0 }); Object.assign(tGather, { t: 0, k: 0, go: 0 });
  Object.assign(nums, { charge: 0, overcharge: 0, recoil: 0, cast: null, poseK: 0, poseO: 0, poseM: 0, poseS: 0 });
}
function freshTwin() { freshSelf(LENT, lentNums); Object.assign(twin, { h: 0, asked: false, pitch: 0, curl: 0, wind: 0 }); }
const _tp = new THREE.Vector3(), _te = new THREE.Euler();   // the angles are kept, not a quaternion: turned past a right angle, one of those comes back as other angles, and only the one about y is written anew each frame
// for as long as fn runs, the hero's state is somebody else's: the double's (turned: left to right), or that of the friend who fights beside you (mate.js)
function lend(bags, n, theirLegs, turned, fn) {
  const kept = bags.map(([o, t]) => { const k = {}; for (const n in t) { k[n] = o[n]; o[n] = t[n]; } return k; }), was = { charge, overcharge, recoil, cast, elem, poseK, poseO, poseM, poseS }, legs = hero.legs;
  ({ charge, overcharge, recoil, cast, elem, poseK, poseO, poseM, poseS } = n); hero.legs = theirLegs; _tp.copy(charRoot.position); _te.copy(charRoot.rotation); mirrored = turned;
  try { return fn(); } finally {
    mirrored = false; hero.legs = legs; Object.assign(n, { charge, overcharge, recoil, cast, elem, poseK, poseO, poseM, poseS }); ({ charge, overcharge, recoil, cast, elem, poseK, poseO, poseM, poseS } = was); bags.forEach(([o, t], i) => { for (const k in t) { t[k] = o[k]; o[k] = kept[i][k]; } });
    charRoot.position.copy(_tp); charRoot.rotation.copy(_te); charRoot.updateWorldMatrix(false, false);
  }
}
const asTwin = (fn) => lend(LENT, lentNums, twin.legs, true, fn);

/* ---- the paint: wet ink. White streaks where the brush ran dry, a cold rim from the paper sky; turned round (uFlip) it is bare paper with ink for its edges ---- */
const twinU = { uTime: { value: 0 }, uFlip: { value: 0 }, uGone: { value: 0 }, uFlash: { value: 0 }, uHot: { value: new THREE.Color(1, 0.1, 0.05) }, uHotK: { value: 0.2 }, uEyes: { value: 1 }, uSkin: { value: 0 }, tN: { value: noiseTex }, tB: { value: brushTex }, uBlur: { value: new THREE.Vector3() } };
const TWIN_VS = `#include <common>
  #include <skinning_pars_vertex>
  attribute vec2 aK; uniform vec3 uBlur; varying vec3 vN, vW, vL; varying vec2 vK, vQ;
  void main(){ vQ = uv; vK = aK; vL = position;
    #include <beginnormal_vertex>
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <begin_vertex>
    #include <skinning_vertex>
    vec4 w = modelMatrix * vec4(transformed, 1.0); vN = normalize(mat3(modelMatrix) * objectNormal); w.xyz += uBlur * max(0.0, dot(vN, normalize(uBlur + 1e-5))) ; vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const TWIN_FS = `uniform sampler2D tN, tB, tMap; uniform float uTime, uFlip, uGone, uFlash, uHotK, uEyes, uMapK, uTone; uniform vec3 uHot; varying vec3 vN, vW, vL; varying vec2 vK, vQ;
  void main(){ vec3 V = normalize(cameraPosition - vW), n = normalize(vN); if (dot(n, V) < 0.0) n = -n; float tone = vK.x + uTone, mark = 0.0;
    if (uMapK > 0.5) { vec4 m = texture2D(tMap, vQ); if (m.a < 0.5) discard; float l = dot(m.rgb, vec3(0.30, 0.59, 0.11)); tone = mix(tone, l, 0.8); mark = smoothstep(0.35, 0.75, m.r - m.g); }
    vec2 q = vL.xy * 0.9 + vL.zx * vec2(0.7, 0.3); float n1 = texture2D(tN, q * 0.55).r, n2 = texture2D(tN, q * 2.3 + 0.3).g, dry = texture2D(tN, vec2(vL.x * 2.6 + vL.z * 2.1, vL.y * 0.42 + 0.2)).g; vec3 t = texture2D(tB, vW.xy * 0.55 + vW.z * 0.4).rgb - 0.5; n = normalize(n + vec3(t.r, t.g, 0.0) * 0.35);
    float g = n1 * 0.7 + n2 * 0.3; if (g < uGone * 1.1 - 0.05) discard; float edge = smoothstep(uGone * 1.1 + 0.05, uGone * 1.1 - 0.05, g) * step(0.001, uGone);
    if (vK.y > 0.5) { float e = length(vQ - 0.5), D = length(cameraPosition - vW), far = smoothstep(3.0, 13.0, D), w = fwidth(e) + 0.02; vec3 c = mix(vec3(0.045, 0.004, 0.006), vec3(0.95, 0.055, 0.030), smoothstep(0.40, 0.12, e) * 0.35 + smoothstep(w, 0.0, abs(e - 0.27) - 0.045) * 0.85); c = mix(c, vec3(2.1, 0.75, 0.42), smoothstep(0.085 + w, 0.085 - w, e)); c = mix(c, vec3(2.9, 0.26, 0.11), far) * uEyes; gl_FragColor = vec4(c, 1.0); return; }   // near: a burning ring round a point of light. Far off: two red sparks
    float nv = dot(n, V), up = smoothstep(-0.15, 0.85, n.y + (dry - 0.5) * 0.7), rim = smoothstep(0.58, 0.84, 1.0 - nv + (dry - 0.5) * 0.34), wet = pow(max(dot(reflect(-V, n), normalize(vec3(0.25, 0.75, 0.6))), 0.0), 14.0), streak = smoothstep(0.545, 0.66, dry + (tone - 0.3) * 0.11);
    vec3 ink = mix(vec3(0.0055, 0.0055, 0.011), vec3(0.040, 0.044, 0.066), up * (0.35 + tone)); ink += vec3(0.150, 0.158, 0.190) * streak * (0.25 + 0.75 * up) * (0.25 + tone); ink += vec3(0.42, 0.45, 0.54) * rim * 0.62 + vec3(0.70, 0.72, 0.80) * smoothstep(0.35, 0.6, wet) * 0.40;
    vec3 pap = vec3(0.735, 0.720, 0.700) * mix(vec3(0.62, 0.65, 0.76), vec3(1.0), smoothstep(-0.1, 0.5, n.y + t.b * 0.5)); pap = mix(pap, vec3(0.030, 0.028, 0.045), max(smoothstep(0.55, 0.74, 1.0 - nv + (dry - 0.5) * 0.25), smoothstep(0.60, 0.66, dry - tone * 0.03) * 0.75));
    vec3 c = mix(ink, pap, uFlip); c = mix(c, vec3(0.62, 0.050, 0.030), mark * 0.85);
    float vein = smoothstep(0.035, 0.0, abs(fract(n1 * 5.0 + vL.y * 0.9 - uTime * 0.16) - 0.5) - 0.012) * smoothstep(0.35, 0.6, n2); c += uHot * vein * uHotK; c += uHot * edge * 2.2; c = mix(c, vec3(1.7, 1.5, 1.35), uFlash); gl_FragColor = vec4(c, 1.0); }`;
const twinMat = (o = {}) => new THREE.ShaderMaterial({ side: o.side ?? THREE.DoubleSide, uniforms: { ...twinU, tMap: { value: o.map || null }, uMapK: { value: o.map ? 1 : 0 }, uTone: { value: o.tone || 0 } }, vertexShader: TWIN_VS, fragmentShader: TWIN_FS });

/* ---- made from whoever the hero is just now ---- */
function dropTwin() {
  if (twin.body) { twin.body.removeFromParent(); twin.body.geometry.dispose(); twin.body.skeleton.dispose(); twin.body.material.dispose(); }
  for (const c of [...twin.cloths, ...twin.tails]) { c.geo.dispose(); c.meshes.forEach((m) => { m.removeFromParent(); m.material.dispose(); }); }
  for (const g of twin.ghosts) { g.m.removeFromParent(); g.sk.dispose(); g.m.material.dispose(); } Object.assign(twin, { of: null, rig: null, body: null, cloths: [], tails: [], legs: [], names: [], bones: [], ghosts: [], map: null });
}
const TWIN_SKIP = /Outline|Eyeline|Eyelash|Brow|EyeHighlight|EyeWhite|EyeExtra|Mouth/i;
function buildTwin() {
  const v = vrmState.vrm; if (v && twin.of === v) return true; dropTwin(); if (!v || !vrmState.rig) return false;
  const rot = charRoot.rotation.clone(), tilt = charModel.rotation.z; charRoot.quaternion.identity(); charModel.rotation.z = 0; charRoot.updateMatrixWorld(true);
  // the hero's joints, once more: only the joints of a person, in their resting places
  const top = v.humanoid.normalizedHumanBonesRoot, named = new Map(), twins = new Map(), at = new Map(), base = new THREE.Group(), rootQ = top.getWorldQuaternion(new THREE.Quaternion()); base.quaternion.copy(rootQ); twin.base = base; twin.turn = rootQ;
  for (const n of Object.keys(v.humanoid.normalizedHumanBones)) { const o = v.humanoid.getNormalizedBoneNode(n); if (o) named.set(o, n); }
  const walk = (o, up, off) => { let t = up, p = off; if (named.has(o)) { t = new THREE.Bone(); t.name = named.get(o); t.position.copy(o.position); if (t.name === 'hips' && vrmState.rig.hipsY !== undefined) { t.position.y = vrmState.rig.hipsY; if (vrmState.rig.hipsX !== undefined) t.position.x = vrmState.rig.hipsX; } p = off.clone().add(t.position); up.add(t); twins.set(t.name, t); at.set(t.name, p); } for (const c of o.children) if (!c.isMesh) walk(c, t, p); };
  for (const c of top.children) walk(c, base, new THREE.Vector3());
  const names = twin.names = [...twins.keys()], id = Object.fromEntries(names.map((n, i) => [n, i])), raw = new Map(names.map((n) => [v.humanoid.getRawBoneNode(n), n]));
  const P = [], N = [], U = [], K = [], SI = [], SW = [], ix = [], a = new THREE.Vector3(), b = new THREE.Vector3(), nm = new THREE.Matrix3(), m4 = new THREE.Matrix4();
  // the skin: every bone of the model is led back to the nearest joint of a person above it
  v.scene.traverse((o) => {
    if (!o.isSkinnedMesh) return; const m0 = [].concat(o.material)[0], nme = m0.name || ''; if (!m0.visible || !o.visible && !o.layers.mask || TWIN_SKIP.test(nme.replace(' (Outline)', ''))) return; const g = o.geometry, role = roleOf(nme), eye = /EyeIris/i.test(nme), n = g.attributes.position.count, from = P.length / 3, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, uv = g.attributes.uv;
    const to = o.skeleton.bones.map((q) => { while (q && !raw.has(q)) q = q.parent; return q ? id[raw.get(q)] : id.hips; }), tone = role === 'hair' ? 0.10 : role === 'skin' || role === 'face' ? 0.42 : 0.2; nm.getNormalMatrix(o.bindMatrix);
    for (let i = 0; i < n; i++) { a.fromBufferAttribute(g.attributes.position, i).applyMatrix4(o.bindMatrix); b.fromBufferAttribute(g.attributes.normal, i).applyMatrix3(nm).normalize(); P.push(a.x, a.y, a.z); N.push(b.x, b.y, b.z); let u = uv.getX(i), w = uv.getY(i); if (eye) { u = 0.5 + (u * 1024 - (u < 0.5 ? 250 : 774)) / 340; w = 0.5 + (w * 512 - 256) / 340; } U.push(u, w); K.push(tone, eye ? 1 : 0); for (let c = 0; c < 4; c++) { SI.push(to[si.getComponent(i, c)] ?? 0); SW.push(sw.getComponent(i, c)); } }
    const I = g.index; for (let i = 0; i < I.count; i++) ix.push(from + I.getX(i)); });
  // everything pinned to a joint: collar, sash, scroll, cords ...
  const stiff = (o, tone) => { let j = o; while (j && !named.has(j)) j = j.parent; if (!j) return; const n = named.get(j), g = o.geometry, from = P.length / 3, off = at.get(n); m4.copy(j.matrixWorld).invert().multiply(o.matrixWorld); nm.getNormalMatrix(m4); const uv = g.attributes.uv, S = Array.isArray(o.material) ? o.material[0] : o.material; let k = tone; const c = S.uniforms?.uCol?.value || S.color; if (c) k = clamp(0.299 * c.r + 0.587 * c.g + 0.114 * c.b, 0, 1) * 0.7;
    for (let i = 0; i < g.attributes.position.count; i++) { a.fromBufferAttribute(g.attributes.position, i).applyMatrix4(m4).add(off); b.fromBufferAttribute(g.attributes.normal, i).applyMatrix3(nm).normalize(); P.push(a.x, a.y, a.z); N.push(b.x, b.y, b.z); U.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0); K.push(k, 0); SI.push(id[n], 0, 0, 0); SW.push(1, 0, 0, 0); }
    if (g.index) for (let i = 0; i < g.index.count; i++) ix.push(from + g.index.getX(i)); else for (let i = 0; i < g.attributes.position.count; i++) ix.push(from + i); };
  for (const p of hero.parts) if (p !== hero.halo && !hero.crystals.some((c) => c.m === p)) p.traverse((o) => { if (o.isMesh && o.geometry.attributes.normal) stiff(o, 0.4); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 2)); g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4)); g.setIndex(ix);
  const bones = twin.bones = names.map((n) => twins.get(n)), sk = new THREE.Skeleton(bones, names.map((n) => new THREE.Matrix4().makeTranslation(-at.get(n).x, -at.get(n).y, -at.get(n).z)));
  const seen = (m) => { m.scale.x = -1; m.frustumCulled = false; m.visible = false; scene.add(m); return m; };
  const body = twin.body = seen(new THREE.SkinnedMesh(g, twinMat())); body.bindMode = THREE.DetachedBindMode || 'detached'; body.bind(sk, new THREE.Matrix4());
  // what hangs: the hero's own cloth, copied with the shape it was cut in
  const own = (o) => { let j = o; while (j && !named.has(j)) j = j.parent; return j ? twins.get(named.get(j)) : bones[0]; }, limb = (L) => ({ ...L, na: own(L.na), nb: own(L.nb), a: new THREE.Vector3(), b: new THREE.Vector3() }), dupGeo = (o) => { const q = new THREE.BufferGeometry(); q.setIndex(o.index); q.setAttribute('uv', o.attributes.uv); return q; }, mapOf = (m) => m.uniforms?.uMap?.value || m.map || null;
  twin.legs = hero.legs.map(limb); base.updateMatrixWorld(true);
  twin.cloths = hero.cloths.map((c) => { const q = dupGeo(c.geo), p = c.p.slice(), t = Object.assign(Object.create(Cloth.prototype), c, { bone: own(c.bone), p, q: c.q.slice(), geo: q, acc: 0, cx: undefined, cz: undefined, arm: c.arm && c.arm.map(limb) }); q.setAttribute('position', new THREE.BufferAttribute(p, 3).setUsage(THREE.DynamicDrawUsage)); q.computeVertexNormals(); t.meshes = [seen(new THREE.Mesh(q, twinMat({ map: mapOf(c.meshes[0].material), tone: 0.1 })))]; t.meshes[0].userData.sorts = 1; return t; });
  twin.tails = hero.tails.map((c) => { const q = dupGeo(c.geo), t = Object.assign(Object.create(BrushTail.prototype), c, { bone: own(c.bone), p: c.p.map((w) => w.clone()), q: c.q.map((w) => w.clone()), geo: q, tip: new THREE.Vector3(), acc: 0 }); for (const n of ['position', 'normal']) q.setAttribute(n, new THREE.BufferAttribute(c.geo.attributes[n].array.slice(), 3).setUsage(THREE.DynamicDrawUsage)); t.meshes = [seen(new THREE.Mesh(q, twinMat({ tone: 0.05 })))]; return t; });
  charRoot.rotation.copy(rot); charModel.rotation.z = tilt; charRoot.updateMatrixWorld(true);
  // the same questions buildRig asked of the hero, asked of these joints. Built standing at the hero's place, facing straight ahead
  freshTwin(); twin.of = v; asTwin(() => { charRoot.position.set(0, 0, 0); charRoot.quaternion.identity(); charRoot.updateWorldMatrix(false, false); base.position.set(0, 0, 0); base.updateMatrixWorld(true); twin.rig = buildRig({ humanoid: { getNormalizedBoneNode: (n) => twins.get(n) || null } }); });
  for (let i = 0; i < 5; i++) { const s = new THREE.Skeleton(bones.slice(), sk.boneInverses), m = seen(new THREE.SkinnedMesh(g, twinGhostMat())); s.computeBoneTexture(); s.update = () => {}; m.bindMode = body.bindMode; m.bind(s, new THREE.Matrix4()); m.renderOrder = 4; twin.ghosts.push({ m, sk: s, k: 0 }); }
  return true;
}
// what a fast step leaves behind: its own outline, in thin ink
const twinGhostMat = () => new THREE.ShaderMaterial({ ...PREMUL, side: THREE.FrontSide, uniforms: { ...twinU, uA: { value: 0 } }, vertexShader: TWIN_VS, fragmentShader: `uniform sampler2D tN; uniform float uA, uFlip; varying vec3 vN, vW, vL; varying vec2 vK, vQ; void main(){ float nv = abs(dot(normalize(vN), normalize(cameraPosition - vW))), d = texture2D(tN, vec2(vL.x * 2.6 + vL.z * 2.1, vL.y * 0.42)).g; float a = uA * smoothstep(0.75, 0.15, nv) * smoothstep(0.35, 0.6, d + uA * 0.3); gl_FragColor = vec4(mix(vec3(0.010, 0.010, 0.018), vec3(0.75, 0.74, 0.72), uFlip) * a, a); }` });
function twinGhost() { const G = twin.ghosts[twin.gi++ % Math.max(1, twin.ghosts.length)]; if (!G || !twin.body) return; const s = twin.body.skeleton; s.update(); G.sk.boneMatrices.set(s.boneMatrices); G.sk.boneTexture.needsUpdate = true; G.k = 1; G.m.visible = true; }

function showTwin(on) { twin.on = on; for (const m of [twin.body, ...twin.cloths.flatMap((c) => c.meshes), ...twin.tails.flatMap((c) => c.meshes)]) if (m) m.visible = on; if (!on) for (const G of twin.ghosts) { G.k = 0; G.m.visible = false; } }
const twinBone = (n) => twin.bones[twin.names.indexOf(n)];
// where a joint of the double is in the world everybody sees
function twinAt(n, out) { const b = twinBone(n); if (!b) return out.copy(twin.spot).setY(twin.spot.y + 1.2); out.setFromMatrixPosition(b.matrixWorld); out.x = -out.x; return out; }
// put it down somewhere, without a stride in between. yaw: the way it faces, as the hero's aim.yaw
function placeTwin(x, z, yaw) { tMove.x = -x; tMove.z = z; tMove.vx = tMove.vz = tMove.px = tMove.pz = 0; tFeet.first = true; tAim.yaw = -yaw; twin.yaw = yaw; twin.spot.set(x, groundH(x, z) + twin.y, z); for (const c of twin.cloths) c.cx = c.cz = undefined; }
// one step of its life. vx, vz: how fast it wants to go; it speeds up and stops as the hero does
function stepTwin(dt, raw, vx, vz, yaw) {
  if (!twin.on || !twin.rig) return; const M = tMove, before = Math.hypot(M.vx, M.vz), want = Math.hypot(vx, vz), air = tFly.h > 0.25; vx = -vx; twin.asked = want > 0.2;
  if (M.dashT > 0) { M.dashT -= dt; const k = clamp(M.dashT / DASH_TIME, 0, 1), v = 7 + 17 * k; M.vx = M.dashX * v; M.vz = M.dashZ * v; }
  else if (twin.asked) { const k = 1 - Math.exp(-dt * (air ? 5 : 11)); M.vx += (vx - M.vx) * k; M.vz += (vz - M.vz) * k; }
  else { const k = before > 0 ? Math.max(0, before - BRAKE * (air ? 0.3 : 1) * dt) / before : 0; M.vx *= k; M.vz *= k; }
  M.x += M.vx * dt; M.z += M.vz * dt; const F = place.now.field, dx = -M.x - F.x, dz = M.z - F.z, d = Math.hypot(dx, dz); if (d > F.r) { M.x = -(F.x + dx / d * F.r); M.z = F.z + dz / d * F.r; }
  tAim.yaw = -yaw; twin.yaw = yaw; tAim.pitch = twin.pitch; twin.spot.set(-M.x, groundH(-M.x, M.z) + tFly.h + twin.y, M.z); lentNums.recoil *= Math.exp(-dt * 7); tSlash.poseT = Math.max(0, tSlash.poseT - dt); tHound.poseT = Math.max(0, tHound.poseT - dt);
  asTwin(() => {
    charRoot.position.set(M.x, twin.spot.y, M.z); charRoot.rotation.set(0, tAim.yaw, 0); charRoot.updateWorldMatrix(false, false); const B = twin.base; B.position.copy(charRoot.position); B.quaternion.copy(charRoot.quaternion).multiply(twin.turn); B.updateMatrixWorld(true);
    if (dt > 0) { takeStride(dt, before, twin.asked, air); poseRig(twin.rig, twin.pitch, twin.curl, twin.wind, dt); }
    if (dt > 0) { const t = simT, wind = (o, x, y, z, vv, tt) => capeWind(o.set(0, 0, 0), x, y, z, vv, tt); for (const L of hero.legs) { L.na.getWorldPosition(L.a); L.nb.getWorldPosition(L.b); L.len2 = Math.max(1e-4, L.a.distanceToSquared(L.b)); } _wR.set(1, 0, 0).applyQuaternion(charRoot.quaternion); _wB.set(0, 0, 1).applyQuaternion(charRoot.quaternion);
      for (const c of twin.tails) c.update(dt, t, wind); for (const c of twin.cloths) { if (c.arm) for (const L of c.arm) { L.na.getWorldPosition(L.a); L.nb.getWorldPosition(L.b); L.len2 = Math.max(1e-4, L.a.distanceToSquared(L.b)); } c.update(dt, t, c.calm ? (o, x, y, z, vv, tt) => { wind(o, x, y, z, vv, tt); o.x *= c.calm; o.z *= c.calm; o.y = -7 + (o.y + 7) * c.calm; } : wind); } }
  });
  twinU.uTime.value += dt; twinU.uFlash.value *= Math.exp(-dt * 9); for (const G of twin.ghosts) if (G.k > 0) { G.k -= dt * 2.4; G.m.material.uniforms.uA.value = Math.max(0, G.k); if (G.k <= 0) G.m.visible = false; }
}
