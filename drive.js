{
const $ = s => document.querySelector(s), html = document.documentElement, root = document.body, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const els = { gl: $('#gl'), cv: $('#cv'), bubble: $('#bubble'), drive: $('#drive'), rail: $('#rail'), hint: $('#hint'), next: $('#next'), back: $('#back'), see: $('#see'), snd: $('#snd'), mapb: $('#mapb'), mode: $('#mode'), modes: $('.modes'), stops: $('#stops'), stick: $('#stick'), pins: $('#pins'), again: $('#again'), shut: $('#shut'), grab: $('#grab') };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), ease = v => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); };
const M = window.MARKS, face = (b, icon, txt) => { const k = icon + '|' + txt; if (b.face === k) return; b.face = k; b.innerHTML = M.icon[icon] + `<span>${txt}</span>`; };
const sfx = (n, o) => window.SND?.hit(n, o);
let play = null, fx = null, raf = 0, W3, R, cam, ready = false, running = false, settled = false, settling = null, touch = matchMedia('(pointer: coarse)').matches;
window.fillIcons(document);

const hasGL = (() => { try { return !!document.createElement('canvas').getContext('webgl2') && !!window.THREE; } catch { return false; } })();
if (hasGL) els.modes.hidden = false;

/* ---------- modes ---------- */
function setMode(drive) {
  if (drive && !lifted) { window.__skip = 0; html.classList.add('boot'); if (!ready) return raise(); }
  tunes.hidden = true; if (!drive) { drop(); if (mapOn) closeMap(true); } window.SND?.sleep(!drive);
  root.classList.toggle('drive', drive); root.classList.toggle('resume', !drive); html.classList.toggle('driving', drive);
  els.drive.hidden = els.rail.hidden = !drive;
  face(els.mode, drive ? 'doc' : 'drive', drive ? '<i class="wide">Just the resume</i><i class="slim">Resume</i>' : 'Let the truck drive'); els.mode.setAttribute('aria-label', drive ? 'Just the resume' : 'Let the truck drive');
  running = drive; cancelAnimationFrame(raf); if (drive) { resize(true); last = performance.now(); raf = requestAnimationFrame(loop); } else { html.classList.remove('boot'); window.SND?.idle(); scrollTo(0, 0); }
}
// The town goes up in short slices with a pause for the screen between them, so the loading screen keeps moving and can be left at any time
let site = null, busy = false; const boot = (...a) => window.BOOT?.at(...a);
function raise() {
  if (busy) return; busy = true; site ||= init(); const go = () => {
    if (window.__skip) { busy = false; return setMode(false); } const t0 = performance.now(), most = document.hidden ? 400 : 24; let r;
    try { do { r = site.next(); if (r.value) boot(.36 + .36 * r.value[0], r.value[1]); } while (!r.done && performance.now() - t0 < most); } catch (e) { console.error(e); busy = false; els.modes.hidden = true; return setMode(false); }
    if (!r.done) return setTimeout(go); busy = false; setMode(true); settling.then(() => { window.__ready = true; }); }; go();
}
els.mode.onclick = () => { sfx('click'); setMode(!root.classList.contains('drive')); };

/* ---------- state ---------- */
const S = { x: 0, z: 0, h: 0, v: 0, st: 0, s: 0, off: 0, th: 0, mode: 'auto', goal: 0, parked: false, cur: 0, lost: 0, letgo: 0, wild: 0, hop: null };
const keys = {}, look = { x: 0, z: 0, d: 62, ox: 0, oy: 0, sky: 0 }; let pointer = null, t = 0, last = 0, vision = false, readings = [], bubbleT = 0, bonkT = 0, frame = 0, dpr = 1, mapOn = false, mapK = 0, mouse = [0, 0], sway = 0;

// Work that can wait a frame or two does: one job per frame, so nothing lands all at once in the frame the truck stops
const jobs = [], later = f => running && lifted ? jobs.push(f) : f();
function hint() { if (bubbleT > .2) return setTimeout(hint, 300); if (S.cur === 1 && S.parked && !steered) say('Hold the road and slide. You can steer me.', 5.5); }
function say(txt, sec = 2.6) { els.bubble.textContent = txt; els.bubble.classList.add('on'); bubbleT = sec; }
let steered = false, sighN = 0, bonkN = 0, honkN = 0;
const sighs = ['Sigh. I have it.', 'Interesting line. Back to the road.', 'Okay. Okay. My turn.', "I'll pretend I didn't log that.", 'We do not have to tell anyone.'];
const bonks = ['Ow.', 'That was a wall.', 'Detected it. You were driving.', 'I was 99% sure it was a wall.'];
const honks = ['Beep.', 'Beep beep.', 'That is the horn, yes.', 'In Hanoi this means hello.', 'It also means everything else.'];

const stopName = i => W3.stops[i].name, LAST = () => W3.stops.length - 1;
function labels() {
  const first = root.classList.contains('first'), parked = S.parked || first;
  const lose = S.cur === 0 && parked; if (lose && document.activeElement === els.back) els.next.focus(); els.back.hidden = lose;
  if (S.mode === 'manual') face(els.next, 'hand', 'Let go'); else if (!parked) face(els.next, 'skip', 'Skip ahead'); else if (S.cur === LAST()) face(els.next, 'map', 'See the whole map'); else face(els.next, 'drive', first && !S.parked ? 'Drive on' : 'Next: ' + (W3.stops[S.cur + 1].short || W3.stops[S.cur + 1].name));
  const h = S.mode === 'hop' ? 'Coming through.' : S.mode === 'manual' ? 'You have the wheel. Let go and it finds the lane again.' : parked ? steered || S.cur > 2 ? '' : (touch ? 'Hold the road and slide to steer.' : 'Arrow keys, or hold the mouse on the road, to steer it yourself.') : `Next stop: ${stopName(S.goal)}`;
  if (els.hint.textContent !== h) els.hint.textContent = h;
  root.classList.toggle('moving', !(parked || atStop()));
}
let near = false; const atStop = () => near = S.mode === 'manual' && Math.abs(S.s - W3.stops[S.cur].s) < (near ? 9 : 5) && Math.abs(S.off) < 9 && Math.abs(S.v) < (near ? 7 : 3); // slowing down at a stop opens its panel, driving past doesn't
function show(i) {
  sheetStop?.();   root.classList.remove('sheet-max'); const id = W3.stops[i].id; if (i === 1 && touch && !steered) hint(); S.cur = i;
  later(() => { root.dataset.at = id; document.querySelectorAll('#stops section').forEach(e => { const c = e.dataset.stop === id; if (c !== e.classList.contains('current')) e.classList.toggle('current', c); if (c) e.scrollTop = 0; }); play.show(id); }); later(() => { more(); setTimeout(more, 420); });
  later(() => { marks.forEach((b, k) => k === i ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')); follow(i); try { history.replaceState(null, '', '#' + id); } catch { } });
}
let marks = [], centres = [];
let railAt = -1e9; for (const v of ['touchstart', 'touchmove', 'wheel']) els.rail.addEventListener(v, () => { railAt = performance.now(); }, { passive: true }); // don't pull the strip away from someone reading it
function follow(i) { const b = marks[i]; if (performance.now() - railAt < 4000) return; if (b && els.rail.scrollWidth > els.rail.clientWidth + 2) els.rail.scrollTo({ left: b.offsetLeft + b.offsetWidth / 2 - els.rail.clientWidth / 2, behavior: frame > 30 ? 'smooth' : 'auto' }); }
function measureRail() { centres = marks.map(b => b.offsetLeft + b.offsetWidth / 2); }
function railTruck() { // the small truck on the strip along the bottom is where the big one is
  if (!centres.length) return; const st = W3.stops; let i = 0; while (i < st.length - 2 && S.s > st[i + 1].s) i++; const k = clamp((S.s - st[i].s) / (st[i + 1].s - st[i].s), -.4, 1.4), x = lerp(centres[i], centres[i + 1], k).toFixed(1); if (x !== me.x) { me.x = x; me.style.transform = `translateX(${x}px)`; }
}
const me = document.createElement('i'); me.id = 'me'; me.innerHTML = M.own(M.truck);
// On a phone a long card ends after a whole paragraph and says there is more, instead of cutting a line in half
let sliding = false, stopsTop = null, sheetStop = null; const topOf = () => stopsTop ?? els.stops.offsetTop;
const moreB = $('#more'); function more() {
  if (sliding) return;
  const e = els.stops.querySelector('.current'); if (!e || !vh) return; const cs = getComputedStyle(els.stops), cap = parseFloat(cs.getPropertyValue('--cap')) / 100 * vh, min = root.classList.contains('sheet-min'), max = root.classList.contains('sheet-max'); let cut = 0;
  if (cap && !min) { const room = cap - 24, top = e.offsetTop, pad = parseFloat(getComputedStyle(e).paddingBottom); if (e.scrollHeight > room + 2 || max && e.scrollHeight > parseFloat(cs.getPropertyValue('--low')) / 100 * vh - 22) { const lim = room - 46; if (!max) { for (const c of [...e.children].flatMap(c => c.classList.contains('repos') ? [...c.children] : c)) { const b = c.offsetTop + c.offsetHeight - top; if (c.offsetHeight && b <= lim) cut = b; } if (cut < lim * .5) { const c = [...e.children].find(c => c.offsetTop + c.offsetHeight - top > lim), y = c.offsetTop - top, lh = parseFloat(getComputedStyle(c).lineHeight) || 22; cut = y + Math.floor((lim - y) / lh) * lh; } else cut += pad; } else cut = lim; } }
  const px = cut ? Math.round(cut) + 'px' : ''; if (e.style.maxHeight !== px) e.style.maxHeight = px; e.classList.toggle('cut', !!cut && !max); moreB.hidden = !cut; if (cut) face(moreB, max ? 'more' : 'less', max ? 'Less' : 'More'); if (!max && cut) e.scrollTop = 0;
  e.classList.toggle('more', !(cut && !max) && e.scrollHeight - e.clientHeight - e.scrollTop > 6); } // fades the cut edge while there is text below
els.stops.addEventListener('scroll', more, true);
function park(i) { root.classList.remove('first'); S.parked = true; S.mode = 'auto'; S.goal = i; S.v = 0; show(i); later(labels); sfx('arrive'); if (!soon) { soon = true; setTimeout(play.early, 1200); } if (!mapReady) setTimeout(mapEarly, 500); }
function go(i) { play.leave(); i = clamp(i, 0, LAST()); S.goal = i; S.parked = false; root.classList.remove('first'); S.mode = W3.stops[i].s < S.s - 1 ? 'reverse' : 'auto'; if (S.mode === 'reverse') say('Reversing. Beep. Beep.'); else sfx('go'); labels(); follow(i); }
function hop(i) { if (i !== S.cur) play.leave(); // the hand of a bored child picks the car up
  const p = W3.path[Math.round(W3.stops[i].s / W3.STEP)]; let to = Math.atan2(-p.tz, p.tx);
  S.hop = { x0: S.x, z0: S.z, h0: S.h, x1: p.x, z1: p.z, h1: S.h + wrap(to - S.h), t: 0, i, len: Math.hypot(p.x - S.x, p.z - S.z) }; S.mode = 'hop'; S.goal = i; S.parked = false; S.v = 0; root.classList.remove('first'); sfx('lift'); labels(); follow(i);
}
function place(i) { const p = W3.path[Math.round(W3.stops[i].s / W3.STEP)]; Object.assign(S, { x: p.x, z: p.z, y: 0, h: Math.atan2(-p.tz, p.tx), s: p.s, v: 0, st: 0, off: 0, hop: null }); look.x = p.x; look.z = p.z; S.cut = 1; park(i); }

/* ---------- the whole map ---------- */
function openMap() {
  if (mapOn || !ready || S.mode === 'hop') return; play.gaze(false); drop(); if (S.mode === 'manual') { pointer = null; for (const k in keys) keys[k] = 0; release(); } mapOn = true; if (!mapReady) mapReady = far = true; W3.drawTrail('build'); tally.textContent = odo[0] + odo[1] < 5 ? '' : odo[1] < 5 ? `The yellow line is where the truck went: ${Math.round(odo[0])} m, all of it on its own.` : `The yellow line is where the truck went: ${Math.round(odo[0])} m on its own, ${Math.round(odo[1])} m with you at the wheel.`; root.classList.add('map'); els.stops.inert = els.rail.inert = els.drive.inert = true; els.pins.inert = false; play.hush(); els.bubble.classList.remove('on'); sfx('zoomout'); setTimeout(() => mapOn && els.shut.focus({ preventScroll: true }), reduce ? 60 : 1650); pinLayout();
}
function closeMap(now) { if (!mapOn) return; mapOn = false; root.classList.remove('map'); els.stops.inert = els.rail.inert = els.drive.inert = false; els.pins.inert = true; if (now) mapK = 0; else sfx('zoomin'); setTimeout(() => !mapOn && running && els.next.focus({ preventScroll: true }), 60); }
function fromMap(i) { place(i); look.snap = true; closeMap(); }
{ let d0 = 0; const gap = e => Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); els.pins.addEventListener('touchstart', e => { d0 = e.touches.length === 2 ? gap(e) : 0; }, { passive: true }); els.pins.addEventListener('touchmove', e => { if (d0 && e.touches.length === 2 && gap(e) > d0 * 1.35) { d0 = 0; closeMap(); } }, { passive: true }); }
let soon = false, mapReady = false; const mapEarly = () => { if (mapReady || mapOn || !running || !S.parked || document.hidden) return; mapReady = far = true; };
let far = false; function build(k = 1) { if (intro > 0) return; const a = performance.now(); if (W3.farReady()) { if (W3.farPrime()) far = false; return; } while (performance.now() - a < Math.min(2, period * .2) * k) if (W3.farStep()) return; }
let pinOp = '', pins = [], here = null; const odo = [0, 0], tally = $('#tally'); // metres: the truck's, yours
function pinLayout() { const tall = vw / vh < .9; els.pins.classList.toggle('tall', tall); }
function movePins() {
  const op = smooth(.76, .94, mapK).toFixed(3); if (op !== pinOp) { pinOp = op; els.pins.style.opacity = op; els.pins.style.visibility = +op ? 'visible' : 'hidden'; }
  if (mapK < .7) return; const tall = els.pins.classList.contains('tall'), put = (e, x, z, y = 0) => { const q = proj(x, y, z); e.style.transform = `translate(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px)`; };
  pins.forEach((e, i) => { const s = W3.stops[i], p = W3.path[Math.round(s.s / W3.STEP)]; put(e, p.cx, p.cz); }); put(here, S.x, S.z, 2); void tall;
}
els.mapb.onclick = () => mapOn ? closeMap() : openMap(); els.shut.onclick = () => closeMap(); els.again.onclick = () => fromMap(0);
window.__goto = i => { if (typeof i === 'string') i = W3.stops.findIndex(s => s.id === i); place(i); look.snap = true; };
window.__state = S; window.__w = () => ({ W3, R, cam, look, fx, draw, openMap, closeMap, level: () => level, part: () => part, gpu: () => ({ fixed, perPix, plain, part, roof, held30, late, thrift, route, above, period, every, floor, flops }), dpr: () => dpr });
window.__still = (i, secs = 0, k = null) => { let mx = 0; running = false; intro = 0; html.classList.remove('boot'); if (i != null && i >= 0) window.__goto(i); if (k != null) { if (k > 0) { openMap(); W3.farMap(); } else closeMap(true); mapK = k; } for (let q = 0; q < secs * 60; q++) { mx = Math.max(mx, Math.abs(S.off)); t += 1 / 60; W3.train.car = S.x; W3.tick(t, 1 / 60, S.x, S); if (!mapOn) step(1 / 60); camera(1 / 60); play.tick(1 / 60, t); } W3.tick(t, .016, S.x, S); sense(); camera(k != null ? 0 : .016); pose(.016); play.tick(.016, t); railTruck(); movePins(); cover(); while (dawn(1)) draw(); if (mapK > .2) { dawn(1); camera(0); } draw(); if (vision) overlay(); return { mode: S.mode, s: +S.s.toFixed(1), off: +S.off.toFixed(2), maxOff: +mx.toFixed(2), cur: S.cur, parked: S.parked, ...(fx ? fx.info : { calls: R.info.render.calls, tris: R.info.render.triangles }) }; };

/* ---------- controls ---------- */
els.next.onclick = () => {
  if (S.mode === 'manual') { drop(); pointer = null; for (const k in keys) keys[k] = 0; return release(); }
  if (S.mode === 'hop') return;
  if (root.classList.contains('first')) { root.classList.remove('first'); return go(1); }
  if (!S.parked) return hop(S.goal);
  S.cur === LAST() ? openMap() : go(S.cur + 1);
};
els.back.onclick = () => { if (S.mode === 'hop') return; const i = S.parked ? S.cur - 1 : W3.stops.reduce((a, s, k) => s.s < S.s - 3 ? k : a, 0); go(Math.max(0, i)); };
els.see.onclick = () => { sfx('click'); vision = !vision; els.see.setAttribute('aria-pressed', vision); root.classList.toggle('vision', vision); sizeCv(); };
function sizeCv() { const k = vision ? Math.min(2, devicePixelRatio || 1) : 0; els.cv.width = Math.max(1, vw * k); els.cv.height = Math.max(1, vh * k); } // only as big as it is useful
const sndFace = () => { const on = !!window.SND?.on; els.snd.setAttribute('aria-pressed', on); face(els.snd, on ? 'sound' : 'mute', 'Sound'); };
// the first tap plays something and opens the menu, so there is no hunting for either
const tunes = $('#tunes'), tracks = $('#tracks'); let tuneRows = [];
function tuneMarks() { const cur = window.SND.on ? window.SND.track : 'off'; tuneRows.forEach(b => { const v = b.dataset.t === cur; b.setAttribute('aria-checked', v); b.tabIndex = v ? 0 : -1; }); for (const k of ['music', 'street']) { const e = $('#v' + k), n = Math.round(window.SND.vol[k] * 100); e.value = n; e.style.setProperty('--v', n + '%'); e.disabled = !window.SND.on || k === 'music' && cur === 'street'; } sndFace(); }
function openTunes(v) { tunes.hidden = !v; els.snd.setAttribute('aria-expanded', v); if (v) tuneMarks(); }
if (window.SND) {
  tracks.innerHTML = [...window.SND.TRACKS, ['off', 'Off', '', 'mute']].map(([id, n, d, ic]) => `<button type="button" role="radio" data-t="${id}">${M.icon[ic]}<span><b>${n}</b>${d ? `<small>${d}</small>` : ''}</span><i class="bars" aria-hidden="true"><i></i><i></i><i></i></i></button>`).join(''); tuneRows = [...tracks.children];
  const choose = id => { if (id === 'off') window.SND.toggle(false); else { window.SND.choose(id); window.SND.toggle(true); } tuneMarks(); };
  tuneRows.forEach((b, i) => { b.onclick = () => choose(b.dataset.t); b.onkeydown = e => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.code]; if (d) { const n = tuneRows[(i + d + tuneRows.length) % tuneRows.length]; n.focus(); choose(n.dataset.t); e.preventDefault(); e.stopPropagation(); } }; });
  for (const k of ['music', 'street']) $('#v' + k).oninput = e => { window.SND.level(k, e.target.value / 100); e.target.style.setProperty('--v', e.target.value + '%'); };
  tunes.addEventListener('keydown', e => { if (e.code === 'Escape') { openTunes(false); els.snd.focus(); } e.stopPropagation(); }); addEventListener('pointerdown', e => { if (!tunes.hidden && !e.target.closest('#tunes,#snd')) openTunes(false); }, true);
  // the music is on from the start, as far as the browser allows: most of them want one touch or key first
  const TOUCHES = ['pointerup', 'touchend', 'click', 'keydown'], first = () => { if (running) SND.begin(); }; SND.onstart = () => { for (const v of TOUCHES) removeEventListener(v, first, true); els.snd.used = true; tuneMarks(); }; if (SND.armed) for (const v of TOUCHES) addEventListener(v, first, true);
  els.snd.onclick = () => { const v = tunes.hidden; if (v && !window.SND.on && !els.snd.used) { els.snd.used = true; window.SND.toggle(true); } else if (v && window.SND.on) sfx('click'); openTunes(v); };
} else els.snd.hidden = true;
sndFace();
const K = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' };
addEventListener('keydown', e => {
  if (!root.classList.contains('drive') || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.code === 'Escape' && !tunes.hidden) return openTunes(false); if (play.keys(e)) return; if (mapOn) { if (e.code === 'Escape' || e.code === 'KeyM') closeMap(); else if (/^Arrow/.test(e.code)) { const L = [...pins, els.again, els.shut], i = L.indexOf(document.activeElement), d = /Right|Down/.test(e.code) ? 1 : -1; L[(i + d + L.length) % L.length].focus(); e.preventDefault(); } return; }
  if (K[e.code]) { if (e.target.closest?.('#rail') && /Arrow(L|R)/.test(e.code)) { const i = marks.indexOf(e.target) + (e.code === 'ArrowLeft' ? -1 : 1); marks[i]?.focus(); e.preventDefault(); return; } keys[K[e.code]] = 1; grab(); e.preventDefault(); }
  else if (e.code === 'Space' && !e.target.closest?.('button,a')) { els.next.click(); e.preventDefault(); }
  else if (e.repeat) return; else if (e.code === 'KeyV') els.see.click(); else if (e.code === 'KeyM') openMap(); else if (e.code === 'KeyN') els.snd.click(); else if (e.code === 'KeyH') honk();
});
addEventListener('keyup', e => { if (K[e.code]) { keys[K[e.code]] = 0; if (!held()) release(); } });
addEventListener('blur', () => { for (const k in keys) keys[k] = 0; if (S.mode === 'manual' && !pointer) release(); });
const held = () => keys.u || keys.d || keys.l || keys.r;
function grab() { if (S.mode === 'manual' || S.mode === 'hop') return; S.mode = 'manual'; steered = true; S.parked = false; S.wild = 0; root.classList.remove('first'); say(['Your turn.', 'Hands off, got it.', 'Go on then.'][Math.floor(t) % 3], 1.6); labels(); }
function release() {
  if (S.mode !== 'manual') return; S.mode = 'auto'; S.lost = 0;
  const n = W3.stops.findIndex(s => s.s > S.s - 2); S.goal = n < 0 ? LAST() : n; if (n < 0) { hop(S.goal); say("I'll carry it back to where the story ends.", 3); return; } S.parked = false;
  if (S.wild > .7) say(sighs[sighN++ % sighs.length], 3); else say('Thanks. I have it.', 1.8);
  labels();
}
function honk() { sfx('honk'); S.land = .34; say(honks[honkN++ % honks.length], 1.7); }

// One finger or the mouse. A tap never takes the wheel: it has to be held for a moment or slid. On touch the wheel appears under the thumb and
// works like a stick, so the finger can stay out of the way. The mouse just points at the place to drive to.
const fingers = new Map(); let press = null, pinch = 0;
const ring = (x, y, c) => { const e = els.stick; e.style.transform = `translate(${x}px,${y}px)`; e.className = c; };
function take() { if (!press || press.on || S.mode === 'hop') return; clearTimeout(press.timer); press.on = true; if (press.touch) { press.x0 = press.x; press.y0 = press.y; ring(press.x0, press.y0, 'on held'); knob(0, 0); } pointer = press; root.classList.add('holding'); grab(); sfx('grab'); }
const knob = (x, y) => { els.stick.firstElementChild.style.transform = `translate(${x}px,${y}px)`; els.stick.lastElementChild.style.transform = `rotate(${clamp(x * 1.6, -100, 100)}deg)`; };
function drop() { if (!press) return; clearTimeout(press.timer); const on = press.on; press = null; els.stick.className = ''; if (on) { pointer = null; root.classList.remove('holding'); release(); } return on; }
const lift = () => { fingers.clear(); pinch = 0; drop(); }; addEventListener('pagehide', lift); // a finger the browser forgot to tell us about
els.gl.addEventListener('pointerdown', e => {
  if (mapOn || e.button) return; const isT = e.pointerType === 'touch'; if (isT && e.isPrimary && fingers.size) lift(); fingers.set(e.pointerId, [e.clientX, e.clientY]);
  if (fingers.size === 2) { if (press?.on) return; drop(); const [a, b] = [...fingers.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); return; }
  if (fingers.size > 1 || play.down(e)) return; touch = isT; try { els.gl.setPointerCapture(e.pointerId); } catch { }
  press = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, touch: isT, on: false, timer: setTimeout(take, isT ? 190 : 140) };
});
els.gl.addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse') mouse = [e.clientX / vw - .5, e.clientY / vh - .5];
  if (fingers.has(e.pointerId)) fingers.set(e.pointerId, [e.clientX, e.clientY]);
  if (pinch && fingers.size === 2) { const [a, b] = [...fingers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (d < pinch * .72) { pinch = 0; openMap(); } return; }
  if (!press || press.id !== e.pointerId) return; press.x = e.clientX; press.y = e.clientY; let dx = press.x - press.x0, dy = press.y - press.y0; const m = Math.hypot(dx, dy);
  if (!press.on) { if (m > (press.touch ? 9 : 5)) take(); return; }
  if (press.touch) { if (m > 58) { press.x0 += dx * (1 - 58 / m); press.y0 += dy * (1 - 58 / m); dx = press.x - press.x0; dy = press.y - press.y0; ring(press.x0, press.y0, 'on held'); } knob(dx, dy); }
});
for (const ev of ['pointerup', 'pointercancel']) els.gl.addEventListener(ev, e => { fingers.delete(e.pointerId); if (fingers.size < 2) pinch = 0; if (!press || press.id !== e.pointerId) return; const { x, y } = press; if (!drop() && ev === 'pointerup') tap(x, y); });
function tap(x, y) { const p = proj(S.x, 1.2 + (S.y || 0), S.z); if (Math.hypot(p[0] - x, p[1] - y) < 74) return honk(); ring(x, y, 'tap'); void els.stick.offsetWidth; ring(x, y, 'tap go'); sfx('tap'); if (S.parked && !steered) say(touch ? 'Hold and slide to steer me.' : 'Hold the button down to steer me.', 2.6); }
els.gl.addEventListener('contextmenu', e => e.preventDefault());
for (const ev of ['touchstart', 'touchmove']) for (const e of [els.gl, els.pins, $('#pad')]) e.addEventListener(ev, q => { if (q.cancelable && q.target === e) q.preventDefault(); }, { passive: false }); // no magnifier, no text handles, no page bounce
for (const ev of ['gesturestart', 'gesturechange', 'dblclick']) document.addEventListener(ev, e => { if (running && e.cancelable) e.preventDefault(); }, { passive: false });
document.addEventListener('selectstart', e => { if (running) e.preventDefault(); });
let wheelAcc = 0, wheelT = 0; // the scroll wheel is a throttle
addEventListener('wheel', e => {
  if (!running || e.ctrlKey || mapOn) return; if (e.target.closest?.('#rail')) { els.rail.scrollLeft += e.deltaY; return; } const sc = e.target.closest?.('#stops section'); if (sc && sc.scrollHeight > sc.clientHeight + 2) return;
  const n = performance.now(); if (n - wheelT > 260) wheelAcc = 0; wheelT = n; wheelAcc += e.deltaY; if (S.mode === 'hop' || S.mode === 'manual') return;
  if (S.parked || root.classList.contains('first')) { if (n - parkedAt < 700) return; if (wheelAcc > 90 && S.cur < LAST()) { go(S.cur + 1); wheelAcc = 0; } else if (wheelAcc < -90 && S.cur > 0) { go(S.cur - 1); wheelAcc = 0; } }
  else boost = Math.min(1, boost + Math.abs(e.deltaY) / 900);
}, { passive: true });
let boost = 0, parkedAt = 0, lostWhile = false;
document.addEventListener('click', e => { const a = e.target.closest('[data-go]'); if (a) { e.preventDefault(); if (running && S.mode !== 'hop' && !mapOn) hop(0); } });
addEventListener('hashchange', () => { if (!running) return; const i = W3.stops.findIndex(s => '#' + s.id === location.hash); if (i >= 0 && i !== S.cur) hop(i); });

// On a phone the panel is a sheet: pull it down to see the street, up to read more. While it moves it is laid out once, at its tallest,
// and only slid behind a fixed edge, so the text is never laid out again on the way and the browser can move it without waiting for the street.
{ const g = els.grab, E = els.stops, st = E.style, now = () => root.classList.contains('sheet-min') ? -1 : root.classList.contains('sheet-max') ? 1 : 0; let H = null, y = 0, goal = 0, end = 0, d = null;
  const state = n => { root.classList.toggle('sheet-min', n < 0); root.classList.toggle('sheet-max', n > 0); g.setAttribute('aria-label', n < 0 ? 'Open this panel' : 'Fold this panel away'); g.setAttribute('aria-expanded', n >= 0); };
  const put = v => { y = v; st.transform = `translate3d(0,${v.toFixed(1)}px,0)`; }, at = n => H[1] - H[n], cur = () => E.querySelector('.current');
  const open = () => { clearTimeout(end); if (sliding) { const v = new DOMMatrix(getComputedStyle(E).transform).m42; st.transition = 'none'; put(v); return; } // caught on its way
    const c = goal = now(); st.transition = 'none'; H = {}; for (const n of [-1, 0, 1]) { state(n); more(); H[n] = E.offsetHeight; } state(c); more(); const e = cur(), top = e.scrollTop; H.b = E.offsetTop + E.offsetHeight; stopsTop = E.offsetTop; sliding = true; root.classList.add('sliding'); e.style.maxHeight = st.maxHeight = 'none'; st.height = H[1] + 'px'; e.scrollTop = top; put(at(c)); };
  const done = n => { clearTimeout(end); if (!sliding) return; sliding = false; stopsTop = null; root.classList.remove('sliding'); st.transition = 'none'; st.height = st.maxHeight = st.transform = ''; state(n); more(); void E.offsetHeight; requestAnimationFrame(() => { if (!sliding) st.transition = ''; }); };
  const to = n => { goal = n; if (n < 1) cur().scrollTop = 0; const ms = reduce ? 0 : clamp(170 + Math.abs(y - at(n)) * .75, 190, 380); void E.offsetHeight; st.transition = `transform ${ms | 0}ms cubic-bezier(.22,.85,.3,1)`; put(at(n)); stopsTop = H.b - H[n]; end = setTimeout(done, ms + 30, n); sfx('tap'); }, slide = n => { open(); to(n); };
  sheetStop = () => done(Math.min(goal, 0));
  E.addEventListener('pointerdown', e => { const T = e.target, c = cur(); if (d || !g.offsetHeight || !c || T.closest('a,#pad,#lever,input') || T.closest('button') && !T.closest('#grab')) return; if (T.closest('#grab,header,.who') || c.classList.contains('cut') || now() < 0 || sliding) { d = { id: e.pointerId, y0: e.clientY, y: e.clientY, t: e.timeStamp, v: 0, on: false, from: 0, grab: !!T.closest('#grab') }; g.moved = false; if (sliding) { open(); d.on = true; d.from = y; E.setPointerCapture(d.id); } } });
  E.addEventListener('pointermove', e => { if (!d || d.id !== e.pointerId) return; const m = e.clientY - d.y0; if (!d.on) { if (Math.abs(m) < 7) return; open(); d.on = g.moved = true; d.from = y; d.y0 = e.clientY; E.setPointerCapture(d.id); } const dt = e.timeStamp - d.t; if (dt > 0) { d.v += ((e.clientY - d.y) / dt - d.v) * Math.min(1, dt / 40); d.t = e.timeStamp; d.y = e.clientY; } const v = d.from + e.clientY - d.y0, lo = at(-1); put(v < 0 ? v * .2 : v > lo ? lo + (v - lo) * .2 : v); });
  for (const k of ['pointerup', 'pointercancel']) E.addEventListener(k, e => { if (!d || d.id !== e.pointerId) return; const q = d; d = null; if (!q.on) { if (k === 'pointerup' && !q.grab && now() < 0) slide(0); return; }
    if (e.timeStamp - q.t > 90) q.v = 0; const aim = y + q.v * 120, S3 = at(0) < 12 ? [-1, 0] : [-1, 0, 1]; let n = S3.reduce((a, b) => Math.abs(at(b) - aim) < Math.abs(at(a) - aim) ? b : a); if (n === goal && Math.abs(q.v) > .35) n = clamp(goal - Math.sign(q.v), -1, S3.length - 2); to(n); }); // a flick always gets somewhere
  g.onclick = () => { if (g.moved) { g.moved = false; return; } slide((sliding ? goal : now()) < 0 ? 0 : -1); }; moreB.onclick = () => slide(now() > 0 ? 0 : 1);
  let q = 0; new MutationObserver(() => { cancelAnimationFrame(q); q = requestAnimationFrame(more); }).observe(els.stops, { childList: true, characterData: true, subtree: true });
}

/* ---------- lane following ---------- */
function nearest(full) {
  const P = W3.path, c = Math.round(S.s / W3.STEP), a = full ? 0 : Math.max(0, c - 40), b = full ? W3.N : Math.min(W3.N, c + 60); let bi = c, bd = 1e9;
  for (let i = a; i <= b; i++) { const d = (P[i].x - S.x) ** 2 + (P[i].z - S.z) ** 2; if (d < bd) { bd = d; bi = i; } }
  const p = P[bi]; S.s = clamp(p.s + clamp((S.x - p.x) * p.tx + (S.z - p.z) * p.tz, -W3.STEP / 2, W3.STEP / 2), 0, W3.N * W3.STEP); /* between the samples too: things hang on this number that must not move in steps */ S.off = -(S.x - p.x) * p.tz + (S.z - p.z) * p.tx; return Math.sqrt(bd);
}
// Eleven points in a row ahead of the car. Each reports how close it is to the middle of the lane.
// The steering error is their weighted average. That's the whole brain.
function sense() {
  const P = W3.path, A = 3.6 + S.v * .16, c = Math.cos(S.h), s = -Math.sin(S.h), i0 = Math.round(S.s / W3.STEP); let sw = 0, so = 0; readings = [];
  for (let k = 0; k < W3.SN; k++) {
    const o = (k - (W3.SN - 1) / 2) * .52, x = S.x + c * A - s * o, z = S.z + s * A + c * o; let d = 1e9;
    for (let i = Math.max(0, i0 - 4); i <= Math.min(W3.N, i0 + 40); i++) { const e = (P[i].x - x) ** 2 + (P[i].z - z) ** 2; if (e < d) d = e; }
    const w = clamp(1 - Math.sqrt(d) / 1.1, 0, 1); readings.push({ x, z, w }); sw += w; so += w * o;
  }
  return sw > .12 ? { err: so / sw, A } : null;
}
function autosteer(dt) {
  const seen = sense(), P = W3.path; let want;
  if (seen) { want = Math.atan2(2 * 2 * seen.err, seen.A); S.lost = 0; }
  else { S.lost += dt; const p = P[Math.min(W3.N, Math.round((S.s + 7) / W3.STEP))], a = Math.atan2(-(p.z - S.z), p.x - S.x); want = clamp(-wrap(a - S.h) * 1.4, -.62, .62); }
  S.st = lerp(S.st, clamp(want, -.62, .62), 1 - Math.exp(-dt * 11));
  return !!seen;
}
function step(dt) {
  if (S.mode === 'hop') {
    const H = S.hop; H.t += dt / clamp(.9 + H.len / 260, 1, 2.2); const k = Math.min(1, H.t), e = k * k * (3 - 2 * k); S.x = lerp(H.x0, H.x1, e); S.z = lerp(H.z0, H.z1, e); S.h = lerp(H.h0, H.h1, e); S.y = Math.sin(Math.PI * k) * clamp(4 + H.len * .06, 5, 15); S.th = 0;
    if (k >= 1) { S.cut = 1; S.y = 0; S.h = wrap(S.h); S.land = .5; S.hop = null; sfx('land'); nearest(true); parkedAt = performance.now(); park(H.i); } return;
  }
  if (S.hold && S.mode !== 'manual' && !S.parked) { S.v = S.th = 0; S.st *= Math.exp(-dt * 6); sense(); return; } // the wheels are still on their way back
  if (S.mode === 'reverse') {
    const g = W3.stops[S.goal].s, rem = S.s - g; S.v = -Math.min(9 + boost * 14, Math.sqrt(Math.max(0, 2 * 9 * rem)) + .4); S.s = Math.max(g, S.s + S.v * dt); boost *= Math.exp(-dt * 1.4); S.th = .4;
    const i = S.s / W3.STEP, a = W3.path[Math.floor(i)], b = W3.path[Math.min(W3.N, Math.floor(i) + 1)], f = i % 1, k = 1 - Math.exp(-dt * 8); S.x = lerp(S.x, lerp(a.x, b.x, f), k); S.z = lerp(S.z, lerp(a.z, b.z, f), k); S.h += wrap(Math.atan2(-a.tz, a.tx) - S.h) * k; S.st = 0; sense();
    if (rem < .06) { parkedAt = performance.now(); park(S.goal); } return;
  }
  if (S.mode === 'manual') {
    let th = 0, st = 0;
    if (pointer && pointer.touch) { // the slide of the thumb, turned into a direction on the ground
      const dx = pointer.x - pointer.x0, dy = (pointer.y - pointer.y0) / Math.sin(PITCH), m = Math.hypot(pointer.x - pointer.x0, pointer.y - pointer.y0); if (m > 9) { const c = Math.cos(YAW), s = Math.sin(YAW), a = wrap(Math.atan2(-(s * dx + c * dy), c * dx - s * dy) - S.h); th = Math.min(1, (m - 5) / 42) * (Math.abs(a) > 1.9 ? .55 : 1); st = -clamp(a * 1.25, -.6, .6); }
    } else if (pointer) { const g = groundAt(pointer.x, pointer.y); if (g) { const dx = g.x - S.x, dz = g.z - S.z, d = Math.hypot(dx, dz), a = wrap(Math.atan2(-dz, dx) - S.h); th = d < 2 ? 0 : Math.min(1, d / 9); st = -clamp(a * 1.3, -.6, .6); if (d < 2) S.v *= Math.exp(-dt * 4); } }
    else { th = (keys.u || ((keys.l || keys.r) && !keys.d) ? .75 + (keys.u ? .25 : 0) : 0) - (keys.d ? .7 : 0); st = ((keys.r || 0) - (keys.l || 0)) * .52; }
    if (S.hold) th = 0; S.th = th; S.v += th * 13 * dt; S.v *= Math.exp(-dt * (th ? .75 : 1.8)); S.v = clamp(S.v, -5, 14); S.st = lerp(S.st, st, 1 - Math.exp(-dt * 9)); sense();
    const d = nearest(Math.abs(S.off) > 5 || frame % 20 === 0); if (d > 1.6) S.wild += dt; const out = S.s < 26 || S.s > W3.N * W3.STEP - 26; if (d > 34 || out) { say(out ? "That's as far as I've lived. I'll carry it back." : "That's off the map. I'll carry it back.", 3.4); drop(); pointer = null; S.mode = 'auto'; hop(S.cur); return; }
    const n = W3.stops.reduce((a, s, i) => Math.abs(s.s - S.s) < Math.abs(W3.stops[a].s - S.s) ? i : a, 0); if (n !== S.cur) show(n); labels();
  } else if (!S.parked) {
    const d = nearest(S.lost > 0 || Math.abs(S.off) > 4), rem = W3.stops[S.goal].s - S.s, ok = autosteer(dt), gap = W3.train.sAt - 7.3 - S.s, stop = W3.train.soon && gap > -.7 && gap < 14, want = Math.min(ok ? 10 + boost * 15 : 5, Math.sqrt(Math.max(0, 2 * 7 * rem)) + .25, Math.max(0, rem) * 3 + .15, stop ? Math.sqrt(Math.max(0, 14 * gap)) : 99);
    if (window.NOEL?.on && bubbleT <= 0) { const q = W3.stops[1].s; if (!S.snowed && S.s > q + 9 && S.s < W3.stops[4].s) { S.snowed = true; say('Snow, in Hanoi. Confidence 0.02.', 3.6); } else if (!S.santa && S.v > 4 && W3.traffic.some(b => b.d.label[0] === 's' && b.d.label[1] === 'a' && Math.hypot(b.x - S.x, b.z - S.z) < 11)) { S.santa = true; say('Santa took the motorbike. Smart.', 3.2); } }
    if (window.TET?.on && bubbleT <= 0) { const q = W3.stops[1].s; if (!S.wished && S.s > q + 9 && S.s < W3.stops[4].s) { S.wished = true; say('Chúc mừng năm mới! Confidence 1.00.', 3.6); } else if (!S.tree && S.v > 4 && W3.traffic.some(b => b.d.label === TET.BIKE && Math.hypot(b.x - S.x, b.z - S.z) < 11)) { S.tree = true; say('That tree is driving a motorbike.', 3.2); } }
    if (W3.ev.rain > .3 && !S.rained) { S.rained = true; say('Rain. Good thing the computer is in a box.', 3.4); } if (stop && !S.waited) { S.waited = true; say('Train. After you.', 2.6); } if (!W3.train.soon) S.waited = false;
    boost *= Math.exp(-dt * 1.2); const dv = clamp(want - S.v, -16 * dt, 9 * dt); S.v += dv; S.th = clamp(dv / dt / 9, 0, 1) * .6 + .3 * Math.min(1, S.v / 10);
    if (S.lost > 5) { say("I'll just carry it.", 2.4); hop(S.goal); return; }
    if ((rem < .06 || rem < .3 && S.v < .5) && d < 3) { parkedAt = performance.now(); park(S.goal); return; }
  } else { S.th = 0; sense(); S.st *= Math.exp(-dt * 6); const p = W3.path[Math.round(S.s / W3.STEP)], a = 1 - Math.exp(-dt * 5); S.h += wrap(Math.atan2(-p.tz, p.tx) - S.h) * a; S.x += (p.x - S.x) * a; S.z += (p.z - S.z) * a; return; }
  // bicycle model
  if (S.v) W3.been(S.x, S.z, S.cut); S.cut = 0; odo[S.mode === 'manual' ? 1 : 0] += Math.abs(S.v) * dt;
  S.h = wrap(S.h - S.v / 2.26 * Math.tan(S.st) * dt); S.x += Math.cos(S.h) * S.v * dt; S.z -= Math.sin(S.h) * S.v * dt;
  bonkT -= dt; bump(dt); if (S.s < W3.tunnel[0] || S.s > W3.tunnel[1] || Math.abs(S.off) > 5) for (const o of W3.solid) { const dx = S.x - o.x, dz = S.z - o.z, d = Math.hypot(dx, dz), m = o.r + .9; if (d < m && d > .01) { S.x = o.x + dx / d * m; S.z = o.z + dz / d * m; if (S.mode === 'manual') { if (bonkT < 0 && Math.abs(S.v) > 3) { say(bonks[bonkN++ % bonks.length], 1.6); S.land = .3; sfx('bonk'); } S.v *= .5; bonkT = 1; } } }
}

// Other people's vehicles are solid too. They do their best to stay out of the way, so this is mostly for whoever is steering.
const oops = ['Sorry!', 'Xin lỗi!', 'My fault. Well, yours.', 'They saw nothing.', 'That one was moving.'];
let oopsN = 0;
function bump(dt) {
  if (S.y > .8 || S.parked) return; const h = W3.road.touch(S, W3.traffic); if (h) {
    S.x += h.x * (h.d + .01); S.z += h.z * (h.d + .01); h.b.stun = 1.3; h.b.u = 0; if (bonkT < 0 && Math.abs(S.v) > 2.5) { if (S.mode === 'manual') say(oops[oopsN++ % oops.length], 1.8); S.land = .3; sfx('bonk'); bonkT = 1.2; } S.v *= S.mode === 'manual' ? .4 : .86; S.stuck = (S.stuck || 0) + dt; if (S.stuck > 2.4 && S.mode === 'auto') { S.stuck = 0; say("I'll just carry it.", 2.4); hop(S.goal); }
    for (let n = 0, q; n < 4 && (q = W3.road.touch(S, W3.traffic)); n++) { const b = q.b; b.s += (b.s > S.s ? 1 : -1) * (q.d + .06); b.u = 0; W3.road.pose(b, 0); b.stun = Math.max(b.stun || 0, .8); } // wedged between two of them: they give way
  } else S.stuck = Math.max(0, (S.stuck || 0) - dt * .5);
  const T = W3.train, dx = S.x - W3.railX; if (S.mode === 'manual' && Math.abs(dx) < 2.9 && S.z > T.z - 1.5 && S.z < T.z + 36) { S.x = W3.railX + (dx < 0 ? -2.9 : 2.9); S.v *= .3; if (bonkT < 0) { say('The train always wins.', 2.2); sfx('bonk'); S.land = .3; bonkT = 1.6; } }
  if (S.s > W3.tunnel[0] + 1 && S.s < W3.tunnel[1] - 1 && Math.abs(S.off) < 6) { const p = W3.path[Math.round(S.s / W3.STEP)], o = (S.x - p.cx) * -p.tz + (S.z - p.cz) * p.tx, m = clamp(o, -1.62, 1.62) - o; if (m) { S.x -= p.tz * m; S.z += p.tx * m; if (bonkT < 0 && Math.abs(S.v) > 4 && S.mode === 'manual') { sfx('bonk'); say('Tunnels have walls.', 1.8); bonkT = 1.4; } S.v *= 1 - Math.min(1, dt * 1.5); } }
}

/* ---------- drawing ---------- */
let rc, v3, plane, sunCam;
function groundAt(x, y) { rc.setFromCamera({ x: x / vw * 2 - 1, y: 1 - y / vh * 2 }, cam); return rc.ray.intersectPlane(plane, v3); }
function* init() {
  W3 = yield* buildWorld(THREE); R = new THREE.WebGLRenderer({ canvas: els.gl, antialias: !window.FX, powerPreference: 'high-performance' });
  R.outputColorSpace = THREE.SRGBColorSpace; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; try { fx = window.FX && window.FX(THREE, R); } catch { fx = null; } if (fx) LEVELS = [[touch ? 2.6 : 2, 1]]; // with the finishing pass there, `govern` sets the sharpness instead
  const sky = new THREE.Color('#f4bfa3'); W3.scene.background = sky; W3.scene.fog = new THREE.Fog(sky, 70, 160);
  W3.scene.add(W3.hemi = new THREE.HemisphereLight('#e3dcf4', '#8f7fae', 1.75));
  const sun = W3.sun = new THREE.DirectionalLight('#ffe0b8', 2.35); sun.castShadow = true; const q = sun.shadow; q.mapSize.set(2048, 2048); sunCam = q.camera; sunBox(false); q.bias = -.0012; q.normalBias = .06; W3.scene.add(sun, sun.target);
  cam = new THREE.PerspectiveCamera(20, 1, 6, 900); rc = new THREE.Raycaster(); v3 = new THREE.Vector3(); plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  // the signs are painted once, when the fonts and logos are there. A slow connection doesn't hold the door for longer than a second and a half
  const F = (f, t) => document.fonts?.load(f, t), all = Promise.all([F('800 40px "Phudu"', 'PHỞ CÀ-%'), F('700 40px "Phudu"', 'Họ'), ...[400, 600, 700, 800].map(w => F(w + ' 20px "Be Vietnam Pro"', 'Họ và')), new Promise(r => W3.onLogos(r))]).catch(() => { }), dress = () => { W3.paintSigns(); W3.plates(); play.fonts(); measureRail(); };
  settling = Promise.race([all.then(() => 1), new Promise(r => setTimeout(r, 1500))]).then(ok => { dress(); settled = true; if (!ok) all.then(function late() { if (running && (intro > 0 || !S.parked)) setTimeout(late, 500); else dress(); }); });
  W3.dpr = () => dpr * part; play = window.PLAY({ W3, S, look, say, hush: () => { bubbleT = 0; els.bubble.classList.remove('on'); }, proj, cam, YAW, els, view: () => [vw, vh], root, go: i => go(i) });
  els.rail.innerHTML = '<div>' + W3.stops.map(s => `<button type="button" aria-label="${s.name}${/^20/.test(s.year) ? ', ' + s.year : ''}"><span>${M.own(M.stop[s.id])}</span><i>${s.short || s.name}</i></button>`).join('') + '</div>'; marks = [...els.rail.querySelectorAll('button')]; els.rail.firstChild.append(me);
  marks.forEach((b, i) => b.onclick = () => { if (S.mode === 'hop') return; drop(); pointer = null; sfx('click'); i === S.cur + 1 && S.parked ? go(i) : hop(i); });
  W3.stops.forEach((s, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pin' + (i % 2 ? ' odd' : '') + ' p' + i % 4 + ' q' + i % 3; b.innerHTML = `<span>${M.own(M.stop[s.id])}</span><i>${s.short || s.name}${/^20/.test(s.year) ? ` <b>${s.year}</b>` : ''}</i>`; b.onclick = () => fromMap(i); pins.push(b); els.pins.append(b); }); here = document.createElement('div'); here.id = 'here'; here.innerHTML = M.own(M.truck) + '<i>You</i>'; els.pins.append(here); els.pins.inert = true;
  addEventListener('resize', () => { sized = false; }); addEventListener('orientationchange', () => { sized = false; });
  els.gl.addEventListener('webglcontextlost', e => { e.preventDefault(); lostWhile = running; els.modes.hidden = true; setMode(false); }); els.gl.addEventListener('webglcontextrestored', () => { els.modes.hidden = false; els.mode.onclick = () => location.reload(); let n = 9; try { n = +(sessionStorage.lost || 0); sessionStorage.lost = n + 1; } catch { } if (lostWhile && n < 2) location.reload(); }); // the town is no longer in memory, so it has to be built again
  document.addEventListener('visibilitychange', () => { window.SND?.sleep(document.hidden || !running); if (document.hidden) lift(); last = performance.now(); meter.length = 0; spent = before = 0; cool = 40; });
  ready = true;
  const i = Math.max(0, W3.stops.findIndex(s => '#' + s.id === location.hash)); place(i);
  if (i === 0) { const p = W3.path[Math.round((W3.stops[0].s - 17) / W3.STEP)]; Object.assign(S, { x: p.x, z: p.z, s: p.s, v: 8, h: Math.atan2(-p.tz, p.tx), parked: false }); root.classList.add('first'); labels(); intro = 3.4; }
}
function sunBox(big) { if (sunCam.big === big) return; sunCam.big = big; const b = big || [-44, 44, 40, -34, 10, 190]; sunCam.left = b[0]; sunCam.right = b[1]; sunCam.top = b[2]; sunCam.bottom = b[3]; sunCam.near = b[4]; sunCam.far = b[5]; sunCam.updateProjectionMatrix(); }

/* ---------- sharpness ----------
   Start at the screen's own resolution. If frames come late, drop a step; if the step didn't help, the browser is holding the
   frame rate down (a phone saving power), so go back to sharp and leave it. */
let LEVELS = touch ? [[2.6, 1]] : [[2, 1], [1.5, 1], [1.25, 0], [1, 0], [.7, 0]]; let level = 0, before = 0, cool = 40; const meter = [];
let vw = 0, vh = 0, sized = false, sizedAs = '';
function resize(snap) {
  if (!ready) return; const w = innerWidth, h = innerHeight, turned = w !== vw || Math.abs(h - vh) > 160; vw = w; vh = h; sized = true; const L = LEVELS[level]; dpr = Math.min(devicePixelRatio || 1, L[0], Math.sqrt((touch ? 4.6e6 : 6.2e6) / (vw * vh)));
  const was = [vw, vh, level].join(); if (was !== sizedAs) { sizedAs = was; R.setPixelRatio(dpr); R.setSize(vw, vh, false); if (fx) fx.lite = plain; floor = touch ? .55 : clamp(.75 / dpr, .35, .7); } sizeCv(); measureRail(); pinLayout(); more(); if (snap || turned) look.snap = true; // the phone's address bar sliding away is not a new screen
}
let spent = 0, good = 0, bad = -1, capped = false;
function measure(ms) { if (fx) return govern(ms); // sharp first, then as sharp as this device can hold; a level that failed once isn't tried again
  if (mapOn || mapK > 0 || ms > 1500) return; if (intro > 0) { meter.length = spent = 0; return; } if (cool > 0) { cool--; if (touch || ms < 120 || cool > 34) return; } meter.push(ms); spent += ms; if (meter.length < 48 && !(spent > 1400 && meter.length > 4)) return;
  const m = [...meter].sort((a, b) => a - b)[meter.length * .75 | 0], end = LEVELS.length - 1, to = l => { level = l; cool = 24; sized = false; }; meter.length = 0; spent = 0; // three frames in four have to be on time
  if (m <= 21) { if (capped) { capped = false; bad = -1; } before = 0; if (level && level - 1 > bad && ++good > 4 && (S.parked || !touch)) { good = 0; to(level - 1); } return; }
  good = 0; if (capped && m < 45) return; bad = Math.max(bad, level);
  if (level > 2 && before && m > before * .9 && m < 45) { capped = true; bad = 1; to(2); return; } // fewer pixels didn't help, so something else sets the pace, like a phone saving power
  before = m; if (level < end) to(m > 60 ? end : level ? level + 1 : 2);
}
// The picture is never rebuilt while it is moving. The scene is drawn into a part of it, and that part grows or shrinks (`part`).
// Before the curtain goes up the graphics card is timed on real frames: a fixed cost and a cost per pixel. The drive then gets only as many
// pixels as fit in about half a frame, so there is room for a bad moment. A frame is as long as the screen says it is: a 120 Hz Mac gets 120, and a phone is kept
// at an even 60 even if its screen could do more.
let period = 1000 / 60, every = 1, floor = .55, flops = 0, beat = 0; const beats = [], target = () => period * every, room = (still) => target() * (target() > 12 ? still ? .6 : .51 : still ? .74 : .64);
function tempo(m) { period = m < 14.5 ? Math.max(m, 4) : 1000 / 60; every = touch ? Math.max(1, Math.round(16.67 / period)) : period < 6 ? 2 : 1; }
function pulse(ms) { // the screen's own rhythm, before any frame is skipped; it changes when the window moves to another screen or the battery runs low
  if (ms > 200) return; beats.push(ms); if (beats.length < 40) return; const m = middle(beats); beats.length = 0;
  if (m < period * .7 && m > 3 && flops < 3) { tempo(m); roof = 1; } else if (every > 1 && m > period * 1.6) { period = Math.min(m, 1000 / 60); every = 1; }
}
let part = 1, fixed = 0, perPix = 0, plain = false, late = 0, calm = 0, held30 = false; const gaps = [], middle = a => [...a].sort((x, y) => x - y)[a.length >> 1];
const partFor = ms => perPix > .01 ? clamp(Math.sqrt(Math.max(0, ms - fixed) / perPix), floor, 1) : 1, setPart = k => { part = k; if (fx) fx.scale = k; };
function* timing() {
  const gl = R.getContext(), px = new Uint8Array(4), run = (n, k) => { setPart(k); const a = performance.now(); for (let i = 0; i < n; i++) draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return (performance.now() - a) / n; }; // reading a pixel back waits for the card to finish
  const both = () => { const a = run(4, 1), b = run(4, .6); perPix = Math.max(0, (a - b) / .64); fixed = Math.max(0, a - perPix); return fixed + perPix * .36; };
  run(1, 1); if (run(1, 1) > 90) { // the first one still has uploads and shaders in it
     fixed = 99; perPix = 1; plain = true; } else if (both() > target() * .66) { plain = true; fx.lite = true; fx.snap(); both(); }
  fx.lite = plain; fx.snap(); yield 0;
  // the same at every stop and in the tunnel, because some parts of town are heavier than others
  const keep = { ...S }, was = intro, t0 = performance.now(), W = W3.tunnel; intro = 0; route = [];
  const places = [...W3.stops.map((q, i) => [q.s, i]), [(W[0] + W[1]) / 2, -1], [W[0] - 14, -1]].sort((x, y) => x[0] - y[0]);
  if (fixed < 50) for (const [at, i] of places) {
    yield route.length / places.length; if (performance.now() - t0 > 1100) break; const q = W3.path[Math.round(at / W3.STEP)]; spot = i < 0; Object.assign(S, { x: q.x, z: q.z, s: q.s, h: Math.atan2(-q.tz, q.tx), v: 0, parked: !spot, cur: spot ? S.cur : i });
    look.snap = true; W3.tick(t, .001, S.x, S); camera(.001); const a = run(2, 1), b = run(2, .6), p = Math.max(0, (a - b) / .64); route.push({ s: at, p, f: Math.max(0, a - p) });
  }
  if (fixed < 50) { mapOn = true; mapK = 1; Object.assign(S, keep); camera(0); const a = run(2, 1), b = run(2, .6), p = Math.max(0, (a - b) / .64); above = { p: p * 1.1, f: Math.max(0, a - p) * 1.25 }; mapOn = false; mapK = 0; camera(0); } // and from high above, with a little extra for the countryside that isn't there yet
  spot = false; Object.assign(S, keep); intro = was; look.snap = true; if (!route.length) route = [{ s: 0, f: fixed, p: perPix }]; here2(); if (every < 2 && period < 12 && fixed > period) every = 2; setPart(partFor(room())); // too slow for every frame of a fast screen: every second one, evenly
}
let above = null, route = [], roof = 1, thrift = false; const mapMoving = () => mapOn ? mapK < 1 : mapK > 0;
function here2() { if (mapK > 0 && above) { fixed = above.f; perPix = above.p; return; } let i = route.findIndex(r => r.s > S.s); if (i < 0) i = route.length - 1; const a = route[Math.max(0, i - 1)], b = route[i]; fixed = Math.max(a.f, b.f); perPix = Math.max(a.p, b.p); thrift = fixed > target() * .54; }
function govern(ms) {
  if (ms > 400 || !route.length) return; gaps.push(ms); if (gaps.length > 14) gaps.shift(); const m = middle(gaps); here2();
  const T = target(); held30 = T > 12 && gaps.length > 9 && m > 28 && m < 40 && gaps.filter(g => Math.abs(g - m) < 5).length > gaps.length * .7 && fixed + perPix * part * part < 15; // the browser itself is holding it at 30, to save power. Fewer pixels wouldn't help
  late = ms > (held30 ? 48 : T * 1.45) ? late + 1 : late * .93;
  if (late > 1.7) {
    late = calm = 0; if (part <= floor + .01) { if (!plain) fx.lite = plain = true; else if (T < 12 && m > T * 1.5) { gaps.length = 0; roof = 1; if (++flops > 2) every = 2; else period = 1000 / 60; return; } } // it can't, or the screen has slowed down: an even 60 is better than an uneven 90. `pulse` tries again
    roof = Math.max(floor, part * .86); setPart(roof); return;
  }
  if (++calm > 900 && roof < 1) roof = Math.min(1, roof + .0004); // a good while, then very slowly up again
  const want = Math.min(roof, partFor(room(S.parked && intro <= 0 && !mapOn)), mapMoving() ? .8 : 1); if (Math.abs(want - part) > .002) setPart(want < part ? Math.max(want, part - (mapMoving() ? .02 : .005)) : calm > 60 ? Math.min(want, part + .002) : part);
}
// Behind the splash screen: wait until the graphics card has everything, then find the sharpness this device can hold before anyone is looking
const framed = (() => { try { return window.top !== window.self; } catch { return true; } })(); let asked = false, tapped = false;
function ready60(ms) { // the last thing before the curtain: a few even frames in a row
  gaps.push(ms); if (gaps.length > 10) gaps.shift(); if (gaps.length < 10) return false; const m = middle(gaps), odd = gaps.filter(g => g > m * 1.45 + 2).length;
  // Safari runs a page inside another site's page at 30 frames a second until somebody touches it. So there, ask for a touch
  if (framed && !tapped && m > 24 && cost < m * .6) { if (!asked) { asked = true; html.classList.add('ask'); $('#tap').hidden = false; } return false; }
  return !odd || curtain > 1400 && odd < 3 || curtain > 2600;
}
let cost = 0; $('#tap').onclick = () => { tapped = true; gaps.length = 0; html.classList.remove('ask'); $('#tap').hidden = true; };
let curtain = 0, slow = 0, timed = false; const trial = [];
function settle(ms) {
  if (!asked) curtain += ms; if (frame < 13) return false;
  if (!timed) { timed = true; if (fx) cost = fixed + perPix * part * part; else if (framed) { const a = performance.now(), gl = R.getContext(); draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); cost = performance.now() - a; } gaps.length = 0; return false; }
  if (window.SND && !SND.warm(14)) { gaps.length = 0; return false; }
  if (fx || asked) return ready60(ms); if (framed && gaps.length < 10) { ready60(ms); if (asked) return false; }
  if (ms > 120) trial.length = 0; else trial.push(ms); if (curtain > 3200) { if (!trial.length) { level = LEVELS.length - 1; sized = false; } return true; } if (trial.length < 14) return false;
  const m = trial.slice(4).sort((a, b) => a - b)[7]; trial.length = 0; sm = clamp(m / 1000, .004, .05); if (m <= 21 || level >= LEVELS.length - 1) return true;
  if (slow && m > slow * .9 && m < 45) { capped = true; bad = 1; level = Math.min(level, 2); sized = false; return true; } slow = m; bad = level++; sized = false; return false;
}
const YAW = .56, PITCH = .60, LOW = .085; let intro = 0, hurry = 1;
// Each stop's `ex` is what it has to show: x0, x1, z0, z1, height. A parked camera backs up until that and the truck fit in the space the panel leaves.
let fitKey = '', fitted = null;
let tilt = PITCH; function aim(x, z, d, p = tilt, y = YAW) { cam.aspect = vw / vh; cam.position.set(x - Math.sin(y) * Math.cos(p) * d, 1.5 + Math.sin(p) * d - (p >= PITCH ? 1.5 : 1.5 * (p - LOW) / (PITCH - LOW)), z + Math.cos(y) * Math.cos(p) * d); cam.up.set(0, 1, 0); cam.lookAt(x, 1.5, z); }
// The trip is one long day. Where you are on the road decides what time it is.
const DAY = [ // x, sky and haze, light from above, from below, strength, sun, strength, sun height, night
  [-20, '#f4bfa3', '#e3dcf4', '#8f7fae', 1.75, '#ffe0b8', 2.35, 62, 0], [40, '#f3cdb0', '#e6e6f8', '#8f86a8', 1.8, '#ffe6c0', 2.45, 72, 0], [100, '#cfe2e6', '#e4f0fb', '#8f9a92', 1.9, '#fff1d4', 2.6, 88, 0], [180, '#dfe3d6', '#e8eefa', '#96947f', 1.85, '#ffeec6', 2.6, 78, 0],
  [260, '#f6c79a', '#ecdff0', '#9a7f92', 1.75, '#ffd49a', 2.6, 56, 0], [345, '#f2946c', '#dcc0e2', '#94688f', 1.6, '#ffa968', 2.5, 36, .1], [420, '#9a6aa6', '#b9a4e6', '#6a4f86', 1.45, '#ff8f7a', 1.35, 34, .55], [468, '#4b4488', '#8f93e0', '#4d4582', 1.35, '#b79cf0', .8, 60, .85], [505, '#262a66', '#7f8ee6', '#3d3f80', 1.2, '#9db4ff', .75, 80, 1], [560, '#262a66', '#7f8ee6', '#3d3f80', 1.2, '#9db4ff', .75, 80, 1]];
let tunK = 0, dayC = null, sunY = 62, nightN = 0;
function daylight(x) {
  dayC ||= DAY.map(d => [1, 2, 3, 5].map(i => new THREE.Color(d[i]))); let i = 0; while (i < DAY.length - 2 && x > DAY[i + 1][0]) i++; const a = DAY[i], b = DAY[i + 1], k = clamp((x - a[0]) / (b[0] - a[0]), 0, 1), A = dayC[i], B = dayC[i + 1];
  W3.scene.background.lerpColors(A[0], B[0], k); W3.scene.fog.color.copy(W3.scene.background); W3.hemi.color.lerpColors(A[1], B[1], k); W3.hemi.groundColor.lerpColors(A[2], B[2], k); W3.hemi.intensity = lerp(a[4], b[4], k); W3.sun.color.lerpColors(A[3], B[3], k); W3.sun.intensity = lerp(a[6], b[6], k); sunY = lerp(a[7], b[7], k); W3.night(nightN = lerp(a[8], b[8], k), tunK); W3.U.uSky.value.copy(W3.scene.background); W3.U.uSunC.value.copy(W3.sun.color).multiplyScalar(W3.sun.intensity * .4); W3.U.uSun.value.copy(W3.sun.position).sub(W3.sun.target.position).normalize();
}
function fit(portrait, small, base) {
  if (mapOn && fitted) return fitted;
  const e = els.stops, l = e.offsetLeft, tp = topOf(), w = e.offsetWidth, key = [S.cur, vw, vh, l, tp, w].join(); if (key === fitKey) return fitted; fitKey = key;
  const st = W3.stops[S.cur], p = W3.path[Math.round(st.s / W3.STEP)], b = portrait && st.px || st.ex, x = p.x + 2, z = p.z - 5.5, dt = els.drive.offsetTop;
  const f = portrait ? [8, vw - 8, 62, tp - 20] : small ? [l + w + 14, vw - 14, 58, dt - 4] : [l + w + 24, vw - 24, st.pitch ? 100 : 76, dt + 20];
  let d = base, m;
  for (let n = 0; n < 6; n++) {
    aim(x, z, d, st.pitch || PITCH); cam.setViewOffset(vw, vh, 0, 0, vw, vh); cam.updateMatrixWorld(); m = [1e9, -1e9, 1e9, -1e9];
    const add = (X, Y, Z) => { const q = proj(X, Y, Z); m[0] = Math.min(m[0], q[0]); m[1] = Math.max(m[1], q[0]); m[2] = Math.min(m[2], q[1]); m[3] = Math.max(m[3], q[1]); };
    for (let i = 0; i < 8; i++) { add(b[i & 1], i & 2 ? b[4] : 0, b[2 + (i >> 2)]); add(p.x + (i & 1 ? 1.8 : -1.8), i & 2 ? 2 : 0, p.z + (i & 4 ? 1.4 : -1.4)); }
    d = clamp(d * Math.max((m[1] - m[0]) / (f[1] - f[0]), (m[3] - m[2]) / (f[3] - f[2])), base * .88, 215);
  }
  return fitted = { x, z, d, ox: (m[0] + m[1] - f[0] - f[1]) / 2, oy: (m[2] + m[3] - f[2] - f[3]) / 2 };
}
let mT, mP, mU, mA, mB, parkT = 0; const smooth = (a, b, x) => ease(clamp((x - a) / (b - a), 0, 1));
function mapView(k) { // blend from the street camera to one high above the whole road
  mT ||= new THREE.Vector3(); mP ||= new THREE.Vector3(); mU ||= new THREE.Vector3(); mA ||= new THREE.Vector3(); mB ||= new THREE.Vector3();
  const tall = vw / vh < .9, a = W3.stops[0].x - (tall ? 34 : 40), b = W3.stops[LAST()].x + (tall ? 30 : 40), span = b - a, P = tall ? 1.3 : 1.12, half = Math.tan(10 * Math.PI / 180), top = tall ? 66 : 74, bot = tall ? Math.max(148, vh - $('#mapbar').offsetTop + 34) : 96, use = (vh - top - bot) / vh, D = tall ? span / 2 / half / use : Math.max(span / 2 / (half * vw / vh), 118 / half / use);
  const A = ease(k), d0 = mP.set(look.x, 1.5, look.z).distanceTo(cam.position), d = Math.exp(lerp(Math.log(d0), Math.log(D), A)), far = clamp((d - d0) / (D - d0), 0, 1), e = far; mA.copy(cam.position).sub(mT.set(look.x, 1.5, look.z)).normalize(); mB.set(0, Math.sin(P), Math.cos(P)); mA.lerp(mB, A).normalize(); mP.set((a + b) / 2, 0, tall ? 4 : -8); mT.lerp(mP, e);
  cam.position.copy(mT).addScaledVector(mA, d); if (tall) mU.set(-A, 1 - A, 0).normalize(); else mU.set(0, 1, 0); cam.up.copy(mU); cam.lookAt(mT); cam.setViewOffset(vw, vh, look.ox * (1 - A), look.oy * (1 - A) + (tall ? (bot - top) / 2 : (bot - top) / 2) * A, vw, vh); cam.near = Math.max(6, d * .3); cam.far = d * 2.2 + 500; return [d, far];
}
let shadowT = 0, aimAt = '', pull = 5, spot = false; const vel = { x: 0, z: 0, d: 0, ox: 0, oy: 0, tilt: 0 };
function glide(o, a, to, w, dt) { const e = Math.exp(-w * dt), g = o[a] - to, j = vel[a] + g * w; o[a] = to + (g + j * dt) * e; vel[a] = (vel[a] - j * w * dt) * e; } // a critically damped spring, worked out exactly
function camera(dt) {
  mapK = reduce ? +mapOn : clamp(mapK + (mapOn ? dt / 2.6 : -dt / 1.9), 0, 1); W3.mapMode(mapK);
  const portrait = vw / vh < .9, small = vh < 560 && !portrait, panel = !root.classList.contains('moving');
  const dist = portrait ? clamp(50 / (vw / vh), 78, 124) : small ? 68 : 76, lead = clamp(S.v, -6, 12) * .32 * (S.mode === 'hop' ? 0 : 1), end = W3.stops[LAST()].x;
  const sky = ease((S.x - 484) / 24) * (1 - ease((S.x - end - 10) / 26)), F = !spot && sky < .5 && (S.parked || root.classList.contains('first')) ? fit(portrait, small, dist) : null; look.sky = sky;
  // Everything the camera follows is on a spring: it starts and stops gently instead of leaping towards the new place. `pull` is how firm it is
  { const m = F ? 'stop' + S.cur : 'road' + panel + (sky > .5); if (m !== aimAt) { aimAt = m; pull = Math.min(pull, 1); } pull = lerp(pull, F || panel ? 3.6 : 6.4, 1 - Math.exp(-dt * (F || panel ? 2 : 3))); if (look.snap) { pull = 5; for (const a in vel) vel[a] = 0; } }
  const go = (a, to, w = pull) => { if (look.snap) look[a] = to; else glide(look, a, to, w, dt); };
  { const o = { tilt }; if (look.snap) o.tilt = 0; else { glide(o, 'tilt', F && W3.stops[S.cur].pitch || PITCH, pull * .85, dt); tilt = o.tilt; } } if (look.snap) tilt = F && W3.stops[S.cur].pitch || PITCH; // some buildings are better looked up at
  parkT = S.parked ? parkT + dt : 0; if (F) { for (const a in F) go(a, a === 'oy' && portrait && W3.stops[S.cur].pitch ? F.oy - 24 * vh / (.3527 * F.d) * smooth(.8, 3.6, parkT % 15) * (1 - smooth(9.5, 13, parkT % 15)) : F[a]); /* too tall for a phone, so it takes two looks */ } else {
  go('d', lerp(dist, portrait ? 142 : 86, sky)); go('x', S.x + Math.cos(S.h) * lead + (portrait ? 1.5 : 2.5) + sky * (portrait ? 3 : 3.5)); go('z', S.z - Math.sin(S.h) * lead - (portrait ? 5 : 6));
  const oy = portrait ? (panel ? vh / 2 + 8900 / look.d - 60 - (topOf() - 60) * .74 : .07 * vh) : small ? .15 * vh : .03 * vh; // under the stars the horizon sits low and the lens shifts up
  go('ox', portrait ? 0 : panel ? -(small ? .15 : .13) * vw : 0); go('oy', lerp(oy, lerp(portrait ? (panel ? vh / 2 + 62 - topOf() : -.2 * vh) : (small ? -.12 : -.27) * vh, -.5 * vh - (portrait ? 34 : 10), play.up), sky), play.up > 0 && play.up < 1 ? 26 : pull); } look.snap = false;
  sway = lerp(sway, (S.parked || S.mode === 'auto') && !reduce ? (Math.sin(t * .13) * .022 + (touch ? 0 : mouse[0] * .045)) * (1 - sky) : 0, 1 - Math.exp(-dt * 1.6)); let near = 6, farZ = 900; if (!(intro > 0)) near = Math.max(6, look.d * .2);
  if (intro > 0) { hurry = lerp(hurry, S.parked || root.classList.contains('first') ? 1 : 2.6, 1 - Math.exp(-dt * 4)); intro -= dt * hurry; const e = ease(1 - intro / 3.4), c = [S.x + .4, S.z - .4, portrait ? 34 : 23, portrait ? 0 : -.17 * vw, portrait ? .19 * vh : .01 * vh]; aim(lerp(c[0], look.x, e), lerp(c[1], look.z, e), lerp(c[2], look.d, e), lerp(PITCH, lerp(tilt, LOW, sky), e), YAW + sway * e); cam.setViewOffset(vw, vh, lerp(c[3], look.ox, e), lerp(c[4], look.oy, e), vw, vh); }
  else { aim(look.x, look.z, look.d, lerp(tilt, LOW, sky), YAW + sway); cam.setViewOffset(vw, vh, look.ox, look.oy, vw, vh); }
  { const [a, b] = W3.tunnel, L = W3.U.uTunL.value, u = S.s - a - 1, inside = Math.abs(S.off) < 6 && !(S.y > .5) && !mapOn ? smooth(-5, 3.5, u) * (1 - smooth(L - 2, L + 5, u)) : 0; tunK += (inside - tunK) * (1 - Math.exp(-dt * 14)); if (tunK < .001) tunK = 0; /* how far it is open depends on where the truck is, so it opens and closes as evenly as the truck moves */ const h = tunK * 6.4, mid = u + 1.2, lo = clamp(mid - h, 1.6, L - 2.8), hi = clamp(mid + h, 1.6, L - 2.8); W3.U.uCut.value.set((lo + hi) / 2, (hi - lo) / 2); }
  let seen = false; daylight(S.x); let fogN = look.d + 12, fogF = look.d + 90 + sky * 34, rad = 1.5; const T = W3.sun.target.position, P = W3.sun.position;
  W3.drawTrail(mapOn && mapK > .75 ? ease((mapK - .75) * 4) * 1 : mapK > .75 ? 1 : 0); if (mapK > 0) { const [d] = mapView(mapK); near = cam.near; farZ = cam.far; { const A = ease(mapK); fogN = d * lerp(fogN / look.d, 1.12, A); fogF = d * lerp(fogF / look.d, 1.75, A); } /* the haze climbs along with the camera, so the town never disappears in it */ rad = Math.max(1.5, d * .0032); seen = true; W3.scene.background.lerp(MAPSKY ||= new THREE.Color('#b9b3d6'), ease(mapK * 1.6)); W3.scene.fog.color.copy(W3.scene.background); W3.hemi.intensity = lerp(W3.hemi.intensity, 1.95, mapK); W3.hemi.color.lerp(MAPLIGHT ||= new THREE.Color('#e8eefa'), mapK); W3.sun.color.lerp(MAPSUN ||= new THREE.Color('#fff0d4'), mapK); W3.sun.intensity = lerp(W3.sun.intensity, 2.5, mapK); }
  if (cam.near !== near || cam.far !== farZ) { cam.near = near; cam.far = farZ; } cam.updateProjectionMatrix(); cam.updateMatrixWorld(); look.rad = rad; if (seen) W3.farSeen(cam, fogF);
  W3.scene.fog.near = fogN; W3.scene.fog.far = fogF;
  W3.U.uSh.value = mapK > 0 ? mapK < .2 ? 1 - smooth(.08, .19, mapK) : smooth(.21, .4, mapK) * bigK : 1; // near shadows fade out, the shadows of the whole town fade in
  if (mapK > .2) { sunBox(BIG); T.set(235, 0, -10); P.set(235 + 210, 330, -10 + 170); R.shadowMap.autoUpdate = false; }
  else { sunBox(false); steady(T, P, look.x + 4, look.z - 8); if (shadowN) { W3.sunrise.stop(); shadowN = bigK = 0; } R.shadowMap.autoUpdate = level < 4 && !((thrift || mapK > 0) && frame & 1); if (level > 3 && frame % 6 === 0) R.shadowMap.needsUpdate = true; }
}
// the shadow map moves in whole texels, seen from the sun, so edges don't crawl while the truck drives
function steady(T, P, x, z) {
  const l = Math.hypot(58, sunY, 46), fx = -58 / l, fy = -sunY / l, fz = -46 / l, h = Math.hypot(fx, fz), rx = -fz / h, rz = fx / h, ux = -rz * fy, uy = rz * fx - rx * fz, uz = rx * fy, tw = (sunCam.right - sunCam.left) / 2048, th = (sunCam.top - sunCam.bottom) / 2048;
  const a = x * rx + z * rz, b = x * ux + z * uz, da = Math.round(a / tw) * tw - a, db = Math.round(b / th) * th - b; T.set(x + rx * da + ux * db, uy * db, z + rz * da + uz * db); P.set(T.x + 58, T.y + sunY, T.z + 46);
}
const BIG = [-420, 420, 250, -210, 40, 900]; let shadowN = 0, bigK = 0, MAPSKY, MAPLIGHT, MAPSUN;
let M4, Qd, Vd, Cd, on, offc;
function pose(dt) {
  const c = W3.car; S.land = Math.max(0, (S.land || 0) - dt); const sq = S.land ? Math.sin(S.land * 14) * S.land * .5 : 0, idle = S.mode === 'hop' ? 0 : Math.sin(t * 31) * .004;
  c.position.set(S.x, .06 + (S.y || 0), S.z); c.rotation.y = S.h; W3.body.rotation.x = clamp(S.st * S.v * .022, -.12, .12); W3.body.rotation.z = S.mode === 'hop' ? Math.sin(t * 9) * .06 : clamp((S.pv - S.v || 0) * -.16, -.07, .07); S.pv = lerp(S.pv || 0, S.v, 1 - Math.exp(-dt * 13)); W3.body.scale.set(1 + sq * .3, 1 - sq + idle, 1 + sq * .3);
  for (let i = 0; i < 4; i++) { const w = W3.wheels[i]; w.w.rotation.z -= (S.v + (W3.spin || 0)) * dt / .52; if (i < 2) w.h.rotation.y = -S.st; }
  M4 ||= new THREE.Matrix4(); Qd ||= new THREE.Quaternion(); Vd ||= new THREE.Vector3(); Cd ||= new THREE.Vector3(); on ||= new THREE.Color('#ffd21f'); offc ||= new THREE.Color('#8f7fa6');
  W3.dots.visible = S.mode !== 'hop' && mapK < .3; readings.forEach((r, i) => { const k = .7 + r.w * .9; M4.compose(Vd.set(r.x, .12, r.z), Qd, Cd.set(k, k, k)); W3.dots.setMatrixAt(i, M4); W3.dots.setColorAt(i, r.w > .05 ? on : offc); }); W3.dots.instanceMatrix.needsUpdate = true; if (W3.dots.instanceColor) W3.dots.instanceColor.needsUpdate = true;
}
// the town's shadows for the map, one share a frame; then they fade in. True while there is more to draw
function dawn(dt) {
  if (mapK <= .2) return false; if (shadowN < 0) { bigK = Math.min(1, bigK + dt * 2.5); return false; }
  if (!shadowN) { bigK = 0; W3.sunrise.start(); } if (!W3.sunrise.next()) { shadowN = -1; return false; }
  R.shadowMap.needsUpdate = true; if (shadowN++) { const c = R.clear; R.clear = () => { R.clear = c; }; } return true; // three wipes the shadow map before each drawing: only the first share wants that
}
// nothing behind the panel can be seen, so nothing there is worked out: a plate right in front of the lens covers it before the town is drawn
let plate = null, plateT = 0; function cover() {
  if (!plate) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 0, 1, 1, 0, 0, 1, 0], 3)); plate = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { b: { value: new THREE.Vector4() } }, vertexShader: 'uniform vec4 b;void main(){gl_Position=vec4(mix(b.xy,b.zw,position.xy),-1.,1.);}', fragmentShader: 'void main(){gl_FragColor=vec4(.05,.07,.2,1.);}', side: THREE.DoubleSide })); plate.frustumCulled = false; plate.renderOrder = -99; W3.scene.add(plate); }
  const n = performance.now(), e = els.stops; plate.visible = false; if (sliding || mapK > 0 || mapOn || play.gazing || play.up > 0 || intro > 0 || root.classList.contains('moving') || html.classList.contains('boot')) { plateT = n; return; } if (n - plateT < 600) return; // it takes a moment to arrive
  const x = e.offsetLeft + 9, y = e.offsetTop + 9, w = e.offsetWidth - 18, h = e.offsetHeight - 18; if (w < 40 || h < 40) return; plate.material.uniforms.b.value.set(x / vw * 2 - 1, 1 - (y + h) / vh * 2, (x + w) / vw * 2 - 1, 1 - y / vh * 2); plate.visible = true;
}
const draw = () => { if (window.__nodraw) return; if (fx) fx.render(W3.scene, cam, lerp(nightN, .55, mapK), look.rad); else R.render(W3.scene, cam); };
let PV;
function proj(x, y, z) { PV ||= new THREE.Vector3(); PV.set(x, y, z).project(cam); return [(PV.x + 1) / 2 * vw, (1 - PV.y) / 2 * vh, PV.z]; }
const COL = ['#7dffe6', '#ffd21f', '#ffffff'], HID = 'car (me), 0.61, in a tunnel';
function overlay() {
  const c = els.cv.getContext('2d'), k = els.cv.width / vw; c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, vw, vh); c.lineJoin = 'round';
  const P = W3.path, i0 = Math.round(S.s / W3.STEP); // lane it believes in
  for (const o of [-1.25, 1.25]) { c.beginPath(); for (let i = Math.max(0, i0 - 6); i < Math.min(W3.N, i0 + 74); i += 4) { const p = P[i], q = proj(p.x - p.tz * o, .1, p.z + p.tx * o); c.lineTo(q[0], q[1]); } c.strokeStyle = '#ff5fa8'; c.lineWidth = 3.5; c.stroke(); }
  const boxes = [], r = els.stops.getBoundingClientRect(), panel = !root.classList.contains('moving'), top = 66, bot = els.drive.getBoundingClientRect().top;
  const push = (label, b, kind) => {
    if (b.max.x < look.x - 60 || b.min.x > look.x + 60) return; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let i = 0; i < 8; i++) { const p = proj(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z); x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    if (x1 < 0 || x0 > vw || y1 < 0 || y0 > vh) return; boxes.push({ label, kind, x0, y0, x1, y1 });
  };
  W3.det.forEach(d => push(d.label, d.box, d.kind));
  const inT = S.s > W3.tunnel[0] + 1 && S.s < W3.tunnel[1] - 1; const cb = { min: { x: S.x - 1.9, y: (S.y || 0), z: S.z - 1.1 }, max: { x: S.x + 1.9, y: (S.y || 0) + 3.2, z: S.z + 1.1 } }; push(S.mode === 'hop' ? 'car (me), airborne' : inT ? HID : window.NOEL?.on ? 'reindeer, 0.51' : window.TET?.on ? TET.me : 'not a trash car, 0.99', cb, 1);
  boxes.sort((a, b) => b.kind - a.kind || (b.x1 - b.x0) * (b.y1 - b.y0) - (a.x1 - a.x0) * (a.y1 - a.y0)); const used = [{ x0: 0, y0: 0, x1: vw, y1: top }]; if (panel) used.push({ x0: r.left - 4, y0: r.top - 4, x1: r.right + 4, y1: r.bottom + 4 }); { const q = els.drive.getBoundingClientRect(); used.push({ x0: q.left, y0: q.top, x1: q.right, y1: vh }, { x0: 0, y0: vh - 92, x1: vw, y1: vh }); }
  used.push(...boxes.filter(b => /car \(me|trash car/.test(b.label))); // nothing is written across the car
  const tiny = Math.min(vw, vh) < 560; c.font = `600 ${tiny ? 12 : 15}px "Be Vietnam Pro",sans-serif`; c.textBaseline = 'middle'; const lh = tiny ? 18 : 24, max = tiny ? 7 : 26; let n = 0; const tags = [];
  for (const b of boxes) {
    if (n > max) break; const w = c.measureText(b.label).width + 12; let x = 0, y = 0, ok = false;
    for (const [xx, yy] of [[b.x0 - 1, b.y0 - lh], [b.x1 - w + 1, b.y0 - lh], [b.x0 - 1, b.y1], [b.x1 - w + 1, b.y1], [b.x0 - 1, Math.max(b.y0, top)], [b.x1 - w + 1, Math.max(b.y0, top)], [b.x0 - 1, b.y1 - lh]]) { x = clamp(xx, 4, vw - w - 4); if (yy < top) continue; if (!used.some(u => x < u.x1 && x + w > u.x0 && yy < u.y1 && yy + lh > u.y0)) { y = yy; ok = true; break; } }
    if (!ok) { if (b.kind) { c.strokeStyle = COL[b.kind]; c.lineWidth = 2; c.strokeRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0); } continue; }
    n++; used.push({ x0: x, y0: y, x1: x + w, y1: y + lh }); c.strokeStyle = COL[b.kind]; c.lineWidth = b.kind ? 3 : 2; if (b.kind === 2) c.setLineDash([10, 7]); c.strokeRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0); c.setLineDash([]);
    tags.push([b, x, y, w]);
  }
  for (const [b, x, y, w] of tags) { c.fillStyle = COL[b.kind]; c.fillRect(x, y, w, lh); c.fillStyle = '#241433'; c.fillText(b.label, x + 6, y + lh / 2 + 1); }
}
// everything is drawn once behind the splash screen, a handful of things per frame, so the drive doesn't stop to fetch the next street
function* warm() {
  cover();   const L = [], D = []; W3.scene.traverse(o => { L.push([o, o.frustumCulled, o.visible]); o.frustumCulled = false; o.visible = true; if (o.isMesh || o.isLine || o.isPoints || o.isSprite) { D.push(o); o.layers.disableAll(); } });
  const n = Math.ceil(D.length / 9); for (let i = 0; i < D.length; i += n) { const now = D.slice(i, i + n); for (const o of now) o.layers.enable(0); draw(); for (const o of now) o.layers.disableAll(); yield (i + n) / D.length * .9; }
  for (const o of D) o.layers.enable(0); W3.mapMode(.5); for (const [o] of L) o.visible = true; draw(); W3.mapMode(0); for (const [o, c, v] of L) { o.frustumCulled = c; o.visible = v; }
}
// what is left to do behind the curtain, one step per frame: [work, from, to, what it says]
const last3 = [[warm, .73, .87, 'Painting the signs'], [() => fx ? timing() : [][Symbol.iterator](), .87, .94, 'Checking the headlights'], [function* () { while (window.SND && !SND.warm(40)) yield .5; }, .94, .99, 'Tuning the horns']]; let doing = null;
function chores() { // true when there is nothing left
  if (!last3.length) return true; const [f, a, b, say] = last3[0]; if (!doing) { doing = f(); boot(a, say); return false; } const r = doing.next(); boot(r.done ? b : a + (b - a) * (r.value || 0)); if (r.done) { doing = null; last3.shift(); } return false;
}
let tock = 0, sm = 1 / 60, owe = 0, lifted = false;
function loop(now) {
  if (!running) return; if (window.__skip) { window.__skip = 0; return setMode(false); } raf = requestAnimationFrame(loop); if (!settled) { last = now; return; } if (document.hidden) { last = now; return; }
  if (lifted) pulse(now - tock); tock = now; if (every > 1 && lifted && ++beat % every) return;
  const gap = now - last, raw = clamp(gap / 1000, .001, intro > 0 ? .05 : .1); last = now; frame++;
  if (!lifted && html.classList.contains('boot')) { // nothing moves until the curtain is up
    if (frame < 10) { if (frame > 1) trial.push(gap); return; } if (frame === 10 && !doing && last3.length === 3) { tempo(middle(trial)); trial.length = 0; sm = target() / 1000; } // first an empty moment, to hear how fast this screen ticks
    if (!sized) resize(); if (last3.length) { if (!doing && last3.length === 3) { W3.tick(t, .001, S.x, S); camera(.001); pose(.001); } chores(); frame = 10; return; } W3.tick(t, .001, S.x, S); camera(.001); pose(.001); draw(); if (!settle(gap)) return; lifted = true; boot(1); owe = 0; html.classList.add('up'); window.SND?.begin(true); setTimeout(() => html.classList.remove('boot', 'up'), 380); return;
  }
  measure(gap); if (!sized) resize(); if (intro <= 0 && (far || !mapMoving())) { const k = mapOn ? 2.5 : S.parked ? 1 : .5; if (far) build(k); /* never all at once, even if someone opens the map before it is finished */ else if (play.chore(Math.min(1.8, period * .2) * k)) window.SND?.warm(Math.min(1.5, period * .16) * k); }
  // browsers report frame times with jitter; moving by the smoothed time keeps motion even, and what is owed is paid back slowly
  if (jobs.length) jobs.shift()();
  sm += (raw - sm) * .12; owe += raw - sm; const dt = clamp(sm + owe * .08, .001, .1); owe -= dt - sm; if (Math.abs(owe) > .2) owe = 0;
  let left = dt; t += dt; W3.tick(t, dt, S.x, S); if (!mapOn) while (left > 1e-4) { const d = Math.min(left, 1 / 60); step(d); left -= d; }
  W3.train.car = S.x; camera(dt); pose(dt); play.tick(dt, t); railTruck(); movePins(); cover(); dawn(dt); draw(); if (vision) overlay();
  window.SND?.frame({ t, dt, W3, S, map: mapK, night: nightN, sky: look.sky, tunnel: tunK });
  if (bubbleT > 0) { bubbleT -= dt; const p = proj(S.x, 3.5 + (S.y || 0), S.z), e = els.bubble; e.style.transform = `translate(${clamp(p[0] + 8, 8, vw - 238).toFixed(1)}px,${clamp(p[1] - 44, 64, vh - 60).toFixed(1)}px)`; if (bubbleT <= 0) e.classList.remove('on'); }
}
setTimeout(() => { if (hasGL && !reduce && !window.__skip) return setMode(true); html.classList.remove('boot'); if (hasGL) face(els.mode, 'drive', 'Let the truck drive'); window.__ready = true; }, 30);
}
