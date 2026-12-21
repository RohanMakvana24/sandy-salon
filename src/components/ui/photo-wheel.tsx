'use client';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ArrowLeft, ArrowRight, Pause, Play } from 'lucide-react';
import { useInView, useReducedMotion } from 'motion/react';
import { type ReactNode, useEffect, useRef, useState } from 'react';

gsap.registerPlugin(useGSAP);

export type WheelPhoto = { src: string; alt: string };

type Props = {
  items: WheelPhoto[];
  /** How far the photos travel along the curve per scroll: 1 moves them about as far as the page would have moved. */
  speed?: number;
  /** How fast the wheel turns on its own, as a share of the screen's width per second, in percent. 0 stops it. */
  drift?: number;
  /** What sits over the screen, like a heading at the top. The photos climb beside it on the right. */
  children?: ReactNode;
  className?: string;
};

/** One ring per layout: photo size, wheel radius and where the wheel's lowest point sits across, in units of the
 *  section's width; how many photos go round it; and the space below the lowest photo, in screen heights. */
type Ring = { show: string; size: number; radius: number; x: number; count: number; pad: number };
const RINGS: Ring[] = [
  // Phones: big photos on a wide, flat wheel centred under the text, lifted towards the middle of the tall screen.
  { show: 'block sm:hidden', size: 44, radius: 150, x: 50, count: 19, pad: 30 },
  // Tablets: a tighter wheel, low point a third of the way across, also lifted.
  { show: 'hidden sm:block lg:hidden', size: 28, radius: 120, x: 30, count: 24, pad: 28 },
  // Desktops, as the original: about a fifth of the width each, on a wheel about as wide as the screen, its lowest
  // point a fifth of the way across, so the strip dips on the left and climbs steeply on the right.
  { show: 'hidden lg:block', size: 19.5, radius: 103, x: 20, count: 29, pad: 8 },
];

// The opening: the wheel spins in by this much while each photo opens in turn.
const SPIN = 55;

export function PhotoWheel({ items, speed = 1, drift = 4, children, className = '' }: Props) {
  const section = useRef<HTMLElement>(null);
  const entered = useInView(section, { once: true, amount: 0.12 });
  const reduced = useReducedMotion();
  const [paused, setPaused] = useState(false);
  const [ring, setRing] = useState(RINGS[0]);
  const move = useRef((direction: number) => {});
  const resume = useRef(() => {});
  useEffect(() => {
    const resize = () => setRing(RINGS[window.innerWidth >= 1024 ? 2 : window.innerWidth >= 640 ? 1 : 0]);
    resize();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);
  const settings = useRef({ speed, drift, paused });
  // The running wheel reads the latest settings without restarting.
  useEffect(() => {
    settings.current = { speed, paused, drift: paused ? 0 : drift };
    resume.current();
  }, [speed, drift, paused]);

  useGSAP(
    () => {
      const box = section.current!;
      if (!entered || !items.length) return;
      const rotate = gsap.quickSetter(box.querySelector('[data-wheel]')!, 'rotation', 'deg');
      if (!reduced) {
        gsap.from(box.querySelector('h2')?.parentElement ?? box, {
          y: 28,
          opacity: 0,
          duration: 1.1,
          ease: 'power3.out',
        });
      }

      // Where the wheel is: the distance travelled along the rim in pixels (eased after the input), plus the opening
      // spin in degrees. Each wheel turns by the distance over its own radius, so every layout moves at the same pace.
      const travel = { now: 0, goal: 0 };
      const intro = { deg: reduced ? 0 : -SPIN };
      const render = () => {
        const W = box.clientWidth || 1;
        rotate(intro.deg + (travel.now / ((ring.radius / 100) * W)) * (180 / Math.PI));
      };

      // The turn on its own: a slow, steady drift along the rim, which way set by the last scroll (1 carries the photos
      // right to left, -1 back). Its speed eases, so starting, stopping on hover and changing direction all glide.
      let way = 1;
      let hovered = 0;
      let drifting = false; // from the end of the opening
      let visible = true;
      let pace = 0;

      // The loop: the drift moves the goal, and the wheel glides after the goal on a soft exponential ease. It runs
      // while the wheel is on screen and stops once nothing moves (drift off, or reduced motion, and settled).
      let running = false;
      let then = 0;
      const tick = () => {
        const now = performance.now();
        const dt = Math.min(0.05, (now - then) / 1000);
        then = now;
        const want =
          drifting && !hovered && !reduced ? (way * settings.current.drift * box.clientWidth) / 100 : 0;
        pace += (want - pace) * (1 - Math.exp(-dt * 2.2));
        travel.goal += pace * dt;
        travel.now += (travel.goal - travel.now) * (1 - Math.exp(-dt * 5));
        if (!visible || (want === 0 && Math.abs(pace) < 0.1 && Math.abs(travel.goal - travel.now) < 0.05)) {
          if (want === 0) pace = 0;
          travel.now = travel.goal;
          gsap.ticker.remove(tick);
          running = false;
        }
        render();
      };
      const wake = () => {
        if (running || !visible) return;
        running = true;
        then = performance.now();
        gsap.ticker.add(tick);
      };
      const push = (px: number) => {
        if (px !== 0) way = Math.sign(px);
        travel.goal += px * settings.current.speed;
        if (reduced) {
          travel.now = travel.goal;
          render();
          return;
        }
        wake();
      };

      resume.current = wake;
      move.current = (direction) => {
        const distance = (2 * Math.PI * ring.radius * box.clientWidth) / (100 * ring.count);
        travel.goal += direction * distance;
        if (reduced) {
          travel.now = travel.goal;
          render();
        } else wake();
      };

      // The opening: the wheel spins in, so the photos travel in from the right along the curve, while each photo on
      // show grows into place and its picture settles from a slight zoom, left to right.
      render();
      if (!reduced) {
        gsap.to(intro, { deg: 0, duration: 2.6, ease: 'power4.out', onUpdate: render });
        // The drift eases in as the opening settles.
        gsap.delayedCall(1.4, () => {
          drifting = true;
          wake();
        });
        gsap.utils.toArray<HTMLElement>('[data-frame]', box).forEach((frame) => {
          const angle = Number(frame.dataset.angle);
          const step = Number(frame.dataset.step);
          // The left end of the strip (about 30 degrees round) opens first, then each photo to its right.
          const order = Math.min(Math.max((30 - angle) / step, 0), 10);
          const delay = 0.15 + order * 0.08;
          gsap.fromTo(
            frame,
            { scale: 0.6, opacity: 0 },
            { scale: 1, opacity: 1, duration: 1.8, ease: 'power4.out', delay },
          );
          gsap.fromTo(
            frame.firstElementChild,
            { scale: 1.45 },
            { scale: 1, duration: 2.4, ease: 'power4.out', delay },
          );
        });
      }

      // Let vertical gestures continue to scroll the surrounding page.
      const onWheel = (e: WheelEvent) => {
        if (e.ctrlKey || reduced || settings.current.paused) return;
        const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? box.clientHeight : 1;
        push((e.deltaY + e.deltaX) * unit);
      };
      let lastX = 0;
      let lastY = 0;
      const onTouchStart = (e: TouchEvent) => {
        lastX = e.touches[0].clientX;
        lastY = e.touches[0].clientY;
      };
      const onTouchMove = (e: TouchEvent) => {
        const t = e.touches[0];
        if (e.touches.length === 1 && Math.abs(lastX - t.clientX) > Math.abs(lastY - t.clientY))
          push(lastX - t.clientX);
        lastX = t.clientX;
        lastY = t.clientY;
      };
      // Hovering a photo (or touching one) brings the wheel to a gentle stop; leaving it lets it drift on.
      const frames = gsap.utils.toArray<HTMLElement>('[data-frame]', box);
      const enter = () => {
        hovered++;
        wake();
      };
      const leave = () => {
        hovered = Math.max(0, hovered - 1);
        wake();
      };
      frames.forEach((f) => {
        f.addEventListener('pointerenter', enter);
        f.addEventListener('pointerleave', leave);
      });
      // Only while it's on screen.
      const io = new IntersectionObserver(([e]) => {
        visible = e.isIntersecting;
        if (visible) wake();
      });
      io.observe(box);
      const ro = new ResizeObserver(render);
      ro.observe(box);
      box.addEventListener('wheel', onWheel, { passive: true });
      box.addEventListener('touchstart', onTouchStart, { passive: true });
      box.addEventListener('touchmove', onTouchMove, { passive: true });
      return () => {
        gsap.ticker.remove(tick);
        resume.current = () => {};
        move.current = () => {};
        io.disconnect();
        ro.disconnect();
        frames.forEach((f) => {
          f.removeEventListener('pointerenter', enter);
          f.removeEventListener('pointerleave', leave);
        });
        box.removeEventListener('wheel', onWheel);
        box.removeEventListener('touchstart', onTouchStart);
        box.removeEventListener('touchmove', onTouchMove);
      };
    },
    { scope: section, dependencies: [items.length, entered, ring, reduced], revertOnUpdate: true },
  );

  if (!items.length) return null;
  const step = 360 / ring.count;
  const button =
    'grid size-11 place-items-center rounded-full border border-[#dbb77a]/60 text-[#dbb77a] hover:bg-[#dbb77a]/15 focus-visible:outline-2';
  return (
    <section
      id="barbers"
      aria-labelledby="barbers-title"
      ref={section}
      className={`relative h-svh min-h-[max(600px,46vw)] touch-pan-y touch-pinch-zoom overflow-hidden [container-type:inline-size] ${className}`}
    >
      {children}
      <div className="absolute bottom-[8svh] left-[6vw] z-10 flex gap-3 lg:bottom-auto lg:top-[calc(max(12svh,104px)+min(10vw,10rem)+2rem)]">
        <button className={button} type="button" aria-label="Previous photo" onClick={() => move.current(-1)}>
          <ArrowLeft size={18} />
        </button>
        {!reduced && drift !== 0 && (
          <button
            className={button}
            type="button"
            aria-label={paused ? 'Play photos' : 'Pause photos'}
            onClick={() => setPaused(!paused)}
          >
            {paused ? <Play size={16} /> : <Pause size={16} />}
          </button>
        )}
        <button className={button} type="button" aria-label="Next photo" onClick={() => move.current(1)}>
          <ArrowRight size={18} />
        </button>
      </div>
      {entered && (
        <div key={ring.show} className={`pointer-events-none absolute inset-0 ${ring.show}`}>
          {/* The wheel's centre, placed so its lowest photo sits a little above the bottom of the screen. */}
          <div
            data-wheel
            className="absolute"
            style={{
              left: `${ring.x}cqw`,
              bottom: `calc(${ring.pad}svh + ${ring.size / 2 + ring.radius}cqw)`,
            }}
          >
            {Array.from({ length: ring.count }, (_, i) => {
              // Round the wheel in order. Where the count leaves the last photo matching the first, it takes one from
              // the middle of the set instead, so it differs from both its neighbours.
              let k = i % items.length;
              if (i === ring.count - 1 && k === 0 && items.length > 2) k = Math.floor(items.length / 2);
              const it = items[k];
              // Only the first copy of each photo is announced; the rest repeat it round the wheel.
              const first = i < items.length;
              // The photo's place round the wheel, from -180 to 180 degrees, 0 at the bottom, negative to the right.
              const angle = -(((i * step + 180) % 360) - 180);
              return (
                <div
                  key={i}
                  className="absolute top-0 left-0 aspect-square origin-top-left"
                  style={{
                    width: `${ring.size}cqw`,
                    transform: `rotate(${(-i * step).toFixed(3)}deg) translateY(${ring.radius}cqw) translate(-50%, -50%)`,
                  }}
                >
                  <div
                    data-frame
                    data-angle={angle.toFixed(2)}
                    data-step={step.toFixed(3)}
                    className="pointer-events-auto size-full overflow-hidden bg-white/5"
                  >
                    <img
                      draggable={false}
                      src={it.src}
                      alt={first ? it.alt : ''}
                      aria-hidden={first ? undefined : true}
                      decoding="async"
                      className="size-full object-cover"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}

export default PhotoWheel;
