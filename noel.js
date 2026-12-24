// Christmas in the toy Hanoi. index.html decides whether it is on (1 December to 6 January, or ?noel=1 and ?noel=0) and puts `noel` on <html>.
// When it is off, nothing in here runs and the town is exactly the usual one. It never touches the town's own dice, so the houses stay where they are.
window.NOEL = (() => {
  const on = document.documentElement.classList.contains('noel'), BULBS = ['#ff3b30', '#ffd24a', '#35d07f', '#4fa8ff', '#ff7ac0'];
  // a felt hat with a white brim and a tip that has given up. y is where the brim sits
  const HAT = {}, bead = () => HAT.o ||= new THREE.OctahedronGeometry(.5); // eight faces: there are hundreds of these and each is a few pixels wide
  function hat(B, T, x, y, z, s = 1, ry = 0) {
    HAT.c ||= new THREE.ConeGeometry(.5, 1, 7, 1, true).toNonIndexed(); B.at(x, y, z, ry, s, () => B.as(0, () => { B.add(T.cyl6, '#fffaf2', 0, .04, 0, .47, .11, .47); B.add(HAT.c, '#d8262c', 0, .25, 0, .4, .4, .4); B.add(HAT.c, '#c01f26', -.07, .4, 0, .2, .26, .2, 0, 0, .95); B.add(bead(), '#fffaf2', -.2, .46, 0, .15, .15, .15); }));
  }
  // where the snow lies: one small picture that repeats every 32 metres. Looking it up costs a fraction of working it out for every pixel, and from high up it softens instead of flickering
  function frost(THREE) {
    const n = 256, d = new Uint8Array(n * n); let sd = 5; const r = () => (sd = sd * 16807 % 2147483647) / 2147483647, layer = c => { const g = Array.from({ length: c * c }, r), k = n / c, e = v => v * v * (3 - 2 * v); return (x, y) => { const X = Math.floor(x / k), Y = Math.floor(y / k), u = e(x / k - X), v = e(y / k - Y), q = (a, b) => g[b % c * c + a % c]; return (q(X, Y) * (1 - u) + q(X + 1, Y) * u) * (1 - v) + (q(X, Y + 1) * (1 - u) + q(X + 1, Y + 1) * u) * v; }; }, a = layer(16), b = layer(64);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) d[y * n + x] = 255 * (a(x, y) * .72 + b(x, y) * .28);
    const t = new THREE.DataTexture(d, n, n, THREE.RedFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
  }

  /* ---------- what stands still. Called once, after the town is up ---------- */
  function* build({ kit, B, chunk, light, at, cz, clear, solid, see, sign, SIDE, NEAR, FRONT, stops }) {
    const { T, C } = kit, b = () => B(); let nb = 0;
    // surface 14 glows, 15 glows in waves that run along the street
    const bulb = (x, y, z, s = .17, c) => { const n = nb++; light(() => b().as(n % 3 ? 14 : 15, () => b().add(bead(), c || BULBS[n % 5], x, y, z, s, s * 1.25, s))); };
    const wire = (p, q) => b().quad('#2c4a3a', [p[0], p[1] - .02, p[2]], [q[0], q[1] - .02, q[2]], [q[0], q[1] + .02, q[2]], [p[0], p[1] + .02, p[2]], 0); // one flat strip, seen from the front
    const string = (p, q, sag, gap = .75, s = .17) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]), n = Math.max(2, Math.round(L / gap)); let pr = p; for (let i = 1; i <= n; i++) { const t = i / n, v = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t - Math.sin(t * Math.PI) * sag, p[2] + (q[2] - p[2]) * t]; light(() => wire(pr, v)); if (i < n) bulb(v[0], v[1] - .1, v[2], s); pr = v; } };
    const star = (x, y, z, s, ry = -.5) => light(() => b().as(14, () => b().add(T.star, '#ffcf3a', x, y, z, s, s, 1, 0, ry)));
    const gift = (x, z, w, h, c, r) => { b().box(c, x, 0, z, w, h, w); b().box(r, x, 0, z, w * .2, h + .02, w + .03); b().box(r, x, 0, z, w + .03, h + .02, w * .2); b().add(T.nub, r, x, h + .07, z, w * .42, .16, w * .3); };
    function tree(x, z, s, label) {
      const tiers = [[1.5, .55, 1.7], [1.22, 1.5, 1.55], [.92, 2.4, 1.4], [.6, 3.2, 1.25]];
      b().at(x, 0, z, 0, s, () => {
        b().cyl(C.red, 0, 0, 0, .42, .42); b().cyl(C.trunk, 0, .3, 0, .17, .6); b().as(10, () => tiers.forEach(([r, y, h], i) => b().cone(i % 2 ? '#2b7d50' : '#226b45', 0, y, 0, r, h)));
        for (const [r, y, h] of tiers) { const n = Math.round(r * 11); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + y, k = .1 + (i % 3) * .2, q = r * (1 - k) + .05, X = Math.cos(a) * q, Y = y + h * k, Z = Math.sin(a) * q; if (i % 2) bulb(X, Y, Z, .15); else light(() => b().as(0, () => b().add(bead(), ['#d8262c', '#f3b431', '#e9e6f2'][i / 2 % 3 | 0], X, Y - .04, Z, .21, .21, .21))); } }
        star(0, 4.68, 0, .95);
        gift(-1.15, 1, .52, .42, C.red, C.sun); gift(-.35, 1.4, .42, .5, C.blue, C.white); gift(.5, 1.25, .6, .34, '#2f8f5f', C.red); gift(1.2, .7, .4, .4, C.sun, C.red);
      });
      if (label) see(label, x, 0, z, 3 * s, 5 * s, 2.8 * s, 1);
    }
    // the nearest free piece of pavement to x, o metres from the middle of the road
    const spot = (x, o, r) => { for (const d of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5.5, -5.5, 7, -7]) { const p = at(x + d), X = p.cx - p.tz * o, Z = p.cz + p.tx * o; if (!SIDE.some(s => Math.abs(s - X) < 2.4 + r) && !NEAR.some(s => o > 0 && Math.abs(s - X) < 2.4 + r) && clear(X, Z, r + .7) && solid.every(q => Math.hypot(q.x - X, q.z - Z) > q.r + r)) return [X, Z]; } return null; };

    chunk();
    // the first street: lights over the road and along the shop fronts, and the big tree
    for (const x of [-10, 1, 9]) string([x, 6.3, -7.6], [x + 3, 6.5, at(x + 3).cz + 4.3], .9);
    for (let x = -17; x < 12; x += 4.2) string([x, 3.35, -7.72], [x + 4.2, 3.35, -7.72], .4, .6);
    tree(-1.4, -5.9, .92, 'christmas tree, 0.98');
    // lights along the shop fronts everywhere else in town
    for (const [f0, f1] of FRONT) { if (f0 < -80) continue; for (let x = f0 + .4; x + 4 < f1; x += 4) { if (SIDE.some(s => x < s + 3 && x + 4 > s - 3)) continue; const p = at(x), q = at(x + 4), o = -5.35; string([p.cx - p.tz * o, 3.3, p.cz + p.tx * o], [q.cx - q.tz * o, 3.3, q.cz + q.tx * o], .42, .62); } }
    yield 1;
    // a tree for every stop that has room for one
    const TREES = { haui: 'christmas tree, first year', zinza: 'christmas tree, handmade', cinnamon: 'christmas tree, 98% paper', doodles: 'cone? christmas tree, 0.71', fpt: 'christmas tree, not moving', techainer: 'christmas tree, 0.99', faster: 'christmas tree, -O3', hackathons: 'christmas tree, 2nd place', opensource: 'christmas tree, merged', worldquant: 'tree. no comment' };
    for (const s of stops) { if (!TREES[s.id]) continue; const p = spot(s.x + 6, -5.1, .9) || spot(s.x + 6, 5.2, .8); if (p) { tree(p[0], p[1], .7, TREES[s.id]); } }
    yield 1;
    // stars hung over the road between the stops
    for (const x of [48, 108, 140, 238, 449, 479]) { if (SIDE.some(s => Math.abs(s - x) < 4) || NEAR.some(s => Math.abs(s - x) < 4)) continue; const p = at(x), P = o => [p.cx - p.tz * o, p.cz + p.tx * o], [a, c] = P(-4.5), [d, e] = P(4.5); if (!clear(a, c, 1)) continue; for (const [X, Z] of [[a, c], [d, e]]) { b().cyl('#cdbfc4', X, 0, Z, .11, 6.9); star(X, 7.2, Z, .7); } string([a, 6.7, c], [d, 6.7, e], .7, .6); star((a + d) / 2, 5.35, (c + e) / 2, 1.5); }
    yield 1;

    // the last stop: the big cathedral, which really is a short walk from this lake. The proportions are a toy's
    const G1 = '#8f8c97', G2 = '#a3a0aa', G3 = '#77747f', LIT = '#ffc766', W = 548, Z = -43.3;
    b().at(W, 0, Z, 0, 1, () => {
      const arch = (c, x, y, w, h, d = .03) => b().add(T.arch, c, x, y, d, w, h, 1), glow = (x, y, w, h, d = .06) => { b().as(0, () => arch(G3, x, y - .1, w + .3, h + .25, d - .03)); b().as(14, () => arch(LIT, x, y, w, h, d)); }, side = (x, y, z, w, h) => b().as(14, () => b().add(T.arch, LIT, x, y, z, w, h, 1, 0, -Math.PI / 2));
      b().as(6, () => {
        b().box('#b9b3ae', 0, 0, .4, 11, .3, 1.6); b().box(G2, 0, 0, -2.5, 3.9, 9.2, 4.8); b().prism(G2, 0, 9.2, -2.5, 4.3, 2.3, 4.8);
        for (const s of [-1, 1]) { const x = s * 3.35; b().box(G1, x, 0, -1.7, 3, 15, 3.4); for (const q of [-1.42, 1.42]) { b().box(G2, x + q, 0, -.05, .42, 15.4, .42); b().box(G2, x + q, 15.4, -.05, .3, 1, .3); b().cone(G2, x + q, 16.4, -.05, .24, .7); b().box(G2, x + q, 15, -3.2, .34, 1.2, .34); } for (const y of [4.6, 9.2, 12.9]) b().box(G2, x, y, -1.65, 3.25, .26, 3.65); b().box(G2, x, 15, -1.7, 3.3, .34, 3.7); }
        b().box(G2, 0, 4.6, -.02, 4, .26, .3);
      });
      glow(0, .3, 1.7, 3.3); for (const s of [-1, 1]) { const x = s * 3.35; glow(x, .3, 1.15, 2.6); glow(x, 5.4, .62, 2.9); for (const q of [-.55, .55]) glow(x + q, 10, .5, 2.2); for (const q of [-.5, .5]) glow(x + q, 13.35, .42, 1.2); }
      for (const [y, h] of [[5.4, 2.6], [10, 2.1], [13.35, 1.2]]) side(-4.89, y, -1.7, .7, h); side(-4.89, .6, -1.7, 1, 2.6);
      b().as(0, () => b().add(T.cyl, G3, 0, 7, .02, 2.7, .1, 2.7, Math.PI / 2)); b().as(14, () => { for (let i = 0; i < 8; i++) { const a = i * .7854; b().add(T.cyl, i % 2 ? '#ff8f5a' : LIT, Math.cos(a) * .82, 7 + Math.sin(a) * .82, .09, .52, .04, .52, Math.PI / 2); } b().add(T.cyl, '#7fd0ff', 0, 7, .09, .74, .04, .74, Math.PI / 2); });
      b().as(14, () => { b().box('#fff1c9', 0, 11.4, -.1, .18, 1.9, .18); b().box('#fff1c9', 0, 12.4, -.1, 1.1, .18, .18); });
      star(0, 14.6, .2, 2.3, -.35); for (const s of [-1, 1]) { string([0, 14.6, .2], [s * 1.95, 15.3, .2], .1, .5, .2); string([s * 1.9, 9.1, .3], [s * 5.1, 4.9, .4], .5, .6, .2); string([s * 4.9, 15, .3], [s * 7.4, .4, 1.8], .8, .8, .2); }
      see('St. Joseph’s Cathedral, 1886. open late', 0, 0, -1, 10.5, 16.5, 5, 1); for (const x of [-3.4, 0, 3.4]) solid.push({ x: W + x, z: Z - 2, r: 2.4 });
    });
    tree(537.4, -8.1, 1.3, 'christmas tree, big one, 0.99');
    { const pts = [501.4, 509.3, 517.2, 525.1, 533]; for (let i = 0; i < 4; i++) string([pts[i], 3.95, -9.25], [pts[i + 1], 3.95, -9.25], .45, .6); }
  }

  /* ---------- the truck's costume: antlers on the roof, a red nose, lights round the box of electronics ---------- */
  function costume(B, T) {
    const br = '#8a5a3a', br2 = '#a06c46'; for (const s of [-1, 1]) { const p = (x, y, z) => [x, y, z * s]; B.box('#1a1822', .2, 1.78, s * .7, .2, .1, .16); B.limb(br, p(.2, 1.8, .7), p(.12, 2.45, .98), .17); B.limb(br, p(.12, 2.42, .98), p(-.02, 3.1, 1.32), .15); B.limb(br2, p(.14, 2.3, .92), p(.5, 2.72, 1.12), .12); B.limb(br2, p(.06, 2.72, 1.13), p(.42, 3.12, 1.42), .11); B.limb(br2, p(.02, 2.9, 1.2), p(-.3, 3.18, 1.08), .1); }
    B.as(14, () => B.add(T.ico, '#ff2a22', 2.08, .8, 0, .46, .46, .46)); let n = 0; const L = (x, y, z) => { B.as(n % 2 ? 14 : 15, () => B.add(bead(), BULBS[n % 5], x, y, z, .1, .12, .1)); n++; };
    for (let i = 0; i <= 6; i++) for (const z of [-.64, .64]) L(-1.89 + i * .176, 1.82, z); for (let i = 1; i < 7; i++) L(-1.9, 1.82, -.64 + i * .183);
  }

  /* ---------- Santa. No chimneys here, so it is a motorbike, a sack and one tree too many ---------- */
  function santa(B, { T, C, figure, scooter }) {
    scooter(B, '#d8262c'); figure(B, { x: -.18, y: 0, z: 0, ry: Math.PI / 2, s: 1.12, sit: true, lean: .1, top: '#d8262c', legs: '#c01f26', skin: '#e8b088', hair: '#f4f1ea', shoe: '#1d1a26', hat: 'santa', beard: true, ph: 0, aL: [1.05, .12, .35], aR: [1.05, .12, .35], lL: [1.35, -1.25], lR: [1.35, -1.25] });
    B.as(0, () => { B.ico('#9a6a3f', -.86, 1.25, 0, 1.05, 1.15, .95); B.ico('#8a5c36', -.8, 1.86, 0, .42, .34, .42); B.box(C.sun, -.98, 1.72, .28, .3, .3, .3); B.box('#2f8f5f', -.74, 1.76, -.26, .34, .28, .34); B.box('#fffaf2', -.86, 1.1, 0, 1.0, .07, 1.0); }); B.as(14, () => B.add(T.nub, '#ff2a22', .78, .86, 0, .16, .16, .16));
  }

  /* ---------- falling snow, in a box of air that travels with the truck. It turns to rain over the river ---------- */
  function flakes(THREE, U) {
    const n = matchMedia('(pointer: coarse)').matches ? 240 : 480, g = new THREE.InstancedBufferGeometry(), a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setAttribute('q', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: U.uT, c: { value: new THREE.Vector3() } }, vertexShader: 'attribute vec4 q;uniform float uT;uniform vec3 c;varying vec2 v;varying float a;void main(){v=position.xy;float V=1.5+q.w*1.5,h=26.;vec3 p=vec3(q.x*96.+sin(uT*(.5+q.w*.5)+q.z*40.)*1.1+uT*.7,0.,q.y*80.+cos(uT*(.4+q.x*.4)+q.w*30.)*.8);p.xz=mod(p.xz-c.xz,vec2(96.,80.))-vec2(48.,40.)+c.xz;p.y=h-mod(q.z*h+uT*V,h);a=(.6+.4*q.w)*smoothstep(0.,1.2,p.y)*smoothstep(26.,22.,p.y)*(1.-smoothstep(302.,320.,p.x)*(1.-smoothstep(384.,398.,p.x)));vec4 e=viewMatrix*vec4(p,1.);e.xy+=position.xy*(.08+.1*q.w*q.w);gl_Position=a<.01?vec4(2.,2.,2.,1.):projectionMatrix*e;}', fragmentShader: 'varying vec2 v;varying float a;void main(){float d=dot(v,v);if(d>1.)discard;gl_FragColor=vec4(.96,.98,1.,a*(1.-d*d));}' }));
    m.frustumCulled = false; m.renderOrder = 3; return m;
  }
  return { on, hat, frost, build, costume, santa, flakes, still: matchMedia('(prefers-reduced-motion: reduce)').matches };
})();
