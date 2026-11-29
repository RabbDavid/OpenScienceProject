/** Packed coordinates and ink value. Samples are interleaved so reducing the draw range
 * preserves the silhouette, filament detail and background in every quality tier. */
type Point = [number, number, number, number];
const tau = Math.PI * 2;
const sin = Math.sin,
  cos = Math.cos;

export function sampleFormations(count: number) {
  let seed = 41797;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const noise = () => rand() + rand() + rand() - 1.5;
  function galaxy(): Point {
    const core = rand() < 0.17;
    let r = core
      ? Math.sqrt(-Math.log(Math.max(0.0001, rand()))) * 0.105
      : Math.pow(rand(), 0.81) * (0.86 + 0.14 * rand());
    const arm = Math.floor(rand() * 4);
    const grain = noise();
    // Uneven associations along the arms break the outer disk into knots.
    const knot = !core && rand() < 0.14;
    if (knot) {
      const group = Math.floor(rand() * 7);
      r = 0.24 + 0.102 * group + 0.037 * sin(arm * 5 + group) + 0.022 * noise();
    }
    const a = core
      ? rand() * tau
      : (arm * tau) / 4 +
        4.8 * Math.log(1 + 3 * r) +
        (knot ? 0.12 * noise() : rand() < 0.23 ? rand() * tau : grain * (0.25 + 0.3 * (1 - r))) +
        0.14 * sin(12 * r + arm);
    return [
      r * cos(a),
      r * sin(a),
      noise() * (core ? 0.085 : 0.024),
      knot ? 0.5 + 0.14 * rand() : Math.min(0.99, 0.1 + 0.8 * r + grain * 0.12),
    ];
  }
  // Section through a wound cell. The open sector faces the viewer, exposing
  // the copper and aluminium foils beneath the crimped jacket.
  const foilInk = [0.2, 0.83, 0.42];
  function battery(): Point {
    const opening = 2.8,
      seam = 0.08;
    const part = rand();
    let a = rand() * tau,
      h = rand() * 1.24 - 0.62,
      r = 0.38,
      ink: number;
    if (part < 0.24) {
      a = seam + opening + rand() * (tau - opening);
      ink = -0.28 - 0.57 * (0.5 + 0.5 * cos(a - 0.8));
      if (rand() < 0.16) {
        a = seam + (rand() < 0.5 ? 0 : opening);
        ink = 0.52;
      }
    } else if (part < 0.52) {
      // Peel the outer turns progressively back across the window.
      const sheet = Math.floor(rand() * 3);
      const edge = seam + (sheet / 3) * opening;
      a = edge + (rand() * opening) / 3;
      r = 0.22 + 0.054 * sheet;
      const detail = rand();
      // Stagger the lips so the construction also reads at thumbnail size.
      h = -0.56 + (h + 0.62) * (0.75 + 0.085 * sheet);
      if (detail < 0.14) a = edge;
      else if (detail < 0.25) h = -0.56 + 1.24 * (0.75 + 0.085 * sheet);
      ink = foilInk[sheet] + 0.05 * cos(a);
    } else if (part < 0.67) {
      // The top edge of one continuous spiral shows how the foils are wound.
      const turns = rand() * 5.7;
      a = tau * turns;
      r = 0.065 + 0.051 * turns;
      h = 0.57 + 0.01 * rand();
      ink = rand() < 0.68 ? 0.13 : 0.45;
    } else if (part < 0.82) {
      const rim = rand();
      if (rim > 0.58) a = seam + opening + rand() * (tau - opening);
      h = (rim < 0.58 ? -0.62 : 0.61) + 0.028 * rand();
      r += 0.008 * sin((Math.PI * (h + 0.62)) / 0.028);
      if (rim < 0.14) r *= Math.sqrt(rand());
      ink = 0.45;
    } else if (part < 0.92) {
      r = rand() < 0.6 ? 0.115 : 0.115 * Math.sqrt(rand());
      h = r === 0.115 ? 0.65 + rand() * 0.09 : 0.74;
      ink = 0.27 + 0.19 * rand();
    } else {
      r = 0.143 + rand() * 0.028;
      h = 0.645;
      ink = 0.84;
    }
    const x = r * cos(a),
      z = r * sin(a);
    const up = 0.925 * h - 0.38 * z;
    return [0.962 * x - 0.272 * up, 0.272 * x + 0.962 * up, 0.38 * h + 0.925 * z, ink];
  }

  // Angled glass module, rows of clipped-corner silicon cells and metal fingers.
  const bracket = [
    [0.55, -0.5, -0.035],
    [0.5, -0.64, -0.23],
    [0.69, -0.35, -0.55],
  ];
  function photovoltaic(): Point {
    const part = rand();
    let x: number,
      y: number,
      z = 0,
      ink: number;
    if (part < 0.77) {
      const col = Math.floor(rand() * 6),
        row = Math.floor(rand() * 4);
      let u = rand() - 0.5,
        v = rand() - 0.5;
      if (Math.abs(u) + Math.abs(v) > 0.86) {
        u *= 0.85;
        v *= 0.85;
      }
      x = (col - 2.5) * 0.273 + u * 0.253;
      y = (row - 1.5) * 0.26 + v * 0.237;
      ink = 0.67 + 0.26 * rand();
      if (part < 0.2) {
        y = (row - 1.5) * 0.26 + Math.round(v * 14) * 0.0166;
        ink = 0.39;
      }
      if (part < 0.067) {
        x = (col - 2.5) * 0.273 + Math.sign(u) * 0.049;
        ink = 0.13;
      }
    } else if (part < 0.91) {
      const horizontal = rand() < 0.62,
        side = rand() < 0.5 ? -1 : 1;
      x = horizontal ? (rand() - 0.5) * 1.69 : side * 0.845;
      y = horizontal ? side * 0.544 : (rand() - 0.5) * 1.088;
      z = -rand() * 0.064;
      ink = 0.23 + 0.18 * rand();
    } else {
      const side = rand() < 0.5 ? -1 : 1;
      const t = rand(),
        member = Math.floor(rand() * 3);
      // Two splayed brackets meet the underside of the panel. Both feet lie
      // along its ground line; the tie is visible below the active cells.
      const from = bracket[member],
        to = bracket[(member + 1) % bracket.length];
      x = side * (from[0] + (to[0] - from[0]) * t) + noise() * 0.007;
      y = from[1] + (to[1] - from[1]) * t;
      z = from[2] + (to[2] - from[2]) * t;
      ink = 0.67;
    }
    return [
      0.91 * x - 0.38 * y,
      0.27 * x + 0.73 * y + 0.65 * z + 0.1,
      -0.23 * x - 0.61 * y + 0.76 * z,
      ink,
    ];
  }

  function lattice(): Point {
    const steps = 4,
      spacing = 0.287;
    const ix = Math.floor(rand() * steps),
      iy = Math.floor(rand() * steps),
      iz = Math.floor(rand() * steps);
    const parity = (ix + iy + iz) % 2;
    let x = (ix - 1.5) * spacing,
      y = (iy - 1.5) * spacing,
      z = (iz - 1.5) * spacing;
    let ink: number;
    if (rand() < 0.65) {
      const a = rand() * tau,
        vertical = 2 * rand() - 1;
      const radius = (parity ? 0.055 : 0.074) * (0.84 + 0.16 * rand()),
        ring = radius * Math.sqrt(1 - vertical * vertical);
      x += ring * cos(a);
      y += vertical * radius;
      z += ring * sin(a);
      const light = 0.82 + 0.18 * vertical - 0.12 * cos(a) * Math.sqrt(1 - vertical * vertical);
      ink = parity ? 0.1 + 0.24 * (1 - light) : 0.73 + 0.21 * light;
    } else {
      const axis = Math.floor(rand() * 3);
      const index = axis === 0 ? ix : axis === 1 ? iy : iz;
      const offset = rand() * spacing * (index === steps - 1 ? -1 : 1);
      if (axis === 0) x += offset;
      if (axis === 1) y += offset;
      if (axis === 2) z += offset;
      x += noise() * 0.006;
      y += noise() * 0.006;
      z += noise() * 0.006;
      ink = 0.49;
    }
    return [
      1.27 * (0.82 * x - 0.57 * z),
      1.24 * (0.87 * y + 0.29 * x + 0.42 * z),
      0.62 * z + 0.42 * x - 0.45 * y,
      ink,
    ];
  }

  // A schematic attention circuit. Each head has a causal attention matrix.
  // Edges meet the same front ports that appear on the matrix frames.
  const tracedHeads = [0, 2, 1, 3];
  const layerGap = 0.415,
    headGap = 0.365,
    port = 0.187;
  function architecture(): Point {
    const part = rand();
    let layer = Math.floor(rand() * 4);
    let head = Math.floor(rand() * 4);
    let x: number, y: number, z: number, ink: number;
    if (part < 0.31) {
      layer = Math.floor(rand() * 3);
      const featured = part < 0.21;
      head = featured ? tracedHeads[layer] : (tracedHeads[layer] + 1 + (head % 3)) % 4;
      const dest = featured ? tracedHeads[layer + 1] : (head + layer + 1) % 4;
      const t = rand(),
        bend = t * t * (3 - 2 * t);
      const center = head + (dest - head) * bend;
      x = (center - 1.5) * headGap + 0.007 * noise();
      y = (layer + t - 1.5) * layerGap;
      z = port + (featured ? 0.22 : -0.14) * sin(Math.PI * t) + 0.008 * noise();
      // Encode distance along the complete trace in the existing ink channel.
      ink = featured ? -(0.02 + (0.96 * (layer + t)) / 3) : 0.89;
    } else {
      const active = head === tracedHeads[layer];
      const cx = (head - 1.5) * headGap;
      y = (layer - 1.5) * layerGap;
      if (part < 0.58) {
        // Perimeter plus a round connection pad at the front of each tile.
        const edge = rand();
        if (edge < 0.27) {
          const a = rand() * tau,
            r = 0.03 * (0.6 + 0.4 * rand());
          x = cx + r * cos(a);
          z = port + r * sin(a);
        } else if (edge < 0.62) {
          x = cx + (rand() - 0.5) * 0.284;
          z = rand() < 0.5 ? -port : port;
        } else {
          x = cx + (rand() < 0.5 ? -0.142 : 0.142);
          z = (2 * rand() - 1) * port;
        }
        ink = active ? 0.11 : 0.64;
      } else if (part < 0.95) {
        // Sample cells on and below the diagonal; a few carry more weight.
        const row = Math.floor(rand() * 5);
        const col = Math.floor(rand() * (row + 1));
        x = cx + (col - 2 + (rand() - 0.5) * 0.72) * 0.052;
        z = (row - 2 + (rand() - 0.5) * 0.72) * 0.065;
        const strong = col === row || (col + head + layer) % 4 === 0;
        ink = active ? (strong ? 0.09 : 0.36) : strong ? 0.56 : 0.92;
      } else {
        // A quiet backplane groups the four heads in each layer.
        x = (rand() - 0.5) * 1.45;
        z = -0.22;
        ink = 0.81;
      }
      y += 0.006 * noise();
    }
    return [
      0.946 * x + 0.323 * z,
      0.134 * x + 0.91 * y - 0.393 * z,
      -0.293 * x + 0.416 * y + 0.861 * z,
      ink,
    ];
  }
  const generators = [galaxy, battery, photovoltaic, lattice, architecture];
  // Match similar angular sectors so a spiral arm can flow into an electrode rim
  // without every grain crossing the center. Scramble the matched ranks once so
  // a smaller draw range still samples the whole specimen.
  const ranks = Uint32Array.from({ length: count }, (_, i) => i);
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = ranks[i];
    ranks[i] = ranks[j];
    ranks[j] = tmp;
  }
  const keys = new Uint16Array(count),
    offsets = new Uint32Array(96 * 8 * 4);
  const packed = new Int16Array(count * 4);
  return generators.map((generate, shape) => {
    offsets.fill(0);
    for (let i = 0; i < count; i++) {
      const point = generate();
      for (let j = 0; j < 4; j++)
        packed[i * 4 + j] = Math.round(Math.max(-1, Math.min(1, point[j])) * 32767);
      let [x, y, z] = point;
      if (shape === 0) {
        const inclined = 0.5 * y - 0.866 * z;
        z = 0.866 * y + 0.5 * z;
        y = 0.334 * x + 0.943 * inclined;
        x = 0.943 * x - 0.334 * inclined;
      }
      const sector = Math.min(95, Math.floor(96 * (Math.atan2(y, x) / tau + 0.5)));
      const radius = Math.min(7, Math.floor(Math.sqrt(x * x + y * y) * 8));
      const depth = Math.max(0, Math.min(3, Math.floor((z + 1) * 2)));
      const key = (sector * 8 + radius) * 4 + depth;
      keys[i] = key;
      offsets[key]++;
    }
    let offset = 0;
    for (let b = 0; b < offsets.length; b++) {
      const n = offsets[b];
      offsets[b] = offset;
      offset += n;
    }
    const result = new Int16Array(count * 4);
    for (let i = 0; i < count; i++) {
      const dst = 4 * ranks[offsets[keys[i]]++];
      for (let j = 0; j < 4; j++) result[dst + j] = packed[4 * i + j];
    }
    return result;
  });
}
