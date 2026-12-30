/* رتّبلي — tidy a logo or photo on the phone: plain background out, empty edges cut,
   contrast and sharpness up, and a small turn. Nothing is redrawn or invented. */
(function () {
  'use strict';
  async function loadImage(src) {
    return await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
  }
  function canvasOf(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }

  // the colour around the edge, and how plain it is (0 = one colour)
  function borderInfo(d, w, h) {
    const px = [];
    const take = (x, y) => { const i = (y * w + x) * 4; px.push([d[i], d[i + 1], d[i + 2], d[i + 3]]); };
    const step = Math.max(1, Math.floor((w + h) / 400));
    for (let x = 0; x < w; x += step) { take(x, 0); take(x, h - 1); }
    for (let y = 0; y < h; y += step) { take(0, y); take(w - 1, y); }
    const transparent = px.filter((p) => p[3] < 20).length / px.length;
    const op = px.filter((p) => p[3] >= 20);
    if (!op.length) return { transparent: 1, plain: true, col: [255, 255, 255], spread: 0 };
    const med = [0, 1, 2].map((k) => op.map((p) => p[k]).sort((a, b) => a - b)[Math.floor(op.length / 2)]);
    const dist = op.map((p) => Math.hypot(p[0] - med[0], p[1] - med[1], p[2] - med[2])).sort((a, b) => a - b);
    const spread = dist[Math.floor(dist.length * 0.85)];
    return { transparent, plain: spread < 38, col: med, spread };
  }

  // flood from the edges through pixels close to the background colour; soft edge
  function removeBackground(img, col, tol) {
    const { data: d, width: w, height: h } = img;
    const T = tol || 42, T2 = T * 1.7;
    const dist = (i) => Math.hypot(d[i] - col[0], d[i + 1] - col[1], d[i + 2] - col[2]);
    const seen = new Uint8Array(w * h);
    const stack = [];
    const push = (x, y) => { const k = y * w + x; if (!seen[k]) { seen[k] = 1; stack.push(k); } };
    for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); }
    for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y); }
    const bg = new Uint8Array(w * h);
    while (stack.length) {
      const k = stack.pop(); const i = k * 4;
      if (d[i + 3] < 20 || dist(i) <= T2) {
        bg[k] = 1;
        const x = k % w, y = (k / w) | 0;
        if (x > 0) push(x - 1, y); if (x < w - 1) push(x + 1, y);
        if (y > 0) push(x, y - 1); if (y < h - 1) push(x, y + 1);
      }
    }
    for (let k = 0; k < w * h; k++) {
      if (!bg[k]) continue;
      const i = k * 4, dd = dist(i);
      if (dd <= T) d[i + 3] = 0;
      else d[i + 3] = Math.min(d[i + 3], Math.round(255 * (dd - T) / (T2 - T)));
    }
    return img;
  }

  // cut empty edges (transparent, or the plain background colour)
  function contentBox(img, col, tol) {
    const { data: d, width: w, height: h } = img;
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const empty = d[i + 3] < 24 || (col && Math.hypot(d[i] - col[0], d[i + 1] - col[1], d[i + 2] - col[2]) < (tol || 30));
      if (!empty) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    if (x1 < 0) return { x: 0, y: 0, w, h };
    const pad = Math.round(Math.max(x1 - x0, y1 - y0) * 0.04);
    x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(w - 1, x1 + pad); y1 = Math.min(h - 1, y1 + pad);
    return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  }

  // contrast stretch on brightness, then a light sharpen
  function enhance(img) {
    const { data: d, width: w, height: h } = img;
    const hist = new Uint32Array(256); let n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 40) { hist[(d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) | 0]++; n++; }
    if (!n) return img;
    let lo = 0, hi = 255, acc = 0;
    for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc > n * 0.01) { lo = v; break; } }
    acc = 0;
    for (let v = 255; v >= 0; v--) { acc += hist[v]; if (acc > n * 0.01) { hi = v; break; } }
    if (hi - lo > 20 && (lo > 6 || hi < 249)) {
      const k = 255 / (hi - lo);
      for (let i = 0; i < d.length; i += 4) for (let c = 0; c < 3; c++) d[i + c] = Math.max(0, Math.min(255, (d[i + c] - lo) * k));
    }
    // unsharp: centre 5, sides -1, mixed in at 45%
    const src = new Uint8ClampedArray(d);
    const a = 0.45;
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = (y * w + x) * 4;
      if (src[i + 3] < 30) continue;
      for (let c = 0; c < 3; c++) {
        const v = 5 * src[i + c] - src[i + c - 4] - src[i + c + 4] - src[i + c - w * 4] - src[i + c + w * 4];
        d[i + c] = src[i + c] * (1 - a) + Math.max(0, Math.min(255, v)) * a;
      }
    }
    return img;
  }

  // opts: { bg: bool, crop: bool, enhance: bool, rotate: degrees }
  async function process(src, opts) {
    const im = await loadImage(src);
    const s = Math.min(1, 1400 / Math.max(im.naturalWidth, im.naturalHeight));
    const w = Math.round(im.naturalWidth * s), h = Math.round(im.naturalHeight * s);
    // 1. background and colours on the picture as it is
    const c0 = canvasOf(w, h); const g0 = c0.getContext('2d', { willReadFrequently: true });
    g0.drawImage(im, 0, 0, w, h);
    let img = g0.getImageData(0, 0, w, h);
    const info = borderInfo(img.data, w, h);
    if (opts.bg && info.transparent < 0.9) img = removeBackground(img, info.col, 42);
    if (opts.enhance) img = enhance(img);
    g0.putImageData(img, 0, 0);
    // 2. turn, on a canvas big enough for the turned picture
    const rad = ((opts.rotate || 0) * Math.PI) / 180;
    let c = c0;
    if (rad) {
      const cw = Math.abs(w * Math.cos(rad)) + Math.abs(h * Math.sin(rad)), ch = Math.abs(w * Math.sin(rad)) + Math.abs(h * Math.cos(rad));
      c = canvasOf(cw, ch); const g = c.getContext('2d', { willReadFrequently: true });
      if (!opts.bg || info.transparent >= 0.9) { if (!opts.bg) { g.fillStyle = `rgb(${info.col.join(',')})`; g.fillRect(0, 0, c.width, c.height); } }
      g.translate(c.width / 2, c.height / 2); g.rotate(rad); g.drawImage(c0, -w / 2, -h / 2); g.setTransform(1, 0, 0, 1, 0, 0);
    }
    // 3. cut the empty edges
    if (opts.crop) {
      const id2 = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height);
      const box = contentBox(id2, opts.bg ? null : info.col, 30);
      if (box.w < c.width - 4 || box.h < c.height - 4) {
        const c2 = canvasOf(box.w, box.h); c2.getContext('2d').drawImage(c, box.x, box.y, box.w, box.h, 0, 0, box.w, box.h); c = c2;
      }
    }
    const png = !!opts.bg || opts.keepPng;
    const blob = await new Promise((r) => c.toBlob(r, png ? 'image/png' : 'image/jpeg', 0.9));
    return { blob, url: URL.createObjectURL(blob), w: c.width, h: c.height, plain: info.plain, transparent: info.transparent > 0.5, small: Math.max(im.naturalWidth, im.naturalHeight) < 300 };
  }
  async function inspect(src) {
    const im = await loadImage(src);
    const s = Math.min(1, 600 / Math.max(im.naturalWidth, im.naturalHeight));
    const w = Math.round(im.naturalWidth * s), h = Math.round(im.naturalHeight * s);
    const c = canvasOf(w, h); const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, w, h);
    const info = borderInfo(g.getImageData(0, 0, w, h).data, w, h);
    return { plain: info.plain, transparent: info.transparent > 0.5, small: Math.max(im.naturalWidth, im.naturalHeight) < 300, w: im.naturalWidth, h: im.naturalHeight };
  }
  window.IMF = { process, inspect };
})();
