/* ======================= 🏔️ The third place: a mountain of snow and ink, at first light, while it snows ======================= */
// 雪墨峰. An inkstone as wide as a square lies on the mountain top, frozen over. Above the clouds hangs a character that somebody began to
// write and left: the strokes that are missing are only traced in red, the way children are given them to follow. Everything here is paper
// white, ink black or vermilion, so a stroke of the hero's blade is the strongest thing in the picture. The snow is kept darker than
// it looks: light can only shine on something that is not white already.
// Every shape is made here. Nothing is downloaded.
const PK = { cx: 0, cz: -8, hx: 19, hz: 23, r: 8, glyph: { x: 21, y: 34, z: -108, h: 45 } };   // the frozen pool (middle, half size, round corners); where the great character hangs, and how tall it is
function poolD(x, z) { const a = Math.abs(x - PK.cx) - PK.hx + PK.r, b = Math.abs(z - PK.cz) - PK.hz + PK.r; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - PK.r; }
// ice, a low rim of stone, then drifts that climb to a ridge on either side. In front the mountain simply ends
function peakH(x, z) {
  const d = poolD(x, z); if (d <= 0) return 0;
  const n = vnoise(x * 0.11 + 30, z * 0.11 + 8), rr = 1 - Math.abs(vnoise(x * 0.045 + 3, z * 0.05 + 11) * 2 - 1);
  const h = 0.34 * sst(d, 0, 0.5) + sst(d, 1.3, 12) * (0.30 + 0.95 * n) + sst(Math.abs(x), 25, 66) * (7 + 17 * rr) + sst(z, 24, 70) * (5 + 9 * n), k = sst(-z, 51 + 5 * vnoise(x * 0.09, 3.3), 63);
  return h * (1 - k) - 34 * k;
}

const PAPER_SKY = `vec3 sky(vec2 p){
      vec2 q = p; vec3 b = texture2D(tB, p * vec2(1.6, 2.2)).rgb - 0.5, b2 = texture2D(tB, p * vec2(5.5, 7.0) + 0.3).rgb - 0.5; p += b.rg * 0.022 + b2.rg * 0.008;
      vec2 ds = p - uSun; ds.x = mod(ds.x + 3.14159, 6.28318) - 3.14159; vec2 dm = q - uSun; dm.x = (mod(dm.x + 3.14159, 6.28318) - 3.14159) * cos(uSun.y); float sd = length(ds), md = length(dm), wide = exp(-sd * 1.5), h = p.y;
      vec3 zen = vec3(0.260, 0.315, 0.430), up = vec3(0.420, 0.465, 0.560), mid = vec3(0.575, 0.595, 0.640), hor = vec3(0.680, 0.655, 0.660);
      vec3 c = mix(hor, mid, smoothstep(0.0, 0.24, h)); c = mix(c, up, smoothstep(0.18, 0.62, h)); c = mix(c, zen, smoothstep(0.55, 1.35, h)); c = mix(c, vec3(0.860, 0.600, 0.500), wide * 0.62 * smoothstep(1.0, 0.1, h)); c *= 1.0 + b.b * 0.10;
      float w1 = soft(vec2(p.x * 1.5 + p.y * 0.8, p.y * 5.0 - p.x * 0.5) + 3.0), w2 = soft(vec2(p.x * 3.4 - p.y, p.y * 12.0) + 9.0), wash = smoothstep(0.44, 0.70, w1 * 0.7 + w2 * 0.3 + b2.b * 0.05) * smoothstep(0.12, 0.42, h); c = mix(c, c * vec3(0.60, 0.65, 0.78), wash * 0.72);
      c = mix(c, vec3(0.790, 0.775, 0.785), smoothstep(0.52, 0.74, soft(vec2(p.x * 1.9 - p.y * 0.7, p.y * 7.0) + 21.0)) * smoothstep(0.08, 0.3, h) * smoothstep(1.2, 0.6, h) * 0.55);
      float R = 0.108, rough = (soft(dm * 46.0 + 7.0) - 0.5) * 0.010, disc = smoothstep(R + 0.0025, R - 0.0025, md + rough); vec3 red = mix(vec3(1.080, 0.150, 0.075), vec3(0.820, 0.062, 0.040), smoothstep(R, -R, dm.y + b.b * 0.05)) * (0.94 + b2.b * 0.30);
      float veil = smoothstep(0.50, 0.70, soft(vec2(p.x * 2.4, p.y * 19.0) + 5.0)) * smoothstep(R * 0.55, -R, dm.y); c += vec3(0.300, 0.085, 0.050) * exp(-max(md - R, 0.0) * 8.0) * 0.55; c = mix(c, red, disc * (1.0 - veil * 0.75));
      vec3 mist = mix(hor, vec3(0.880, 0.660, 0.575), wide * 0.75);
      for (int i = 0; i < 5; i++) { float k = float(i), f = 1.05 + k * 0.62, x = p.x * f + 3.0 + k * 7.7, r = 0.0, a = 0.5, s = 0.0, x2 = x; for (int j = 0; j < 7; j++) { float v = 1.0 - abs(n1(x2) * 2.0 - 1.0); r += v * v * a; s += (n1(x2 + 0.08) - n1(x2 - 0.08)) * a * 2.0; x2 = x2 * 2.13 + 3.7; a *= 0.5; }
        float top = 0.055 + r * (0.420 - k * 0.062) * (0.55 + 0.75 * n1(p.x * 0.8 + k * 5.1)) - k * 0.016; if (p.y > top) continue; float dep = (top - p.y) / (0.21 - k * 0.018);
        float st = soft(vec2(p.x * 34.0 + p.y * 9.0 * sign(s), p.y * 9.0) + k * 9.0), face = s * 2.2 + (st - 0.5) * 1.7 + b2.b * 0.5; vec3 ink = mix(mix(hor, vec3(0.260, 0.285, 0.360), 0.40), vec3(0.165, 0.180, 0.235), k / 4.0), far = mix(ink, mix(vec3(0.600, 0.630, 0.700), mist, 0.4), smoothstep(-0.10, 0.45, face) * (0.72 - k * 0.05));
        far = mix(ink * 0.8, far, smoothstep(0.0, 0.035, top - p.y + (st - 0.5) * 0.02)); c = mix(far, mist, smoothstep(0.05, 1.0, dep + b.b * 0.25)); }
      c = mix(c, mist, smoothstep(0.070, 0.015, p.y + b.b * 0.02)); return c; }`;

const PEAK = newPlace('peak', { name: '雪墨峰', sun: [0.118, 0.345, -0.93], ground: peakH, sky: PAPER_SKY,
  light: [24, 30, -30], hue: [1.34, 1.04, 0.92], halo: [1.0, 0.45, 0.32], lobes: [0, 0.10, 0.05], beams: [0.30, 0.17, 0.12], rim: 0xffa88c, dim: 1, moonAt: [0.118, 0.345, -0.93], arc: 36, mirror: true, glare: 0.42,
  air: { top: C(0x4a5c86), mid: C(0x98a6c4), hor: C(0xc4c4d2), fog: C(0xbcc2d4), hemiSky: C(0xc8d2f0), hemiGround: C(0x9094ac), hemiI: 1.75, sun: C(0xffdcc4), sunI: 3.5, waterSky: new THREE.Color(1, 1, 1) },
  dust: () => SMOKE.snow, rock: { lit: 0xb8bfce, mid: 0x5c6274, sh: 0x1c1f2c, edge: 0xf2f5fc, top: 0xe6ecf8 }, scraps: [[0.66, 0.70, 0.78], [0.022, 0.022, 0.034], [0.62, 0.070, 0.040]],
  waves: [
    { list: [['orc', 4], ['slime', 4]], label: '鎧鬼 ×4・墨爪 ×4', hint: '白雪上面嘅黑影最易睇到，弱點：🪨 土' },
    { list: [['stele', 2], ['ghost', 4]], label: '負碑 ×2・鴉面 ×4', hint: '負碑塊石碑擋住正面：打爛佢，或者繞去後面。弱點：💧 水' },
    { list: [['dragon', 4], ['orc', 2], ['stele', 1]], label: '墨蛟 ×4・鎧鬼 ×2・負碑', hint: '墨蛟會衝撞，弱點：💧 水' },
    { list: [['stele', 2], ['orc', 3], ['ghost', 4], ['dragon', 3]], label: '混合大軍', hint: '睇住佢哋身上發光嘅顏色' },
    { list: [['yeti', 1], ['orc', 2], ['ghost', 3]], label: '頭目：霜骸王', hint: '弱點：🔥 火・射落佢擲嚟嘅冰塊！血剩一半會起暴風雪', boss: true },
    { list: [], emp: true, label: '風停咗……', hint: '雪定咗喺半空。雲海下面，有嘢醒緊' },
  ] });
SMOKE.snow = { lit: C(0xf2f6ff), sh: C(0x93a9d0), hot: hdr(0xffd0b0, 1) };

/* ---- what the mountain is painted with. Kinds: 0 rock · 2 lacquered wood · 3 roof tiles · 4 bark · 5 the inkstone ----
   Rock is drawn as in an ink painting: hard strokes that follow the fall of the stone, bare paper between them, snow wherever it can lie, and feet that are lost in cloud */
const ROCK_INK = `vec2 rw = texture2D(tPN, p.xz * 0.021 + p.y * 0.013).rg - 0.5; float s1 = texture2D(tPN, vec2((p.x * 0.8 + p.z * 0.6) * 0.050 + rw.x * 0.35 + sd, p.y * 0.018 + rw.y * 0.3)).g, s2 = texture2D(tPN, vec2((p.x - p.z) * 0.15 + rw.y * 0.4, p.y * 0.050 + sd)).g;
    float ink = smoothstep(0.46, 0.57, s1 * 0.62 + s2 * 0.38 + b * 0.30 + hi * 0.10); float out_ = 1.0 - abs(dot(n, normalize(cameraPosition - p))); ink = max(ink, smoothstep(0.62, 0.86, out_ + b * 0.25)); c = mix(vec3(0.285, 0.300, 0.350), vec3(0.026, 0.029, 0.044), ink * 0.96); c = mix(c, vec3(0.008, 0.009, 0.016), smoothstep(0.54, 0.64, s2 + b * 0.32) * 0.85); c *= 1.0 - 0.62 * smoothstep(52.0, 90.0, distance(p, cameraPosition)); snow = smoothstep(0.40, 0.62, n.y + b * 0.50 + (s2 - 0.5) * 0.6);`;
const CLOUDED = `{ float m = smoothstep(9.0, -8.0, p.y + (texture2D(tPN, p.xz * 0.012 + p.y * 0.01).r - 0.5) * 16.0) * smoothstep(-49.0, -60.0, p.z); c *= 1.0 - m; gGlow = gGlow * (1.0 - m) + airTint(fogColor, p - cameraPosition) * 1.02 * m; }`;
const SNOW_RGB = 'mix(vec3(0.465, 0.520, 0.640), vec3(0.630, 0.650, 0.705), smoothstep(-0.30, 0.25, b))';
const peakMat = (() => {
  const m = withTown(paint(toon(0xffffff, { side: THREE.DoubleSide, vertexColors: true }), { scale: 0.22, relief: 0.6, vary: 0.26, pars: 'varying vec4 vT; uniform float uLampK;', color: `float kd = vT.z, sd = vT.w, snow = 0.0, hi = 0.0; vec2 q = vT.xy;
    if (kd < 0.5) { hi = q.y - 0.4; ${ROCK_INK} }
    else if (kd < 2.5) { c *= 0.75 + b * 0.6; snow = smoothstep(0.72, 0.90, n.y + b * 0.2); }
    else if (kd < 3.5) { float r = abs(fract(q.x / 0.36) - 0.5) * 2.0; c *= 0.5 + 0.8 * r; snow = smoothstep(0.30, 0.44, n.y + b * 0.30 + (texture2D(tPN, p.xz * 0.21).g - 0.5) * 0.35) * (0.86 + 0.14 * r); }
    else if (kd < 4.5) { float g = texture2D(tPN, vec2((p.x + p.z) * 0.55, p.y * 0.12)).g; c = mix(vec3(0.020, 0.018, 0.026), vec3(0.120, 0.105, 0.115), smoothstep(0.40, 0.70, g + b * 0.5)); snow = smoothstep(0.35, 0.60, n.y + b * 0.4); }
    else { float g = texture2D(tPN, p.xz * 0.16 + p.y * 0.2).g; c = mix(vec3(0.026, 0.028, 0.040), vec3(0.090, 0.096, 0.122), smoothstep(0.30, 0.70, g + b * 0.6)); float ln = smoothstep(0.045, 0.025, abs(q.y - 0.36)) + smoothstep(0.030, 0.015, abs(q.y - 0.48)); c = mix(c, vec3(0.330, 0.345, 0.390), ln * step(0.2, q.y) * 0.75); snow = smoothstep(0.53, 0.60, texture2D(tPN, p.xz * 0.085 + 0.4).g + b * 0.12) * smoothstep(0.6, 0.9, n.y); }
    c = mix(c, ${SNOW_RGB}, snow); c *= 1.0 - land(p.xz).r * smoothstep(1.4, 0.0, p.y - landH(p.xz)) * 0.5; ${CLOUDED}` }));
  const o = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { o(sh, r); sh.vertexShader = 'attribute vec4 aT; varying vec4 vT;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vT = aT;'); }; return m;
})();
// wind has combed the snow into ripples; where it is too steep to lie, the rock shows
const snowMat = paint(toon(0xffffff), { scale: 0.10, relief: 0.26, vary: 0.13, flat: true, pars: 'float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }', color: `float sd = 0.37, hi = 0.0, snow = 1.0; float D = distance(p, cameraPosition), rp = texture2D(tPN, vec2(p.x * 0.050 + p.z * 0.020, p.z * 0.34 - p.x * 0.05)).g, wd = texture2D(tPN, p.xz * 0.019 + 0.4).r;
    ${ROCK_INK} snow = smoothstep(0.60, 0.78, n.y + b * 0.16 + (s2 - 0.5) * 0.25); vec3 sn = mix(vec3(0.455, 0.515, 0.645), vec3(0.635, 0.655, 0.705), smoothstep(0.36, 0.60, rp * 0.50 + wd * 0.50 + b * 0.22)); gLean += vec3(0.0, 0.0, (rp - 0.5) * 1.4) * smoothstep(40.0, 8.0, D); c = mix(c, sn, snow);
    c = mix(c, c * vec3(0.42, 0.52, 0.76), land(p.xz).r * 0.95); vec2 g = p.xz * 26.0; float sp = step(0.988, h21(floor(g))) * smoothstep(0.45, 0.15, length(fract(g) - 0.5)) * smoothstep(16.0, 4.0, D); gGlow = vec3(0.9, 0.85, 0.85) * sp * snow; ${CLOUDED}` });
// the pool: pale ice, and in it ink that was still turning when it froze. At the far end lies the well, where the ink is deep
const poolMat = withTown(paint(toon(0xffffff), { scale: 0.13, relief: 0.10, vary: 0.13, flat: true, pars: `uniform float uLampK; float gWet; ${SEEN_GLSL} vec2 h22(vec2 p){ p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return fract(sin(p) * 43758.5453); }`,
  color: `vec2 q = p.xz; float px = fwidth(q.x) + fwidth(q.y); vec2 w = texture2D(tPN, q * 0.017 + 0.3).rg - 0.5, w2 = texture2D(tPN, q * 0.049 + 0.7).rg - 0.5, e2 = abs(q - vec2(${PK.cx.toFixed(1)}, ${PK.cz.toFixed(1)})) - vec2(${(PK.hx - PK.r).toFixed(1)}, ${(PK.hz - PK.r).toFixed(1)}); float ed = length(max(e2, 0.0)) + min(max(e2.x, e2.y), 0.0) - ${PK.r.toFixed(1)};
    float f1 = length(q - vec2(-9.0, -19.0) + w * 24.0 + w2 * 6.0) * 0.46, f2 = length(q - vec2(11.0, -3.0) + w.yx * 27.0 - w2 * 6.0) * 0.42, sel = smoothstep(-0.8, 0.8, f1 - f2 * 1.05), f = mix(f1, f2, step(0.5, sel)), aw = max(fwidth(f1), 0.01) * 1.2, thick = 0.13 + 0.42 * texture2D(tPN, q * 0.028 + 0.1).g, ring = smoothstep(thick * 0.5 + aw, thick * 0.5 - aw * 0.2, abs(fract(f) - 0.5));
    float some = smoothstep(0.30, 0.66, texture2D(tPN, q * 0.013 + 0.55).g + smoothstep(-12.0, -1.0, ed) * 0.22), far = smoothstep(0.05, 0.5, aw), well = smoothstep(-20.5, -29.0, q.y + w.x * 9.0 + w2.y * 3.0);
    vec3 ice = mix(vec3(0.345, 0.440, 0.570), vec3(0.520, 0.590, 0.680), smoothstep(-0.2, 0.25, b + w2.x)), k = vec3(0.028, 0.031, 0.050); c = mix(ice, k, mix(ring, thick, far) * some * 0.70); c = mix(c, k, well * 0.93);
    vec2 g = q * 0.135 + w * 0.8 + w2 * 0.35, i0 = floor(g), fr0 = fract(g); float d1 = 9.0, d2 = 9.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(float(x), float(y)); float d = length(o + h22(i0 + o) - fr0); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
    float cr = d2 - d1, near = smoothstep(0.30, 0.04, px); c = mix(c, vec3(0.640, 0.690, 0.760), smoothstep(0.018 + px * 0.10, 0.004, cr) * (0.35 + 0.65 * near) * 0.85); c = mix(c, vec3(0.600, 0.670, 0.760), smoothstep(0.16, 0.0, cr) * 0.22);
    float sn = smoothstep(0.55, 0.64, texture2D(tPN, q * vec2(0.031, 0.052) + 0.2).g * 0.62 + texture2D(tPN, q * 0.16).r * 0.38 + b * 0.10 + smoothstep(-5.5, -0.2, ed) * 0.30 - well * 0.10); c = mix(c, mix(vec3(0.450, 0.520, 0.670), vec3(0.610, 0.640, 0.710), smoothstep(-0.2, 0.2, b + w2.y)), sn * 0.94);
    gWet = (1.0 - sn) * mix(0.80, 1.0, well); gLean *= mix(0.20, 1.0, sn); c *= 1.0 - land(q).r * 0.55;`,
  glow: `{ vec3 e = vPW - cameraPosition, v = normalize(e), m = normalize(vec3(gLean.x * 0.10, 1.0, gLean.z * 0.10)), r = reflect(v, m); r.y = max(r.y, 0.025); r = normalize(r); vec3 r2 = normalize(r + vec3((texture2D(tPN, vPW.xz * 0.9).r - 0.5) * 0.10, 0.0, 0.0)); vec4 s = look(vPW, r2, 0.45); vec3 pic = mix(skyAt(r) * 0.92, s.rgb, s.a * 0.60); float fr = (0.07 + 0.78 * pow(1.0 - max(dot(-v, m), 0.0), 2.8)) * gWet; outgoingLight = mix(outgoingLight, pic, fr); }` }));

/* ---- the unfinished character: 永, "for ever". It holds every kind of stroke there is, so it is the first one a pupil is given ---- */
const YONG = [   // the strokes in the order they are written: x, y (from the lower left corner, 0..1) and half the width of the brush
  [[0.405, 0.955, 0.010], [0.450, 0.918, 0.038], [0.502, 0.868, 0.060], [0.540, 0.818, 0.026]],
  [[0.268, 0.700, 0.026], [0.330, 0.713, 0.038], [0.420, 0.726, 0.030], [0.500, 0.745, 0.050], [0.545, 0.722, 0.044]],
  [[0.520, 0.750, 0.036], [0.530, 0.660, 0.052], [0.522, 0.450, 0.044], [0.520, 0.250, 0.046], [0.516, 0.115, 0.060], [0.487, 0.070, 0.048], [0.440, 0.105, 0.026], [0.385, 0.165, 0.004]],
  [[0.060, 0.500, 0.024], [0.140, 0.514, 0.038], [0.245, 0.532, 0.030], [0.325, 0.552, 0.050], [0.350, 0.530, 0.034]],
  [[0.335, 0.560, 0.030], [0.318, 0.475, 0.042], [0.262, 0.360, 0.036], [0.175, 0.255, 0.026], [0.070, 0.170, 0.004]],
  [[0.862, 0.700, 0.030], [0.812, 0.668, 0.046], [0.715, 0.580, 0.028], [0.585, 0.500, 0.005]],
  [[0.560, 0.520, 0.008], [0.618, 0.430, 0.026], [0.705, 0.300, 0.042], [0.810, 0.180, 0.062], [0.880, 0.138, 0.070], [1.000, 0.140, 0.005]],
];
const WRITTEN = 0.61, glyphU = { value: WRITTEN };   // how far the writer came
const glyphGeo = (() => {
  const P = [], U = [], ix = [], S = 12, H = PK.glyph.h, len = YONG.map((s) => s.reduce((a, q, i) => a + (i ? Math.hypot(q[0] - s[i - 1][0], q[1] - s[i - 1][1]) : 0), 0)), all = len.reduce((a, b) => a + b); let at = 0;
  YONG.forEach((s, n) => {
    const c = new THREE.CatmullRomCurve3(s.map(([x, y, w]) => new THREE.Vector3(x - 0.52, y - 0.5, w)), false, 'centripetal'), N = s.length * 7, o = P.length / 3;
    for (let i = 0; i <= N; i++) { const t = i / N, a = c.getPoint(t), d = c.getTangent(t), l = Math.hypot(d.x, d.y) || 1, nx = -d.y / l, ny = d.x / l, w = Math.max(0.0015, a.z) * (0.94 + 0.12 * hash2(i, n)); for (let j = 0; j < S; j++) { const q = j / S * 6.28318, k = Math.cos(q) * w, z = Math.sin(q) * w * 0.46; P.push((a.x + nx * k) * H, (a.y + ny * k) * H, z * H); U.push((at + t * len[n]) / all, t, Math.cos(q)); } }
    for (let i = 0; i < N; i++) for (let j = 0; j < S; j++) { const a = o + i * S + j, b = o + i * S + (j + 1) % S; ix.push(a, a + S, b, b, a + S, b + S); } at += len[n]; });
  // ink still runs from what is written, in long threads
  for (const [x, y, l, w, u] of [[0.075, 0.478, 9.5, 0.17, 0.42], [0.150, 0.476, 4.2, 0.12, 0.42], [0.232, 0.500, 13.0, 0.20, 0.42], [0.300, 0.500, 6.0, 0.13, 0.42], [0.505, 0.022, 11.0, 0.24, 0.35], [0.530, 0.054, 5.0, 0.16, 0.35], [0.470, 0.026, 7.0, 0.14, 0.35], [0.292, 0.678, 6.5, 0.13, 0.10], [0.375, 0.690, 3.6, 0.11, 0.10], [0.300, 0.392, 5.4, 0.15, 0.56]]) for (const a of [0, 1.57]) { const o = P.length / 3, X = (x - 0.52) * H, Y = (y - 0.5) * H, c = Math.cos(a), s = Math.sin(a); for (const [yy, ww] of [[0.6, w * 2.4], [-0.5, w], [-l * 0.86, w * 0.42], [-l * 0.93, w * 0.95], [-l, 0.01]]) for (const e of [-1, 1]) { P.push(X + c * ww * e, Y + yy, s * ww * e); U.push(u, 0.3, 0); } for (let i = 0; i < 4; i++) { const k = o + i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2, k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aU', new THREE.Float32BufferAttribute(U, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
})();
const yongMat = new THREE.ShaderMaterial({ uniforms: { uWrite: glyphU, uTime: windUniform, tN: { value: noiseTex }, tB: { value: brushTex }, uFog: { value: scene.fog.color }, uFogD: { value: scene.fog.density }, uSunDir: sunU, uSunHue: hueU, uDim: seenU.uSkyDim },
  vertexShader: `attribute vec3 aU; varying vec3 vN, vW, vU, vL; void main(){ vec4 q = vec4(position, 1.0); vec3 k = normal;
    #ifdef USE_INSTANCING
    q = instanceMatrix * q; k = mat3(instanceMatrix) * k;
    #endif
    vU = aU; vL = position; vec4 w = modelMatrix * q; vW = w.xyz; vN = normalize(mat3(modelMatrix) * k); gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `uniform float uWrite, uTime, uFogD; uniform vec3 uFog, uDim; uniform sampler2D tN, tB; varying vec3 vN, vW, vU, vL; ${AIR_GLSL}
    void main(){ vec3 V = normalize(cameraPosition - vW), n = normalize(vN); float D = distance(vW, cameraPosition), str = texture2D(tN, vec2(vU.z * 1.9 + vU.x * 3.0, vU.x * 5.0)).g, wet = vU.x + (str - 0.5) * 0.022, a = abs(vU.z), ea = fwidth(a); vec3 c;
      if (wet > uWrite) { float e = 1.0 - max(0.30, ea * 2.0); if (a < e || fract(vU.x * 46.0) < 0.20) discard; c = vec3(0.80, 0.060, 0.035); }
      else { if (texture2D(tN, vec2(vU.z * 2.6 + 0.3, vU.x * 7.0)).g < smoothstep(0.60, 1.0, vU.y) * 0.56) discard; vec3 t = texture2D(tB, vL.xy * 0.045).rgb - 0.5; n = normalize(n + vec3(t.r, t.g, 0.0) * 0.55); float nv = max(dot(n, V), 0.0), up = smoothstep(0.30, 0.42, n.y + t.b * 0.5), s = pow(max(dot(reflect(-V, n), uSunDir), 0.0), 10.0);
        c = mix(vec3(0.0085, 0.0085, 0.0165), vec3(0.050, 0.058, 0.090), up); c += vec3(0.62, 0.20, 0.13) * smoothstep(0.62, 0.20, nv) * smoothstep(-0.2, 0.5, dot(n, normalize(vec3(uSunDir.x, uSunDir.y, 0.2)))) * 0.42; c += vec3(0.90, 0.62, 0.52) * smoothstep(0.35, 0.55, s) * 0.45; c += vec3(1.5, 0.35, 0.12) * smoothstep(0.016, 0.0, uWrite - wet) * step(${(WRITTEN + 0.004).toFixed(3)}, uWrite) * step(uWrite, 0.995); }
      c = mix(c, airTint(uFog, -V), (1.0 - exp(-D * D * uFogD * uFogD)) * 0.16); gl_FragColor = vec4(c * mix(vec3(1.0), uDim, 0.6), 1.0); }` });

/* ---- the sea of cloud below the edge: three sheets, one over the other ---- */
const cloudMat = (k) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: windUniform, tN: { value: noiseTex }, tB: { value: brushTex }, uFog: { value: scene.fog.color }, uSunDir: sunU, uSunHue: hueU, uK: { value: k } },
  vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `uniform sampler2D tN, tB; uniform float uTime, uK; uniform vec3 uFog; varying vec3 vW; ${AIR_GLSL}
    float puffy(vec2 p){ vec2 o = vec2(uTime * 0.0011, uTime * 0.0004) * (1.0 + uK); return texture2D(tN, p * 0.0042 + o + uK * 0.37).r * 0.58 + texture2D(tN, p * 0.0135 + o * 2.2 + uK * 0.21).g * 0.30 + texture2D(tN, p * 0.041 - o * 2.0).g * 0.12; }
    void main(){ vec3 e = vW - cameraPosition; vec2 p = vW.xz; float D = length(e), n = puffy(p), s = n - puffy(p + normalize(uSunDir.xz) * 9.0), b = texture2D(tB, p * 0.021).b - 0.5; vec3 f = airTint(uFog, e), c = mix(f * vec3(0.76, 0.81, 0.90), f * 1.26 + 0.02, smoothstep(-0.05, 0.07, s + b * 0.05 + (n - 0.5) * 0.12)); c = mix(c, f * 1.04, smoothstep(90.0, 330.0, D));
      float a = uK < 0.5 ? 1.0 : smoothstep(0.40 + uK * 0.045, 0.60 + uK * 0.045, n + b * 0.06); gl_FragColor = vec4(c, a * smoothstep(-52.0, -66.0, vW.z) * smoothstep(420.0, 260.0, D)); }` });

/* ---- falling snow. It has a clock of its own, so that a storm can hurry it ---- */
const snowU = { uC: petals.material.uniforms.uC, uGo: { value: new THREE.Vector3() }, uBig: { value: 1 }, uWind: { value: new THREE.Vector3() }, uShock: shockU, uDim: seenU.uSkyDim };
const snowfall = (() => {
  const N = Math.round(3000 * (0.35 + 0.65 * QF)), g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 2, 1, 3, 2]); g.instanceCount = N; g.setAttribute('aR', new THREE.InstancedBufferAttribute(new Float32Array(N * 4).map(() => trueChance()), 4));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: snowU, vertexShader: `attribute vec4 aR; uniform vec3 uC, uGo, uWind; uniform float uBig; uniform vec4 uShock[2]; varying vec2 vP; varying float vA, vS;
      void main(){ vec3 B = vec3(36.0, 15.0, 36.0), o = aR.xyz * B + uGo * (0.70 + 0.60 * aR.w) + vec3(sin(uGo.y * 0.7 + aR.w * 40.0), 0.0, cos(uGo.y * 0.6 + aR.x * 50.0)) * 0.55, c = uC + vec3(-viewMatrix[0].z * 13.0, 3.0, -viewMatrix[2].z * 13.0); o = mod(o - c, B) - B * 0.5; vec3 w = o + c;
        for (int i = 0; i < 2; i++) { vec2 dd = w.xz - uShock[i].xy; float L = length(dd), z = (L - uShock[i].z) / 3.0, k = uShock[i].w * exp(-z * z); w += vec3(dd.x / max(L, 0.1), 0.9, dd.y / max(L, 0.1)) * k * 1.4; }
        vec4 v = viewMatrix * vec4(w, 1.0); float D = -v.z, r = (0.021 + 0.030 * aR.w * aR.w) * uBig; r = max(r, D * 0.0027); vP = position.xy; vS = aR.w; vA = smoothstep(0.5, 1.8, D) * smoothstep(18.0, 14.0, max(abs(o.x), abs(o.z))) * step(0.02, w.y); vec2 d = (viewMatrix * vec4(uWind, 0.0)).xy; float dl = length(d); vec2 a = dl > 1e-4 ? d / dl : vec2(0.0, 1.0); v.xy += a * position.y * (r + dl * (0.5 + 0.9 * aR.x)) + vec2(a.y, -a.x) * position.x * r; gl_Position = projectionMatrix * v; }`,
    fragmentShader: `uniform vec3 uDim; varying vec2 vP; varying float vA, vS; void main(){ float a = smoothstep(1.0, 0.35, length(vP)); gl_FragColor = vec4(mix(vec3(0.42, 0.48, 0.62), vec3(1.04, 1.05, 1.10), step(0.40, fract(vS * 7.3))) * mix(vec3(1.0), uDim, 0.30), a * vA * (0.75 + 0.25 * vS)); }` })); m.frustumCulled = false; m.renderOrder = 4; PEAK.group.add(m); return m; })();
// red leaves go with it
{ const m = new THREE.Mesh(petals.geometry, petals.material.clone()); m.material.uniforms = { ...petals.material.uniforms, uK: { value: new THREE.Vector3(0.78, 1.0, 0.55) } }; m.frustumCulled = false; PEAK.group.add(m); }

/* ---- things that break: tablets of stone, and pillars of ice ---- */
// what the tablets say, two columns each, read from the right
const TABLETS = ['天地一卷筆墨紙硯', '雪落無聲墨痕猶在', '此處有名已無人識', '執筆之人請寫下去'];
const tabletTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = g.strokeStyle = '#fff';
  TABLETS.forEach((s, i) => { g.save(); g.translate(i * 256, 0); g.scale(256 / 110, 1024 / 260); g.lineWidth = 1.6; g.strokeRect(9, 12, 92, 236); g.lineWidth = 0.7; g.beginPath(); g.moveTo(55, 16); g.lineTo(55, 244); g.stroke(); g.font = '900 44px "Hiragino Mincho ProN","Songti TC","Noto Serif TC",serif'; [...s].forEach((ch, k) => g.fillText(ch, k < 4 ? 78 : 32, 43 + (k % 4) * 58)); g.restore(); });
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
})();
// the colour of an instance says which piece it is: r the text, g the part (0 snow, 1/4 lower half, 3/4 upper half, 1 plain), b its shade
const steleMat = (() => {
  const m = paint(toon(0xffffff), { scale: 0.55, relief: 0.5, vary: 0.35, pars: 'varying vec2 vB; varying vec3 vF; uniform sampler2D tText;', color: `float txt = floor(c.r * 4.0), part = c.g, sh = c.b, g = texture2D(tPN, p.xz * 0.35 + p.y * 0.23).g, snow = part > 0.1 && part < 0.9 ? 0.0 : smoothstep(0.52, 0.72, n.y + b * 0.3); vec3 st = mix(vec3(0.036, 0.039, 0.054), vec3(0.128, 0.136, 0.166), smoothstep(0.34, 0.66, g + b * 0.5)) * sh;
    if (part > 0.1 && part < 0.9 && abs(vF.z) > 0.8) { vec2 u = vec2((txt + clamp(vB.x, 0.01, 0.99)) / 4.0, (step(0.5, part) + vB.y) * 0.5); float t = texture2D(tText, u).r; st = mix(st, vec3(0.640, 0.070, 0.040) * (0.75 + 0.5 * g), smoothstep(0.35, 0.65, t) * smoothstep(0.16, 0.36, g + 0.12)); snow = max(snow, smoothstep(0.71, 0.78, texture2D(tPN, vB * vec2(0.5, 0.9) + txt * 0.3 + part).g + b * 0.1) * 0.9); }
    if (part < 0.1) snow = 1.0; c = mix(st, ${SNOW_RGB}, snow); c *= 1.0 - land(p.xz).r * smoothstep(1.0, 0.0, p.y - landH(p.xz)) * 0.5;` });
  const o = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { o(sh, r); sh.uniforms.tText = { value: tabletTex }; sh.vertexShader = 'varying vec2 vB; varying vec3 vF;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vB = uv; vF = normal;'); }; return m;
})();
const shardGeo = (() => { const n = 6, R = [[0.50, -0.5], [0.47, -0.1], [0.36, 0.22], [0.20, 0.40]].map(([r, y], i) => Array.from({ length: n }, (_, j) => { const a = -j / n * 6.28318, k = r * (0.82 + 0.36 * hash2(j, 7)); return [Math.cos(a) * k + (y + 0.5) * 0.10, y + (i === 3 ? (hash2(j, 3) - 0.5) * 0.10 : 0), Math.sin(a) * k]; })); R.push(Array.from({ length: n }, () => [0.11, 0.5, 0.02])); return loft(R); })();
const glacierMat = paint(toon(0xffffff), { scale: 0.5, relief: 0.35, vary: 0.15, color: `vec3 V = normalize(cameraPosition - p); float nv = abs(dot(n, V)), g = texture2D(tPN, vec2(p.x + p.z, p.y * 0.35) * 0.30).g, in_ = texture2D(tPN, (p.xy + V.xy * 0.5 + p.z * 0.4) * 0.22).g; c = mix(vec3(0.200, 0.330, 0.500), vec3(0.470, 0.590, 0.720), smoothstep(0.30, 0.65, g + b * 0.4)); c = mix(c, vec3(0.030, 0.036, 0.060), smoothstep(0.56, 0.66, in_ + b * 0.12) * 0.80 * nv); c = mix(c, ${SNOW_RGB}, smoothstep(0.45, 0.70, n.y + b * 0.3) * 0.9); gGlow = vec3(0.26, 0.36, 0.48) * pow(1.0 - nv, 2.2);` });
let steleIm = null, shardIm = null;
const pieceCol = (txt, part, shade) => new THREE.Color((txt + 0.5) / 4, part, shade);
// a tablet: a foot, two halves with the text, a cap, and the snow on it. Given as [x, y, z, w, h, d, part] round its own foot
const tablet = (s) => [[0, 0.20, 0, 1.45, 0.44, 0.85, 1], [0, 1.05, 0, 1.08, 1.28, 0.30, 0.25], [0, 2.33, 0, 1.08, 1.28, 0.30, 0.75], [0, 3.10, 0, 1.30, 0.26, 0.50, 1], [0, 3.31, 0, 1.24, 0.17, 0.46, 0]].map((q) => q.map((v, i) => (i < 6 ? v * s : v)));
function tablets(x, z, yaw, L) {
  const st = { cx: x, cz: z, cy: groundH(x, z), radius: 3.4, blocks: [] }; for (const [u, v, s, t, turn] of L) { const c = Math.cos(yaw), k = Math.sin(yaw), X = x + u * c + v * k, Z = z - u * k + v * c, y = groundH(X, Z); for (const [, py, , w, h, d, part] of tablet(s)) addBlock(st, X, y + py, Z, w, h, d, yaw + turn, { im: steleIm, col: pieceCol(t, part, 0.8 + 0.4 * hash2(X, py)), light: 1.5, half: Math.max(w, h) / 2 }); } structures.push(st);
}
function icePillars(x, z, L) { const st = { cx: x, cz: z, cy: groundH(x, z), radius: 2.6, blocks: [] }; for (const [u, v, w, h, a] of L) { const y = groundH(x + u, z + v); addBlock(st, x + u, y + h / 2 - 0.12, z + v, w, h, w, a, { im: shardIm, light: 0.9, half: Math.max(w, h * 0.36) }); } structures.push(st); }
const STELES = [[-16.4, -14.0, 0.62, [[-1.0, 0.2, 1.00, 0, 0.05], [0.9, -0.5, 0.82, 1, -0.10]]], [16.6, -12.0, -0.66, [[0.9, 0.0, 1.06, 2, 0.0], [-1.0, 0.5, 0.80, 3, 0.14]]], [-14.8, -26.5, 0.40, [[-0.9, 0.0, 0.92, 3, 0.08], [1.0, 0.3, 1.10, 2, -0.05]]], [15.6, -26.0, -0.42, [[-0.9, 0.2, 1.02, 1, 0.0], [1.0, -0.2, 0.86, 0, 0.12]]]];
const SHARDS = [[-17.8, -5.4], [17.6, -4.0], [-17.4, -20.2], [17.7, -18.8], [-9.6, -29.6], [10.8, -29.9]], SHARD_SET = [[0, 0, 0.95, 3.3, 0.3], [0.85, 0.35, 0.70, 2.1, 1.4], [-0.75, 0.40, 0.62, 1.6, 2.2], [0.25, -0.80, 0.66, 2.4, 0.9], [-0.55, -0.55, 0.48, 1.2, 3.0]];
PEAK.ruins = () => { for (const a of STELES) tablets(...a); SHARDS.forEach(([x, z], i) => { const k = 0.80 + 0.32 * hash2(i, 5), t = hash2(i, 9) * 6.28, c = Math.cos(t), s = Math.sin(t); icePillars(x, z, SHARD_SET.slice(0, QF > 0.6 ? 5 : 3).map(([u, v, w, h, a]) => [(u * c + v * s) * k, (v * c - u * s) * k, w * k, h * k, a + t])); }); };
PEAK.finale = 4.6;   // time to see the character written to its end
PEAK.crash = (p) => {
  if (actx) { noise(0.10, 'highpass', 5200, 3000, 0.30, 0.8); noise(0.34, 'bandpass', 2600, 900, 0.30, 2.2, 0.02); noise(0.6, 'lowpass', 520, 80, 0.40, 1, 0.05); } addShake(0.24, p);
  for (let i = 0; i < 9; i++) puff(p.x + rand(-1, 1), p.y + rand(-0.6, 0.6), p.z + rand(-1, 1), rand(-1.8, 1.8), rand(0.4, 2), rand(-1.8, 1.8), { life: rand(0.7, 1.3), s0: 0.14, s1: rand(0.3, 0.6), drag: 3, thin: 0.4, tear: 0.1, kind: SMOKE.snow });
  for (let i = 0; i < 18 * QF; i++) { tmpV.randomDirection(); worldFX.spawn(p.x, p.y, p.z, tmpV.x * rand(2, 6), tmpV.y * rand(1, 4) + 2, tmpV.z * rand(2, 6), rand(0.4, 0.9), rand(0.04, 0.12), C(0xffffff), C(0x9cc4f0), -9, 1); }
};

/* ---- red maples, their boughs loaded with snow; dark pines on the slopes ---- */
const sprayGeo = (() => {   // a handful of leaves, each with three points, round the end of a twig
  const P = [], N = [], ix = [], n = 13; for (let i = 0; i < n; i++) { const a = i * 2.39996, y = 1 - (i + 0.5) / n * 1.7, r = Math.sqrt(Math.max(0, 1 - y * y)), d = [Math.cos(a) * r, y * 0.72, Math.sin(a) * r], o = P.length / 3, t = i * 1.7, L = 0.40 + 0.16 * hash2(i, 2), ux = Math.cos(t), uz = Math.sin(t), tilt = (hash2(i, 5) - 0.5) * 1.1; for (const [q, k] of [[0, 0], [0, 1], [2.2, 0.82], [-2.2, 0.82], [1.1, 0.34], [-1.1, 0.34], [3.14, 0.30]]) { const c = Math.cos(q) * k * L, s = Math.sin(q) * k * L; P.push(d[0] * 0.62 + ux * c - uz * s, d[1] * 0.62 + c * tilt, d[2] * 0.62 + uz * c + ux * s); N.push(d[0] * 0.8, d[1] * 0.8 + 0.45, d[2] * 0.8); } for (const [x, z] of [[4, 1], [1, 5], [2, 4], [6, 2], [5, 3], [3, 6]]) ix.push(o, o + x, o + z); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(ix); return g; })();
const sprayMat = (() => { const m = toon(0xffffff, { side: THREE.DoubleSide }); m.onBeforeCompile = (sh) => { sh.vertexShader = 'uniform float uPT; varying float vUp;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n { vec3 at = instanceMatrix[3].xyz; vUp = position.y; transformed += vec3(sin(uPT * 1.5 + at.x * 2.0 + position.y * 3.0), sin(uPT * 1.9 + at.z * 2.0), cos(uPT * 1.3 + at.z)) * 0.045; }'); bowPatch(sh); plainShade(sh); sh.fragmentShader = sh.fragmentShader.replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;', 'float faceDirection = 1.0;'); };
  return paint(m, { scale: 0.5, relief: 0.2, vary: 0.24, quick: true, sharp: '0.5', pars: 'varying float vUp;', color: `c *= 0.62 + 0.60 * smoothstep(-0.5, 0.6, vUp); vec3 vd = normalize(p - cameraPosition); float bk = pow(max(dot(normalize(vec3(vd.x, 0.0, vd.z)), normalize(vec3(uSunDir.x, 0.0, uSunDir.z))), 0.0), 3.0); gGlow = c * vec3(1.5, 0.7, 0.5) * bk * 0.6; float sn = smoothstep(0.30, 0.42, vUp + b * 0.35 + (texture2D(tPN, p.xz * 0.13).g - 0.5) * 0.7); c = mix(c, vec3(0.600, 0.640, 0.720), sn); gGlow *= 1.0 - sn;` }); })();
function maple(K, x, z, h, lean, n) {
  K.at(); const y0 = peakH(x, z), ring = (cx, cy, cz, r) => Array.from({ length: 7 }, (_, i) => { const a = -i / 7 * 6.2832; return [cx + Math.cos(a) * r, cy, cz + Math.sin(a) * r]; }), limb = (pts) => K.add(loft(pts.map((q) => ring(...q))), 4, [0.05, 0.05, 0.06]), out = [];
  const top = [x + lean, y0 + h * 0.46, z + 0.2]; limb([[x, y0 - 0.4, z, 0.52], [x + 0.05, y0 + 0.35, z, 0.33], [x + lean * 0.30, y0 + h * 0.2, z, 0.26], [x + lean * 0.7, y0 + h * 0.34, z + 0.15, 0.23], [...top, 0.18]]);
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + rand(-0.3, 0.3), R = h * rand(0.28, 0.46), up = h * rand(0.10, 0.46), e = [top[0] + Math.cos(a) * R, top[1] + up, top[2] + Math.sin(a) * R], m = [top[0] + Math.cos(a) * R * 0.45, top[1] + up * 0.62, top[2] + Math.sin(a) * R * 0.45]; limb([[...top, 0.13], [...m, 0.08], [...e, 0.03]]);
    for (let k = 0; k < n / 8; k++) { const t = rand(0.35, 1.12), q = Math.sqrt(Math.random()) * h * 0.15, w = rand(0, 6.28); out.push({ x: top[0] + Math.cos(a) * R * t + Math.cos(w) * q, y: top[1] + up * Math.min(1.05, 0.25 + t * 0.8) + rand(-0.25, 0.35) * h * 0.12, z: top[2] + Math.sin(a) * R * t + Math.sin(w) * q, ry: rand(0, 6.28), rx: rand(-0.3, 0.3), s: rand(0.55, 0.95) * (h / 8) }); } }
  PEAK.solid.push({ x, z, r: 0.8 }); PEAK.tall.push({ x, z, y: y0, s: 1 }); PEAK.map.foot(x, z, 2.0, 0.7); return out;
}
const pineGeo = (() => { const K = new Kit(), T = [[1.00, 0.10, 0.42], [0.80, 0.30, 0.60], [0.60, 0.50, 0.76], [0.40, 0.68, 0.90], [0.22, 0.82, 1.0]]; K.box(0, -0.1, 0, 0.09, 0.3, 0.09, 4, [0, 0, 0]); T.forEach(([r, y, top], k) => { const n = 11, O = Array.from({ length: n }, (_, i) => { const a = i / n * 6.28318 + k, q = r * 0.42 * (i % 2 ? 0.62 : 1.0) * (0.85 + 0.3 * hash2(i, k)); return [Math.sin(a) * q, y - (i % 2 ? -0.03 : 0.05), Math.cos(a) * q]; }); for (let i = 0; i < n; i++) { const j = (i + 1) % n; K.tri(O[i], O[j], [0, top, 0], [0, 0], [0, 0], [0, 1], 0, [0, 0, 0]); K.tri(O[j], O[i], [0, y + 0.10, 0], [0, 0], [0, 0], [0, 0], 0, [0, 0, 0]); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(K.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(K.N, 3)); return g; })();
const pineMat = paint(toon(0xffffff), { scale: 0.45, relief: 0.4, vary: 0.4, color: `float g = texture2D(tPN, p.xz * 0.30 + p.y * 0.3).g; c *= mix(vec3(0.010, 0.016, 0.022), vec3(0.052, 0.078, 0.080), smoothstep(0.35, 0.7, g + b * 0.4)); c = mix(c, ${SNOW_RGB}, smoothstep(0.30, 0.44, n.y + b * 0.35 + (g - 0.5) * 0.7)); ${CLOUDED}` });

/* ---- rocks and the pavilion ---- */
// a peak is a bundle of standing columns, each split off the next, stepped where the frost has taken a piece. Tells where trees can stand
function crag(K, x, z, y0, r, h, seed, flat = 0) {
  K.at(); const rnd = (i) => hash2(seed * 97 + i, seed * 31 + i * 3), tops = [], n = 9, cols = [[0, 0, flat ? 0.86 : 0.60, 1]]; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28318 + rnd(i) * 1.2, d = r * (flat ? 0.62 : 0.44) * (0.75 + 0.5 * rnd(i + 9)); cols.push([Math.sin(a) * d, Math.cos(a) * d, 0.30 + 0.26 * rnd(i + 20), (flat ? 0.38 : 0.46) + 0.42 * rnd(i + 31)]); }
  cols.forEach(([ox, oz, rr, hh], c) => {
    K.s = (seed + c * 0.37) % 1; const H = h * hh, R = r * rr, lean = (rnd(c + 40) - 0.5) * r * 0.30, tip = flat && !c ? 0 : 0.10 + 0.13 * rnd(c + 50), dir = rnd(c + 60) * 6.28, rings = []; let step = 1.32;
    for (let j = 0; j <= 7; j++) { const t = j / 7; for (const e of j && j < 7 && rnd(c * 11 + j) > 0.45 ? [0, 1] : [0]) { if (e) step *= 0.84; else if (j) step *= 0.965; rings.push(Array.from({ length: n }, (_, i) => { const a = i / n * 6.28318 + c, w = R * step * (0.72 + 0.50 * hash2(i * 3 + c * 7, seed * 50)) * (0.93 + 0.14 * hash2(i + j * 5, c + seed * 9)), hi = flat && !c ? 0 : (hash2(i, c + seed * 13) - 0.5) * 0.10 * t; return [x + ox + lean * t + Math.sin(a) * w, y0 + H * (t * 0.92 + e * 0.012 + hi + (t > 0.99 ? Math.cos(a - dir) * tip * 0.5 : 0)), z + oz + Math.cos(a) * w]; })); } }
    const last = rings[rings.length - 1], mid = last.reduce((q, v) => [q[0] + v[0] / n, q[1] + v[1] / n, q[2] + v[2] / n], [0, 0, 0]); if (!(flat && !c)) { mid[0] += Math.sin(dir) * R * 0.25; mid[2] += Math.cos(dir) * R * 0.25; mid[1] += H * tip * 0.55; }
    for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) { const k = (i + 1) % n, t0 = j / rings.length, t1 = (j + 1) / rings.length, A = rings[j][i], B = rings[j][k], C_ = rings[j + 1][k], D = rings[j + 1][i]; K.tri(A, B, C_, [i, t0], [i + 1, t0], [i + 1, t1], 0, [1, 1, 1]); K.tri(A, C_, D, [i, t0], [i + 1, t1], [i, t1], 0, [1, 1, 1]); }
    for (let i = 0; i < n; i++) K.tri(last[i], last[(i + 1) % n], mid, [i, 1], [i + 1, 1], [i, 1], 0, [1, 1, 1]); tops.push([mid[0], mid[1], mid[2], R * step]); });
  return tops;
}
const LACQUER = [0.400, 0.042, 0.030];
function pavilion(K, x, y, z, yaw) {
  K.at(x, y, z, yaw); K.s = 0; K.box(0, -0.4, 0, 6.6, 0.9, 6.6, 5, STONE_C); K.box(0, 0.5, 0, 5.8, 0.18, 5.8, 5, STONE_C); for (const a of [-1, 1]) for (const b of [-1, 1]) { K.box(a * 2.3, 0.6, b * 2.3, 0.34, 3.5, 0.34, 2, LACQUER); } for (const s of [-1, 1]) { K.box(0, 3.75, s * 2.3, 5.2, 0.36, 0.28, 2, LACQUER); K.box(s * 2.3, 3.75, 0, 0.28, 0.36, 5.2, 2, LACQUER); K.box(s * 2.3, 1.35, 0, 0.12, 0.12, 4.6, 2, LACQUER); K.box(0, 1.35, -s * 2.3 * (s > 0 ? 1 : 0), 4.6, 0.12, 0.12, 2, LACQUER); for (let i = -3; i <= 3; i++) K.box(s * 2.3, 0.65, i * 0.62, 0.08, 0.75, 0.08, 2, LACQUER); }
  K.roof(4.6, 4.6, 4.05, 2.7, 1.45, 1.05, 0.06); K.box(0, 6.7, 0, 0.42, 0.9, 0.42, 2, LACQUER, 0.78);
}

/* ---- the whole place, laid out once on the first visit ---- */
PEAK.map = newLand(peakH, null);
const glyph = new THREE.Group(), glyphDrops = [];
PEAK.build = () => {
  fixChance(129); const map = PEAK.map, near = new Kit(), far = new Kit(), K1 = [1, 1, 1];
  // the land, sunk a little under the ice
  { const g = new THREE.PlaneGeometry(264, 176, 132, 88); g.rotateX(-Math.PI / 2); g.translate(0, 0, 16); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), d = poolD(x, z); p.setY(i, d < 1.0 ? -0.5 : peakH(x, z)); } g.computeVertexNormals(); const m = new THREE.Mesh(g, snowMat); m.receiveShadow = true; PEAK.group.add(m); }
  { const g = new THREE.PlaneGeometry(220, 170, 110, 85); g.rotateX(-Math.PI / 2); g.translate(0, 0, 10); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, peakH(p.getX(i), p.getZ(i))); PEAK.floor = new THREE.Mesh(g, snowMat); PEAK.floor.updateMatrixWorld(); }
  // the inkstone: the ice, and the rim round it
  { const E = [], n = [[1, 1], [-1, 1], [-1, -1], [1, -1]]; n.forEach(([sx, sz], c) => { const ox = PK.cx + sx * (PK.hx - PK.r), oz = PK.cz + sz * (PK.hz - PK.r); for (let i = 0; i <= 10; i++) { const a = (c + i / 10) * Math.PI / 2, dx = Math.cos(a), dz = Math.sin(a); E.push([ox + dx * PK.r, oz + dz * PK.r, dx, dz]); } const [nx, nz] = n[(c + 1) % 4], bx = PK.cx + nx * (PK.hx - PK.r), bz = PK.cz + nz * (PK.hz - PK.r), a = (c + 1) * Math.PI / 2, dx = Math.cos(a), dz = Math.sin(a); for (let i = 1; i < 9; i++) { const t = i / 9; E.push([ox + dx * PK.r + (bx - ox) * t, oz + dz * PK.r + (bz - oz) * t, dx, dz]); } });
    const M = E.length, P = []; for (let i = 0; i < M; i++) { const a = E[i], b = E[(i + 1) % M]; P.push(PK.cx, 0, PK.cz, b[0], 0, b[1], a[0], 0, a[1]); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, poolMat); m.receiveShadow = true; PEAK.group.add(m);
    near.at(); near.s = 0; const prof = [[-0.10, -0.12], [0.10, 0.30], [0.22, 0.36], [1.55, 0.38], [1.72, 0.26], [1.85, -0.35]], v = (i, k) => [E[i % M][0] + E[i % M][2] * prof[k][0], prof[k][1], E[i % M][1] + E[i % M][3] * prof[k][0]]; for (let i = 0; i < M; i++) for (let k = 0; k < prof.length - 1; k++) { const u = prof[k][0], w = prof[k + 1][0]; near.tri(v(i + 1, k), v(i, k), v(i, k + 1), [i + 1, u], [i, u], [i, w], 5, K1); near.tri(v(i + 1, k), v(i, k + 1), v(i + 1, k + 1), [i + 1, u], [i, w], [i + 1, w], 5, K1); } }
  // peaks: one under the character that catches its ink, one with a red pavilion, and the others standing further and further off
  const tops = []; crag(far, PK.glyph.x - 1, PK.glyph.z, -24, 12, 27, 0.13); tops.push(...crag(far, -36, -67, -24, 9.4, 37, 0.31, 1).slice(1)); pavilion(far, -36, 10.3, -67, 0.50);
  for (const [x, z, r, h, s] of [[-62, -96, 15, 58, 0.47], [-22, -132, 12, 42, 0.59], [49, -90, 13, 50, 0.71], [74, -122, 18, 78, 0.83], [-92, -138, 21, 86, 0.95], [41, -158, 14, 58, 1.07], [-50, -182, 19, 88, 1.19], [106, -168, 25, 100, 1.31], [-130, -180, 27, 104, 1.43], [-3, -178, 11, 40, 1.55]]) tops.push(...crag(far, x, z, -26, r, h, s));
  for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(900, 420).rotateX(-Math.PI / 2), cloudMat(i)); m.position.set(0, -15 + i * 3.4, -250); m.renderOrder = 1 + i * 0.1; PEAK.group.add(m); }
  // the character
  { glyph.position.set(PK.glyph.x, PK.glyph.y, PK.glyph.z); const m = new THREE.Mesh(glyphGeo, yongMat); glyph.add(m); const n = 34, d = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), yongMat, n), q = new THREE.Matrix4(); for (let i = 0; i < n; i++) { const a = rand(0, 6.28), R = rand(9, 25), s = 0.12 + 0.62 * Math.pow(Math.random(), 3); q.compose(new THREE.Vector3(Math.cos(a) * R, rand(-20, 17), Math.sin(a) * 7), new THREE.Quaternion(), new THREE.Vector3(s, s * rand(1, 1.5), s)); d.setMatrixAt(i, q); } d.computeBoundingSphere(); glyph.add(d);
    // drops let go of the last stroke, one after the other
    const dg = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), yongMat, 9); dg.frustumCulled = false; dg.instanceMatrix.setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < 9; i++) glyphDrops.push({ t: i / 9, from: [[0.232, 0.10], [0.505, -0.30], [0.300, 0.30]][i % 3], s: rand(0.16, 0.30) }); glyph.add(dg); glyph.userData.drops = dg; PEAK.group.add(glyph); }
  // a wood of tablets, one for everybody the snow has covered
  { const L = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), G = new THREE.Matrix4(); for (let i = 0, t = 0; i < 44 && t < 600; t++) { const s = Math.random() < 0.5 ? -1 : 1, back = i > 30, x = back ? rand(-26, 26) : s * rand(22.5, 47), z = back ? rand(21, 42) : rand(-40, 15); if (!back && Math.abs(x) < Math.abs(z) * 0.76 + 3) continue; if (poolD(x, z) < 3.2 || L.some((o) => Math.hypot(o.x - x, o.z - z) < 2.5)) continue; i++; L.push({ x, z, s: rand(0.72, 1.25), yaw: (back ? Math.PI : -s * rand(0.5, 1.1)) + rand(-0.15, 0.15), rx: rand(-0.09, 0.09), rz: rand(-0.09, 0.09), t: Math.floor(rand(0, 4)), cut: Math.random() < 0.18 }); }
    for (const back of [false, true]) { const S = L.filter((o) => o.z > 11 === back), im = new THREE.InstancedMesh(blockGeo, steleMat, S.length * 5); let k = 0; for (const o of S) { G.compose(new THREE.Vector3(o.x, peakH(o.x, o.z) - 0.12, o.z), q.setFromEuler(e.set(o.rx, o.yaw, o.rz, 'YXZ')), new THREE.Vector3(1, 1, 1)); for (const [px, py, pz, w, h, d, part] of tablet(o.s)) { if (o.cut && py > 1.5 * o.s) continue; m.compose(new THREE.Vector3(px, py, pz), new THREE.Quaternion(), new THREE.Vector3(w, h, d)); im.setMatrixAt(k, m.premultiply(G)); im.setColorAt(k++, pieceCol(o.t, part, rand(0.8, 1.2))); } map.foot(o.x, o.z, 1.7 * o.s, 0.62); if (!back) PEAK.solid.push({ x: o.x, z: o.z, r: 0.9 * o.s }); } im.count = k; im.castShadow = !back; im.receiveShadow = true; im.computeBoundingSphere(); PEAK.group.add(im); if (back) PEAK.behind.push(im); } }
  { const n = 210 * (0.45 + 0.55 * QF), S = [...maple(near, -22.0, -20.0, 8.6, 1.2, n), ...maple(near, 23.0, -14.5, 9.2, -1.3, n), ...maple(near, -24.5, 2.5, 9.0, 1.0, n), ...maple(near, 24.0, 5.5, 8.0, -0.9, n * 0.8), ...maple(near, 33.0, -35.5, 9.4, -1.4, n * 0.8), ...maple(near, -14.0, 20.0, 9.4, 1.0, n * 0.8), ...maple(near, 12.5, 22.0, 8.4, -0.8, n * 0.7)]; layOut(sprayGeo, sprayMat, S, { cols: [C(0xc42a18), C(0xa81c16), C(0xd8481e), C(0x8c1418), C(0xe0602a)], shadow: true, to: PEAK }); }
  { const L = [], add = (x, z, y, s) => L.push({ x, z, y: y - 0.2, ry: rand(0, 6.28), rx: rand(-0.05, 0.05), rz: rand(-0.05, 0.05), s: [s, s * rand(0.9, 1.25), s] }); for (let i = 0, t = 0; i < 120 * (0.5 + QF / 2) && t < 900; t++) { const x = (Math.random() < 0.5 ? -1 : 1) * rand(33, 92), z = rand(-52, 56); const y = peakH(x, z); if (y < 1.2) continue; i++; add(x, z, y, rand(3.6, 7.2)); } for (let i = 0; i < 26; i++) { const x = rand(-34, 34), z = rand(38, 66); add(x, z, peakH(x, z), rand(4, 7.5)); } for (const [x, y, z, r] of tops) { if (y < 4 || z < -150) continue; for (let i = 0; i < 4; i++) { const a = rand(0, 6.28), q = r * rand(0.1, 0.75); add(x + Math.cos(a) * q, z + Math.sin(a) * q, y - r * 0.22, rand(2.6, 5.4)); } } layOut(pineGeo, pineMat, L, { cols: [C(0xffffff), C(0xd8e4e0), C(0xe8e0e8)], to: PEAK }); }
  // stones the frost has loosened
  { const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.78 + 0.44 * hash2(Math.round(x * 9), Math.round(y * 9 + z * 31)); p.setXYZ(i, x * k, y * k * 0.66, z * k); } g.computeVertexNormals(); const L = []; for (let i = 0; i < 90; i++) { const a = rand(0, 6.28), r = rand(22, 46), x = Math.cos(a) * r, z = -6 + Math.sin(a) * r; if (poolD(x, z) < 2.4 || z < -49) continue; const s = 0.18 + 0.85 * Math.pow(Math.random(), 3); L.push({ x, z, y: peakH(x, z) + s * 0.12, ry: rand(0, 6.28), rx: rand(-0.3, 0.3), s: [s * rand(0.8, 1.4), s, s * rand(0.8, 1.3)] }); map.foot(x, z, s * 1.7, 0.6); }
    layOut(g, paint(toon(0xffffff), { scale: 0.4, relief: 0.6, vary: 0.3, color: `float sd = 0.6, hi = 0.1, snow = 0.0; ${ROCK_INK} c = mix(c, ${SNOW_RGB}, snow);` }), L, { shadow: true, to: PEAK }); }
  // where maple leaves came down on the snow
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -1, 0.55, 0, 0.1, -0.55, 0, 0.1, 0, 0, 0.8], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 2, 1, 1, 2, 3]); const L = []; for (let i = 0; i < 520 * QF; i++) { const c = [[-20, -18], [21, -13], [-22, 2], [22, 5], [0, -8], [-13, 18]][i % 6], a = rand(0, 6.28), r = Math.sqrt(Math.random()) * (i % 6 === 4 ? 17 : 8.5), x = c[0] + Math.cos(a) * r, z = c[1] + Math.sin(a) * r; L.push({ x, z, y: peakH(x, z) + 0.022, ry: a * 5, rx: rand(-0.25, 0.25), rz: rand(-0.25, 0.25), s: rand(0.05, 0.095) }); } layOut(g, paint(toon(0xffffff, { side: THREE.DoubleSide }), { relief: 0, plain: true, up: true, sharp: '0.5' }), L, { cols: [C(0xc42a18), C(0x9c1a16), C(0xd85020)], to: PEAK }); }
  for (const [x, z] of STELES) map.foot(x, z, 2.6, 0.5); for (const [x, z] of SHARDS) map.foot(x, z, 1.9, 0.5);
  near.mesh(peakMat, { cast: true, to: PEAK }); far.mesh(peakMat, { to: PEAK });
  steleIm = heapOf(blockGeo, steleMat, 44); shardIm = heapOf(shardGeo, glacierMat, 32); freeChance();
};
const peak = { storm: 0, calm: 0, go: 1, hold: 0, _m: new THREE.Matrix4(), _q: new THREE.Quaternion(), _p: new THREE.Vector3(), _s: new THREE.Vector3() };
PEAK.update = (dt, t, raw) => {
  const s = waterMat.uniforms.uSky.value; seenU.uSkyDim.value.set(s.r, s.g, s.b);
  // the storm wakes when the king of the mountain is half beaten
  const king = foe.on, wild = king ? (foe.alive && foe.stage ? 1 : 0) : bossRef && bossRef.alive && bossRef.hp < bossRef.maxHp * 0.5 ? 1 : 0; if (wild && !peak.wild && !king) { flashMsg = '❄️ 霜骸王發怒，暴風雪嚟喇！'; flashMsgUntil = performance.now() + 1800; if (actx) noise(3.2, 'bandpass', 500, 1500, 0.22, 0.7); } peak.wild = wild; peak.storm += (wild - peak.storm) * Math.min(1, dt * 0.7); const k = peak.storm; snowU.uWind.value.set(-0.115 * k, -0.030 * k, 0.020 * k); peak.go += ((peak.calm ? 0 : 1) - peak.go) * Math.min(1, dt * 5); const go = dt * peak.go; snowU.uGo.value.x -= go * (0.55 + 9.0 * k); snowU.uGo.value.y -= go * (1.15 + 1.6 * k); snowU.uGo.value.z += go * (0.25 + 1.5 * k); snowU.uBig.value = 1 + 0.5 * k;
  if (k > 0.2 && Math.random() < dt * 11 * k * PQ) { const x = PLAYER_POS.x + rand(4, 20), z = PLAYER_POS.z - rand(2, 20); puff(x, peakH(x, z) + 0.15, z, -rand(9, 15), rand(0.2, 1.2), rand(0, 2), { life: rand(0.9, 1.6), s0: 0.10, s1: rand(0.20, 0.45), drag: 0.35, thin: 0.55, tear: 0.12, kind: SMOKE.snow }); }   // and drags the lying snow along the ground
  glyph.position.y = PK.glyph.y + Math.sin(t * 0.35) * 0.5; glyph.rotation.y = Math.sin(t * 0.17) * 0.07 - 0.10;
  // the last blow writes the strokes that were missing
  const won = phase === 'over' || phase === 'won'; if (won) MOOD.target = 0; if (won) peak.hold = Math.max(0, peak.hold - raw); else peak.hold = 0; glyphU.value = won ? Math.min(1.02, glyphU.value + (peak.hold > 0 ? 0 : raw * 0.115)) : WRITTEN;
  const dg = glyph.userData.drops; if (dg) { const H = PK.glyph.h; glyphDrops.forEach((o, i) => { o.t += dt * 0.16; if (o.t > 1) o.t -= 1; const f = Math.max(0, o.t - 0.25) / 0.75, y = o.from[1] * H * 0.5 - 0.5 * 34 * (f * 2.4) ** 2 * 0.36, g = o.s * Math.min(1, o.t * 4) * (o.t > 0.985 ? 0 : 1); dg.setMatrixAt(i, peak._m.compose(peak._p.set((o.from[0] - 0.52) * H, y - 2, 0), peak._q, peak._s.set(g, g * (1 + f * 3), g))); }); dg.instanceMatrix.needsUpdate = true; }
  if (dt <= 0) return;
  for (const m of monsters) { if (!m.alive || m.def.fly || !m.group.visible) continue; barge(m, dt); const p = m.group.position, v = m.body.linvel();
    // over the edge: whoever is blown off the mountain is gone, only a leader climbs back
    if (p.z < -53 && p.y < m.def.height / 2 - 5) { if (m.def.boss) { m.body.setTranslation({ x: clamp(p.x, -20, 20), y: 1 + m.def.height / 2, z: -47 }, true); m.body.setLinvel({ x: 0, y: 0, z: 2 }, true); } else { popup('跌落山崖！', p.clone().setY(2), true); m.hit(1e5, tmpV.set(0, 0, -1).clone(), 0); } continue; } m.wade = (m.wade ?? 0) - dt; if (m.wade <= 0 && Math.hypot(v.x, v.z) > 0.8) { m.wade = rand(0.45, 0.7); if (poolD(p.x, p.z) > 0) dustKick(p.x, p.z, 0.20 + m.radius * 0.14, 3); } }   // deep snow flies up from their feet
};
