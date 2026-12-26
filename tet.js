// Tết in the toy Hanoi. index.html decides whether it is on (a week before Tết to the first full moon, or ?tet=1 and ?tet=0) and puts `tet` on <html>.
// When it is off, nothing in here runs and the town is exactly the usual one. It hands the town's dice back as it found them, so the houses stay where they are.
window.TET = (() => {
  const on = document.documentElement.classList.contains('tet'), year = window.TETYEAR || 2027;
  const CAN = ['Canh', 'Tân', 'Nhâm', 'Quý', 'Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ'][year % 10], CHI = ['Thân', 'Dậu', 'Tuất', 'Hợi', 'Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi'][year % 12], goat = CHI === 'Mùi';
  const RED = '#c8201f', GOLD = '#ffcf3a', PINK = ['#f07fa6', '#f7a9c3', '#ffd0dd', '#e4628e'], MAI = ['#ffd21f', '#ffe05a', '#fff0a0', '#f5b800'], BIKE = 'motorbike, somewhere under a peach tree, 0.58';
  let sd = 9; const r = () => (sd = sd * 16807 % 2147483647) / 2147483647; // its own dice

  /* ---------- plants in pots ---------- */
  function pot(B) { B.cyl('#f4f1ea', 0, 0, 0, .5, .56); B.cyl('#2b57b5', 0, .14, 0, .515, .1); B.cyl('#2b57b5', 0, .32, 0, .515, .05); B.cyl('#f4f1ea', 0, .54, 0, .57, .1); B.cyl('#6e5240', 0, .6, 0, .48, .06); }
  const lixi = (B, x, y, z) => { B.box(RED, x, y, z, .15, .24, .03); B.box(GOLD, x, y + .09, z, .07, .07, .045); };
  // a bare trunk with flowers on every twig. n twigs, k flowers on each
  function blossom(B, T, n, k, P = PINK) {
    const br = '#6a4238', knee = [.16, 1.35, .04], top = [-.04, 2.1, 0]; B.as(9, () => { B.limb(br, [0, .55, 0], knee, .26); B.limb(br, knee, top, .2); });
    for (let i = 0; i < n; i++) { const a = i * 2.4 + .5, u = i / n, s = u < .5 ? [knee[0], knee[1] + u * .4, knee[2]] : [top[0], top[1] - .3 + u * .3, 0], R = 1.25 - u * .5 + (i % 3) * .14, e = [Math.cos(a) * R, 1.95 + u * 1.35 + (i % 2) * .22, Math.sin(a) * R]; B.as(9, () => B.limb(br, s, e, .09));
      for (let j = 0; j < k; j++) { const t = .42 + .66 * j / k, q = .3; B.as(0, () => B.add(T.nub, P[(i + j) % 4], s[0] + (e[0] - s[0]) * t + (r() - .5) * q, s[1] + (e[1] - s[1]) * t + (r() - .3) * q, s[2] + (e[2] - s[2]) * t + (r() - .5) * q, .2 + r() * .13, .19 + r() * .1, .2 + r() * .13)); }
      if (i % 2) B.add(T.nub, '#7cb955', e[0], e[1] + .12, e[2], .12, .24, .1); if (i % 3 === 0) lixi(B, e[0] * .8, e[1] - .5, e[2] * .8 + .1); }
  }
  function kumquat(B, T, C, n) {
    B.limb(C.trunk, [0, .5, 0], [0, 1.2, 0], .16); const S = [[1.15, 1.5, .95], [1.75, 1.25, .95], [2.3, .92, .8], [2.72, .5, .6]]; S.forEach(([y, w, h], i) => B.ico(i % 2 ? C.leaf2 : C.leaf, 0, y, 0, w, h, w, i));
    B.as(0, () => { for (let i = 0; i < n; i++) { const [y, w, h] = S[i % 7 < 3 ? 0 : i % 7 < 5 ? 1 : i % 7 < 6 ? 2 : 3], a = i * 2.4, v = ((i * 5) % 7) / 7 - .45, c = Math.sqrt(1 - v * v) * .52; B.add(T.nub, i % 5 ? '#ff961f' : '#ffb42e', Math.cos(a) * w * c, y + v * h * .5, Math.sin(a) * w * c, .19, .19, .19); } }); B.box(RED, 0, .74, .3, .5, .12, .06); lixi(B, .5, 1.2, .55); lixi(B, -.35, 1.62, .56); lixi(B, .2, 2, .5);
  }

  /* ---------- what stands still. Called once, after the town is up ---------- */
  function* build({ kit, B, chunk, light, lamp, lightPool, man, at, clear, solid, see, sign, SIDE, NEAR, FRONT, stops }) {
    const { T, C } = kit, b = () => B(), PI = Math.PI; own = true;
    const wire = (p, q) => light(() => b().quad('#5b2a2a', [p[0], p[1] - .02, p[2]], [q[0], q[1] - .02, q[2]], [q[0], q[1] + .02, q[2]], [p[0], p[1] + .02, p[2]], 0));
    // a silk lantern: ribs you can see by day, a light inside after dark
    const lantern = (x, y, z, k = 1, c = RED) => { const s = b(); s.as(0, () => { s.add(k > .8 ? T.egg : T.nub, c, x, y, z, .66 * k, .54 * k, .66 * k); s.add(T.cyl6, GOLD, x, y + .27 * k, z, .26 * k, .07 * k, .26 * k); s.add(T.cyl6, GOLD, x, y - .27 * k, z, .26 * k, .07 * k, .26 * k); s.add(T.box, GOLD, x, y - .45 * k, z, .07 * k, .3 * k, .07 * k); }); if (b().m.elements[12] + x > 380) lamp(() => b().add(k > .8 ? T.egg : T.nub, '#ff5a34', x, y, z, .7 * k, .57 * k, .7 * k)); };
    const string = (p, q, sag, n, k) => { let pr = p; const m = n * 2; for (let i = 1; i <= m; i++) { const t = i / m, v = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t - Math.sin(t * PI) * sag, p[2] + (q[2] - p[2]) * t]; wire(pr, v); if (i % 2) lantern(v[0], v[1] - .32 * k, v[2], k, (i >> 1) % 4 === 3 ? '#f0b323' : RED); pr = v; } };
    const named = (key, draw) => Object.assign(draw, { key });
    const words = (t, x, y, z, w, h, ry) => sign(b(), '', RED, GOLD, x, y, z, w, h, ry, named(t, (c, W, H) => { c.fillStyle = RED; c.fillRect(0, 0, W, H); c.strokeStyle = GOLD; c.lineWidth = Math.max(2, H * .045); c.strokeRect(H * .09, H * .09, W - H * .18, H * .82); c.fillStyle = GOLD; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `800 ${H * .56}px "Phudu","Paytone One",sans-serif`; c.fillText(t, W / 2, H * .54, W - H * .5); }));
    // a couplet: one word under another, the way they hang either side of a door
    const couplet = (ws, x, y, z, w, h, ry, dens = 60) => sign(b(), '', RED, GOLD, x, y, z, w, h, ry, named(ws.join(' '), (c, W, H) => { c.fillStyle = RED; c.fillRect(0, 0, W, H); c.strokeStyle = GOLD; c.lineWidth = W * .05; c.strokeRect(W * .07, W * .07, W * .86, H - W * .14); c.fillStyle = GOLD; c.textAlign = 'center'; c.textBaseline = 'middle'; ws.forEach((t, i) => { c.font = `800 ${W * .4}px "Phudu","Paytone One",sans-serif`; c.fillText(t, W / 2, H * (.06 + .88 * (i + .55) / ws.length), W * .76); }); }), dens);
    const plant = (kind, x, z, s, label) => { b().at(x, 0, z, 0, s, () => { pot(b()); kind === 'quat' ? kumquat(b(), T, C, 34) : blossom(b(), T, kind === 'big' ? 17 : 11, kind === 'big' ? 8 : 6, kind === 'mai' ? MAI : PINK); }); if (label) see(label, x, 0, z, 2.6 * s, 3.9 * s, 2.6 * s, 1); };
    const petals = (x, z, R, n) => light(() => { for (let i = 0; i < n; i++) { const a = i * 2.4, q = R * Math.sqrt((i + .5) / n); b().add(T.disc, PINK[i % 3], x + Math.cos(a) * q, .085, z + Math.sin(a) * q, .2, 1, .13, 0, a); } });
    // the nearest free piece of pavement to x, o metres from the middle of the road
    const spot = (x, o, R) => { for (const d of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5.5, -5.5, 7, -7]) { const p = at(x + d), X = p.cx - p.tz * o, Z = p.cz + p.tx * o; if (!SIDE.some(s => Math.abs(s - X) < 2.4 + R) && !NEAR.some(s => o > 0 && Math.abs(s - X) < 2.4 + R) && clear(X, Z, R + .7) && solid.every(q => Math.hypot(q.x - X, q.z - Z) > q.r + R)) return [X, Z]; } return null; };

    chunk();
    // the first street: a banner and lanterns over the road, and the big peach tree
    { const p = [-10, -7.3], q = [-7, at(-7).cz + 4.1], L = Math.hypot(q[0] - p[0], q[1] - p[1]); words('CHÚC MỪNG NĂM MỚI', (p[0] + q[0]) / 2, 4.75, (p[1] + q[1]) / 2, L * .84, 1.25, Math.atan2(-(q[1] - p[1]), q[0] - p[0])); }
    for (const x of [1, 9]) string([x, 6.1, -7.6], [x + 3, 6.3, at(x + 3).cz + 4.3], .8, 6, 1); for (let x = -17; x < 12; x += 4.2) string([x, 3.45, -7.72], [x + 4.2, 3.45, -7.72], .3, 3, .62);
    plant('big', -1.4, -5.9, 1.12, 'peach tree, 0.99. petals, everywhere'); petals(-1.4, -5.2, 2.2, 26);
    // the old gate gets a pair of couplets
    { const g = at(24.5), a = Math.atan2(-g.tz, g.tx); b().at(g.cx, 0, g.cz, a, 1, () => { couplet(['VẠN', 'SỰ', 'NHƯ', 'Ý'], -1.76, .8, -4.3, .95, 4.3, -PI / 2); couplet(['AN', 'KHANG', 'THỊNH', 'VƯỢNG'], -1.76, .8, 4.3, .95, 4.3, -PI / 2); }); }
    // lanterns along the shop fronts everywhere else in town
    for (const [f0, f1] of FRONT) { if (f0 < -80) continue; for (let x = f0 + .4; x + 4 < f1; x += 4) { if (SIDE.some(s => x < s + 3 && x + 4 > s - 3)) continue; const p = at(x), q = at(x + 4), o = -5.35; string([p.cx - p.tz * o, 3.4, p.cz + p.tx * o], [q.cx - q.tz * o, 3.4, q.cz + q.tx * o], .3, 2, .62); } }
    yield 1;
    // a pot for every stop that has room for one
    const POTS = { haui: ['dao', 'peach blossom, first year'], zinza: ['quat', 'kumquats, mostly synthetic, 0.92'], cinnamon: ['quat', 'kumquat tree, 99% on a good day'], doodles: ['dao', 'cloud? peach blossom, 0.71'], fpt: ['quat', 'kumquat tree, not moving'], techainer: ['dao', 'peach blossom, 0.99'], faster: ['quat', 'kumquat tree, -O3'], hackathons: ['mai', 'hoa mai, flew in from the south'], opensource: ['dao', 'peach blossom, merged'], worldquant: ['quat', 'kumquat tree. no comment'] };
    for (const s of stops) { const k = POTS[s.id]; if (!k) continue; const p = spot(s.x + 6, -5.1, .9) || spot(s.x + 6, 5.2, .8); if (p) { plant(k[0], p[0], p[1], .95, k[1]); if (k[0] === 'dao') petals(p[0], p[1] + .3, 1.6, 12); } }
    // hung over the road between the stops: a banner, then lanterns, then a banner
    [[48, 0], [108, 'CHÚC MỪNG NĂM MỚI'], [140, 0], [238, `XUÂN ${CAN} ${CHI} ${year}`.toUpperCase()], [449, 'CHÚC MỪNG NĂM MỚI'], [479, 0]].forEach(([x, t]) => { if (SIDE.some(s => Math.abs(s - x) < 4) || NEAR.some(s => Math.abs(s - x) < 4)) return; const p = at(x), P = o => [p.cx - p.tz * o, p.cz + p.tx * o], [a, c] = P(-4.5), [d, e] = P(4.5); if (!clear(a, c, 1)) return; for (const [X, Z] of [[a, c], [d, e]]) { b().cyl('#cdbfc4', X, 0, Z, .11, 6.9); b().ico(GOLD, X, 7, Z, .3, .3, .3); } if (t) { wire([a, 6.7, c], [d, 6.7, e]); words(t, p.cx, 5.4, p.cz, 8.6, 1.25, -PI / 2 + Math.atan2(-p.tz, p.tx)); } else string([a, 6.7, c], [d, 6.7, e], .7, 5, .95); });
    yield 1;

    // the ông đồ, outside the Temple of Literature: he writes the word you need for the year
    chunk(); b().at(70.6, 0, -2.9, -.12, 1, () => {
      b().box('#c98f4e', 0, .055, 0, 4.4, .05, 2.6); for (const x of [-2.3, 2.3]) b().cyl(C.trunk, x, 0, -1.5, .07, 2.5); b().beam(C.trunk, [-2.4, 2.45, -1.5], [2.4, 2.45, -1.5], .06); ['PHÚC', 'LỘC', 'THỌ', 'TÂM', 'AN'].forEach((t, i) => couplet([t], -1.76 + i * .88, 1, -1.46, .74, 1.3, 0, 110));
      b().box('#8a5a3a', 0, .3, .55, 1.5, .08, .7); for (const x of [-.65, .65]) b().box('#6b4436', x, .06, .55, .1, .26, .6); b().box(RED, .1, .385, .55, .8, .015, .5); b().box('#1a1822', -.55, .385, .5, .2, .07, .2); for (let i = 0; i < 4; i++) b().box(i % 2 ? RED : '#e2483b', 1.5, .1 + i * .02, .5 + i * .05, .5, .02, .8);
      man({ x: 0, z: -.15, y: -.34, ry: .05, sit: true, top: '#1d2340', skirt: true, legs: '#f4f1ea', hat: 'khan', hatC: '#1d2340', beard: true, lean: .28, lL: [1.5, -2.2], lR: [1.5, -2.2], aL: [.8, .1, .5], aR: [.95, .05, .6], do: 'type', sp: .16, hold: (B, w) => B.beam('#c9a566', [w[0], w[1] - .12, w[2] + .04], [w[0] + .03, w[1] + .3, w[2] - .03], .04) });
      man({ x: -1.4, z: 1.9, ry: 2.7, top: '#e4628e', skirt: true, legs: '#fff6ea', long: true, ph: 1 }); man({ x: -.7, z: 2, ry: 3, s: .66, top: GOLD, legs: RED, shorts: true, hat: 'khan', hatC: RED, ph: 2 }); man({ x: 1.5, z: 1.9, ry: 3.4, top: '#2b57b5', skirt: true, legs: '#fff6ea', hat: 'khan', hatC: '#2b57b5', aR: [1.1, .1, .9], ph: 3 }); see('ông đồ, handwriting on hard mode, 0.97', 0, 0, -.2, 4.8, 2.6, 2.8, 1);
    }); solid.push({ x: 70.6, z: -2.9, r: 2.2 });
    yield 1;

    // a lion dance to open the office for the year
    b().at(229.5, 0, -9.6, -.5, 1, () => {
      const lion = (B, w) => { const keep = B.an, mv = (amp, sp) => { B.an = { piv: [0, 1.1, 0], amp, sp, jump: .3, ph: 0, ax: 0 }; }, Y = '#ffb81f', F = '#fff6ea', at = (g, c, x, y, z, a, h, d, rx = 0) => B.add(g, c, x, y, z, a, h, d, rx);
        mv(.04, 7); for (let i = 0; i < 5; i++) { at(T.egg, i % 2 ? RED : Y, 0, 1.36 - i * .05 + Math.sin(i * 1.3) * .06, -.35 - i * .42, 1 - i * .08, .82, .72); at(T.nub, F, 0, 1.02 - i * .04, -.35 - i * .42, 1.12 - i * .08, .16, .5); } at(T.cone, RED, 0, 1.55, -2.5, .22, .8, .22, -.7); for (const s of [-1, 1]) { B.limb(Y, [s * .16, .95, -1.6], [s * .2, .5, -1.5], .24); B.limb(Y, [s * .2, .5, -1.5], [s * .2, .06, -1.7], .2); at(T.nub, F, s * .2, .06, -1.62, .2, .12, .32); }
        mv(.16, 7); at(T.egg, RED, 0, 1.95, .35, 1.25, 1, 1.05); at(T.nub, F, 0, 1.68, .42, 1.42, .3, 1.15); at(T.box, '#5a0f12', 0, 1.6, .74, .8, .2, .3); at(T.box, Y, 0, 1.46, .72, .86, .1, .42); at(T.nub, F, 0, 1.32, .78, .5, .3, .2); at(T.nub, Y, 0, 1.86, .92, .3, .22, .2); at(T.cone, Y, 0, 2.5, .3, .2, .4, .2, .2);
        for (const s of [-1, 1]) { at(T.egg, '#ffffff', s * .3, 2.08, .74, .34, .36, .26); at(T.nub, '#17151f', s * .3, 2.07, .87, .16, .18, .08); at(T.nub, F, s * .32, 2.3, .66, .4, .12, .2); at(T.cone, Y, s * .62, 2.3, .15, .3, .46, .14); } B.an = keep; void w; };
      man({ x: 0, z: 0, ry: 0, top: '#ffb81f', legs: '#ffb81f', do: 'cheer', ph: 0, hold: lion });
      man({ x: 2.6, z: -.7, ry: -.9, top: RED, legs: '#17151f', hat: 'cap', hatC: GOLD, do: 'clap', ph: 1 }); b().at(2.15, 0, -.1, 0, 1, () => { b().cyl('#8a5a3a', 0, 0, 0, .3, .3); b().cyl(RED, 0, .3, 0, .42, .6); b().cyl(GOLD, 0, .34, 0, .435, .06); b().cyl(GOLD, 0, .8, 0, .435, .06); b().cyl('#f6e7c8', 0, .9, 0, .4, .02); });
      man({ x: -2.3, z: .4, ry: 1.3, s: .68, top: GOLD, shorts: true, legs: RED, do: 'cheer', ph: 2 }); man({ x: -2.5, z: -.8, ry: 1.2, top: '#e4628e', skirt: true, legs: '#fff6ea', long: true, do: 'clap', ph: 3 }); see('lion, two people, 0.97', 0, 0, -.6, 2.4, 3, 3.8, 1);
    }); solid.push({ x: 229.5, z: -9.6, r: 1.8 });

    // the kitchen gods ride a carp to heaven a week before Tết, and are well known for forgetting their trousers
    chunk(); const carp = (x, z, s, ry, fn) => b().at(x, -2.25, z, ry, s, () => { const O = '#ff5a24', O2 = '#ffb02e'; b().as(0, () => { b().add(T.ico, O, 0, .35, 0, 2.5, 1, .8); b().add(T.ico, O, .95, .42, 0, .95, .78, .7); b().limb(O, [-.9, .4, 0], [-1.45, .62, 0], .42); for (const k of [-1, 1]) { b().add(T.nub, O2, -1.75, .72 + k * .28, 0, .8, .26, .1, 0, 0, -k * .7); b().add(T.nub, '#ffffff', 1.2, .56, k * .27, .16, .16, .1); b().add(T.nub, '#17151f', 1.23, .56, k * .32, .08, .08, .06); b().add(T.nub, O2, .3, .2, k * .5, .5, .1, .36); } b().add(T.nub, O2, -.35, .86, 0, .8, .4, .08); }); light(() => b().disc('#dff3ee', 0, .06, 0, 3.8, 1.7)); fn?.(); });
    carp(352, 9.4, 1.35, -.25, () => { man({ x: .15, y: .3, z: 0, ry: PI / 2, sit: true, top: RED, legs: '#e8b088', shoe: '#17151f', hat: 'khan', hatC: '#17151f', beard: true, lL: [1.2, -.9], lR: [1.2, -.9], aL: [.5, .1, .9], aR: [2.4, .3, .1], ph: 1 }); }); carp(348.5, 12.6, .75, -.1); carp(355.6, 13.6, .6, -.5); see('kitchen god, commuting. no trousers, 0.93', 352, -2.2, 9.4, 4.6, 3.4, 2, 1);
    yield 1;

    // the last stop: the bánh chưng boil all night and somebody has to stay up with them
    b().at(540, 0, -7.6, 0, 1.12, () => {
      for (let i = 0; i < 5; i++) { const a = i * 1.257; b().box(C.brick, Math.cos(a) * .55, .05, Math.sin(a) * .55, .34, .3, .26, -a); } b().cyl('#7d8494', 0, .34, 0, .68, 1.05); b().cyl('#aab0be', 0, 1.36, 0, .72, .08); b().box('#4a4d5a', 0, 1.44, 0, .3, .1, .1);
      light(() => b().as(14, () => { for (let i = 0; i < 6; i++) { const a = i * 1.047; b().cone(i % 2 ? '#ff7a1c' : '#ffc12e', Math.cos(a) * .74, .06, Math.sin(a) * .74, .17, .52); } })); lightPool(0, .8, 6, 4.4, '#ff8a3a');
      b().box('#c98f4e', 1.9, .05, .2, 1.5, .05, 1.3); for (let i = 0; i < 6; i++) { const X = 1.5 + (i % 3) * .42, Y = .1 + (i / 3 | 0) * .2, Z = .2; b().box('#3f8f3f', X, Y, Z, .36, .19, .36); b().box('#e8dcae', X, Y - .003, Z, .04, .2, .375); b().box('#e8dcae', X, Y - .003, Z, .375, .2, .04); }
      man({ x: -1.6, z: -.1, ry: 1.4, y: -.14, sit: true, top: '#6f5a9e', hat: 'khan', hatC: '#6f5a9e', beard: true, aL: [.9, .1, .4], aR: [.9, .1, .4], ph: 0 }); b().box(C.red, -1.6, 0, -.1, .32, .3, .32); man({ x: -1.75, z: 1.15, ry: 2, s: .68, y: -.1, sit: true, top: GOLD, aL: [1, .1, .4], aR: [1, .1, .4], ph: 2 }); b().box(C.blue, -1.75, 0, 1.15, .26, .22, .26); see('bánh chưng, 12 hours, no early stopping', 0, 0, 0, 1.7, 1.8, 1.6, 1);
    }); solid.push({ x: 540, z: -7.6, r: 1.2 }); plant('big', 544.4, -8.2, 1.25, 'peach tree, big one, 0.99'); own = false;
    { const pts = [501.4, 509.3, 517.2, 525.1, 533]; for (let i = 0; i < 4; i++) string([pts[i], 4.7, -9.25], [pts[i + 1], 4.7, -9.25], .3, 3, .7); }
  }

  /* ---------- people put their good clothes on. Two in five, and only where the town had not dressed them for work ---------- */
  const AO = ['#d8262c', '#e4628e', '#2b57b5', '#f3b431', '#1f7a5a', '#8a3a8f']; let n = 0, own = false;
  function dress(o, pick) { if (own || o.hat || o.sit || o.shorts || o.vest || o.skirt || o.pack || o.lean || o.do === 'bend' || n++ % 5 > 1) return null; const c = AO[n % 6]; if (o.top === undefined) pick([0]); if (o.legs === undefined) pick([0]); return { top: c, skirt: true, skirtC: c, legs: '#fff6ea', ...(o.long ? null : { hat: 'khan', hatC: c }) }; }

  /* ---------- the truck's costume: the horns, ears and beard of the year's animal, and a peach branch for the living room ---------- */
  function costume(B, T) {
    if (goat) { const P = [[.42, 1.7, .4], [.46, 2.12, .47], [.34, 2.5, .57], [.08, 2.76, .7], [-.24, 2.84, .84], [-.5, 2.72, .97], [-.62, 2.5, 1.06]]; for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) { const [a, b] = [P[i], P[i + 1]].map(p => [p[0], p[1], p[2] * s]), w = .42 - i * .062, c = i % 2 ? '#54474f' : '#5f515a'; B.limb(c, a, b, w); B.add(T.egg, c, ...b, w * .8, w * .8, w * .8); } B.add(T.egg, '#fbfaf6', .22, 1.9, s * 1.02, .3, .2, .66, s * .45); B.add(T.egg, '#f3b3b8', .3, 1.9, s * 1.05, .2, .1, .46, s * .45); }
      B.as(0, () => { B.add(T.cone, '#fffaf2', 1.98, .22, 0, .42, .62, .34, Math.PI); B.add(T.nub, '#fffaf2', 1.98, .5, 0, .44, .24, .4); }); }
    sd = 5; B.at(-1.45, .72, -.82, .5, [.62, .72, .62], () => blossom(B, T, 8, 5)); B.box(RED, -1.45, 1.32, -.82, .22, .1, .22);
  }

  /* ---------- in the traffic ---------- */
  // the most Hanoi sight there is: a motorbike you can't see for the tree on the back of it
  function porter(B, { T, C, figure, scooter }) {
    scooter(B, '#2f9c9c'); figure(B, { x: -.1, y: 0, z: 0, ry: Math.PI / 2, sit: true, lean: .14, top: '#3f6fb5', legs: '#3f4a68', skin: '#dca079', hair: '#241a22', hat: 'hard', hatC: '#fff6ea', ph: 0, aL: [1.05, .12, .35], aR: [1.05, .12, .35], lL: [1.35, -1.25], lR: [1.35, -1.25] });
    sd = 3; B.at(-.92, .3, 0, 0, .95, () => { pot(B); blossom(B, T, 14, 7); });
  }
  // and what the other riders are bringing home
  function load(B, T, C, k) { if (k === 2) B.at(-.82, .95, 0, 0, .5, () => { B.cyl('#f4f1ea', 0, 0, 0, .5, .5); kumquat(B, T, C, 20); }); if (k === 0) { sd = 4; B.at(-.72, .1, 0, 1, [.5, .72, .5], () => blossom(B, T, 6, 5)); } }

  /* ---------- falling petals, in a box of air that travels with the truck. None over the wet part of the river ---------- */
  const sheet = (THREE, N) => { const g = new THREE.InstancedBufferGeometry(), a = new Float32Array(N * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setAttribute('q', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = N; return g; };
  function petals(THREE, U) {
    const m = new THREE.Mesh(sheet(THREE, matchMedia('(pointer: coarse)').matches ? 110 : 220), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: U.uT, uNight: U.uNight, c: { value: new THREE.Vector3() } }, vertexShader: `attribute vec4 q;uniform float uT;uniform vec3 c;varying vec2 v;varying float a;varying vec3 k;
void main(){v=position.xy;float V=.8+q.w*.7,h=20.,w=uT*(1.1+q.x)+q.z*40.;vec3 p=vec3(q.x*96.+sin(w)*1.3+uT*1.5,0.,q.y*80.+cos(w*.8)*.9);p.xz=mod(p.xz-c.xz,vec2(96.,80.))-vec2(48.,40.)+c.xz;p.y=h-mod(q.z*h+uT*V,h);
a=smoothstep(0.,.8,p.y)*smoothstep(20.,17.,p.y)*(1.-smoothstep(302.,320.,p.x)*(1.-smoothstep(384.,398.,p.x)));k=mix(vec3(.93,.42,.6),vec3(1.,.74,.82),q.w);
float r=w*1.7,s=.12+.07*q.w;vec2 o=position.xy*vec2(.35+.65*abs(cos(w*1.3)),.72)*s;vec4 e=viewMatrix*vec4(p,1.);e.xy+=mat2(cos(r),sin(r),-sin(r),cos(r))*o;gl_Position=a<.01?vec4(2.,2.,2.,1.):projectionMatrix*e;}`, fragmentShader: 'uniform float uNight;varying vec2 v;varying float a;varying vec3 k;void main(){float d=dot(v,v)+.5*max(0.,v.y-.55)*(1.-abs(v.x)*3.);if(d>1.)discard;gl_FragColor=vec4(k*(1.-.12*d)*(1.-.35*uNight),a);}' }));
    m.frustumCulled = false; m.renderOrder = 3; return m;
  }

  /* ---------- fireworks over Hoàn Kiếm, after dark. Eight shells that take turns, worked out entirely on the graphics card ---------- */
  function fireworks(THREE, U) {
    const S = 8, K = 104, g = sheet(THREE, S * K), a = g.attributes.q.array; for (let i = 0; i < S * K; i++) { const j = i % K, y = 1 - 2 * (j + .5) / K, t = j * 2.39996; a[i * 4] = i / K | 0; a[i * 4 + 1] = t; a[i * 4 + 2] = y; }
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(536, 16, -44), 34);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: U.uT, uNight: U.uNight, uMap: U.uMap }, vertexShader: `attribute vec4 q;uniform float uT,uNight,uMap;varying vec2 v;varying vec3 k;float h(float x){return fract(sin(x*91.7)*4375.5);}
void main(){v=position.xy;float P=6.4,u=uT/P+q.x/8.,n=floor(u)+q.x*17.,t=fract(u)*P,b=t-1.15,R=4.2+3.4*h(n+.3);vec3 o=vec3(514.+46.*fract(q.x*.382+h(n)*.3),13.5+9.5*h(n+.7),-50.+12.*h(n+.5)),p,w;float a,s;
float c=h(n+.9);vec3 A=c<.3?vec3(1.,.2,.14):c<.55?vec3(1.,.72,.2):c<.75?vec3(1.,.36,.62):c<.9?vec3(.35,.95,.55):vec3(.45,.7,1.),W=vec3(1.,.8,.42);
if(b<0.){float l=max(0.,t-q.w*.34);p=vec3(o.x+sin(l*9.+q.w*3.)*.07,o.y*(1.-pow(1.-l/1.15,2.)),o.z);a=(1.-q.w)*.5*step(.01,l)*step(fract(q.y),.3);s=.09;k=W;w=vec3(0.,1.,0.)*(1.15-l)*.5;}
else{float e=1.-exp(-b*2.6),f=q.w*.16;vec3 d=vec3(sqrt(1.-q.z*q.z)*vec2(cos(q.y),sin(q.y)),q.z).xzy;p=o+d*R*(e-f*e)*(.94+.1*h(q.y));p.y-=b*b*.62;w=d*R*exp(-b*2.6)*.42+d*.12-vec3(0.,b*.16,0.);a=smoothstep(3.1,.9,b)*(b>1.4?.55+.45*step(.4,h(floor(uT*14.)+q.y)):1.);s=.155*(1.-.4*b/3.);k=mix(W*1.5,A*1.35,smoothstep(0.,.35,b));}
a*=smoothstep(.45,.85,max(uNight,uMap));vec4 e=viewMatrix*vec4(p,1.);vec2 l=(viewMatrix*vec4(w,0.)).xy;float L=length(l);vec2 D=L>1e-4?l/L:vec2(0.,1.);s*=1.7;e.xy+=D*(position.y*(s+L*.5)-L*.5)+vec2(D.y,-D.x)*position.x*s;gl_Position=a<.01?vec4(2.,2.,2.,1.):projectionMatrix*e;k*=a;}`, fragmentShader: 'varying vec2 v;varying vec3 k;void main(){float d=dot(v,v);if(d>1.)discard;float g=1.-d;gl_FragColor=vec4(k*(g*g*.8+smoothstep(.75,1.,g))*(.35+.65*smoothstep(-1.,.8,v.y)),1.);}' }));
    m.renderOrder = 4; return m;
  }
  return { on, year, goat, BIKE, me: goat ? 'goat, 0.51' : 'truck, dressed up, 0.88', build, dress, costume, porter, load, petals, fireworks, still: matchMedia('(prefers-reduced-motion: reduce)').matches };
})();
