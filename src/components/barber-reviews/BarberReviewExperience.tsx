import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown } from 'lucide-react';
import {
  DEFAULT_TESTIMONIALS,
  TESTIMONIALS_SECTION_COPY,
  TestimonialItem,
} from '../../utils/testimonialsConfig';
import {
  computeReviewCardTransform,
  getActiveStage,
  getActiveStoryState,
  smoothstep,
} from '../../utils/barberReviewChoreography';
import { FloatingReviewCard } from './FloatingReviewCard';
import { ReviewFinalCTA } from './ReviewFinalCTA';
import { MobileReviewFallback } from './MobileReviewFallback';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

const LazyBarberReviewCanvas = React.lazy(() => import('./BarberReviewCanvas'));

const STAGE_MILESTONES = [
  { id: 'reveal', label: '01 Reveal' },
  { id: 'rotation', label: '02 Chair' },
  { id: 'orbit', label: '03 Orbit' },
  { id: 'stories', label: '04 Stories' },
  { id: 'zoomOut', label: '05 Frame' },
  { id: 'finalCta', label: '06 Reserve' },
] as const;

export interface BarberReviewExperienceProps {
  testimonials?: readonly TestimonialItem[];
  onBookAppointment: () => void;
}

function detectWebGLSupport(): { supported: boolean; isSoftwareGl: boolean } {
  if (typeof window === 'undefined') {
    return { supported: true, isSoftwareGl: false };
  }
  try {
    const probeCanvas = document.createElement('canvas');
    const gl =
      probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) {
      return { supported: false, isSoftwareGl: false };
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    const isSoftwareGl =
      /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return { supported: true, isSoftwareGl };
  } catch {
    return { supported: false, isSoftwareGl: false };
  }
}

export const BarberReviewExperience: React.FC<BarberReviewExperienceProps> = ({
  testimonials = DEFAULT_TESTIMONIALS,
  onBookAppointment,
}) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const headingOverlayRef = useRef<HTMLDivElement | null>(null);
  const compactKickerRef = useRef<HTMLDivElement | null>(null);
  const scrollHintRef = useRef<HTMLDivElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const scrollProgressRef = useRef<number>(0);
  const cardElementsRef = useRef<(HTMLDivElement | null)[]>([]);

  const [webglState, setWebglState] = useState<{
    supported: boolean;
    isSoftwareGl: boolean;
  }>(() => detectWebGLSupport());
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [isInViewport, setIsInViewport] = useState<boolean>(false);
  const [hasEnteredViewport, setHasEnteredViewport] = useState<boolean>(false);
  const [isTabVisible, setIsTabVisible] = useState<boolean>(() =>
    typeof document !== 'undefined' ? !document.hidden : true
  );
  const [activeStageId, setActiveStageId] = useState<string>('reveal');
  const [stageLabel, setStageLabel] = useState<string>('01 · Reveal');
  const [storyCounterText, setStoryCounterText] = useState<string | null>(null);
  const [ctaVisible, setCtaVisible] = useState<boolean>(false);
  const [ctaOpacity, setCtaOpacity] = useState<number>(0);

  const visibleTestimonials = testimonials.slice(0, 6);

  // Responsive & reduced-motion listeners
  useEffect(() => {
    const mqMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleMotion = () => setPrefersReducedMotion(mqMotion.matches);
    mqMotion.addEventListener('change', handleMotion);

    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    window.addEventListener('resize', handleResize, { passive: true });

    const handleVisibility = () => {
      setIsTabVisible(!document.hidden);
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      mqMotion.removeEventListener('change', handleMotion);
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  // Viewport observer for lazy mounting & pausing 3D loop offscreen
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        const intersecting = entry.isIntersecting;
        setIsInViewport(intersecting);
        if (intersecting) {
          setHasEnteredViewport(true);
        }
      },
      { rootMargin: '250px 0px 250px 0px', threshold: 0 }
    );
    observer.observe(el);

    return () => observer.disconnect();
  }, []);

  // Imperative DOM synchronization driven by normalized scroll progress [0..1]
  const applyScrollOverlays = useCallback(
    (progress: number) => {
      scrollProgressRef.current = progress;

      // Heading Reveal (Stage 01: fade in 0..0.11, visible until 0.24, gracefully recede 0.24..0.34)
      if (headingOverlayRef.current) {
        const introIn = smoothstep(0.0, 0.11, progress);
        const introOut = smoothstep(0.24, 0.34, progress);
        const headingAlpha = (0.35 + 0.65 * introIn) * (1 - introOut);
        const headingY = (1 - introIn) * 14 - introOut * 28;
        headingOverlayRef.current.style.opacity = headingAlpha.toFixed(3);
        headingOverlayRef.current.style.transform = `translate3d(0, ${headingY.toFixed(
          1
        )}px, 0)`;
      }

      // Compact Top-Left Editorial Anchor during Stages 02-05
      if (compactKickerRef.current) {
        const kickerIn = smoothstep(0.28, 0.36, progress);
        const kickerOut = smoothstep(0.86, 0.94, progress);
        const kickerAlpha = kickerIn * (1 - kickerOut);
        compactKickerRef.current.style.opacity = kickerAlpha.toFixed(3);
      }

      // Subtle Initial Scroll Cue during Stage 01
      if (scrollHintRef.current) {
        const hintAlpha = 1 - smoothstep(0.02, 0.1, progress);
        scrollHintRef.current.style.opacity = hintAlpha.toFixed(3);
      }

      // Bottom hairline scroll progress bar
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${Math.max(
          0.02,
          progress
        ).toFixed(4)})`;
      }

      // Discrete stage & story counter updates
      const stage = getActiveStage(progress);
      setActiveStageId((prev) => (prev === stage.id ? prev : stage.id));
      setStageLabel((prev) => (prev === stage.label ? prev : stage.label));

      // Fit the orbit to the viewport, leaving half a card at either edge.
      const radius = isMobile ? 1.85 : 2.75;
      const endFade = 1 - smoothstep(0.86, 0.9, progress);
      const count = visibleTestimonials.length;
      const storyState = getActiveStoryState(progress, count);
      const poses = Array.from({ length: count }, (_, index) =>
        computeReviewCardTransform(index, count, progress, isMobile)
      );
      // Narrow screens only have room for one legible review at a time.
      const mobileIndex = storyState.inStoriesStage
        ? storyState.activeIndex
        : poses.reduce((best, pose, i) => pose.opacity > poses[best].opacity ? i : best, 0);

      poses.forEach((pose, index) => {
        const card = cardElementsRef.current[index];
        if (!card) return;
        if (isMobile && index !== mobileIndex) {
          card.style.visibility = 'hidden';
          card.style.opacity = '0';
          return;
        }
        const x = pose.worldX / radius;
        const orbitY = (1.15 - pose.worldY) * 32 + pose.worldZ * 4;
        const y = isMobile ? orbitY * 0.35 + pose.screenBiasY * 30 : orbitY;
        const opacity = isMobile && storyState.inStoriesStage ? 1 : pose.opacity * endFade;
        card.style.visibility = opacity > 0.01 ? 'visible' : 'hidden';
        card.style.opacity = opacity.toFixed(3);
        card.style.zIndex = String(pose.zIndex);
        card.style.filter = `brightness(${pose.brightness})`;
        card.dataset.highlighted = String(pose.isHighlighted);
        card.style.transform = [
          `translate3d(calc(${x * 48 + pose.screenBiasX * 100}vw - ${x * 50}%), ${y}vh, 0)`,
          `rotateY(${pose.rotateYDeg}deg) rotateX(${pose.rotateXDeg}deg) scale(${pose.scale})`,
        ].join(' ');
      });

      const nextCounter = storyState.inStoriesStage
        ? `Story ${String(storyState.activeIndex + 1).padStart(2, '0')} / ${String(
            visibleTestimonials.length
          ).padStart(2, '0')}`
        : null;
      setStoryCounterText((prev) => (prev === nextCounter ? prev : nextCounter));

      // Stage 06 Final CTA reveal (0.90..1.00)
      const nextCtaOpacity = smoothstep(0.89, 0.96, progress);
      const nextCtaVisible = nextCtaOpacity > 0.08;
      setCtaVisible((prev) => (prev === nextCtaVisible ? prev : nextCtaVisible));
      setCtaOpacity((prev) =>
        Math.abs(prev - nextCtaOpacity) > 0.02 ? nextCtaOpacity : prev
      );
    },
    [visibleTestimonials.length, isMobile]
  );

  // GSAP ScrollTrigger scrubbed across outer 500vh/320vh container
  useEffect(() => {
    const sectionEl = sectionRef.current;
    if (!sectionEl || !webglState.supported || prefersReducedMotion) return;

    applyScrollOverlays(0);

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: sectionEl,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.45,
        invalidateOnRefresh: true,
        onRefresh: (self) => applyScrollOverlays(self.progress),
        onUpdate: (self) => {
          applyScrollOverlays(self.progress);
        },
      });
    }, sectionEl);

    return () => {
      ctx.revert();
    };
  }, [webglState.supported, prefersReducedMotion, applyScrollOverlays]);

  const setCardRef = useCallback(
    (index: number) => (el: HTMLDivElement | null) => {
      cardElementsRef.current[index] = el;
    },
    []
  );

  // Accessible fallback for unsupported WebGL or prefers-reduced-motion
  if (!webglState.supported || prefersReducedMotion) {
    return (
      <MobileReviewFallback
        testimonials={visibleTestimonials}
        onBookAppointment={onBookAppointment}
      />
    );
  }

  const { eyebrow, headlineLine1, headlineLine2, supportingDescription } =
    TESTIMONIALS_SECTION_COPY;

  return (
    <section
      id={TESTIMONIALS_SECTION_COPY.sectionId}
      ref={sectionRef}
      data-testid="testimonials-section"
      aria-label="07 / Client Stories — The Barber Chair Experience"
      className="relative w-full bg-[#101112] text-[#E8DDC8] h-[320vh] md:h-[500vh]"
    >
      {/* Top Hairline Transition */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-20 h-px bg-gradient-to-r from-transparent via-[#77795B]/45 to-transparent"
      />

      {/* 100vh Pinned Viewport */}
      <div className="sticky top-0 h-screen w-full overflow-hidden">
        {/* 1. Lazy-Loaded Three.js / React Three Fiber 3D Studio Scene */}
        <div className="absolute inset-0 z-0">
          {hasEnteredViewport ? (
            <Suspense
              fallback={
                <div className="w-full h-full flex flex-col items-center justify-center bg-[#101112]">
                  <div className="w-10 h-px bg-[#77795B] mb-4" />
                  <p className="text-xs font-mono uppercase tracking-[0.26em] text-[#989B74]">
                    Preparing The Barber Chair
                  </p>
                </div>
              }
            >
              <LazyBarberReviewCanvas
                scrollProgressRef={scrollProgressRef}
                isMobile={isMobile}
                isSoftwareGl={webglState.isSoftwareGl}
                prefersReducedMotion={prefersReducedMotion}
                isActive={isInViewport && isTabVisible}
                onContextLost={() =>
                  setWebglState((prev) => ({ ...prev, supported: false }))
                }
              />
            </Suspense>
          ) : (
            <div className="w-full h-full bg-[#101112]" />
          )}
        </div>

        {/* Subtle Architectural Vignette Scrim */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10"
          style={{
            background:
              'radial-gradient(ellipse 84% 74% at 50% 50%, transparent 40%, rgba(11, 12, 13, 0.76) 100%)',
          }}
        />

        {/* Compact Top-Left Editorial Anchor during Stages 02-05 */}
        <div
          ref={compactKickerRef}
          aria-hidden="true"
          className="pointer-events-none absolute top-[82px] sm:top-[110px] lg:top-[126px] inset-x-0 z-20 mx-auto max-w-[1440px] px-4 sm:px-8 lg:px-14 flex items-center justify-between"
          style={{ opacity: 0 }}
        >
          <div className="inline-flex items-center gap-3">
            <span className="h-px w-6 bg-[#77795B]" />
            <span className="text-[10px] sm:text-[11px] font-mono uppercase tracking-[0.26em] text-[#989B74]">
              07 · The Barber Chair Experience
            </span>
          </div>

          {storyCounterText && (
            <span className="text-[10px] sm:text-[11px] font-mono tabular-nums uppercase tracking-[0.22em] text-[#E8DDC8]/70">
              {storyCounterText}
            </span>
          )}
        </div>

        {/* 2. Preserved Section Heading (Stage 01–02 Reveal, Cleared Below Navbar) */}
        <div
          ref={headingOverlayRef}
          className="pointer-events-none relative z-20 mx-auto max-w-[1440px] px-4 sm:px-8 lg:px-14 pt-[88px] sm:pt-[118px] lg:pt-[134px] will-change-transform"
          style={{ opacity: 0.35 }}
        >
          <header className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5 sm:gap-8">
            <div className="max-w-3xl">
              <div className="mb-3.5 inline-flex items-center gap-3">
                <span aria-hidden="true" className="h-px w-8 bg-[#77795B]" />
                <span
                  data-testid="testimonials-eyebrow"
                  className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.3em] text-[#989B74]"
                >
                  {eyebrow}
                </span>
              </div>

              <h2
                data-testid="testimonials-headline"
                className="font-extrabold uppercase tracking-[-0.038em] leading-[0.93] text-[#E8DDC8] text-balance"
                style={{ fontSize: 'clamp(2.25rem, 5.4vw, 4.9rem)' }}
              >
                <span className="block">
                  THE{' '}
                  <span className="text-[#77795B]">
                    {headlineLine1.replace('THE ', '')}
                  </span>
                </span>
                <span className="block mt-0.5">{headlineLine2}</span>
              </h2>
            </div>

            <p
              data-testid="testimonials-supporting-description"
              className="max-w-sm text-sm sm:text-base lg:text-lg font-normal leading-[1.6] text-[#E8DDC8]/78 lg:pb-2"
            >
              &ldquo;{supportingDescription}&rdquo;
            </p>
          </header>
        </div>

        {/* 3. HTML-Synchronized 3D Orbiting Review Cards */}
        <div
          aria-label="Client Review Cards"
          className="pointer-events-none absolute inset-0 z-30 overflow-hidden"
        >
          {visibleTestimonials.map((item, idx) => (
            <FloatingReviewCard
              key={item.id}
              item={item}
              index={idx}
              cardRef={setCardRef(idx)}
            />
          ))}
        </div>

        {/* 4. Stage 06 Final CTA */}
        <ReviewFinalCTA
          visible={ctaVisible}
          opacity={ctaOpacity}
          onBookAppointment={onBookAppointment}
        />

        {/* Subtle Initial Scroll Hint (Stage 01 only) */}
        <div
          ref={scrollHintRef}
          aria-hidden="true"
          className="pointer-events-none absolute bottom-14 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1.5"
        >
          <span className="text-[10px] font-mono uppercase tracking-[0.26em] text-[#E8DDC8]/55">
            Scroll to explore
          </span>
          <ArrowDown className="w-3.5 h-3.5 text-[#989B74]" />
        </div>

        {/* 5. Refined Bottom Architectural Studio Timeline */}
        <div className="pointer-events-none absolute inset-x-0 bottom-5 sm:bottom-6 z-40 mx-auto max-w-[1440px] px-4 sm:px-8 lg:px-14 flex items-center justify-between gap-6">
          <div className="flex items-center gap-4 min-w-0">
            <span className="text-[10px] sm:text-[11px] font-mono uppercase tracking-[0.22em] text-[#989B74] whitespace-nowrap">
              {stageLabel}
            </span>

            {/* Desktop Stage Milestones */}
            <div className="hidden lg:flex items-center gap-3">
              {STAGE_MILESTONES.map((m) => {
                const active = activeStageId === m.id;
                return (
                  <span
                    key={m.id}
                    className={`text-[10px] font-mono uppercase tracking-[0.16em] transition-colors duration-300 ${
                      active ? 'text-[#E8DDC8]' : 'text-[#E8DDC8]/28'
                    }`}
                  >
                    {m.label}
                  </span>
                );
              })}
            </div>
          </div>

          <div className="flex-1 max-w-[160px] sm:max-w-[240px] h-[2px] bg-[#E8DDC8]/12 overflow-hidden rounded-full">
            <div
              ref={progressBarRef}
              className="h-full w-full bg-[#989B74] origin-left will-change-transform"
              style={{ transform: 'scaleX(0.02)' }}
            />
          </div>
        </div>
      </div>

      {/* Bottom Hairline Divider */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-px bg-gradient-to-r from-transparent via-[#77795B]/45 to-transparent"
      />
    </section>
  );
};
