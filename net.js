// A tiny convolutional net in plain JavaScript. No library, no server.
// conv 16, conv 32, conv 64, dense 96, dense 20. Weights are int8 (see model.js).
{
  const txt = atob(NET.w), bytes = new Uint8Array(txt.length); for (let i = 0; i < txt.length; i++) bytes[i] = txt.charCodeAt(i); const raw = bytes.buffer;
  const P = {};
  for (const [name, shape, at] of NET.meta) {
    const n = shape.reduce((a, b) => a * b);
    P[name] = name.endsWith('weight') ? new Int8Array(raw, at, n) : new Float32Array(raw, at, n);
  }
  // weights go back to floats once, at load
  const W = {};
  for (const k of ['c1', 'c2', 'c3', 'f1', 'f2']) {
    const q = P[k + '.weight'], s = P[k + '.weight.s'], per = q.length / s.length, f = new Float32Array(q.length);
    for (let o = 0, i = 0; o < s.length; o++) for (const k = s[o], e = i + per; i < e; i++) f[i] = q[i] * k;
    W[k] = { w: f, b: P[k + '.bias'], out: s.length, in: per };
  }

  // 3x3 convolution with padding, then ReLU, then 2x2 max pooling
  const conv = (x, size, L) => {
    const inC = L.in / 9, pad = size + 2, half = size >> 1;
    const px = new Float32Array(inC * pad * pad), sum = new Float32Array(size * size), out = new Float32Array(L.out * half * half);
    for (let c = 0; c < inC; c++) for (let y = 0; y < size; y++)
      px.set(x.subarray((c * size + y) * size, (c * size + y + 1) * size), (c * pad + y + 1) * pad + 1);
    for (let o = 0; o < L.out; o++) {
      sum.fill(L.b[o]);
      for (let c = 0; c < inC; c++) {
        const k = (o * inC + c) * 9, w = L.w, base = c * pad * pad;
        const a = w[k], b = w[k + 1], d = w[k + 2], e = w[k + 3], f = w[k + 4], g = w[k + 5], h = w[k + 6], i = w[k + 7], j = w[k + 8];
        for (let y = 0, t = 0; y < size; y++) {
          let r0 = base + y * pad, r1 = r0 + pad, r2 = r1 + pad;
          for (let xx = 0; xx < size; xx++, t++, r0++, r1++, r2++)
            sum[t] += a * px[r0] + b * px[r0 + 1] + d * px[r0 + 2] + e * px[r1] + f * px[r1 + 1] + g * px[r1 + 2] + h * px[r2] + i * px[r2 + 1] + j * px[r2 + 2];
        }
      }
      for (let y = 0; y < half; y++) for (let xx = 0; xx < half; xx++) {
        const t = (y * size + xx) * 2;
        out[(o * half + y) * half + xx] = Math.max(0, sum[t], sum[t + 1], sum[t + size], sum[t + size + 1]);
      }
    }
    return out;
  };
  const dense = (x, L) => {
    const y = new Float32Array(L.out);
    for (let o = 0; o < L.out; o++) { let s = L.b[o]; for (let i = 0; i < L.in; i++) s += L.w[o * L.in + i] * x[i]; y[o] = s; }
    return y;
  };
  NET.logits = x => dense(dense(conv(conv(conv(x, 28, W.c1), 14, W.c2), 7, W.c3), W.f1).map(v => v > 0 ? v : 0), W.f2);
  NET.run = x => {
    const z = NET.logits(x), m = Math.max(...z), e = z.map(v => Math.exp(v - m)), s = e.reduce((a, b) => a + b);
    return NET.classes.map((name, i) => ({ name, p: e[i] / s })).sort((a, b) => b.p - a.p);
  };

  // Strokes to 28x28 the way the dataset was made: longest side to 255, centred,
  // 16 unit round pen, 24 units of margin. Drawn 4x too big, then averaged down.
  const cv = document.createElement('canvas'); cv.width = cv.height = 112;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  NET.bounds = strokes => {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const s of strokes) for (let i = 0; i < s.length; i += 2) { x0 = Math.min(x0, s[i]); x1 = Math.max(x1, s[i]); y0 = Math.min(y0, s[i + 1]); y1 = Math.max(y1, s[i + 1]); }
    return { x0, y0, w: x1 - x0, h: y1 - y0 };
  };
  NET.see = strokes => {
    const b = NET.bounds(strokes), k = 255 / Math.max(b.w, b.h, 1), u = 112 / 304;
    const ox = 24 + (256 - b.w * k) / 2, oy = 24 + (256 - b.h * k) / 2;
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.fillStyle = '#000'; cx.fillRect(0, 0, 112, 112);
    cx.setTransform(u, 0, 0, u, 0, 0); cx.strokeStyle = '#fff'; cx.lineWidth = 16; cx.lineCap = cx.lineJoin = 'round';
    for (const s of strokes) {
      cx.beginPath();
      for (let i = 0; i < s.length; i += 2) cx.lineTo((s[i] - b.x0) * k + ox, (s[i + 1] - b.y0) * k + oy);
      if (s.length === 2) cx.lineTo((s[0] - b.x0) * k + ox + .1, (s[1] - b.y0) * k + oy);
      cx.stroke();
    }
    const d = cx.getImageData(0, 0, 112, 112).data, out = new Float32Array(784);
    for (let y = 0; y < 112; y++) for (let x = 0; x < 112; x++) out[(y >> 2) * 28 + (x >> 2)] += d[(y * 112 + x) * 4] / 4080;
    return out;
  };
}
