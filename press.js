/*
 * A little press for setting movable type on curves. Coordinates are in
 * points on a 720 × 640 sheet. Keep the sort for each impression so the
 * glass can reset just the letters under it at a different optical size.
 */
const PI = Math.PI,
  TAU = 2 * PI;
const { sin, cos, abs, atan2, sqrt, hypot, pow, exp, min, max } = Math;
const clamp = (x, a = 0, b = 1) => max(a, min(x, b));
const mix = (a, b, t) => a + (b - a) * t;
const bezier = (a, b, c, d) => (t) => {
  const u = 1 - t,
    s = u * u * u,
    v = 3 * u * u * t,
    w = 3 * u * t * t,
    z = t * t * t;
  return [a[0] * s + b[0] * v + c[0] * w + d[0] * z, a[1] * s + b[1] * v + c[1] * w + d[1] * z];
};
const pose = (x, y, angle = 0, scale = 1) => {
  const c = cos(angle) * scale,
    s = sin(angle) * scale;
  return (u, v) => [x + c * u - s * v, y + s * u + c * v];
};

function palette(...colors) {
  const inks = colors.map((color) => color.match(/../g).map((pair) => parseInt(pair, 16)));
  const steps = Array.from({ length: 256 }, (_, i) => {
    const k = (i / 255) * (inks.length - 1),
      j = Math.floor(k);
    const rgb = inks[j].map((c, n) => Math.round(mix(c, (inks[j + 1] || inks[j])[n], k - j)));
    return rgb;
  });
  return (value) => steps[Math.round(clamp(value) * 255)];
}

function generator(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function compose(plate, index) {
  const random = generator(47 + index);
  const letters = [];
  const type = Array.from(textures[index]);
  const measures = widths.Grain;
  const choose = generator(73 + index);
  let cursor = 0;

  // Walk the baseline in small chords, advancing by the width of each sort.
  function row(curve, size, ink, { steps = 100, spacing = 1 } = {}) {
    const start = curve(0),
      end = curve(1);
    const flip = end[0] < start[0];
    let [x, y] = flip ? end : start;
    let remaining = 0;
    for (let j = 1; j <= steps; j++) {
      const t = j / steps;
      const [x1, y1] = curve(flip ? 1 - t : t);
      const dx = x1 - x,
        dy = y1 - y,
        length = hypot(dx, dy);
      while (remaining < length) {
        const c = type[cursor];
        const width = measures[c] * size * spacing;
        if (remaining + width / 2 >= length) break;
        const f = (remaining + width / 2) / length;
        const u = (j - 1 + f) / steps;
        const a = flip ? 1 - u : u,
          px = x + dx * f,
          py = y + dy * f;

        if (c !== ' ') {
          const color = typeof ink === 'function' ? ink(a, px, py) : ink;
          if (color) {
            const height = size * density[index] * (0.94 + choose() * 0.14);
            const offset = (choose() - 0.5) * size * 0.23 + (c === '*' ? size * 0.19 : 0);
            letters.push({
              x: px - (dy / length) * offset,
              y: py + (dx / length) * offset,
              angle: atan2(dy, dx),
              size: height,
              color,
              c,
            });
          }
        }
        cursor = Math.floor(choose() * type.length);
        remaining += width;
      }
      remaining -= length;
      x = x1;
      y = y1;
    }
  }
  plate.draw({ row, random, letters });
  const runs = setLines(plate.lines, index);
  return reservePaper(letters, runs);
}

const pressFont = '800 48px Newsreader, Georgia, serif';
// Rasterize each character once. A small alpha mask can be set at
// thousands of different angles without asking the browser for a new
// font at every single angle.
const caseOfType = new Map();
function glyphMask(c, enlarged, line) {
  const key = c + (line ? '!' : enlarged ? '+' : '');
  if (!caseOfType.has(key)) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 80;
    const ctx = canvas.getContext('2d');
    // The glass brings out the counters of the small letters.
    ctx.font = line
      ? '600 16px Newsreader, Georgia, serif'
      : enlarged
        ? pressFont.replace('800', '690')
        : pressFont;
    ctx.textAlign = 'center';
    if (line) ctx.scale(3, 3);
    ctx.fillText(c, line ? 40 / 3 : 40, line ? 53 / 3 : 53);
    const pixels = ctx.getImageData(0, 0, 80, 80).data;
    const alpha = new Uint8Array(80 * 80);
    for (let i = 0; i < alpha.length; i++) alpha[i] = pixels[4 * i + 3];
    caseOfType.set(key, alpha);
  }
  return caseOfType.get(key);
}

function imprint(canvas, letters, zoom, cx = 360, cy = 320, enlarged = false, following = false) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width,
    h = canvas.height;
  const left = w / 2 - cx * zoom,
    top = h / 2 - cy * zoom;
  const print = ctx.createImageData(w, h);
  const dst = print.data;
  for (const g of letters) {
    const x = left + g.x * zoom,
      y = top + g.y * zoom,
      scale = zoom * g.size;
    if (x < -scale || x > w + scale || y < -scale || y > h + scale) continue;
    const c = (cos(g.angle) * 48) / scale,
      s = (sin(g.angle) * 48) / scale;
    const x0 = max(0, Math.floor(x - scale * 0.77)),
      x1 = min(w, Math.ceil(x + scale * 0.77));
    const y0 = max(0, Math.floor(y - scale * 0.77)),
      y1 = min(h, Math.ceil(y + scale * 0.77));
    const src = glyphMask(g.c, enlarged, g.line),
      color = g.color;
    const densityScale = enlarged ? 1 - 0.22 * (color[1] / 255) ** 2 : 1;
    for (let j = y0; j < y1; j++) {
      let u = (x0 + 0.5 - x) * c + (j + 0.5 - y) * s + 39.5;
      let v = (j + 0.5 - y) * c - (x0 + 0.5 - x) * s + 39.5;
      for (let i = x0, p = (j * w + x0) * 4; i < x1; i++, p += 4, u += c, v -= s) {
        if (u < 0 || v < 0 || u >= 79 || v >= 79) continue;
        const a = u | 0,
          b = v | 0,
          k = b * 80 + a;
        const alpha =
          (following && !g.line ? 0.48 : 1) *
          mix(mix(src[k], src[k + 1], u - a), mix(src[k + 80], src[k + 81], u - a), v - b);
        if (alpha < 0.5) continue;
        const density = alpha + dst[p + 3] * (1 - alpha / 255);
        const f = alpha / density;
        dst[p] = mix(dst[p], color[0] * densityScale, f);
        dst[p + 1] = mix(dst[p + 1], color[1] * densityScale, f);
        dst[p + 2] = mix(dst[p + 2], color[2] * densityScale, f);
        dst[p + 3] = density;
      }
    }
  }
  ctx.putImageData(print, 0, 0);
}

// A soft underprint, made from the same impressions as the sharp layer.
function proof(canvas, letters, zoom = 3) {
  imprint(canvas, letters, zoom);
  const ctx = canvas.getContext('2d');
  ctx.globalCompositeOperation = 'destination-over';
  ctx.filter = 'blur(' + zoom * 1.4 + 'px)';
  ctx.globalAlpha = 0.55;
  ctx.drawImage(canvas, 0, 0);
  ctx.filter = 'none';
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
}
