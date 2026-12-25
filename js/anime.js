/* ======================= 🎨 Drawn, not rendered: the hero's anime look ======================= */
// A stock VRoid body reads as a 3D doll. Four things turn it into a drawing:
//  1. the light belongs to the character (its own light vector, one hard edge between two flat colours)
//  2. face and hair are lit as one clean ball, so no lumps show up around the nose and cheeks
//  3. eyes, face and clothes are repainted in flat tones; the fringe throws a real, sharp shadow on the forehead
//  4. coloured outlines (also on the hair) and a crisp ring of light on the hair
const ANI = { sun: { value: new THREE.Vector3(0.4, 0.6, -0.7) }, head: { value: new THREE.Vector3() }, key: { value: new THREE.Color(1, 1, 1) }, rim: { value: new THREE.Color(0.5, 0.6, 1) }, fringe: { value: null }, spec: { value: new THREE.Color(1, 1, 1) }, glow: { value: new THREE.Color(0, 0, 0) }, glyph: { value: new THREE.Color(0, 0, 0) }, dip: { value: 0 }, dipC: { value: new THREE.Color(0) }, dipLow: { value: 9 }, time: { value: 0 }, gone: { value: 0 } };
const INK = { hair: 0x2c2450, skin: 0x7a2f2e, cloth: 0x15122e };
const HERO_GLOVE = 0x1a1723;
const mk2d = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
const hexOf = (c) => '#' + c.getHexString();
const hslShift = (c, h, s, l) => { const o = {}; c.getHSL(o); return new THREE.Color().setHSL((o.h + h + 1) % 1, clamp(o.s * s, 0, 1), clamp(o.l * l, 0, 1)); };
function texLike(src, canvas) { const t = src.clone(); t.source = new THREE.Source(canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; return t; }

/* ---- 1. flat repainting ---- */
const paintCache = new Map();   // colours already painted for the model on stage
// run `fn(r,g,b,lum) -> writes out[0..2]` over every pixel
function repaint(tex, size, fn, after) {
  const img = tex.image, k = Math.min(1, size / Math.max(img.width, img.height)), w = Math.round(img.width * k), h = Math.round(img.height * k), [c, g] = mk2d(w, h); g.drawImage(img, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h), a = d.data, o = [0, 0, 0]; for (let i = 0; i < a.length; i += 4) { const l = (0.3 * a[i] + 0.59 * a[i + 1] + 0.11 * a[i + 2]) / 255; o[0] = a[i]; o[1] = a[i + 1]; o[2] = a[i + 2]; fn(o, l); a[i] = o[0]; a[i + 1] = o[1]; a[i + 2] = o[2]; }
  g.putImageData(d, 0, 0); if (after) after(g, w, h); return texLike(tex, c);
}
const rgbOf = (hex) => { const n = typeof hex === 'number' ? hex : parseInt(hex.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const sstep = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const SKIN = rgbOf('#ffeadc');
const flatSkin = (o, l) => { const k = sstep(0.66, 0.8, l); if (l > 0.35) for (let i = 0; i < 3; i++) o[i] += (SKIN[i] - o[i]) * k; };
function paintFace(tex, her) {
  if (her) return repaint(tex, 1024, flatSkin, (g) => {   // softer: a small smile, a tinted lip, cinnabar at the corner of the eye and one drop of it on the brow
    g.fillStyle = `rgb(${SKIN})`; g.fillRect(480, 636, 72, 90); g.fillRect(430, 750, 164, 60); g.lineCap = 'round';
    g.fillStyle = '#e39c8c'; g.beginPath(); g.moveTo(511, 672); g.quadraticCurveTo(519, 680, 512, 687); g.quadraticCurveTo(507, 682, 511, 672); g.fill(); g.fillStyle = '#fff'; g.globalAlpha = 0.75; g.beginPath(); g.ellipse(505, 660, 2.6, 5, 0.2, 0, 7); g.fill(); g.globalAlpha = 1;
    g.fillStyle = 'rgba(226,92,92,0.5)'; g.beginPath(); g.moveTo(484, 779); g.quadraticCurveTo(512, 804, 540, 779); g.quadraticCurveTo(512, 786, 484, 779); g.fill();
    g.strokeStyle = '#97383a'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(471, 771); g.quadraticCurveTo(490, 780, 512, 779); g.quadraticCurveTo(534, 780, 553, 771); g.stroke(); g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.ellipse(518, 789, 7, 2.2, 0, 0, 7); g.fill();
    for (const s of [-1, 1]) { const x = 512 + s * 172, y = 652; g.save(); g.translate(x, y); g.scale(1, 0.52); const gr = g.createRadialGradient(0, 0, 2, 0, 0, 62); gr.addColorStop(0, 'rgba(255,118,120,0.42)'); gr.addColorStop(1, 'rgba(255,118,120,0)'); g.fillStyle = gr; g.fillRect(-64, -64, 128, 128); g.restore();
      g.fillStyle = 'rgba(207,60,34,0.85)'; g.beginPath(); g.moveTo(512 + s * 206, 548); g.quadraticCurveTo(512 + s * 236, 560, 512 + s * 254, 534); g.quadraticCurveTo(512 + s * 240, 578, 512 + s * 200, 592); g.quadraticCurveTo(512 + s * 218, 572, 512 + s * 206, 548); g.fill(); }
    g.fillStyle = '#cf3c22'; g.beginPath(); g.moveTo(512, 436); g.quadraticCurveTo(524, 458, 512, 470); g.quadraticCurveTo(500, 458, 512, 436); g.fill(); });
  return repaint(tex, 1024, flatSkin, (g) => {
    const skin = `rgb(${SKIN})`; g.fillStyle = skin; g.fillRect(492, 596, 92, 108); g.fillRect(405, 748, 216, 66);
    g.fillStyle = '#dd8f7e'; g.beginPath(); g.moveTo(509, 662); g.quadraticCurveTo(520, 672, 512, 681); g.quadraticCurveTo(505, 676, 509, 662); g.fill();   // nose: one small wedge of shadow
    g.fillStyle = '#ffffff'; g.globalAlpha = 0.8; g.beginPath(); g.ellipse(503, 648, 3, 6, 0.2, 0, 7); g.fill(); g.globalAlpha = 1;
    g.strokeStyle = '#8c3a3a'; g.lineCap = 'round'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(462, 775); g.quadraticCurveTo(512, 779, 562, 775); g.stroke(); g.lineWidth = 5; g.beginPath(); g.moveTo(459, 774); g.lineTo(466, 776); g.moveTo(565, 774); g.lineTo(558, 776); g.stroke();
    g.strokeStyle = 'rgba(214,132,118,0.75)'; g.lineWidth = 3; g.beginPath(); g.moveTo(494, 799); g.quadraticCurveTo(512, 803, 530, 799); g.stroke();
    for (const s of [-1, 1]) { const x = 512 + s * 176, y = 628, gr = g.createRadialGradient(x, y, 2, x, y, 58); gr.addColorStop(0, 'rgba(255,128,118,0.34)'); gr.addColorStop(1, 'rgba(255,128,118,0)'); g.save(); g.translate(0, y * 0.5); g.scale(1, 0.5); g.fillStyle = gr; g.fillRect(x - 60, y - 60, 120, 120); g.restore();
      g.strokeStyle = 'rgba(226,104,96,0.55)'; g.lineWidth = 3; for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(x + i * 15 + 5, y - 8); g.lineTo(x + i * 15 - 5, y + 9); g.stroke(); } } });
}
// both irises on one sheet: dark top, burning lower half, thin rays, a hard crescent of light
function paintIris(tex, col) {
  const [c, g] = mk2d(1024, 512), base = new THREE.Color(col), deep = hslShift(base, 0.05, 1.1, 0.26), dark = hslShift(base, 0.06, 0.9, 0.13), mid = hslShift(base, 0, 1.15, 0.72), light = hslShift(base, -0.05, 1.2, 1.22), pale = base.clone().lerp(new THREE.Color(1, 1, 1), 0.72);
  for (const cx of [250, 774]) { const cy = 256, rx = 138, ry = 156;
    g.save(); g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, 7); g.clip();
    const gr = g.createLinearGradient(0, cy - ry, 0, cy + ry); gr.addColorStop(0, hexOf(dark)); gr.addColorStop(0.36, hexOf(deep)); gr.addColorStop(0.56, hexOf(mid)); gr.addColorStop(0.82, hexOf(light)); gr.addColorStop(1, hexOf(pale)); g.fillStyle = gr; g.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);
    g.strokeStyle = hexOf(pale); g.globalAlpha = 0.34; g.lineWidth = 4; for (let i = 0; i < 19; i++) { const a = 0.18 + i / 18 * (Math.PI - 0.36), r0 = 66, r1 = 104 + (i % 3) * 13; g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0 * 1.13); g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1 * 1.13); g.stroke(); } g.globalAlpha = 1;
    g.fillStyle = hexOf(pale); g.globalAlpha = 0.85; g.beginPath(); g.ellipse(cx, cy + 26, 104, 118, 0, 0.32, Math.PI - 0.32); g.ellipse(cx, cy + 2, 108, 116, 0, Math.PI - 0.32, 0.32, true); g.fill(); g.globalAlpha = 1;
    g.fillStyle = hexOf(dark); g.beginPath(); g.ellipse(cx, cy + 2, 47, 64, 0, 0, 7); g.fill(); g.fillStyle = hexOf(deep); g.beginPath(); g.ellipse(cx, cy + 22, 26, 32, 0, 0, 7); g.fill();
    g.fillStyle = hexOf(dark); g.globalAlpha = 0.9; g.beginPath(); g.moveTo(cx - rx, cy - ry); g.lineTo(cx + rx, cy - ry); g.lineTo(cx + rx, cy - 44); g.quadraticCurveTo(cx, cy - 104, cx - rx, cy - 44); g.fill(); g.globalAlpha = 1; g.restore();   // the lid's shadow
    g.strokeStyle = hexOf(dark); g.lineWidth = 17; g.beginPath(); g.ellipse(cx, cy, rx - 8, ry - 8, 0, 0, 7); g.stroke(); }
  return texLike(tex, c);
}
function paintIrisGlow(tex) { const [c, g] = mk2d(1024, 512); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 512); for (const cx of [250, 774]) { const gr = g.createRadialGradient(cx, 300, 40, cx, 300, 140); gr.addColorStop(0, '#223'); gr.addColorStop(0.45, '#fff'); gr.addColorStop(1, '#556'); g.fillStyle = gr; g.beginPath(); g.ellipse(cx, 256, 126, 142, 0, 0, 7); g.fill(); g.fillStyle = '#000'; g.beginPath(); g.ellipse(cx, 258, 44, 60, 0, 0, 7); g.fill(); } return texLike(tex, c); }
function paintEyeLight(tex) { const [c, g] = mk2d(1024, 512); g.fillStyle = '#fff'; for (const cx of [250, 774]) { g.beginPath(); g.ellipse(cx - 50, 186, 37, 47, 0.35, 0, 7); g.fill(); g.beginPath(); g.ellipse(cx + 58, 326, 19, 23, 0.3, 0, 7); g.fill(); g.beginPath(); g.ellipse(cx + 34, 158, 11, 13, 0, 0, 7); g.fill(); } return texLike(tex, c); }
// pleats, piping and buttons drawn straight onto the shirt pattern (coordinates on a 900-unit sheet)
function paintTop(tex, col, her) {
  if (her) return paintBodice(tex, col);
  const base = new THREE.Color(col), B = rgbOf(base.getHex()), S = rgbOf(hslShift(base, 0.02, 1.35, 0.74).getHex()), D = rgbOf(hslShift(base, 0.03, 1.3, 0.52).getHex()), acc = rgbOf(hslShift(base, 0.02, 1.2, 0.6).getHex());
  return repaint(tex, 2048, (o, l) => { const blue = o[2] - o[0] > 46 && l > 0.28, t = blue ? acc : l > 0.42 ? (l > 0.74 ? B : S) : l > 0.205 ? B : l > 0.105 ? S : D; o[0] = t[0]; o[1] = t[1]; o[2] = t[2]; }, (g, w) => {
    const k = w / 900; g.save(); g.scale(k, k); const band = (pts, wd) => { for (const [c, m] of [['#cf3c22', wd + 12], ['#f5eddd', wd], ['#d9cdbb', wd * 0.16]]) { g.strokeStyle = c; g.lineWidth = m; g.lineJoin = 'round'; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); } };   // two lapels, left over right, piped in red
    band([[352, 322], [392, 400], [470, 520], [600, 700]], 34); band([[548, 322], [508, 400], [430, 520], [300, 720], [250, 800]], 38); g.restore(); });
}
// her sheet holds a knitted vest over a school shirt: the shirt becomes paper-white sleeves, the vest a crossed bodice
function paintBodice(tex, col) {
  const base = new THREE.Color(col), B = rgbOf(base.getHex()), S = rgbOf(hslShift(base, 0.02, 1.15, 0.72).getHex()), P = rgbOf('#f7f0e2'), Q = rgbOf('#cfc3d6'), img = tex.image, k = 2048 / Math.max(img.width, img.height), W = Math.round(img.width * k); let i = 0; const U = 900 / W;
  const shirt = (x, y) => y < 331 || (y < 436 && Math.abs(x - 450) < (436 - y) * 0.64);
  return repaint(tex, 2048, (o, l) => { const x = (i % W) * U, y = Math.floor(i / W) * U; i++; const t = shirt(x, y) ? (l > 0.5 ? P : Q) : l > 0.13 ? B : S; o[0] = t[0]; o[1] = t[1]; o[2] = t[2]; }, (g, w) => {
    g.save(); g.scale(w / 900, w / 900); const band = (pts, wd) => { for (const [c, m] of [['#cf3c22', wd + 9], ['#f7f0e2', wd], ['#d9cdbb', wd * 0.14]]) { g.strokeStyle = c; g.lineWidth = m; g.lineJoin = 'round'; g.beginPath(); pts.forEach((p, j) => (j ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); } };
    band([[368, 318], [400, 400], [452, 500], [540, 640]], 26); band([[532, 318], [500, 400], [448, 500], [352, 640]], 28); g.restore(); });
}
function paintCloth(tex, col, size = 1024) { const base = new THREE.Color(col), B = rgbOf(base.getHex()), S = rgbOf(hslShift(base, 0.02, 1.1, 0.7).getHex()), H = rgbOf(hslShift(base, -0.01, 1, 1.28).getHex()); let mx = 0.01; repaint(tex, 64, (o, l) => { mx = Math.max(mx, l); }); return repaint(tex, size, (o, l) => { const r = l / mx, t = r > 0.7 ? H : r > 0.42 ? B : S; o[0] = t[0]; o[1] = t[1]; o[2] = t[2]; }); }
function paintHair(tex, col) { const base = new THREE.Color(col), B = rgbOf(base.getHex()), S = rgbOf(hslShift(base, 0.0, 1.25, 0.86).getHex()), D = rgbOf(hslShift(base, 0.01, 1.35, 0.7).getHex()); return repaint(tex, 1024, (o, l) => { const a = sstep(0.62, 0.68, l), b = sstep(0.8, 0.86, l); for (let i = 0; i < 3; i++) { const v = D[i] + (S[i] - D[i]) * a; o[i] = v + (B[i] - v) * b; } }); }

/* ---- 2. the face itself: bigger eyes, finer jaw. The same smooth bend is applied to every face part and to every expression ---- */
function bendFace(vrm, F) {
  const W = (p) => {
    let [x, y, z] = p; const front = 1 - sstep(-0.05, -0.015, z);
    for (const s of [-1, 1]) { const cx = F.x + s * F.eye, cy = F.y, dx = x - cx, dy = y - cy, r = Math.hypot(dx / 0.036, dy / 0.033), w = (1 - sstep(0.55, 1.28, r)) * front; x += dx * F.wide * w; y += dy * F.tall * w; }
    const j = sstep(F.jawY[0], F.jawY[1], y) * front; x *= 1 - F.jaw * j; y += j * 0.0035; return [x, y, z]; };
  vrm.scene.traverse((o) => {
    if (!o.isSkinnedMesh) return; const m0 = Array.isArray(o.material) ? o.material[0] : o.material; if (!/_FACE|_EYE|Face_00_SKIN/i.test(m0.name || '')) return;
    const g = o.geometry, P = g.attributes.position, n = P.count, src = P.array.slice(); if (P.isInterleavedBufferAttribute) return;
    const out = new Float32Array(n * 3); for (let i = 0; i < n; i++) out.set(W([src[i * 3], src[i * 3 + 1], src[i * 3 + 2]]), i * 3);
    const M = g.morphAttributes.position; if (M) g.morphAttributes.position = M.map((a) => { const d = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const dx = a.getX(i), dy = a.getY(i), dz = a.getZ(i); if (!dx && !dy && !dz) continue; const q = W([src[i * 3] + dx, src[i * 3 + 1] + dy, src[i * 3 + 2] + dz]); d[i * 3] = q[0] - out[i * 3]; d[i * 3 + 1] = q[1] - out[i * 3 + 1]; d[i * 3 + 2] = q[2] - out[i * 3 + 2]; } const at = new THREE.BufferAttribute(d, 3); at.name = a.name; return at; });
    delete g.morphAttributes.normal; g.setAttribute('position', new THREE.BufferAttribute(out, 3)); });
}
// the short sleeves are tucked in so they stay under the mantle
function tuckSleeves(vrm) { vrm.scene.traverse((o) => { if (!o.isSkinnedMesh) return; const m0 = Array.isArray(o.material) ? o.material[0] : o.material; if (!/Tops/i.test(m0.name || '')) return; const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i++) { const k = sstep(0.13, 0.19, Math.abs(P.getX(i))); if (k) { P.setY(i, 1.508 + (P.getY(i) - 1.508) * (1 - 0.3 * k)); P.setZ(i, 0.008 + (P.getZ(i) - 0.008) * (1 - 0.28 * k)); } } P.needsUpdate = true; }); }

// the hem of her vest is drawn in so it stays under the sash, and her side locks are held a little firmer so they do not whip across her eyes
function tuckVest(vrm) {
  vrm.scene.traverse((o) => { if (!o.isSkinnedMesh || !/Tops/i.test([].concat(o.material)[0].name || '')) return; const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i++) { const k = sstep(1.03, 0.97, P.getY(i)); if (k) { P.setX(i, P.getX(i) * (1 - 0.3 * k)); P.setZ(i, -0.02 + (P.getZ(i) + 0.02) * (1 - 0.36 * k)); P.setY(i, P.getY(i) + (0.99 - P.getY(i)) * 0.6 * k); } } P.needsUpdate = true; });
  for (const j of vrm.springBoneManager?.joints || []) if (/Hair/i.test(j.bone.name)) { j.settings.stiffness = Math.max(j.settings.stiffness * 2.4, 1.6); j.settings.dragForce = 0.62; }
}

/* ---- 3. the fringe's shadow, baked once: hair seen from the light -> tested against the face laid flat ---- */
function bakeFringe(vrm, headY) {
  const hair = [], face = []; vrm.scene.traverse((o) => { if (!o.isSkinnedMesh) return; const n = (Array.isArray(o.material) ? o.material[0] : o.material).name || ''; if (/_HAIR_/i.test(n)) hair.push(o); if (/Face_00_SKIN/i.test(n)) face.push(o); }); if (!hair.length || !face.length) return null;
  const S = 1024, dir = new THREE.Vector3(0.34, -1.3, 1).normalize(), c = new THREE.Vector3(0, headY + 0.058, -0.05), cam = new THREE.OrthographicCamera(-0.17, 0.17, 0.17, -0.17, 0.01, 1); cam.position.copy(c).addScaledVector(dir, -0.5); cam.lookAt(c); cam.updateMatrixWorld(true); cam.updateProjectionMatrix();
  const depth = new THREE.WebGLRenderTarget(S, S, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), out = new THREE.WebGLRenderTarget(S, S, { type: THREE.UnsignedByteType, depthBuffer: false });
  const st = new THREE.Scene(), dm = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'varying float vZ; void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); vZ = gl_Position.z * 0.5 + 0.5; }', fragmentShader: 'varying float vZ; void main(){ gl_FragColor = vec4(1.0 - vZ, 0.0, 0.0, 1.0); }' }); hair.forEach((o) => { const m = new THREE.Mesh(o.geometry, dm); m.frustumCulled = false; st.add(m); });
  const vp = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), fm = new THREE.ShaderMaterial({ side: THREE.DoubleSide, depthTest: false, uniforms: { tD: { value: depth.texture }, uVP: { value: vp } }, vertexShader: 'uniform mat4 uVP; varying vec3 vL; void main(){ vec4 p = uVP * vec4(position, 1.0); vL = p.xyz * 0.5 + 0.5; gl_Position = vec4(uv * 2.0 - 1.0, 0.0, 1.0); }',
    fragmentShader: `uniform sampler2D tD; varying vec3 vL; void main(){ float s = 0.0; for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++) { float h = 1.0 - texture2D(tD, vL.xy + vec2(float(i), float(j)) / ${S}.0).r; s += step(h, vL.z - 0.004); } gl_FragColor = vec4(vec3(smoothstep(0.35, 0.65, s / 25.0)), 1.0); }` });
  const sf = new THREE.Scene(); face.forEach((o) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', o.geometry.attributes.position); g.setAttribute('uv', o.geometry.attributes.uv); g.setIndex(o.geometry.index); const m = new THREE.Mesh(g, fm); m.frustumCulled = false; sf.add(m); });
  const oldT = renderer.getRenderTarget(), oc = renderer.getClearColor(new THREE.Color()), oa = renderer.getClearAlpha(); renderer.setClearColor(0x000000, 1); renderer.setRenderTarget(depth); renderer.clear(); renderer.render(st, cam); renderer.setRenderTarget(out); renderer.clear(); renderer.render(sf, cam); renderer.setRenderTarget(oldT); renderer.setClearColor(oc, oa); depth.dispose(); dm.dispose(); fm.dispose(); ANI.fringeRT = out; return out.texture;
}

/* ---- 4. the drawing shader, slipped into MToon: replaces its lighting, keeps its skinning, fog and spell lights ---- */
const ANI_HEAD = `uniform vec3 uSunW, uHeadW, uKeyC, uRimC, uSpecC, uGlowC, uTone, uGlyphC; uniform float uTimeA, uDip, uDipLow; uniform vec3 uDipC; uniform sampler2D uFringe; varying float vGlove; varying vec3 vArm; vec3 aniPoint = vec3(0.0);
float aniH(float n){ return fract(sin(n * 12.9898) * 43758.5453); }\n`;
// 瞬移: the hero runs out of the picture as wet ink and is drawn again: first a silhouette with holes in it, then the colours (0 there, 1 gone)
const GONE_GLSL = `uniform float uGoneA; float goneN(vec3 p){ p *= 13.0; return 0.5 + 0.25 * sin(p.x + 1.7 * sin(p.y * 0.55 + p.z * 0.8)) + 0.25 * sin(p.y * 0.42 - p.x * 0.6 + 2.1 * sin(p.x * 0.7 + p.z * 0.5)); }
  bool goneHole(vec3 p){ return uGoneA > 0.0 && goneN(p) < (uGoneA - 0.40) * 1.72; } vec3 goneInk(vec3 c, vec3 p){ return uGoneA > 0.0 ? mix(c, vec3(0.012, 0.010, 0.022), smoothstep(0.0, 0.18, uGoneA * 1.5 - goneN(p) * 0.55)) : c; }\n`;
const ANI_BODY = (role) => `
  { vec3 aV = normalize(vViewPosition), aU = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz), aL = normalize((viewMatrix * vec4(uSunW, 0.0)).xyz), aN = normal; float aBias = 0.0, aLit, aGlyph = 0.0;
    vec3 aBase = diffuseColor.rgb, aSh = aBase * uTone;
    ${role === 'face' || role === 'hair' ? `vec3 aS = normalize(-vViewPosition - (viewMatrix * vec4(uHeadW, 1.0)).xyz); aN = normalize(mix(aN, aS, ${role === 'face' ? '0.94' : '0.6'}));` : ''}
    ${role === 'face' ? 'aL = normalize(aL - aU * dot(aL, aU) * 0.75); aBias = 0.12;' : role === 'hair' ? 'aBias = 0.04;' : 'aBias = 0.02;'}
    aLit = smoothstep(-0.018, 0.018, dot(aN, aL) + aBias);
    ${role === 'face' ? 'aLit *= 1.0 - texture2D(uFringe, uv).r * 0.92;' : ''}
    ${role === 'cloth' ? `if (vGlove > 0.5) { aBase = vGlove < 0.56 ? vec3(0.84, 0.77, 0.64) : vGlove > 0.6 && vGlove < 0.622 ? vec3(0.58, 0.045, 0.018) : vGlove < 0.6 ? vec3(0.7, 0.62, 0.52) : vec3(0.03, 0.026, 0.043); aSh = aBase * vec3(0.5, 0.44, 0.62); }   // boots: paper wraps, a red cord, ink-black leather` : ''}
    ${role === 'skin' ? `if (vGlove > 0.5) { aBase = vGlove < 0.6 ? vec3(0.58, 0.045, 0.018) : ${`vec3(${new THREE.Color(HERO_GLOVE).toArray().map((v) => v.toFixed(4)).join(', ')})`}; aSh = aBase * vec3(0.42, 0.4, 0.62); }
    if (vArm.x > 0.0) { float an = atan(vArm.z, vArm.y), aT = vArm.x, edge = 0.2 + 0.05 * sin(an * 2.0 + 1.0) + 0.035 * sin(an * 5.0) + (aniH(floor(an * 7.0) + 20.0) - 0.5) * 0.1;   // the casting arm: ink up to a ragged edge, written on in three spirals
      if (aT > edge) { aBase = vec3(0.02, 0.017, 0.032); aSh = aBase * 0.5; float s = (an / 6.28318 + aT * 1.5) * 3.0, ln = abs(fract(s) - 0.5), id = floor(s), c = floor(aT * 44.0), on = step(0.3, aniH(c + id * 17.0)), wd = 0.05 + 0.07 * aniH(c * 3.0 + id); aGlyph = (1.0 - smoothstep(wd, wd + 0.03, ln)) * on * smoothstep(edge + 0.02, edge + 0.12, aT) + (1.0 - smoothstep(0.0, 0.014, aT - edge)) * 0.6; } }` : ''}
    vec3 aC = mix(aSh, aBase, aLit);
    ${role === 'hair' ? `float aE = dot(normalize(mix(aS, normal, 0.3)), aU), aJ = (aniH(floor(uv.x * 7.0) + 3.0) - 0.5) * 0.09, aK = (aniH(floor(uv.x * 7.0) + 9.0) - 0.5) * 0.05;   // the ring of light
      float aR = smoothstep(0.0, 0.006, aE - 0.61 - aJ) * (1.0 - smoothstep(0.0, 0.006, aE - 0.7 - aK)) * smoothstep(0.1, 0.4, dot(aS, aV)); aC = mix(aC, uSpecC, aR * (0.25 + 0.7 * aLit)); aC *= mix(vec3(1.0), vec3(0.74, 0.8, 1.04), smoothstep(0.62, 1.0, uv.y) * 0.7);
      aC = mix(aC, uDipC * (0.6 + 0.4 * aLit), uDip * step(dot(-vViewPosition - (viewMatrix * vec4(uHeadW, 1.0)).xyz, aU), uDipLow) * step(0.86 + (aniH(floor(uv.x * 24.0)) - 0.5) * 0.12, uv.y)); // ink-dipped ends` : ''}
    ${role === 'eye' ? 'aC = aBase;' : ''}
    aC *= uKeyC; float aF = 1.0 - max(dot(aV, normal), 0.0);
    ${role === 'eye' || role === 'face' ? '' : `aC += uRimC * smoothstep(${role === 'hair' ? '0.62, 0.66' : '0.7, 0.74'}, aF) * smoothstep(-0.05, 0.1, dot(normal, normalize(aL - aV * 0.75 + aU * 0.3))) * (0.35 + 0.65 * aBase);`}
    col = aC + min(aniPoint, vec3(1.2)) * ${role === 'eye' ? '0.12' : '(0.05 + 0.42 * aBase)'} + uGlowC * pow(aF, 2.0) * ${role === 'eye' ? '0.0' : '0.5'} + uGlyphC * aGlyph; }
`;
function animeMaterial(m, role, tone) {
  m.uniforms.uSunW = ANI.sun; m.uniforms.uHeadW = ANI.head; m.uniforms.uKeyC = ANI.key; m.uniforms.uRimC = ANI.rim; m.uniforms.uFringe = ANI.fringe; m.uniforms.uSpecC = ANI.spec; m.uniforms.uGlowC = ANI.glow; m.uniforms.uTimeA = ANI.time; m.uniforms.uGlyphC = ANI.glyph; m.uniforms.uDip = ANI.dip; m.uniforms.uDipC = ANI.dipC; m.uniforms.uDipLow = ANI.dipLow; m.uniforms.uTone = { value: new THREE.Color().setRGB(...tone) }; m.uniforms.uGoneA = ANI.gone;
  if (m.userData.ani) return; m.userData.ani = role;
  m.vertexShader = m.vertexShader.replace('void main() {', 'attribute float aGlove; attribute vec3 aArm; varying float vGlove; varying vec3 vArm;\nvoid main() {\n  vGlove = aGlove; vArm = aArm;');
  m.fragmentShader = m.fragmentShader.replace('void main() {', ANI_HEAD + GONE_GLSL + `void main() { if (${role === 'eye' ? 'uGoneA > 0.12' : 'goneHole(vViewPosition)'}) discard;`).replace('  #if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )', '  aniPoint = reflectedLight.directDiffuse;\n  #if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )').replace('  // -- MToon: Emission', ANI_BODY(role) + '  // -- MToon: Emission').replace('gl_FragColor = vec4( col, diffuseColor.a );', 'gl_FragColor = vec4( goneInk(col, vViewPosition), diffuseColor.a );');
  m.normalMap = null; if ('matcapTexture' in m) m.matcapTexture = null; m.needsUpdate = true;
}
// the same two-tone light for the hero's cloth, leather and gold (plain meshes, no skinning)
function aniToon(color, o = {}) {
  const metal = !!o.metal, m = new THREE.ShaderMaterial({ side: o.side ?? THREE.FrontSide, fog: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uCol: { value: new THREE.Color(color) }, uTone: { value: new THREE.Color().setRGB(...(o.tone || TONE.cloth)) }, uMap: { value: o.map || null }, uEmMap: { value: o.emMap || null }, uEm: { value: new THREE.Color(0) } },
    defines: { ...(o.map ? { A_MAP: 1 } : {}), ...(o.emMap ? { A_EM: 1 } : {}), ...(metal ? { A_METAL: 1 } : {}), ...(o.dye ? { A_DYE: 1 } : {}) },
    vertexShader: `varying vec3 vN, vV; varying vec2 vU; 
#include <fog_pars_vertex>
 void main(){ vU = uv; vN = normalMatrix * normal; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); vV = -mvPosition.xyz; gl_Position = projectionMatrix * mvPosition; 
#include <fog_vertex>
 }`,
    fragmentShader: `${GONE_GLSL} uniform vec3 uCol, uTone, uEm, uSunW, uKeyC, uRimC, uGlowC; uniform sampler2D uMap, uEmMap; varying vec3 vN, vV; varying vec2 vU; 
#include <fog_pars_fragment>

      void main(){ if (goneHole(vV)) discard; vec3 b = uCol;
      #ifdef A_MAP
        vec4 t = texture2D(uMap, vU); if (t.a < 0.5) discard;
      #ifdef A_DYE
        b = mix(vec3(1.0), b, smoothstep(0.84, 0.9, t.a));   // paint with a lower alpha keeps its own colour
      #endif
        b *= t.rgb;
      #endif
        vec3 V = normalize(vV), n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0), L = normalize((viewMatrix * vec4(uSunW, 0.0)).xyz), U = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
        float d = dot(n, L), lit = smoothstep(-0.02, 0.02, d + 0.02), f = 1.0 - max(dot(n, V), 0.0);
      #ifdef A_METAL
        float h = dot(n, normalize(L + V)); vec3 c = mix(b * vec3(0.55, 0.36, 0.34), b, lit); c = mix(c, vec3(1.0, 0.93, 0.66), smoothstep(0.9, 0.915, h)); c = mix(c, b * vec3(0.72, 0.5, 0.42), smoothstep(0.55, 0.57, f) * 0.7);
      #else
        vec3 c = mix(b * uTone, b, lit); c = mix(c, b * uTone * 0.72, 1.0 - smoothstep(-0.62, -0.58, d));
        c += uRimC * smoothstep(0.7, 0.74, f) * smoothstep(-0.05, 0.1, dot(n, normalize(L - V * 0.75 + U * 0.3))) * 0.4;
      #endif
        c = c * uKeyC + uGlowC * f * f * 0.22;
      #ifdef A_EM
        c += uEm * texture2D(uEmMap, vU).rgb;
      #endif
        gl_FragColor = vec4(goneInk(c, vV), 1.0); 
#include <fog_fragment>
 }` });
  Object.assign(m.uniforms, { uSunW: ANI.sun, uKeyC: ANI.key, uRimC: ANI.rim, uGlowC: ANI.glow, uGoneA: o.still ? { value: 0 } : ANI.gone }); return m;
}
const TONE = { skin: [0.93, 0.62, 0.62], face: [0.95, 0.68, 0.68], hair: [0.56, 0.58, 0.84], cloth: [0.52, 0.5, 0.74], eye: [1, 1, 1] };
const roleOf = (n) => (/_HAIR/i.test(n) ? 'hair' : /Face_00_SKIN/i.test(n) ? 'face' : /_SKIN/i.test(n) ? 'skin' : /_EYE|_FACE/i.test(n) ? 'eye' : 'cloth');
// which part of the hand is glove: palm and the first finger joint; the fingertips stay bare
function markGloves(vrm, cast) {
  const on = !!cast, her = !!cast?.her;
  const restOf = (re) => { let p = null; vrm.scene.traverse((o) => { if (p || !o.isSkinnedMesh) return; const k = o.skeleton.bones.findIndex((b) => re.test(b.name)); if (k >= 0) p = new THREE.Vector3().setFromMatrixPosition(o.skeleton.boneInverses[k].clone().invert()); }); return p; };   // where a joint sits in the untouched model
  vrm.scene.traverse((o) => { if (!o.isSkinnedMesh) return; const g = o.geometry, n = g.attributes.position.count, a = new Float32Array(n);
    const m0 = Array.isArray(o.material) ? o.material[0] : o.material;
    if (on && /Body_00_SKIN/i.test(m0.name || '')) { const kind = o.skeleton.bones.map((b) => (her ? 0 : /_L_Hand$/.test(b.name) ? 1 : /_L_(Index|Middle|Ring|Little)1$/.test(b.name) ? 1 : /_L_Thumb[12]$/.test(b.name) ? 1 : /_L_(Index|Middle|Ring|Little)2$/.test(b.name) ? 0.42 : 0)), si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
      for (let i = 0; i < n; i++) { let s = 0; for (let c = 0; c < 4; c++) s += (kind[si.getComponent(i, c)] || 0) * sw.getComponent(i, c); a[i] = s; if (her) { const y = g.attributes.position.getY(i); if (y < 1.0) a[i] = 1; } }   // dark tights up to the waist
      const arm = o.skeleton.bones.map((b) => (/_R_(UpperArm|LowerArm|Hand|Index|Middle|Ring|Little|Thumb)/.test(b.name) ? 1 : 0)), S = restOf(/_R_UpperArm$/), d = restOf(/_R_Hand$/).sub(S), len = d.length(), side = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), A = new Float32Array(n * 3); d.normalize(); side.crossVectors(d, up).normalize(); up.crossVectors(side, d);
      for (let i = 0; i < n; i++) { let s = 0; for (let c = 0; c < 4; c++) s += arm[si.getComponent(i, c)] * sw.getComponent(i, c); if (s < 0.35) continue; v.fromBufferAttribute(g.attributes.position, i).sub(S); A[i * 3] = Math.max(0.001, v.dot(d) / len); A[i * 3 + 1] = v.dot(up); A[i * 3 + 2] = v.dot(side); } g.setAttribute('aArm', new THREE.BufferAttribute(A, 3)); }   // how far down the casting arm, and on which side of it
    if (on && !her && /Bottoms/i.test(m0.name || '')) { const P = g.attributes.position; for (let i = 0; i < n; i++) { const y = P.getY(i), x = P.getX(i), cx = x > 0 ? 0.078 : -0.076; a[i] = 0.5 + (0.43 - y);   // trousers tucked into tall boots
      const w = y > 0.45 ? 1 : y > 0.36 ? 1 + 0.16 * sstep(0.45, 0.42, y) : 1.02 - 0.2 * sstep(0.36, 0.2, y) + 0.14 * sstep(0.14, 0.05, y); P.setX(i, cx + (x - cx) * w); P.setZ(i, 0.01 + (P.getZ(i) - 0.01) * w); } P.needsUpdate = true; }
    g.setAttribute('aGlove', new THREE.BufferAttribute(a, 1)); });
}
function animeStyle(vrm, cast) {
  const her = !!cast?.her; paintCache.forEach((t) => t.dispose()); paintCache.clear(); if (ANI.fringeRT) ANI.fringeRT.dispose();
  if (cast) { bendFace(vrm, cast.face); if (her) tuckVest(vrm); else tuckSleeves(vrm); }
  markGloves(vrm, cast); ANI.dip.value = cast ? 1 : 0; ANI.dipC.value.setHex(cast ? cast.dip : 0); ANI.dipLow.value = her ? -0.06 : 9; ANI.fringe.value = bakeFringe(vrm, vrmState.rig.headY) || new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); ANI.fringe.value.needsUpdate = ANI.fringe.value.isDataTexture || false;
  let ref = null; vrm.scene.traverse((o) => { for (const m of [].concat(o.material || [])) if (m.isMToonMaterial && m.isOutline && /SKIN/i.test(m.name)) ref = m; });
  const seen = new Set(), olOf = new Map();
  vrm.scene.traverse((o) => {
    if (!o.isMesh) return; const list = [].concat(o.material), m0 = list[0]; if (!m0?.isMToonMaterial) return; const role = roleOf(m0.name || ''); if (/Face|Eye|Brow/i.test(m0.name) && !/SKIN/i.test(m0.name)) o.castShadow = false;   // eyes, brows and mouth lie on the face: its shadow is theirs
    if (role === 'hair' && ref && !list.some((m) => m.isOutline) && !m0.transparent) {   // VRoid hair has no ink line: give it one
      let ol = olOf.get(m0); if (!ol) { ol = m0.clone(); ol.name = m0.name + ' (Outline)'; ol.isOutline = true; ol.outlineWidthMode = ref.outlineWidthMode; ol.outlineWidthFactor = ref.outlineWidthFactor * 0.8; ol.side = THREE.BackSide; olOf.set(m0, ol); }
      const g = o.geometry; g.clearGroups(); g.addGroup(0, Infinity, 0); g.addGroup(0, Infinity, 1); o.material = [m0, ol]; }
    for (const m of [].concat(o.material)) { if (!m.isMToonMaterial || seen.has(m)) continue; seen.add(m);
      if (m.isOutline) { m.uniforms.uGoneA = ANI.gone; if (!m.userData.ani) { m.userData.ani = 'line'; m.fragmentShader = m.fragmentShader.replace('void main() {', GONE_GLSL + 'void main() { if (goneHole(vViewPosition)) discard;').replace('gl_FragColor = vec4( col, diffuseColor.a );', 'gl_FragColor = vec4( goneInk(col, vViewPosition), diffuseColor.a );'); m.needsUpdate = true; } inkLines.add(m); m.addEventListener('dispose', () => inkLines.delete(m)); m.outlineColorFactor?.setHex(INK[role] ?? INK[role === 'face' ? 'skin' : 'cloth']); m.outlineLightingMixFactor = 0; m.outlineWidthFactor *= role === 'face' ? 1.1 : 1.35; }
      else { animeMaterial(m, role, TONE[role]); if (role === 'eye' && cast && /Eyeline|Eyelash/i.test(m.name)) m.color.setHex(0x2b1836); if (/Brow/i.test(m.name)) m.color.setHex(cast ? cast.brow : 0x6a628e); } } });
  if (!cast) return;
  for (const m of seen) { const n = m.name || ''; if (/Accessory/i.test(n) || (her && /Bottoms/i.test(n))) m.visible = false; if (m.isOutline || !m.map) continue;   // repaint (her skirt is real cloth: outfit.js)
    if (/Face_00_SKIN/i.test(n)) m.map = paintFace(m.map, her); else if (/Body_00_SKIN/i.test(n)) m.map = repaint(m.map, 1024, flatSkin); else if (/EyeHighlight/i.test(n)) m.map = paintEyeLight(m.map); else if (/EyeWhite/i.test(n)) m.map = repaint(m.map, 1024, (o, l) => { const t = l > 0.93 ? [250, 250, 255] : [176, 172, 214]; o[0] = t[0]; o[1] = t[1]; o[2] = t[2]; }); else if (/Shoes/i.test(n)) m.map = paintCloth(m.map, cast.shoes); }
}
// colours picked in the editor go through the same flat painting (our own heroes only)
function animeLook(key, e, col) {
  const clip = vrmState.cast?.her && /Hair_00_HAIR_02/.test(e.m.name); if (clip) col = '#cf3c22';   // her hair clip stays the colour of the seal
  if (!vrmState.cast || !e.m.userData.ani || !['hair', 'eyes', 'top', 'bottom'].includes(key)) return false;
  const m = e.m, id = key + col + e.orig.map?.uuid; if (!paintCache.has(id)) { if (paintCache.size > 24) paintCache.clear(); paintCache.set(id, key === 'hair' ? paintHair(e.orig.map, col) : key === 'eyes' ? paintIris(e.orig.map, col) : key === 'top' ? paintTop(e.orig.map, col, vrmState.cast.her) : paintCloth(e.orig.map, col)); }
  m.map = paintCache.get(id); m.color.setHex(0xffffff); if (key === 'eyes') { m.emissiveMap = m.userData.glow || (m.userData.glow = paintIrisGlow(e.orig.map)); m.emissive.setHex(0); }
  if (key === 'hair') { const c = new THREE.Color(col); m.emissive.setHex(0); m.emissiveMap = null; if (!clip) ANI.spec.value.copy(c).lerp(new THREE.Color(1, 1, 1), 0.72).multiplyScalar(1.12); } return true;
}
// the character's own light: mostly from the camera's side, leaning towards the sun, tinted by the hour
const _aT = new THREE.Vector3(), _aS = new THREE.Vector3();
function updateAnime(rawDt, cam = camera, stage = false) {
  const c = charRoot.position; _aT.set(cam.position.x - c.x, 0, cam.position.z - c.z).normalize(); _aS.copy(sun.position).sub(sun.target.position).setY(0).normalize(); if (stage) _aS.set(-1, 0, 0);
  ANI.sun.value.copy(_aT).multiplyScalar(stage ? 0.8 : 0.72).addScaledVector(_aS, 0.72).setY(0.62).normalize(); ANI.time.value = performance.now() * 0.001;
  const h = vrmState.rig?.B('head'); if (h) h.getWorldPosition(ANI.head.value).add(_aT.set(0, 0.095, 0));
  if (stage) { ANI.key.value.setRGB(1.02, 1, 1); ANI.rim.value.setRGB(0.5, 0.62, 1.1); ANI.glow.value.setHex(0); return; }
  const s = sun.color, mx = Math.max(s.r, s.g, s.b, 0.01), f = clamp((sun.intensity * 0.5 + hemi.intensity) / 2.6, 0.28, 1.05); ANI.key.value.setRGB(1, 1, 1).lerp(_gemC.setRGB(s.r / mx, s.g / mx, s.b / mx), 0.3).multiplyScalar(f);
  const p = PAL[ELEM_IDS[elem]]; ANI.rim.value.setRGB(1, 0.72, 0.5).lerp(p.hot, clamp(charge + overcharge, 0, 0.8)).multiplyScalar(0.55 + charge * 0.5); ANI.glow.value.copy(p.body).multiplyScalar(charge * 0.35 + overcharge * 0.5);
}

/* ======================= ✋ Hands that act ======================= */
// [knuckle, middle, tip] bend per finger (index, middle, ring, little), sideways spread, thumb [in, bend, tip]
const HAND_POSE = {
  relax: { f: [[0.22, 0.34, 0.2], [0.36, 0.5, 0.3], [0.46, 0.6, 0.34], [0.5, 0.62, 0.36]], s: [0.05, 0, -0.05, -0.12], t: [0.1, 0.22, 0.3] },
  water: { f: [[-0.16, 0.14, 0.05], [0.02, 0.24, 0.12], [0.16, 0.36, 0.2], [-0.02, 0.26, 0.12]], s: [0.2, 0.03, -0.1, -0.32], t: [-0.3, 0.06, 0.1] },     // open, flowing
  fire: { f: [[-0.2, 0.7, 0.5], [-0.14, 0.76, 0.54], [-0.06, 0.8, 0.54], [-0.08, 0.74, 0.5]], s: [0.24, 0.06, -0.14, -0.36], t: [-0.12, 0.42, 0.5] },       // claws around a coal
  earth: { f: [[-0.26, 0.1, 0.02], [-0.22, 0.12, 0.04], [-0.2, 0.14, 0.05], [-0.2, 0.12, 0.05]], s: [0.32, 0.08, -0.16, -0.44], t: [-0.45, 0.02, 0.06] },  // braced flat against a weight
  wind: { f: [[-0.08, 0.05, 0.02], [-0.04, 0.06, 0.03], [1.25, 1.5, 0.8], [1.32, 1.5, 0.8]], s: [0.03, -0.04, -0.05, -0.08], t: [0.75, 0.7, 0.5] },        // two-finger blade
  hound: { f: [[-0.12, 0.04, 0.02], [1.22, 0.34, 0.12], [1.26, 0.34, 0.12], [-0.08, 0.04, 0.02]], s: [0.12, 0.02, -0.02, -0.26], t: [0.55, 0.3, 0.1] },   // ears up, muzzle shut: the sign that calls the hound
  fist: { f: [[1.32, 1.6, 0.9], [1.38, 1.62, 0.9], [1.42, 1.62, 0.9], [1.46, 1.6, 0.9]], s: [0, 0, 0, 0], t: [0.62, 0.75, 0.7] },
  cup: { f: [[0.05, 0.3, 0.2], [0.16, 0.4, 0.26], [0.22, 0.44, 0.28], [0.1, 0.36, 0.24]], s: [0.16, 0.03, -0.08, -0.26], t: [-0.2, 0.16, 0.2] },
};
function buildHands(rig) {
  rig.hands = {}; const pick = (...n) => { for (const x of n) { const b = rig.B(x); if (b) return b; } return null; };
  for (const [side, arm] of [['right', rig.armRest], ['left', rig.lArmRest]]) {
    const curl = new THREE.Vector3().crossVectors(arm, rig.palmRest).normalize(), spread = new THREE.Vector3().crossVectors(arm, rig.fwd).normalize(), loc = (v, node) => v.clone().applyQuaternion(relQ(node).invert()).normalize(), H = { f: [], t: [], q: null };
    for (const f of ['Index', 'Middle', 'Ring', 'Little']) H.f.push(['Proximal', 'Intermediate', 'Distal'].map((s) => { const node = rig.B(side + f + s); return node && { node, c: loc(curl, node), s: loc(spread, node) }; }));
    const ts = [pick(side + 'ThumbMetacarpal'), pick(side + 'ThumbProximal'), pick(side + 'ThumbDistal')]; if (ts[1] && ts[2]) { const td = relP(ts[2]).sub(relP(ts[1])).normalize(), ax = new THREE.Vector3().crossVectors(td, rig.palmRest.clone().multiplyScalar(0.75).addScaledVector(rig.fwd, -0.8)).normalize(); H.t = ts.map((node) => node && { node, c: loc(ax, node) }); }
    rig.hands[side] = H; }
  const L = (a, b) => relP(rig.B(a)).distanceTo(relP(rig.B(b))); rig.len = {}; for (const s of ['right', 'left']) rig.len[s] = [L(s + 'UpperArm', s + 'LowerArm'), L(s + 'LowerArm', s + 'Hand')];
}
const _hq = new THREE.Quaternion(), mixP = (a, b, k) => a + (b - a) * k;
function poseHand(rig, side, A, B, k, fist, seed = 0) {   // blend two poses, then close towards a fist; every finger keeps a little life of its own
  const H = rig.hands?.[side]; if (!H) return; const t = performance.now() * 0.001, F = HAND_POSE.fist, tr = overcharge * 0.03 * Math.sin(t * 47 + seed);
  H.f.forEach((segs, i) => segs.forEach((b, j) => { if (!b) return; const v = mixP(mixP(A.f[i][j], B.f[i][j], k), F.f[i][j], fist) + Math.sin(t * 1.4 + i * 0.9 + seed) * 0.025 + tr * (i % 2 ? 1 : -1); b.node.quaternion.setFromAxisAngle(b.c, v); if (!j) b.node.quaternion.premultiply(_hq.setFromAxisAngle(b.s, mixP(mixP(A.s[i], B.s[i], k), F.s[i], fist))); }));
  H.t.forEach((b, j) => { if (b) b.node.quaternion.setFromAxisAngle(b.c, mixP(mixP(A.t[j], B.t[j], k), F.t[j], fist) + tr); });
}
// two-bone reach: put the wrist at a point, elbow towards `pole` (both in character space)
function reach(rig, side, target, pole) {
  const [a, b] = rig.len[side], U = rig.B(side + 'UpperArm'), s = relP(U), d = target.clone().sub(s), D = clamp(d.length(), Math.abs(a - b) + 0.02, a + b - 0.002), dir = d.normalize(), cosA = clamp((a * a + D * D - b * b) / (2 * a * D), -1, 1), p = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize(), e = dir.clone().multiplyScalar(cosA).addScaledVector(p, Math.sqrt(1 - cosA * cosA)), rest = side === 'right' ? rig.armRest : rig.lArmRest;
  const low = dir.clone().multiplyScalar(D).addScaledVector(e, -a).normalize(); return [new THREE.Quaternion().setFromUnitVectors(rest, e), new THREE.Quaternion().setFromUnitVectors(rest, low), low];
}
