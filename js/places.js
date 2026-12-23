/* ======================= 🗺️ Places ======================= */
// A place is everything that changes when the story moves on: the lie of the land, the sun, the sky, the colour of the air and whatever
// stands there. All of it hangs from one group, so that only the place the hero is in gets drawn. The rest of the game never asks which
// place it is: it reads `place.now`, and groundH() answers for wherever we are.
//   name                what the hero reads on arrival
//   sun                 [x, y, z] towards the low sun behind the scenery
//   ground(x, z)        height of the land
//   sky                 GLSL for paintSky() (leave out for the evening sky)
//   air                 colours of light and haze; see MEADOW in world.js for the full list
//   light, hue, halo, lobes, beams, rim, dim    where the light falls from, and its colours in the haze, in the sky, in the rays and on the smoke; see DUSK
//   field, arc          where the hero can walk, and how wide the creatures come from (degrees to each side)
//   wet(x, z), dust(x, z), rock, scraps    what the ground is made of when a spell breaks it: water or not, its dust, its plates, what a rift tears off it
//   floor               the mesh a look at the ground is measured on
//   mirror              true: this place has wet ground that shows the picture upside down (see mirror.js)
//   build(place)        runs on the first visit
//   ruins()             things that can be knocked down, built afresh for every battle
//   update(dt, t, raw)  runs every frame while the hero is there
const PLACES = {}, place = { now: null };
const DUSK = { light: [48, 30, 4], hue: [1.75, 1.18, 0.82], halo: [1.0, 0.60, 0.30], lobes: [5.0, 0.55, 0.16], beams: [1.0, 0.62, 0.36], rim: 0xff9a5c, dim: 1, moonAt: [-0.35, 0.33, -0.88], field: { x: 0, z: -10, r: 14 }, arc: 70,
  wet: null, dust: null, floor: null, mirror: false, rock: { lit: 0xdba66c, mid: 0x9c6446, sh: 0x553348, edge: 0xffe0a6, top: 0x7d9148 }, scraps: [[0.12, 0.075, 0.085], [0.07, 0.17, 0.06], [0.75, 0.06, 0.09]] };
function newPlace(id, spec) {
  const p = { id, group: new THREE.Group(), tall: [], solid: [], behind: [], bulk: [], built: false, map: null, ...DUSK, ...spec };   // tall: may block a camera; solid: footprints to walk round; behind: only drawn when the camera looks back; bulk: too big for a creature to walk through, so none sets out from behind it
  p.group.visible = false; scene.add(p.group); PLACES[id] = p; if (!place.now) { place.now = p; p.group.visible = true; } return p;
}
function groundH(x, z) { return place.now.ground(x, z); }
const wetAt = (x, z) => !!place.now.wet && place.now.wet(x, z);   // is this the surface of water?
// Called between battles, behind a closed curtain: the first visit builds the place, which takes a moment
function goPlace(id) {
  const to = PLACES[id], from = place.now; if (!to || to === from) return false;
  from.group.visible = false; place.now = to; sunTo(to.sun); dress(to); if (!to.built) { to.built = true; to.build?.(to); } to.group.visible = true;
  showLand(to.map); paintSky(to.sky); layFloor(); rebuildRuins(); PLAYER_POS.y = groundH(PLAYER_POS.x, PLAYER_POS.z); scarecrow.group.position.y = groundH(scarecrow.group.position.x, scarecrow.group.position.z); if (!to.set) { to.set = true; to.ready?.(); } return true;
}
const cullPlantsBehind = () => { const on = camera.getWorldDirection(tmpV).z > -0.62; for (const im of place.now.behind) im.visible = on; };

/* ---- the maps of the land: pictures from above that the earth, the grass and the stones all read ----
   drawn  red: how little light reaches the foot of what stands there; green: trodden earth; blue: lamplight
   high   the height of the ground
   tint   its colour, worked out once from the place's own recipe (soil: GLSL for `vec4 soil(vec2 p)`, colour and bareness) with the darkness round every foot already in it */
const LAND = { cx: 0, cz: -20, size: 168, px: 1024 }, BLANK = (() => { const t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); t.needsUpdate = true; return t; })();
const landU = { map: { value: BLANK }, high: { value: BLANK }, tint: { value: BLANK } };
const LAND_UV = `vec2 landUV(vec2 p){ return (p - vec2(${LAND.cx.toFixed(1)}, ${LAND.cz.toFixed(1)})) / ${LAND.size.toFixed(1)} + 0.5; }`;
// past its edge the tint map mirrors itself: the far hills never show it
const LAND_GLSL = `uniform sampler2D tLand, tHigh, tTint; ${LAND_UV} vec3 land(vec2 p){ return texture2D(tLand, landUV(p)).rgb; } float landH(vec2 p){ return texture2D(tHigh, landUV(p)).r; } vec4 soilAt(vec2 p){ vec4 t = texture2D(tTint, landUV(p)); return vec4(t.rgb * t.rgb, t.a); } vec3 turf(vec2 p){ return soilAt(p).rgb; }`;
function newLand(ground, soil) {
  const c = document.createElement('canvas'); c.width = c.height = LAND.px; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, LAND.px, LAND.px); g.globalCompositeOperation = 'lighter';
  const map = new THREE.CanvasTexture(c); map.flipY = false; map.minFilter = THREE.LinearMipmapLinearFilter; map.anisotropy = 4;
  const S = 256, d = new Uint16Array(S * S); for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) d[j * S + i] = THREE.DataUtils.toHalfFloat(ground(LAND.cx + ((i + 0.5) / S - 0.5) * LAND.size, LAND.cz + ((j + 0.5) / S - 0.5) * LAND.size));
  const high = new THREE.DataTexture(d, S, S, THREE.RedFormat, THREE.HalfFloatType); high.minFilter = high.magFilter = THREE.LinearFilter; high.needsUpdate = true;
  const tint = soil ? new THREE.WebGLRenderTarget(LAND.px, LAND.px, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.MirroredRepeatWrapping, wrapT: THREE.MirroredRepeatWrapping, anisotropy: 4 }) : null;
  const k = LAND.px / LAND.size, X = (x) => (x - LAND.cx) * k + LAND.px / 2, Z = (z) => (z - LAND.cz) * k + LAND.px / 2;
  const disc = (x, z, r, stops) => { const R = r * k, px = X(x), pz = Z(z), q = g.createRadialGradient(px, pz, 0, px, pz, R); for (const [at, col] of stops) q.addColorStop(at, `rgb(${col.map((v) => Math.min(255, v * 255) | 0)})`); g.fillStyle = q; g.fillRect(px - R, pz - R, R * 2, R * 2); land.stale = true; };
  const land = { map, high, tint: tint?.texture || BLANK, stale: true,
    foot: (x, z, r, dark = 0.8) => disc(x, z, r, [[0, [dark, 0, 0]], [0.45, [dark * 0.75, 0, 0]], [0.75, [dark * 0.24, 0, 0]], [1, [0, 0, 0]]]),   // something stands here: the ground closes in around its foot
    lamp: (x, z, r, k = 0.7) => disc(x, z, r, [[0, [0, 0, k]], [0.18, [0, 0, k * 0.62]], [0.45, [0, 0, k * 0.24]], [0.75, [0, 0, k * 0.06]], [1, [0, 0, 0]]]),   // a pool of light under a lantern
    trail(pts, w) { g.lineCap = g.lineJoin = 'round'; for (const [ww, a] of [[1.9, 26], [1.45, 46], [1.0, 80], [0.62, 90]]) { g.strokeStyle = `rgb(0,${a},0)`; g.lineWidth = w * ww * k; g.beginPath(); pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.stroke(); } land.stale = true; },   // feet have worn a way through
    // work out the colour again after something new was drawn (trees and stones arrive a moment after the start)
    bake() { land.stale = false; map.needsUpdate = true; if (!tint) return; const m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms: { tLand: { value: map }, tPN: { value: noiseTex }, tBrush: { value: brushTex } }, vertexShader: fsVS,
      fragmentShader: `uniform sampler2D tLand, tPN, tBrush; varying vec2 vUv; ${LAND_UV} vec3 land(vec2 p){ return texture2D(tLand, landUV(p)).rgb; }\n${soil}\n void main(){ vec2 p = (vUv - 0.5) * ${LAND.size.toFixed(1)} + vec2(${LAND.cx.toFixed(1)}, ${LAND.cz.toFixed(1)}); vec4 s = soil(p); s.rgb *= mix(vec3(1.0), vec3(0.30, 0.32, 0.46), clamp(land(p).r, 0.0, 1.0)); gl_FragColor = vec4(sqrt(clamp(s.rgb, 0.0, 1.0)), s.a); }` });
      fsPass(m, tint); renderer.setRenderTarget(null); m.dispose(); } };
  return land;
}
function showLand(l) { landU.map.value = l?.map || BLANK; landU.high.value = l?.high || BLANK; landU.tint.value = l?.tint || BLANK; }
const keepLand = () => { const l = place.now.map; if (l?.stale) l.bake(); };

/* ---- chance that comes out the same every time ----
   A place is composed, not rolled anew at every visit: while it is being laid out, every throw of the dice follows a fixed list. */
const trueChance = Math.random, freeChance = () => { Math.random = trueChance; };
function fixChance(seed) { let a = seed * 0x9E3779B9 >>> 0; Math.random = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
fixChance(3);   // until the meadow stands (end of world.js)
