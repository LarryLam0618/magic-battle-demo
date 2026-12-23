/* ======================= 🔧 Debug panel (only with ?debug=1) ======================= */
// Live readout for play-testing: frame rate, what the hand tracker thinks each hand is doing,
// and where your head is for lean-to-move. Press ` (backquote) to hide or show it.
const dbg = { el: null, acc: 0, frames: 0, fps: 0, worst: 0, show: true };
if (DEBUG) {
  dbg.el = document.createElement('pre');
  dbg.el.id = 'debugPanel';
  dbg.el.style.cssText = 'position:fixed;right:12px;top:12px;z-index:50;margin:0;padding:8px 10px;min-width:230px;' +
    'background:rgba(6,12,26,.78);color:#cfe8ff;font:12px/1.45 ui-monospace,Menlo,monospace;border-radius:8px;pointer-events:none;white-space:pre';
  document.body.appendChild(dbg.el);
  renderer.info.autoReset = false;
  addEventListener('keydown', (e) => { if (e.key === '`') { dbg.show = !dbg.show; dbg.el.style.display = dbg.show ? '' : 'none'; } });
}
const GESTURE_NAMES = { none: '—', open: '張開 ✋', fist: '握拳 ✊', point: '指 ☝️', sword: '劍指 ✌️', claw: '爪 🤏', half: '半開' };
function updateDebug(rawDt) {
  // the renderer draws several passes a frame (scene, bloom, post): count them all, then reset
  const ri = renderer.info.render; dbg.calls = ri.calls; dbg.tris = ri.triangles; renderer.info.reset();
  dbg.acc += rawDt; dbg.frames++; dbg.worst = Math.max(dbg.worst, rawDt);
  if (dbg.acc < 0.25 || !dbg.show) return;              // refresh 4× a second
  dbg.fps = dbg.frames / dbg.acc;
  const worstMs = dbg.worst * 1000;
  dbg.acc = 0; dbg.frames = 0; dbg.worst = 0;
  const f = (v, d = 2) => (v >= 0 ? ' ' : '') + v.toFixed(d);
  const lean = face.neutral === null ? null : face.x - face.neutral;
  dbg.el.textContent = [
    `FPS   ${dbg.fps.toFixed(0).padStart(3)}   最慢 ${worstMs.toFixed(0)} ms`,
    `畫質  ${QUALITY}${perf.step ? " ↓" + perf.step : ""}   draw ${dbg.calls}   tri ${(dbg.tris / 1000).toFixed(0)}k`,
    '',
    `右手  ${hand.present ? GESTURE_NAMES[hand.gesture] || hand.gesture : '（未見到）'}`,
    `      張開度 ${f(hand.openness)}   儲氣 ${f(charge)}`,
    `左手  ${selector.present ? (ward.hand ? '五指 → 護盾 🛡️' : selector.count + ' 隻手指') : '（未見到）'}`,
    `屬性  ${ELEMS[elem].icon} ${ELEMS[elem].name}`,
    '',
    `頭部  ${track.face ? (face.present ? 'x ' + f(face.x) : '（未見到）') : '（偵測器未載入）'}`,
    `中心  ${face.neutral === null ? '校正中…' : f(face.neutral)}   側身 ${lean === null ? '—' : f(lean)}   遠近 ${lean === null ? '—' : f(face.ss - face.home)}`,
    `位置  ${f(move.x, 1)}, ${f(move.z, 1)} m   閃避冷卻 ${move.cd.toFixed(1)}s${move.iframe > 0 ? '  無敵中' : ''}`,
    '',
    `魔物  ${monsters.filter((m) => m.alive).length}   HP ${player.hp.toFixed(0)}   MP ${player.mp.toFixed(0)}`,
    '` 隱藏／顯示',
  ].join('\n');
}
