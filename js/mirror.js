/* ======================= 🪞 Wet ground that shows the picture upside down ======================= */
// Drawing the whole scene a second time for a mirror would cost as much as the scene itself. Instead the last picture is kept, together with
// how far away everything in it was, and water and wet stone look into it: they follow the mirrored ray until it runs into something the
// last picture knows. So every spell, lantern and creature on the screen has its reflection, and none of them had to be drawn twice.
const seenRT = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false });
const seenU = { tSeen: { value: seenRT.texture }, uSeenVP: { value: new THREE.Matrix4() }, uSeenOn: { value: 0 }, tSky: { value: skyRT.texture }, uSkyDim: { value: new THREE.Vector3(1, 1, 1) } };
const seenMat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.NoBlending, vertexShader: fsVS, uniforms: { tScene: { value: rt.texture }, tDepth: { value: rt.depthTexture }, uNF: post.uniforms.uNF },
  fragmentShader: `uniform sampler2D tScene, tDepth; uniform vec2 uNF; varying vec2 vUv; void main(){ gl_FragColor = vec4(min(texture2D(tScene, vUv).rgb, vec3(7.0)), uNF.x * uNF.y / (uNF.y - texture2D(tDepth, vUv).x * (uNF.y - uNF.x))); }` });
// look(o, r): from a place on the ground along a mirrored ray. rgb: what is there; a: how sure. What it finds is drawn out a little, up and down, as wet ground does
const SEEN_STEPS = QUALITY === 'high' ? 11 : 8, SEEN_GLSL = `uniform sampler2D tSeen, tSky; uniform mat4 uSeenVP; uniform float uSeenOn; uniform vec3 uSkyDim;
  vec3 skyAt(vec3 r){ return textureLod(tSky, vec2(atan(r.x, -r.z) / 6.28318 + 0.5, sqrt(asin(clamp(r.y, 0.0, 1.0)) / 1.5708)), 0.0).rgb * uSkyDim; }
  vec4 look(vec3 o, vec3 r, float first){
    if (uSeenOn < 0.5) return vec4(0.0);
    vec4 a = uSeenVP * vec4(o, 1.0), d = uSeenVP * vec4(r, 0.0); float s = first, s0 = 0.0, w0 = a.w; bool hit = false; vec2 uv = vec2(0.5);
    for (int i = 0; i < ${SEEN_STEPS}; i++) { vec4 q = a + d * s; if (q.w < 0.15) break; uv = q.xy / q.w * 0.5 + 0.5; if (uv.x < 0.0 || uv.x > 1.0 || uv.y > 1.0 || uv.y < 0.0) break; float z = textureLod(tSeen, uv, 0.0).a; if (z < q.w * 0.995 && z > w0 - (s - s0) * 0.25 - 0.3) { hit = true; break; } s0 = s; w0 = q.w; s *= ${QUALITY === 'high' ? '1.62' : '1.95'}; }
    if (!hit) return vec4(0.0);
    for (int i = 0; i < 4; i++) { float m = (s + s0) * 0.5; vec4 q = a + d * m; vec2 u = q.xy / q.w * 0.5 + 0.5; if (textureLod(tSeen, u, 0.0).a < q.w) { s = m; uv = u; } else s0 = m; }
    vec2 e = smoothstep(vec2(0.0), vec2(0.07, 0.10), uv) * smoothstep(vec2(1.0), vec2(0.93, 0.90), uv); vec2 st = vec2(0.0, 0.004 + 0.010 * first); return vec4(textureLod(tSeen, uv, 0.0).rgb * 0.5 + (textureLod(tSeen, uv + st, 0.0).rgb + textureLod(tSeen, uv - st, 0.0).rgb) * 0.25, e.x * e.y); }`;
function sizeSeen() { seenRT.setSize(Math.max(1, rt.width >> 1), Math.max(1, rt.height >> 1)); }
// after the scene is drawn, before the paint and the glow are laid over it
function keepSeen() {
  if (!place.now.mirror) { seenU.uSeenOn.value = 0; return; }
  if (seenRT.width !== rt.width >> 1 || seenRT.height !== rt.height >> 1) sizeSeen();
  seenU.uSeenVP.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); fsPass(seenMat, seenRT); seenU.uSeenOn.value = 1;
}
