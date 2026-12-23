/* Hand and face tracking on its own thread, so the picture never waits for it. Not part of the joined game module: input.js starts it.
   A classic worker on purpose: MediaPipe loads its WASM with importScripts(), which module workers do not have. */
let hands = null, one = null, face = null, seen = 0, since = 0;
// Asked for two hands, the tracker searches the whole picture on every frame until it has both. With one hand up a second tracker that only
// ever wants one follows it at almost half the cost, and every few frames the full search looks whether the other hand has come up.
const LOOK_AGAIN = 6;
function detectHands(img, t) {
  if (one && seen === 1 && ++since < LOOK_AGAIN) { const r = one.detectForVideo(img, t); if (r.landmarks.length) return r; }
  since = 0; const r = hands.detectForVideo(img, t); seen = r.landmarks.length; return r;
}
const make = async (C, files, opt) => { try { return await C.createFromOptions(files, opt('GPU')); } catch (e) { return C.createFromOptions(files, opt('CPU')); } };
async function init({ bundle, wasm, handOpt, faceOpt, delegate }) {
  const v = await import(bundle), files = await v.FilesetResolver.forVisionTasks(wasm), on = (o) => (d) => ({ ...o, baseOptions: { ...o.baseOptions, delegate: delegate || d } });
  hands = await make(v.HandLandmarker, files, on(handOpt));
  try { one = await make(v.HandLandmarker, files, on({ ...handOpt, numHands: 1 })); } catch (e) { one = null; }
  try { face = await make(v.FaceDetector, files, on(faceOpt)); } catch (e) { face = null; }
  const blank = new OffscreenCanvas(640, 480); blank.getContext('2d').fillRect(0, 0, 640, 480);   // the first look is slow (shaders are built), so it happens here
  hands.detectForVideo(blank, 1); one?.detectForVideo(blank, 1); face?.detectForVideo(blank, 1); postMessage({ ready: true, face: !!face });
}
onmessage = async ({ data }) => {
  if (data.init) { try { await init(data.init); } catch (e) { postMessage({ fail: String(e && e.message || e) }); } return; }
  const { img, t, wantHands, wantFace } = data, t0 = performance.now(), out = { t };
  try {
    if (wantHands) { const r = detectHands(img, t); out.hands = { landmarks: r.landmarks, worldLandmarks: r.worldLandmarks }; }
    if (wantFace && face) { const b = face.detectForVideo(img, t).detections[0]?.boundingBox; out.face = { box: b ? { originX: b.originX, originY: b.originY, width: b.width, height: b.height } : null }; }
  } catch (e) { out.fail = String(e && e.message || e); }
  img.close(); out.ms = performance.now() - t0; postMessage(out);
};
