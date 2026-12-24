/* ======================= 👥 Who you play: two brush-mages, one idea ======================= */
// He is a white brush dipped in ink. She is the ink itself, sealed in cinnabar: dark hair with red ends and a landscape worn as a skirt.
// Both start from a CC0 VRoid sample body; what differs between them is listed here, what they wear is built in outfit.js.
const CAST = {
  him: { id: 'him', name: '男執筆人', file: './assets/characters/fumiriya.vrm', lookKey: 'mb_look', look: { hair: '#f4efe6', top: '#34303f', bottom: '#2a2734', eyes: '#f0a02c' },
    shoes: '#26222f', brow: 0x3a3448, dip: 0x302c3a, w: 1, waistZ: 0,   // w: how wide the body is, for everything that hangs around it
    face: { x: 0.0008, eye: 0.0405, y: 1.7262, wide: 0.15, tall: 0.36, jaw: 0.13, jawY: [1.703, 1.655] } },
  her: { id: 'her', name: '女執筆人', file: './assets/characters/shibu.vrm', lookKey: 'mb_look_her', look: { hair: '#2c2a46', top: '#2b2738', bottom: '#f7f0e2', eyes: '#d8452e' }, her: true,
    shoes: '#4a1a1c', brow: 0x2a2740, dip: 0xcf3c22, w: 0.86, waistZ: -0.022,
    face: { x: 0, eye: 0.0405, y: 1.4462, wide: 0.06, tall: 0.2, jaw: 0.05, jawY: [1.42, 1.375] } },
};
let castId = 'him'; try { const s = localStorage.getItem('mb_hero'); if (CAST[s]) castId = s; } catch (e) { /* private mode */ }
const baseLook = () => (vrmState.cast ? vrmState.cast.look : {});   // used where the player has not picked a colour
const markHero = () => document.querySelectorAll('.heroPick button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.hero === (vrmState.vrm && !vrmState.cast && !vrmState.loading ? '' : castId))));
// Only the chosen model is downloaded. The one on stage stays until the next is ready; a click during a download simply changes what comes after it.
async function pickHero(id) {
  castId = id; try { localStorage.setItem('mb_hero', id); } catch (e) { /* private mode */ } markHero(); if (vrmState.loading) return;
  const go = [$('btnCam'), $('btnMouse'), $('btnDuo')], ready = !go[1].disabled; go.forEach((b) => { b.disabled = true; });
  while (vrmState.cast?.id !== castId) { const want = castId; await loadVRM(CAST[want].file, CAST[want].name, CAST[want]); if (want === castId) break; }
  if (vrmState.cast && vrmState.cast.id !== castId) castId = vrmState.cast.id;   // it could not be loaded: keep who is there
  markHero(); heroReady(); if (ready && !isMobile) { go.forEach((b) => { b.disabled = false; }); setLoading('準備好！'); }
}
document.querySelectorAll('.heroPick button').forEach((b) => { b.onclick = () => pickHero(b.dataset.hero); }); markHero();
