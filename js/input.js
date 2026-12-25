/* ======================= Input ======================= */
addEventListener('keydown', (e) => {
  if (e.code === 'Space' && inGame()) { keyCharging = true; e.preventDefault(); }
  if (e.code === 'KeyV' && !e.repeat) toggleView();
  if (/^Digit[1-4]$/.test(e.code)) selectElem(+e.code.slice(5) - 1, '鍵盤');
  if (e.code === 'KeyG' && !e.repeat) castLightning('G');
  if (e.code === 'KeyT' && !e.repeat) castSkyLightning('T');
  if (e.code === 'KeyF' && !e.repeat) raiseWall('F');
  if (e.code === 'KeyR' && !e.repeat) callHound('R');
  if (e.code === 'KeyE') frost.key = true;
  if (e.code === 'KeyX') fly.key = true;
  if (e.code === 'KeyZ' && !e.repeat) hop.key = true;
  if (e.code === 'KeyH' && !e.repeat) askFor('blank', '留白', () => castBlank('H'));
  if (e.code === 'KeyB' && !e.repeat) askFor('gate', '傳送門', () => openGates('B'));
  if (e.key === 'Shift' && !e.repeat) dodge(move.keyL ? -1 : move.keyR ? 1 : move.lastDir, 'Shift', !walkFree || move.keyL || move.keyR ? 0 : move.keyF ? 1 : move.keyB ? -1 : 0);
  if (e.code === 'KeyA') { move.keyL = true; move.lastDir = -1; }
  if (e.code === 'KeyD') { move.keyR = true; move.lastDir = 1; }
  if (e.code === 'KeyW') move.keyF = true;
  if (e.code === 'KeyS') move.keyB = true;
  if (e.code === 'KeyC' && !e.repeat && track.on && inGame()) { recalibrateLean(); flashMsg = '🧍 坐定唔好郁，重新記住緊你嘅坐姿…'; flashMsgUntil = performance.now() + 2500; }
  if (e.code === 'KeyQ' && !e.repeat) { slash.q = true; slashStart('mouse'); if (mouseAim) slashAddPoint(mouseAim.x * innerWidth, mouseAim.y * innerHeight); }
});
addEventListener('keyup', (e) => {
  if (e.code === 'Space' && keyCharging) { keyCharging = false; fire('空白鍵'); }
  if (e.code === 'KeyE') frost.key = false;
  if (e.code === 'KeyX') fly.key = false;
  if (e.code === 'KeyZ' && hop.key) { hop.key = false; askFor('hop', '瞬移', () => hopGo('Z')); }
  if (e.code === 'KeyA') move.keyL = false;
  if (e.code === 'KeyD') move.keyR = false;
  if (e.code === 'KeyW') move.keyF = false;
  if (e.code === 'KeyS') move.keyB = false;
  if (e.code === 'KeyQ') { slash.q = false; if (slash.src === 'mouse') slashRelease('Q'); }
});
addEventListener('blur', () => {   // another window took over: the key-up will never arrive, so let go of everything held
  keyCharging = mouseCharging = frost.key = fly.key = hop.key = ward.mouse = move.keyL = move.keyR = move.keyF = move.keyB = false;
  if (slash.q) { slash.q = false; if (slash.src === 'mouse') slashRelease('Q'); }
});
let mouseDownT = 0;
renderer.domElement.addEventListener('mousedown', (e) => {
  if (e.button === 0 && inGame()) { mouseCharging = true; mouseDownT = performance.now(); }
  if (e.button === 2) ward.mouse = true;
});
renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('mouseup', (e) => {
  if (e.button === 0 && mouseCharging) {
    mouseCharging = false;
    if (performance.now() - mouseDownT < 180 && charge < 0.35) { charge = 0; castLightning('輕按'); }   // a quick tap is lightning
    else fire('滑鼠');
  }
  if (e.button === 2) ward.mouse = false;
});
addEventListener('mousemove', (e) => { if (slash.q) { slashAddPoint(e.clientX, e.clientY); return; } mouseAim = { x: e.clientX / innerWidth, y: e.clientY / innerHeight }; });
addEventListener('wheel', (e) => { if (inGame()) selectElem((elem + (e.deltaY > 0 ? 1 : 3)) % 4, '滾輪'); });

/* ======================= MediaPipe: two hands ======================= */
// right hand (on screen) = caster: open to charge, fist / push to fire, position aims.
// left hand = selector: number of raised fingers picks the element.
const video = $('video'), overlay = $('overlay'), octx = overlay.getContext('2d');
let handLandmarker = null, drawer = null, lastVideoTime = -1;
const hand = { present: false, gesture: 'none', openness: 0.6, x: 0.5, y: 0.5, scaleHist: [], fistFrames: 0, lostAt: 0 };
const selector = { present: false, count: 0, last: -1, stable: 0 };
const AIM_CENTER_X = 0.58;   // a right hand naturally rests a little right of centre
const HAND_OPT = { baseOptions: { modelAssetPath: MODEL_URL }, runningMode: 'VIDEO', numHands: 2, minHandDetectionConfidence: 0.6, minHandPresenceConfidence: 0.5, minTrackingConfidence: 0.5 };
// Tracking runs on its own thread (js/track-worker.js): the game hands over a video frame, keeps drawing, and uses the answer when it comes.
// Where that is not possible, or the thread stops answering, it runs here between two frames, as before.
const track = { on: false, worker: null, busy: false, wait: 0, res: [], at: 0, n: 0, ms: 0, lag: 0, last: 0, gap: 40 };
const grab = () => ('VideoFrame' in window ? new VideoFrame(video, { timestamp: performance.now() * 1000 }) : createImageBitmap(video));
async function initWorker() {
  const code = await fetch('js/track-worker.js', { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error(`track-worker.js ${r.status}`); return r.text(); });
  const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' })), w = new Worker(url);
  try {
    await new Promise((ok, no) => { const late = setTimeout(() => no(new Error('no answer in 90 s')), 90000); w.onerror = (e) => { clearTimeout(late); no(new Error(e.message || 'worker error')); }; w.onmessage = ({ data }) => { clearTimeout(late); if (data.ready) { track.face = data.face; ok(); } else no(new Error(data.fail)); };
      w.postMessage({ init: { bundle: BUNDLE_URL, wasm: WASM_URL, handOpt: HAND_OPT, faceOpt: FACE_OPT, delegate: DEBUG ? new URLSearchParams(location.search).get('delegate') : null } }); });
  } catch (e) { w.terminate(); throw e; } finally { URL.revokeObjectURL(url); }
  w.onerror = (e) => trackHere(e.message);
  w.onmessage = ({ data }) => { if (track.worker !== w) return; track.busy = false; if (data.fail) { trackHere(data.fail); return; } track.res.push(data); track.n++; track.ms += (data.ms - track.ms) * 0.1; track.lag += (performance.now() - data.t - track.lag) * 0.1; if (!document.hidden && track.res.length < 3) lookAt(performance.now()); openGate(); };   // straight on to the next webcam frame, without waiting for the game
  track.worker = w;
}
async function initHere() {
  const fileset = await FilesetResolver.forVisionTasks(WASM_URL), opts = (delegate) => ({ ...HAND_OPT, baseOptions: { ...HAND_OPT.baseOptions, delegate } });
  try { handLandmarker = await HandLandmarker.createFromOptions(fileset, opts('GPU')); }
  catch (e) { console.warn('GPU delegate failed, using CPU', e); handLandmarker = await HandLandmarker.createFromOptions(fileset, opts('CPU')); }
  await initFace(fileset); track.face = !!faceDetector;
}
async function trackHere(why) { if (!track.worker) return; console.warn('Tracking thread stopped, tracking in the game instead:', why); track.worker.terminate(); track.worker = null; track.busy = track.face = false; track.res.length = 0; try { await initHere(); } catch (e) { console.error(e); } }
async function initHands() {
  drawer = new DrawingUtils(octx);
  try { await initWorker(); } catch (e) { console.warn('Tracking thread unavailable, tracking in the game instead:', e.message); await initHere(); }
  track.on = true;
}
const lmP = (lm, i, A) => ({ x: lm[i].x * A, y: lm[i].y });
const lmD = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
// 🐕 the hound sign: index and little finger up as ears, middle and ring held straight out to meet the thumb as a muzzle.
// From the side one ear hides the other and the tracker guesses it wrong, so one clear ear is enough when the muzzle is clear:
// its two fingers bend at the knuckle but stay straight after it, which a pointing hand or a fist never does.
function houndSign(lm, wl, A) {
  const p = lm.map((q) => ({ x: q.x * A, y: q.y, z: 0 })), D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), w = p[0], s = Math.max(D(w, p[5]), D(w, p[9]), D(w, p[17]), D(p[5], p[17]) * 1.1, 1e-4);
  const a = D(p[4], p[12]) / s, b = D(p[4], p[16]) / s; if (Math.min(a, b) > 0.42 || Math.max(a, b) > 0.7) return false;   // the muzzle is closed
  const up = (m) => D(p[m + 3], w) > D(p[m + 1], w) * 1.15 && D(p[m + 3], p[4]) > 0.58 * s, low = (m) => D(p[m + 3], w) < D(p[m + 1], w) * 1.25, ears = [up(5), up(17)];
  if (!ears[0] && !ears[1]) return false; if (ears[0] && ears[1] && low(9) && low(13)) return true;
  if (!wl) return false; const S = D(wl[0], wl[9]);
  const straight = (m) => { const u = D(wl[m], wl[m + 1]), v = D(wl[m + 1], wl[m + 2]), t = D(wl[m], wl[m + 2]), d = D(wl[m + 3], wl[m]) / S; return (u * u + v * v - t * t) / (2 * u * v) < -0.45 && (d > 0.6 || (d > 0.36 && D(p[m + 3], p[m]) > 0.5 * s)); };
  if (!straight(9) || !straight(13)) return false;
  const cs = (q, x, y) => { const a0 = q[x], a1 = q[x + 3], b0 = q[y], b1 = q[y + 3]; return ((a1.x - a0.x) * (b1.x - b0.x) + (a1.y - a0.y) * (b1.y - b0.y) + (a1.z - a0.z) * (b1.z - b0.z)) / (D(a0, a1) * D(b0, b1) + 1e-9); }, apart = (x, y) => cs(p, x, y) < 0.9 || cs(wl, x, y) < 0.77;
  return (ears[0] && apart(5, 9)) || (ears[1] && apart(17, 13));
}
// a few good frames call the hound, a few bad ones are forgiven; the sign must be let go before it can call again
const houndHand = { k: 0, held: false, skip: 0, t: 0 };
function trackHoundSign(seen, now) { const h = houndHand, dt = Math.min(now - h.t, 120) / 150; h.t = now; h.k = clamp(h.k + (seen ? dt : -dt * 0.6), 0, 1.4); if (h.k >= 0.95 && !h.held) { h.held = true; askFor('hound', '🐕 神犬', () => callHound('狗仔手勢')); } if (h.k <= 0) h.held = false; }
const casterRead = new HandReader(), pickerRead = new HandReader(), palmX = new Steady(1.6, 7), palmY = new Steady(1.6, 7), tipX = new Steady(3, 11), tipY = new Steady(3, 11);
function analyzeCaster(lm, wl, now, hound = false) {
  const A = video.videoWidth / video.videoHeight || 4 / 3, r = casterRead.look(lm, wl, A, now, hound), before = hand.gesture, g = casterRead.name;
  hand.openness = casterRead.out.reduce((s, v) => s + v, 0) / 4; hand.gesture = g; hand.size = r.size; hand.seenAt = now;
  let cx = 0, cy = 0; for (const i of [0, 5, 9, 13, 17]) { cx += lm[i].x; cy += lm[i].y; }
  hand.x = palmX.add(1 - cx / 5, now); hand.y = palmY.add(cy / 5, now);
  if (g === 'open') hand.openAt = now;
  if (g === 'point' || g === 'sword' || r.now.point > 0.45) hand.tip = { x: 1 - lm[8].x, y: lm[8].y, t: now };   // what the finger points at on the map
  if (g === 'pinch' || r.now.pinch) hand.scaleHist = [];   // thumb and first finger together: choosing a place, not pushing
  if (g === 'lift' || r.now.lift > 0.4) { hand.liftAt = now; hand.scaleHist = []; } trackLift('c', g === 'lift', hand.x, hand.y, now);   // 🫴 held out level, as if lifting something = fly
  // ⚡ a flick with the index finger = lightning. The fingertip is measured in hand lengths, so a turn of the wrist is enough and the distance to the camera does not matter
  const H = hand.posHist = hand.posHist || [], one = g === 'point' || r.now.point > 0.55; if (one) hand.pointAt = now;
  H.push({ t: now, x: (1 - lm[8].x) * A, y: lm[8].y, wx: (1 - lm[0].x) * A, wy: lm[0].y, up: lm[8].y < lm[0].y - r.size * 1.1, one }); while (H.length && now - H[0].t > Math.max(170, track.gap * 2.6)) H.shift();   // always at least three looks
  if (now - (hand.pointAt || 0) < 160 && !hound && H.length > 2 && now - handTrack.lastFlick > 500 && H.filter((h) => h.one).length > 1) {
    const e = H[H.length - 1]; let far = 0, o = H[0]; for (const h of H) { const d = Math.hypot(e.x - h.x, e.y - h.y); if (d > far) { far = d; o = h; } }
    if (far > Math.max(r.size * 0.95, 0.13)) { handTrack.lastFlick = now; H.length = 0; if (o.up && e.y - o.y > far * 0.75) askFor('sky', '🌩️ 天雷', () => castSkyLightning('食指朝天一劈')); else askFor('thunder', '⚡ 雷擊', () => castLightning('食指一揮')); }
  }
  // 🗡️ sword fingers draw a path with the index fingertip; lowering them releases the slash
  if (g === 'sword' || (slash.drawing && slash.src === 'hand' && r.now.sword > 0.35)) { hand.swordAt = now; if (!slash.drawing) { tipX.reset(); tipY.reset(); slashStart('hand'); } slashAddPoint((1 - tipX.add(lm[8].x, now)) * innerWidth, tipY.add(lm[8].y, now) * innerHeight, now); }
  else if (slash.drawing && slash.src === 'hand' && now - (hand.swordAt || 0) > 130) slashRelease('劍指');   // a misread look or two does not break the stroke
  // ❄️ a claw held for a moment = frost
  hand.clawT = clamp((hand.clawT || 0) + (g === 'claw' ? 1 : -1.5) * Math.min(track.gap, 100), 0, 320); frost.hand = hand.clawT > (frost.hand ? 60 : 200);
  // 🫸 the palm pushed forward, or the hand closed, lets the spell go
  hand.scaleHist.push({ t: now, s: r.size }); while (hand.scaleHist.length && now - hand.scaleHist[0].t > 380) hand.scaleHist.shift();
  if (g !== 'fist' && !hound && now - (hand.liftAt || 0) > 450 && hand.scaleHist.length > 2 && r.size / Math.min(...hand.scaleHist.map((h) => h.s)) > 1.27 && charge >= MIN_CHARGE) { if (fire('推掌')) hand.scaleHist = []; }
  if (g === 'fist' && before !== 'fist') { hand.fistAt = now; if (!fire('握拳') && inGame() && !player.dead && !cineOn()) { if (charge >= MIN_CHARGE) { wish.fn = () => fire('握拳'); wish.until = performance.now() + 450; } else if (now - (hand.openAt || 0) < 700 && now - wish.told > 2500) { wish.told = now; tell('✊ 認到握拳，但儲氣未夠：張開手掌耐少少', 1100); } } }
}
function analyzeSelector(lm, wl, now) {
  const A = video.videoWidth / video.videoHeight || 4 / 3, r = pickerRead.look(lm, wl, A, now, false); let n = 0; pickerRead.out.forEach((v) => { if (v > 0.5) n++; }); selector.count = n;
  pinchHand.size = r.size; if (pickerRead.name === 'pinch' || r.now.pinch) { ward.hand = false; selector.last = -1; return; }   // it holds one side of the scroll
  trackLift('s', pickerRead.name === 'lift', 1 - (lm[0].x + lm[9].x) / 2, (lm[0].y + lm[9].y) / 2, now); if (pickerRead.name === 'lift' || r.now.lift > 0.4) { ward.hand = false; selector.last = -1; return; }   // 🫴 this hand can do the flying while the other one casts
  // 🛡️ all five fingers (thumb out too) = ward; four fingers with the thumb tucked = wind
  selector.thumb = clamp((selector.thumb || 0) + (r.thumbOut ? 1 : -1) * Math.min(track.gap, 100) / 90, -1, 1); ward.hand = n === 4 && selector.thumb > (ward.hand ? -0.5 : 0);
  if (ward.hand) { selector.last = -1; return; }
  if (n !== selector.last) { selector.last = n; selector.at = now; selector.done = false; }
  if (n >= 1 && !selector.done && now - selector.at >= 130) { selector.done = true; if (elem !== n - 1) selectElem(n - 1, '左手'); }   // held for a moment, however fast the tracking runs
}
function processHands(now) {
  if (!track.on) return;
  while (track.res.length) useTracking(track.res.shift());
  if (track.busy) { if (++track.wait > 400) trackHere('no answer for 400 frames'); return; }
  lookAt(now);
}
function lookAt(now) {   // take the newest webcam frame, if there is one, and ask where the hands and the face are
  if (track.worker && !hand.present && !selector.present && now - track.at < 60) return;   // nobody there: no hurry
  if (video.readyState < 2 || video.currentTime === lastVideoTime || !(track.worker || handLandmarker)) return;
  lastVideoTime = video.currentTime;
  if (hound.on && cine.play && houndHand.skip++ % 3) return;   // nobody aims during the hound's shots: give that time to the picture
  const idle = !hand.present && !selector.present && now - (hand.lostAt || 0) > 500 && houndHand.skip++ % 2;   // searching an empty picture is the slowest job of all: look for hands and for the face in turn
  if (idle) face.frame = 0; const wantHands = !idle, wantFace = track.face && !(face.frame++ % 2);   // for the face every other video frame is plenty
  if (!wantHands && !wantFace) return;
  if (track.worker) {
    const w = track.worker, give = (img) => { if (track.worker === w) w.postMessage({ img, t: now, wantHands, wantFace }, [img]); else img.close(); }, miss = (e) => { track.busy = false; console.warn('Frame skipped:', e.message); };
    track.busy = true; track.wait = 0; track.at = now; try { const img = grab(); if (img.then) img.then(give).catch(miss); else give(img); } catch (e) { miss(e); } return;
  }
  const r = { t: now }; if (wantHands) r.hands = handLandmarker.detectForVideo(video, now); if (wantFace) r.face = { box: faceDetector.detectForVideo(video, now).detections[0]?.boundingBox || null };
  track.n++; useTracking(r);
}
function useTracking(r) {
  if (overlay.width !== video.videoWidth) { overlay.width = video.videoWidth; overlay.height = video.videoHeight; }
  if (r.hands) useHands(r.hands, r.t);
  if (r.face) useFace(r.face.box, r.t);
}
function useHands(res, now) {
  track.gap += (clamp(now - track.last, 15, 120) - track.gap) * 0.1; track.last = now;   // milliseconds between two looks at the hands
  octx.clearRect(0, 0, overlay.width, overlay.height);
  const A = video.videoWidth / video.videoHeight || 4 / 3, hs = (res.landmarks || []).map((lm, i) => ({ lm, wl: res.worldLandmarks?.[i], x: 1 - (lm[0].x + lm[9].x) / 2, y: (lm[0].y + lm[9].y) / 2, hound: houndSign(lm, res.worldLandmarks?.[i], A) }));
  trackHoundSign(hs.some((h) => h.hound), now); checkLight(now);
  const { caster, picker } = giveRoles(hs, now), draw = (lm, line, dot, w, rad) => { drawer.drawConnectors(lm, HandLandmarker.HAND_CONNECTIONS, { color: line, lineWidth: w }); drawer.drawLandmarks(lm, { color: '#ffffff', fillColor: dot, lineWidth: 1, radius: rad }); };
  if (caster) {
    hand.present = true; analyzeCaster(caster.lm, caster.wl, now, caster.hound);
    const col = hand.gesture === 'open' ? ELEMS[elem].css : hand.gesture === 'fist' ? '#3f7bff' : hand.gesture === 'hound' || hand.gesture === 'pinch' ? '#ffcf5a' : hand.gesture === 'lift' ? '#8dffc8' : '#c8f6ff'; draw(caster.lm, col, col, 4, 3);
    const bad = handTrouble(caster.lm, hand.size); coachSay(bad || SIGN_NAMES[hand.gesture] || '', !!bad);
  } else if (hand.present && now - hand.seenAt > 230) {   // gone for good, not just for a look or two
    hand.lostAt = now; hand.present = false; hand.gesture = 'none'; hand.scaleHist = []; hand.clawT = 0; frost.hand = false; casterRead.reset(); if (slash.drawing && slash.src === 'hand') slashRelease('劍指');
  }
  if (!hand.present) coachSay(coach.dark ? '⚠️ 光線太暗，開多盞燈' : SIGN_NAMES.none, coach.dark);
  if (picker) { selector.present = true; selector.seenAt = now; if (picker.hound) { ward.hand = false; selector.last = -1; } else analyzeSelector(picker.lm, picker.wl, now); draw(picker.lm, '#ffd166', '#ffd166', 3, 2); }
  else if (now - (selector.seenAt || 0) > 230) { selector.present = false; ward.hand = false; selector.last = -1; pickerRead.reset(); }
  trackPinch(caster, picker, now); trackHold(caster, picker, now); if (hold3.k > 0) coachSay('⚪ 抱圓・留白'); if (hold3.k <= 0) trackBothHandsDown(now, caster ? caster.y : null, picker ? picker.y : null);   // 🧱 both hands pushed down
}

/* ======================= Start screen & boot ======================= */
const setLoading = (msg, err = false) => { $('loading').textContent = msg; $('loading').classList.toggle('err', err); };
const isMobile = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
if (isMobile) $('mobileNote').textContent = '📱 呢個遊戲要用電腦嘅 Chrome／Edge 玩（要鏡頭、雙手同較強嘅顯示卡）。';
function begin() { started = true; $('start').style.display = 'none'; openMap(); }
video.addEventListener('loadedmetadata', () => { $('cam').style.aspectRatio = `${video.videoWidth} / ${video.videoHeight}`; });
async function openCamera(say) {
  if (track.on) return; say('正在開啟鏡頭…');
  const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: 'user' }, audio: false });
  video.srcObject = stream; await video.play();
  $('cam').classList.add('on');
  say('正在載入 MediaPipe 手部模型（第一次可能要幾秒）…');
  await initHands();
}
$('btnCam').onclick = async () => {
  initAudio(); $('btnCam').disabled = true;
  try {
    await openCamera(setLoading); begin();
  } catch (err) {
    console.error(err);
    setLoading(`開唔到鏡頭／模型：${err.message || err.name}。可以撳「用滑鼠玩」。`, true);
    $('btnCam').disabled = false;
  }
};
$('btnMouse').onclick = () => { initAudio(); begin(); };
$('qualitySel').value = QUALITY;
$('qualitySel').onchange = (e) => { try { localStorage.setItem('mb_quality', e.target.value); } catch (err) {} location.reload(); };
// the hero is the largest file, so on a slow connection the start buttons wait for it (two minutes at most)
let heroReady; const heroFirst = Promise.race([new Promise((r) => { heroReady = r; }), new Promise((r) => setTimeout(r, 120000))]);
Promise.all([loadMonsters(), heroFirst.then(() => vrmState.vrm || loadWizard())]).then(() => {   // the Wizard only stands in when no hero came
  setLoading('準備好！');
  if (!isMobile) { $('btnCam').disabled = $('btnMouse').disabled = $('btnDuo').disabled = false; knock(); }
}).catch((e) => {
  console.error(e);
  setLoading('載入 3D 素材失敗：請確認 assets 資料夾喺 HTML 旁邊，並經 server（例如 python3 -m http.server）開網頁。', true);
});

