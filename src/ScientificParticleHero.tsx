import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowUpRight, Pause, Play } from 'lucide-react';
import { specimens } from './particleHero/specimens.ts';
import type { createParticleView } from './particleHero/renderer.ts';
import './ScientificParticleHero.css';

type ParticleView = ReturnType<typeof createParticleView>;

export function ScientificParticleHero({
  fields,
  children,
}: {
  fields: readonly { id: string }[];
  children: ReactNode;
}) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [live, setLive] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const view = useRef<ParticleView | null>(null);
  const choice = useRef(0),
    freeze = useRef(false);
  const specimen = specimens[index];
  useEffect(() => {
    const host = stage.current!;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } })
      .connection;
    let visible = false,
      generation = 0,
      starting = false,
      unavailable = false,
      context: WebGL2RenderingContext | null = null,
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
      if (motion.matches || connection?.saveData) {
        release();
        setLive(false);
        return;
      }
      if (!visible || starting || view.current || unavailable) return;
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
        if (!visible) {
          release();
          return;
        }
        canvas.setAttribute('aria-hidden', 'true');
        host.append(canvas);
        view.current = createParticleView(canvas, context, choice.current, (active) => {
          if (ticket === generation) {
            if (!active) unavailable = true;
            setLive(active);
          }
        });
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
      visible = entry.isIntersecting;
      void prepare();
    });
    observer.observe(host);
    motion.addEventListener('change', prepare);
    return () => {
      observer.disconnect();
      motion.removeEventListener('change', prepare);
      release();
    };
  }, []);
  function select(i: number) {
    choice.current = i;
    setIndex(i);
    view.current?.select(i);
  }
  function toggle() {
    freeze.current = !freeze.current;
    setPaused(freeze.current);
    view.current?.pause(freeze.current);
  }
  const local = fields.some((field) => field.id === specimen.field);
  return (
    <div className="scientific-hero theme-dark">
      <div className="sph-copy">{children}</div>
      <figure className="sph-instrument">
        <div className="sph-controls" role="group" aria-label="Select research category">
          {specimens.map((s, i) => (
            <button key={s.name} aria-pressed={i === index} onClick={() => select(i)}>
              {s.category}
            </button>
          ))}
        </div>
        <div className="sph-plate" ref={stage} data-live={live}>
          {!live && (
            <img src={'/images/particle-hero/' + specimen.name.toLowerCase() + '.webp'} alt="" />
          )}
          <svg key={index} className="sph-note" aria-hidden="true" viewBox="-118.5 -98 237 196">
            <path d={'M' + specimen.anchor.join(' ') + ' L' + specimen.end.join(' ') + ' h7'} />
            <circle cx={specimen.anchor[0]} cy={specimen.anchor[1]} r="1.1" />
            <text x={specimen.end[0] + 9} y={specimen.end[1] + 1.6}>
              {specimen.annotation}
            </text>
          </svg>
        </div>
        <figcaption className="sph-caption">
          <div aria-live="polite" aria-atomic="true">
            <strong>{specimen.title}</strong>
            <span>{specimen.detail}</span>
          </div>
          <div className="sph-links">
            <a href={local ? '#frontier?field=' + specimen.field : specimen.fallback}>
              {specimen.area} <ArrowUpRight size={14} />
            </a>
            {live && (
              <button
                className="sph-motion"
                aria-label={paused ? 'Resume particle motion' : 'Pause particle motion'}
                onClick={toggle}
              >
                {paused ? <Play size={14} /> : <Pause size={14} />}
              </button>
            )}
          </div>
        </figcaption>
      </figure>
    </div>
  );
}
