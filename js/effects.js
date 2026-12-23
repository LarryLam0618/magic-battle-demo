/* ======================= Particles ======================= */
class Particles {
  constructor(max, parent, blending = THREE.AdditiveBlending) {
    this.max = max; this.i = 0;
    const F = (n) => new Float32Array(max * n);
    Object.assign(this, { pos: F(3), col: F(3), size: F(1), alpha: F(1), vel: F(3), c0: F(3), c1: F(3),
      life: F(1), maxLife: F(1), s0: F(1), grav: F(1), drag: F(1), grow: F(1), amax: F(1) });
    const g = new THREE.BufferGeometry();
    const attr = (arr, n) => new THREE.BufferAttribute(arr, n).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', attr(this.pos, 3)); g.setAttribute('pcolor', attr(this.col, 3));
    g.setAttribute('psize', attr(this.size, 1)); g.setAttribute('palpha', attr(this.alpha, 1));
    this.geo = g;
    this.mat = new THREE.ShaderMaterial({
      uniforms: { uScale: { value: 1 } }, transparent: true, depthWrite: false, blending,
      vertexShader: `attribute vec3 pcolor; attribute float psize; attribute float palpha; uniform float uScale;
        varying vec3 vC; varying float vA;
        void main(){ vec4 mv = modelViewMatrix * vec4(position,1.); gl_PointSize = psize * uScale / max(-mv.z, 0.01);
          gl_Position = projectionMatrix * mv; vC = pcolor; vA = palpha; }`,
      fragmentShader: `varying vec3 vC; varying float vA;
        void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d); a *= a;
          if (vA * a < 0.003) discard; gl_FragColor = vec4(vC, a * vA); }`
    });
    this.points = new THREE.Points(g, this.mat);
    this.points.frustumCulled = false; this.points.renderOrder = 6;
    parent.add(this.points);
  }
  spawn(x, y, z, vx, vy, vz, life, size, c0, c1, grav = 0, drag = 0, grow = 0, amax = 1) {
    const i = this.i; this.i = (this.i + 1) % this.max; const k = i * 3;
    this.pos[k] = x; this.pos[k + 1] = y; this.pos[k + 2] = z;
    this.vel[k] = vx; this.vel[k + 1] = vy; this.vel[k + 2] = vz;
    this.c0[k] = c0.r; this.c0[k + 1] = c0.g; this.c0[k + 2] = c0.b;
    this.c1[k] = c1.r; this.c1[k + 1] = c1.g; this.c1[k + 2] = c1.b;
    this.life[i] = this.maxLife[i] = life; this.s0[i] = size; this.grav[i] = grav; this.drag[i] = drag;
    this.grow[i] = grow; this.amax[i] = amax;
  }
  update(dt) {
    this.mat.uniforms.uScale.value = innerHeight * renderer.getPixelRatio() * 0.55;
    if (dt <= 0) return;
    for (let i = 0; i < this.max; i++) {
      if (this.life[i] <= 0) { if (this.alpha[i] !== 0) { this.alpha[i] = 0; this.size[i] = 0; } continue; }
      this.life[i] -= dt;
      const k = i * 3, t = Math.max(this.life[i], 0) / this.maxLife[i], dr = Math.exp(-this.drag[i] * dt);
      this.vel[k] *= dr; this.vel[k + 1] = this.vel[k + 1] * dr + this.grav[i] * dt; this.vel[k + 2] *= dr;
      this.pos[k] += this.vel[k] * dt; this.pos[k + 1] += this.vel[k + 1] * dt; this.pos[k + 2] += this.vel[k + 2] * dt;
      if (this.grav[i] < -3 && this.pos[k + 1] < 0.02 && this.parentIsWorld) { this.life[i] = 0; continue; }
      for (let j = 0; j < 3; j++) this.col[k + j] = this.c1[k + j] + (this.c0[k + j] - this.c1[k + j]) * t;
      this.alpha[i] = Math.min(1, t * 1.6, (1 - t) * 12) * this.amax[i];
      this.size[i] = this.grow[i] > 0 ? this.s0[i] * (1 + this.grow[i] * (1 - t)) : this.s0[i] * (0.35 + 0.65 * t);
    }
    for (const n of ['position', 'pcolor', 'psize', 'palpha']) this.geo.attributes[n].needsUpdate = true;
  }
}
const worldFX = new Particles(7000, scene); worldFX.parentIsWorld = true;
const mistFX = new Particles(600, scene, THREE.NormalBlending); mistFX.points.renderOrder = 7;
const C = (h) => new THREE.Color(h);
const COL = { white: C(0xf2fdff), foam: C(0xc8f3ff), cyan: C(0x5fd4ff), blue: C(0x1f78ff), deep: C(0x0a2a8a), mist: C(0xe8f6ff), mana: C(0x8fe9ff) };

/* ======================= Lights pool ======================= */
const lightPool = [];
for (let i = 0; i < 4; i++) { const l = new THREE.PointLight(0x5fd0ff, 0, 16, 2); l.userData.busy = false; scene.add(l); lightPool.push(l); }
const getLight = () => { const l = lightPool.find((x) => !x.userData.busy); if (l) { l.userData.busy = true; l.distance = 16; } return l; };
const freeLight = (l) => { if (l) { l.intensity = 0; l.userData.busy = false; } };
const flashes = [];
function flash(pos, I, dur, color = 0x5fd0ff, reach = 16) { let l = getLight(); if (!l) { if (reach < 30) return; const f = flashes.shift(); if (!f) return; l = f.l; } l.distance = reach; l.color.set(color); l.position.copy(pos); I *= place.now.glare ?? 1; l.intensity = I; flashes.push({ l, t: 0, dur, I }); }   // white ground throws back so much light that a place may ask for less

const ballGeo = new THREE.SphereGeometry(1, 24, 16);

/* ======================= Magic circle texture ======================= */
function magicCircleTexture() {
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
  g.translate(S / 2, S / 2); g.strokeStyle = '#c8f6ff'; g.fillStyle = '#c8f6ff';
  g.shadowColor = '#4fc8ff'; g.shadowBlur = 10;
  const ring = (r, w) => { g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke(); };
  ring(248, 4); ring(232, 2); ring(178, 3); ring(120, 2); ring(60, 2);
  for (let i = 0; i < 72; i++) {   // ticks
    const a = i / 72 * Math.PI * 2, l = i % 6 === 0 ? 14 : 6;
    g.lineWidth = 2; g.beginPath(); g.moveTo(Math.cos(a) * 232, Math.sin(a) * 232); g.lineTo(Math.cos(a) * (232 - l), Math.sin(a) * (232 - l)); g.stroke();
  }
  for (let k = 0; k < 2; k++) {    // hexagram
    g.lineWidth = 3; g.beginPath();
    for (let i = 0; i <= 3; i++) { const a = -Math.PI / 2 + k * Math.PI + i * Math.PI * 2 / 3; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 178, Math.sin(a) * 178); }
    g.stroke();
  }
  for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + i * Math.PI / 3; g.beginPath(); g.arc(Math.cos(a) * 178, Math.sin(a) * 178, 12, 0, Math.PI * 2); g.lineWidth = 2; g.stroke(); }
  for (let i = 0; i < 28; i++) {   // invented rune glyphs
    const a = i / 28 * Math.PI * 2; g.save(); g.rotate(a); g.translate(0, -205); g.lineWidth = 2.2; g.beginPath();
    const n = 2 + (i * 7) % 3;
    for (let s = 0; s < n; s++) { const x0 = ((i * 13 + s * 5) % 11 - 5), y0 = ((i * 3 + s * 7) % 9 - 4) * 1.4; g.moveTo(x0, y0 - 6); g.lineTo(-x0 * 0.6, y0 + 6); }
    g.stroke(); g.restore();
  }
  g.lineWidth = 2; g.beginPath();
  for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI * 2; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 120, Math.sin(a) * 120); }
  g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const circleTex = magicCircleTexture();
const makeCircleMat = () => new THREE.MeshBasicMaterial({ map: circleTex, color: 0x7fdcff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });

/* ======================= Magic hand (camera-attached) ======================= */
const handRoot = new THREE.Group();
const HAND_BASE = new THREE.Vector3(0.5, -0.46, -0.9);
handRoot.position.copy(HAND_BASE);
camera.add(handRoot);
const handPivot = new THREE.Group();
handPivot.rotation.set(-1.05, -0.45, 0.35);
handRoot.add(handPivot);

// warm anime skin (peachy ivory) with hard 3-step toon shading
const toonRamp = (() => {
  const d = new Uint8Array([70, 70, 70, 255, 140, 140, 140, 255, 190, 190, 190, 255]);   // shadow / mid / lit
  const t = new THREE.DataTexture(d, 3, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t;
})();
const skin = new THREE.MeshToonMaterial({ color: 0xf2b294, gradientMap: toonRamp, emissive: 0x5a2010, emissiveIntensity: 0.2 });
const sleeveMat = new THREE.MeshStandardMaterial({ color: 0x2a3d6e, roughness: 0.8 });
const runeMat = new THREE.MeshBasicMaterial({ color: 0x5fd4ff });
const palmMesh = new THREE.Mesh(new THREE.SphereGeometry(0.07, 20, 14), skin);
palmMesh.scale.set(1, 1.12, 0.4); palmMesh.position.y = 0.075; handPivot.add(palmMesh);
const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.075, 0.4, 16), sleeveMat); sleeve.position.y = -0.2; handPivot.add(sleeve);
const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.009, 8, 32), runeMat); cuff.rotation.x = Math.PI / 2; cuff.position.y = -0.005; handPivot.add(cuff);
handPivot.add(new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.05, 0.05, 14), skin));

function makeFinger(x, y, len1, len2, r) {
  const j0 = new THREE.Group(); j0.position.set(x, y, 0);
  const s1 = new THREE.Mesh(new THREE.CapsuleGeometry(r, len1, 4, 10), skin); s1.position.y = len1 / 2; j0.add(s1);
  const j1 = new THREE.Group(); j1.position.y = len1; j0.add(j1);
  const s2 = new THREE.Mesh(new THREE.CapsuleGeometry(r * 0.9, len2, 4, 10), skin); s2.position.y = len2 / 2; j1.add(s2);
  handPivot.add(j0);
  return { j0, j1 };
}
const fingers = [
  makeFinger(0.045, 0.145, 0.048, 0.042, 0.0125), makeFinger(0.015, 0.155, 0.054, 0.048, 0.013),
  makeFinger(-0.015, 0.15, 0.05, 0.044, 0.0125), makeFinger(-0.044, 0.135, 0.04, 0.034, 0.011),
];
fingers.forEach((f, i) => { f.j0.rotation.z = (i - 1.5) * -0.08; });
const thumb = makeFinger(0.06, 0.035, 0.045, 0.038, 0.0145); thumb.j0.rotation.z = -0.85;
const PROC_PARTS = [...handPivot.children];   // the procedural hand meshes (hidden when a VRM character is used)

// ball hovers clearly in front of the palm (along the palm normal), separate from the hand
const ORB_POS = new THREE.Vector3(0, 0.1, 0.27);
const orb = new THREE.Group(); orb.position.copy(ORB_POS); handPivot.add(orb);
// light between ball and palm so the ball "lights up" the hand
const handLight = new THREE.PointLight(0x4fc8ff, 0, 0.6, 2); handLight.position.set(0, 0.09, 0.13); handPivot.add(handLight);
// soft blue glow decal on the palm
const palmGlowTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(60,170,255,0.9)'); gr.addColorStop(0.4, 'rgba(20,110,255,0.5)'); gr.addColorStop(1, 'rgba(0,60,200,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
})();
const palmGlow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1),
  new THREE.MeshBasicMaterial({ map: palmGlowTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
palmGlow.position.set(0, 0.08, 0.03); palmGlow.scale.setScalar(0.2); palmGlow.renderOrder = 4; handPivot.add(palmGlow);
const handFX = new Particles(900, handPivot);

