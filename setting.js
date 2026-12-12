// The plate is 180 mm across at 100% in the A4 edition.
// The clear space between the two red ticks on II is one inch.
const INCH = (720 * 25.4) / 180;
// The six textures are loose sorts. Only the numbered lines form sentences.
const textures = ['o,•“’o‘.o,”‘o,”•', '(( )( )())', '«}‹»›{»«»', '**!**?&**', '0:0:00:0', 'I!IIiII:IIiI II'];
const density = [1.11, 1, 1.14, 1.18, 1.05, 1];
const leadingInk = [173, 52, 29];

// Put each passage on a particular contour. Start and end are distances
// along the contour, not fractions of the width of its bounding box.
function arrangement(index, measures) {
  const arc = (cx, cy, r, a, b) => (t) => [cx + r * cos(mix(a, b, t)), cy + r * sin(mix(a, b, t))];
  const curve = (a, b, c, d, size = 7.6) => [bezier(a, b, c, d), size];
  const lemonPose = pose(479, 178, 0.61);
  const rind = (y, r, bend) => [(t) => lemonPose((2 * t - 1) * r, y + bend * 4 * t * (1 - t)), 7.9];
  const hinge = pose(316, 567, 0.183);
  const shell = (r, a) => [(t) => hinge(r * sin(mix(-a, a, t)), -r * cos(mix(-a, a, t))), 8.3];
  switch (index) {
    case 0:
      return [
        curve([36, 207], [160, 89], [322, 71], [454, 148], 8.3),
        rind(128, 130, 17),
        rind(185, 142, 24),
        rind(235, 152, 26),
        rind(292, 161, 22),
        rind(353, 138, 14),
      ];
    case 1:
      return [
        shell(449, 0.35),
        shell(395, 0.57),
        shell(346, 0.4),
        [(t) => hinge((t - 0.5) * 140, -297), 0, INCH],
        shell(240, 0.68),
        shell(184, 0.91),
        shell(125, 1.02),
      ];
    case 2:
      return [
        curve([72, 130], [170, 145], [247, 212], [293, 260]),
        curve([105, 193], [173, 213], [231, 263], [299, 290]),
        curve([433, 248], [495, 179], [540, 159], [625, 126]),
        curve([427, 290], [491, 255], [546, 205], [624, 175]),
        curve([360, 310], [360, 346], [360, 373], [360, 417], 7.2),
        curve([146, 368], [178, 416], [242, 456], [293, 459]),
        curve([444, 410], [495, 410], [531, 387], [576, 355]),
        curve([405, 464], [451, 552], [564, 468], [596, 396], 6.9),
      ];
    case 3: {
      const petal = pose(295, 226, -0.23);
      const fold = (angle, radius, from, to) => [
        (t) =>
          petal(
            radius * 1.065 * cos(angle + mix(from, to, t)),
            radius * 0.81 * sin(angle + mix(from, to, t))
          ),
        7.5,
      ];
      const bud = pose(591, 311, -0.49);
      return [
        fold(-PI / 2, 179, -0.66, 0.88),
        fold(0, 194, -0.62, 0.92),
        fold(PI / 2, 165, 0.81, -0.52),
        fold(PI, 181, 0.84, -0.43),
        [bezier([306, 411], [323, 486], [382, 525], [384, 609]), 6.6],
        [(t) => bud(5 * sin(PI * t), 7 + 114 * t), 4.4],
      ];
    }
    case 4: {
      // The reading makes one revolution, starting at twelve.
      const r = 219,
        gap = 18;
      const size = (TAU * r - gap * measures.length) / measures.reduce((a, b) => a + b);
      let angle = -PI / 2 - 0.39;
      return measures.map((w) => {
        const start = angle;
        angle += (w * size + gap) / r;
        return [arc(381, 368, r, start, angle), size];
      });
    }
    case 5:
      return [
        curve([258, 123], [320, 45], [413, 40], [499, 108], 8.7),
        curve([234, 185], [310, 75], [450, 75], [492, 167], 8.4),
        curve([257, 226], [329, 124], [406, 153], [444, 207], 8.3),
        curve([330, 321], [348, 315], [365, 321], [395, 320], 9.5),
        curve([199, 433], [262, 465], [344, 512], [439, 497], 7.8),
        curve([205, 482], [290, 549], [350, 564], [431, 541], 7.8),
      ];
  }
}

// Tabulate the lengths of short chords. Inverting the table lets us
// place the centre of each letter by its actual advance.
function baseline(curve) {
  const samples = 720;
  const points = Array.from({ length: samples + 1 }, (_, i) => curve(i / samples));
  const distances = [0];
  for (let i = 1; i <= samples; i++) {
    const [x, y] = points[i],
      [u, v] = points[i - 1];
    distances.push(distances[i - 1] + hypot(x - u, y - v));
  }
  function at(distance) {
    let lo = 0,
      hi = samples;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (distances[mid] < distance) lo = mid;
      else hi = mid;
    }
    const f = (distance - distances[lo]) / (distances[hi] - distances[lo]);
    const [x, y] = points[lo],
      [u, v] = points[hi];
    return { x: mix(x, u, f), y: mix(y, v, f), angle: atan2(v - y, u - x) };
  }
  return { at, length: distances[samples] };
}

function setLines(lines, index) {
  const tracking = 0.023;
  const advance = (c) => widths.Small[c] + tracking;
  const measures = lines.map((line) => Array.from(line).reduce((w, c) => w + advance(c), 0) - tracking);
  const paths = arrangement(index, measures);
  const ink = [
    [108, 54, 4],
    [97, 21, 28],
    [11, 28, 69],
    [90, 4, 16],
    [47, 27, 6],
    [10, 19, 37],
  ][index];
  return lines.map((text, i) => {
    const [curve, desired, fixed] = paths[i];
    const { at, length } = baseline(curve);
    const em = measures[i];
    const size = fixed ? fixed / em : min((length - 14) / em, desired);
    const span = fixed || em * size;
    const start = index === 4 ? 13 : (length - span) / 2 + 4;
    let pos = start;
    const letters = [];
    const line = i + 1;
    const digits = String(line);
    Array.from(digits).forEach((c, j) => {
      letters.push({
        ...at(start - 8 - (digits.length - j - 1) * 3.2),
        c,
        size: 5.7,
        color: leadingInk,
        line,
        mark: true,
      });
    });
    if (fixed) {
      for (const s of [start, start + span]) {
        const { x, y, angle } = at(s);
        letters.push({
          x: x + sin(angle) * 3.15,
          y: y - cos(angle) * 3.15,
          angle,
          c: '|',
          size: 3.1,
          color: leadingInk,
          line,
          mark: true,
        });
      }
    }
    for (const c of text) {
      const width = widths.Small[c] * size;
      const middle = pos + width / 2;
      if (c !== ' ') letters.push({ ...at(middle), c, size, color: ink, line });
      pos += width + tracking * size;
    }
    return { text, size, span, start, at, letters };
  });
}

// Keep the punctuation out of the reading paths, including word spaces.
function reservePaper(field, runs) {
  const step = 2;
  const w = 720 * step,
    h = 640 * step;
  const reserved = new Uint8Array(w * h);
  for (const { at, start, size, span } of runs) {
    const r = Math.ceil(step * (max(5.5, size) * 0.48 + 2.28));
    for (let d = -10; d < span + 1; d += 0.6) {
      const { x, y } = at(start + d),
        col = Math.round(x * step),
        row = Math.round(y * step);
      for (let j = -r; j <= r; j++) {
        const p = (row + j) * w + col,
          width = Math.round(sqrt(r * r - j * j));
        reserved.fill(1, p - width, p + width + 1);
      }
    }
  }
  const letters = field.filter((g) => !reserved[Math.round(g.y * step) * w + Math.round(g.x * step)]);
  letters.runs = runs;
  for (const run of runs) letters.push(...run.letters);
  return letters;
}
