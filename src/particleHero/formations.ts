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
    const r = core
      ? Math.sqrt(-Math.log(Math.max(0.0001, rand()))) * 0.105
      : Math.pow(rand(), 0.81) * (0.86 + 0.14 * rand());
    const arm = Math.floor(rand() * 4);
    const grain = noise();
    const a = core
      ? rand() * tau
      : (arm * tau) / 4 +
        4.8 * Math.log(1 + 3 * r) +
        (rand() < 0.25 ? rand() * tau : grain * (0.25 + 0.3 * (1 - r))) +
        0.09 * sin(17 * r + arm);
    return [
      r * cos(a),
      r * sin(a),
      noise() * (core ? 0.085 : 0.024),
      Math.min(0.99, 0.1 + 0.8 * r + grain * 0.12),
    ];
  }
  // A cylindrical cell with a longitudinal window cut out of its metal can.
  function battery(): Point {
    let a = rand() * tau;
    let r = 0.37,
      h = rand() * 1.36 - 0.68;
    const part = rand();
    let ink = 0.68;
    if (part < 0.31) {
      a = 0.48 + rand() * (tau - 2.03);
      if (rand() < 0.18) h = rand() < 0.5 ? -0.68 : 0.65;
      r += noise() * 0.006;
    } else if (part < 0.64) {
      const winding = rand() * 5.6;
      a = winding * tau;
      r = 0.07 + 0.05 * winding;
      // Show the laminated roll at the top and in the cut ends of the window.
      if (rand() < 0.58) h = 0.62 + noise() * 0.007;
      else a = rand() < 0.5 ? 0.48 : -1.55;
      ink = 0.24 + 0.43 * (winding % 1);
    } else if (part < 0.77) {
      a = -1.55 + rand() * 2.03;
      r = 0.29 + noise() * 0.01;
      h = rand() * 1.27 - 0.64;
      ink = 0.34 + (Math.floor((h + 0.64) * 18) % 2) * 0.23;
    } else if (part < 0.9) {
      h = (rand() < 0.5 ? -0.67 : 0.64) + noise() * 0.014;
      r = 0.34 + 0.039 * rand();
      ink = 0.18;
    } else {
      r = rand() < 0.55 ? 0.137 : 0.137 * Math.sqrt(rand());
      h = r === 0.137 ? 0.66 + 0.11 * rand() : 0.77;
      ink = 0.27;
    }
    const x = r * cos(a),
      z = r * sin(a);
    const y = h * 0.92 + z * 0.37;
    return [0.96 * x - 0.26 * y, 0.26 * x + 0.96 * y, 0.82 * z - 0.28 * h, ink];
  }

  // Angled glass module, rows of clipped-corner silicon cells and metal fingers.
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
      const leg = rand() < 0.5 ? -0.54 : 0.54;
      const t = rand(),
        member = Math.floor(rand() * 3);
      x = leg + noise() * 0.009;
      y = member === 0 ? 0.31 : member === 1 ? -0.42 : 0.31 - 0.73 * t;
      z = member === 0 ? -0.56 * t : member === 1 ? -0.18 * t : -0.56 * (1 - t) - 0.18 * t;
      ink = 0.52;
    }
    return [0.91 * x - 0.38 * y, 0.27 * x + 0.73 * y + 0.65 * z, 0.44 * y - 0.66 * z, ink];
  }

  function lattice(): Point {
    const steps = 4,
      spacing = 0.287;
    const indices = [0, 1, 2].map(() => Math.floor(rand() * steps));
    const parity = (indices[0] + indices[1] + indices[2]) % 2;
    let [x, y, z] = indices.map((k) => (k - 1.5) * spacing);
    let ink: number;
    if (rand() < 0.65) {
      const a = rand() * tau,
        vertical = 2 * rand() - 1;
      const radius = (parity ? 0.055 : 0.074) * (0.84 + 0.16 * rand()),
        ring = radius * Math.sqrt(1 - vertical * vertical);
      x += ring * cos(a);
      y += vertical * radius;
      z += ring * sin(a);
      ink = parity ? 0.12 : 0.87;
    } else {
      const axis = Math.floor(rand() * 3);
      const offset = rand() * spacing * (indices[axis] === steps - 1 ? -1 : 1);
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

  const tracedHeads = [0, 2, 1, 3];
  function architecture(): Point {
    const layer = Math.floor(rand() * 4),
      h = layer * 0.37 - 0.62;
    let x: number, y: number, z: number;
    const style = rand();
    let traced = false;
    if (style < 0.12) {
      // Follow a single illustrative path between attention heads in consecutive layers.
      const from = Math.min(layer, 2),
        t = rand();
      const ease = t * t * (3 - 2 * t);
      x =
        (tracedHeads[from] * (1 - ease) + tracedHeads[from + 1] * ease - 1.5) * 0.31 +
        noise() * 0.009;
      y = (from + t) * 0.37 - 0.62 + 0.09;
      z = 0.21 + 0.09 * sin(t * Math.PI) + noise() * 0.007;
      traced = true;
    } else if (style < 0.5) {
      // Four parallel attention heads on each processing plane.
      const head = Math.floor(rand() * 4);
      traced = head === tracedHeads[layer];
      x = (head - 1.5) * 0.31 + (rand() - 0.5) * 0.19;
      z = (rand() - 0.5) * 0.45;
      y = h + 0.088 + (rand() - 0.5) * 0.095;
      const edge = rand();
      if (edge < 0.38) z = Math.sign(z) * 0.225;
      else if (edge < 0.75) y = h + 0.135;
      if (edge < 0.22 || edge > 0.85)
        x = (head - 1.5) * 0.31 + Math.sign(x - (head - 1.5) * 0.31) * 0.095;
    } else if (style < 0.77) {
      x = (rand() - 0.5) * 1.38;
      z = (rand() - 0.5) * 0.7;
      y = h;
      if (rand() < 0.7) {
        if (rand() < 0.55) z = Math.sign(z) * 0.35;
        else x = Math.sign(x) * 0.69;
      }
      y += noise() * 0.011;
    } else if (style < 0.89) {
      // Feed-forward connections between neighbouring stages.
      const lane = Math.floor(rand() * 16),
        t = rand();
      x = ((lane % 4) - 1.5) * 0.31;
      z = (Math.floor(lane / 4) - 1.5) * 0.14;
      y = h + t * (layer === 3 ? 0.14 : 0.37);
      x += noise() * 0.005;
      z += noise() * 0.005;
    } else {
      const t = rand(),
        dir = rand() < 0.5 ? -1 : 1;
      x = dir * (0.7 + 0.105 * sin(Math.PI * t));
      z = 0.27;
      y = h + t * (layer === 3 ? 0.16 : 0.37);
    }
    return [
      0.87 * x - 0.64 * z,
      0.9 * y + 0.28 * x + 0.36 * z,
      0.3 * x + 0.55 * z,
      traced ? 0.08 : 0.62 + layer * 0.08 + 0.04 * rand(),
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
