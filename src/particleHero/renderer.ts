import {
  BufferGeometry,
  BufferAttribute,
  Points,
  RawShaderMaterial,
  WebGLRenderer,
  Scene,
  Camera,
  Vector2,
  GLSL3,
} from 'three';

import vertex from './points.vert?raw';
import fragment from './points.frag?raw';

export function createParticleView(
  canvas: HTMLCanvasElement,
  context: WebGL2RenderingContext,
  initial: number,
  seen: (live: boolean) => void,
) {
  const compact = canvas.clientWidth < 480 || (navigator.hardwareConcurrency || 4) <= 4;
  const capacity = compact ? 24576 : 65536;
  const renderer = new WebGLRenderer({
    canvas,
    context,
  });
  renderer.setClearColor(0x000000, 0);
  const geometry = new BufferGeometry();
  const weights = Array.from({ length: 5 }, (_, i) => Number(i === initial)),
    startWeights = weights.slice();
  const uniforms = {
    weights: { value: weights },
    scale: { value: new Vector2() },
    cursor: { value: new Vector2(3, 3) },
    ratio: { value: 1 },
    pixelsPerUnit: { value: 1 },
    time: { value: 0 },
    scatter: { value: 0 },
    strength: { value: 0 },
  };
  const material = new RawShaderMaterial({
    glslVersion: GLSL3,
    vertexShader: vertex,
    fragmentShader: fragment,
    uniforms,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const points = new Points(geometry, material);
  points.frustumCulled = false;
  const scene = new Scene(),
    camera = new Camera();
  scene.add(points);
  let target = initial,
    progress = 1,
    scatterStart = 0,
    clock = 0,
    last = 0,
    visible = false,
    paused = false,
    ready = false,
    dead = false,
    frame = 0;
  let quality = capacity,
    dpr = Math.min(devicePixelRatio || 1, compact ? 1.2 : 1.5);
  let sampleTime = 0,
    samples = 0,
    slowWindows = 0,
    armed = 0,
    movedAt = 0,
    nextFrame = 0;
  let idleTimer = 0,
    idleFrame = false;
  const goal = new Vector2(3, 3);
  const worker = new Worker(new URL('./sample.worker.ts', import.meta.url), { type: 'module' });
  function resize() {
    const width = canvas.clientWidth,
      height = canvas.clientHeight;
    if (!width || !height) return;
    const pixels = Math.min(width / 2.37, height / 1.96);
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    uniforms.scale.value.set((2 * pixels) / width, (2 * pixels) / height);
    uniforms.ratio.value = dpr;
    uniforms.pixelsPerUnit.value = pixels;
    if (ready && visible && !document.hidden) draw();
  }
  function draw() {
    renderer.render(scene, camera);
  }
  function animate(now: number) {
    frame = 0;
    if (dead || !ready || !visible || document.hidden) return;
    const elapsed = last ? (now - last) / 1000 : 0;
    // Cap high-refresh screens without dropping every other frame at 60 Hz.
    if (last && now < nextFrame - 1.4) {
      frame = requestAnimationFrame(animate);
      return;
    }
    nextFrame = nextFrame && now - nextFrame < 16.67 ? nextFrame + 1000 / 60 : now + 1000 / 60;
    last = now;
    const dt = Math.min(0.05, elapsed);
    clock += Math.min(0.15, elapsed);
    uniforms.time.value = clock;
    if (progress < 1) {
      progress = Math.min(1, progress + dt / 1.65);
      const u = progress * progress * (3 - 2 * progress);
      for (let i = 0; i < 5; i++) weights[i] = startWeights[i] * (1 - u) + (i === target ? u : 0);
      uniforms.scatter.value = scatterStart * (1 - u) + Math.sin(Math.PI * u);
    }
    const follow = 1 - Math.exp(-12 * dt);
    uniforms.cursor.value.lerp(goal, follow);
    uniforms.strength.value += (armed - uniforms.strength.value) * follow;
    draw();
    if (!idleFrame && elapsed > 0) {
      sampleTime += Math.min(elapsed, 0.25);
      samples++;
      if (sampleTime >= 0.65 && samples >= 4) {
        slowWindows = sampleTime / samples > 0.022 ? slowWindows + 1 : 0;
        samples = 0;
        sampleTime = 0;
        if (slowWindows >= 2 && (quality > 8192 || dpr > 1)) {
          quality = Math.max(8192, Math.floor(quality * 0.72));
          geometry.setDrawRange(0, quality);
          dpr = Math.max(1, dpr - 0.25);
          resize();
          slowWindows = 0;
        }
      }
    }
    idleFrame = false;
    if (paused) return;
    if (progress < 1 || (armed ? now - movedAt < 900 : uniforms.strength.value > 0.002)) {
      frame = requestAnimationFrame(animate);
    } else {
      // The specimen drifts gently between transitions. Sleep between ambient frames.
      idleTimer = window.setTimeout(() => {
        idleTimer = 0;
        idleFrame = true;
        frame = requestAnimationFrame(animate);
      }, 72);
    }
  }
  function sync() {
    clearTimeout(idleTimer);
    idleTimer = 0;
    idleFrame = false;
    cancelAnimationFrame(frame);
    frame = 0;
    last = 0;
    nextFrame = 0;
    samples = 0;
    sampleTime = 0;
    if (visible && !document.hidden && ready && !dead) frame = requestAnimationFrame(animate);
  }
  function select(index: number) {
    if (index === target) return;
    for (let i = 0; i < 5; i++) startWeights[i] = weights[i];
    target = index;
    progress = 0;
    scatterStart = uniforms.scatter.value;
    if (paused) snap();
    if (!frame) sync();
  }
  function snap() {
    progress = 1;
    weights.forEach((_, i) => (weights[i] = Number(i === target)));
    uniforms.scatter.value = 0;
  }
  function move(e: PointerEvent) {
    if (paused || e.pointerType === 'touch') return;
    const rect = canvas.getBoundingClientRect();
    goal.set(
      (((e.clientX - rect.left) / rect.width) * 2 - 1) / uniforms.scale.value.x,
      (1 - ((e.clientY - rect.top) / rect.height) * 2) / uniforms.scale.value.y,
    );
    if (!armed && uniforms.strength.value < 0.02) uniforms.cursor.value.copy(goal);
    armed = 1;
    movedAt = performance.now();
    if (!frame) sync();
  }
  function leave() {
    armed = 0;
    if (!frame && uniforms.strength.value > 0.002) sync();
  }
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  const size = new ResizeObserver(resize);
  function dispose() {
    if (dead) return;
    dead = true;
    clearTimeout(idleTimer);
    cancelAnimationFrame(frame);
    worker.terminate();
    size.disconnect();
    intersection.disconnect();
    document.removeEventListener('visibilitychange', sync);
    canvas.removeEventListener('pointermove', move);
    canvas.removeEventListener('pointerleave', leave);
    canvas.removeEventListener('webglcontextlost', lost);
    geometry.dispose();
    material.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }
  function lost() {
    seen(false);
    dispose();
  }
  canvas.addEventListener('webglcontextlost', lost);
  canvas.addEventListener('pointermove', move, { passive: true });
  canvas.addEventListener('pointerleave', leave);
  document.addEventListener('visibilitychange', sync);
  intersection.observe(canvas);
  size.observe(canvas);
  worker.onerror = () => {
    seen(false);
    dispose();
  };
  worker.onmessage = ({ data }: MessageEvent<Int16Array[]>) => {
    if (dead) return;
    ['position', 'battery', 'solar', 'lattice', 'model'].forEach((name, i) =>
      geometry.setAttribute(name, new BufferAttribute(data[i], 4, true)),
    );
    geometry.setDrawRange(0, quality);
    ready = true;
    resize();
    seen(true);
    sync();
  };
  worker.postMessage(capacity);
  return {
    select,
    pause(value: boolean) {
      paused = value;
      if (paused) {
        snap();
        armed = 0;
        uniforms.strength.value = 0;
      }
      sync();
    },
    dispose,
  };
}
