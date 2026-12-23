// Everything you hear is made here, in the browser. Nothing is downloaded. It starts with the first touch, softly, and stays off for anyone who has switched it off.
// Four small pieces of music to choose from, all slow, plus the street itself: the truck, whoever drives past, rain, a train, crickets.
window.SND = (() => {
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
  const clampv = (v, a, b) => Math.max(a, Math.min(b, v)), hz = m => 440 * 2 ** ((m - 69) / 12); let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const TRACKS = [['piano', 'Slow piano', 'Soft and unhurried', 'note'], ['tranh', 'Đàn tranh', 'A Vietnamese zither, taking its time', 'note'], ['lofi', 'Lo-fi', 'Electric piano and a quiet beat', 'note'], ['night', 'Night air', 'Long chords, no beat', 'note'], ['street', 'Just the street', 'Scooters, rain and one train', 'bike']];
  const store = { get(k, d) { try { return localStorage.getItem('snd.' + k) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('snd.' + k, v); } catch { } } };
  let track = store.get('track', 'piano'); if (!TRACKS.some(t => t[0] === track)) track = 'piano'; const vol = { music: clampv(+store.get('music', .8) || 0, 0, 1), street: clampv(+store.get('street', .6) || 0, 0, 1) };
  let A, out, band, tone, street, room, wet, noise, on = false, next = 0, step = 0, asleep = false, timer = 0, place = { dark: 0, sky: 0, map: 0, tunnel: 0 }; const L = {};

  const G = (v, to) => { const g = A.createGain(); g.gain.value = v; g.connect(to); return g; }, F = (type, f, q, to) => { const b = A.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  const set = (p, v, k = .12) => p.setTargetAtTime(v, A.currentTime, k), pan = (x, to) => { if (!A.createStereoPanner) return to; const p = A.createStereoPanner(); p.pan.value = clampv(x, -1, 1); p.connect(to); return p; };
  const osc = (type, f, to, t0, t1) => { const o = A.createOscillator(); o.type = type; o.frequency.value = f; o.connect(to); o.start(t0); if (t1) o.stop(t1); return o; };
  const hiss = (to, t0, t1, rate = 1) => { const s = A.createBufferSource(); s.buffer = noise; s.loop = true; s.playbackRate.value = rate; s.connect(to); s.start(t0, rnd() * 1.5); if (t1) s.stop(t1); return s; };
  const env = (to, t, peak, at, dec) => { const g = A.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(peak, t + at); g.gain.exponentialRampToValueAtTime(.0001, t + at + dec); g.connect(to); return g; };

  function build(ctx) {
    A = ctx; cache.clear(); const lim = A.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 5; lim.attack.value = .008; lim.release.value = .3; lim.connect(A.destination); out = G(0, lim);
    noise = A.createBuffer(1, A.sampleRate * 2, A.sampleRate); { const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1; }
    // one room for everything: two seconds of soft echo, darker as it fades
    { const n = Math.floor(A.sampleRate * 2.3), b = A.createBuffer(2, n, A.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { const u = i / n, k = .5 * (1 - u) ** 1.5 + .04; y += (rnd() * 2 - 1 - y) * k; d[i] = y * Math.exp(-u * 5.2) * Math.min(1, i / 300); } } const cv = A.createConvolver(); cv.buffer = b; cv.connect(out); room = G(1, cv); }
    band = G(vol.music, out); tone = F('lowpass', 9000, .3, band); { const s = G(.42, room); tone.connect(s); L.send = s.gain; }
    street = G(vol.street, out); wet = G(.05, room); street.connect(wet);
    const t = A.currentTime + .01;
    { const lp = F('lowpass', 320, .5, street), g = G(0, lp), o1 = osc('triangle', 60, g, t), o2 = osc('sine', 121, G(.5, g), t); L.motor = { g: g.gain, f1: o1.frequency, f2: o2.frequency, lp: lp.frequency }; } // the truck, a small electric motor
    { const g = G(0, F('bandpass', 620, .5, street)); hiss(g, t, 0, .7); L.tyres = g.gain; }
    { const p = pan(0, street), lp = F('lowpass', 420, .6, p), g = G(0, lp), o = osc('triangle', 82, g, t); osc('triangle', 41.300, G(.8, g), t); hiss(G(.5, g), t, 0, .5); L.pass = { g: g.gain, f: o.frequency, pan: p.pan, lp: lp.frequency }; } // whoever is driving past
    { const g = G(0, F('lowpass', 360, .4, street)); hiss(g, t, 0, .5); L.city = g.gain; }
    { const g = G(0, street), v = G(1, g); for (const [f, q, a] of [[480, 1.6, .8], [900, 2, .4]]) hiss(G(a, F('bandpass', f, q, v)), t, 0, .7 + rnd() * .4); osc('sine', .31, G(.22, v.gain), t); L.crowd = g.gain; }
    { const g = G(0, street); hiss(G(.7, F('bandpass', 420, .5, g)), t, 0, .7); L.jet = { g: g.gain }; }
    { const lp = F('lowpass', 190, .7, street), g = G(0, lp); hiss(g, t, 0, .6); L.train = g.gain; }
    { const k = G(0, street), g = G(.5, k), m = G(0, g); osc('sine', 4100, m, t); osc('sine', 4270, m, t); osc('sine', 13, G(.4, m.gain), t); osc('sine', .43, G(.5, g.gain), t); L.crickets = k.gain; }
    { const g = G(0, F('bandpass', 340, .6, street)); hiss(g, t, 0, .35); L.wind = g.gain; }
    { const g = G(0, street); hiss(G(.32, F('highpass', 1600, .3, F('lowpass', 6000, .3, g))), t); hiss(G(.5, F('bandpass', 520, .5, g)), t, 0, .7); L.rain = g.gain; }
    { const g = G(0, F('lowpass', 140, .7, street)); osc('triangle', 41.2, g, t); osc('triangle', 61.9, G(.5, g), t); L.hum = g.gain; } // a low hum at night
    { const g = G(0, F('highpass', 1800, .3, F('lowpass', 5200, .3, band))); hiss(g, t, 0, .8); L.dust = g.gain; } // the record under the lo-fi
  }

  /* ---------- instruments, each note worked out once and kept ---------- */
  const cache = new Map(), RATE = 24000;
  function note(kind, m) { const key = kind + m, b = cache.get(key); if (b) return b; const g = score(kind, m); let r; while (!(r = g.next()).done); return r.value; }
  function* score(kind, m) { // in small steps, so a note can be worked out between two frames
    const key = kind + m; const f = hz(m), secs = kind === 'tranh' ? 3.4 : kind === 'piano' ? 3.8 : 2.8, n = Math.floor(RATE * secs), d = new Float32Array(n);
    if (kind === 'piano') { // felt between hammer and string: few overtones, slightly sharp ones, two strings a hair apart
      for (let p = 1; p < 12; p++) { const fp = f * p * Math.sqrt(1 + .00035 * p * p); if (fp > 7000) break; const a = Math.exp(-(p - 1) * (.62 + (m - 48) * .012)) / (1 + .15 * p), tau = 1.5 * 2 ** ((60 - m) / 22) / (1 + .42 * (p - 1)); for (const det of [-.00025, .0003]) { const w = 2 * Math.PI * fp * (1 + det) / RATE, k = 2 * Math.cos(w), dec = Math.exp(-1 / (tau * RATE)); let y1 = -Math.sin(w + p), y2 = -Math.sin(2 * w + p), e = a * .5; for (let i = 0; i < n; i++) { const y = k * y1 - y2; y2 = y1; y1 = y; d[i] += y * e; e *= dec; } yield; } }
      let y = 0; for (let i = 0; i < 1400; i++) { y += (rnd() * 2 - 1 - y) * .09; d[i] += y * .5 * Math.exp(-i / 260); }
    } else if (kind === 'tranh') { // a plucked steel string: a short burst going round and round a loop that slowly eats the brightness
      const N = RATE / f, SM = .2, len = Math.floor(N - SM), fr = N - SM - len, line = new Float32Array(len + 2); let lp = 0; for (let i = 0; i < len + 1; i++) { lp += (rnd() * 2 - 1 - lp) * .55; line[i] = lp; } const pick = Math.floor(len * .18); const src = line.slice(); for (let i = 0; i < len; i++) line[i] = src[i] - .8 * src[(i + pick) % len];
      let q = 0, prev = 0; const loss = Math.pow(.001, 1 / (f * (5.5 * 2 ** ((62 - m) / 26)))); for (let i = 0; i < n; i++) { if (i % 9000 === 8999) yield; const a = line[q], b2 = line[q === len ? 0 : q + 1], x = b2 + (a - b2) * fr, y = (x * (1 - SM) + prev * SM) * loss; prev = x; d[i] = x; line[q] = y; q = q === len ? 0 : q + 1; }
    } else { // electric piano: one sine bending another, and a little bell at the start
      for (let i = 0; i < n; i++) { if (i % 6000 === 5999) yield; const u = i / RATE, w = 2 * Math.PI * f * u; d[i] = Math.sin(w + (1.15 * Math.exp(-u * 3.2) + .12) * Math.sin(w)) * Math.exp(-u * (1.05 + (m - 48) * .012)) + .05 * Math.sin(w * 7.01) * Math.exp(-u * 16); }
    }
    yield; let pk = 0; for (let i = 0; i < n; i++) { const v = d[i]; if (v > pk) pk = v; else if (-v > pk) pk = -v; } yield; const at = Math.floor(RATE * (kind === 'tranh' ? .0015 : .005)), rel = Math.floor(RATE * .3); for (let i = 0; i < n; i++) d[i] *= (i < at ? i / at : 1) * (i > n - rel ? (n - i) / rel : 1) / pk; yield;
    const b = A.createBuffer(1, n, RATE); b.copyToChannel(d, 0); cache.set(key, b); return b;
  }
  // everything the first bars need is worked out behind the splash screen, the rest a little at a time while the truck is parked
  let todo = null, busy = null, early = 0; const armed = store.get('on', '1') === '1';
  function warm(ms) { // true when the opening is ready
    if (!armed && !on) return true; const t0 = performance.now(), done = () => !busy && (!todo.length || early <= 0);
    if (!A) { try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; build(new AC()); A.addEventListener('statechange', woke); } catch { A = null; todo = []; return true; } }
    if (!todo) { const l = []; if (track === 'piano') PIANO.forEach(([c, ...mel]) => { const [a, b, d] = CH[c]; l.push(a, b, d, a + 12, ...mel.map(q => q[1])); }); else if (track === 'tranh') TRANH.forEach((p, i) => { l.push(ROOTS[i], ROOTS[i] + 7); if (Array.isArray(p)) l.push(...p.map(q => q[1])); }); todo = [...new Set(l)].map(m => [track, m]); todo.splice(9, 0, ...[67, 79, 74, 69, 71, 76, 55, 59, 62].map(m => ['tranh', m])); early = l.length ? 9 : 0; return done(); }
    while (performance.now() - t0 < ms) { if (!busy) { if (!todo.length) break; const [k, m] = todo.shift(); early--; if (cache.has(k + m)) continue; busy = score(k, m); } if (busy.next().done) busy = null; if (ms > 5 && done()) break; } return done();
  }
  // a browser lets sound start only after a touch or a key, and says so by leaving the context suspended
  let wants = false; function woke() { if (wants && !on && A.state === 'running' && !asleep) { wants = false; toggle(true, true); api.onstart?.(); } }
  function begin(hope) { if (!armed || on || !A || asleep) return; wants = true; if (A.state === 'running') woke(); else if (!hope) A.resume().then(woke, () => { }); }
  function play(kind, t, m, v, to = tone, o = {}) { const s = A.createBufferSource(); s.buffer = note(kind, m); const lp = F('lowpass', o.lp || clampv(hz(m) * (3 + v * 22), 900, 7000), .3, to), g = G(v, lp); s.connect(g); if (o.from) { s.playbackRate.setValueAtTime(2 ** (o.from / 12), t); s.playbackRate.setTargetAtTime(1, t + .05, .05); } if (o.vib) { const d = A.createGain(); d.gain.setValueAtTime(0, t + .4); d.gain.linearRampToValueAtTime(.007, t + 1); d.connect(s.playbackRate); osc('sine', 5.2, d, t + .4, t + 3.2); } s.start(t); if (o.stop) { g.gain.setValueAtTime(v, t + o.stop); g.gain.setTargetAtTime(0, t + o.stop, .12); s.stop(t + o.stop + .8); } return s; }
  const mallet = (t, m, v, to = street, d = .5) => { const f = hz(m); osc('sine', f, env(to, t, v, .003, d), t, t + d + .1); osc('sine', f * 3.93, env(to, t, v * .16, .002, d * .18), t, t + d * .3 + .05); };
  function pad(t, ms, secs, v) { const g = A.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + secs * .42); g.gain.setValueAtTime(v, t + secs * .66); g.gain.linearRampToValueAtTime(0, t + secs * 1.35); const lp = F('lowpass', 620, .4, tone); lp.frequency.setValueAtTime(420, t); lp.frequency.linearRampToValueAtTime(980, t + secs * .6); lp.frequency.linearRampToValueAtTime(420, t + secs * 1.35); g.connect(lp); for (const m of ms) for (const c of [-.055, .06]) osc('triangle', hz(m + c), G(1 / ms.length, g), t, t + secs * 1.38); }
  // đàn bầu, one string and a bending rod: a pure note that slides into the next
  function bau(t, ns, spb, v) { const end = ns[ns.length - 1][0] + ns[ns.length - 1][2], g = A.createGain(), o = A.createOscillator(), o2 = A.createOscillator(), vb = osc('sine', 5, G(3.2, o.frequency), t, t + end * spb + 1); vb.connect(G(6, o2.frequency)); g.gain.setValueAtTime(0, t); g.connect(F('lowpass', 1700, .3, tone)); o.connect(g); o2.connect(G(.13, g)); for (const [b, m, l] of ns) { const q = t + b * spb; o.frequency.setTargetAtTime(hz(m), q, .055); o2.frequency.setTargetAtTime(hz(m) * 2, q, .055); g.gain.setTargetAtTime(v, q, .07); g.gain.setTargetAtTime(v * .45, q + l * spb * .4, l * spb * .4); } o.frequency.setValueAtTime(hz(ns[0][1] - 2), t); g.gain.setTargetAtTime(0, t + end * spb - .15, .22); o.start(t); o2.start(t); o.stop(t + end * spb + 1.4); o2.stop(t + end * spb + 1.4); }

  /* ---------- the pieces, written down, not dice. [beat, note, loudness] in each bar ---------- */
  const P1 = [[43, 50, 59], [40, 47, 55], [48, 55, 64], [50, 57, 66]], CH = { G: P1[0], Em: P1[1], C: P1[2], D: P1[3], Bm: [47, 54, 62] };
  const PIANO = [['G', [0, 71, 1], [1.5, 74, .8], [2, 76, .9]], ['Em', [0, 74, .9], [3, 71, .6]], ['C', [0, 69, .9], [1.5, 71, .7], [2, 67, .8]], ['D', [0, 69, .8]], ['G', [0, 71, 1], [1.5, 74, .8], [2, 79, 1]], ['Bm', [0, 74, .9], [2, 71, .7]], ['C', [0, 71, .8], [1, 69, .7], [2, 67, .8]], ['G', [0, 67, .7]],
    ['Em', [0, 76, .9], [1, 74, .7], [2, 76, .8], [3, 79, .9]], ['C', [0, 81, 1], [2, 79, .8]], ['G', [0, 76, .8], [1.5, 74, .7], [2, 71, .8]], ['D', [0, 74, .8]], ['G', [0, 71, .9], [1.5, 74, .7], [2, 76, .8]], ['Em', [0, 74, .8], [2, 71, .6]], ['C', [0, 69, .8], [2, 71, .5], [3, 69, .5]], ['G', [0, 67, .8]], ['Em'], ['C'], ['G'], ['D', [3, 74, .4]]];
  const TRANH = [[[0, 62, 1], [1, 67, .8], [1.5, 69, .7], [2, 71, 1]], [[0, 69, .9]], [[0, 74, 1], [1, 71, .8], [1.5, 69, .6], [2, 67, .8], [3, 64, .7]], [[0, 62, .9]], 'bau0', [], [[0, 67, .9], [.5, 69, .6], [1, 71, .8], [2, 74, 1], [3, 76, .7]], [[0, 74, .9], [2.5, 71, .5]], [[0, 76, .9], [1, 74, .7], [1.5, 71, .7], [2, 69, .8]], [[0, 67, 1]], 'bau1', []], ROOTS = [43, 50, 40, 50, 43, 48, 43, 50, 48, 43, 40, 50];
  const BAU = [[[0, 74, 1.5], [1.5, 76, .5], [2, 79, 2], [4, 76, 1], [5, 74, 2.5]], [[0, 71, 1], [1, 74, 1.5], [2.5, 71, .5], [3, 69, 1], [4, 67, 3]]];
  const LOFI = [[36, [52, 55, 59, 62]], [33, [52, 55, 59, 60]], [41, [52, 57, 60, 64]], [43, [50, 53, 57, 59]]], LEAD = [[[0, 76, .8], [1.5, 74, .6], [2, 72, .7]], [[1, 71, .6], [2, 67, .7]], [[0, 69, .7], [2, 72, .6], [3, 74, .5]], [[0, 71, .7]], [], [[2, 67, .5], [3, 69, .5]], [[0, 72, .8], [1, 76, .6]], [[0, 74, .7]]];
  const NIGHT = [[50, 57, 62, 64, 69], [43, 55, 59, 62, 66], [47, 54, 57, 62, 66], [45, 52, 57, 59, 64]], BELLS = [74, 78, 81, 83, 86, 88];
  const human = v => v * (.88 + rnd() * .2), late = () => rnd() * .016;
  const PIECE = {
    piano: { spb: 60 / 58, bar(n, t, q) { const [c, ...mel] = PIANO[n % PIANO.length], [a, b, d] = CH[c], quiet = n % 20 > 15 ? .8 : 1; [[0, a, .22], [.5, b, .12], [1, d, .14], [1.5, b, .1], [2, a + 12, .13], [2.5, b, .1], [3, d, .12], [3.500, b, .08]].forEach(([k, m, v]) => (k * 2) % 2 && rnd() < .2 || play('piano', t + k * q + late(), m, human(v) * quiet)); for (const [k, m, v] of mel) play('piano', t + k * q + late(), m, human(v * .3)); if (place.sky > .5 && n % 2) play('piano', t + 3 * q, 86, .06); } },
    tranh: { spb: 60 / 54, bar(n, t, q) { const p = TRANH[n % 12]; play('tranh', t, ROOTS[n % 12], .3, tone, { lp: 900 }); if (n % 2 === 0) play('tranh', t + 2 * q, ROOTS[n % 12] + 7, .16, tone, { lp: 1000 }); if (typeof p === 'string') return bau(t + .02, BAU[+p[3]], q, .085); if (n % 6 === 0) [55, 57, 59, 62, 64, 67, 69].forEach((m, i) => play('tranh', t - .38 + i * .055 + .4, m, .05 + i * .008)); const off = n % 6 === 0 ? .42 : 0; p.forEach(([k, m, v], i) => { const long = !p[i + 1] || p[i + 1][0] - k >= 1.5; play('tranh', t + off * (k === 0) + k * q + late() * 2, m, human(v * .58), tone, { from: rnd() < .4 ? -2 : 0, vib: long }); if (long && rnd() < .4) play('tranh', t + (k + .75) * q, m + (rnd() < .5 ? -12 : 0), .07); }); } },
    lofi: { spb: 60 / 70, bar(n, t, q) { const [r, ms] = LOFI[n % 4], sw = .56; ms.forEach((m, i) => { play('rhodes', t + i * .012, m, human(.13), tone, { lp: 1700, stop: q * 3.6 }); if (n % 2) play('rhodes', t + (2 + sw) * q + i * .01, m, human(.055), tone, { lp: 1300, stop: q }); }); osc('sine', hz(r), env(tone, t, .26, .02, q * 1.7), t, t + q * 2); osc('sine', hz(r + (n % 4 === 3 ? 0 : 7)), env(tone, t + 2 * q, .16, .02, q * 1.5), t + 2 * q, t + 4 * q);
      if (n > 1) for (let k = 0; k < 4; k++) { const s = t + k * q; if (k % 2 === 0) { const g = env(tone, s, .3, .003, .17), o = osc('sine', 92, g, s, s + .25); o.frequency.exponentialRampToValueAtTime(46, s + .08); } else hiss(env(F('bandpass', 1500, .6, tone), s + .012, .075, .004, .13), s, s + .2); for (const h of [0, sw]) hiss(env(F('highpass', 5200, .4, tone), s + h * q, h ? .012 : .02, .002, .04), s + h * q, s + h * q + .08); } if (n > 3) for (const [k, m, v] of LEAD[n % 8]) play('rhodes', t + (Math.floor(k) + (k % 1 ? sw : 0)) * q, m, human(v * .17), tone, { lp: 2400 }); } },
    night: { spb: 60 / 48, bar(n, t, q) { if (n % 2 === 0) pad(t, NIGHT[(n / 2) % 4], q * 8, .34); const k = [0, 2, 1, 3][n % 4], a = BELLS[(n * 5 + (n >> 2)) % 6]; if (n % 4 !== 3) { play('rhodes', t + k * q, a, .07, tone, { lp: 2200 }); if (n % 2) play('rhodes', t + (k + 1) * q, a - 5, .04, tone, { lp: 1800 }); } } },
    street: { spb: 1, bar() { } },
  };
  function keep() { if (!on || !A) return; const now = A.currentTime, p = PIECE[track]; if (next < now - .3) next = now + .1; while (next < now + .55) { p.bar(step++, next, p.spb); next += p.spb * 4; } }
  function choose(id) { if (!PIECE[id]) return; track = id; store.set('track', id); if (!A || !on) return; const old = tone, ob = band; const t = A.currentTime; ob.gain.cancelScheduledValues(t); ob.gain.setTargetAtTime(0, t, .16); setTimeout(() => { old.disconnect(); ob.disconnect(); }, 1600); band = G(0, out); band.gain.setTargetAtTime(vol.music, t + .1, .3); tone = F('lowpass', 9000, .3, band); const s = G(.42, room); tone.connect(s); L.send = s.gain; { const g = G(0, F('highpass', 1800, .3, F('lowpass', 5200, .3, band))); hiss(g, t, 0, .8); L.dust = g.gain; } step = 0; next = t + .35; keep(); }

  /* ---------- one-off noises. All in the same key as the music ---------- */
  const puff = (t, f, q, v, a, d, type = 'bandpass', to = street) => { const b = F(type, f, q, to); hiss(env(b, t, v, a, d), t, t + a + d + .05); return b.frequency; }, thump = (t, f, v, d) => { const o = osc('sine', f, env(street, t, v, .003, d), t, t + d + .1); o.frequency.exponentialRampToValueAtTime(f * .4, t + d * .7); };
  const horn = (t, m, v, d, x = 0) => { const lp = F('lowpass', 1500, .5, pan(x, street)); for (const k of [0, 4]) { const g = A.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .015); g.gain.setValueAtTime(v, t + d); g.gain.linearRampToValueAtTime(0, t + d + .06); g.connect(lp); osc('triangle', hz(m + k), g, t, t + d + .1); osc('sawtooth', hz(m + k), G(.16, g), t, t + d + .1); } };
  const HIT = {
    click: t => mallet(t, 79, .06, street, .09), tap: t => mallet(t, 74, .045, street, .08), grab: t => { mallet(t, 67, .08, street, .12); puff(t, 900, .6, .05, .004, .06); },
    go: t => { mallet(t, 67, .07, street, .3); mallet(t + .09, 74, .07, street, .4); }, arrive: t => { mallet(t, 74, .07, street, .5); mallet(t + .1, 79, .07, street, .8); },
    honk: t => { horn(t, 67, .1, .1); horn(t + .17, 67, .1, .2); }, moto: t => horn(t, 69 + Math.floor(rnd() * 5), .016 + rnd() * .012, .07 + rnd() * .08, rnd() * 1.6 - .8),
    lift: t => { puff(t, 400, .7, .18, .16, .6).exponentialRampToValueAtTime(1500, t + .55); [67, 71, 74].forEach((m, i) => mallet(t + i * .08, m, .05)); }, land: t => { thump(t, 120, .4, .2); puff(t, 500, .6, .14, .004, .14); },
    bonk: t => { thump(t, 170, .34, .15); puff(t, 700, .8, .1, .002, .07); }, clank: t => { mallet(t, 83, .06, street, .25); mallet(t + .01, 88, .03, street, .2); },
    snap: t => { puff(t, 2400, 1, .24, .001, .05); play('tranh', t, 79, .2, street); }, kite: t => { puff(t, 500, .7, .14, .3, 1).exponentialRampToValueAtTime(1400, t + .9); [67, 69, 71, 74, 76, 79].forEach((m, i) => play('tranh', t + .1 + i * .08, m, .09, street)); },
    lever: (t, l) => { puff(t, 1400, 1, .14, .001, .04); thump(t + .01, 110, .2, .1); if (l === 4) { puff(t + .05, 300, .6, .22, .7, .7).exponentialRampToValueAtTime(2600, t + 1); } [67, 71, 74, 79, 83].slice(0, l + 1).forEach((m, i) => mallet(t + .08 + i * .06, m, .055, street, .3)); },
    ding: t => { mallet(t, 79, .08, street, .6); mallet(t + .11, 83, .08, street, 1); }, hmm: t => { mallet(t, 64, .07, street, .3); mallet(t + .14, 62, .07, street, .4); }, star: (t, m = 1) => { const n = [79, 81, 83, 86, 88, 91][clampv(Math.round(m * 1.4), 0, 5)], g = G(1, street); g.connect(G(.5, room)); mallet(t, n, .06, g, 1.6); mallet(t + .09, n + 7, .025, g, 1.4); },
    lookup: t => { puff(t, 240, .6, .12, .7, 1.3).exponentialRampToValueAtTime(1100, t + 1.2); const g = G(1, street); g.connect(G(.6, room)); [67, 74, 79, 83, 86].forEach((m, i) => mallet(t + .1 + i * .13, m, .04, g, 1.4)); }, lookdown: t => { puff(t, 1000, .6, .1, .3, .9).exponentialRampToValueAtTime(240, t + 1); [79, 74, 67].forEach((m, i) => mallet(t + .05 + i * .12, m, .045, street, .7)); },
    zoomout: t => { puff(t, 240, .6, .2, .9, 1.7).exponentialRampToValueAtTime(1100, t + 2.1); [55, 59, 62, 67, 71, 74, 79].forEach((m, i) => play('tranh', t + .25 + i * .2, m, .07, street)); }, zoomin: t => { puff(t, 1100, .6, .17, .5, 1.3).exponentialRampToValueAtTime(240, t + 1.6); [79, 74, 71, 67, 62].forEach((m, i) => play('tranh', t + .1 + i * .18, m, .07, street)); },
    thunder: t => { const b = F('lowpass', 700, .4, street); b.frequency.setValueAtTime(900, t); b.frequency.exponentialRampToValueAtTime(80, t + 1.6); hiss(env(b, t, .5, .06, 3.4), t, t + 3.6, .55); hiss(env(F('lowpass', 110, .7, street), t + .5, .5, .4, 2.8), t + .5, t + 3.9, .4); },
    bell: t => mallet(t, 79, .035, street, .5), toot: t => { for (const m of [55, 59, 62]) { const g = env(F('lowpass', 800, .4, street), t, .055, .12, 1.1); osc('triangle', hz(m), g, t, t + 1.4); osc('sawtooth', hz(m), G(.12, g), t, t + 1.4); } },
    cheer: t => puff(t, 900, .6, .13, .5, 1.9), vroom: t => { const p = pan(rnd() * 1.2 - .6, street), o = osc('triangle', 150, env(F('lowpass', 700, .5, p), t, .05, .3, .7), t, t + 1.2); o.frequency.linearRampToValueAtTime(190, t + .35); o.frequency.exponentialRampToValueAtTime(105, t + 1.1); },
    bird: t => { const f = 2300 + rnd() * 900, p = pan(rnd() * 1.6 - .8, street); for (let i = 0; i < 2 + rnd() * 2; i++) { const o = osc('sine', f, env(p, t + i * .13, .012, .02, .09), t + i * .13, t + i * .13 + .2); o.frequency.linearRampToValueAtTime(f * (1.08 + rnd() * .16), t + i * .13 + .08); } }, beep: t => mallet(t, 81, .035, street, .16), paper: t => puff(t, 2600, .6, .022, .015, .08), frog: t => { for (let i = 0; i < 3; i++) osc('triangle', 165 + rnd() * 20, env(F('bandpass', 520, 2, street), t + i * .14, .05, .006, .07), t + i * .14, t + i * .14 + .1); },
  };
  const awake = () => A.state === 'running' || A.length; addEventListener('pointerup', () => { if (on && !asleep && A.state !== 'running') A.resume(); });
  const hit = (n, o) => { if (on && awake() && HIT[n] && A.currentTime > .02) HIT[n](A.currentTime + .005, o); }, due = {}; const every = (n, a, b, t) => { if (!(n in due)) due[n] = t + a * (.3 + rnd()); if (t < due[n]) return false; due[n] = t + a + rnd() * (b - a); return true; };

  /* ---------- listen to the street once a frame ---------- */
  let was = false, thun = 0;
  function frame({ t, W3, S, map, night, sky, tunnel = 0 }) {
    if (!on) return; const x = S.x, v = Math.abs(S.v), near = (c, r) => clampv(1 - Math.abs(x - c) / r, 0, 1), here = 1 - map, air = S.mode === 'hop';
    set(L.motor.g, (air ? .02 : .012 + v * .006 + S.th * .016) * here); set(L.motor.f1, 52 + v * 7 + S.th * 14, .1); set(L.motor.f2, 104 + v * 14 + S.th * 28, .1); set(L.motor.lp, 220 + v * 26 + S.th * 160, .12); set(L.tyres, air ? 0 : Math.min(.05, v * .004 + Math.abs(S.st) * v * .004) * here);
    { let b = null, bd = 26; for (const q of W3.traffic) { const d = Math.hypot(q.x - x, q.z - S.z); if (d < bd && q.show > .5) { bd = d; b = q; } } const k = b ? (1 - bd / 26) ** 2 * clampv(b.u / 4, .25, 1) : 0, big = b && b.m ? 1 : 0; set(L.pass.g, k * (.16 + big * .1) * here, .1); if (b) { set(L.pass.f, (big ? 58 : 88) + b.u * 5, .2); set(L.pass.pan, clampv((b.x - x) / 16, -.8, .8), .1); set(L.pass.lp, 260 + k * 420, .1); } }
    const race = near(176, 34), tower = near(466, 34), town = 1 - Math.max(near(270, 60) * .5, near(370, 70) * .8, near(516, 30) * .7); set(L.city, .05 * town * here + map * .04, .5); set(L.crowd, (race * .13 + near(0, 24) * .025 + near(219, 16) * .014) * here, .5); set(L.wind, map * .2 + near(370, 34) * .05 + sky * .05, .6); set(L.rain, (W3.ev.rain || 0) * .15 * here * (1 - tunnel * .85), .4); set(L.hum, tower ** 1.5 * .1 * here, .8); set(L.crickets, (night * .013 + near(265, 40) * .003 * (1 - night)) * (1 - tower * .7) * here, .8);
    const p = W3.ev.plane, pn = near(312, 62) * here; set(L.jet.g, p == null ? 0 : pn * clampv(p < 2 ? .05 : p < 9 ? .05 + (p - 2) * .03 : .26 - (p - 9) * .05, 0, .26), .4);
    const tz = W3.train.z + 16, tn = near(203, 58) * here; set(L.train, tn * clampv(1 - Math.abs(tz) / 95, 0, 1) * .42, .25); if (tn > .25 && W3.train.soon && every('bell', .6, .61, t)) hit('bell'); if (tn > .2 && W3.train.soon && !was) hit('toot'); was = !!W3.train.soon;
    if (here > .6) { if (race > .3) { if (every('cheer', 6, 13, t)) hit('cheer'); if (every('vroom', 2.6, 5, t)) hit('vroom'); } if (town > .6 && every('moto', 9, 22, t)) hit('moto'); if (night < .4 && every('bird', 5, 12, t)) hit('bird'); if (night > .6 && near(516, 40) > 0 && every('frog', 6, 13, t)) hit('frog'); if (near(74, 12) > 0 && every('paper', .7, 1.2, t)) hit('paper'); if (S.mode === 'reverse' && every('beep', .8, .81, t)) hit('beep'); }
    if (W3.ev.thunder && W3.ev.thunder !== thun) { thun = W3.ev.thunder; if (tower > .1 && here > .5) hit('thunder'); }
    place = { dark: tower, sky: Math.max(sky, map * .7), map, tunnel }; set(tone.frequency, 9000 * (1 - tower * .72) * (1 - tunnel * .8), .3); set(L.send, .42 + tunnel * .5, .3); set(wet.gain, .05 + tunnel * .75, .2); set(L.dust, track === 'lofi' ? .012 : 0, .5); keep();
  }
  async function toggle(v = !on, self) {
    if (v === on) return on; if (!A) build(new AC()); on = v; if (!self) { wants = false; store.set('on', v ? '1' : '0'); }
    if (on) { try { if (navigator.audioSession && !self) navigator.audioSession.type = 'playback'; } catch { } /* started by itself, it respects the silent switch and other people's music. Switched on by hand, it plays */ A.resume(); next = A.currentTime + .5; step = 0; for (const k in due) delete due[k]; set(out.gain, 1, .4); clearInterval(timer); timer = setInterval(keep, 90); if (!self) HIT.ding(A.currentTime + .04); }
    else { set(out.gain, 0, .1); clearInterval(timer); setTimeout(() => { if (!on) A.suspend(); }, 600); }
    return on;
  }
  const api = {
    TRACKS, armed, warm, begin, onstart: null, get on() { return on; }, get track() { return track; }, vol, toggle, choose, hit, frame,
    level(k, v) { vol[k] = v; store.set(k, v); if (A) set((k === 'music' ? band : street).gain, v, .05); },
    idle() { if (!on) return; for (const k of ['tyres', 'crowd', 'train', 'hum', 'crickets', 'wind', 'rain', 'city']) set(L[k], 0); set(L.motor.g, 0); set(L.jet.g, 0); set(L.pass.g, 0); }, sleep(h) { asleep = h; if (A && on) h ? A.suspend() : A.resume(); },
    // for checking levels without speakers
    async bounce(secs, scene, id = track) { const O = new OfflineAudioContext(2, 44100 * secs, 44100); build(O); on = true; track = id; next = .05; step = 0; out.gain.value = 1; for (let q = 0; q < secs; q += .1) { const w = q; O.suspend(Math.max(.003, w)).then(() => { scene.frame ? frame(scene.frame(w)) : keep(); (scene.hits || []).forEach(([at, n, o]) => { if (at >= w && at < w + .1) HIT[n](O.currentTime + .005, o); }); O.resume(); }); } const b = await O.startRendering(); on = false; A = null; return b; },
  };
  return api;
})();
