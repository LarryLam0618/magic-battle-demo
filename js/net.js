/* ======================= 🔗 Two computers and a line between them ======================= */
// The two browsers talk straight to each other (WebRTC). Only to find each other do they need a third: a public meeting point, the one the
// PeerJS project keeps open for everybody. It hears a random room code and the technical greeting of the two browsers, nothing about the game.
// Two lines are laid: `say` brings everything, in order (what happened); `now` may lose a word (where everybody is, twenty times a second).
// What comes in is never trusted: it is a list, its first word has to be one we know, and every number is checked where it is used.
const coop = { on: false, me: 0, eye: 0, stare: 0, lost: false, brief: false, get host() { return coop.on && coop.me === 0; }, get guest() { return coop.on && coop.me === 1; } };   // on: a battle for two is going on; me: 0 opened the room, 1 came in; eye: whom the boss is looking at
const MEET = 'wss://0.peerjs.com/peerjs', ROOM = 'mbduo1-', STUN = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }], CODE_ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const link = { state: 'off', code: '', ws: null, pc: null, say: null, now: null, far: '', line: '', wait: [], beat: 0, timer: 0, at: 0, rtt: 0, onState() {}, onWord() {}, onNow() {} };   // state: off, asking, waiting (for somebody to come in), joining, open
const randomCode = (n) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (v) => CODE_ABC[v % CODE_ABC.length]).join('');
const cleanCode = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
function linkState(state, why = '') { link.state = state; link.onState(state, why); }

/* ---- the meeting point ---- */
function meetAt(id, onOpen) {
  const ws = new WebSocket(`${MEET}?key=peerjs&id=${id}&token=${randomCode(12)}&version=1.5.4`); link.ws = ws;
  link.beat = setInterval(() => { if (ws.readyState === 1) ws.send('{"type":"HEARTBEAT"}'); }, 5000);
  ws.onmessage = (e) => { if (link.ws !== ws) return; let m; try { m = JSON.parse(e.data); } catch (err) { return; } if (m.type === 'OPEN') onOpen(); else heedMeeting(m).catch((err) => { console.warn('link', err); hangUp('連唔到線，請再試一次'); }); };
  ws.onerror = () => { if (link.ws === ws && link.state !== 'open') hangUp('去唔到配對服務，睇下個網絡通唔通'); };
  ws.onclose = () => { if (link.ws === ws && link.state !== 'open' && link.state !== 'off') hangUp('同配對服務斷咗線，請再試一次'); };
}
// the meeting point only passes on letters written the way PeerJS writes them, so every one says which line it is about
const toMeeting = (type, payload) => { if (link.ws?.readyState === 1) link.ws.send(JSON.stringify({ type, dst: link.far, payload: { ...payload, type: 'data', connectionId: link.line } })); };
const plainSdp = (d) => ({ type: d.type, sdp: d.sdp });
async function heedMeeting(m) {
  if (m.type === 'ID-TAKEN') { leaveMeeting(); if (link.state === 'asking') openRoom(); return; }
  if (m.type === 'ERROR' || m.type === 'INVALID-KEY') { hangUp('配對服務暫時用唔到，等陣再試'); return; }
  if (m.type === 'EXPIRE' && link.state === 'joining' && !link.pc?.remoteDescription) { hangUp('搵唔到呢間房：睇下房號啱唔啱，同埋房主有冇開住個遊戲'); return; }
  if (m.type === 'OFFER' && link.state === 'waiting' && m.payload?.sdp) {   // somebody is at the door
    link.far = String(m.src); link.line = String(m.payload.connectionId || ''); layLine(); link.pc.ondatachannel = (e) => holdLine(e.channel); await link.pc.setRemoteDescription(m.payload.sdp); await link.pc.setLocalDescription(await link.pc.createAnswer()); toMeeting('ANSWER', { sdp: plainSdp(link.pc.localDescription) }); await lateOnes();
  } else if (m.type === 'ANSWER' && link.state === 'joining' && m.src === link.far && m.payload?.sdp) { await link.pc.setRemoteDescription(m.payload.sdp); await lateOnes(); }
  else if (m.type === 'CANDIDATE' && m.src === link.far && m.payload?.candidate) { if (link.pc?.remoteDescription) await link.pc.addIceCandidate(m.payload.candidate).catch(() => {}); else link.wait.push(m.payload.candidate); }
}
async function lateOnes() { for (const c of link.wait.splice(0)) await link.pc.addIceCandidate(c).catch(() => {}); }
function leaveMeeting() { clearInterval(link.beat); const ws = link.ws; link.ws = null; if (ws) { ws.onclose = ws.onerror = null; ws.close(); } }

/* ---- the line itself ---- */
function layLine() {
  const pc = link.pc = new RTCPeerConnection({ iceServers: STUN }); clearTimeout(link.timer);
  pc.onicecandidate = (e) => { if (e.candidate && link.pc === pc) toMeeting('CANDIDATE', { candidate: e.candidate.toJSON() }); };
  pc.onconnectionstatechange = () => { if (link.pc === pc && pc.connectionState === 'failed') noWay(); };
  link.timer = setTimeout(() => { if (link.pc === pc && link.state !== 'open') noWay(); }, 20000);
}
// no way through: whoever opened the room keeps it open for the next try
function noWay() { const was = link.state; if (was === 'open') { hangUp('同隊友斷咗線'); return; } if (was === 'waiting') { dropLine(); link.onState('waiting', '有人想入嚟但係連唔到。如果其中一邊開住 VPN，閂咗佢再試'); return; } hangUp('連唔到隊友。如果其中一邊開住 VPN，閂咗佢再試；都唔得就轉第二個 Wi-Fi 或者手機熱點'); }
function holdLine(ch) {
  if (ch.label !== 'say' && ch.label !== 'now') return; link[ch.label] = ch;
  ch.onopen = () => { if (link.say?.readyState === 'open' && link.now?.readyState === 'open' && link.state !== 'open') { clearTimeout(link.timer); link.at = performance.now(); leaveMeeting(); linkState('open'); } };
  ch.onclose = () => { if (link.state === 'open' && link[ch.label] === ch) hangUp('同隊友斷咗線'); };
  ch.onmessage = (e) => { if (typeof e.data !== 'string' || e.data.length > 20000) return; let m; try { m = JSON.parse(e.data); } catch (err) { return; } if (!Array.isArray(m)) return; link.at = performance.now(); (ch.label === 'say' ? link.onWord : link.onNow)(m); };
  if (ch.readyState === 'open') ch.onopen();
}
function openRoom() { hangUp(); coop.me = 0; link.code = randomCode(5); linkState('asking'); meetAt(ROOM + link.code, () => linkState('waiting')); }
function joinRoom(code) {
  hangUp(); coop.me = 1; link.code = cleanCode(code); if (link.code.length < 5) { linkState('off', '房號有五個字'); return; } link.far = ROOM + link.code; linkState('joining');
  meetAt(`${ROOM}g-${randomCode(12)}`, async () => { link.line = `dc_${randomCode(10).toLowerCase()}`; layLine(); holdLine(link.pc.createDataChannel('say')); holdLine(link.pc.createDataChannel('now', { ordered: false, maxRetransmits: 0 })); await link.pc.setLocalDescription(await link.pc.createOffer()); toMeeting('OFFER', { sdp: plainSdp(link.pc.localDescription), label: link.line, reliable: true, serialization: 'json' }); });
}
function dropLine() { clearTimeout(link.timer); const { pc, say, now } = link; link.pc = link.say = link.now = null; link.wait.length = 0; for (const c of [say, now]) if (c) { c.onclose = c.onmessage = null; } if (pc) { pc.onconnectionstatechange = pc.onicecandidate = null; pc.close(); } }
function hangUp(why = '') { const was = link.state; leaveMeeting(); dropLine(); link.far = ''; if (was !== 'off') linkState('off', why); }
// mail: something happened. post2: how things are at this moment
const mail = (...m) => { if (link.say?.readyState === 'open') link.say.send(JSON.stringify(m)); };
const postNow = (m) => { if (link.now?.readyState === 'open' && link.now.bufferedAmount < 4000) link.now.send(JSON.stringify(m)); };
// a hint to the other computer of what the boss does next; only the one who opened the room gives them
const cue = (...m) => { if (coop.host) mail(...m); };
addEventListener('pagehide', () => { if (link.state === 'open') mail('bye'); });
