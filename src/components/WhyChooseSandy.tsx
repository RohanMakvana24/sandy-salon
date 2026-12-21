import { useLayoutEffect, useRef, type CSSProperties } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  DIFFERENCE_SECTION_COPY as COPY,
  EDITORIAL_FEATURE_ROWS,
  EditorialFeatureRowItem,
} from '../utils/differenceConfig';
import './difference.css';

gsap.registerPlugin(ScrollTrigger);

export interface WhyChooseSandyProps {
  /** Optional custom principles; the sheet is designed for four strips. */
  items?: readonly EditorialFeatureRowItem[];
}

const SNIPS = 5;

/** The headline is printed across the cut line, so every piece carries its own slice. */
function PrintedHeadline() {
  const words = COPY.headlineLine1.split(' ');
  return (
    <div className="cut-print" aria-hidden="true">
      <span>{words.slice(0, 2).join(' ')}</span> <span>{words.slice(2).join(' ')}</span>
    </div>
  );
}

export function WhyChooseSandy({ items = EDITORIAL_FEATURE_ROWS }: WhyChooseSandyProps) {
  const sectionRef = useRef<HTMLElement>(null);

  // Layout effect: the sheet must be in its starting state before first paint.
  useLayoutEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const stage = section.querySelector<HTMLElement>('.cut-stage')!;
    const mm = gsap.matchMedia();

    mm.add(
      {
        rows: '(max-width: 767px)',
        columns: '(min-width: 768px)',
        // Must match the pinned media query in difference.css.
        pinned:
          '(min-width: 768px) and (min-height: 600px) and (prefers-reduced-motion: no-preference), (min-height: 620px) and (prefers-reduced-motion: no-preference)',
      },
      (context) => {
        const { rows, pinned } = context.conditions as Record<string, boolean>;
        const cut = { p: 0 };
        const drawCut = () => {
          stage.style.setProperty('--p', String(cut.p));
          const angle = 1.5 + 11 * Math.abs(Math.cos(cut.p * Math.PI * SNIPS));
          stage.style.setProperty('--open', `${angle}deg`);
        };
        drawCut();
        gsap.set('.cut-statement', { autoAlpha: 0 });

        const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
        tl.to(cut, { p: 1, duration: 0.42, onUpdate: drawCut }, 0.03)
          .to('.cut-top', { yPercent: -135, rotation: -4, duration: 0.24, ease: 'power2.in' }, 0.43)
          // Kept out of the slit until the sheet is cut right through.
          .set('.cut-statement', { autoAlpha: 1 }, 0.45)
          .fromTo(
            '.cut-statement',
            { yPercent: 24 },
            { yPercent: 0, duration: 0.26, ease: 'power2.out' },
            0.46
          )
          // The strips take over from the whole sheet behind them.
          .set('.cut-backing', { autoAlpha: 0 }, 0.469)
          .to(
            '.cut-strip',
            {
              x: (i: number) => (rows ? (i % 2 ? 6 : -6) : (i - 1.5) * 9),
              y: (i: number) => (rows ? i * 3 : stage.offsetHeight * (0.02 + i * 0.03)),
              rotation: (i: number) => (rows ? 0 : [-0.5, 0.4, -0.3, 0.6][i % 4]),
              duration: 0.24,
              stagger: 0.03,
              ease: 'power2.inOut',
            },
            0.47
          )
          .to({}, { duration: 0.18 });

        if (!pinned) {
          tl.progress(1);
          return;
        }
        ScrollTrigger.create({
          trigger: section,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.4,
          animation: tl,
          invalidateOnRefresh: true,
        });
      },
      section
    );

    return () => mm.revert();
  }, []);

  return (
    <section
      id={COPY.sectionId}
      ref={sectionRef}
      data-testid="difference-section"
      aria-labelledby="difference-title"
      className="cut"
    >
      <span id="about" aria-hidden="true" className="absolute top-0 left-0" />
      <h2 id="difference-title" className="sr-only" data-testid="difference-headline">
        {COPY.headlineLine1} {COPY.headlineLine2}
      </h2>

      <div className="cut-stage">
        <div className="cut-reveal">
          <p className="cut-eyebrow" data-testid="difference-eyebrow">{COPY.eyebrow}</p>
          <div className="cut-statement">
            <span aria-hidden="true">{COPY.headlineLine2}</span>
            <p data-testid="difference-supporting-description">
              &ldquo;{COPY.supportingDescription}&rdquo;
            </p>
          </div>
        </div>

        {/* Uncut sheet behind the strips, so no seams show before they part. */}
        <div className="cut-backing" aria-hidden="true">
          <PrintedHeadline />
        </div>

        {items.map((item, i) => (
          <article
            key={item.id}
            className="cut-strip"
            data-testid={`feature-row-${item.number}`}
            style={{ '--i': i } as CSSProperties}
          >
            <PrintedHeadline />
            <div className="cut-copy">
              <span className="cut-number" aria-hidden="true">{item.number}</span>
              <h3>{item.title}</h3>
              <p>{item.description}</p>
            </div>
          </article>
        ))}

        <div className="cut-top" aria-hidden="true">
          <p className="cut-eyebrow">{COPY.eyebrow}</p>
          <PrintedHeadline />
        </div>

        <div className="cut-guide" aria-hidden="true" />
        <div className="cut-scissors" aria-hidden="true">
          {['blade-bottom', 'blade-top', 'screw'].map((part) => (
            <img key={part} className={part} src={`/assets/shears/${part}.webp`} alt="" width={1408} height={608} />
          ))}
        </div>
      </div>
    </section>
  );
}
