// The toy box: palette, geometry builder, surfaces, people, plants. world.js puts them together.
// One material does every surface. Each vertex carries a surface number, and the shader draws brick, tiles, paving, asphalt,
// grass or glass from world position, so there are no texture files to download.
window.KIT = THREE => {
  const C = {
    grass: '#6fae62', grass2: '#7fba68', grass3: '#5d9f5a', pave: '#cfc0bb', pave2: '#bcaeae', town: '#b9aca9',
    road: '#57536a', kerb: '#dfd6cf', white: '#fff6ea', ink: '#33224a', dark: '#3d2f56',
    ochre: '#f3b431', ochre2: '#e89a2b', mint: '#6cc3b0', sea: '#2f9c9c', pink: '#ef8f86', sky: '#7fb7d8',
    red: '#e23b2e', flame: '#f4502a', flame2: '#ff7a33', leaf: '#3f8f57', leaf2: '#5aa550', leaf3: '#7cb955', trunk: '#7a5148',
    roof: '#c4503a', roof2: '#a8432f', water: '#6fbfc6', water2: '#a7d9d6', steel: '#a9a3bd', blue: '#0c4a9e', sun: '#ffd21f',
    brick: '#b4623f', brick2: '#9a5036', tile: '#a8452c', moss: '#7f8f56', rust: '#8d4f42', gate: '#d8b27a', dao: '#f07fa6', dao2: '#f7a9c3', river: '#8f7763', river2: '#b39a86', mat: '#8f919e', lawn: '#43c65c',
    glass: '#6fa8bd', night: '#1a1826', soil: '#9a7a58',
  };
  // surfaces: 0 plain, 1 brick, 2 roof tiles, 3 asphalt, 4 paving, 5 grass, 6 plaster, 7 glass, 8 water, 9 wood, 10 leaves, 11 metal, 12 tarmac, 13 dark tower glass
  const SURF = new Map(); const surf = (n, ...cs) => cs.forEach(c => SURF.set(c.toLowerCase(), n));
  surf(1, C.brick, C.brick2); surf(2, C.roof, C.roof2, C.tile, '#c25a38'); surf(3, C.road); surf(4, C.pave, C.pave2, C.town, '#c79a80', '#b7a9bd', '#b9a48e', '#cdb3b4'); surf(5, C.grass, C.grass2, C.grass3, C.lawn, '#a5cf5f', '#7cba58', '#b9d468', '#8fae5c');
  surf(6, C.ochre, '#efbf4e', C.ochre2, '#f6d58c', '#a9d3bd', '#f4ead6', '#eda98f', '#a9c9d8', '#f3cf6b', '#e6cf9a', '#f3ead9', '#e8b13c', '#f1e2c4', C.pink, '#cdb9a5', '#b7a08f'); surf(7, C.glass, '#7fb6c4', '#bfe0ea'); surf(8, C.water, C.river, '#6aa58c');
  surf(9, C.trunk, '#6a4238', '#8c6152', '#6b5148', '#8a6048', '#7a3b2c'); surf(10, C.leaf, C.leaf2, C.leaf3, C.flame, C.flame2, C.dao, C.dao2, C.moss, '#7fbf57'); surf(11, C.steel, '#cfd2e0', '#dcdfea', C.rust, '#cfd2dc');
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = a => a[Math.floor(rnd() * a.length)];

  /* ---- templates ---- */
  const T = {
    box: new THREE.BoxGeometry(1, 1, 1), cyl: new THREE.CylinderGeometry(.5, .5, 1, 14), cone: new THREE.ConeGeometry(.5, 1, 12), ico: new THREE.IcosahedronGeometry(.5, 2),
    limb: new THREE.CylinderGeometry(.38, .5, 1, 7, 1, true), torso: new THREE.CylinderGeometry(.5, .4, 1, 10, 1), dome: new THREE.SphereGeometry(.5, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2), egg: new THREE.IcosahedronGeometry(.5, 1), nub: new THREE.IcosahedronGeometry(.5, 0), hair: new THREE.SphereGeometry(.5, 9, 4, 0, Math.PI * 2, 0, Math.PI / 2),
    disc: new THREE.CircleGeometry(.5, 32).rotateX(-Math.PI / 2), ring: new THREE.TorusGeometry(.5, .06, 5, 20, Math.PI), hoop: new THREE.TorusGeometry(.5, .06, 6, 22),
    prism: (() => { const s = new THREE.Shape([new THREE.Vector2(-.5, 0), new THREE.Vector2(.5, 0), new THREE.Vector2(0, 1)]); return new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(0, 0, -.5); })(),
    arch: (() => { const s = new THREE.Shape(); s.moveTo(-.5, 0); s.lineTo(-.5, .5); s.absarc(0, .5, .5, Math.PI, 0, true); s.lineTo(.5, 0); return new THREE.ShapeGeometry(s, 14); })(),
    blob: (() => { const g = new THREE.IcosahedronGeometry(.5, 2), P = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const k = 1 + .13 * Math.sin(v.x * 13 + 1) * Math.sin(v.y * 11 + 2) + .1 * Math.sin(v.z * 17 + v.x * 6); P.setXYZ(i, v.x * k, v.y * k, v.z * k); } return g; })(),
  };
  { const st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .2 : .5; st[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } T.star = new THREE.ShapeGeometry(st);
    const g = new THREE.PlaneGeometry(1, 1, 12, 12).rotateX(-Math.PI / 2), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const u = Math.abs(P.getX(i)) * 2, v = Math.abs(P.getZ(i)) * 2, r = Math.max(u, v); P.setY(i, Math.pow(1 - r, 1.25) + .34 * Math.pow(u * v, 4)); } T.eave = g; }
  const SMOOTH = new Set(['dome', 'cyl', 'cyl6', 'hair', 'limb', 'torso', 'hoop', 'ring']);
  T.blob0 = new THREE.IcosahedronGeometry(.5, 0);
  T.cyl6 = new THREE.CylinderGeometry(.5, .5, 1, 7);
  T.blob1 = (() => { const g = new THREE.IcosahedronGeometry(.5, 1), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = 1 + .16 * Math.sin(x * 13 + 1) * Math.sin(y * 11 + 2) + .1 * Math.sin(z * 17 + x * 6); P.setXYZ(i, x * k, y * k, z * k); } return g; })();
  for (const k in T) { if (T[k].index) T[k] = T[k].toNonIndexed(); if (/^(ico|egg|nub|blob[01]?)$/.test(k)) { const P = T[k].attributes.position, N = T[k].attributes.normal; if (k[0] !== 'b') for (let i = 0; i < P.count; i++) { const l = Math.hypot(P.getX(i), P.getY(i), P.getZ(i)); N.setXYZ(i, P.getX(i) / l, P.getY(i) / l, P.getZ(i) / l); } else { T[k].computeVertexNormals(); for (let i = 0; i < P.count; i++) { const l = Math.hypot(P.getX(i), P.getY(i), P.getZ(i)), a = .72, x = N.getX(i) * (1 - a) + P.getX(i) / l * a, y = N.getY(i) * (1 - a) + P.getY(i) / l * a, z = N.getZ(i) * (1 - a) + P.getZ(i) / l * a, q = Math.hypot(x, y, z); N.setXYZ(i, x / q, y / q, z / q); } } } else if (!SMOOTH.has(k)) T[k].computeVertexNormals(); }

  const col = new THREE.Color(), NOAN = [0, 0, 0, 0], tv = new THREE.Vector3();
  const RGB = new Map(), rgbOf = c => { let v = RGB.get(c); if (!v) { col.set(c); RGB.set(c, v = [col.r, col.g, col.b]); } return v; }, LOWC = new Map(), surfOf = c => { let v = LOWC.get(c); if (v === undefined) LOWC.set(c, v = SURF.get(c.toLowerCase()) ?? 0); return v; };
  // three's own way of finding the size of a mesh makes several objects per corner, which adds up over three million corners
  const ball = P => { let a = 1e9, b = 1e9, c = 1e9, d = -1e9, e = -1e9, f = -1e9; const n = P.length; for (let i = 0; i < n; i += 3) { const x = P[i], y = P[i + 1], z = P[i + 2]; if (x < a) a = x; if (x > d) d = x; if (y < b) b = y; if (y > e) e = y; if (z < c) c = z; if (z > f) f = z; } return n ? new THREE.Sphere(new THREE.Vector3((a + d) / 2, (b + e) / 2, (c + f) / 2), Math.hypot(d - a, e - b, f - c) / 2) : new THREE.Sphere(new THREE.Vector3(), 0); };
  const tight = (N, n) => { const o = new Int8Array(n * 4); for (let i = 0, a = 0, b = 0; i < n; i++, a += 4, b += 3) { o[a] = N[b] * 127; o[a + 1] = N[b + 1] * 127; o[a + 2] = N[b + 2] * 127; } return o; };
  const ROOT = new Uint8Array(1026); for (let i = 0; i < 1026; i++) ROOT[i] = Math.min(255, Math.sqrt(i / 1024) * 255 + .5); const paints = (C, K, n) => { const o = new Uint8Array(n * 4); for (let i = 0, a = 0, b = 0; i < n; i++, a += 4, b += 3) { o[a] = ROOT[Math.min(1025, C[b] * 1024 + .5) | 0]; o[a + 1] = ROOT[Math.min(1025, C[b + 1] * 1024 + .5) | 0]; o[a + 2] = ROOT[Math.min(1025, C[b + 2] * 1024 + .5) | 0]; o[a + 3] = K[i]; } return o; };
  class Buf { constructor() { this.a = new Float32Array(1024); this.length = 0; }
    room(n) { const need = this.length + n; if (need > this.a.length) { const b = new Float32Array(Math.max(need, this.a.length * 2)); b.set(this.a.subarray(0, this.length)); this.a = b; } return this.a; }
    push(...v) { const a = this.room(v.length); for (let i = 0; i < v.length; i++) a[this.length++] = v[i]; }
    done() { return this.a.slice(0, this.length); } }
  class Builder {
    constructor() { this.q = 0; this.p = new Buf(); this.n = new Buf(); this.c = new Buf(); this.k = new Buf(); this.stack = [new THREE.Matrix4()]; this.mat = null; this.an = null; this.aP = null; this.aA = null; }
    get m() { return this.stack[this.stack.length - 1]; }
    at(x, y, z, ry = 0, s = 1, fn) { const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s)); this.stack.push(this.m.clone().multiply(m)); fn(); this.stack.pop(); }
    as(mat, fn) { const k = this.mat; this.mat = mat; fn(); this.mat = k; }
    add(geo, color, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
      this.put(geo, color, this.m.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz))), sy > .4);
    }
    put(geo, color, m, shade) { // the hot path: plain arithmetic, no allocation per vertex
      const e = m.elements, P = geo.attributes.position.array, N = geo.attributes.normal.array, n = P.length, s = this.mat ?? (typeof color === 'string' ? surfOf(color) : 0), rgb = rgbOf(color), r = rgb[0], g = rgb[1], b = rgb[2], p = this.p.room(n), q = this.n.room(n), c = this.c.room(n), k = this.k.room(n / 3), at = this.p.length, kt = this.k.length;
      const a = e[0], d = e[1], f = e[2], h = e[4], i = e[5], j = e[6], l = e[8], o = e[9], u = e[10], X = e[12], Y = e[13], Z = e[14];
      // cofactors: the normal matrix up to scale
      const c0 = i * u - j * o, c1 = j * l - h * u, c2 = h * o - i * l, c3 = f * o - d * u, c4 = a * u - f * l, c5 = d * l - a * o, c6 = d * j - f * i, c7 = f * h - a * j, c8 = a * i - d * h, sg = a * c0 + d * c1 + f * c2 < 0 ? -1 : 1;
      let piv = null, A = null; if (this.aP) { const t = this.an; if (t) { tv.set(...t.piv).applyMatrix4(this.m); piv = [tv.x, tv.y, tv.z, t.amp]; const w = this.m.elements; A = [t.ph, t.sp, t.jump, Math.atan2(-w[2], w[0]) + (t.ax || 0)]; } else { piv = NOAN; A = NOAN; } }
      let R = geo.reach; if (!R) { R = .01; for (let v = 0; v < n; v++) { const w = Math.abs(P[v]); if (w > R) R = w; } geo.reach = R; }
      const lv = this.rank(2 * R * Math.sqrt(Math.max(a * a + d * d + f * f, h * h + i * i + j * j, l * l + o * o + u * u)));
      const cull = Builder.cull; let I = at, cnt = 0;
      for (let v = 0; v < n; v += 9) {
        let sum = 0; for (let w = 0; w < 9; w += 3) { const nx = N[v + w], ny = N[v + w + 1], nz = N[v + w + 2], mx = c0 * nx + c3 * ny + c6 * nz, my = c1 * nx + c4 * ny + c7 * nz, mz = c2 * nx + c5 * ny + c8 * nz, L = sg / (Math.sqrt(mx * mx + my * my + mz * mz) || 1), J = I + w; q[J] = mx * L; q[J + 1] = my * L; q[J + 2] = mz * L; sum += (-.44 * mx + .56 * my + .7 * mz) * L; }
        if (cull && sum < -1.5) continue; // the camera only ever looks from one side, so faces turned away from it (and from the sun) are never stored
        for (let w = 0; w < 9; w += 3) { const x = P[v + w], y = P[v + w + 1], z = P[v + w + 2], wy = d * x + i * y + o * z + Y, J = I + w, t = shade && wy < .25 ? .8 : 1; p[J] = a * x + h * y + l * z + X; p[J + 1] = wy; p[J + 2] = f * x + j * y + u * z + Z; c[J] = r * t; c[J + 1] = g * t; c[J + 2] = b * t; if (piv) { this.aP.push(piv[0], piv[1], piv[2], piv[3]); this.aA.push(A[0], A[1], A[2], A[3]); } }
        I += 9; cnt += 3;
      }
      k.fill(s + lv, kt, kt + cnt); this.p.length = this.n.length = this.c.length = I; this.k.length = kt + cnt;
    }
    quad(c, a, b, d, e, s) { const rgb = rgbOf(c), u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]; let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; let l = Math.hypot(...n); if (l < 1e-9) { const v = [e[0] - a[0], e[1] - a[1], e[2] - a[2]]; n = [w[1] * v[2] - w[2] * v[1], w[2] * v[0] - w[0] * v[2], w[0] * v[1] - w[1] * v[0]]; l = Math.hypot(...n) || 1; } n = n.map(x => x / l); const k = s ?? this.mat ?? surfOf(c); const P = this.p.room(18), N = this.n.room(18), Cc = this.c.room(18), K = this.k.room(6); let I = this.p.length, J = this.k.length; for (const q of [a, b, d, a, d, e]) for (let i = 0; i < 3; i++) { P[I] = q[i]; N[I] = n[i]; Cc[I++] = rgb[i]; } K.fill(k + this.rank(Math.sqrt(Math.max(u[0] * u[0] + u[1] * u[1] + u[2] * u[2], w[0] * w[0] + w[1] * w[1] + w[2] * w[2]))), J, J + 6); this.p.length = this.n.length = this.c.length = I; this.k.length = J + 6; }
    // where two surfaces lie in the same plane, something has to win or they flicker: the smaller part, then the later one. Packed above the surface number
    rank(size) { this.q = this.q + 1 & 3; return ((size > 6 ? 0 : size > 2.2 ? 4 : size > .8 ? 8 : 12) + this.q) * 16; }
    // boxes, cylinders and cones sit on y
    box(c, x, y, z, w, h, d, ry = 0) { this.add(T.box, c, x, y + h / 2, z, w, h, d, 0, ry); }
    cyl(c, x, y, z, r, h, rx = 0, rz = 0) { this.add(Builder.low || r < .13 ? T.cyl6 : T.cyl, c, x, y + (rx || rz ? 0 : h / 2), z, r * 2, h, r * 2, rx, 0, rz); }
    eave(c, x, y, z, w, h, d) { this.add(T.eave, c, x, y, z, w, h, d); this.add(T.box, C.dark, x, y + .02, z, w * .86, .12, d * .86); }
    between(geo, c, p, q, w, h = w) { const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], l = Math.hypot(dx, dy, dz) || 1e-4, up = new THREE.Vector3(0, 1, 0), Q = new THREE.Quaternion().setFromUnitVectors(up, new THREE.Vector3(dx / l, dy / l, dz / l)); this.put(geo, c, this.m.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2), Q, new THREE.Vector3(w, l, h))), false); }
    limb(c, p, q, w) { this.between(T.limb, c, p, q, w); }
    beam(c, p, q, w = .16, h = w) { const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], l = Math.hypot(dx, dy, dz) || 1e-4, o = new THREE.Object3D(); o.position.set((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); o.rotation.order = 'YZX'; o.rotation.y = Math.atan2(-dz, dx); o.rotation.z = Math.asin(Math.max(-1, Math.min(1, dy / l))); o.updateMatrix(); this.stack.push(this.m.clone().multiply(o.matrix)); this.add(T.box, c, 0, 0, 0, l, h, w); this.stack.pop(); }
    cone(c, x, y, z, r, h) { this.add(T.cone, c, x, y + h / 2, z, r * 2, h, r * 2); }
    ico(c, x, y, z, w, h, d, ry = 0) { this.add(surfOf(c) === 10 ? (w > 2 && !Builder.low ? T.blob : Builder.low && w < 1.4 ? T.blob0 : T.blob1) : w > .9 ? T.ico : w > .3 ? T.egg : T.nub, c, x, y, z, w, h, d, 0, ry); }
    prism(c, x, y, z, w, h, d, ry = 0) { this.add(T.prism, c, x, y, z, w, h, d, 0, ry); }
    disc(c, x, y, z, w, d) { this.add(T.disc, c, x, y, z, w, 1, d); }
    lathe(c, prof, x, y, z, seg = 20, sx = 1, sz = 1, a0 = 0, a1 = Math.PI * 2) { let g = new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(p[0], p[1])), seg, a0, a1); g = g.toNonIndexed(); this.add(g, c, x, y, z, sx, 1, sz); }
    ext(c, pts, d, x, y, z, rx = 0, ry = 0, rz = 0, bev = 0) { const s = Array.isArray(pts) ? new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))) : pts; let g = new THREE.ExtrudeGeometry(s, bev ? { depth: d - bev * 2, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 2, curveSegments: 12 } : { depth: d, bevelEnabled: false, curveSegments: 12 }).translate(0, 0, -(d - bev * 2) / 2); if (g.index) g = g.toNonIndexed(); g.computeVertexNormals(); this.add(g, c, x, y, z, 1, 1, 1, rx, ry, rz); }
    geo(raw) { // raw keeps plain float colours, for materials other than ours. Otherwise 20 bytes a vertex instead of 40
      const g = new THREE.BufferGeometry(), n = this.k.length || this.p.length / 3, P = this.p.done(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.boundingSphere = ball(P);
      if (raw) { g.setAttribute('normal', new THREE.BufferAttribute(this.n.done(), 3)); g.setAttribute('color', new THREE.BufferAttribute(this.c.done(), 3)); return g; }
      g.setAttribute('normal', new THREE.BufferAttribute(tight(this.n.a, n), 4, true)); g.setAttribute('cs', new THREE.BufferAttribute(paints(this.c.a, this.k.a, n), 4)); if (this.aP) { g.setAttribute('aP', new THREE.BufferAttribute(this.aP.done(), 4)); g.setAttribute('aA', new THREE.BufferAttribute(this.aA.done(), 4)); } return g;
    }
  }

  /* ---- surfaces ---- */
  const U = { uSh: { value: 1 }, uT: { value: 0 }, uSun: { value: new THREE.Vector3(.6, .7, .4) }, uSky: { value: new THREE.Color('#f4bfa3') }, uSunC: { value: new THREE.Color('#ffe0b8') }, uNight: { value: 0 }, uMap: { value: 0 }, uTun: { value: new THREE.Vector4(0, 0, 1, 0) }, uTunL: { value: 0 }, uTunP: { value: 3 }, uCut: { value: new THREE.Vector2(0, 0) }, uSnow: { value: 0 }, uFrost: { value: null } }, DRY = { value: 0 };
  const HEAD = `varying vec3 vC;varying vec3 vWp;varying vec3 vWn;varying float vS;uniform float uT,uNight,uMap,uSh,uSnow;uniform sampler2D uFrost;
#define NIGHT mix(uNight,smoothstep(400.,560.,vWp.x),uMap)
#define WET (smoothstep(316.,334.,vWp.x)*(1.-smoothstep(404.,444.,vWp.x))*(1.-uMap))
uniform vec3 uSun,uSky,uSunC;uniform vec4 uTun;uniform vec2 uCut;uniform float uTunL,uTunP;
vec3 tun(vec2 a){return vec3(dot(a,uTun.zw),0.,dot(a,vec2(-uTun.w,uTun.z)));}
float h21(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float ln(float x,float w){float d=abs(fract(x-.5)-.5),a=fwidth(x);return (1.-smoothstep(w,w+a*1.2,d))*(1.-smoothstep(.25,.7,a));}
float rings(vec2 p){vec2 i=floor(p),f=fract(p)-.5;float h=h21(i),t=fract(uT*(.8+h*.5)+h*7.),d=length(f-(vec2(h21(i+3.),h21(i+8.))-.5)*.5);return (1.-smoothstep(.0,.045+fwidth(p.x)*1.5,abs(d-t*.36)))*(1.-t)*(1.-smoothstep(.12,.4,fwidth(p.x)));}
vec3 dayAt(float x){vec3 a=vec3(1.03,.93,.86),b=vec3(1.,1.,.97),c=vec3(1.05,.86,.7),d=vec3(.5,.42,.72),e=vec3(.27,.31,.64);return x<120.?mix(a,b,clamp((x+20.)/140.,0.,1.)):x<340.?mix(b,c,smoothstep(170.,340.,x)):x<470.?mix(c,d,smoothstep(340.,470.,x)):mix(d,e,smoothstep(470.,600.,x));}
`;
  // the hill: hollow where the tunnel is, and open to the camera over a stretch of it (uCut: middle, half length)
  const CUT = `
#ifdef CUT
vec3 cp=tun(vWp.xz-uTun.xy);cp.y=vWp.y;float rimK=0.,rw=min(.24,uCut.y);bool hillS=vS>4.5&&vS<5.5||vS>9.5&&vS<10.5;
if(hillS&&cp.x>0.&&cp.x<uTunL&&abs(cp.z)<2.79&&cp.y<2.15+2.15*sqrt(max(0.,1.-cp.z*cp.z/7.84)))discard;
if(uCut.y>.01){vec3 w=vWp-cameraPosition,q=tun(w.xz);q.y=w.y;vec3 lo=vec3(uCut.x-uCut.y,0.,-2.7),hi=vec3(uCut.x+uCut.y,3.7,2.78),a=(lo-cp)/q,b=(hi-cp)/q,m=min(a,b),n=max(a,b);float f=min(min(n.x,n.y),n.z);vec3 u=max(-a,-b);float bk=min(min(u.x,u.y),u.z);vec3 l=min(-a,-b);if(hillS&&bk>max(max(max(l.x,l.y),l.z),0.)&&cp.x>0.&&cp.x<uTunL&&cp.z>-4.2&&cp.y<5.4)discard;bool inn=!hillS&&abs(cp.z)<2.9&&cp.y<4.4&&cp.x>0.&&cp.x<uTunL;if(!inn){if(f>max(max(max(m.x,m.y),m.z),0.))discard;a=(lo-rw-cp)/q;b=(hi+rw-cp)/q;m=min(a,b);n=max(a,b);f=min(min(n.x,n.y),n.z);if(f>max(max(max(m.x,m.y),m.z),0.))rimK=1.;}}
#endif
`;
  const BODY = `
diffuseColor.rgb*=vC;float sp=0.;{int s=int(vS+.5);vec3 n=normalize(vWn);vec2 q=abs(n.y)>.7?vWp.xz:(abs(n.x)>abs(n.z)?vec2(vWp.z,vWp.y):vec2(vWp.x,vWp.y));vec3 k=vec3(1.);
if(s==1){vec2 b=q/vec2(.62,.26);b.x+=.5*mod(floor(b.y),2.);float m=max(ln(b.x,.05),ln(b.y,.09));k*=.88+.24*h21(floor(b));k=mix(k,vec3(1.35,1.3,1.25),m*.55);k*=.9+.2*vn(q*.5);}
else if(s==2){vec2 b=vec2((abs(n.x)>abs(n.z)?vWp.z:vWp.x)/.42,length(vec2(vWp.y,(abs(n.x)>abs(n.z)?vWp.x:vWp.z)))/.5);b.x+=.5*mod(floor(b.y),2.);float a=fwidth(b.x);float u=abs(fract(b.x)-.5)*2.;k*=mix(1.,.72+.42*sqrt(max(0.,1.-u*u)),1.-smoothstep(.3,.9,a));k*=1.-.35*ln(b.y,.07);k*=.86+.28*h21(floor(b));}
else if(s==3){float g=h21(floor(vWp.xz*14.)),f=1.-smoothstep(.02,.09,fwidth(vWp.x));k*=1.+(g-.5)*.16*f;k*=.9+.22*vn(vWp.xz*.35)*vn(vWp.xz*1.7+9.);float wt=WET;if(wt>.01){vec3 v=normalize(cameraPosition-vWp);float pu=smoothstep(.42,.6,vn(vWp.xz*.55)*.7+vn(vWp.xz*1.9+3.)*.3),fr=.16+.6*pow(1.-max(dot(n,v),0.),3.),dr=smoothstep(326.,334.,vWp.x)*(1.-smoothstep(383.,387.,vWp.x));k*=1.-.36*wt;diffuseColor.rgb=mix(diffuseColor.rgb*k,uSky*(.62+.5*vn(vWp.xz*vec2(.8,1.1))),wt*(.16+.62*pu)*fr*1.6);k=vec3(1.+rings(vWp.xz*1.5)*dr*(.25+.5*pu));sp=wt*(.2+.6*pu);}}
else if(s==4){vec2 b=vWp.xz/.8;float m=max(ln(b.x,.035),ln(b.y,.035));k*=.95+.1*h21(floor(b));k*=1.-.11*m;k*=.93+.14*vn(vWp.xz*.23);}
else if(s==5){float a=vn(vWp.xz*.19),b=vn(vWp.xz*1.3+4.),f=1.-smoothstep(.02,.12,fwidth(vWp.x)),d=h21(floor(vWp.xz*vec2(9.,5.)));k*=.84+.2*a+.14*b;k*=1.+(d-.5)*.18*f;k.r*=.94+.18*a;}
else if(s==6){k*=.94+.1*vn(q*vec2(.7,.35))+.05*vn(q*3.1);k*=mix(.86,1.,smoothstep(.0,1.3,vWp.y));k*=1.-.1*smoothstep(.55,.9,vn(vec2(q.x*2.6,q.y*.22)));}
else if(s==7){vec3 v=normalize(cameraPosition-vWp);float fr=pow(1.-abs(dot(n,v)),2.);vec3 r=reflect(-v,n);float g=smoothstep(-.3,.8,r.y);vec3 sk=mix(vec3(.5,.62,.68),uSky*1.12,g);diffuseColor.rgb=mix(diffuseColor.rgb*.62,sk,.35+.5*fr);k*=.95+.13*step(.5,fract((q.x+q.y*.7)*.22+.1));sp=.7;}
else if(s==8){vec2 w=vWp.xz;float a=vn(w*vec2(.5,1.6)+vec2(uT*.25,uT*.5)),b=vn(w*vec2(1.1,3.2)-vec2(uT*.4,uT*.3));float r=smoothstep(.62,.74,a*.6+b*.5);diffuseColor.rgb=mix(diffuseColor.rgb*(.86+.2*a),uSky*1.05,.24+.12*b);k+=r*.28*(1.-NIGHT*.6);sp=.25*r;if(WET>.01){float o=rings(w*.8);k+=o*WET*.22;}}
else if(s==9){k*=.84+.3*vn(vec2(q.x*7.,q.y*.9));}
else if(s==10){float a=vn(q*2.1+vWp.y),b=h21(floor(vec2(vWp.x*3.+vWp.y*2.,vWp.z*3.-vWp.y*2.5)*1.3)),f=1.-smoothstep(.08,.3,fwidth(vWp.x));k*=.82+.26*a+(b-.5)*.24*f;k*=.84+.26*smoothstep(-.8,.9,n.y);}
else if(s==11){k*=.95+.08*vn(q*2.4);sp=.35;}
else if(s==12){k*=.9+.16*vn(vWp.xz*.3)+.05*h21(floor(vWp.xz*9.));vec2 b=vWp.xz/4.;k*=1.-.14*max(ln(b.x,.012),ln(b.y,.012));}
else if(s==13){vec3 v=normalize(cameraPosition-vWp);float fr=pow(1.-abs(dot(n,v)),2.4);vec2 b=vec2(q.x/.86,q.y/1.32);float m=max(ln(b.x,.05),ln(b.y,.035));diffuseColor.rgb=mix(diffuseColor.rgb*(.75+.5*h21(floor(b))),uSky*.62,.1+.4*fr);k*=1.-.55*m;sp=.8;}
diffuseColor.rgb*=k;
if(uSnow>0.){float a=texture2D(uFrost,(vWp.xz+vWp.y*.7)*.03125).r,ny=n.y;if(uMap>0.){vec3 g=cross(dFdx(vWp),dFdy(vWp));ny=abs(g.y)/max(length(g),1e-6);}
if(ny>.3&&vS<11.5&&s!=3&&s!=8){float t=mix(s==5?.4:.6,s==10?.3:.17,smoothstep(1.5,3.,vWp.y));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.85,.94),.93*smoothstep(t,t+.13,a)*smoothstep(s==10?.56:.3,s==10?.9:.62,ny)*(1.-smoothstep(306.,326.,vWp.x)*(1.-smoothstep(409.,426.,vWp.x))));}}}`;
  const TAIL = `{vec3 n=normalize(vWn),v=normalize(cameraPosition-vWp),h=normalize(v+normalize(uSun));if(sp>0.)outgoingLight+=uSunC*sp*pow(max(dot(n,h),0.),60.)*(1.-NIGHT*.7);outgoingLight+=uSky*.07*pow(1.-max(dot(n,v),0.),3.);if(uMap>0.)outgoingLight=mix(outgoingLight,outgoingLight*dayAt(vWp.x),uMap);
vec3 r=tun(vWp.xz-uTun.xy);if(r.x>-.5&&r.x<uTunL+.5&&abs(r.z)<2.95&&vWp.y<4.5&&uMap<.5){float e=min(r.x,uTunL-r.x),k=smoothstep(-.5,4.5,e);vec3 d=vec3((fract(r.x/uTunP)-.5)*uTunP,vWp.y-2.75,r.z+2.2);float g=1./(1.+dot(d,d)*.42);vec3 t=-normalize(d+1e-3);outgoingLight=outgoingLight*mix(1.,.36,k)+diffuseColor.rgb*vec3(1.,.74,.44)*g*(.35+.65*max(dot(n,t),0.))*2.1*smoothstep(-.5,2.5,e);}
if(vS>13.5){float g=1.3;if(vS>14.5){float p=fract(vWp.x*.16+uT*.55);g=.35+2.4*smoothstep(.0,.03,p)*(1.-smoothstep(.1,.2,p));}outgoingLight=vC*g;}
#ifdef CUT
outgoingLight=mix(outgoingLight,vec3(.36,.24,.19),rimK);
#endif
}`;
  const VDEF = 'attribute vec4 cs;varying vec3 vC;varying vec3 vWp;varying vec3 vWn;varying float vS;', VWP = 'vec4 wq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;\n#endif\nvWp=(modelMatrix*wq).xyz;vS=mod(cs.a,16.);vC=cs.rgb*cs.rgb/65025.;', VWN = 'vec3 wn=objectNormal;\n#ifdef USE_INSTANCING\nwn=mat3(instanceMatrix)*wn;\n#endif\nvWn=mat3(modelMatrix)*wn;';
  // people move in the vertex shader: each limb swings round its joint, the whole body can hop
  const ADEF = 'attribute vec4 aP;attribute vec4 aA;uniform float uT;mat3 lr;\n', AROT = '{float th=aP.w*sin(uT*aA.y+aA.x);vec3 u=vec3(cos(aA.w),0.,-sin(aA.w));float c=cos(th),s=sin(th),o=1.-c;lr=mat3(o*u.x*u.x+c,o*u.x*u.y+u.z*s,o*u.z*u.x-u.y*s,o*u.x*u.y-u.z*s,o*u.y*u.y+c,o*u.y*u.z+u.x*s,o*u.z*u.x+u.y*s,o*u.y*u.z-u.x*s,o*u.z*u.z+c);}\n', APOS = 'transformed=aP.xyz+lr*(transformed-aP.xyz);transformed.y+=aA.z*abs(sin(uT*aA.y*.5+aA.x*.5));\n';
  const SHADE = THREE.ShaderChunk.lights_fragment_begin.replace(/getShadow\( directionalShadowMap\[ i \][^?]*?\)(?= : 1\.0)/, m => `mix( 1.0, ${m}, uSh )`); // shadows can be faded, for the way up to the map
  const dress = (m, folk, cut, dry) => { m.onBeforeCompile = s => { Object.assign(s.uniforms, U); if (folk || dry) s.uniforms.uSnow = DRY; /* snow doesn't settle on whatever moves */ s.vertexShader = VDEF + '\n' + (folk ? ADEF : '') + s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + (folk ? AROT + 'objectNormal=lr*objectNormal;\n' : '') + VWN).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (folk ? APOS : '') + VWP).replace('#include <project_vertex>', '#include <project_vertex>\n{float d=-mvPosition.z,e=d-floor(cs.a/16.)*.0006;gl_Position.z=(projectionMatrix[3][2]-projectionMatrix[2][2]*e)/e*d;}').replace('#include <color_vertex>', '#include <color_vertex>\n#if defined(USE_INSTANCING_COLOR)&&(defined(USE_COLOR)||defined(USE_COLOR_ALPHA))\nvColor.xyz=color.xyz*mix(vec3(1.),instanceColor.xyz,smoothstep(.45,.68,min(color.r,min(color.g,color.b))));\n#endif\n'); s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_begin>', SHADE); s.fragmentShader = (cut ? '#define CUT\n' : '') + HEAD + '\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + CUT + BODY).replace('#include <opaque_fragment>', TAIL + '\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => folk ? 'folk' : cut ? 'cut' : 'town'; return m; };
  const lit = dress(new THREE.MeshLambertMaterial({ shadowSide: THREE.DoubleSide })), bare = dress(new THREE.MeshLambertMaterial({ shadowSide: THREE.DoubleSide }), false, false, true), litCut = dress(new THREE.MeshLambertMaterial({ shadowSide: THREE.DoubleSide }), false, true), folkMat = dress(new THREE.MeshLambertMaterial({ shadowSide: THREE.DoubleSide }), true), flat = new THREE.MeshBasicMaterial({ vertexColors: true });
  const folkDepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); folkDepth.onBeforeCompile = s => { s.uniforms.uT = U.uT; s.vertexShader = ADEF + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + AROT + APOS); };

  /* ---- people. About 1.7 tall, facing +z, one joint at a time ---- */
  const SKIN = ['#e8b088', '#dca079', '#cf9068', '#f0bd98'], HAIR = ['#241a22', '#2e2028', '#3a2822', '#1c161e'], TOPS = ['#ef8f86', '#2f9c9c', '#fff6ea', '#7fb7d8', '#f3b431', '#e23b2e', '#6f5a9e', '#5aa550', '#f07fa6', '#33507e'], LEGS = ['#33324a', '#3f4f73', '#57536a', '#7a6a5c', '#2b2a38', '#8a93a8'];
  // arms: [swing forward, out to the side, elbow]. legs: [swing forward, knee]. do: idle wave cheer bend clap type
  function person(B, o = {}) {
    const { x = 0, y = 0, z = 0, ry = 0, s = 1, top = pick(TOPS), legs = pick(LEGS), skin = pick(SKIN), hair = pick(HAIR), hat = null, long = false, skirt = false, lean = 0, sit = false } = o, act = o.do || 'idle', ph = o.ph ?? rnd() * 6.28, sp = o.sp || 1;
    const F = B.aP ? B : null, an = (piv, amp, spd, jump, ax) => { if (F) B.an = { piv, amp, sp: spd * sp, jump, ph, ax }; };
    const J = act === 'cheer' ? .3 : act === 'dance' ? .1 : 0, js = act === 'cheer' ? 7 : 5;
    let aL = o.aL || [.05, .16, .25], aR = o.aR || [-.05, .16, .25], lL = o.lL || [.03, .02], lR = o.lR || [-.05, .02], swing = [0, 0], axis = 0, asp = 1.4;
    if (act === 'cheer') { aL = [2.7, .35, .25]; aR = [2.7, .35, .25]; swing = [.32, -.32]; asp = js; } else if (act === 'wave') { aR = [.1, 2.65, .1]; swing = [.03, .3]; axis = Math.PI / 2; asp = 7; } else if (act === 'clap') { aL = [1.15, -.12, .9]; aR = [1.15, -.12, .9]; swing = [.24, -.24]; asp = 9; axis = -Math.PI / 2; }
    else if (act === 'type') { aL = [.75, .06, .95]; aR = [.75, .06, .95]; swing = [.07, -.07]; asp = 11; } else if (act === 'idle') swing = [.05, -.05]; else if (act === 'dance') { aL = [1.5, .6, 1.2]; aR = [2.3, .4, .7]; swing = [.6, -.6]; asp = 5; } if (sit && !o.lL) { lL = [1.45, -1.4]; lR = [1.45, -1.4]; }
    B.at(x, y, z, ry, s, () => {
      const keep = B.mat; B.mat = 0; const hip = sit ? .52 : .84, dir = (a, out, sd) => [sd * Math.sin(out) * Math.cos(a), -Math.cos(out) * Math.cos(a), Math.sin(a)], go = (p, d, l) => [p[0] + d[0] * l, p[1] + d[1] * l, p[2] + d[2] * l];
      // legs
      for (const [sd, l] of [[-1, lL], [1, lR]]) { an([0, hip, 0], 0, js, J); const h = [sd * .095, hip, 0], k = go(h, dir(l[0], .02, sd), .4), f = go(k, dir(l[0] + l[1], 0, sd), .4), lo = o.shorts ? skin : legs; B.limb(legs, h, k, .2); B.limb(lo, k, f, .15); B.ico(lo, k[0], k[1], k[2], .15, .15, .15); B.add(T.nub, o.shoe || '#f4f1ea', f[0], f[1] - .0, f[2] + .05, .12, .1, .26); }
      if (skirt) { an([0, hip, 0], 0, js, J); B.add(T.torso, o.skirtC || top, 0, hip - .22, 0, .46, .52, .36, Math.PI); }
      // everything above the hip leans together, and farmers bend from here
      const up = act === 'bend', body = () => an([0, hip, 0], up ? .22 : act === 'dance' ? .1 : 0, up ? 1.7 : js, J, act === 'dance' ? Math.PI / 2 : 0); body();
      const R = (a, b, c) => { const q = lean, C1 = Math.cos(q), S1 = Math.sin(q), Y = b - hip; return [a, hip + Y * C1 - c * S1, Y * S1 + c * C1]; }, K = (g, c, a, b, d, w, h, e) => { const p = R(a, b, d); B.add(g, c, p[0], p[1], p[2], w, h, e, lean); };
      K(T.torso, top, 0, hip + .25, 0, .43, .52, .27); K(T.nub, top, 0, hip + .49, 0, .42, .16, .26); K(T.nub, legs, 0, hip + .0, 0, .36, .2, .27); K(T.cyl, skin, 0, hip + .6, .01, .12, .14, .12);
      const hy = hip + .79; K(T.egg, skin, 0, hy, .015, .29, .335, .3); K(T.nub, skin, 0, hy - .04, .165, .05, .06, .05); for (const e of [-.065, .065]) K(T.nub, '#231a26', e, hy + .02, .15, .034, .045, .03); K(T.box, '#b5604f', 0, hy - .095, .145, .08, .018, .03);
      if (hat !== 'bald') { K(T.hair, hair, 0, hy + .02, -.012, .33, .4, .345); K(T.egg, hair, 0, hy + .02, -.06, .32, .3, .25); if (long) { K(T.egg, hair, 0, hy - .2, -.12, .27, .5, .14); } }
      if (hat === 'non') { K(T.cone, '#f2ddaa', 0, hy + .24, 0, .82, .3, .82); K(T.disc, '#c9ae74', 0, hy + .092, 0, .8, 1, .8); } else if (hat === 'cap') { K(T.hair, o.hatC || C.red, 0, hy + .06, -.01, .35, .36, .36); K(T.box, o.hatC || C.red, 0, hy + .085, .22, .24, .025, .2); } else if (hat === 'hard') { K(T.hair, o.hatC || C.sun, 0, hy + .04, 0, .4, .4, .42); K(T.cyl, o.hatC || C.sun, 0, hy + .05, 0, .46, .03, .48); } else if (hat === 'paper') { K(T.cyl, C.white, 0, hy + .2, 0, .4, .22, .4); K(T.cyl, C.white, 0, hy + .4, 0, .26, .22, .26); } else if (hat === 'peak') { K(T.cyl, '#22304f', 0, hy + .17, 0, .42, .1, .42); K(T.box, '#14121c', 0, hy + .12, .2, .26, .03, .14); }
      if (hat === 'khan') { const c = o.hatC || C.sun; K(T.cyl, c, 0, hy + .1, 0, .41, .07, .43); K(T.cyl, C.sun, 0, hy + .145, 0, .39, .025, .41); K(T.cyl, c, 0, hy + .185, 0, .37, .06, .39); }
      if (hat === 'santa') { const p = R(0, hy + .07, -.02); window.NOEL.hat(B, T, p[0], p[1], p[2], .84, 1.2); } if (o.beard) { K(T.egg, '#fffaf2', 0, hy - .16, .1, .27, .3, .2); K(T.nub, '#fffaf2', 0, hy - .07, .17, .2, .06, .06); }
      if (o.vest) { K(T.torso, o.vest, 0, hip + .27, 0, .46, .46, .3); K(T.box, '#f7f7dc', 0, hip + .24, 0, .44, .05, .31); } if (o.pack) K(T.nub, o.pack, 0, hip + .32, -.2, .34, .44, .24); if (o.tie) K(T.box, o.tie, 0, hip + .3, .135, .06, .34, .02);
      // arms
      for (const [sd, a, sw] of [[-1, aL, swing[0]], [1, aR, swing[1]]]) { const S0 = R(sd * .215, hip + .47, 0); if (up) body(); else an(S0, sw, asp, J, axis); if (!up && J && asp !== js) B.an && (B.an.sp = js * sp); const ang = a[0] + (up ? 0 : lean * .3), e = go(S0, dir(ang, a[1], sd), .27), w = go(e, dir(ang + a[2], a[1] * .7, sd), .25), bare = o.bare; B.add(T.nub, top, ...S0, .16, .16, .16); B.limb(top, S0, e, .15); B.limb(bare ? skin : top, e, w, .115); B.ico(bare ? skin : top, ...e, .11, .11, .11); B.ico(skin, ...w, .105, .12, .105); if (o.hold && sd > 0) o.hold(B, w); if (o.holdL && sd < 0) o.holdL(B, w); }
      B.an = null; B.mat = keep;
    });
  }
  Builder.cull = true;
  SURF.set = (k, v) => { LOWC.delete(k); return Map.prototype.set.call(SURF, k, v); };
  return { C, T, U, Buf, Builder, SURF, seed: v => v === undefined ? seed : seed = v, rnd, pick, lit, bare, litCut, flat, folkMat, folkDepth, dress, person, TOPS };
};
