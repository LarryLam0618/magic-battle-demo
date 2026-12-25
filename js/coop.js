/* ======================= 👥 Two against one: the room, the shared battle ======================= */
// The one who opened the room is the judge of the boss: what it does next, whom it looks at, how much strength it has left. Everything it does
// is said to the other computer as one word (cue('act', '火')) and both play the same scene. Each computer judges only its own hero: was I hit,
// did I hit. So nobody is ever struck by something their own screen did not show. Nothing slows down in a battle for two: there is one clock.
const DUO_V = 2, DUO_HP = { emp: 1.8, self: 2 }, HELP = { reach: 2.6, time: 3, hp: 45 }, SILENCE = 9000;
const duo = { place: 2, ready: [false, false], here: [false, false], hero: 'him', look: null, met: false, away: false, owed: 0, crack: 0, sendT: 0, sent: 0, boss: null, lostT: 0, lie: 0, help: 0, warned: false, lx: 0, lz: 0, lt: 0, dressed: false, eyeT: 0, beatT: 0 };
const r2 = (v) => Math.round(v * 100) / 100, flat3 = (v) => [r2(v.x), r2(v.y), r2(v.z)], num3 = (v, lo = -120, hi = 120) => (Number.isFinite(v) ? clamp(v, lo, hi) : 0), vec3 = (x, y, z) => new THREE.Vector3(num3(x), num3(y), num3(z)), elem3 = (i) => clamp(i | 0, 0, 3);
const allDown = () => player.dead && (!coop.on || mate.down), bossOn = () => (foe.on && foe.alive) || (rival.on && rival.alive);

/* ---- the room ---- */
const lbSay = (s, err = false) => { $('lbSay').textContent = s; $('lbSay').classList.toggle('err', err); };
function drawLobby() {
  const s = link.state; $('lbDoor').style.display = s === 'off' || s === 'joining' || s === 'asking' ? '' : 'none'; $('lbWait').style.display = s === 'waiting' ? '' : 'none'; $('lbTeam').style.display = s === 'open' ? '' : 'none'; $('lbRoom').textContent = link.code;
  for (const b of [$('lbOpen'), $('lbForm').querySelector('button')]) b.disabled = s !== 'off';
  const L = $('lbWho').children, me = coop.me; [[castId, duo.ready[me]], [duo.hero, duo.ready[1 - me]]].forEach(([h, ok], i) => { L[i].dataset.hero = h; L[i].classList.toggle('ok', ok); L[i].querySelector('small').textContent = ok ? '準備好' : '準備緊'; });
  document.querySelectorAll('#lbBoss button').forEach((b) => { b.setAttribute('aria-pressed', String(+b.dataset.place === duo.place)); b.disabled = me !== 0; }); $('lbCam').disabled = $('lbMouse').disabled = duo.ready[me];
}
function openLobby() { $('start').style.display = 'none'; $('lobby').style.display = 'grid'; lbSay(''); drawLobby(); }
$('btnDuo').onclick = () => { initAudio(); openLobby(); };
$('lbOpen').onclick = () => openRoom();
$('lbForm').onsubmit = (e) => { e.preventDefault(); joinRoom($('lbCode').value); };
$('lbBack').onclick = () => { hangUp(); $('lobby').style.display = 'none'; $('start').style.display = 'grid'; };
$('lbCopy').onclick = async () => {
  const at = `${location.origin}${location.pathname}?room=${link.code}`, home = /^(localhost|127\.|\[::1\])/.test(location.host); try { await navigator.clipboard.writeText(at); } catch (e) { lbSay(`複製唔到，請自己抄低：${at}`); return; }
  lbSay(home ? '複製咗。留意：呢個係本機版，條連結只係喺呢部電腦打得開。' : '複製咗，貼俾隊友就得。等緊隊友入嚟…');
};
document.querySelectorAll('#lbBoss button').forEach((b) => { b.onclick = () => { if (coop.me !== 0) return; duo.place = +b.dataset.place; mail('pick', duo.place); drawLobby(); }; });
$('lbMouse').onclick = () => { initAudio(); iAmReady(); };
$('lbCam').onclick = async () => {
  initAudio(); $('lbCam').disabled = $('lbMouse').disabled = true; try { await openCamera(lbSay); if (link.state === 'open') iAmReady(); } catch (e) { console.error(e); drawLobby(); lbSay(`開唔到鏡頭：${e.message || e.name}。可以改用滑鼠。`, true); }
};
function iAmReady() { duo.ready[coop.me] = true; mail('ready'); drawLobby(); lbSay(duo.ready[1 - coop.me] ? '出發！' : '等緊隊友準備…'); bothReady(); }
function bothReady() { if (coop.me === 0 && duo.met && duo.ready[0] && duo.ready[1] && !coop.on) setOut(duo.place); }
// somebody opened the page with a room in the address
function knock() { const code = cleanCode(new URLSearchParams(location.search).get('room')); if (code.length !== 5 || knock.done) return; knock.done = true; openLobby(); $('lbCode').value = code; joinRoom(code); }
link.onState = (s, why) => {
  if (s === 'open') { Object.assign(duo, { ready: [false, false], met: false, away: false }); const c = CAST[castId]; let own = {}; try { own = JSON.parse(localStorage.getItem(c.lookKey) || '{}') || {}; } catch (e) { /* private mode */ } mail('hi', DUO_V, castId, own); if (document.hidden) mail('away', true); clearInterval(duo.pulse); duo.beatT = 0; duo.pulse = setInterval(pulse, 1000); drawLobby(); lbSay('連到喇！'); sfxDing(); return; }
  if (s === 'off') { clearInterval(duo.pulse); if (coop.on) { alone(why); return; } }
  drawLobby(); lbSay(why || { asking: '開緊房…', waiting: '等緊隊友入嚟…', joining: '入緊房…', off: '' }[s] || '', !!why);
};
// a slow computer may stand still for a while as it builds a place. If it was this one, first hear what has come in meanwhile
function pulse() { const now = performance.now(), late = now - (duo.beatT || now); duo.beatT = now; if (link.state !== 'open') return; mail('beat'); if (late > 2500) link.at = now; if (now - link.at > (stillDressing() ? 40000 : SILENCE)) hangUp('太耐收唔到隊友嘅消息'); }
document.addEventListener('visibilitychange', () => { if (link.state === 'open') mail('away', document.hidden); });

/* ---- setting out together ---- */
function setOut(i) { const brief = i === 2 ? !!(saga.foe && foe.met) : rival.met; mail('go', i, brief); enterDuo(i, brief); }
function enterDuo(i, brief) {
  if (curtain.on) return; initAudio(); started = true; for (const k of ['start', 'lobby', 'end']) $(k).style.display = 'none'; document.body.classList.add('duo');
  Object.assign(coop, { on: true, eye: 0, stare: 2, brief }); Object.assign(duo, { place: i, here: [false, false], ready: [false, false], boss: null, owed: 0, crack: 0, lostT: 0, help: 0, warned: false }); showMate(false); map.king = true; $('eyeMark').textContent = ''; travel(i); setTimeout(dressUp, 700);
}
async function dressUp() {
  try { await dressMate(duo.hero, duo.look); } catch (e) { console.warn('friend', e); } if (!coop.on) return;
  move.x = move.target = move.was = coop.me ? 1.8 : -1.8; PLAYER_POS.set(move.x, groundH(move.x, 0), 0); mate.kept = null; placeMate(-move.x, 0); showMate(true); duo.here[coop.me] = true; mail('here');
}
const stillDressing = () => coop.on && !(duo.here[0] && duo.here[1]) && performance.now() - curtain.t < 60000;
function againTogether(i) { if (phase !== 'won' && phase !== 'lost') return; if (coop.me === 0) setOut(i); else mail('want', i); }
function duoEnd() { $('btnRetry').style.display = ''; $('btnRetry').textContent = `再戰${duo.place === 2 ? '無字帝' : '硯中人'}`; $('btnRetry').className = 'primary'; $('btnAgain').style.display = ''; $('btnAgain').className = 'secondary'; $('btnAgain').textContent = `去打${duo.place === 2 ? '硯中人' : '無字帝'}`; $('btnMap').className = 'secondary'; $('btnMap').textContent = '離開隊友，自己玩'; $('btnMap').before($('btnAgain')); }
function partWays() { coop.on = false; mail('bye'); hangUp(); putAway(); }
function putAway() { document.body.classList.remove('duo'); showMate(false); mateHud(); $('btnMap').textContent = '打開地圖'; $('btnMap').after($('btnAgain')); charModel.rotation.x = charModel.position.y = 0; duo.lie = 0; }
// the friend is gone: whoever is left goes on, against a boss with the strength for one
function alone(why) {
  const guest = coop.guest, ended = phase === 'won' || phase === 'lost'; coop.on = false; putAway(); coop.eye = coop.me = 0; mate.down = false;
  if (ended) { $('btnRetry').style.display = foe.on || rival.on ? '' : 'none'; $('btnAgain').style.display = 'none'; $('endGift').textContent = '隊友離開咗'; return; }
  banner('隊友離開咗', bossOn() ? '頭目嘅力減返，你一個人打落去' : why || '', 3800); for (const b of [foe, rival]) if (b.on && b.alive) { const k = b.hp / b.maxHp; b.maxHp = b.def.hp; b.hp = Math.max(1, k * b.maxHp); } if (player.dead && inGame()) getUp(HELP.hp);
  if (!guest) return; if (foe.on && foe.alive && foe.guard <= 0 && foe.down <= 0) { drop(); foe.run = [reign()]; } if (rival.on && rival.alive && rival.guard <= 0 && !rival.copy && !rival.last && rival.stagT <= 0) { leaveOff(); rival.down = 0; twin.pitch = 0; rival.run = [mind()]; }
}

/* ---- whom it looks at ---- */
function setEye(n) { coop.eye = n; const me = n === coop.me, e = $('eyeMark'); e.classList.remove('me'); void e.offsetWidth; e.textContent = me ? '佢望住你' : '佢望住隊友'; e.classList.toggle('me', me); if (me && actx) { tone('triangle', 880, 660, 0.14, 0.09); tone('triangle', 660, 494, 0.2, 0.07, 0.1); } }
function turnEye(must = false) {   // before each deed. It stays with one of you for two to four of them
  if (!coop.host) return; let to = coop.eye; if (mate.down || duo.away) to = 0; else if (player.dead) to = 1; else if (!must && --coop.stare <= 0) { to = 1 - coop.eye; coop.stare = 2 + Math.floor(rand(0, 2.99)); } if (to !== coop.eye) { setEye(to); cue('eye', to); }
}

/* ---- falling, and being helped up ---- */
function goDown() { duo.help = 0; mail('down'); if (!mate.down) banner('你跌低咗', '頂住：隊友行到你身邊企三秒，你就起得返身', 3200); }
function getUp(hp) { player.dead = false; player.hp = hp; player.mp = Math.max(player.mp, 40); player.hurt = 0; move.iframe = Math.max(move.iframe, 1.6); charRevive(); duo.help = 0; mail('up'); popup('起返身！', PLAYER_POS.clone().setY(PLAYER_POS.y + 2.3), true, 'gold'); sfxDing(); spawnRing(PLAYER_POS.clone().setY(PLAYER_POS.y + 0.1), AXIS_Y, 5, 0.6, 0xffd76a); }
function helping(raw) {
  if (mate.down && !player.dead && inGame()) { const near = Math.hypot(mate.p.x - PLAYER_POS.x, mate.p.z - PLAYER_POS.z) < HELP.reach && fly.h < 1.2; mate.up = clamp(mate.up + (near ? raw / HELP.time : -raw * 0.6), 0, 1); if (near && Math.random() < raw * 40) { const a = rand(0, 6.28); worldFX.spawn(mate.p.x + Math.cos(a), mate.p.y + 0.1, mate.p.z + Math.sin(a), -Math.cos(a) * 0.6, rand(1, 2.4), -Math.sin(a) * 0.6, 0.6, 0.07, C(0xfff4d0), C(0xffb84a), 0.5, 1); } if (mate.up >= 1) { mate.up = 0; mate.down = false; mail('lift'); } } else mate.up = 0;
  if (coop.host && inGame() && player.dead && mate.down) { if ((duo.lostT += raw) > 1.6) { mail('lost'); endGame(false); } } else duo.lostT = 0;
  duo.lie += ((player.dead ? 1 : 0) - duo.lie) * (1 - Math.exp(-raw * (player.dead ? 7 : 4))); if (!player.dead && duo.lie && duo.lie < 0.004) { duo.lie = 0; layDown(charModel, 0); }
}

/* ---- writing with the ink blade, sent as a handful of points for each stroke ---- */
function sendInk(S, cx, cy, P0, f, q, size, far) { const H = innerHeight, k = 1000 / H; mail('ink', S.map((s) => { const L = []; for (let i = 0; i < 18; i++) { const p = s.p[Math.round(i * (STROKE_N - 1) / 17)]; L.push(Math.round((p.x - cx) * k), Math.round((p.y - cy) * k), Math.round(p.w * 100)); } return L; }), flat3(P0), [f.x, f.y, f.z].map((v) => +v.toFixed(4)), q.toArray().map((v) => +v.toFixed(4)), r2(size), r2(far)); }
function readInk(L) { const H = innerHeight, k = H / 1000; return L.slice(0, MAX_STROKES).filter((s) => Array.isArray(s) && s.length === 54).map((s) => { const P = []; for (let i = 0; i < 54; i += 3) P.push({ x: innerWidth / 2 + num3(s[i], -4000, 4000) * k, y: H / 2 + num3(s[i + 1], -4000, 4000) * k, w: num3(s[i + 2], 0, 400) / 100 }); return smoothPath(P, STROKE_N); }); }

/* ---- what the other computer says ---- */
const forHim = (fn) => (...a) => { if (coop.guest && foe.on && foe.alive) fn(...a); }, forIt = (fn) => (...a) => { if (coop.guest && rival.on && rival.alive) fn(...a); };
// a blow of his begins here as soon as the hand is free: the two clocks are never quite the same
const whenFree = (k, fn) => { if (!document.hidden) foe.run.push((function* () { const h = handOf(k); for (let t = 0; h.busy && t < 2; t += foe.dt) yield; if (!h.busy) yield* fn(h); })()); };
const HEAR = {
  hi(v, id, own) { if (v !== DUO_V) { hangUp('你哋兩個嘅遊戲版本唔同：兩邊都重新整理個網頁再試'); return; } duo.met = true; duo.hero = CAST[id] ? id : 'him'; duo.look = own && typeof own === 'object' ? own : {}; if (coop.me === 0) mail('pick', duo.place); drawLobby(); bothReady(); },
  pick(i) { if (coop.me === 1 && !coop.on) { duo.place = i === 3 ? 3 : 2; drawLobby(); } }, ready() { duo.ready[1 - coop.me] = true; drawLobby(); if (duo.ready[coop.me]) lbSay('出發！'); bothReady(); },
  go(i, brief) { if (coop.me === 1 && duo.met) enterDuo(i === 3 ? 3 : 2, !!brief); }, want(i) { if (coop.host && (phase === 'won' || phase === 'lost')) setOut(i === 3 ? 3 : 2); }, here() { duo.here[1 - coop.me] = true; }, beat() {}, bye() { hangUp('隊友走咗'); },
  away(on) { duo.away = !!on; if (coop.on && inGame()) banner(on ? '隊友離開咗個視窗' : '隊友返嚟喇', !on ? '' : coop.guest ? '佢返嚟之前，頭目唔會出新招' : '佢返嚟之前，頭目只會望住你', 2600); },
  // the friend's spells
  sp(t, i, a, b, c, x, y, z) { if (!coop.on) return; const el = ELEMS[elem3(i)], s = vec3(a, b, c), to = vec3(x, y, z); asGhost(() => { throwSpell(el, t ? 1 : 0, s, to); muzzle(el, t ? 1 : 0, s, to.clone().sub(s).normalize()); }); },
  ult(i, a, b, c, x, y, z) { if (!coop.on) return; const el = ELEMS[elem3(i)], s = vec3(a, b, c), to = vec3(x, y, z); asGhost(() => { muzzle(el, 2, s, to.clone().sub(s).normalize()); castUlt(el, s, to); }); },
  zap(a, b, c, x, y, z) { if (!coop.on) return; const s = vec3(a, b, c), e = vec3(x, y, z), d = e.clone().sub(s).normalize(); asGhost(() => { zapOut(s, e, d); delayed(BOLT.lead, () => strikeHome(s, e, d, null)); }); },
  sky(x, z) { if (coop.on) asGhost(() => skyVolley(vec3(x, 0, z))); }, wall(x, z, yaw) { if (coop.on) { const c = vec3(x, 0, z); c.y = groundH(c.x, c.z); stoneWall(c, num3(yaw, -7, 7)); } }, dog(i, x, y, z) { if (coop.on) pup.go(elem3(i), vec3(x, y, z)); },
  dash(x, z, r) { if (!coop.on) return; Object.assign(mate.bags[0][1], { dashT: DASH_TIME, dashX: num3(x, -1, 1), dashZ: num3(z, -1, 1), dashDir: num3(r, -1, 1) }); const p = mate.p; for (let i = 0; i < 5; i++) mistFX.spawn(p.x, p.y + 0.3, p.z, -x * rand(1, 3), rand(0.2, 0.8), -z * rand(1, 3), 0.8, rand(0.8, 1.4), C(0xe0d8c8), C(0xf0ece4), 0, 2, 1.5, 0.4); },
  ink(L, P, F, q, size, far) { if (!coop.on || !Array.isArray(L)) return; const S = readInk(L); if (!S.length) return; mate.kept = S; Object.assign(mate.bags[3][1], { poseT: 0.65, px: 1, py: 0.2 }); const f = vec3(...F), Q = new THREE.Quaternion(...q.slice(0, 4).map((v) => num3(v, -1, 1))).normalize(), z = num3(size, 1, 30); if (f.lengthSq() < 0.1) return; f.normalize(); asGhost(() => flyGlyph(S, innerWidth / 2, innerHeight / 2, vec3(...P), f, Q, (go) => z * (1 + go * 0.12), 0, { dist: num3(far, 1, 80) }, new THREE.Vector3(1, 0, 0).applyQuaternion(Q), null, S.reduce((a, s) => a + s.L, 0) / innerHeight)); sfxSlash(S.length); },
  // here now, there now
  hop(x, z) { if (!coop.on || mate.down) return; const from = mate.p.clone(), to = vec3(x, 0, z); to.y = groundH(to.x, to.z) + mate.h; const dir = to.clone().sub(from).setY(0); if (dir.length() < 0.5) return; dir.normalize(); hopFrom(from, to, dir); mate.go = { t: 0, to, dir, done: false }; },
  gate(ax, az, bx, bz, yaw) { if (!coop.on) return; const a = vec3(ax, 0, az), b = vec3(bx, 0, bz); a.y = groundH(a.x, a.z); b.y = groundH(b.x, b.z); const p = pairFor(false); setPair(p, a, b, num3(yaw, -7, 7)); gateBurst(p); },
  thru(x, z) { if (!coop.on) return; const to = vec3(x, 0, z); to.y = groundH(to.x, to.z); jumpMate(to.x, to.z); inkSplash(to, 0.8); spawnRing(to.clone().setY(to.y + 0.1), AXIS_Y, 3.6, 0.4, 0xffdf9a); for (const p of gates) if (p.on) for (const D of p.d) if (D.pos.distanceTo(to) < 3) for (const E of p.d) E.u.uHeat.value = 1.2; if (actx) noise(0.3, 'bandpass', 500, 2600, 0.14, 1.3); },
  blank(x, y, z) { if (!coop.on) return; const to = vec3(x, y, z); to.y = Math.max(to.y, groundH(to.x, to.z) + 1.1); asGhost(() => openHollow(hollows[1], to, { R: roomFor(clamp(Math.hypot(to.x - mate.p.x, to.z - mate.p.z), HUSH.near, HUSH.far)) })); },
  // falling down
  down() { if (!coop.on) return; mate.down = true; mate.up = 0; if (!player.dead) { banner('隊友跌低咗', '行去佢身邊企三秒，扶返佢起身', 3000); sfxGong(0.4); } }, up() { mate.down = false; mate.up = 0; }, lift() { if (coop.on && player.dead && inGame()) getUp(HELP.hp); }, lost() { if (coop.guest && inGame()) endGame(false); },
  // from the guest: what they did to the boss
  dmg(n, c) { if (!coop.host) return; n = num3(n, 0, 700); if (foe.on && foe.alive) { if (n > 0) hurtFoe({ hand: null }, n); if (c > 0 && foe.alive) loosenHim(num3(c, 0, 100)); } else if (rival.on) hurtRival(n, null, 0); },
  saw(ch, v) { if (!coop.host || !rival.on || !rival.alive || rival.last || !COST3[ch] && ch !== '雷') return; writeDown({ ch, v: ['new', 'feint', 'broken', 'held'].includes(v) ? v : 'plain', t: rival.t, seen: rival.t, used: true }); if (v === 'feint') rival.mp = Math.max(0, rival.mp - 18); },
  push(s, sure) { if (coop.host && rival.on && rival.alive) stagger(num3(s, 0.2, 3), !!sure); },
  // from either
  side(s) { if (coop.on) sideSeen(s > 0 ? 1 : -1); }, shade() { shade.stop(); }, clash() { if (coop.on) cutsMeet(); }, last() { if (coop.on && rival.on) lastStroke(); }, numb(k) { if (coop.on && foe.on) { const h = handOf(k); if (h.stuck > 0) h.stuck += 1.2; } },
  cut(ch) { if (!coop.on) return; const s = rival.signs.find((v) => v.alive && v.ch === ch); if (s) { s.alive = false; s.cut = 0.001; unlist(s); popup(`隊友斬破「${ch}」！`, s.pos.clone(), true, 'gold'); sfxCut(); } if (coop.host) rival.mp = Math.max(0, rival.mp - (ch === '我' ? 45 : 12)); },
  broke(kind) { if (!coop.on) return; const w = foe.words.find((v) => v.on && v.alive && v.kind === kind); if (w) broken(w, null, true); },
  // from the host: what 無字帝 does
  eye(n) { if (coop.guest) setEye(n ? 1 : 0); },
  palm: forHim((k) => whenFree(k, palm)), sweep: forHim((k, z) => whenFree(k, (h) => sweep(h, num3(z, -30, 10)))), seals: forHim((k) => whenFree(k, seals)), lines: forHim((k) => whenFree(k, lines)), seal: forHim((x, z) => { if (!document.hidden) foe.run.push(oneSeal(num3(x), num3(z))); }), line: forHim((x, a, T) => { if (!document.hidden) foe.run.push(oneLine(num3(x), num3(a, -7, 7), num3(T, 0.4, 3))); }),
  word: forHim((kind, x, y, z, k) => { if (!document.hidden && Object.hasOwn(WORDS, kind)) foe.run.push(write(kind, num3(x), num3(y), num3(z), k > 0 ? 1 : -1)); }), slump: forHim(() => { drop(); foe.crack = 100; foe.run = [slump()]; }), change: forHim((n) => { if (n === 1 || n === 2) changeTo(n); }), falls: forHim(() => { foe.hp = 0; falls(); }),
  // and what 硯中人 does
  act: forIt((c) => { if (!document.hidden && Object.hasOwn(DEED3, c)) rival.run.push(act(c)); }), stag: forIt((s) => reel(num3(s, 0.1, 4))), step: forIt((s) => { sidestep(s > 0 ? 1 : -1, true); }), rip: forIt(() => { rival.run.push(riposte()); }), mim: forIt((ch) => { if (Object.hasOwn(COST3, ch)) rival.run.push(mimic(ch)); }), turn: forIt((n) => { if (n === 1 || n === 2) turnTo(n); }), dry: forIt(() => { rival.run.push(dry()); }), wait: forIt(() => standsStill()), woke: forIt(() => { rival.woke = true; }),
  brace: forIt((e) => braceFor(elem3(e))), ease: forIt(() => endBrace()), weak: forIt((w, s) => { if (ELEM_IDS.includes(w)) { openTo(w, !rival.copy); rival.strong = s; } }), page: forIt((L, K) => { const R = rival; R.log = [...String(L)].slice(0, 12).map((ch) => ({ ch, v: 'plain', t: R.t, seen: R.t, used: true })); R.known = new Set(String(K).slice(0, 14)); paintPage(true); }),
};
link.onWord = (m) => { if (typeof m[0] !== 'string' || !Object.hasOwn(HEAR, m[0])) return; try { HEAR[m[0]](...m.slice(1)); } catch (e) { console.warn('two players:', m[0], e); } };

/* ---- how things are, twenty times a second ---- */
link.onNow = (m) => {
  const N = mate.net; if (!coop.on || m.length < 19 || !(m[0] > N.n)) return; N.n = m[0]; N.at = performance.now(); N.x = num3(m[1], -60, 60); N.z = num3(m[2], -60, 60); if (N.at < mate.hold && Math.hypot(N.x - mate.hx, N.z - mate.hz) > 3) { N.x = mate.hx; N.z = mate.hz; } N.h = num3(m[3], 0, 30); N.yaw = num3(m[4], -400, 400); N.pitch = num3(m[5], -2, 2); N.vx = num3(m[6], -30, 30); N.vz = num3(m[7], -30, 30); N.charge = num3(m[8], 0, 1); N.over = num3(m[9], 0, 1);
  mate.elem = elem3(m[10]); mate.frost = !!(m[11] & 1); mate.asked = Math.hypot(N.vx, N.vz) > 0.4; if (m[11] & 2) Object.assign(mate.bags[3][1], { poseT: 0.2, px: num3(m[16], -2, 2), py: num3(m[17], -2, 2) }); if (m[11] & 4) mate.bags[4][1].poseT = 0.2; mate.hp = num3(m[12], 0, 100); mate.mp = num3(m[13], 0, 100); mate.ward = num3(m[14], 0, 1); duo.help = num3(m[15], 0, 1);
  const b = m[18]; if (coop.guest && Array.isArray(b)) { duo.boss = { x: num3(b[2]), z: num3(b[3]), vx: num3(b[4], -30, 30), vz: num3(b[5], -30, 30), at: N.at }; const B = b[0] === 'r' ? rival : foe; if (B.on && B.alive) { const hp = num3(b[1], 0, 1e5); B.hp = duo.owed > 0 || performance.now() - duo.hitAt < 350 ? Math.min(B.hp, hp) : hp; if (B === foe) { if (foe.down <= 0) foe.crack = num3(b[6], 0, 100); } else { rival.mp = num3(b[6], 0, 100); } } }
};
function sendNow() {
  const s = slash, S = twin.spot, t = performance.now(), dt = Math.max(0.02, (t - duo.lt) / 1000); let boss = 0; if (coop.host && rival.on) { const far = Math.hypot(S.x - duo.lx, S.z - duo.lz) > 4; boss = ['r', r2(rival.hp), r2(S.x), r2(S.z), far ? 0 : r2((S.x - duo.lx) / dt), far ? 0 : r2((S.z - duo.lz) / dt), r2(rival.mp)]; } else if (coop.host && foe.on) boss = ['f', r2(foe.hp), 0, 0, 0, 0, r2(foe.crack)]; duo.lx = S.x; duo.lz = S.z; duo.lt = t;
  postNow([++duo.sent, r2(PLAYER_POS.x), r2(PLAYER_POS.z), r2(fly.h), r2(aim.yaw), r2(aim.pitch), r2(move.vx), r2(move.vz), r2(charge), r2(overcharge), elem, (frost.active ? 1 : 0) | (s.drawing || s.poseT > 0 ? 2 : 0) | (hound.poseT > 0 ? 4 : 0), Math.ceil(player.hp), Math.floor(player.mp), r2(ward.k), r2(mate.up), r2(s.px || 0), r2(s.py || 0), boss]);
  if (coop.guest && (duo.owed > 0 || duo.crack > 0)) { mail('dmg', r2(duo.owed), r2(duo.crack)); if (duo.owed > 0) duo.hitAt = t; duo.owed = duo.crack = 0; }
}
// on the guest's screen the double goes where the host's has gone
function followTwin() {
  const b = duo.boss, S = twin.spot; if (!b || rival.guard > 1e8 || rival.placedT > 0) return [0, 0]; const age = Math.min(0.25, (performance.now() - b.at) / 1000), x = b.x + b.vx * age - S.x, z = b.z + b.vz * age - S.z; if (Math.hypot(x, z) > 7) { placeTwin(b.x, b.z, rival.face); return [0, 0]; }
  const vx = b.vx + x * 5, vz = b.vz + z * 5, v = Math.hypot(vx, vz), k = v > 15 ? 15 / v : 1; return v < 0.3 ? [0, 0] : [vx * k, vz * k];
}
function duoFrame(raw, dt) {
  if (!coop.on) return; if ((duo.sendT -= raw) <= 0) { duo.sendT = Math.max(duo.sendT + 0.05, 0); sendNow(); } stepMate(raw, dt); helping(raw); if (coop.host && inGame() && bossOn() && (coop.eye ? mate.down || duo.away : player.dead && !mate.down)) turnEye(true);
  const live = inGame() && bossRef && (bossRef === foe || bossRef === rival); if (live && !$('eyeMark').textContent) setEye(coop.eye); if (!live && $('eyeMark').textContent) $('eyeMark').textContent = ''; mateHud(); if (player.dead && live && !cineOn()) { flashMsg = duo.help > 0 ? `隊友扶緊你 ${Math.round(duo.help * 100)}%` : '你跌低咗・等隊友行埋嚟扶你'; flashMsgUntil = performance.now() + 200; }
}
