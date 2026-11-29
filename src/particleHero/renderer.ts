import {
  BufferGeometry,
  BufferAttribute,
  Points,
  RawShaderMaterial,
  WebGLRenderer,
  Scene,
  Camera,
  Euler,
  Matrix4,
  Vector2,
  GLSL3,
} from 'three';
import vertex from './points.vert?raw';
import fragment from './points.frag?raw';

export function createParticleView(
  canvas: HTMLCanvasElement,
  context: WebGL2RenderingContext,
  hero: HTMLElement,
  initial: number,
  seen: (live: boolean) => void,
) {
  const compact = canvas.clientWidth < 480 || (navigator.hardwareConcurrency || 4) <= 4;
  const capacity = compact ? 24576 : 65536;
  const renderer = new WebGLRenderer({ canvas, context });
  renderer.setClearColor(0, 0);
  const geometry = new BufferGeometry();
  const weights = Array.from({ length: 5 }, (_, i) => Number(i === initial)),
    startWeights = weights.slice();
  const uniforms = {
    weights: { value: weights },
    scale: { value: new Vector2() },
    cursor: { value: new Vector2(3, 3) },
    wake: { value: new Vector2() },
    viewport: { value: new Vector2() },
    viewRotation: { value: new Matrix4() },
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
  const worker = new Worker(new URL('./sample.worker.ts', import.meta.url), { type: 'module' });
  const ratio = Math.min(devicePixelRatio || 1, compact ? 1.2 : 1.5);
  renderer.setPixelRatio(ratio);
  uniforms.ratio.value = ratio;
  const look = new Vector2(),
    lookTarget = new Vector2(),
    lensTarget = new Vector2(3, 3),
    wakeTail = new Vector2(3, 3),
    pointer = new Vector2();
  const angles = new Euler(0, 0, 0, 'YXZ');
  let lensActive = false,
    pointerInside = false,
    pointerDirty = false,
    visible = false,
    paused = false,
    ready = false,
    disposed = false;
  let frame = 0,
    last = 0,
    nextFrame = 0,
    interval = 1000 / 60,
    clock = 0;
  let target = initial,
    progress = 1,
    scatterStart = 0;
  let count = capacity,
    targetCount = capacity,
    windowSeconds = 0,
    samples = 0,
    slowWindows = 0;
  function draw() {
    renderer.render(scene, camera);
  }
  function resize() {
    const width = canvas.clientWidth,
      height = canvas.clientHeight;
    if (!width || !height) return;
    const pixels = Math.min(width / 2.1, height / 1.77);
    renderer.setSize(width, height, false);
    renderer.getDrawingBufferSize(uniforms.viewport.value);
    uniforms.scale.value.set((2 * pixels) / width, (2 * pixels) / height);
    uniforms.pixelsPerUnit.value = pixels;
    pointerDirty = pointerInside;
    if (ready && visible && !document.hidden) draw();
  }
  function morph(dt: number) {
    if (progress >= 1) return;
    progress = Math.min(1, progress + dt / 1.95);
    const u = progress * progress * progress * (progress * (6 * progress - 15) + 10);
    for (let i = 0; i < weights.length; i++)
      weights[i] = startWeights[i] * (1 - u) + (i === target ? u : 0);
    uniforms.scatter.value = scatterStart * (1 - u) + Math.sin(Math.PI * u);
  }
  function adapt(elapsed: number, dt: number) {
    if (elapsed > 0 && interval < 30) {
      windowSeconds += Math.min(elapsed, 0.25);
      samples++;
      if (windowSeconds >= 0.85 && samples >= 4) {
        slowWindows = windowSeconds / samples > 0.023 ? slowWindows + 1 : 0;
        samples = 0;
        windowSeconds = 0;
        if (slowWindows >= 2) {
          if (targetCount > 8192) targetCount = Math.max(8192, Math.round(targetCount * 0.74));
          else interval = 1000 / 30;
          slowWindows = 0;
        }
      }
    }
    if (count !== targetCount) {
      // Thin a slow scene over several frames without resizing its backing store.
      count = Math.max(
        targetCount,
        count - Math.ceil((count - targetCount) * (1 - Math.exp(-3 * dt))),
      );
      geometry.setDrawRange(0, count);
    }
  }
  function animate(now: number) {
    frame = 0;
    if (disposed || !ready || !visible || document.hidden || paused) return;
    if (!last || now >= nextFrame - 1.4) {
      const elapsed = last ? (now - last) / 1000 : 0;
      const dt = Math.min(elapsed, 0.08);
      nextFrame = nextFrame && now - nextFrame < interval ? nextFrame + interval : now + interval;
      last = now;
      clock += dt;
      uniforms.time.value = clock;
      morph(dt);
      if (pointerDirty) projectPointer();
      const follow = 1 - Math.exp(-8 * dt);
      look.lerp(lookTarget, follow);
      angles.set(
        0.13 * Math.sin(0.31 * clock) + 0.29 * look.y,
        0.34 * Math.sin(0.39 * clock) - 0.56 * look.x,
        0.025 * Math.sin(0.23 * clock),
        'YXZ',
      );
      uniforms.viewRotation.value.makeRotationFromEuler(angles);
      uniforms.cursor.value.lerp(lensTarget, 1 - Math.exp(-16 * dt));
      wakeTail.lerp(uniforms.cursor.value, 1 - Math.exp(-10 * dt));
      uniforms.wake.value
        .subVectors(uniforms.cursor.value, wakeTail)
        .clampLength(0, 34 / uniforms.pixelsPerUnit.value);
      uniforms.strength.value +=
        (Number(lensActive) - uniforms.strength.value) * (1 - Math.exp(-12 * dt));
      adapt(elapsed, dt);
      draw();
    }
    frame = requestAnimationFrame(animate);
  }
  function sync() {
    cancelAnimationFrame(frame);
    frame = 0;
    last = 0;
    nextFrame = 0;
    samples = 0;
    windowSeconds = 0;
    if (!visible || document.hidden || !ready || disposed) return;
    if (paused) draw();
    else frame = requestAnimationFrame(animate);
  }
  function select(index: number) {
    if (index === target) return;
    for (let i = 0; i < weights.length; i++) startWeights[i] = weights[i];
    target = index;
    progress = 0;
    scatterStart = uniforms.scatter.value;
    if (paused) {
      progress = 1;
      weights.forEach((_, i) => (weights[i] = Number(i === target)));
      uniforms.scatter.value = 0;
      sync();
    }
  }
  function projectPointer() {
    pointerDirty = false;
    const bounds = hero.getBoundingClientRect(),
      plate = canvas.getBoundingClientRect();
    if (!bounds.width || !plate.width) return;
    lookTarget
      .set(
        (2 * (pointer.x - bounds.left)) / bounds.width - 1,
        1 - (2 * (pointer.y - bounds.top)) / bounds.height,
      )
      .clampScalar(-1, 1);
    const x = (2 * (pointer.x - plate.left)) / plate.width - 1,
      y = 1 - (2 * (pointer.y - plate.top)) / plate.height;
    const inside = Math.abs(x) <= 1 && Math.abs(y) <= 1;
    if (inside) {
      lensTarget.set(x / uniforms.scale.value.x, y / uniforms.scale.value.y);
      if (!lensActive && uniforms.strength.value < 0.02) {
        uniforms.cursor.value.copy(lensTarget);
        wakeTail.copy(lensTarget);
      }
    }
    lensActive = inside;
  }
  function move(event: PointerEvent) {
    if (paused || event.pointerType === 'touch' || !visible) return;
    pointer.set(event.clientX, event.clientY);
    pointerInside = pointerDirty = true;
  }
  function leave() {
    pointerInside = pointerDirty = false;
    lensActive = false;
    lookTarget.set(0, 0);
  }
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (!visible) leave();
    sync();
  });
  const size = new ResizeObserver(resize);
  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(frame);
    worker.terminate();
    size.disconnect();
    intersection.disconnect();
    document.removeEventListener('visibilitychange', sync);
    hero.removeEventListener('pointermove', move);
    hero.removeEventListener('pointerleave', leave);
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
  hero.addEventListener('pointermove', move, { passive: true });
  hero.addEventListener('pointerleave', leave);
  document.addEventListener('visibilitychange', sync);
  intersection.observe(canvas);
  size.observe(canvas);
  worker.onerror = () => {
    seen(false);
    dispose();
  };
  worker.onmessage = ({ data }: MessageEvent<Int16Array[]>) => {
    if (disposed) return;
    ['position', 'battery', 'solar', 'lattice', 'model'].forEach((name, i) =>
      geometry.setAttribute(name, new BufferAttribute(data[i], 4, true)),
    );
    geometry.setDrawRange(0, count);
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
      sync();
    },
    dispose,
  };
}
