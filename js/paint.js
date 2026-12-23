/* ======================= 🖌️ The painted world: brushwork, air, sky ======================= */
// An anime film puts clean cel characters in front of painted backgrounds. So everything that is scenery goes through here: its light
// breaks up into brush dabs, its colours wander from stroke to stroke, the air between things carries the colour of the evening, the sky
// is one big painting made at start-up, and a last pass turns what is left into flat dabs of paint. Characters and spells stay sharp.
const SUN_DIR = new THREE.Vector3(0.42, 0.2, -0.88).normalize();   // low sun behind the cliffs; every place sets its own
// The same direction for every shader. A plain number array, because three.js would hand each material its own copy of a Vector3
const sunU = { value: new Float32Array(3) }, hueU = { value: new Float32Array(DUSK.hue) }, SKY_SUN = new THREE.Vector2();
function sunTo(v) { SUN_DIR.fromArray(v).normalize(); SUN_DIR.toArray(sunU.value); SKY_SUN.set(Math.atan2(SUN_DIR.x, -SUN_DIR.z), Math.asin(SUN_DIR.y)); }
sunTo(SUN_DIR.toArray()); for (const s of Object.values(THREE.ShaderLib)) { s.uniforms.uSunDir = sunU; s.uniforms.uSunHue = hueU; }
const PAINT_SHARP = 1, PAINT_BRUSHED = 0;   // written to the alpha of the picture: how much the last pass leaves a pixel alone

// tiling noise (value fbm); R = big soft shapes, G = finer detail
const noiseTex = (() => {
  const S = 128, d = new Uint8Array(S * S * 4);
  const lattice = (p) => { const a = new Float32Array(p * p).map(() => Math.random()); return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), g = (i, j) => a[((j % p + p) % p) * p + (i % p + p) % p];
    return (g(xi, yi) * (1 - u) + g(xi + 1, yi) * u) * (1 - v) + (g(xi, yi + 1) * (1 - u) + g(xi + 1, yi + 1) * u) * v; }; };
  const L = [4, 8, 16, 32].map((p) => [p, lattice(p)]), M = [8, 16, 32].map((p) => [p, lattice(p)]);
  const sum = (ls, x, y) => { let v = 0, a = 0.55, t = 0; for (const [p, f] of ls) { v += f(x * p, y * p) * a; t += a; a *= 0.5; } return clamp((v / t - 0.5) * 1.7 + 0.5, 0, 1); };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const o = (y * S + x) * 4; d[o] = sum(L, x / S, y / S) * 255; d[o + 1] = sum(M, x / S, y / S) * 255; d[o + 3] = 255; }
  const t = new THREE.DataTexture(d, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
})();

/* ---- a tile of brush dabs: which way each dab leans (r, g), how light it is (b), its bristles (a) ---- */
const brushTex = (() => {
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d', { willReadFrequently: true }), r = (a, b) => a + Math.random() * (b - a); g.fillStyle = 'rgb(128,128,128)'; g.fillRect(0, 0, S, S); g.lineCap = 'round';
  for (let i = 0; i < 2600; i++) { const big = 1 - i / 2600, a = Math.random() * 6.2832, lean = r(20, 118), L = 16 + big * 34 * Math.random(), w = 6 + big * 15 * Math.random(), x = r(0, S), y = r(0, S), th = r(-0.55, 0.55) + (Math.random() < 0.25 ? 1.3 : 0), R = 128 + Math.cos(a) * lean, G = 128 + Math.sin(a) * lean, B = r(40, 216);
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { if (x + ox < -60 || x + ox > S + 60 || y + oy < -60 || y + oy > S + 60) continue; g.save(); g.translate(x + ox, y + oy); g.rotate(th);
      for (let k = 0; k < 5; k++) { const e = (k / 4 - 0.5) * w, v = ((i * 31 + k * 17) % 13 - 6) * 3; g.strokeStyle = `rgba(${R + v | 0},${G - v | 0},${B + v * 2 | 0},0.62)`; g.lineWidth = w / 3.4; g.beginPath(); g.moveTo(-L / 2 + ((i + k * 7) % 5), e); g.quadraticCurveTo(0, e + ((i % 7) - 3), L / 2 - ((i * 3 + k * 5) % 7), e); g.stroke(); } g.restore(); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.userData.px = g.getImageData(0, 0, S, S).data; return t;
})();
// the same two textures, read on the processor
const readTex = (d, S, u, v, k, flip) => { u = (u - Math.floor(u)) * S - 0.5; v = (flip ? 1 - (v - Math.floor(v)) : v - Math.floor(v)) * S - 0.5; const x = Math.floor(u), y = Math.floor(v), a = u - x, b = v - y, q = (i, j) => d[(((j % S + S) % S) * S + (i % S + S) % S) * 4 + k] / 255; return (q(x, y) * (1 - a) + q(x + 1, y) * a) * (1 - b) + (q(x, y + 1) * (1 - a) + q(x + 1, y + 1) * a) * b; };
const noiseAt = (u, v, k) => readTex(noiseTex.image.data, 128, u, v, k, false), brushAt = (u, v, k) => readTex(brushTex.userData.px, 512, u, v, k, true);
// light falls in three steps with soft joints: the dabs do the blending
const paintRamp = (() => { const n = 32, d = new Uint8Array(n * 4), st = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }; for (let i = 0; i < n; i++) { const x = i / (n - 1), v = 0.10 + 0.34 * st(0.44, 0.52, x) + 0.56 * st(0.64, 0.74, x); d.set([v * 255, v * 255, v * 255, 255], i * 4); } const t = new THREE.DataTexture(d, n, 1); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();

/* ---- air: haze takes the light's colour towards the sun and is blue away from it, on every built-in material ---- */
const AIR_GLSL = `uniform vec3 uSunDir, uSunHue; vec3 airTint(vec3 f, vec3 dir){ float s = max(dot(normalize(dir), uSunDir), 0.0); return f * mix(vec3(0.80, 0.90, 1.10), uSunHue, s * s * s * 0.85 + s * 0.1); }`;
THREE.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\n varying float vFogDepth; varying vec3 vFogDir;\n#endif';
THREE.ShaderChunk.fog_vertex = '#ifdef USE_FOG\n vFogDepth = length(mvPosition.xyz); vFogDir = mvPosition.xyz * mat3(viewMatrix);\n#endif';
THREE.ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG\n uniform vec3 fogColor; varying float vFogDepth; varying vec3 vFogDir;\n #ifdef FOG_EXP2\n uniform float fogDensity;\n #else\n uniform float fogNear; uniform float fogFar;\n #endif\n ${AIR_GLSL}\n#endif`;
THREE.ShaderChunk.fog_fragment = '#ifdef USE_FOG\n #ifdef FOG_EXP2\n float fogFactor = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);\n #else\n float fogFactor = smoothstep(fogNear, fogFar, vFogDepth);\n #endif\n gl_FragColor.rgb = mix(gl_FragColor.rgb, airTint(fogColor, vFogDir), fogFactor);\n#endif';

// Clouds pass between the sun and the land: wide pools of blue shade drift with the wind and golden light falls between them. The pools slant with the light, so they climb the cliffs too
const CLOUD_GLSL = `{ vec2 q = (vPW.xz - vPW.y * vec2(1.6, 0.13)) * 0.0056 + uSkyT * vec2(0.0085, -0.0026); float n = textureLod(tCloud, q, 0.0).r * 0.72 + textureLod(tCloud, q * 2.9 + 0.31, 0.0).r * 0.28; vSunny = mix(vec3(0.46, 0.52, 0.78), vec3(1.16, 1.07, 0.93), smoothstep(0.40, 0.58, n)); }`;
/* ---- brushwork for any built-in lit material ----
   scale: dabs per metre; relief: how far a dab bends the light; vary: how far its colour wanders; flat: only from above (ground); quick: one look instead of three, for leaves; plain: no dabs at all, for things thinner than one;
   color: GLSL that may rewrite `c` (the paint) from `p` (world place), `n` (facing) and `b` (the dab) */
function paint(m, { scale = 0.16, relief = 0.8, vary = 0.34, flat = false, up = false, quick = false, plain = false, color = '', pars = '', glow = '', sharp = '0.0' } = {}) {
  const old = m.onBeforeCompile, key = `paint${scale}${relief}${vary}${flat}${up}${quick}${plain}${sharp}${color.length}${glow.length}${pars.length}${m.userData.paintKey || ''}`; if (m.isMeshToonMaterial) m.gradientMap = paintRamp;
  m.onBeforeCompile = (sh, r) => {
    if (old) old(sh, r); sh.uniforms.tBrush = { value: brushTex }; sh.uniforms.tPN = { value: noiseTex }; sh.uniforms.uPT = windUniform; sh.uniforms.uSkyT = windUniform; sh.uniforms.tLand = landU.map; sh.uniforms.tHigh = landU.high; sh.uniforms.tTint = landU.tint; sh.uniforms.tCloud = sh.uniforms.tPN;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vPW, vPN, vSunny; uniform sampler2D tCloud; uniform float uSkyT;`).replace('#include <fog_vertex>', `#include <fog_vertex>
      vec4 pw4 = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
      pw4 = instanceMatrix * pw4;
      #endif
      vPW = (modelMatrix * pw4).xyz; vPN = transformedNormal * mat3(viewMatrix); ${CLOUD_GLSL}`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vPW, vPN, vSunny; uniform sampler2D tBrush, tPN; uniform float uPT; vec3 gLean; vec3 gGlow;
      ${LAND_GLSL}
      ${pars}
      vec3 dab(float s){ ${flat ? 'vec3 t = texture2D(tBrush, vPW.xz * s).rgb - 0.5; gLean += vec3(t.r, 0.0, t.g); return t;' : quick ? 'vec3 t = texture2D(tBrush, vec2(vPW.x + vPW.z * 0.7, vPW.y + vPW.z * 0.35) * s).rgb - 0.5; gLean += vec3(t.r, t.g, -t.r * 0.6); return t;' : `vec3 w = pow(abs(normalize(vPN)), vec3(4.0)); w /= w.x + w.y + w.z; vec3 x = texture2D(tBrush, vPW.zy * s).rgb - 0.5, y = texture2D(tBrush, vPW.xz * s).rgb - 0.5, z = texture2D(tBrush, vPW.xy * s).rgb - 0.5;
        gLean += vec3(0.0, x.g, x.r) * w.x + vec3(y.r, 0.0, y.g) * w.y + vec3(z.r, z.g, 0.0) * w.z; return x * w.x + y * w.y + z * w.z;`} }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      gLean = vec3(0.0); gGlow = vec3(0.0); { vec3 p = vPW, n = normalize(vPN), c = diffuseColor.rgb; float b = ${plain ? '0.0' : `dab(${scale.toFixed(3)}).b + dab(${(scale * 0.31).toFixed(3)}).b * 0.8`};
      ${color}
      c *= 1.0 + b * ${(vary * 1.6).toFixed(3)}; c = mix(c, c * vec3(1.18, 1.02, 0.80), clamp(b * 1.6, 0.0, 1.0)); c = mix(c, c * vec3(0.78, 0.92, 1.22), clamp(-b * 1.6, 0.0, 1.0)); diffuseColor.rgb = max(c, 0.0); }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      normal = normalize(${up ? '(viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz' : 'normal'} + (viewMatrix * vec4(gLean, 0.0)).xyz * ${relief.toFixed(3)});`)
      .replace('#include <opaque_fragment>', `${glow} outgoingLight = outgoingLight * vSunny + gGlow * min(vSunny.g + 0.2, 1.0);\n#include <opaque_fragment>`)
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>\n gl_FragColor.a = max(${sharp}, smoothstep(30.0, 7.0, vFogDepth) * 0.64);`);
  };
  m.customProgramCacheKey = () => key; m.userData.painted = true; return m;
}
// a loaded model's material as cel paint, keeping its picture and its cut-out leaves
function toonOf(src) { const m = new THREE.MeshToonMaterial({ map: src.map || null, color: src.color ? src.color.clone() : 0xffffff, side: src.side, alphaTest: src.alphaTest || (src.transparent ? 0.5 : 0), vertexColors: src.vertexColors, gradientMap: paintRamp }); m.name = src.name; return m; }

/* ---- the sky: one large painting of an evening after rain, made once ---- */
const SKY_W = QUALITY === 'high' ? 4096 : 2048, skyRT = new THREE.WebGLRenderTarget(SKY_W, SKY_W / 4, { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping, generateMipmaps: false });
// what a place writes for its sky: sky(p), from a direction (turn, height) to a colour
const EVENING_SKY = `// one bank of cloud: towers of cauliflower on a flat base. Positive inside.
    float bank(vec2 p, float seed, float base, float tall, float f){ float t = pow(n1(p.x * f + seed) * 0.7 + n1(p.x * f * 2.3 + seed * 3.0) * 0.3, 1.7) * tall + 0.03, y = (p.y - base) / t; return billow(vec2(p.x, p.y * 1.25) * (5.2 / (0.35 + tall * 1.6)) + seed) * 1.15 - 0.42 - 0.62 * pow(max(y, 0.0), 1.25) - 5.0 * max(-y, 0.0); }
    vec3 sky(vec2 p){
      vec2 q = p; vec3 b = texture2D(tB, p * vec2(1.6, 2.2)).rgb - 0.5, b2 = texture2D(tB, p * vec2(5.5, 7.0) + 0.3).rgb - 0.5;
      p += b.rg * 0.030 + b2.rg * 0.010;                                                                 // every dab takes its colour from one place
      vec2 ds = vec2(p.x - uSun.x, p.y - uSun.y); ds.x = mod(ds.x + 3.14159, 6.28318) - 3.14159; float sd = length(ds * vec2(0.8, 1.35)), near = exp(-sd * sd * 1.5), h = p.y;
      vec3 zen = vec3(0.022, 0.045, 0.200), up = vec3(0.070, 0.120, 0.420), mid = mix(vec3(0.200, 0.235, 0.560), vec3(0.62, 0.36, 0.52), near), hor = mix(vec3(0.42, 0.40, 0.66), vec3(1.55, 0.78, 0.40), near);
      vec3 c = mix(hor, mid, smoothstep(0.0, 0.26, h)); c = mix(c, up, smoothstep(0.16, 0.62, h)); c = mix(c, zen, smoothstep(0.5, 1.3, h)); c *= 1.0 + b.b * 0.16;
      { vec2 s = q * vec2(cos(q.y), 1.0) * 95.0, i = floor(s); vec2 r = h2(i); float d = length(fract(s) - 0.2 - 0.6 * r), k = step(0.90, h2(i + 3.3).x); c += vec3(0.8, 0.88, 1.0) * k * smoothstep(0.11, 0.02, d) * smoothstep(0.45, 0.9, h) * (0.4 + 1.4 * h2(i + 9.1).y); }   // first stars
      float ci = soft(vec2(p.x * 1.6 + p.y * 1.2, p.y * 9.0 - p.x * 1.4)); c = mix(c, mix(vec3(0.42, 0.38, 0.72), vec3(1.25, 0.70, 0.58), near), smoothstep(0.52, 0.78, ci) * smoothstep(0.22, 0.5, h) * smoothstep(1.35, 0.7, h) * 0.6);                                  // mares' tails
      vec2 L = normalize(-ds * vec2(1.0, 1.0) + vec2(0.0, 0.10));
      for (int i = 0; i < 5; i++) { float k = float(i) / 4.0, sc = 1.0 - k * 0.55, seed = 3.0 + float(i) * 11.3, base = 0.115 - k * 0.085, tall = mix(0.66, 0.16, k), f = mix(0.75, 2.2, k); float d = bank(p, seed, base, tall, f); if (d < 0.0) continue;   // from the great towers at the back to low scud in front
        float e = 0.028 * sc, lit = d - bank(p + L * e, seed, base, tall, f), lt = d - bank(p + vec2(0.0, e), seed, base, tall, f), y = clamp((p.y - base) / tall, 0.0, 1.0); float t = 0.40 + lit * 2.3 + lt * 0.8 + y * 0.34 - 0.10 + b.b * 0.26 + b2.b * 0.18;
        vec3 sh = mix(vec3(0.115, 0.125, 0.375), vec3(0.32, 0.19, 0.40), near), md = mix(vec3(0.27, 0.27, 0.60), vec3(0.78, 0.42, 0.50), near), li = mix(vec3(0.66, 0.56, 0.84), vec3(1.42, 0.86, 0.62), near), hi = mix(vec3(1.05, 0.88, 0.98), vec3(2.10, 1.45, 0.92), near);
        vec3 k3 = mix(sh, md, smoothstep(0.24, 0.36, t)); k3 = mix(k3, li, smoothstep(0.52, 0.64, t)); k3 = mix(k3, hi, smoothstep(0.84, 0.96, t)); k3 = mix(k3, hor, 0.42 * (1.0 - y) * (1.0 - k) + 0.12); k3 = mix(k3, hi, near * (1.0 - smoothstep(0.0, 0.07, d)) * 0.8);                             // the edge that faces the sun catches fire
        c = mix(c, k3, smoothstep(0.0, 0.018, d)); }
      for (int i = 0; i < 3; i++) { float k = float(i), f = 1.7 + k * 1.1, x = p.x * f + 5.0 + k * 9.0, r = 0.0, a = 0.5, s = 0.0, x2 = x; for (int j = 0; j < 6; j++) { float v = 1.0 - abs(n1(x2) * 2.0 - 1.0); r += v * a; s += (n1(x2 + 0.10) - n1(x2 - 0.10)) * a * 2.0; x2 = x2 * 2.1 + 3.7; a *= 0.5; }
        float top = 0.045 + r * (0.200 - k * 0.055) - k * 0.012; if (p.y > top) continue; float dep = (top - p.y) / 0.16, face = s * sign(ds.x) * 1.4 + b.b * 0.9 + b2.b * 0.6 + sin(p.y * 90.0 + x * 7.0) * 0.12; vec3 far = mix(hor, mix(vec3(0.17, 0.20, 0.47), vec3(0.42, 0.24, 0.42), near), 0.48 + k * 0.17), rock = mix(far * 0.74, far * 1.28 + vec3(0.05, 0.02, 0.0), smoothstep(-0.1, 0.35, face)); rock = mix(rock, mix(vec3(0.62, 0.62, 0.92), vec3(1.5, 0.95, 0.75), near), smoothstep(0.08, 0.3, face + 0.12 - dep * 0.55) * step(k, 1.5) * 0.6); c = mix(rock, hor, smoothstep(0.35, 1.35, dep) * 0.85); }   // ridges beyond the valley, snow on the lit faces
      return c; }`;
function paintSky(sky = EVENING_SKY) {
  const mat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tB: { value: brushTex }, uSun: { value: SKY_SUN } }, vertexShader: fsVS, fragmentShader: `
    uniform sampler2D tB; uniform vec2 uSun; varying vec2 vUv;
    vec2 h2(vec2 p){ p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return fract(sin(p) * 43758.5453); }
    float h1(float n){ return fract(sin(n * 91.17) * 43758.5453); } float n1(float x){ float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h1(i), h1(i + 1.0), f); }
    float puffsAt(vec2 p){ vec2 i = floor(p), f = fract(p); float d = 8.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)); d = min(d, length(g + 0.15 + 0.7 * h2(i + g) - f)); } return 1.0 - min(d, 1.0); }
    float billow(vec2 p){ float s = 0.0, a = 0.56; for (int i = 0; i < 5; i++) { s += a * puffsAt(p); p = p * 2.07 + 13.7; a *= 0.5; } return s; }
    float soft(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { vec2 q = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); s += a * mix(mix(h2(q).x, h2(q + vec2(1, 0)).x, f.x), mix(h2(q + vec2(0, 1)).x, h2(q + vec2(1, 1)).x, f.x), f.y); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
    ${sky}
    void main(){ vec2 p = vec2((vUv.x - 0.5) * 6.28318, vUv.y * vUv.y * 1.5708); vec3 c = sky(p); if (p.x > 2.5) c = mix(c, sky(p - vec2(6.28318, 0.0)), smoothstep(2.6, 3.14, p.x));   // the two ends of the painting melt together
      gl_FragColor = vec4(c, 1.0); }` });
  fsPass(mat, skyRT); renderer.setRenderTarget(null); mat.dispose();
}

/* ---- the last pass over the scenery: small patches settle into single dabs, and light streams in from the sun ---- */
const paintRT = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
const PAINT_S = 0.58, PAINT_R = QUALITY === 'high' ? 3 : 2, daubMat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: fsVS, uniforms: { tScene: { value: rt.texture }, tDepth: { value: rt.depthTexture }, uPx: { value: new THREE.Vector2() }, uSun: { value: new THREE.Vector3() }, uAspect: { value: 1 }, tN: { value: noiseTex }, uT: { value: 0 } },
  fragmentShader: `uniform sampler2D tScene, tDepth, tN; uniform vec2 uPx; uniform vec3 uSun; uniform float uAspect, uT; varying vec2 vUv;
    void main(){ vec4 here = texture2D(tScene, vUv); vec3 o = here.rgb; float W = 1.0;
      if (here.a < 0.60) { vec3 m[4], s[4]; for (int i = 0; i < 4; i++) { m[i] = vec3(0.0); s[i] = vec3(0.0); }   // close things and characters keep their own lines: no work is spent on them
      for (int y = -${PAINT_R}; y <= ${PAINT_R}; y++) for (int x = -${PAINT_R}; x <= ${PAINT_R}; x++) { vec3 c = min(texture2D(tScene, vUv + vec2(float(x), float(y)) * uPx).rgb, vec3(5.0)), c2 = c * c; if (x <= 0 && y <= 0) { m[0] += c; s[0] += c2; } if (x >= 0 && y <= 0) { m[1] += c; s[1] += c2; } if (x <= 0 && y >= 0) { m[2] += c; s[2] += c2; } if (x >= 0 && y >= 0) { m[3] += c; s[3] += c2; } }
      float N = ${((PAINT_R + 1) ** 2).toFixed(1)}; o = vec3(0.0); W = 0.0; for (int i = 0; i < 4; i++) { m[i] /= N; vec3 v = abs(s[i] / N - m[i] * m[i]); float w = 1.0 / (1.0 + pow(400.0 * (v.r + v.g + v.b) / (0.02 + dot(m[i], m[i])), 4.0)) + 1e-5; o += m[i] * w; W += w; } }
      float ray = 0.0; if (uSun.z > 0.0) { vec2 d = (uSun.xy - vUv) / 9.0; float j = fract(sin(dot(gl_FragCoord.xy, vec2(12.99, 78.23))) * 43758.5); for (int i = 0; i < 8; i++) ray += step(0.99995, texture2D(tDepth, vUv + d * (float(i) + j)).x); vec2 e = uSun.xy - vUv; e.x *= uAspect; float an = atan(e.y, e.x); ray *= uSun.z / 8.0 * exp(-dot(e, e) * 1.3) * (0.55 + 1.1 * smoothstep(0.38, 0.66, texture2D(tN, vec2(an * 0.3183099, uT * 0.006)).g * 0.6 + texture2D(tN, vec2(an * 0.9549297, uT * 0.011 + 0.5)).r * 0.4)); }
      gl_FragColor = vec4(o / W, ray); }` });
const _sunP = new THREE.Vector3();
function renderDaubs() {
  daubMat.uniforms.uT.value = windUniform.value;
  daubMat.uniforms.uPx.value.set(1.2 * PAINT_S / paintRT.width, 1.2 * PAINT_S / paintRT.height); daubMat.uniforms.uAspect.value = innerWidth / innerHeight;
  _sunP.copy(SUN_DIR).multiplyScalar(500).add(camera.position).project(camera); const on = _sunP.z < 1 && Math.abs(_sunP.x) < 1.5 && Math.abs(_sunP.y) < 1.5; daubMat.uniforms.uSun.value.set(_sunP.x * 0.5 + 0.5, _sunP.y * 0.5 + 0.5, on ? 1 : 0); fsPass(daubMat, paintRT);
}
post.uniforms.tPaint.value = paintRT.texture; post.userData.size = (w, h) => paintRT.setSize(Math.max(1, Math.floor(w * PAINT_S)), Math.max(1, Math.floor(h * PAINT_S))); resize();
paintSky();
