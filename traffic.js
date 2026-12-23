// Everyone else on wheels. Oncoming traffic keeps its distance by the length each vehicle really has, turns on both axles,
// moves over for the truck, stops for the train and never drives into anything. The race cars overtake instead of passing through.
window.TRAFFIC = ({ on, total, LANE, rail, ROAD = 2.6 }) => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  // f, r: how far it reaches in front of and behind its middle. w: half its width. ax: half the distance between the axles
  const GAP = (a, b) => .3 + (a.ax > 2 || b.ax > 2 ? .6 : 0); // long bodies cut the corner of a bend, so they stand further apart
  const BODY = { bike: { f: .92, r: .92, w: .33, ax: 0 }, box: { f: .92, r: 1.15, w: .34, ax: 0 }, taxi: { f: 1.75, r: 1.75, w: .8, ax: 1.05 }, bus: { f: 3.58, r: 3.52, w: 1.04, ax: 2.15 } };
  const TRUCK = { f: 1.8, r: 1.86, w: 1.04 }, A = {}, B = {};

  // the truck, seen from the oncoming lane: where along the road, and which part of its width it covers
  function seen(S, out) {
    if (!S || S.y > 1.4 || S.mode === 'hop') return null; const p = on(S.s, 0, A), dx = S.x - p.x, dz = S.z - p.z, off = -dx * p.tz + dz * p.tx, along = dx * p.tx + dz * p.tz;
    if (Math.abs(off) > 6) return null; const hx = Math.cos(S.h), hz = -Math.sin(S.h), c = Math.abs(hx * p.tx + hz * p.tz), s = Math.abs(hx * p.tz - hz * p.tx);
    out.s = S.s + along; out.half = TRUCK.r * c + TRUCK.w * s; out.lat = TRUCK.w * c + TRUCK.r * s; out.o = off; out.v = S.parked ? 0 : S.v * (hx * p.tx + hz * p.tz); return out;
  }
  const me = {};

  function drive(list, dt, S, train) {
    if (dt <= 0) return; const T = seen(S, me); list.sort((a, b) => a.s - b.s);
    const line = rail + 5.9, past = rail - 3.3, soon = train.busy || train.z > 0 && train.z < 66;
    for (let i = 0; i < list.length; i++) {
      const b = list[i], k = b.body, lead = list[i - 1]; let acc = 2.2 * (1 - (b.u / b.v) ** 4);
      const behind = (gap, v) => { const want = 1.1 + (k.ax > 2 ? .7 : 0) + Math.max(0, b.u * (k.ax > 2 ? 1.15 : .85) + b.u * (b.u - v) / 5.6); acc = Math.min(acc, gap < .15 ? -14 : 2.2 * (1 - (b.u / b.v) ** 4 - (want / gap) ** 2)); };
      const nose = b.s - k.f; let tail = -1e9; if (lead) { tail = lead.s + lead.body.r; behind(nose - tail, lead.u); }
      // the crossing: wait for the train, and don't stop on the rails because of somebody further on
      const g = nose - line; if (g > -.6 && g < 40) { const full = lead && lead.u < 1.6 && tail + 1 + k.f + k.r > past && tail < line; if (full || soon && g > b.u * b.u / 14 - .8) behind(Math.max(.02, g + .9), 0); }
      // room for the truck: move over if that is enough, go round the back of it if it is parked across the lane, else wait
      let side = b.side;
      if (T) {
        const far = b.s - T.s, gap = far - k.f - T.half;
        if (far > -(k.r + T.half) - 1 && gap < 22) {
          const need = k.w + .3 - (T.o - T.lat), most = ROAD - k.w, round = -(T.o + T.lat + k.w + .3), other = k.ax === 0 && -round <= most && Math.abs(T.v) < 1.2;
          if (need > side) side = need <= most ? need : other ? round : side;
          const lo = -b.lat - k.w, hi = -b.lat + k.w; if (gap > -.4 && hi + .1 > T.o - T.lat && lo - .1 < T.o + T.lat) { behind(Math.max(.02, gap), Math.min(0, T.v)); if (b.u < .6 && gap > 1.5) acc = Math.max(acc, .8); b.held = (b.held || 0) + dt; } else b.held = 0;
        } else b.held = 0;
      }
      if (b.stun > 0) { b.stun -= dt; acc = -14; }
      b.u = clamp(b.u + clamp(acc, -14, 2.6) * dt, 0, b.v * 1.05);
      const was = b.lat; b.lat += clamp(side - b.lat, -1, 1) * Math.min(1, dt * 2.4) * clamp(b.u / 1.5, 0, 1); b.drift = (b.lat - was) / dt;
      b.s -= b.u * dt; if (lead) b.s = Math.max(b.s, tail + k.f + GAP(k, lead.body));
      if (T && Math.abs(b.lat + T.o) < k.w + T.lat && nose >= T.s + T.half) b.s = Math.max(b.s, T.s + T.half + k.f + .02); // whatever happens, not through the truck
    }
    // out of sight at the far end of the road, they join the back of the queue again
    for (let i = 0; i < list.length && list[0].s < -6; i++) { const b = list.shift(), last = list[list.length - 1]; b.s = Math.max(total + 5, last.s + last.body.r + b.body.f + 9 + (b.n * 7.3) % 17); b.lat = b.side; b.u = b.v; b.h = null; list.push(b); }
  }
  // middle and heading from the two axles, so a long vehicle sits in a bend instead of sticking out of it
  function pose(b, dt) {
    const k = b.body, o = b.o; let h; if (k.ax) { on(b.s - k.ax, -b.lat, A); on(b.s + k.ax, -b.lat, B); o.x = (A.x + B.x) / 2; o.z = (A.z + B.z) / 2; h = Math.atan2(B.z - A.z, A.x - B.x); } else { on(b.s, -b.lat, o); const d = b.u > .2 ? b.drift : 0; h = Math.atan2(o.tz * b.u + o.tx * d || o.tz, -o.tx * b.u + o.tz * d || -o.tx); }
    b.turn = b.h == null ? 0 : wrap(h - b.h); b.h = h; b.x = o.x; b.z = o.z; b.show = clamp(b.s / 4, 0, 1) * clamp((total - 1 - b.s) / 4, 0, 1); void dt;
  }

  // two boxes on the ground: how far to move the first so they no longer touch
  const box = (x, z, h, k, out) => { const c = Math.cos(h), s = -Math.sin(h), m = (k.f - k.r) / 2; out.x = x + c * m; out.z = z + s * m; out.c = c; out.s = s; out.l = (k.f + k.r) / 2; out.w = k.w; return out; }, P = {}, Q = {}, hit = { x: 0, z: 0, d: 0, b: null };
  function apart(p, q) {
    const dx = p.x - q.x, dz = p.z - q.z; let best = 1e9; hit.d = 0;
    for (const [ax, az] of [[p.c, p.s], [-p.s, p.c], [q.c, q.s], [-q.s, q.c]]) { const d = dx * ax + dz * az, R = p.l * Math.abs(p.c * ax + p.s * az) + p.w * Math.abs(-p.s * ax + p.c * az) + q.l * Math.abs(q.c * ax + q.s * az) + q.w * Math.abs(-q.s * ax + q.c * az), over = R - Math.abs(d); if (over <= 0) return false; if (over < best) { best = over; const g = d < 0 ? -1 : 1; hit.x = ax * g; hit.z = az * g; } }
    hit.d = best; return true;
  }
  function touch(S, list) { // the truck against everybody, the first one it touches
    box(S.x, S.z, S.h, TRUCK, P); for (const b of list) { if (Math.abs(b.x - S.x) > 7 || Math.abs(b.z - S.z) > 7 || b.show < .5) continue; if (apart(P, box(b.x, b.z, b.h, b.body, Q))) { hit.b = b; return hit; } } return null;
  }

  // four cars, two lines round the track. Behind a slower car you take the other line if it is free, or you wait
  function race(cars, dt, t, dyn) {
    const L = dyn.lap(0), R = dyn.bend, half = L / 2;
    cars.forEach((r, i) => {
      const p = dyn.track(r.s, 0, r.o), bend = Math.abs(p.tz); let v = 8.5 + Math.sin(t * .13 + i * 1.7) * 1.5 - bend * 2.1, slow = null, near = 1e9, free = true, cap = 1e9, block = null;
      for (const q of cars) if (q !== r) { let d = ((q.s - r.s) % L + L) % L; if (d > half) d -= L; if (d > 0 && d < near) { near = d; slow = q; } if (Math.abs(d) < 4.4 && (q.line !== r.line || Math.abs(q.e - q.line) > .5)) free = false; if (d > 0 && d < cap && Math.min(Math.abs(q.e - r.e), Math.abs(q.line - r.line)) < 1.32) { cap = d; block = q; } }
      if (slow && near < 5.5 && slow.line === r.line && slow.u < v + .2 && free) r.line = -r.line;
      if (cap < 7) v = Math.min(v, block.u + (cap - 2.9) * 1.8); r.u += clamp(v - r.u, -16 * dt, 5 * dt); r.u = Math.max(0, r.u);
      const e0 = r.e; r.e += clamp(r.line - r.e, -1, 1) * Math.min(1, dt * 1.7); r.s = (r.s + r.u * dt * (bend > .02 ? R / (R + r.e) : 1)) % L; dyn.track(r.s, 0, p); r.x = p.x - p.tz * r.e; r.z = p.z + p.tx * r.e;
      const d = r.u > .5 ? (r.e - e0) / dt : 0, h = Math.atan2(-(p.tz * r.u + p.tx * d), p.tx * r.u - p.tz * d); r.h = r.on ? r.h + wrap(h - r.h) * Math.min(1, dt * 14) : h; r.on = true; r.bend = bend;
    });
  }
  return { BODY, TRUCK, drive, pose, touch, race, box, apart, hit };
};
