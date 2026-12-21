import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import {
  DEFAULT_PORTFOLIO_ITEMS,
  GALLERY_SECTION_COPY as COPY,
  GalleryPortfolioItem,
} from '../utils/galleryConfig';
import { stationProgress, type HallPose } from '../utils/hallWalk';
import { scrollToTarget } from '../utils/smoothScroll';
import { GalleryGrid } from './GalleryGrid';
import { GalleryLightbox } from './GalleryLightbox';
import { HallWalkStage } from './portfolio-3d/HallWalkStage';
import './gallery-wall.css';

gsap.registerPlugin(ScrollTrigger);

export interface PortfolioGalleryProps {
  portfolioItems?: readonly GalleryPortfolioItem[];
}

/** Time the walk takes to close most of the gap to the scroll position. */
const GLIDE_MS = 150;

const ignore = () => {};
const fade = (value: number, from: number, to: number) =>
  Math.min(1, Math.max(0, (value - from) / (to - from)));

/** Scrolling walks the visitor through a full-screen hall, stopping at every look. */
export function PortfolioGallery({ portfolioItems: items = DEFAULT_PORTFOLIO_ITEMS }: PortfolioGalleryProps) {
  const section = useRef<HTMLElement>(null);
  const intro = useRef<HTMLDivElement>(null);
  const caption = useRef<HTMLDivElement>(null);
  const draw = useRef<((progress: number) => void) | null>(null);
  const progress = useRef(0);
  const reduced = Boolean(useReducedMotion());
  const [near, setNear] = useState(false);
  const [flat, setFlat] = useState(false);
  const [active, setActive] = useState(0);
  const [facing, setFacing] = useState(false);
  const [openItem, setOpenItem] = useState<GalleryPortfolioItem | null>(null);

  // Build the hall shortly before it is needed.
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setNear(true);
      observer.disconnect();
    }, { rootMargin: '120% 0px' });
    observer.observe(section.current!);
    return () => observer.disconnect();
  }, []);

  const paint = useCallback(() => {
    let p = progress.current;
    if (reduced && p > 0.03) {
      // No camera travel: cut straight to the closest look.
      const stops = items.map((_, i) => stationProgress(i, items.length));
      p = stops.reduce((best, stop) => (Math.abs(stop - p) < Math.abs(best - p) ? stop : best));
    } else if (reduced) p = 0;
    const heading = 1 - fade(p, 0.015, 0.06);
    intro.current!.style.opacity = String(heading);
    intro.current!.style.transform = `translateY(${(heading - 1) * 40}px)`;
    draw.current?.(p);
  }, [items, reduced]);

  useLayoutEffect(() => {
    if (flat) return;
    let goal = 0;
    let moving = false;
    // The walk glides after the scroll at the same rate on every screen, and rests once it catches up.
    const glide = (_time: number, delta: number) => {
      const left = goal - progress.current;
      if (Math.abs(left) < 0.00002) {
        progress.current = goal;
        moving = false;
        gsap.ticker.remove(glide);
      } else {
        progress.current += left * (1 - Math.exp(-Math.min(delta, 50) / GLIDE_MS));
      }
      paint();
    };
    const follow = (self: ScrollTrigger) => {
      goal = self.progress;
      if (reduced) {
        progress.current = goal;
        paint();
      } else if (!moving) {
        moving = true;
        gsap.ticker.add(glide);
      }
    };
    const trigger = ScrollTrigger.create({
      trigger: section.current,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: follow,
      onRefresh: follow,
    });
    paint();
    return () => {
      trigger.kill();
      gsap.ticker.remove(glide);
    };
  }, [flat, paint, reduced]);

  // The stage mounts after the scroll position is known.
  useEffect(() => {
    if (near && !flat) paint();
  }, [near, flat, paint]);

  const handlePose = useCallback((pose: HallPose) => {
    const shown = fade(pose.focus, 0.82, 0.99);
    caption.current!.style.opacity = String(shown);
    caption.current!.style.transform = `translateY(${(1 - shown) * 24}px)`;
    setActive(pose.index);
    setFacing(shown > 0.5);
  }, []);

  const walkTo = (index: number) => {
    const el = section.current!;
    const length = el.offsetHeight - el.querySelector<HTMLElement>('.hall-view')!.offsetHeight;
    const top = el.getBoundingClientRect().top + window.scrollY;
    scrollToTarget(top + stationProgress(index, items.length) * length, {
      offset: 0,
      duration: 1.6 + Math.min(5, Math.abs(index - active)) * 0.35,
      easing: (t) => (1 - Math.cos(Math.PI * t)) / 2,
      immediate: reduced,
    });
  };

  const turn = useCallback((by: number) => {
    setOpenItem((current) => {
      if (!current) return current;
      const at = items.findIndex((item) => item.id === current.id);
      return items[(at + by + items.length) % items.length];
    });
  }, [items]);
  const next = useCallback(() => turn(1), [turn]);
  const previous = useCallback(() => turn(-1), [turn]);
  const close = useCallback(() => setOpenItem(null), []);

  const look = items[active];
  const heading = (
    <>
      <p className="hall-eyebrow" data-testid="gallery-eyebrow">{COPY.eyebrow}</p>
      <h2 id="gallery-title" data-testid="gallery-headline">
        {COPY.headlineLine1} <span>{COPY.headlineLine2}</span>
      </h2>
      <p data-testid="gallery-supporting-description">{COPY.supportingDescription}</p>
    </>
  );

  return (
    <section
      id={COPY.sectionId}
      ref={section}
      data-testid="portfolio-gallery-section"
      aria-labelledby="gallery-title"
      className={flat ? 'hall hall-flat' : 'hall'}
    >
      {flat ? (
        <>
          <div className="hall-intro">{heading}</div>
          <GalleryGrid items={items} onOpenLightbox={setOpenItem}
            onCursorMove={ignore} onCursorEnter={ignore} onCursorLeave={ignore} />
        </>
      ) : (
        <div className="hall-view">
          {near && (
            <HallWalkStage items={items} drawRef={draw} onPose={handlePose}
              onOpen={setOpenItem} onUnavailable={() => setFlat(true)} />
          )}
          <div ref={intro} className="hall-intro">{heading}</div>

          <div ref={caption} className="hall-caption" style={{ opacity: 0 }} inert={!facing}>
            <p className="hall-number">{look.number}</p>
            <h3>{look.title}</h3>
            <p>{look.description}</p>
            <button type="button" onClick={() => setOpenItem(look)}>
              Open the look <ArrowUpRight size={19} aria-hidden />
            </button>
          </div>

          <nav className="hall-stops" aria-label="Looks in the gallery">
            {items.map((item, i) => (
              <button key={item.id} type="button" aria-label={item.title}
                aria-current={i === active && facing ? 'true' : undefined} onClick={() => walkTo(i)}>
                <b>{item.number}</b> <span>{item.title}</span>
              </button>
            ))}
          </nav>
        </div>
      )}

      <GalleryLightbox item={openItem} items={items} isOpen={Boolean(openItem)}
        onClose={close} onNext={next} onPrev={previous} />
    </section>
  );
}
