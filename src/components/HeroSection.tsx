import { HaircutPicker } from './HaircutPicker';
import './hero-tree.css';
import type { Haircut } from './hero-3d/Hairstyles';
import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ChairViewPreset, clampNormalized, dragToYaw } from '../utils/heroKinematics';
import { HeroTypography } from './HeroTypography';
import { BarberChairScene } from './BarberChairScene';
import { ScrollIndicator } from './ScrollIndicator';

gsap.registerPlugin(ScrollTrigger);

export interface HeroSectionProps {
  onBookExperience: () => void;
  onExploreServices: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  onBookExperience,
  onExploreServices,
}) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const bgGlowRef = useRef<HTMLDivElement | null>(null);
  const typographyColRef = useRef<HTMLDivElement | null>(null);

  const [haircut, setHaircut] = useState<Haircut>('Quiff');
  const [pointer, setPointer] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [scrollProgress, setScrollProgress] = useState<number>(0);
  const [entranceProgress, setEntranceProgress] = useState<number>(1);
  const [activePreset, setActivePreset] = useState<ChairViewPreset>('signature');
  const [isMobile, setIsMobile] = useState<boolean>(false);

  // Detect mobile/tablet viewport for responsive 3D camera framing
  useEffect(() => {
    const checkViewport = () => {
      setIsMobile(window.innerWidth < 1024);
    };
    checkViewport();
    window.addEventListener('resize', checkViewport, { passive: true });
    return () => window.removeEventListener('resize', checkViewport);
  }, []);

  // Choreographed GSAP Entrance Sequence & ScrollTrigger Experience
  useEffect(() => {
    const sectionEl = sectionRef.current;
    if (!sectionEl) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      setEntranceProgress(1);
      return;
    }

    const animState = { reveal: 0.25 };

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        defaults: { ease: 'power3.out' },
      });

      // 1 & 2. Hero studio ambient background glow fades in smoothly
      if (bgGlowRef.current) {
        tl.fromTo(
          bgGlowRef.current,
          { opacity: 0 },
          { opacity: 1, duration: 0.85 },
          0
        );
      }

      // 3 & 4. Overhead spotlight illuminates chair & 3D chair emerges
      tl.to(
        animState,
        {
          reveal: 1,
          duration: 1.15,
          ease: 'power2.out',
          onUpdate: () => {
            setEntranceProgress(animState.reveal);
          },
        },
        0.05
      );

      // 5. Eyebrow & Main headline reveal line-by-line using masked text animation
      const eyebrow = Array.from(sectionEl.querySelectorAll('.js-hero-eyebrow'));
      if (eyebrow.length > 0) {
        tl.fromTo(
          eyebrow,
          { opacity: 0, y: 14 },
          { opacity: 1, y: 0, duration: 0.55 },
          0.12
        );
      }

      const headlineLines = Array.from(
        sectionEl.querySelectorAll('.js-hero-line-inner')
      );
      if (headlineLines.length > 0) {
        tl.fromTo(
          headlineLines,
          { yPercent: 105, opacity: 0 },
          { yPercent: 0, opacity: 1, duration: 0.72, stagger: 0.12 },
          0.18
        );
      }

      // 6. Supporting description fades in with slight upward movement
      const desc = Array.from(sectionEl.querySelectorAll('.js-hero-description'));
      if (desc.length > 0) {
        tl.fromTo(
          desc,
          { opacity: 0, y: 18 },
          { opacity: 1, y: 0, duration: 0.6 },
          0.36
        );
      }

      // 7. CTA buttons appear sequentially
      const ctas = Array.from(sectionEl.querySelectorAll('.js-hero-cta'));
      if (ctas.length > 0) {
        tl.fromTo(
          ctas,
          { opacity: 0, y: 16 },
          { opacity: 1, y: 0, duration: 0.55, stagger: 0.1 },
          0.44
        );
      }

      // 8. Scroll indicator becomes visible
      const scrollInd = Array.from(
        sectionEl.querySelectorAll('.js-hero-scroll-indicator')
      );
      if (scrollInd.length > 0) {
        tl.fromTo(
          scrollInd,
          { opacity: 0, y: 10 },
          { opacity: 1, y: 0, duration: 0.5 },
          0.58
        );
      }

      // GSAP ScrollTrigger — Smooth scroll-driven 3D chair rotation & headline transition
      ScrollTrigger.create({
        trigger: sectionEl,
        start: 'top top',
        end: 'bottom top',
        scrub: 0.5,
        onUpdate: (self) => {
          if (typographyColRef.current) {
            gsap.set(typographyColRef.current, {
              y: self.progress * -36,
              opacity: Math.max(0.25, 1 - self.progress * 0.65),
            });
          }
          if (!isScrollDirtyRef.current) {
            isScrollDirtyRef.current = true;
            requestAnimationFrame(() => {
              isScrollDirtyRef.current = false;
              setScrollProgress(self.progress);
            });
          }
        },
      });
    }, sectionEl);

    return () => ctx.revert();
  }, []);

  const swivel = useRef(0);
  const drag = useRef<{ id: number; x: number; angle: number; width: number } | null>(null);

  const selectPreset = (preset: ChairViewPreset) => {
    const turn = 2 * Math.PI;
    swivel.current = Math.round(swivel.current / turn) * turn;
    setActivePreset(preset);
  };

  const pointerPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  // Resume hover from the last dragged pose instead of jumping to the release position.
  const hoverOrigin = useRef<{ x: number; y: number } | null>({ x: 0, y: 0 });
  const isPointerDirtyRef = useRef(false);
  const isScrollDirtyRef = useRef(false);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (drag.current || e.pointerType === 'touch') return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const normX = clampNormalized(((e.clientX - rect.left) / rect.width) * 2 - 1);
    const normY = clampNormalized(((e.clientY - rect.top) / rect.height) * 2 - 1);
    hoverOrigin.current ??= {
      x: normX - pointerPosRef.current.x,
      y: normY - pointerPosRef.current.y,
    };
    pointerPosRef.current = {
      x: clampNormalized(normX - hoverOrigin.current.x),
      y: clampNormalized(normY - hoverOrigin.current.y),
    };

    if (!isPointerDirtyRef.current) {
      isPointerDirtyRef.current = true;
      requestAnimationFrame(() => {
        isPointerDirtyRef.current = false;
        setPointer(pointerPosRef.current);
      });
    }
  };

  const handlePointerLeave = () => {
    hoverOrigin.current = { x: 0, y: 0 };
    pointerPosRef.current = { x: 0, y: 0 };
    setPointer({ x: 0, y: 0 });
  };

  const handleExploreServicesClick = () => {
    setActivePreset((prev) => (prev === 'recline' ? 'profile' : 'recline'));
    onExploreServices();
  };

  return (
    <section
      ref={sectionRef}
      id="home"
      aria-label="The Art of Precision — 3D Luxury Grooming Studio"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative w-full min-h-screen bg-[#101113] pt-[74px] sm:pt-[98px] lg:pt-[112px] flex flex-col justify-between overflow-hidden"
    >
      {/* Full-Bleed Real-Time 3D Salon Studio Canvas (Stacked cleanly on <lg, Full-Bleed on lg+) */}
      <div
        className="order-2 lg:order-none relative lg:absolute lg:inset-0 z-0 w-full h-[430px] sm:h-[510px] lg:h-full cursor-grab active:cursor-grabbing"
        style={{ touchAction: 'pan-y pinch-zoom' }}
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0 || drag.current) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = {
            id: e.pointerId, x: e.clientX, angle: swivel.current, width: e.currentTarget.clientWidth,
          };
        }}
        onPointerMove={(e) => {
          const start = drag.current;
          if (start?.id !== e.pointerId) return;
          swivel.current = start.angle + dragToYaw(e.clientX - start.x, start.width);
        }}
        onLostPointerCapture={(e) => {
          if (drag.current?.id !== e.pointerId) return;
          drag.current = null;
          if (e.pointerType !== 'touch') hoverOrigin.current = null;
        }}
      >
        <BarberChairScene
          haircut={haircut}
          swivel={swivel}
          pointerX={pointer.x}
          pointerY={pointer.y}
          scrollProgress={scrollProgress}
          entranceProgress={entranceProgress}
          activePreset={activePreset}
          isMobile={isMobile}
        />

        <div className="pointer-events-none absolute inset-x-0 bottom-[2%] z-[2] flex items-center justify-center gap-3 text-[10px] uppercase tracking-[0.18em] text-[#f2d8a5] lg:bottom-[7%] lg:left-[calc(50%+31vh-clamp(0px,12vw-192px,5vw))] lg:right-auto lg:-translate-x-1/2 whitespace-nowrap">
          <span aria-hidden="true">⟵</span> 360° drag to rotate <span aria-hidden="true">⟶</span>
        </div>

        {/* Subtle Atmospheric Dark Scrim on Left for Text Legibility (Desktop Full-Bleed) */}
        <div
          ref={bgGlowRef}
          aria-hidden="true"
          className="pointer-events-none hidden lg:block absolute inset-0 z-[1]"
          style={{
            background:
              'linear-gradient(90deg, rgba(12, 13, 15, 0.32) 0%, rgba(12, 13, 15, 0.48) 28%, rgba(12, 13, 15, 0.08) 52%, rgba(12, 13, 15, 0.04) 72%, rgba(12, 13, 15, 0.22) 100%)',
          }}
        />

        {/* Subtle Top/Bottom Studio Edge Vignette */}
        <div
          aria-hidden="true"
          className="pointer-events-none hidden lg:block absolute inset-0 z-[1]"
          style={{
            background:
              'linear-gradient(180deg, rgba(12, 13, 15, 0.55) 0%, rgba(12, 13, 15, 0) 18%, rgba(12, 13, 15, 0) 82%, rgba(12, 13, 15, 0.65) 100%)',
          }}
        />
      </div>

      {/* Main Two-Column Hero Content Layer */}
      <div className="hero-align order-1 lg:order-none relative z-10 w-full max-w-[1380px] mx-auto lg:flex-1 px-5 sm:px-8 lg:px-14 pt-4 pb-2 sm:py-6 lg:py-10 grid grid-cols-1 lg:grid-cols-12 items-center gap-4 lg:gap-8 pointer-events-none">
        {/* LEFT COLUMN: Editorial Typography, CTAs & Studio Camera Controls */}
        <div
          ref={typographyColRef}
          className="relative lg:col-span-6 xl:col-span-5 pointer-events-auto"
        >
          <HeroTypography
            onBookExperience={onBookExperience}
            onExploreServices={handleExploreServicesClick}
            activePreset={activePreset}
            onChangePreset={selectPreset}
          />
          <HaircutPicker value={haircut} onChange={setHaircut} />
        </div>
      </div>

      {/* Bottom Minimal Scroll Indicator */}
      <div className="order-3 lg:order-none relative z-10">
        <ScrollIndicator onScrollDown={onExploreServices} />
      </div>
    </section>
  );
};
