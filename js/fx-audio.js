/* ======================= Spiral ribbon trails ======================= */
const ribbonVS = `attribute float aFade; attribute float aS; varying float vFade, vS, vAcross;
  void main(){ vFade = aFade; vS = aS; vAcross = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const ribbonFS = `uniform vec3 uColor; varying float vFade, vS, vAcross;
  void main(){ float e = sin(vAcross * 3.14159); float s = 0.5 + 0.5 * sin(vS);
    float a = vFade * smoothstep(0.0, 0.35, e) * (0.6 + 0.4 * s); vec3 c = mix(uColor, vec3(max(uColor.r, max(uColor.g, uColor.b))), smoothstep(0.75, 1.0, e) * 0.7); gl_FragColor = vec4(c * (0.75 + 0.6 * s) * a, a * 0.8); }`;
class Ribbon {
  constructor(N, color, mode, phase, wm) {
    Object.assign(this, { N, mode, phase, wm });
    this.pos = new Float32Array(N * 6); this.fade = new Float32Array(N * 2); this.s = new Float32Array(N * 2);
    const uv = new Float32Array(N * 4); for (let i = 0; i < N; i++) { uv[i * 4 + 1] = 0; uv[i * 4 + 3] = 1; }
    const idx = []; for (let i = 0; i < N - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry();
    const dyn = (arr, n) => new THREE.BufferAttribute(arr, n).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', dyn(this.pos, 3)); g.setAttribute('aFade', dyn(this.fade, 1)); g.setAttribute('aS', dyn(this.s, 1));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uColor: { value: new THREE.Color(color) } },
      vertexShader: ribbonVS, fragmentShader: ribbonFS, ...PREMUL }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; scene.add(this.mesh);
  }
  update(hist, dir, simT, life, r) {
    const n = Math.min(hist.length, this.N);
    const u = tmpA.crossVectors(dir, Math.abs(dir.y) < 0.95 ? AXIS_Y : AXIS_Z).normalize(), v = tmpB.crossVectors(dir, u);
    for (let i = 0; i < n; i++) {
      const h = hist[hist.length - 1 - i], k = clamp((simT - h.t) / life, 0, 1);
      let ax, ay, az, bx, by, bz;
      if (this.mode === 'core') {
        const side = tmpC.subVectors(camera.position, h.p).cross(dir).normalize(), w = r * this.wm * (1 - k * 0.75);
        ax = h.p.x + side.x * w; ay = h.p.y + side.y * w; az = h.p.z + side.z * w;
        bx = h.p.x - side.x * w; by = h.p.y - side.y * w; bz = h.p.z - side.z * w;
      } else {
        const th = h.t * 30 + this.phase, cs = Math.cos(th), sn = Math.sin(th);
        const ox = u.x * cs + v.x * sn, oy = u.y * cs + v.y * sn, oz = u.z * cs + v.z * sn;
        const R = r * (0.85 + k * 2.0), w = r * this.wm * (1 - k * 0.8);
        ax = h.p.x + ox * (R - w); ay = h.p.y + oy * (R - w); az = h.p.z + oz * (R - w);
        bx = h.p.x + ox * (R + w); by = h.p.y + oy * (R + w); bz = h.p.z + oz * (R + w);
      }
      const o = i * 6; this.pos.set([ax, ay, az, bx, by, bz], o);
      const f = Math.pow(1 - k, 1.6) * Math.min(1, i / 2 + 0.3);
      this.fade[i * 2] = this.fade[i * 2 + 1] = f; this.s[i * 2] = this.s[i * 2 + 1] = h.t * 45;
    }
    this.mesh.geometry.setDrawRange(0, Math.max(0, n - 1) * 6);
    for (const a of ['position', 'aFade', 'aS']) this.mesh.geometry.attributes[a].needsUpdate = true;
  }
  dispose() { scene.remove(this.mesh); this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}
const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3(), tmpC = new THREE.Vector3(), tmpV = new THREE.Vector3(), tmpV2 = new THREE.Vector3();

/* ======================= Effect primitives ======================= */
// shockwave ring (world)
const ringGeo = new THREE.RingGeometry(0.82, 1, 72);
const ringFS = `uniform float uAlpha; uniform vec3 uColor; varying vec2 vUv;
  void main(){ float r = length(vUv - 0.5) * 2.0; float a = smoothstep(0.82, 0.93, r) * smoothstep(1.0, 0.95, r);
    gl_FragColor = vec4(uColor * 0.8, a * uAlpha * 0.5); }`;
const rings = [];
function spawnRing(pos, normal, maxScale, dur, color = 0xbff4ff) {
  const mat = new THREE.ShaderMaterial({ uniforms: { uAlpha: { value: 1 }, uColor: { value: new THREE.Color(color) } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: ringFS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const m = new THREE.Mesh(ringGeo, mat); m.position.copy(pos); m.quaternion.setFromUnitVectors(AXIS_Z, normal); m.scale.setScalar(0.01);
  m.renderOrder = 5; scene.add(m); rings.push({ m, t: 0, dur, max: maxScale });
}
// ground water ripples
const rippleGeo = new THREE.PlaneGeometry(2, 2); rippleGeo.rotateX(-Math.PI / 2);
const ripples = [];
function spawnRipple(x, z, size, delay = 0) {
  const mat = new THREE.ShaderMaterial({ uniforms: { uP: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform float uP; varying vec2 vUv;
      void main(){ float r = length(vUv - 0.5) * 2.0; float a = 0.0;
        for (int k = 0; k < 3; k++) { float rk = uP - float(k) * 0.22; if (rk > 0.0) a += exp(-pow((r - rk) * 28.0, 2.0)) * (1.0 - float(k) * 0.25); }
        a *= (1.0 - uP) * smoothstep(1.0, 0.9, r);
        gl_FragColor = vec4(vec3(0.85, 0.96, 1.0), a * 0.75); }`,
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const m = new THREE.Mesh(rippleGeo, mat); m.position.set(x, groundH(x, z) + 0.03, z); m.scale.setScalar(size); m.visible = delay <= 0;
  scene.add(m); ripples.push({ m, t: -delay, dur: 1.4 });
}
// wet puddle decal
function puddleTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.filter = 'blur(4px)';
  for (let i = 0; i < 14; i++) {
    const a = Math.random() * 6.28, r = Math.random() * 26;
    g.beginPath(); g.arc(64 + Math.cos(a) * r, 64 + Math.sin(a) * r, rand(14, 30), 0, Math.PI * 2);
    g.fillStyle = 'rgba(255,255,255,0.55)'; g.fill();
  }
  const t = new THREE.CanvasTexture(c); return t;
}
const puddleTex = puddleTexture();
const puddleGeo = new THREE.PlaneGeometry(2, 2); puddleGeo.rotateX(-Math.PI / 2);
const puddles = [];
function spawnPuddle(x, z, size) {
  const mat = new THREE.MeshStandardMaterial({ color: 0x1c3a4a, alphaMap: puddleTex, transparent: true, opacity: 0.7, roughness: 0.05, metalness: 0.2,
    depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
  const m = new THREE.Mesh(puddleGeo, mat); m.position.set(x, groundH(x, z) + 0.02, z); m.scale.setScalar(size); m.rotation.y = Math.random() * 6.28;
  scene.add(m); puddles.push({ m, t: 0 });
  if (puddles.length > 14) { const p = puddles.shift(); scene.remove(p.m); p.m.material.dispose(); }
}
// sharp directional splash spikes (2D-anime style water rays)
const spikeGeo = new THREE.ConeGeometry(1, 1, 6, 1); spikeGeo.translate(0, 0.5, 0);
const spikeBursts = [];
function spawnSpikes(pos, normal, power, count, c0 = 0xd6f8ff, c1 = 0x3fa9ff) {
  const mat = new THREE.MeshBasicMaterial({ color: c0, transparent: true, opacity: 1, depthWrite: false });
  const mat2 = new THREE.MeshBasicMaterial({ color: c1, transparent: true, opacity: 1, depthWrite: false });
  const items = [];
  for (let i = 0; i < count; i++) {
    const d = tmpV.randomDirection(); if (d.dot(normal) < 0) d.reflect(normal);
    d.lerp(normal, rand(0.0, 0.45)).normalize();
    const m = new THREE.Mesh(spikeGeo, i % 3 === 0 ? mat2 : mat);
    m.position.copy(pos); m.quaternion.setFromUnitVectors(AXIS_Y, d); m.renderOrder = 5;
    const len = rand(1.0, 3.2) * (0.6 + power * 0.8), w = rand(0.018, 0.05) * (0.7 + power * 0.6);
    m.scale.set(w, 0.001, w); scene.add(m);
    items.push({ m, d: d.clone(), len, w, delay: rand(0, 0.05) });
  }
  spikeBursts.push({ items, mats: [mat, mat2], t: 0, dur: 0.24, origin: pos.clone() });
}
// flat, jagged-edged anime splash sprites (hand-drawn look)
function splashTexture() {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
  g.translate(S / 2, S / 2);
  const N = 9 + Math.floor(Math.random() * 4), pts = [];
  for (let i = 0; i < N * 2; i++) {
    const a = i / (N * 2) * Math.PI * 2 + rand(-0.12, 0.12);
    const r = i % 2 ? rand(30, 50) : rand(75, 118);
    pts.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  const poly = (k) => { g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x * k, y * k)); g.closePath(); };
  poly(1.0); g.fillStyle = '#0a2f8f'; g.fill();                  // dark blue outline
  poly(0.9); g.fillStyle = '#3fb2ff'; g.fill();                  // mid blue body
  poly(0.55); g.fillStyle = '#c9f3ff'; g.fill();                 // light core
  poly(0.25); g.fillStyle = '#ffffff'; g.fill();
  for (let i = 0; i < 7; i++) {                                  // detached droplets
    const a = rand(0, 6.28), r = rand(95, 122), rr = rand(4, 8);
    g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r, rr + 2, 0, 6.28); g.fillStyle = '#0a2f8f'; g.fill();
    g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r, rr, 0, 6.28); g.fillStyle = '#bfefff'; g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const splashTexes = [splashTexture(), splashTexture(), splashTexture()];
const splashes = [];
function spawnSplashSprites(pos, normal, power) {
  const n = 5 + Math.round(power * 3);
  for (let i = 0; i < n; i++) {
    const mat = new THREE.SpriteMaterial({ map: splashTexes[i % 3], transparent: true, depthWrite: false, rotation: rand(0, 6.28) });
    const s = new THREE.Sprite(mat); s.renderOrder = 8;
    const d = tmpV.randomDirection(); if (d.dot(normal) < 0) d.reflect(normal); d.lerp(normal, 0.4).normalize();
    s.position.copy(pos).addScaledVector(d, i === 0 ? 0 : rand(0.2, 0.7));
    s.scale.setScalar(0.01); scene.add(s);
    splashes.push({ s, vel: d.clone().multiplyScalar(rand(1, 3.5)), size: (i === 0 ? 2.6 : rand(1.0, 1.9)) * (0.7 + power * 0.5),
      spin: rand(-3, 3), t: 0, dur: rand(0.35, 0.55), delay: i === 0 ? 0 : rand(0, 0.06) });
  }
}
// screen-space shockwaves
const waves = [];
function spawnWave(pos, strength, maxR, dur) { waves.push({ pos: pos.clone(), t: 0, dur, strength, maxR }); if (waves.length > MAX_WAVES) waves.shift(); }

/* ======================= Audio (synth) ======================= */
let actx = null, noiseBuf = null;
function initAudio() {
  if (actx) return;
  try {
    actx = new (window.AudioContext || window.webkitAudioContext)();
    noiseBuf = actx.createBuffer(1, actx.sampleRate * 2, actx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  } catch (e) { actx = null; }
}
function noise(dur, type, f0, f1, gain, q = 1, delay = 0) {
  if (!actx) return; const t = actx.currentTime + delay, src = actx.createBufferSource(); src.buffer = noiseBuf;
  const f = actx.createBiquadFilter(); f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = actx.createGain(); g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(actx.destination); src.start(t, Math.random()); src.stop(t + dur + 0.05);
}
function tone(type, f0, f1, dur, gain, delay = 0) {
  if (!actx) return; const t = actx.currentTime + delay, o = actx.createOscillator(), g = actx.createGain(); o.type = type;
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(actx.destination); o.start(t); o.stop(t + dur + 0.05);
}
function sfxBloop() { if (!actx) return; tone('sine', 300, 900, 0.12, 0.08); }
function sfxLaunch(p) {
  if (!actx) return;
  tone('sine', 200, 60, 0.12, 0.35);                       // compression thump
  noise(0.45, 'bandpass', 700, 3500, 0.3 + p * 0.3, 2.5, 0.06); // rushing water
  noise(0.12, 'highpass', 4000, 9000, 0.2, 1, 0.06);         // crack
}
function sfxSplash(p) {
  if (!actx) return;
  tone('sine', 110, 38, 0.35, 0.5);
  noise(0.9, 'lowpass', 5000, 300, 0.45 + p * 0.35);
  noise(0.6, 'bandpass', 2500, 900, 0.3, 1.5, 0.05);
  for (let i = 0; i < 5; i++) tone('sine', rand(700, 1600), rand(300, 600), 0.08, 0.05, 0.15 + i * rand(0.04, 0.09)); // drips
}
function sfxDing() { if (!actx) return; tone('triangle', 1046, 2093, 0.25, 0.15, 0.05); }

/* ======================= More sounds ======================= */
function sfxFire(p) { if (!actx) return; noise(0.5, 'bandpass', 2200, 280, 0.3 + p * 0.3, 1.2); tone('sawtooth', 220, 70, 0.3, 0.07); }
function sfxBoom(p) { if (!actx) return; noise(0.9, 'lowpass', 1400, 70, 0.45 + p * 0.4); tone('sine', 120, 35, 0.6, 0.45); }
function sfxRock(p) { if (!actx) return; noise(0.35, 'lowpass', 900, 120, 0.4 + p * 0.3); tone('sine', 90, 40, 0.3, 0.4); }
function sfxWind(p) { if (!actx) return; noise(0.45, 'bandpass', 600, 3800, 0.25 + p * 0.25, 3); noise(0.25, 'highpass', 3000, 8000, 0.1, 1, 0.05); }
function sfxHurt() { if (!actx) return; tone('square', 220, 90, 0.22, 0.12); noise(0.2, 'lowpass', 1200, 200, 0.3); }
function sfxPop() { if (!actx) return; tone('sine', 600, 120, 0.25, 0.18); noise(0.2, 'bandpass', 1500, 400, 0.15, 2); }
function sfxSelect() { if (!actx) return; tone('triangle', 660, 990, 0.09, 0.1); }
function sfxHorn() { if (!actx) return; tone('sawtooth', 196, 196, 0.6, 0.07); tone('sawtooth', 294, 294, 0.6, 0.05, 0.05); }
function sfxFizzle() { if (!actx) return; noise(0.25, 'highpass', 2000, 500, 0.15, 1); }
function sfxWin() { if (!actx) return; [523, 659, 784, 1046].forEach((f, i) => tone('triangle', f, f, 0.35, 0.12, i * 0.14)); }

