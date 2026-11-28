import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import type { Field } from '../shared/types.ts';
import { specimens } from './particleHero/specimens.ts';
import type { createParticleView } from './particleHero/renderer.ts';
import './ScientificParticleHero.css';

type ParticleView = ReturnType<typeof createParticleView>;
const cycleMs = 5200;

export function ScientificParticleHero({
  fields,
  children,
}: {
  fields: readonly Field[];
  children: (field: Field | undefined) => ReactNode;
}) {
  const subjects = specimens.flatMap((specimen, index) => {
    const field = fields.find((f) => f.id === specimen.field);
    return field ? [{ index, field, specimen }] : [];
  });
  return subjects.length ? (
    <Sequence subjects={subjects}>{children}</Sequence>
  ) : (
    <div className="scientific-hero theme-dark">{children(undefined)}</div>
  );
}

type Subject = { index: number; field: Field; specimen: (typeof specimens)[number] };

function Sequence({
  subjects,
  children,
}: {
  subjects: Subject[];
  children: (field: Field) => ReactNode;
}) {
  const [selection, setSelection] = useState({ index: subjects[0].index });
  const active = subjects.find((s) => s.index === selection.index) ?? subjects[0];
  const current = subjects.indexOf(active);
  const next = subjects[(current + 1) % subjects.length].index;
  const previous = subjects[(current + subjects.length - 1) % subjects.length].index;
  const hero = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const [live, setLive] = useState(false);
  const [motionAllowed, setMotionAllowed] = useState(false);
  const [visible, setVisible] = useState(false);
  const [pageVisible, setPageVisible] = useState(!document.hidden);
  const [linkHovered, setLinkHovered] = useState(false);
  const [linkFocused, setLinkFocused] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const view = useRef<ParticleView | null>(null);
  const choice = useRef(active.index),
    freeze = useRef(paused);

  useEffect(() => {
    choice.current = active.index;
    view.current?.select(active.index);
  }, [active.index]);
  useEffect(() => {
    freeze.current = paused;
    view.current?.pause(paused);
  }, [paused]);

  useEffect(() => {
    if (
      !motionAllowed ||
      !visible ||
      !pageVisible ||
      paused ||
      linkHovered ||
      linkFocused ||
      active.index === next
    )
      return;
    const timer = window.setTimeout(() => setSelection({ index: next }), cycleMs);
    return () => window.clearTimeout(timer);
  }, [
    motionAllowed,
    visible,
    pageVisible,
    paused,
    linkHovered,
    linkFocused,
    selection,
    active.index,
    next,
  ]);

  useEffect(() => {
    const host = stage.current!;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } })
      .connection;
    let inView = false,
      generation = 0,
      starting = false,
      unavailable = false;
    let context: WebGL2RenderingContext | null = null,
      canvas: HTMLCanvasElement | undefined;
    function release() {
      generation++;
      starting = false;
      if (view.current) view.current.dispose();
      else context?.getExtension('WEBGL_lose_context')?.loseContext();
      context = null;
      view.current = null;
      canvas?.remove();
      canvas = undefined;
    }
    async function prepare() {
      const allowed = !motion.matches && !connection?.saveData;
      setMotionAllowed(allowed);
      if (!allowed) {
        release();
        setLive(false);
        return;
      }
      if (document.hidden || !inView || starting || view.current || unavailable) return;
      starting = true;
      const ticket = ++generation;
      try {
        canvas = document.createElement('canvas');
        context = canvas.getContext('webgl2', {
          alpha: true,
          antialias: false,
          depth: false,
          stencil: false,
          powerPreference: 'low-power',
        });
        if (!context) {
          unavailable = true;
          return;
        }
        const { createParticleView } = await import('./particleHero/renderer.ts');
        if (generation !== ticket) return;
        if (!inView || document.hidden) {
          release();
          return;
        }
        canvas.setAttribute('aria-hidden', 'true');
        host.append(canvas);
        view.current = createParticleView(
          canvas,
          context,
          hero.current!,
          choice.current,
          (active) => {
            if (ticket === generation) {
              if (!active) unavailable = true;
              setLive(active);
            }
          },
        );
        view.current.pause(freeze.current);
      } catch {
        if (ticket === generation) {
          unavailable = true;
          release();
          setLive(false);
        }
      } finally {
        if (ticket === generation) starting = false;
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      setVisible(inView);
      void prepare();
    });
    function visibility() {
      setPageVisible(!document.hidden);
      void prepare();
    }
    observer.observe(host);
    motion.addEventListener('change', prepare);
    document.addEventListener('visibilitychange', visibility);
    return () => {
      observer.disconnect();
      motion.removeEventListener('change', prepare);
      document.removeEventListener('visibilitychange', visibility);
      release();
    };
  }, []);

  return (
    <div className="scientific-hero theme-dark" ref={hero}>
      <div
        className="sph-copy"
        onPointerOver={(e) =>
          setLinkHovered((e.target as Element).closest('a[href^="#frontier?"]') !== null)
        }
        onPointerLeave={() => setLinkHovered(false)}
        onFocusCapture={(e) => setLinkFocused(e.target.matches('a[href^="#frontier?"]'))}
        onBlurCapture={() => setLinkFocused(false)}
      >
        {children(active.field)}
      </div>
      <figure className="sph-instrument">
        <div
          className="sph-plate"
          role="img"
          aria-label={active.specimen.description}
          ref={stage}
          data-live={live}
        >
          {!live && (
            <Poster
              key={motionAllowed && !paused ? 'motion' : 'still'}
              image={active.specimen.image}
              animate={motionAllowed && !paused}
            />
          )}
        </div>
        <div className="sph-playback" role="group" aria-label="Research field playback">
          {subjects.length > 1 && (
            <button
              type="button"
              aria-label="Previous research field"
              onClick={() => setSelection({ index: previous })}
            >
              <ChevronLeft size={16} />
            </button>
          )}
          {motionAllowed && (
            <button
              type="button"
              aria-label={paused ? 'Resume field rotation' : 'Pause field rotation'}
              onClick={() => setPaused((v) => !v)}
            >
              {paused ? <Play size={13} /> : <Pause size={13} />}
            </button>
          )}
          {subjects.length > 1 && (
            <button
              type="button"
              aria-label="Next research field"
              onClick={() => setSelection({ index: next })}
            >
              <ChevronRight size={16} />
            </button>
          )}
        </div>
      </figure>
    </div>
  );
}

function Poster({ image, animate }: { image: string; animate: boolean }) {
  const [previous, setPrevious] = useState(image);
  const [loaded, setLoaded] = useState('');
  const path = (name: string) => '/images/particle-hero/' + name + '.webp';
  if (!animate) return <img src={path(image)} alt="" />;
  return (
    <>
      <img src={path(previous)} alt="" />
      {previous !== image && (
        <img
          key={image}
          src={path(image)}
          alt=""
          className={'sph-incoming' + (loaded === image ? ' sph-loaded' : '')}
          onLoad={() => setLoaded(image)}
          onAnimationEnd={() => setPrevious(image)}
        />
      )}
    </>
  );
}
