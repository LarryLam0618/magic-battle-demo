/* ======================= 📈 Frame rate: optional FPS counter + automatic quality fallback ======================= */
// If the game runs under 40 fps for about 4 seconds during play, it steps quality down, one step at a time:
//   1. render at 1× pixel ratio  2. redraw shadows less often, no anti-aliasing  3. remember 中 quality for the next start.
const FPS_LOW = 40, LOW_SECONDS = 4;
const perf = { last: 0, acc: 0, frames: 0, fps: 60, low: 0, grace: 3, step: 0, tick: 0, lazyShadow: false, el: null, show: false };
try { perf.show = localStorage.getItem('mb_fps') === '1'; } catch (e) {}
perf.el = document.createElement('div');
perf.el.id = 'fpsBox';
perf.el.style.cssText = 'position:fixed;left:50%;bottom:6px;transform:translateX(-50%);z-index:40;padding:2px 8px;border-radius:6px;' +
  'background:rgba(6,12,26,.6);color:#cfe8ff;font:12px ui-monospace,Menlo,monospace;pointer-events:none;display:none';
document.body.appendChild(perf.el);
function setFpsVisible(on) {
  perf.show = on; perf.el.style.display = on && inGame() ? '' : 'none';
  try { localStorage.setItem('mb_fps', on ? '1' : '0'); } catch (e) {}
}
function lowerQuality() {
  perf.step++;
  if (perf.step === 1 && renderer.getPixelRatio() > 1) {
    if (rt.samples === 2) { rt.samples = 4; rt.dispose(); }   // fewer, larger pixels: smoother edges matter more
    renderer.setPixelRatio(1); resize();
    return '解像度降到 1×';
  }
  if (perf.step <= 2) {
    perf.step = 2;
    renderer.shadowMap.autoUpdate = false; perf.lazyShadow = true;   // redraw shadows every third frame (switching them off would rebuild every shader and freeze the game for seconds)
    rt.samples = 0; rt.dispose();            // drop MSAA on the scene target (rebuilt on next render)
    return '簡化陰影同抗鋸齒';
  }
  perf.step = 3;
  try { localStorage.setItem('mb_quality', 'medium'); } catch (e) {}
  $('qualitySel').value = 'medium';
  return '下次開始會用「中」畫質';
}
function updatePerf() {
  if (perf.lazyShadow && ++perf.tick % 3 === 0) renderer.shadowMap.needsUpdate = true;
  const now = performance.now(), dt = perf.last ? (now - perf.last) / 1000 : 0; perf.last = now;
  if (!dt || dt > 0.5) return;                // first frame, or the tab was in the background
  perf.acc += dt; perf.frames++;
  if (perf.acc < 0.5) return;
  perf.fps = perf.frames / perf.acc; const span = perf.acc; perf.acc = 0; perf.frames = 0;
  perf.el.style.display = perf.show && inGame() ? '' : 'none';
  if (perf.show) perf.el.textContent = `${perf.fps.toFixed(0)} FPS${perf.step ? `　自動降畫質 ×${perf.step}` : ''}`;
  if (!inGame() || perf.step >= 3) { perf.low = 0; return; }
  if (perf.grace > 0) { perf.grace -= span; perf.low = 0; return; }   // ignore the stutter right after starting
  perf.low = perf.fps < (track.on && perf.step ? 30 : FPS_LOW) ? perf.low + span : 0;   // hand tracking shares the graphics card: after the first step a steady 30 is better than an uglier picture
  if (perf.low >= LOW_SECONDS) {
    perf.low = 0; perf.grace = 2;
    const what = lowerQuality();
    flashMsg = `🐢 畫面太慢（${perf.fps.toFixed(0)} FPS），自動降低畫質：${what}`; flashMsgUntil = performance.now() + 3500;
    console.info('Auto quality step', perf.step, what, perf.fps.toFixed(1) + ' fps');
  }
}
$('fpsChk').checked = perf.show;
$('fpsChk').addEventListener('change', (e) => setFpsVisible(e.target.checked));


/* ---- warm-up: build every spell's shader on the title screen, so the first cast of each one does not stutter ---- */
// A compiled shader is thrown away when the last material using it goes, so one of each kind is kept in a hidden group.
function warmUp() {
  const t0 = performance.now(), keep = new THREE.Group(), before = new Set(scene.children), far = new THREE.Vector3(0, -400, 200); keep.position.y = -400;
  const old = { rad: FX.rad, lines: FX.lines };
  for (const k in PAL) { celBurst(far, 1, PAL[k], 0.01, 1); break; }
  starFlash(far, 1, PAL.fire, 0.01); spawnShaft(far, 1, 1, PAL.fire, 0.01); spawnSpikes(far, AXIS_Y, 0.1, 2); spawnRing(far, AXIS_Y, 1, 0.01); spawnRipple(0, 200, 1); spawnSigil(far, AXIS_Y, 0.1, 0, 0.01); spawnCracks(0, 200, 0.1, PAL.fire, 0.01);
  const seen = new Set(), add = (m, inst) => { const key = (m.vertexShader || m.type) + (m.fragmentShader || '') + !!inst + m.blending + m.side; if (seen.has(key)) return; seen.add(key); const c = m.clone(); keep.add(inst ? new THREE.InstancedMesh(quadGeo, c, 1) : new THREE.Mesh(quadGeo, c)); };
  for (const o of scene.children) if (!before.has(o)) o.traverse((x) => { if (x.isMesh) add(x.material); });
  for (const v of [elemVisual(0), elemVisual(2), elemVisual(3)]) v.group.traverse((x) => { if (x.isMesh) add(x.material); });
  const wy = (fs) => new THREE.ShaderMaterial({ ...PREMUL, uniforms: { uTime: { value: 0 }, uA: { value: 1 }, tN: { value: noiseTex }, ...palU(PAL.water) }, vertexShader: wyrmVS, fragmentShader: fs });
  add(wy(wyrmFS)); add(wy(finFS)); add(meteorMat); add(stormMat); add(airMat); add(slateMat); add(slateInk); add(coalMat); for (const m of [fangMat, inkMat]) { const im = new THREE.InstancedMesh(fangGeos[0], m, 1); im.setColorAt(0, new THREE.Color(0, 0, 0)); keep.add(im); } keep.add(stoneMesh(rockGeo, rockMat));
  keep.add(beastModel(MONSTERS.slime).g);
  { const R = houndRig(); for (const m of [houndMat, houndInk, R.ghosts[0].m.material]) { const s = new THREE.SkinnedMesh(R.geo, m); s.bind(R.skel, new THREE.Matrix4()); keep.add(s); } keep.add(new THREE.Mesh(mawGeo, maw.mat)); }
  for (const t of [glyphTex, noiseTex, crackTex, starTex]) renderer.initTexture(t);
  airStroke(far, far, far, far, { w: 0.1 }); pairFor(true); pairFor(false);   // the two scrolls and the strokes in the air are made here, not in the middle of a fight
  scene.add(keep); const prev = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.compile(scene, camera); renderer.setRenderTarget(prev); keep.visible = false; Object.assign(FX, old);
  console.info(`Spell shaders ready in ${(performance.now() - t0).toFixed(0)} ms (${renderer.info.programs.length} programs)`);
}
