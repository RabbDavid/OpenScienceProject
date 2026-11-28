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
    const x = r * cos(a),
      y = r * sin(a) * (core ? 0.71 : 0.49);
    return [
      x * 0.97 - y * 0.4,
      x * 0.35 + y * 0.94 + noise() * (core ? 0.044 : 0.029),
      r * sin(a) * 0.4,
      Math.min(0.99, 0.1 + 0.8 * r + grain * 0.12),
    ];
  }
  function surface(): Point {
    let u = rand() * tau,
      v = rand() * 2 - 1;
    const mode = rand();
    if (mode < 0.25) v = Math.round(v * 9) / 9 + noise() * 0.008;
    else if (mode < 0.45) u = (Math.round((u / tau) * 66) * tau) / 66 + noise() * 0.004;
    else if (mode < 0.58) v = Math.sign(v) * (1 - rand() * 0.018);
    const r = 0.64 + 0.31 * v * cos(u / 2),
      x = r * cos(u),
      y = r * sin(u),
      z = 0.36 * v * sin(u / 2);
    return [
      x - 0.14 * y,
      0.46 * y + z + 0.13 * x,
      -0.68 * y + 0.4 * z,
      0.25 + (0.66 * (v + 1)) / 2,
    ];
  }
  function helix(): Point {
    const rail = rand() < 0.64,
      step = rand() * 23;
    const t = rail ? step : Math.round(step),
      a = t * 0.56;
    const side = rand() < 0.5 ? 1 : -1,
      v = rail ? side : rand() * 2 - 1;
    const rad = rail ? 0.041 : 0.019;
    const x = 0.305 * cos(a) * v + noise() * rad,
      y = (t / 23 - 0.5) * 1.67 + noise() * rad;
    return [
      0.89 * x + 0.46 * y,
      -0.46 * x + 0.89 * y,
      0.29 * sin(a) * v + noise() * rad,
      0.5 + 0.4 * v,
    ];
  }
  type Branch = { x: number; y: number; dx: number; dy: number; r: number; end: number };
  const branches: Branch[] = [];
  let weight = 0;
  const neurons = [
    [-0.51, 0.17],
    [0.27, -0.19],
    [0.52, 0.43],
    [-0.14, -0.51],
  ];
  function grow(x: number, y: number, a: number, len: number, depth: number) {
    const dx = cos(a) * len,
      dy = sin(a) * len;
    weight += len * (1 + depth * 0.23);
    branches.push({ x, y, dx, dy, r: 0.002 + depth * 0.0026, end: weight });
    if (depth) {
      grow(x + dx, y + dy, a + (rand() - 0.44) * 0.98, len * (0.57 + 0.18 * rand()), depth - 1);
      if (rand() > 0.12)
        grow(
          x + dx,
          y + dy,
          a + (rand() > 0.5 ? 1 : -1) * (0.35 + 0.5 * rand()),
          len * (0.48 + 0.2 * rand()),
          depth - 1,
        );
    }
  }
  neurons.forEach(([x, y], j) => {
    for (let i = 0; i < 9; i++)
      grow(x, y, ((i + 0.35 * rand()) * tau) / 9, 0.12 + 0.12 * rand() + (j === 0 ? 0.028 : 0), 4);
  });
  function network(): Point {
    if (rand() < 0.24) {
      const j = Math.floor(rand() * neurons.length),
        [x, y] = neurons[j],
        a = rand() * tau,
        r = Math.sqrt(rand()) * (j === 0 ? 0.075 : 0.06) * (1 + 0.25 * cos(5 * a));
      return [x + r * cos(a), y + r * sin(a), noise() * 0.06, 0.24 + (0.55 * r) / 0.1];
    }
    const target = rand() * weight;
    let lo = 0,
      hi = branches.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (branches[mid].end < target) lo = mid + 1;
      else hi = mid;
    }
    const b = branches[lo],
      t = rand(),
      j = noise() * b.r,
      sway = sin(t * Math.PI) * 0.035;
    return [
      b.x + b.dx * t - b.dy * sway + j,
      b.y + b.dy * t + b.dx * sway + noise() * b.r,
      noise() * 0.035,
      0.42 + 0.43 * t,
    ];
  }
  function architecture(): Point {
    const layer = Math.floor(rand() * 4),
      h = layer * 0.37 - 0.62;
    let x: number, y: number, z: number;
    const style = rand();
    if (style < 0.47) {
      // Four parallel attention heads on each processing plane.
      const head = Math.floor(rand() * 4);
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
      0.23 + layer * 0.17 + 0.08 * rand(),
    ];
  }
  const generators = [galaxy, surface, helix, network, architecture];
  return generators.map((generate) => {
    const buffer = new Int16Array(count * 4);
    for (let i = 0; i < count; i++) {
      const p = generate();
      for (let j = 0; j < 4; j++)
        buffer[4 * i + j] = Math.round(Math.max(-1, Math.min(1, p[j])) * 32767);
    }
    return buffer;
  });
}
