const green = palette('041f18', '163d26', '38602b', '62832b', '9baf45', 'e4d476');
const wood = palette('271308', '55351c', '987337', 'bb9d61', 'ffdd91');

function twig({ row, random }, spine, width, ink = wood) {
  const count = Math.ceil(width / 3.6);
  for (let i = 0; i < count; i++) {
    const k = (i + 0.5) / count - 0.5;
    row(
      (t) => {
        const [x, y] = spine(t),
          [x1, y1] = spine(t + 0.001);
        const n = (width * k) / hypot(x1 - x, y1 - y);
        return [x + n * (y1 - y), y - n * (x1 - x)];
      },
      (width / count) * 1.35,
      (t) => ink(0.38 + 0.32 * sin(k * 7) + 0.09 * sin(22 * t) + 0.18 * (random() - 0.5))
    );
  }
}

// The type forks at the midrib, each line sweeping out towards the tip.
function leaf({ row, random }, spine, width, shade, twist = 0) {
  const rib = (t, d) => {
    const [x, y] = spine(t),
      [x1, y1] = spine(t + 0.001);
    const n = d / hypot(x1 - x, y1 - y);
    return [x + n * (y1 - y), y - n * (x1 - x)];
  };
  const extent = (t) =>
    width *
    pow(max(0, sin(PI * t)), 0.87) *
    (1.1 - 0.27 * t) *
    (1 + 0.025 * sin(29 * t) + 0.014 * sin(84 * t));
  const length = hypot(...spine(1).map((a, i) => a - spine(0)[i]));
  for (const sign of [-1, 1]) {
    const count = Math.round(length / 4.94);
    for (let i = 0; i < count; i++) {
      const k = (i + 0.5) / count;
      const path = (t) => {
        const f = k + 0.113 * sin(k * PI) * (1.5 * t - 0.5 * t * t);
        const d = 2.4 + (extent(f) * (1 + sign * twist * sin(7 * f)) - 2.4) * t;
        return rib(f, sign * d);
      };
      row(
        path,
        5.4,
        (t) => {
          const vein = i % 10 === 0 ? 0.23 * (1 - t) : 0;
          const light = sign === 1 ? 0.35 : 0.13;
          return green(
            shade + light + 0.13 * sin(PI * k) + 0.1 * sin(17 * k + 2 * t) + vein + 0.12 * random() - 0.15 * t
          );
        },
        { steps: 30, spacing: 0.96 }
      );
    }
    row((t) => rib(t, sign * extent(t) * (1 + sign * twist * sin(7 * t))), 4, green(shade + 0.15));
  }
  row(spine, 5, green(0.81));
}

function lemon(press) {
  const { row, random } = press;
  const yellow = palette('fff099', 'ffe329', 'ffcc00', 'ffac00', 'e27c00', 'a14500', '562400');
  twig(press, bezier([439, 38], [464, 79], [470, 147], [486, 190]), 17);
  leaf(press, bezier([468, 130], [497, 71], [533, 59], [619, 31]), 47, 0.09, -0.23);
  leaf(press, bezier([479, 169], [579, 199], [641, 245], [672, 379]), 62, 0.05, 0.22);
  leaf(press, bezier([454, 148], [322, 71], [160, 89], [36, 207]), 77, 0.07, 0.17);
  twig(press, bezier([423, 127], [449, 144], [463, 150], [481, 161]), 10, green);

  const fruit = pose(479, 178, 0.61);
  const rind = (v) => {
    const core = 181 * pow(max(0, sin(PI * clamp((v - 0.007) / 0.936))), 0.6);
    const tip = 33 * pow(max(0, 1 - pow((v - 0.925) / 0.075, 2)), 0.49);
    return (
      max(core * (1 - 0.018 * sin(11 * v)), tip) + 9 * exp(-pow((v - 0.93) / 0.03, 2)) + 15 * exp(-v * 33)
    );
  };
  const n = 90;
  for (let j = 0; j < n; j++) {
    const v = (j + 0.5) / n;
    const r = rind(v) + 1.2 * sin(149 * v) + random() * 2;
    const path = (t) => {
      const u = 2 * t - 1;
      const x = r * u + 7 * sin(v * 8);
      const y = 508 * v + (1 - u * u) * sin(v * PI) ** 2 * 27 + 0.65 * sin(t * 24 + j * 0.5);
      return fruit(x, y);
    };
    row(
      path,
      6.64,
      (t) => {
        const x = ((2 * t - 1) * r) / 190,
          y = 2 * v - 1;
        const z = sqrt(max(0, 1 - x * x - y * y));
        const d = hypot(x + 0.55, y + 0.22);
        const light = -0.57 * x - 0.29 * y + 0.76 * z;
        const edge = pow(abs(t * 2 - 1), 8);
        const peel = 0.19 * (random() - 0.5) + 0.032 * sin(74 * t + 1.6 * j);
        return yellow(
          0.63 -
            0.392 * light -
            0.17 * exp(-d * d * 10) +
            0.11 * edge +
            0.35 * exp(-v * 15) -
            0.17 * exp(-pow((v - 0.951) / 0.037, 2)) +
            peel
        );
      },
      { spacing: 0.95 }
    );
  }
  for (let i = 0; i < 6; i++) {
    row(
      (t) => fruit((t * 2 - 1) * (39 - i * 4), -2 + i * 3 + 9 * sin(PI * t)),
      4.8,
      (t) => green(0.24 + 0.09 * sin(t * 13) + 0.19 * random())
    );
  }
}

function shell({ row, random }) {
  const pearl = palette('fbdfae', 'f8b575', 'e47a56', 'ce4c44', 'ab2b36', '6a1931', '380f22');
  const hinge = pose(316, 567, 0.183);
  // A pair of ears behind the fan.
  for (const dir of [-1, 1]) {
    const length = dir === -1 ? 117 : 139;
    for (let i = 0; i < 20; i++) {
      const k = i / 20;
      row(
        (t) => hinge(dir * (length * (1 - k) * t + 20 * k), -10 - 96 * k + (1 - t) * 7 + 4 * sin(PI * t)),
        5.2,
        (t) => pearl(0.42 + 0.23 * k + 0.14 * sin(t * 34) + 0.18 * random())
      );
    }
  }
  const fan = 1.18;
  for (let i = 0; i < 101; i++) {
    const r = (i + 3) / 103;
    const a = fan * (1 - 0.094 * cos(r * 2.7) + 0.018 * sin(19 * r));
    const rib = (u) => u * 19 + 0.1 * sin(u * TAU) + 0.09 * sin(PI * r);
    const path = (t) => {
      const angle = (2 * t - 1) * a;
      const front = 1 - 0.49 * pow(abs(angle) / fan, 2.38);
      const flute = pow(0.5 - 0.5 * cos(TAU * rib(t)), 0.54);
      const reach = 508 + flute * 19 + 4 * sin(36 * t) + 3 * sin(81 * t);
      const d = r * front * reach;
      return hinge((d + 6) * sin(angle), -d * cos(angle) + 5);
    };
    row(
      path,
      5.75,
      (t) => {
        const fluting = rib(t);
        const u = fluting % 1;
        const stain = 0.13 * cos(fluting * 2.02) + 0.045 * sin(t * 87 + r * 15);
        const light = cos(TAU * (u - 0.32)) * 0.141 + 0.075 * sin(PI * t);
        const shade = 0.235 * exp(-pow((u - 0.88) / 0.17, 2));
        const bloom = 0.11 * sin(10 * r) + 0.054 * sin(72 * r + 8 * t) + 0.035 * sin(197 * r + 5 * t);
        return pearl(
          0.54 - light + shade + stain + bloom + 0.13 * (random() - 0.5) - 0.27 * r + 0.14 * pow(r, 12)
        );
      },
      { steps: 420 }
    );
  }
  for (let i = 0; i < 4; i++) {
    row((t) => hinge((2 * t - 1) * (24 - i * 4), -9 + 5 * i + 5 * sin(PI * t)), 5.9, pearl(0.76 - i * 0.1));
  }
}

// A smooth line passing through each of the supplied points.
function spline(...points) {
  const end = points.length - 1;
  return (t) => {
    const k = clamp(t) * end,
      j = min(end - 1, Math.floor(k)),
      u = k - j;
    const a = points[max(0, j - 1)],
      b = points[j],
      c = points[j + 1],
      d = points[min(end, j + 2)];
    return b.map(
      (v, i) =>
        v +
        0.5 *
          u *
          (c[i] - a[i] + u * (2 * a[i] - 5 * v + 4 * c[i] - d[i] + u * (3 * (v - c[i]) + d[i] - a[i])))
    );
  };
}

function butterfly({ row, random }) {
  const blue = palette('090d16', '0d2243', '173686', '125ce2', '058ef9', '0abbe8', '79e4f2', 'bfedef');
  const coal = palette('050811', '211e22', '453630', '936639', 'e3903d', 'fff6d5');
  for (const dir of [-1, 1]) {
    const wing = (x, y) => [360 + dir * x, y];
    const fore = spline(
      [281, 73],
      [310, 78],
      [324, 103],
      [325, 142],
      [315, 185],
      [304, 222],
      [291, 259],
      [276, 287],
      [254, 317],
      [231, 338]
    );
    const hind = spline(
      [231, 343],
      [250, 371],
      [247, 414],
      [224, 454],
      [192, 493],
      [158, 517],
      [119, 533],
      [76, 539],
      [47, 525],
      [28, 496]
    );
    for (const front of [true, false]) {
      const count = front ? 63 : 43;
      const rim = front ? fore : hind;
      const bands = front ? 9 : 8;
      for (let i = 0; i < count; i++) {
        const u = (i + 0.5) / count;
        const path = (t) => {
          const [x, y] = rim(t);
          const base = front ? [11, mix(296, 325, t)] : [12, mix(330, 390, t)];
          const v = u + (front ? 0.009 : 0.019) * pow(u, 7) * cos(t * TAU * bands);
          const bend = sin(PI * u);
          return wing(
            mix(base[0], x, v) + bend * (front ? 0 : 16 * sin(4 * t)),
            mix(base[1], y, v) + bend * (front ? mix(-52, 15, t) : mix(15, 35, t))
          );
        };
        row(
          path,
          front ? 5.85 : 5.55,
          (t) => {
            const stripe = bands * (t + 0.044 * sin(PI * t) * sin(u * 4));
            const f = stripe - Math.floor(stripe);
            const vein = min(f, 1 - f) * u;
            const grain = 0.21 * (random() - 0.5);
            const tip = front ? 0.17 * exp(-t * t * 10) : 0;
            const margin = (front ? 0.11 : 0.14) + 0.025 * cos(f * TAU) + tip;
            if (u > 0.981 && f > 0.18 && f < 0.77) return coal(0.93 + grain);
            if (u > 1 - margin || t < 0.024 || t > 0.986) {
              const spot = hypot((f - 0.52) * 3.1, (u - (front ? 0.927 : 0.936)) * 42);
              if (spot < 1 && t > 0.08) return coal(0.86 + grain);
              if (front && t < 0.31 && hypot((f - 0.5) * 3, (u - 0.812) * 38) < 1.1) return coal(0.97);
              if (!front && t > 0.57 && hypot((f - 0.5) * 2.8, (u - 0.898) * 45) < 1) return coal(0.76);
              return coal(0.1 + grain);
            }
            // The veins branch off a long, enclosed cell on each forewing.
            const cell = hypot((u - 0.29) / 0.32, (t - 0.44) / 0.21);
            if (front && abs(cell - 1) < 0.044) return blue(0.12);
            const shadow = front && cell < 1 ? 0.02 : 0.43 * exp(-vein * 49);
            const gleam = 0.15 * sin(t * 4.3 + 0.6) + 0.07 * sin(2 * PI * f);
            return blue(
              0.35 + 0.29 * sin(u * PI) - shadow + gleam + grain - 0.31 * exp(-u * 8) - 0.2 * pow(u, 5)
            );
          },
          { steps: 130 }
        );
      }
    }

    const feeler = bezier(wing(5, 272), wing(12, 226), wing(65, 153), wing(101, 117));
    row(feeler, 3.55, coal(0));
    for (let i = 0; i < 3; i++) {
      row((t) => wing(96 + 15 * t + i * 1.6, 123 - 15 * t + i * 1.6), 3.7, coal(0.08));
    }
  }
  for (let j = 0; j < 58; j++) {
    const v = j / 57;
    const r = (v < 0.14 ? 12 : 9) + 10 * exp(-pow((v - 0.24) / 0.16, 2)) - 6 * v * v;
    row(
      (t) => [360 + (2 * t - 1) * r, 266 + 186 * v + 3 * sin(PI * t)],
      4.4,
      (t) =>
        v < 0.4
          ? blue(0.02 + 0.14 * sin(PI * t) + 0.06 * random())
          : coal(0.33 * pow(sin(j * 0.7), 6) + 0.13 * random())
    );
  }
}

function poppy(press) {
  const { row, random } = press;
  const red = palette('2a0714', '770522', 'bf0220', 'f80c10', 'ff3510', 'ff6835', 'ffb383');
  const velvet = palette('0e0a19', '22141d', '44304a', '976644', 'd6a53f', 'ffe4a3');
  const flower = pose(295, 226, -0.23);

  const stem = bezier([293, 380], [292, 489], [382, 525], [384, 617]);
  const stem2 = bezier([423, 614], [437, 396], [538, 195], [592, 317]);
  for (const [curve, width] of [
    [stem, 15],
    [stem2, 10],
  ]) {
    twig(press, curve, width, green);
    for (let i = 0; i < 104; i++) {
      const t = random(),
        dir = i % 2 ? 1 : -1;
      const [x, y] = curve(t);
      row((u) => [x + dir * (width * 0.38 + u * 5), y - 6 * u], 2.65, green(0.25 + random() * 0.45), {
        steps: 2,
      });
    }
  }

  const bud = pose(591, 311, -0.49);
  for (let j = 0; j < 32; j++) {
    const v = (j + 0.5) / 32;
    const r = 42 * pow(sin(PI * v), 0.67) * (1.12 - 0.29 * v);
    row(
      (t) => bud((2 * t - 1) * r, 128 * v + 7 * sin(PI * t) * sin(PI * v)),
      5.2,
      (t) => {
        if (abs(t - 0.64 - 0.05 * sin(PI * v)) < 0.073 && v > 0.33 && v < 0.95) return red(0.54);
        return green(0.27 + 0.27 * cos(PI * t) + 0.21 * random() + 0.07 * sin(49 * t));
      }
    );
    for (const sign of [-1, 1]) {
      row((t) => bud(sign * (r + 6 * t), 128 * v + 5 * t), 2.1, green(0.4), { steps: 2 });
    }
  }

  // Four crumpled lobes, each unfurling from the same dark centre.
  for (let j = 0; j < 4; j++) {
    const count = [42, 35, 44, 37][j];
    const radius = [235, 218, 250, 231][j];
    for (let i = 0; i < count; i++) {
      const v = (i + 0.5) / count;
      const path = (t) => {
        const a = ((j + t - 0.45) * PI) / 2 + 0.26 * v + 0.042 * sin(v * 8);
        const fold = pow(sin(PI * t), 0.57);
        const frill = sin(31 * a) + 0.65 * cos(49 * a) + 0.44 * sin(95 * a);
        const edge = radius * (0.75 + 0.25 * fold) + 8 * sin(7 * a + v * 2) + 7 * frill * pow(v, 5);
        const r = mix(52, edge, v);
        return flower(r * 1.065 * cos(a), r * 0.81 * sin(a));
      };
      row(
        path,
        5.25,
        (t) => {
          const lobe = pow(sin(PI * t), 0.45);
          const streak = sin(29 * t + j + v) + 0.42 * cos(77 * t - 3 * v) + 0.26 * sin(110 * t + v * 5);
          if (v < 0.04 + 0.154 * pow(sin(PI * t), 3) + 0.021 * streak) return velvet(random() * 0.24);
          return red(
            0.14 +
              0.296 * lobe +
              0.18 * v +
              0.081 * streak +
              0.08 * sin(4 * t + 2 * v + j * 6) +
              0.08 * sin(6 * v + 2 * t) +
              0.16 * (random() - 0.5) +
              0.1 * pow(v, 12)
          );
        },
        { steps: 200 }
      );
    }
  }

  for (let i = 0; i < 94; i++) {
    const a = (TAU * i) / 94,
      r = 47 + random() * 21;
    row(
      (t) => flower(cos(a + 0.24 * t) * (29 + 21 * t), sin(a + 0.24 * t) * (26 + 20 * t)),
      3.45,
      velvet(random() * 0.35)
    );
    row(
      (t) => flower(cos(a) * (r - 14 * t), sin(a) * (r - 14 * t) * 0.89),
      4.8,
      velvet(0.21 + 0.65 * random())
    );
  }
  for (let i = 0; i < 8; i++) {
    const r = (i + 0.52) * 3.9;
    row(
      (t) => flower(cos(t * TAU) * r, sin(t * TAU) * r * 0.9),
      4.7,
      (t) => green(0.44 + 0.3 * cos(t * TAU * 13) - i * 0.018 + 0.28 * random())
    );
  }
}

function watch({ row, random, letters }) {
  const brass = palette('23130a', '62320e', 'a25414', 'd9942e', 'f4c769', 'fff2af');
  const steel = palette('060c13', '162634', '294f5e', '386983', '8cacc3');
  const tilt = -0.39;
  const dial = pose(381, 368, tilt);
  const circle =
    (r, y = 0) =>
    (t) =>
      dial(r * sin(t * TAU), y - r * cos(t * TAU));
  function stamp(c, u, v, angle, size, color) {
    const [x, y] = dial(u, v);
    letters.push({ x, y, angle: angle + tilt, size, color, c });
  }
  // The bow, the winding crown and the turned brass case.
  for (let i = 0; i < 5; i++) {
    row(circle(46 + i * 3.2, -303), 4.4, (t) =>
      brass(0.41 + 0.26 * sin(t * TAU * 3) + 0.21 * cos(1.7 * i) + 0.1 * random())
    );
  }
  for (let i = 0; i < 23; i++) {
    const r = i < 10 ? 27 + 6 * sin((PI * i) / 10) : 20 + 7 * cos(i * 0.66);
    row(
      (t) => dial((2 * t - 1) * r, -312 + i * 3.2 + 3 * sin(t * PI)),
      4.25,
      (t) => brass(0.44 + 0.24 * sin(t * TAU) + 0.14 * sin(16 * t) + 0.18 * cos(i * 1.83) + 0.18 * random())
    );
  }
  for (let i = 0; i < 13; i++) {
    const r = 196 + 4 * i;
    row(
      circle(r),
      5.24,
      (t) => {
        const light = sin(t * TAU * 2 + 0.7);
        const shine = pow(0.5 + 0.5 * cos(t * TAU * 5 - 1), 8);
        const bevel = [0.1, 0.32, 0.61, 0.41, 0.19, 0.56, 0.27, 0.68, 0.75, 0.49, 0.33, 0.41, 0.13][i];
        return brass(bevel + 0.21 * light + 0.22 * shine + 0.16 * (random() - 0.5));
      },
      { steps: 520 }
    );
  }
  row(circle(190), 3.7, steel(0.08), { steps: 380 });
  row(circle(171), 3.6, brass(0.31), { steps: 380 });

  const numerals = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  for (let i = 0; i < 60; i++) {
    const a = (TAU * i) / 60;
    const major = i % 5 === 0;
    stamp('I', 181 * sin(a), -181 * cos(a), a, major ? 21 : 10, steel(0));
    if (major) {
      const hour = numerals[i / 5];
      const width = (c) => (c === 'I' ? 12.7 : 24);
      let pos = -Array.from(hour).reduce((n, c) => n + width(c), 0) / 2;
      for (const c of hour) {
        const angle = a + (pos + width(c) / 2) / 147;
        stamp(c, 147 * sin(angle), -147 * cos(angle), angle, 30, steel(0.03));
        pos += width(c);
      }
    }
  }

  row(circle(42, 85), 4.7, brass(0.37));
  row(circle(32, 85), 3.3, steel(0.25));
  for (let i = 0; i < 60; i++) {
    const a = (TAU * i) / 60;
    stamp('I', 37 * sin(a), 85 - 37 * cos(a), a, i % 5 ? 4.7 : 8.6, steel(0.1));
  }

  const [hours, minutes, seconds] = watchTime;
  const secondAngle = (TAU * seconds) / 60;
  row(
    (t) => dial((48 * t - 10) * sin(secondAngle), 85 - (48 * t - 10) * cos(secondAngle)),
    4.3,
    [163, 38, 19]
  );
  row(circle(3.3, 85), 5.1, brass(0.21));

  function hand(angle, length, width) {
    const place = (u, v) => dial(u * cos(angle) + v * sin(angle), u * sin(angle) - v * cos(angle));
    for (let i = -1; i <= 1; i++) {
      row(
        (t) => place(i * width * (0.32 + 0.34 * sin(PI * t)), mix(-26, length * 0.68, t)),
        width * 0.84,
        steel(i === -1 ? 0.68 : 0.16)
      );
    }
    for (let j = -1; j <= 1; j++) {
      row(
        (t) =>
          place((width * 1.85 + 3 * j) * sin(t * TAU), length * 0.73 + (width * 1.85 + 3 * j) * cos(t * TAU)),
        3.8,
        (t) => steel(0.29 + 0.27 * sin(TAU * t))
      );
    }
    row((t) => place(0, length * 0.8 + 0.2 * length * t), 5.6, steel(0.1));
  }
  hand((TAU * (hours + minutes / 60)) / 12, 116, 7.6);
  hand((TAU * (minutes + seconds / 60)) / 60, 175, 5.5);
  for (let j = 0; j < 4; j++) row(circle(j * 3.9 + 1.6), 5.1, j % 2 ? steel(0.13) : brass(0.65));
}

function fingerprint({ row, random }) {
  const ink = palette('0a1121', '0d192f', '1e2c47', '494c57', '817a79', 'd3c8b3');
  const press = pose(358, 323, 0.29);
  function drag(x, y) {
    const off = 0.85 * sin(x * 0.14 + y * 0.16) + 0.44 * sin(x * 0.32 - y * 0.25);
    return press(
      x * 1.1 + 6 * sin(y / 39) + 7 * sin(x / 43 + y / 72) - 24 * sin(y / 70) * exp((-x * x) / 15200) + off,
      y + 7 * cos(x / 41 + y / 66) - 4 * sin(y / 31) + 0.55 * off
    );
  }
  function ridge(path, size = 8.6) {
    const fade = random() * 0.1;
    row(
      (t) => drag(...path(t)),
      size,
      (t) => {
        const [x, y] = path(t);
        // An old cut, discovered in the juice of the lemon.
        const scar = hypot((x + 85) / 48, (y - 139 + 1.23 * (x + 85) + 0.003 * (x + 85) ** 2) / 10);
        if (scar < 1) return null;
        const d = hypot(x / (217 + 0.067 * y), y / 294) + 0.011 * sin(x * 0.11 + y * 0.091);
        const edge = clamp((d - 0.84) * 5);
        const grain = 0.18 * random() + 0.055 * sin(0.091 * y + 0.063 * x);
        if (d > 1.015 || random() < 0.006 + pow(edge, 4) * 2.1) return null;
        return ink(0.06 + fade + grain + 0.51 * edge);
      },
      { steps: 420, spacing: 0.96 }
    );
  }

  // Two interleaved spirals at the core of an invented thumb.
  for (const dir of [-1, 1]) {
    ridge((t) => {
      const a = TAU * t * 6;
      const r = 2 + 94 * t;
      return [dir * r * sin(a), dir * r * 1.38 * cos(a)];
    }, 8.15);
  }

  for (let i = 0; i < 17; i++) {
    const h = 9 * i;
    const half = [
      [0, -137 - h * 1.05],
      [62 + h * 0.5, -112 - 0.92 * h],
      [97 + h * 0.89, -56 - 0.62 * h],
      [103 + h, 14 - 0.4 * h],
      [109 + h * 0.95, 76 - 0.39 * h],
      [137 + h * 0.74, 109 - 0.73 * h],
      [193 + h * 0.46, 122 - 0.92 * h],
      [260 + h * 0.5, 156 - h],
    ];
    const curve = spline(
      ...half
        .slice(1)
        .reverse()
        .map(([x, y]) => [-x, y - 6]),
      ...half
    );
    ridge(curve);
  }
  for (const dir of [-1, 1]) {
    const delta = (points) =>
      ridge(spline(...points.map(([x, y]) => [x * dir, y + (dir < 0 ? -5 : 0)])), 7.1);
    delta([
      [56, 116],
      [81, 104],
      [103, 102],
      [125, 107],
    ]);
    delta([
      [68, 99],
      [84, 78],
      [96, 50],
      [99, 34],
    ]);
    delta([
      [83, 94],
      [96, 86],
      [100, 69],
      [102, 49],
    ]);
    delta([
      [100, 96],
      [106, 95],
      [111, 99],
    ]);
  }
  for (let j = 0; j < 22; j++) {
    const h = j * 9;
    ridge(
      spline(
        [-273, 152 + h],
        [-194, 129 + h],
        [-119, 103 + h],
        [-76, 110 + h],
        [-33, 133 + 0.92 * h],
        [2, 143 + 0.87 * h],
        [47, 128 + 0.91 * h],
        [102, 111 + h],
        [146, 121 + h],
        [208, 140 + h],
        [280, 193 + h]
      )
    );
  }
}
