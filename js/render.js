/* ======================= Renderer + post-processing target ======================= */
const renderer = new THREE.WebGLRenderer({ antialias: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, QUALITY === 'high' ? 1.5 : 1.15));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
// The ink lines around a figure are the figure itself, a hair wider: a shadow drawn from them again would be the same shadow twice. By the time
// the shadows are drawn the list for the picture has been made, so hiding the lines here takes nothing away from it.
const inkLines = new Set(), castShadows = renderer.shadowMap.render;
renderer.shadowMap.render = function (...a) { const L = []; for (const m of inkLines) if (m.visible) { m.visible = false; L.push(m); } try { castShadows.apply(this, a); } finally { for (const m of L) m.visible = true; } };
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NoToneMapping;   // the post pass does its own hue-preserving tone curve (ACES bleaches bright spells to white)
renderer.domElement.id = 'game';
document.body.prepend(renderer.domElement);

const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: QUALITY === 'high' ? 2 : 4 });   // at 1.5x resolution two samples already look smooth
rt.depthTexture = new THREE.DepthTexture(1, 1, THREE.UnsignedIntType);   // the final pass reads distance: glowing air, focus blur

const scene = new THREE.Scene();
// aerial perspective: pale sky-blue exponential fog that matches the horizon colour
const HORIZON = new THREE.Color(0x7f86c4);   // the colour of the evening air; it warms towards the sun (see paint.js)
scene.fog = new THREE.FogExp2(HORIZON, 0.0060);

const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.03, 1200);
camera.rotation.order = 'YXZ';
camera.position.set(0, 1.7, 0);
scene.add(camera);

// Full-screen pass: heat-haze refraction around the orb, screen shockwaves,
// chromatic split, blue mana vignette and black/white impact frames.
const MAX_WAVES = 4;
const post = new THREE.ShaderMaterial({
  uniforms: {
    tScene: { value: rt.texture }, tPaint: { value: null }, uSunCol: { value: new THREE.Vector3(1.0, 0.62, 0.36) }, tBloom: { value: null }, uBloom: { value: 0.75 }, uRad: { value: 0 }, uRadC: { value: new THREE.Vector2(0.5, 0.5) }, uLines: { value: 0 }, uLineCol: { value: new THREE.Vector3(1, 1, 1) }, uImpCol: { value: new THREE.Vector3(1, 1, 1) }, uAspect: { value: 1 }, uTime: { value: 0 },
    tDepth: { value: rt.depthTexture }, uNF: { value: new THREE.Vector2(0.03, 1200) }, uTan: { value: new THREE.Vector2(1, 1) }, uDof: { value: 0 }, uFocus: { value: 5 }, uAir: { value: 1 },
    uGP: { value: [0, 1, 2].map(() => new THREE.Vector4(0, 0, 1e4, 0)) }, uGC: { value: [0, 1, 2].map(() => new THREE.Vector3()) },
    uInk: { value: 0 }, uVeil: { value: 0 }, uCut: { value: [0, 1, 2].map(() => new THREE.Vector4(0, 0, 1, 0)) }, uCutW: { value: [0, 1, 2].map(() => new THREE.Vector2()) }, uCutCol: { value: new THREE.Vector3(1, 1, 1) }, uCrack: { value: new THREE.Vector4() }, uCrackD: { value: new THREE.Vector4(1, 0, 0.2, 0) },
    uOrb: { value: new THREE.Vector3(0.5, 0.5, 0) }, uVig: { value: 0 }, uImpact: { value: 0 }, uImpD: { value: 10 }, uHurt: { value: 0 }, uLow: { value: 0 }, uVigCol: { value: new THREE.Vector3(0.12, 0.5, 1.2) },
    uWaves: { value: Array.from({ length: MAX_WAVES }, () => new THREE.Vector4()) },
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
  fragmentShader: `
    uniform sampler2D tScene, tBloom, tPaint; uniform vec3 uSunCol; uniform float uBloom; uniform float uAspect, uTime, uVig, uImpact, uImpD, uHurt, uLow; uniform vec3 uVigCol; uniform vec3 uOrb; uniform vec4 uWaves[${MAX_WAVES}];
    uniform sampler2D tDepth; uniform vec2 uNF, uTan; uniform float uDof, uFocus, uAir; uniform vec4 uGP[3]; uniform vec3 uGC[3];
    uniform float uInk, uVeil; uniform vec4 uCut[3]; uniform vec2 uCutW[3]; uniform vec3 uCutCol; uniform vec4 uCrack, uCrackD;
    uniform float uRad, uLines; uniform vec2 uRadC; uniform vec3 uLineCol, uImpCol;
    varying vec2 vUv;
    float viewZ(vec2 uv){ return uNF.x * uNF.y / (uNF.y - texture2D(tDepth, uv).x * (uNF.y - uNF.x)); }
    vec3 scn(vec2 uv){ vec4 s = texture2D(tScene, uv); return mix(texture2D(tPaint, uv).rgb, s.rgb, smoothstep(0.12, 0.7, s.a)); }   // scenery as paint, characters and spells untouched
    float coc(float z){ return clamp(abs(z - uFocus) / max(z, 0.05) * uDof, 0.0, 1.0); }
    // lens blur: everything off the focus distance melts; far things never smear over a sharp nearer edge
    vec3 lens(vec2 uv){ float z0 = viewZ(uv), c0 = coc(z0), w = 1.0; vec3 s = scn(uv);
      for (int i = 0; i < 26; i++) { float a = float(i) * 2.39996, r = sqrt((float(i) + 0.5) / 26.0); vec2 u = uv + vec2(cos(a) / uAspect, sin(a)) * r * 0.017;
        float z = viewZ(u), c = coc(z); c = z > z0 ? min(c, c0) : c; float k = smoothstep(r - 0.1, r + 0.02, c); s += min(texture2D(tScene, u).rgb, vec3(4.0)) * k; w += k; }
      return s / w; }
    // light scattered by the air between the eye and whatever is behind: a blast glows in front of the hills and turns closer things into silhouettes
    vec3 air(vec2 uv){ vec3 ray = vec3((uv * 2.0 - 1.0) * uTan, -1.0); float rl = length(ray), D = min(viewZ(uv), 160.0) * rl; ray /= rl; vec3 sum = vec3(0.0);
      for (int i = 0; i < 3; i++) { if (uGP[i].w < 0.5) continue; float b = dot(uGP[i].xyz, ray), h = sqrt(max(dot(uGP[i].xyz, uGP[i].xyz) - b * b, 0.0) + 0.7 + uGP[i].w * 0.002); sum += uGC[i] * uGP[i].w * (atan((D - b) / h) + atan(b / h)) / h; }
      return sum * 0.0012 * uAir; }
    float h1(float n){ return fract(sin(n * 127.1) * 43758.5453); }
    // radial ink wedges around a point: anime speed lines
    float rays(vec2 d, float N, float seed){ float a = atan(d.y, d.x) / 6.28318 + 0.5, c = floor(a * N), f = abs(fract(a * N) - 0.5) * 2.0;
      float w = h1(c + seed); return step(0.45, w) * smoothstep(w * 0.7, w * 0.7 - 0.2, f); }
    // hue-preserving shoulder: bright spells keep their colour, only the very hottest cores go white
    vec3 tone(vec3 c){ float p = max(max(c.r, c.g), max(c.b, 1e-4)); float q = p < 0.6 ? p : 0.6 + 0.4 * (1.0 - exp(-(p - 0.6) / 0.6));
      return mix(c * (q / p), vec3(1.0), smoothstep(1.7, 5.0, p) * 0.9); }
    void main(){
      vec2 uv = vUv; vec2 off = vec2(0.0);
      vec2 d = uv - uOrb.xy; d.x *= uAspect; float r = length(d);
      // haze only in a ring AROUND the ball, so the ball's own silhouette stays clean
      float m = uOrb.z * smoothstep(0.26, 0.14, r) * smoothstep(0.07, 0.11, r);
      off += m * 0.004 * vec2(sin(uv.y * 95.0 + uTime * 9.0) + sin(uv.x * 40.0 - uTime * 5.0) * 0.5,
                              cos(uv.x * 85.0 - uTime * 11.0) + cos(uv.y * 47.0 + uTime * 6.0) * 0.5);
      for (int i = 0; i < ${MAX_WAVES}; i++) {
        vec4 w = uWaves[i]; if (w.w <= 0.0) continue;
        vec2 dd = uv - w.xy; dd.x *= uAspect; float rr = length(dd);
        float band = exp(-pow((rr - w.z) * 16.0, 2.0));
        vec2 dir = dd / (rr + 1e-4); dir.x /= uAspect;
        off += dir * band * w.w * 0.045;
      }
      // a sword stroke cuts the picture itself: both halves slide along the line, and light shows through the gap
      float gap = 0.0, glow = 0.0; vec2 pa = vec2(vUv.x * uAspect, vUv.y);
      for (int i = 0; i < 3; i++) { if (uCutW[i].x <= 0.0 && uCutW[i].y <= 0.0) continue; vec2 e = pa - uCut[i].xy, dr = uCut[i].zw; float sd = dot(e, vec2(-dr.y, dr.x)), al = dot(e, dr);
        off += vec2(dr.x / uAspect, dr.y) * sign(sd) * uCutW[i].x; float w = uCutW[i].y * (1.0 - smoothstep(0.1, 1.15, abs(al))); gap = max(gap, w > 0.0002 ? 1.0 - smoothstep(w * 0.55, w, abs(sd)) : 0.0); glow += w * 0.35 / (abs(sd) + 0.012); }
      // a rift breaks the picture around it into splinters, each looking a little past the others
      float lit = 0.0, pane = 0.0;
      if (uCrack.z > 0.002) { vec2 e = pa - uCrack.xy; float al = dot(e, uCrackD.xy), ac = dot(e, vec2(-uCrackD.y, uCrackD.x)), dd = length(vec2(max(abs(al) - uCrackD.z, 0.0), ac)), k = uCrack.z * (1.0 - smoothstep(0.05, 0.42 + 0.34 * uVeil, dd));
        if (k > 0.004) { float ay = sign(ac) * log(1.0 + abs(ac) * 16.0) * 0.95; vec2 g = vec2(al * 8.0 + ay * 0.9, ay) + uCrackD.w, c0 = floor(g), f = g - c0, id = vec2(0.0), mr = vec2(9.0), mo = vec2(0.0); float m1 = 99.0, edge = 9.0;   // long splinters, slanting away from the cut, larger further out
          for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 o = vec2(float(x), float(y)), h = vec2(h1(dot(c0 + o, vec2(1.0, 57.0))), h1(dot(c0 + o, vec2(113.0, 7.0)))), q = o + h - f; float D = dot(q, q); if (D < m1) { m1 = D; id = h; mr = q; mo = o; } }
          for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 o = mo + vec2(float(x), float(y)), h = vec2(h1(dot(c0 + o, vec2(1.0, 57.0))), h1(dot(c0 + o, vec2(113.0, 7.0)))), q = o + h - f, w = q - mr; if (dot(w, w) > 1e-4) { float b = dot(0.5 * (mr + q), normalize(w)); if (fract((h.x + id.x) * 7.0) > 0.22) edge = min(edge, b); } }   // the straight line between two splinters; some of them hold together
          off += (id - 0.5) * 0.05 * k; pane = (id.x - 0.5) * k; float th = 0.006 + 0.020 * k * k; lit = (1.0 - smoothstep(th * 0.5, th, edge)) * smoothstep(0.35, 0.9, k); } }
      vec3 col = uDof > 0.01 ? lens(uv + off) : scn(uv + off);   // pure refraction, no rainbow split
      if (uRad > 0.002) {   // zoom blur away from the point of impact
        vec2 stepv = (uRadC - uv) * uRad * 0.028;
        for (int i = 1; i < 8; i++) col += scn(uv + off + stepv * float(i));
        col *= 0.125;
      }
      if (uInk > 0.002) { float lm = dot(col, vec3(0.299, 0.587, 0.114)), keep = smoothstep(0.95, 1.7, max(col.r, max(col.g, col.b))); col = mix(col, mix(vec3(0.02, 0.018, 0.06) + lm * vec3(0.17, 0.19, 0.38), col, keep), uInk); }   // the world holds its breath, only light keeps its colour
      vec3 haze = air(uv) * (1.0 - 0.8 * max(uInk, uVeil)); float hl = dot(haze, vec3(0.4)); col = col * (1.0 - 0.42 * hl / (hl + 0.5)) + haze / (1.0 + hl * 2.2);   // the glow also covers what is behind it, so contrast survives
      col += texture2D(tBloom, uv + off).rgb * uBloom;   // soft glow around everything hot (keep this on its own line)
      col += uSunCol * texture2D(tPaint, uv + off).a * 0.34 * (1.0 - max(uInk, uVeil));   // light streaming past the cliffs
      col *= 1.0 + pane * 1.1; col = mix(col, vec3(1.9, 1.75, 2.1), lit * 0.85);
      col += uCutCol * glow; col = mix(col, vec3(4.0), gap);
      float vg = smoothstep(0.42, 0.9, length(vUv - 0.5) * 1.414);
      col = mix(col, uVigCol, uVig * vg);
      float vr = smoothstep(0.25, 0.95, length(vUv - 0.5) * 1.414);
      col = mix(col, vec3(1.4, 0.05, 0.05), clamp(uHurt * 0.75 + uLow * 0.45, 0.0, 0.9) * vr);
      vec2 rd = vUv - uRadC; rd.x *= uAspect; float rl = length(rd), beat = floor(uTime * 14.0);
      if (uLines > 0.002) {
        float ln = rays(rd, 190.0, beat * 3.7) * smoothstep(0.42, 1.0, rl + 0.1 * h1(beat));
        col = mix(col, uLineCol, ln * uLines * 0.55);
      }
      gl_FragColor = vec4(tone(col), 1.0);
      #include <colorspace_fragment>
      // anime grade: deeper contrast, richer colour, violet shadows
      vec3 g = gl_FragColor.rgb; g = mix(g, g * g * (3.0 - 2.0 * g), 0.38);
      float gl = dot(g, vec3(0.299, 0.587, 0.114)); g = mix(vec3(gl), g, 1.04);
      g += vec3(0.018, 0.0, 0.04) * (1.0 - smoothstep(0.0, 0.45, gl));
      g *= 1.0 - 0.32 * smoothstep(0.5, 1.05, length(vUv - 0.5) * 1.414);
      g += (fract(sin(dot(floor(vUv * vec2(960.0 * uAspect * 0.5625, 540.0) * 1.6), vec2(12.99, 78.23)) + floor(uTime * 12.0) * 3.7) * 43758.5) - 0.5) * 0.035 * (1.0 - gl * 0.6);   // film grain, on twos
      gl_FragColor.rgb = clamp(g, 0.0, 1.0);
      if (uImpact > 0.5) {
        float l = dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114));
        // one held drawing: everything in front of the hit becomes ink, the hit and all that lies behind it becomes paper
        float zi = viewZ(uv + off), behind = smoothstep(uImpD * 0.80, uImpD * 0.84, zi), hot = smoothstep(0.80, 0.84, l), ink = max(behind, hot);
        ink *= 1.0 - rays(rd, 110.0, beat) * smoothstep(0.35, 0.95, rl) * step(zi, 900.0) * 0.9; float half_ = behind * smoothstep(0.30, 0.27, l) * step(zi, 300.0);
        vec3 paper = mix(vec3(1.0), uImpCol * 0.75 + 0.1, half_ * 0.8);
        gl_FragColor.rgb = uImpact < 1.5 ? mix(vec3(0.03, 0.01, 0.07), paper, ink) : mix(vec3(0.05, 0.02, 0.09), mix(uImpCol, vec3(1.0), smoothstep(0.86, 0.92, l)), max(hot, behind * 0.25));
      }
    }`,
  depthTest: false, depthWrite: false,
});
const postScene = new THREE.Scene();
const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post));

// lightweight bloom (low strength, large radius): bright-pass at 1/4 res, then 2 rounds of separable blur
const bloomA = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
const bloomB = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
const fsVS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const brightMat = new THREE.ShaderMaterial({ uniforms: { tSrc: { value: rt.texture } }, vertexShader: fsVS, depthTest: false, depthWrite: false,
  fragmentShader: `uniform sampler2D tSrc; varying vec2 vUv;
    void main(){ vec3 c = min(texture2D(tSrc, vUv).rgb, vec3(4.0)); float l = max(c.r, max(c.g, c.b));   // by peak channel, so pure blue and red glow too
      gl_FragColor = vec4(c * (smoothstep(0.95, 1.7, l) + 0.13 * smoothstep(0.15, 0.9, l)), 1.0); }` });
const blurMat = new THREE.ShaderMaterial({ uniforms: { tSrc: { value: null }, uDir: { value: new THREE.Vector2() } }, vertexShader: fsVS, depthTest: false, depthWrite: false,
  fragmentShader: `uniform sampler2D tSrc; uniform vec2 uDir; varying vec2 vUv;
    void main(){ float w[5]; w[0]=0.227027; w[1]=0.1945946; w[2]=0.1216216; w[3]=0.054054; w[4]=0.016216;
      vec3 c = texture2D(tSrc, vUv).rgb * w[0];
      for (int i = 1; i < 5; i++) { c += texture2D(tSrc, vUv + uDir * float(i)).rgb * w[i]; c += texture2D(tSrc, vUv - uDir * float(i)).rgb * w[i]; }
      gl_FragColor = vec4(c, 1.0); }` });
const fsScene = new THREE.Scene(), fsQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), brightMat); fsScene.add(fsQuad);
post.uniforms.tBloom.value = bloomA.texture;
function fsPass(mat, target) { fsQuad.material = mat; renderer.setRenderTarget(target); renderer.render(fsScene, postCam); }
function renderBloom() {
  fsPass(brightMat, bloomA);
  for (const spread of [1.3, 2.6, 5.0]) {
    blurMat.uniforms.tSrc.value = bloomA.texture; blurMat.uniforms.uDir.value.set(spread / bloomA.width, 0); fsPass(blurMat, bloomB);
    blurMat.uniforms.tSrc.value = bloomB.texture; blurMat.uniforms.uDir.value.set(0, spread / bloomA.height); fsPass(blurMat, bloomA);
  }
}

function resize() {
  const pr = renderer.getPixelRatio();
  renderer.setSize(innerWidth, innerHeight);
  rt.setSize(Math.floor(innerWidth * pr), Math.floor(innerHeight * pr));
  const bw = Math.max(1, Math.floor(innerWidth * pr / 4)), bh = Math.max(1, Math.floor(innerHeight * pr / 4));
  bloomA.setSize(bw, bh); bloomB.setSize(bw, bh); post.userData.size?.(innerWidth * pr, innerHeight * pr);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  post.uniforms.uAspect.value = innerWidth / innerHeight;
}
resize();
addEventListener('resize', resize);

