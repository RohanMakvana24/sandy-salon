import React, { useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { LOCATION_SECTION_COPY } from '../utils/contactConfig';
import { FooterNavigation } from './FooterNavigation';
import { FooterBottomBar } from './FooterBottomBar';

interface PremiumFooterProps {
  onNavigate?: (id: string) => void;
}

export const PremiumFooter: React.FC<PremiumFooterProps> = ({ onNavigate }) => {
  const prefersReducedMotion = useReducedMotion();
  const plaqueRef = useRef<HTMLDivElement | null>(null);
  const [spotlight, setSpotlight] = useState<{
    x: number;
    y: number;
    active: boolean;
  }>({
    x: 50,
    y: 50,
    active: false,
  });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || e.pointerType === 'touch') return;
    const rect = plaqueRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setSpotlight({ x, y, active: true });
  };

  const handlePointerLeave = () => {
    setSpotlight((prev) => ({ ...prev, active: false }));
  };

  const brandChars = LOCATION_SECTION_COPY.oversizedBrandText.split('');

  return (
    <footer
      aria-label="Sandy Men's Salon Architectural Signature Footer"
      className="relative w-full bg-[#111213] text-[#E8DDC8] overflow-hidden pt-16 sm:pt-24 pb-10 select-none"
    >
      {/* Top Architectural Signboard LED Strip (#E8DDC8 / #77795B) */}
      <motion.div
        aria-hidden="true"
        initial={prefersReducedMotion ? false : { scaleX: 0, opacity: 0 }}
        whileInView={{ scaleX: 1, opacity: 1 }}
        viewport={{ once: true, amount: 0.1 }}
        transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
        className="w-full h-[2px] signboard-led-strip absolute top-0 inset-x-0 origin-center"
      />

      {/* Ambient Architectural Lighting & Subtle Barber Atelier Blueprint Grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        {/* Top Warm Ivory Overhead Wash */}
        <div
          className="absolute -top-36 left-1/2 -translate-x-1/2 w-[720px] sm:w-[1160px] h-[420px] rounded-full opacity-65 blur-3xl"
          style={{
            background:
              'radial-gradient(ellipse 70% 50% at 50% 0%, rgba(232, 221, 200, 0.09) 0%, rgba(119, 121, 91, 0.12) 42%, transparent 80%)',
          }}
        />
        {/* Subtle Architectural Vertical Hairlines */}
        <div className="hidden lg:block max-w-[1380px] mx-auto h-full px-14 relative">
          <div className="absolute inset-y-0 left-14 w-px bg-gradient-to-b from-[#77795B]/20 via-[#77795B]/8 to-transparent" />
          <div className="absolute inset-y-0 right-14 w-px bg-gradient-to-b from-[#77795B]/20 via-[#77795B]/8 to-transparent" />
        </div>
      </div>

      {/* Main Structural Container */}
      <div className="relative z-10 w-full max-w-[1380px] mx-auto px-5 sm:px-8 lg:px-14 flex flex-col">
        {/* Upper Navigation, Brand Philosophy & Concierge Split */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.1 }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
        >
          <FooterNavigation onNavigate={onNavigate} />
        </motion.div>

        {/* Signature Architectural Wordmark Plaque ("SANDY.") — Precision-Fitted, Interactive Light Sweep */}
        <motion.div
          ref={plaqueRef}
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
          initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.8, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          className="relative my-10 sm:my-12 lg:my-14 px-4 sm:px-8 lg:px-12 py-8 sm:py-12 lg:py-14 border border-[#77795B]/25 bg-gradient-to-b from-[#161719] via-[#131416] to-[#101112] overflow-hidden"
        >
          {/* Precision Architectural Corner Brackets */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 w-3.5 h-3.5 border-t-2 border-l-2 border-[#969972]/70"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-0 right-0 w-3.5 h-3.5 border-t-2 border-r-2 border-[#969972]/70"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-0 w-3.5 h-3.5 border-b-2 border-l-2 border-[#969972]/70"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 right-0 w-3.5 h-3.5 border-b-2 border-r-2 border-[#969972]/70"
          />

          {/* Interactive Warm Ivory Studio Spotlight Tracking Pointer */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 transition-opacity duration-300"
            style={{
              opacity: spotlight.active ? 1 : 0.45,
              background: `radial-gradient(480px circle at ${spotlight.x}% ${spotlight.y}%, rgba(232, 221, 200, 0.12) 0%, rgba(119, 121, 91, 0.06) 38%, transparent 72%)`,
            }}
          />

          {/* Subtle Horizontal Framing Rule Above Wordmark */}
          <div className="relative z-10 flex items-center justify-between gap-4 pb-6 sm:pb-8 text-[10px] sm:text-xs tracking-[0.26em] text-[#969972] uppercase">
            <span className="whitespace-nowrap">Sandy Men&apos;s Salon</span>
            <span
              aria-hidden="true"
              className="flex-1 h-px bg-gradient-to-r from-[#77795B]/35 via-[#E8DDC8]/20 to-[#77795B]/35"
            />
            <span className="whitespace-nowrap hidden sm:inline">
              Bespoke Grooming Atelier
            </span>
          </div>

          {/* Full-Fit Sculptural 3D Wordmark SVG — Zero Clipping on Any Screen Width */}
          <div className="relative z-10 w-full flex items-center justify-center">
            <svg
              viewBox="0 0 1120 215"
              role="img"
              aria-label={LOCATION_SECTION_COPY.oversizedBrandText}
              className="w-full h-auto block overflow-visible"
            >
              <defs>
                <linearGradient
                  id="sandyMonumentalFace"
                  x1="0%"
                  y1="0%"
                  x2="0%"
                  y2="100%"
                >
                  <stop offset="0%" stopColor="#FFFFFF" />
                  <stop offset="42%" stopColor="#E8DDC8" />
                  <stop offset="78%" stopColor="#B8AE98" />
                  <stop offset="100%" stopColor="#77795B" />
                </linearGradient>
                <linearGradient
                  id="sandyMonumentalBevel"
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="100%"
                >
                  <stop offset="0%" stopColor="#565842" />
                  <stop offset="50%" stopColor="#2E3027" />
                  <stop offset="100%" stopColor="#161718" />
                </linearGradient>
                <filter
                  id="sandyMonumentalShadow"
                  x="-10%"
                  y="-15%"
                  width="120%"
                  height="140%"
                >
                  <feDropShadow
                    dx="0"
                    dy="14"
                    stdDeviation="12"
                    floodColor="rgba(0, 0, 0, 0.85)"
                  />
                </filter>
              </defs>

              <g filter="url(#sandyMonumentalShadow)">
                {/* Extruded 3D Architectural Depth Layer */}
                <text
                  x="560"
                  y="178"
                  textAnchor="middle"
                  fontFamily="Outfit, sans-serif"
                  fontWeight="800"
                  fontSize="212"
                  letterSpacing="16"
                  fill="url(#sandyMonumentalBevel)"
                  transform="translate(-4, 5)"
                >
                  {brandChars.join('')}
                </text>

                {/* Brushed Ivory & Olive Illuminated Front Face */}
                <text
                  x="560"
                  y="178"
                  textAnchor="middle"
                  fontFamily="Outfit, sans-serif"
                  fontWeight="800"
                  fontSize="212"
                  letterSpacing="16"
                  fill="url(#sandyMonumentalFace)"
                  stroke="rgba(232, 221, 200, 0.24)"
                  strokeWidth="1.2"
                >
                  {brandChars.join('')}
                </text>
              </g>
            </svg>
          </div>

          {/* Subtle Lower Calibration Rule */}
          <div className="relative z-10 flex items-center justify-between gap-4 pt-6 sm:pt-8 text-[10px] sm:text-xs tracking-[0.22em] text-[#E8DDC8]/45 uppercase">
            <span className="tabular-nums">22.3039° N · 70.8022° E</span>
            <span
              aria-hidden="true"
              className="flex-1 h-px bg-[#77795B]/20"
            />
            <span>Kalawad Road · Rajkot</span>
          </div>
        </motion.div>

        {/* Bottom Architectural Colophon Bar */}
        <FooterBottomBar />
      </div>
    </footer>
  );
};
